import supplemental from '../bank/transfer.mjs'
import original from '../bank/focus.mjs'
import extra from '../bank/expand.mjs'
import reports from '../bank/today.mjs'
import {applyAttempt} from './learning.mjs'

// Only explicitly aligned forms can cross the spelling / gloss boundary.
const equivalents=[
 'rate:评分|rated:评分|rate:评价','spot|spotted','subject|subjects','examine|examined','influences|influencing',
 'lead to|leads to','suggest|suggests|suggesting','remain|remains:保持','invest|investing','moderate:中等强度的|moderate:中等',
 'backed|backing','reflect:反映|reflected:体现','observed:观测到|observed:观测到的','field|fields','posed|poses',
 'engaging in|engaging:参与','calls for|call for','address|addresses','cover:涵盖|covers:涵盖','targeting|targets',
 'retain:保留|retains:保留','issues:发布|issued:发布','concerns:议题|concerns:关心的事'
].map(row=>row.split('|'))
function sense(q){
 const t=q.target.toLowerCase(),k=t+':'+q.good
 const group=equivalents.find(g=>g.includes(k)||g.includes(t))
 return group?group[0]:k
}
export const cards=[...original,...extra,...reports,...supplemental].map((q,i)=>{
 const level=q.difficulty||((i%20)<6?1:(i%20)<15?2:3)
 const difficulty=Math.min(3,level+(q.text.length>175?1:0)+(q.exam==='6'&&q.text.length>95?1:0))
 const lane=q.topic?'民生表达':q.target.includes(' ')?'搭配辨义':q.text.length>100?'长句推断':'一词多义'
 return {...q,difficulty,lane,sense:sense(q),paper:q.exam,origin:q.id}
})
export const library=new Map(cards.map(q=>[q.id,q]))
const groups=new Map()
for(const a of cards){
 const key=a.exam+'|'+a.sense
 if(groups.has(key))continue
 const pool=cards.filter(b=>b.sense===a.sense).map(b=>{
  const x=b.exam===a.exam?b:{...b,id:a.exam+'@'+b.id,exam:a.exam}
  library.set(x.id,x)
  return x
 })
 groups.set(key,pool)
}
export function family(q){return groups.get(q.exam+'|'+q.sense)}
export function state(log){
 let p={}
 const seen=new Map(),history=new Map(),exposed=new Set()
 for(const e of [...log].sort((a,b)=>a.time-b.time)){
  const q=library.get(e.id)
  if(!q)continue
  const pool=family(q),id=pool[0].id
  const used=seen.get(id)||new Set(),last=p[id]
  const fresh=used.size>0&&!exposed.has(q.text)
  exposed.add(q.text)
  const test=fresh&&last.dueAt<=e.time&&e.mode!=='judge'&&!e.hintUsed&&e.outcome!=='revealed'
  p=applyAttempt(p,{...e,id},e.time)
  if(!p[id])continue
  used.add(q.text);seen.set(id,used)
  const hit=test&&e.outcome==='independent_correct'
  const lost=['incorrect','revealed','correct_with_hint'].includes(e.outcome)
  p[id]={...p[id],seen:used,last:q.id,transferred:hit||(!lost&&!!last?.transferred),trials:(last?.trials||0)+Number(test),wins:(last?.wins||0)+Number(hit)}
  history.set(id,pool)
 }
 for(const [id,pool] of history)for(const q of pool){if(exposed.has(q.text))p[id].seen.add(q.text);p[q.id]=p[id]}
 return p
}
export function alternate(q,p,filter='mix'){
 const prior=p[q.id]
 if(!prior)return q
 const last=library.get(prior.last)
 const options=family(q).filter(x=>filter==='mix'||(filter==='news')===!!x.topic)
 const rank=x=>Number(prior.seen.has(x.text))*100+Number(x.text===last.text)*50+Number(!!x.topic)*16+Number(x.paper!==q.exam)*8+Number(x.url===last.url)*4+x.difficulty
 return options.sort((a,b)=>rank(a)-rank(b))[0]||q
}
export function trail(exam,log){
 const events=log.filter(e=>library.get(e.id)?.exam===exam)
 const recent=events.slice(-12)
 const points=recent.reduce((n,e)=>n+(e.outcome==='independent_correct'?(e.mode==='judge' ? .65 : 1):e.outcome==='correct_with_hint' ? .35 : 0),0)
 const rate=points/Math.max(1,recent.length),base=exam==='4'?1:1.35
 const level=recent.length<3?base:rate<.5?1:rate<.76?1.65:recent.length<7?2:rate>.89?2.8:2.2
 // Discount older observations. Binary judgments and rapid repeats carry less information.
 const counts={},prior=new Map(),need={}
 for(const e of events.slice(-60)){
  const q=library.get(e.id),k=q.lane
  const bin=counts[k]??={yes:0,no:0}
  const early=e.time-(prior.get(q.sense)??-Infinity)<21600000
  const weight=(early ? .25 : 1)*(e.mode==='judge' ? .5 : 1)
  prior.set(q.sense,e.time)
  bin.yes*=.93;bin.no*=.93
  bin[e.outcome==='independent_correct'?'yes':'no']+=weight
  // Beta(2,1) prior, centered on an unobserved category.
  need[k]=6*(2/3-(2+bin.yes)/(3+bin.yes+bin.no))
 }
 return {level,need,n:recent.length}
}
export function collection(exam,p,filter='mix'){
 const list=cards.filter(q=>q.exam===exam&&(filter==='mix'||(filter==='news')===!!q.topic))
 return [...new Map(list.slice().reverse().map(q=>[q.sense,q])).values()].reverse().map(q=>p[q.id]?library.get(p[q.id].last):q)
}
export function plan(exam,log,n,filter='mix',now=Date.now()){
 const p=state(log),{level,need}=trail(exam,log)
 const list=collection(exam,p,filter).filter(q=>!q.origin.startsWith('link-')||p[q.id]).map(q=>alternate(q,p,filter))
 const out=[],used=new Set(),words=new Set(),defs=new Set(),urls=new Set(),seen=new Set(log.map(e=>library.get(e.id)?.text))
 const since=q=>q.publishedAt?Date.parse(q.publishedAt):0
 for(let i=0;i<n;i++){
  const levelGoal=Math.min(3,Math.round(Math.max(1,level+(i===0 ? -.42 : i===1 ? .1 : i===2 ? .4 : .67))))
  const news=filter==='news'||(filter==='mix'&&i%5===4)
  const score=q=>{
   const entry=p[q.id]
   if(entry?.dueAt<=now)return -200+(entry.status==='retry'?-12:0)+(entry.seen.has(q.text)?6:0)+Math.max(-9,(entry.dueAt-now)/86400000)
   if(entry)return 200+(entry.lastAt-now)/86400000+Number(entry.seen.has(q.text))*10
   const datePenalty=q.topic?Math.min(12,Math.max(0,now-since(q))/86400000/120):0
   return Math.abs(q.difficulty-levelGoal)*6+Number(!!q.topic!==news)*18+datePenalty
    -Math.min(2,need[q.lane]||0)*1.1+(family(q).length>1?-2:0)+Number(seen.has(q.text))*9
    +Number(urls.has(q.url))*4+(q.topic?0:(2026-q.year)*.06)
  }
  const avail=list.filter(q=>!used.has(q.text)&&!words.has(q.target.toLowerCase())&&!defs.has(q.good))
  const q=avail.map(item=>({item,cost:score(item)})).sort((a,b)=>a.cost-b.cost)[0]?.item
  if(!q)break
  used.add(q.text);words.add(q.target.toLowerCase());defs.add(q.good);urls.add(q.url);out.push(q)
 }
 return out
}
