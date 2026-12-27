import {coast,vignette} from './coast.mjs'
import {cards,library,plan,state,trail,collection,alternate,family} from '../engine/path.mjs'
import papers from '../bank/papers.mjs'
import {icon} from './icons.mjs'
import {boat} from './brand.mjs'
import {exams,source} from '../engine/reader.mjs'
import {names,make,assess,shuffle} from '../engine/sense.mjs'
import {outcomes,statuses} from '../engine/learning.mjs'
import {lookup,wordKey,senses,fullTranslation,wrongWords,learningCounts,examEvidence,translateText} from '../engine/reference.mjs'
const $=x=>document.querySelector(x),main=$('#main'),panel=$('#panel'),key='isle-senses-v41'
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(act,text,cl='',val='',attr='')=>`<button data-act="${act}" data-v="${esc(val)}" class="${cl}" ${attr}>${text}</button>`
const tool=(act,i,txt,cl='',v='')=>btn(act,icon(i),'tool '+cl,v,`aria-label="${esc(txt)}" title="${esc(txt)}"`)
const ref=q=>`<a href="${esc(q.url)}" rel="noopener noreferrer" target="_blank">${esc(source({...q,exam:q.paper||q.exam,id:q.origin||q.id}))}${q.topic?' · 改写':library.has(q.id)?' · 改编':''} ${icon('external',13)}</a>`
let page='study',tab='weak',timer,ctx,speech,drill,volatile=false,allMeanings=false,searchMode='word',requestController
function toast(msg){$('#toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('#toast').textContent='',2700)}
function load(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
let s=load(key)||load('isle-senses-v4')||{version:4,exam:exams[load('isle-v3')?.exam]?load('isle-v3').exam:'k',mode:'mix',size:5,sound:true,haptic:false,confirm:true,saved:[],log:[],issues:[],runs:{},quiet:false}
function persist(){try{localStorage.setItem(key,JSON.stringify(s))}catch{volatile=true}}
const run=()=>s.runs[s.exam],cur=()=>run()?.items[run().at],progress=()=>{if(cache!==s.log.length){cache=s.log.length;model=state(s.log)}return model}
let cache=-1,model
if(!s.edition){s.edition=41;s.runs={};s.paused={};s.scope='mix'}
const active=()=>collection(s.exam,progress())
const styles={'4':'生活场景与常用搭配','6':'学术表达与抽象词义',k:'论证逻辑与语义推断'}
const scopes={mix:'真题优先',paper:'只练真题',news:'时政民生'}
function nextType(q){
 const p=progress()[q.id]
 if(!p)return q.topic||q.lane
 if(p.seen.has(q.text))return '原句巩固'
 return q.topic?'换句复习 · 拓展':'换句复习 · 真题'
}
function recommendation(){
 const t=trail(s.exam,s.log)
 const weak=Object.keys(t.need).sort((a,b)=>t.need[b]-t.need[a])[0]
 if(t.n>=3&&t.need[weak]>1)return '优先巩固'+weak
 return t.n<3?styles[s.exam]:t.level<1.5?'先用短句找准词义':t.level>2?'加入更有挑战的语境':'结合上下文辨析易混义'
}
function create(list=plan(s.exam,s.log,s.size,s.scope),mode=s.mode){
 s.runs[s.exam]={at:0,items:list.map((q,i)=>({...make(q,mode,i,s.log),phase:nextType(q)}))}
 page='study';persist()
}
function stop(){if(speech){speech=null;window.speechSynthesis?.cancel()}}
function read(text){
 stop()
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return fallback()
 let u=speech=new SpeechSynthesisUtterance(text)
 const voices=englishVoices(),chosen=voices.find(v=>v.voiceURI===(s.voice||''))||voices[0]
 if(chosen){u.voice=chosen;u.lang=chosen.lang}else u.lang='en-US'
 u.rate=Number(s.voiceRate)||.94;u.pitch=1.02;u.volume=1
 u.onerror=()=>{if(speech===u)fallback()}
 u.onend=()=>{if(speech===u)speech=null}
 speechSynthesis.speak(u)
}
function englishVoices(){
 const score=v=>Number(!/Natural|Neural|Premium|Enhanced/i.test(v.name))*5+Number(!/Aria|Jenny|Sonia|Ava|Samantha|Google US English|Zira|Susan|Hazel/i.test(v.name))*2+Number(!/^en[-_](US|GB)/i.test(v.lang))
 return (window.speechSynthesis?.getVoices()||[]).filter(v=>/^en[-_]/i.test(v.lang)).sort((a,b)=>score(a)-score(b))
}
window.speechSynthesis?.getVoices()
window.speechSynthesis?.addEventListener('voiceschanged',()=>{
 const menu=$('#voice')
 if(!menu||!panel.open)return
 const selected=menu.value||s.voice
 menu.replaceChildren(new Option('自动选择',''),...englishVoices().map(v=>new Option(v.name,v.voiceURI,false,v.voiceURI===selected)))
})
function fallback(){
 if(panel.open){
  let note=panel.querySelector('.voice-note')
  if(!note){note=document.createElement('p');note.className='voice-note';note.role='status';panel.querySelector('header').after(note)}
  note.textContent='未能朗读，请在系统中启用英语语音。'
  return
 }
 toast('未能朗读，请在系统中启用英语语音。')
 if(page==='study'&&cur()?.mode==='ear'){cur().visible=true;draw()}
}
function chime(ok,end=false){
 stop()
 if(s.haptic&&navigator.vibrate)try{navigator.vibrate(end?[20,50,20]:ok?16:28)}catch{}
 if(!s.sound)return
 try{
 ctx??=new (window.AudioContext||window.webkitAudioContext)();ctx.resume()
 const notes=end?[523,659,784,1046]:ok?[659,880]:[392,349]
 notes.forEach((f,i)=>{let a=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+.085*i
 a.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.043,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+.38);a.connect(g);g.connect(ctx.destination);a.start(t);a.stop(t+.4)})
 }catch{}
}
function popup(title,html){
 panel.innerHTML=`<header><b id="panel-title">${title}</b>${tool('close','close','关闭')}</header>${html}`
 if(!panel.open)panel.showModal()
}
function nav(){
 const p=progress(),due=active().filter(q=>p[q.id]?.dueAt<=Date.now()).length
 $('#head').innerHTML=`<div class="wrap"><div class=identity>${btn('study',boat+'语境岛','brand')}<small>熟词生义，真题里学会</small></div><nav>${[['study','compass','练习'],['review','cards','复习'+(due?' · '+due:'')],['stats','chart','记录']].map(([a,i,l])=>btn(a,icon(i,20)+l,page===a?'on':'')).join('')}</nav><aside>${btn('config',exams[s.exam]+icon('chev',16),'exam')}${tool('search','search','查词与翻译')}${tool('prefs',s.sound?'sound':'silent','声音与触感')}</aside></div>`
}
function art(){return '<span class="mode">'+(run()?.paused?'专项复习':'今日练习')+'</span>'}
function translated(q){
 return esc(fullTranslation(q)).replace(/\[\[([\s\S]*?)\]\]/g,'<b>$1</b>')
}
function dictionaryHTML(word,compact=false){
 const d=lookup(word)
 if(!d)return '<p class="gloss">'+esc(senses(word).join('；'))+'</p>'
 const lines=d.meanings.split('\n').filter(Boolean),shown=compact?lines.slice(0,2):lines
 return '<div class="gloss">'+shown.map(x=>'<p>'+esc(x)+'</p>').join('')+'</div>'+(compact&&lines.length>2?'<details class="more-meanings"><summary>更多释义</summary><div class="gloss">'+lines.slice(2).map(x=>'<p>'+esc(x)+'</p>').join('')+'</div></details>':'')
}
function moreSenses(q){return '<div class="other-senses"><small>其他词义 · '+esc(lookup(q.target)?.headword||q.target)+'</small>'+dictionaryHTML(q.target,true)+'</div>'}
const helpText={
 review:'<p>错词本保留所有答错过的词，按单词合并，方便集中记忆。收藏只保留你主动收藏的词。</p><p>到期练习按词义安排，优先使用未见过的真题语境；没有新语境时使用原句。今日答错或看答案，24 小时后到期；看提示后答对，6 小时后到期。提前练习不会提前升级掌握程度。</p>',
 stats:'<p>已练习：接触过的不同词义数。已答对：曾独立答对的不同词义数。已复习：首次学习后再次作答过的不同词义数，包含提前练习和答错，不等于已经掌握。</p><p>复习时只查看释义或答案，不计入已复习。到期后首次遇到新语境、无提示选对中文释义，才算换语境检验通过；判断题和原句重复不计入这种检验。</p>',
 search:'<p>真题考法列出已收录真题中的考点及出处；原文出现表示该词出现在真题中，不一定是当题考点。</p><p>词典：<a href="https://github.com/skywind3000/ECDICT" target="_blank" rel="noopener">ECDICT（MIT）</a>。题库译文经过整理。库外查询和材料翻译使用 Google，可切换至 <a href="https://mymemory.translated.net/" target="_blank" rel="noopener">MyMemory</a>。提交后发送输入内容，译文缓存在当前浏览器。</p>',
 voice:'<p>优先选择设备提供的自然英语语音。可试听后切换声音、调整语速。可用声音由浏览器和系统提供。</p>'
}

function marked(q,show){
 const b=q.text.indexOf(q.cue)
 const range=q.target.split(' … ').map(part=>{const a=q.text.indexOf(part);return [a,a+part.length,'mark']})
 if(show)range.push([b,b+q.cue.length,'u'])
 let r='',i=0
 for(const [x,y,k] of range.sort((a,b)=>a[0]-b[0])){r+=esc(q.text.slice(i,x))+'<'+k+'>'+esc(q.text.slice(x,y))+'</'+k+'>';i=y}
 return r+esc(q.text.slice(i))
}
function dueLabel(p){
 const d=p.dueAt-Date.now()
 return d<=0?'现在可复习':d<23*3600000?Math.ceil(d/3600000)+' 小时后':d<=86400000?'明天':Math.ceil(d/86400000)+' 天后'
}
function question(){
 const r=run(),it=cur(),q=library.get(it.id),a=it.result,ans=!!a,heard=it.mode==='ear'&&!it.visible&&!ans&&!it.hint
 const selected=s.saved.includes(q.id)
 const title=it.mode==='judge'?`把 <strong>${q.target}</strong> 译为“${it.claim}”，合适吗？`:it.mode==='gap'?(q.topic?'<small>补全中文译文</small>':'')+esc(q.zh).replace('_',`<b class="blank">${it.pick==null?'　　':it.opts[it.pick]}</b>`):`这里的 <strong>${q.target}</strong> 是什么意思？`
 return `<section class="quiz"><div class="reading"><div class="inner"><div class="progress">${art()}<div class="steps">${r.items.map((x,i)=>`<i class="${x.result?x.result.hit?'hit':'miss':i===r.at?'now':''}"></i>`).join('')}</div><span><b>${r.at+1}</b> / ${r.items.length}</span></div>
<div class="passage">
 ${heard?`<div class="hear">${btn('speak',icon('vol',26)+' 听原句','primary')}${btn('show','显示原文','link')}</div>`:`<div lang="en" class="english ${q.text.length>120?'long':''}">${marked(q,ans||it.hint)}</div>`}
<div class="source">${ref(q)}<div>${tool('speak','vol','朗读原句')}${tool('save','star',selected?'取消收藏':'收藏词义',selected?'gold':'',q.id)}</div></div></div></div>${coast}</div>
 <div class="answer"><div class="sheet"> <div class="trail"><b>${names[it.mode]}</b><span>${it.phase}</span><span class="level"><i data-l="${q.difficulty}"></i>${['','基础','进阶','挑战'][q.difficulty]}</span></div>
 ${ans?feedback(q,it,a):`<div class="prompt">${title}</div><div class="opts ${it.mode}">${it.opts.map((v,i)=>btn('choose',`<span>${'ABC'[i]}</span>${v}`,it.pick===i?'picked':'',i,`aria-pressed="${it.pick===i}"`)).join('')}</div>
 <div class="actions">${it.hint?'<small class="hinted">留意金色下划线</small>':btn('hint',icon('light',17)+' 看线索','link')}${it.pick!=null?btn('submit','确认答案','primary'):btn('reveal','直接看答案','muted')}</div>`}
 </div></div></section>`
}
function compare(q,a){
 const last=s.log.findLast(e=>e.time<a.time&&e.id!==q.id&&family(q).some(x=>x.id===e.id))
 if(!last)return ''
 const prev=library.get(last.id)
 return `<details class="compare"><summary>对照上次的原句</summary>${ref(prev)}<div class="english" lang="en">${marked(prev,true)}</div><p>${translated(prev)}</p></details>`
}
function feedback(q,it,a){
 const p=progress()[q.id],end=run().at===run().items.length-1
 const mistake=!a.hit&&a.pick>=0
 const wrong=it.mode==='judge'?(it.claim===q.good?'':it.claim):it.opts[a.pick]
 let msg=mistake?'换个意思再读一遍':a.hit&&!it.hint?'答对了':outcomes[a.outcome]
 if(it.mode==='judge')msg+=' · '+(it.ans===0?'这句翻译合适':'这句翻译不合适')
 return `<section class="response ${mistake?'error':''}" aria-live="polite"><div class="result">${icon(a.hit?'selected':mistake?'miss':'book',20)}${msg}</div>
 <div class="pair"><strong>${q.target}</strong>${icon('next',18)}<b>${q.good}</b>${tool('word','vol','朗读词组')}</div>
 <p>${mistake&&wrong?`<s>${wrong}</s> · `:''}${q.why}</p>
 <div class="translation"><small>整句翻译</small>${translated(q)}</div>${moreSenses(q)}
 ${compare(q,a)}
 <div class="actions"><small>下次复习 · ${dueLabel(p)}</small>${btn('next',end?'查看小结':'下一题','primary')}</div>
 <div class="bottom">${btn('flag','反馈题目','muted')}</div></section>`
}
function summary(){
 const items=run().items,good=items.filter(x=>x.result.outcome==='independent_correct').length
 const weak=items.filter(x=>x.result.outcome!=='independent_correct')
 return `<section class="list recap"><div class="miniart">${vignette}</div><h1>${good===items.length?'这一组，全部答对':'这一组，自己答对 '+good+' / '+items.length}</h1><p>${weak.length?'先把这 '+weak.length+' 个词义再认一遍。':'下一次到期再答对，记忆就更稳了。'}</p>
 ${items.map(x=>{const q=library.get(x.id);return `<div class="row"><div><b>${q.target}</b>　${q.good}<small>${outcomes[x.result.outcome]} · ${dueLabel(progress()[q.id])}</small></div>${tool('detail','book','回看 '+q.target,'',q.id)}</div>`}).join('')}
 <div class="actions">${items.length>=2?btn('match','词义配对','link'):''}${weak.length?btn('redo','再练薄弱词','soft'):''}${btn('again',s.paused?.[s.exam]?'继续上组':'下一组','primary')}</div></section>`
}
function row(q,sub,action='练习'){return `<div class="row"><div><b>${q.target}</b><small>${sub}</small></div><aside>${tool('detail','book','回看 '+q.target,'',q.id)}${btn('practice',action,'soft',q.id)}</aside></div>`}
function review(){
 const p=progress(),due=active().filter(q=>p[q.id]?.dueAt<=Date.now()).sort((a,b)=>p[a.id].dueAt-p[b.id].dueAt)
 const words=tab==='saved'?wrongWords(s.exam,[],s.saved):wrongWords(s.exam,s.log)
 return `<section class="list review-page"><div class="page-title"><div><h1>词义复习</h1></div>${tool('help','light','复习说明','','review')}</div>
 <div class="due-session"><div><small>到期练习</small><b>${due.length?'今天有 '+due.length+' 个词义待复习':'暂时没有到期词义'}</b></div>${due.length?btn('batch','开始复习','primary',due.slice(0,s.size).map(q=>q.id).join(',')):''}</div>
 <div class="book-toolbar"><div class="tabs">${[['weak','错词本'],['saved','收藏']].map(([v,l])=>btn('tab',l,tab===v?'on':'',v)).join('')}</div>${words.length?btn('meanings',allMeanings?'隐藏全部释义':'显示全部释义','link','','aria-pressed="'+allMeanings+'"'):''}</div>
 <div class="book-count">${words.length} 个单词</div>
 ${words.map(w=>`<article class="word-item"><div class="word-heading"><div><h2 lang="en">${esc(w.word)}</h2>${w.targets.some(x=>x.toLowerCase()!==w.word)?'<small>'+esc(w.targets.join(' / '))+'</small>':''}</div><aside>${tool('say','vol','朗读 '+w.word,'',w.word)}${btn('batch','练习','soft',w.ids.join(','))}</aside></div><details class="word-defs" ${allMeanings?'open':''}><summary>查看释义</summary><p class="tested-senses"><small>语境义</small><b>${esc(w.meanings.join('；'))}</b></p>${dictionaryHTML(w.word)}</details></article>`).join('')||'<div class="empty">'+(tab==='saved'?'点原句旁的星标，把想记的词留在这里。':'答错的词会留在这里，一起记、一起复习。')+'</div>'}</section>`
}

function chart(log){
 const recent=log.slice(-40)
 if(!recent.length)return ''
 return '<h3>最近练习 · 已答对</h3>'+[...new Set(recent.map(e=>library.get(e.id).lane))].map(k=>{
 const a=recent.filter(e=>library.get(e.id).lane===k),n=a.filter(e=>e.outcome==='independent_correct').length
 return '<div class="meter"><span>'+k+'</span><progress max="'+a.length+'" value="'+n+'"></progress><span>'+n+' / '+a.length+'</span></div>'
 }).join('')
}
function records(){
 const log=s.log.filter(x=>library.get(x.id)?.exam===s.exam),counts=learningCounts(s.exam,log)
 return `<section class="list"><div class="page-title"><div><h1>学习记录</h1><p>${exams[s.exam]}</p></div>${tool('help','light','统计说明','','stats')}</div><div class="nums">${[['已练习',counts.learned],['已答对',counts.correct],['已复习',counts.reviewed]].map(([l,n])=>`<div><b>${n}</b><small>${l}</small></div>`).join('')}</div>
 ${chart(log)}<div class="bottom">${btn('export','导出记录','link')}${btn('import','恢复记录','link')}</div><h3>最近作答</h3>
 ${log.slice(-30).reverse().map(e=>{const q=library.get(e.id);return '<div class="row"><div><b>'+esc(q.target)+'</b><small>'+outcomes[e.outcome]+' · '+new Date(e.time).toLocaleDateString()+'</small></div>'+tool('detail','book','回看 '+q.target,'',q.id)+'</div>'}).join('')||'<p>完成一题后即可查看。</p>'}</section>`
}

function draw(){
 nav()
 const lesson=page==='study'&&cur()
 main.className=lesson?'work':''
 main.innerHTML=(volatile?'<small>浏览器无法保存，请导出记录。</small>':'')+(page==='review'?review():page==='stats'?records():lesson?question():summary())
}

function configure(){
 const options=(obj,v)=>Object.entries(obj).map(([id,l])=>`<option value="${id}" ${id==v?'selected':''}>${l}</option>`).join('')
 popup('练习设置',`<label>目标考试<select id="exam">${options(exams,s.exam)}</select></label>
 <label>练习范围<select id="scope">${options(scopes,s.scope)}</select></label>
 <label>练习方式<select id="mode">${options(names,s.mode)}</select></label>
 <label>每组题量<select id="size">${options({3:'3 题',5:'5 题',10:'10 题'},s.size)}</select></label>
 ${btn('apply','开始练习','primary')}`)
}
const prefsMap={sound:'答题与完成提示音',haptic:'轻触反馈（部分手机支持）',quiet:'关闭动效',confirm:'选好后再确认，允许改选'}
function prefs(){
 const voices=englishVoices()
 popup('声音与触感',Object.entries(prefsMap).map(([id,l])=>`<label>${l}<input type="checkbox" id="${id}" ${s[id]?'checked':''}></label>`).join('')+`<label>朗读声音<select id="voice"><option value="">自动选择</option>${voices.map(v=>'<option value="'+esc(v.voiceURI)+'" '+(s.voice===v.voiceURI?'selected':'')+'>'+esc(v.name)+'</option>').join('')}</select></label><label>语速<select id="voiceRate">${[[.82,'舒缓'],[.94,'自然'],[1.05,'轻快']].map(([v,l])=>'<option value="'+v+'" '+((s.voiceRate||.94)===v?'selected':'')+'>'+l+'</option>').join('')}</select></label><div class="actions">${btn('preview',icon('vol',18)+' 试听','link')}${tool('help','light','朗读说明','','voice')}</div>${btn('set','完成','primary')}`)
}

function submit(pick){
 const it=cur()
 if(!it||it.result||pick==null)return
 it.result=assess(it,pick);s.log.push(it.result)
 persist();chime(it.result.hit);draw()
 requestAnimationFrame(()=>$('.response .primary')?.scrollIntoView({block:'nearest'}))
}
function pairing(){
 const left=shuffle(run().items.map(i=>i.id))
 drill={left,right:shuffle(left),done:[],word:'',wrong:''}
 showPairs()
}
function showPairs(){
 const d=drill
 const col=(list,side)=>list.map(id=>btn(side,library.get(id)[side==='left'?'target':'good'],d.done.includes(id)?'paired':(d.word===id&&side==='left')?'picked':(d.wrong===id&&side==='right')?'bad':'',id,d.done.includes(id)?'disabled':'')).join('')
 const end=d.done.length===d.left.length
 popup('词义配对 · '+d.done.length+' / '+d.left.length,`<p aria-live="polite">${end?'整组配好了！':d.wrong?'再想想原句里的意思。':d.word?'为 '+library.get(d.word).target+' 选出本组学过的意思。':'点左侧的词，再点对应的中文。'}</p><div class="pairs"><div>${col(d.left,'left')}</div><div>${col(d.right,'right')}</div></div>${end?btn('close','完成','primary'):''}`)
}
function search(){
 requestController?.abort()
 popup('查词与翻译',`<div class="search-toolbar"><div class="tabs">${[['word','查单词'],['passage','译材料']].map(([v,l])=>btn('search-mode',l,searchMode===v?'on':'',v)).join('')}</div>${tool('help','light','词典与翻译说明','','search')}</div><label class="input-label" for="query">${searchMode==='word'?'输入英文单词或短语':'粘贴英文材料'}</label><textarea id="query" class="${searchMode==='word'?'word-input':''}" maxlength="2500" placeholder="${searchMode==='word'?'例如 account':'在这里粘贴英文…'}" aria-label="${searchMode==='word'?'英文单词或短语':'英文材料'}"></textarea>${btn('find',searchMode==='word'?'查词':'翻译成中文','primary')}<div id="found" aria-live="polite"></div>`)
 const field=$('#query')
 field.addEventListener('input',()=>{requestController?.abort();$('#found').replaceChildren()})
 field.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&searchMode==='word'){e.preventDefault();find()}})
 field.focus()
}
const find=async function(provider='Google'){
 const input=$('#query')?.value.trim(),box=$('#found')
 if(!input||!box)return
 requestController?.abort();requestController=new AbortController()
 const request=requestController
 const retry=error=>'<p role="alert">'+esc(error instanceof SyntaxError?'翻译暂时不可用。':error.message)+'</p>'+btn('find',provider==='Google'?'改用 MyMemory 翻译':'改用 Google 翻译','soft',provider==='Google'?'MyMemory':'Google')
 const activeRequest=()=>!request.signal.aborted&&panel.open&&$('#found')===box
 if(searchMode==='passage'){
  box.innerHTML='<p class="loading">正在翻译…</p>'
  try{const result=await translateText(input,{signal:request.signal,provider});if(activeRequest())box.innerHTML='<div class="material-translation"><small>中文译文 · '+esc(result.source)+'</small><p>'+esc(result.text).replaceAll('\n','<br>')+'</p></div>'}
  catch(e){if(activeRequest())box.innerHTML=retry(e)}
  return
 }
 if(input.length>100||input.split(/\s+/).length>8){box.innerHTML='<p>这段内容较长，请切换到「译材料」。</p>';return}
 const d=lookup(input),evidence=examEvidence(input)
 const grouped=new Map()
 for(const q of evidence.tested){const id=q.url+'|'+q.good;if(!grouped.has(id))grouped.set(id,q)}
 box.innerHTML=`<section class="lookup-definition"><div class="word-heading"><h2 lang="en">${esc(input)}</h2>${tool('say','vol','朗读查询词','',input)}</div>${d?'<small>'+esc(d.headword)+(d.phonetic?' /'+esc(d.phonetic)+'/':'')+'</small>'+dictionaryHTML(input):'<p class="remote-definition">正在查询中文释义…</p>'}</section><h3>真题考法</h3>${grouped.size?[...grouped.values()].map(q=>`<div class="found"><div class="evidence-top"><b>${esc(q.target)} · ${esc(q.good)}</b>${btn('exact','练一题','soft',q.id)}</div>${ref(q)}<p lang="en">${marked(q,false)}</p></div>`).join(''):'<p>暂未收录这个词的真题考点。</p>'}${evidence.mentions.length?'<details class="mentions"><summary>真题原文中还出现过 · '+evidence.mentions.length+' 处</summary>'+evidence.mentions.map(q=>'<div class="found">'+ref(q)+'<p lang="en">'+esc(q.text.replace('___',q.opts?.[q.ans]||''))+'</p></div>').join('')+'</details>':''}`
 if(!d){try{const result=await translateText(input,{signal:request.signal,provider});if(activeRequest())box.querySelector('.remote-definition').textContent=result.text+'（参考译义）'}catch(e){if(activeRequest())box.querySelector('.remote-definition').innerHTML=retry(e)}}
}

