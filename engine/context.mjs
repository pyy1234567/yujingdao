/* Same-sense similarity is a retrieval signal only. Never replace a reviewed gloss. */
const stop = new Set(('the a an is are am were was have had has do does did be been being i you he she it we they me my his her our your their him them its of in on for and or at by to as with from this that those these there out up into if not what how who when so but some all no then will would can could may should').split(' '))
const group = w => {
  if(!w) return '_'
  if (/^(a|the|an|this|that|my|his|her|our|their|your|its|these|those)$/.test(w)) return 'det'
  if (/^(i|you|she|he|it|they|we|me|him|them)$/.test(w)) return 'pro'
  if (/^(has|have|had|is|was|were|are|be|been|am|do|did|will|can|could|may|would|should)$/.test(w)) return 'aux'
  if (/^(at|in|on|to|from|of|by|for|with|into|up|down|out|over|off|through|about)$/.test(w)) return 'prep'
  if (w.endsWith('ing')) return 'ing'
  if (w.endsWith('ed')) return 'ed'
  if (w.endsWith('ly')) return 'adv'
  if (w.endsWith('s')) return 's'
  return 'other'
}
function context(parts,index){
  const terms=parts.map(t=>t.toLowerCase().replace(/[^a-z0-9]/g,''))
  const pre=terms.slice(0,index).filter(Boolean)
  const post=terms.slice(index+1).filter(Boolean)
  const content=[...pre,...post].filter(t=>!stop.has(t))
  return {term:terms[index],pre,post,content,all:[...pre,...post]}
}
function overlap(a,b){
  const both = new Set(a.filter(x=>b.includes(x))).size
  return [Number(both>0), both / Math.max(1,Math.sqrt(a.length*b.length))]
}
export function features(left,i,right,j){
  const a=context(left,i),b=context(right,j)
  const delta=(x,y)=>Math.abs(x.length-y.length)/(1+Math.max(x.length,y.length))
  const f=[1,+(a.term===b.term),...overlap(a.all,b.all),...overlap(a.content,b.content),
    delta(a.pre,b.pre),delta(a.post,b.post),delta(a.all,b.all),Math.min(a.all.length,b.all.length)/10]
  for(const side of ['pre','post']){
    const u=side==='pre'?a.pre.slice().reverse():a.post
    const v=side==='pre'?b.pre.slice().reverse():b.post
    f.push(+(!u.length&&!v.length),+(!u.length!==!v.length),...overlap(u.slice(0,3),v.slice(0,3)))
    for(let k=0;k<2;k++){
      f.push(+(!!u[k]&&u[k]===v[k]),+(group(u[k])===group(v[k])),
        +(group(u[k])==='prep'&&u[k]===v[k]),+(stop.has(u[k])!==stop.has(v[k])))
    }
  }
  return f
}
export const probability = (f,weights)=>1/(1+Math.exp(-f.reduce((s,x,i)=>s+x*weights[i],0)))
function tokens(line){return line.toLowerCase().match(/[a-z0-9]+/g)||[]}
// Separable verbs and surface inflections must retrieve *both* meanings.
function phraseForms(term,forms){
  if(term==='account for')for(const v of ['account','accounts','accounted','accounting'])forms.add(v+' for')
  if(term==='back up'){
    for(const v of ['back','backs','backed','backing']){
      for(const obj of ['','me ','us ','them ','it ','him ','her ','you '])forms.add(v+' '+obj+'up')
    }
  }
  return forms
}
function cue(id,pre,post,form){
  const after=post.slice(0,7).join(' '),near=[...pre.slice(-8),...post.slice(0,10)].join(' ')
  if(id.startsWith('a-account-for-')){
    const ratio=/^(?:nearly |about |almost |over |roughly |approximately |more than |less than |around )?(?:\d+|half|a (?:third|quarter|fifth)|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|most|all|much|the (?:largest|smallest|majority)|a (?:large|small|significant) (?:share|part))\b/.test(after)
    const cause=/\b(?:how|what|explain|why|cannot|could|failed|fails)\b/.test(pre.slice(-6).join(' '))||/^(?:the |this |that )?(?:difference|change|gap|rise|increase|decrease|decline|loss|drop|it|discrepancy)\b/.test(after)
    if(ratio||cause)return (ratio===(id==='a-account-for-share'))?0.35:-0.35
  }
  if(id.startsWith('a-back-up-')){
    if(/\b(?:me|him|her|us|you) up$/.test(form))return id==='a-back-up-support'?0.35:-0.35
    const files=/\b(?:data|documents?|computers?|photos?|files?|drives?|laptops?|phones?|disk|cloud|folder|usb|restore|copies|copy|servers?)\b/.test(near)
    const support=/\b(?:evidence|claims?|opinions?|testimony|argument|case|examples?|witness|view|assertion)\b/.test(near)
    if(files!==support)return (files===(id==='a-back-up-copy'))?0.35:-0.35
  }
  return 0
}
export function related(input, bank, weights){
  const candidates=[]
  const lines=input.slice(0,5000).split(/(?:[.?!]+\s+|\n+)/).filter(x=>x.trim())
  for(const topic of bank){
    if(!['word','phrase'].includes(topic.kind)) continue
    const anchors=topic.items.map((item,n)=>{
      const [before,word,after]=item[1].split('**')
      const words=tokens(before)
      return {n,lex:tokens(word).join(' '),sentence:[...words,'target',...tokens(after)],index:words.length}
    })
    const forms=phraseForms(topic.term,new Set([tokens(topic.term).join(' '),...anchors.map(x=>x.lex)]))
    let match=null
    for (const line of lines) {
      const raw=' '+tokens(line).join(' ')+' '
      for(const form of forms){
        if(form.length<2) continue
        const offset=raw.indexOf(' '+form+' ')
        if(offset<0) continue
        const pre=tokens(raw.slice(0,offset))
        const post=tokens(raw.slice(offset+form.length+1))
        const sentence=[...pre,'target',...post]
        const score=Math.max(...anchors.map(a=>probability(features(a.sentence,a.index,sentence,pre.length),weights))) + (form.includes(' ')?1:0)+cue(topic.id,pre,post,form)
        if(!match||match.score<score) match={topic,score,line:line.trim(),form}
      }
    }
    if(match) candidates.push(match)
  }
  return candidates.filter(c=>!candidates.some(x=>x.line===c.line&&x.form.length>c.form.length&&(' '+x.form+' ').includes(' '+c.form+' '))).sort((a,b)=>b.score-a.score).slice(0,12)
}