function backup(){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...s,runs:{}})],{type:'application/json'}));a.download='语境岛-V4-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function restore(){
 const f=document.createElement('input');f.type='file';f.accept='.json'
 f.onchange=async()=>{
 try{
 const data=JSON.parse(await f.files[0].text())
 if(data.version!==4||!Array.isArray(data.log)||!Array.isArray(data.saved))throw Error()
 const log=data.log.filter(x=>library.has(x.id)&&Number.isFinite(x.time)&&Object.hasOwn(outcomes,x.outcome))
 const seen=new Set(s.log.map(x=>x.time+'|'+x.id))
 const add=log.filter(x=>!seen.has(x.time+'|'+x.id))
 s.runs={};s.paused={};s.log.push(...add);s.log.sort((a,b)=>a.time-b.time);s.saved=[...new Set([...s.saved,...data.saved.filter(x=>library.has(x))])]
 const back=page;create();page=back;persist();draw();toast('已合并 '+add.length+' 条作答')
 }catch{toast('请选择 V4 导出的记录文件')}}
 f.click()
}
function startIds(ids,exact=false){
 panel.close()
 const list=[],used=new Set()
 for(const id of ids){
  const q=library.get(id)
  if(!q||used.has(q.sense))continue
  const x=exact?q:alternate(q,progress(),s.scope==='paper'&&!q.topic?'paper':s.scope==='news'&&q.topic?'news':'mix')
  if(list.some(y=>y.good===x.good||y.target===x.target||y.text===x.text))continue
  list.push(x);used.add(q.sense)
 }
 if(!list.length)return
 s.exam=list[0].exam
 if(run()&&cur()&&!run().paused)s.paused={...s.paused,[s.exam]:run()}
 create(list,s.mode==='ear'?'ear':'mix');run().paused=true;persist();draw();window.scrollTo(0,0)
}
function handle(b){
 let act=b.dataset.act,v=b.dataset.v,it=cur(),q=library.get(it?.id)
 if(!['word','speak','say'].includes(act))stop()
 switch(act){
 case 'study':case 'review':case 'stats':page=act;break
 case 'config':return configure()
 case 'apply':{
 const scope=$('#scope').value,old=s.exam,mode=$('#mode').value,size=+$('#size').value
 s.exam=$('#exam').value;panel.close()
 if(scope!==s.scope||mode!==s.mode||size!==s.size){s.runs={};s.paused={}}
 s.scope=scope;s.mode=mode;s.size=size
 if(!run()||old===s.exam){if(s.paused)delete s.paused[s.exam];create()}
 page='study';break}
 case 'prefs':return prefs()
 case 'set':s.voice=$('#voice').value;s.voiceRate=+$('#voiceRate').value;for(const k of Object.keys(prefsMap))s[k]=$('#'+k).checked
 document.body.classList.toggle('quiet',s.quiet);panel.close();break
 case 'close':requestController?.abort();panel.close();return
 case 'help':{
 const old=document.querySelector('.help-tip'),same=old?.dataset.topic===v
 old?.remove();document.querySelectorAll('[data-act="help"]').forEach(x=>x.setAttribute('aria-expanded','false'))
 if(same)return
 const node=document.createElement('div');node.className='help-tip';node.dataset.topic=v;node.setAttribute('role','note');node.innerHTML=helpText[v]||''
 b.setAttribute('aria-expanded','true');(b.closest('.page-title,.search-toolbar,.actions')||b.parentElement).after(node);return}
 case 'say':return read(v)
 case 'preview':{const priorVoice=s.voice,priorRate=s.voiceRate;s.voice=$('#voice').value;s.voiceRate=+$('#voiceRate').value;read('Take your time. A little practice every day makes a difference.');s.voice=priorVoice;s.voiceRate=priorRate;return}
 case 'meanings':{
 const list=[...document.querySelectorAll('.word-defs')];allMeanings=!list.every(d=>d.open);list.forEach(d=>d.open=allMeanings);b.textContent=allMeanings?'隐藏全部释义':'显示全部释义';b.setAttribute('aria-pressed',String(allMeanings));return}
 case 'search-mode':searchMode=v;return search()
 case 'speak':return read(q.text)
 case 'word':return read(q.target)
 case 'show':it.visible=true;break
 case 'hint':it.hint=true;break
 case 'choose':if(!s.confirm)return submit(+v);it.pick=it.pick===+v?null:+v;break
 case 'submit':return submit(it.pick)
 case 'reveal':return submit(-1)
 case 'save':s.saved=s.saved.includes(v)?s.saved.filter(x=>x!==v):[...s.saved,v];toast(s.saved.includes(v)?'已收藏':'已取消收藏');panel.close();break
 case 'flag':return popup('反馈题目',['释义有歧义','语境不够完整','来源有误'].map(l=>btn('issue',l,'soft',l)).join(''))
 case 'issue':s.issues.push({id:q.id,reason:v,time:Date.now()});panel.close();toast('已记入本机，可随记录导出');break
 case 'next':if(!it?.result)return;run().at++;if(!cur())chime(true,true);break
 case 'again':if(s.paused?.[s.exam]){s.runs[s.exam]=s.paused[s.exam];delete s.paused[s.exam]}else create();break
 case 'redo':return startIds(run().items.filter(x=>x.result.outcome!=='independent_correct').map(x=>x.id),true)
 case 'tab':tab=v;break
 case 'exact':return startIds([v],true)
 case 'practice':case 'batch':return startIds(v.split(','))
 case 'detail':{
 const x=library.get(v)
 return popup('词义回看',`${ref(x)}<p class="english">${marked(x,true)}</p><h3>${x.target} · ${x.good}</h3><div class="translation"><small>整句翻译</small>${translated(x)}</div>${moreSenses(x)}<p>${x.why}</p>${btn('save',s.saved.includes(v)?'取消收藏':'收藏','soft',v)}${btn('practice','再练一次','primary',v)}`)}
 case 'match':return pairing()
 case 'left':drill.word=v;drill.wrong='';return showPairs()
 case 'right':if(!drill.word)return toast('先选左边的词')
 if(drill.word===v){drill.done.push(v);drill.word='';drill.wrong='';chime(true,drill.done.length===drill.left.length)}
 else{drill.wrong=v;chime(false)}return showPairs()
 case 'search':return search()
 case 'find':return find(v||'Google')
 case 'export':return backup()
 case 'import':return restore()
 }
 persist();draw()
 if(['next','again','apply','study','review','stats'].includes(act))window.scrollTo(0,0)
}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-act]');if(b&&!b.disabled)handle(b)})
panel.addEventListener('close',()=>{stop();requestController?.abort()})
main.addEventListener('toggle',e=>{
 if(!e.target.matches('.word-defs'))return
 e.target.querySelector('summary').textContent=e.target.open?'收起释义':'查看释义'
 const button=main.querySelector('[data-act="meanings"]')
 if(!button)return
 allMeanings=!main.querySelector('.word-defs:not([open])')
 button.textContent=allMeanings?'隐藏全部释义':'显示全部释义'
 button.setAttribute('aria-pressed',String(allMeanings))
},true)
document.addEventListener('keydown',e=>{
 if(panel.open||page!=='study'||!cur()||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 let b
 const k='abc'.indexOf(e.key.toLowerCase())
 if(k>=0)b=document.querySelectorAll('.opts button')[k]
 if(e.key==='Enter'&&!e.target.closest('button,a'))b=$('.actions .primary')
 if(b){e.preventDefault();b.click()}
})
document.body.classList.toggle('quiet',s.quiet)
if(!run())create()
draw()

