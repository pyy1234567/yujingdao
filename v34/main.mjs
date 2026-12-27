import {matches} from '../engine/match.mjs'
import {icon} from './icons.mjs'
import papers from '../bank/papers.mjs'
import {exams,skills,kinds,index,source,pool,plan,similar} from '../engine/reader.mjs'
import {outcomes,statuses,normalizeAttempt,rebuildProgress,isDue,coherentPlan,dueCount,outcomeStats,nextDueText} from '../engine/learning.mjs'

const $=s=>document.querySelector(s)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const labels='ABCDEFGHIJKLMNO'
const pct=(n,d)=>d?Math.round(n*100/d)+'%':'—'
const pad=n=>String(n).padStart(2,'0')
const key='isle-v3'
const kindLabel={fill:'选词填空',cloze:'完形填空',read:'阅读理解',sense:'熟词辨义',writing:'写作审题',trans:'翻译热词',paraphrase:'同义改写',listen:'听力原文'}
const noteShort={fill:'从原文里选一个词填进去',cloze:'完形填空节选 · 选出最合适的选项',read:'阅读原文节选 · 不是完整文章',sense:'官方英文报道节选 · 想想这个词在句中的意思',writing:'原创写作模拟 · 先读懂题目关键词',trans:'时政热词 · 选出官方英文译法',paraphrase:'原创同义改写 · 哪句意思最接近'}
const trapKinds=['sense','writing','trans','paraphrase']
const goals={all:'综合练习',traps:'熟词避坑',exam:'真题填空',read:'阅读理解'}
const goalHint={all:'每天混着练一点，不用挑',traps:'阅读、写作、翻译里的熟词',exam:'选词填空和完形填空',read:'读一段原文，再答题'}
function candidatesFor(exam,focus){
 const all=pool(exam,'all')
 if(focus==='traps')return all.filter(q=>trapKinds.includes(q.kind))
 if(focus==='exam')return all.filter(q=>q.kind==='fill'||q.kind==='cloze')
 if(focus==='read')return all.filter(q=>q.kind==='read')
 if(focus==='listen')return all.filter(q=>q.kind==='listen')
 return all
}
function normalizeFocus(focus,exam){
 if(Object.hasOwn(goals,focus)&&(focus==='all'||candidatesFor(exam,focus).length))return focus
 if(focus==='fill'||focus==='cloze'||focus==='phrase'||focus==='word'||focus==='vocab')return 'exam'
 return 'all'
}
let durable=true,stale=false,utterance=null,toastTimer,pendingImport=null,queued=null
let timer={active:0,begin:performance.now(),paused:document.hidden}

function read(k){try{return JSON.parse(localStorage.getItem(k))}catch{durable=false;return null}}
function freshVisit(){return {session:Date.now(),actions:0,impressions:0,firstActions:null,firstMs:null,firstComplete:false}}
let visit=freshVisit()
function emptyState(){return {schema:3,createdAt:Date.now(),exam:'k',focus:'all',size:5,log:[],saved:[],issues:[],visits:[],events:[],exposed:{},run:null,last:null}}
function validOutcome(x){return typeof x==='string'&&Object.hasOwn(outcomes,x)}
function cleanRun(r){
 if(!r||!Array.isArray(r.ids)||!r.ids.length||!r.ids.every(id=>typeof id==='string'&&index.has(id))||!['daily','review','material','practice'].includes(r.mode))return null
 const results=Array.isArray(r.results)?r.results.filter((e,i)=>e&&e.id===r.ids[i]&&validOutcome(e.outcome)).map((e,i)=>({...normalizeAttempt(e),id:r.ids[i]})):[]
 if(results.length>r.ids.length)return null
 if(results.some((e,i)=>results.findIndex(x=>x.id===r.ids[i])!==i))return null
 const at=Math.min(Number.isInteger(r.at)&&r.at>=0?r.at:results.length,r.ids.length-1)
 return {id:String(r.id||'run-'+Date.now()),mode:r.mode,exam:exams[r.exam]?r.exam:index.get(r.ids[0]).exam,focus:typeof r.focus==='string'?r.focus:'all',ids:[...r.ids],at,results,draftPick:Number.isInteger(r.draftPick)&&r.draftPick>=0&&r.draftPick<labels.length?r.draftPick:null,unsure:!!r.unsure,hintUsed:!!r.hintUsed,startedAt:Number(r.startedAt)||Date.now(),planned:r.planned&&typeof r.planned==='object'?{due:Number(r.planned.due)||0,new:Number(r.planned.new)||0}:{due:0,new:0}}
}
function cleanState(raw,{keepRun=true}={}){
 const st=emptyState()
 if(!raw||typeof raw!=='object')return st
 const exam=exams[raw.exam]?raw.exam:'k'
 st.createdAt=Number(raw.createdAt)||Date.now()
 st.exam=exam
 st.focus=normalizeFocus(typeof raw.focus==='string'?raw.focus:'all',exam)
 st.size=Number.isInteger(raw.size)&&raw.size>0?raw.size:5
 st.log=(Array.isArray(raw.log)?raw.log:[]).filter(e=>e&&index.has(e.id)&&Number.isFinite(e.time)).map(normalizeAttempt).filter(e=>validOutcome(e.outcome)).sort((a,b)=>a.time-b.time)
 st.saved=[...new Set((Array.isArray(raw.saved)?raw.saved:[]).filter(id=>index.has(id)))]
 st.issues=(Array.isArray(raw.issues)?raw.issues:[]).filter(x=>x&&index.has(x.id)&&typeof x.reason==='string').slice(-500)
 st.visits=(Array.isArray(raw.visits)?raw.visits:[]).filter(x=>x&&typeof x==='object').slice(-2000)
 st.events=(Array.isArray(raw.events)?raw.events:[]).filter(x=>x&&typeof x.name==='string').slice(-5000)
 st.exposed=Object.fromEntries(Object.entries(raw.exposed&&typeof raw.exposed==='object'?raw.exposed:{}).filter(([id,t])=>index.has(id)&&Number.isFinite(t)).slice(-200))
 st.run=keepRun?cleanRun(raw.run):null
 if(raw.last&&Array.isArray(raw.last.ids)&&Array.isArray(raw.last.results))st.last=raw.last
 return st
}
let migrated=false
let s
const cached=read(key)
if(cached?.schema===3)s=cleanState(cached)
else{
 const old=read('isle-v2-normal')||read('isle-v2-A')||read('isle-v2-B')||(cached?.schema===2?cached:null)
 if(old&&Array.isArray(old.log)){s=cleanState(old,{keepRun:false});migrated=true}
 else s=emptyState()
}
let page=s.run?'quiz':'home',section='due',limit=12
function commit(){
 if(stale)return
 if(s.visits.includes(visit)){}else s.visits.push(visit)
 try{localStorage.setItem(key,JSON.stringify(s))}catch{durable=false}
}
function track(name,details={}){
 s.events.push({...details,name,at:Date.now()})
 if(s.events.length>5000)s.events.splice(0,s.events.length-5000)
}
function toast(t){
 $('#toast').textContent=t;$('#toast').className='show'
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').className='',2800)
}
const boat='<svg viewBox="0 0 44 44" width="40" height="40" fill="none" aria-hidden="true"><rect x="1" y="1" width="42" height="42" rx="13" fill="#239D8B"/><circle cx="31" cy="12.5" r="3.2" fill="#FFE3A1"/><path fill="white" d="M21 7.7c-2.6 5.6-6.6 10.2-12 14.2 4.4-.7 8.3-.2 12 1.7V7.7Z"/><path fill="#A4E6D1" d="M24 13.4c1.7 3 4.6 6 9.7 8.4-3.6-.1-6.1.3-9.7 1.9V13.4Z"/><path fill="white" d="M6.4 25c5.2-.9 11.1.1 15.9 3 5.2-2.7 10.7-3.7 15.4-3l-2.3 5.5c-4.3-.5-8.6.6-13.1 3.7-4.4-2.9-8.8-4.1-13.3-3.7L6.4 25Z"/></svg>'
const art='<div class="art" aria-hidden="true"></div>'
const button=(act,label,cls='',v='',extra='')=>`<button type="button" data-act="${act}" data-value="${esc(v)}" class="${cls}" ${extra}>${label}</button>`
const tool=(act,name,i,cls='')=>button(act,icon(i),'tool '+cls,'',`aria-label="${name}" title="${name}"`)
const back=(act='home',txt='返回学习')=>button(act,icon('chev',16)+txt,'back')
function progressNow(){return rebuildProgress(s.log)}
function freshOrder(list){
 const ranked=plan({exam:s.exam,focus:s.focus,size:list.length,log:[],arm:'A',now:Date.now(),candidates:list})
 // Keep a whole paper in one kind; inside it, easier items come first.
 return [...ranked].sort((a,b)=>a.stage-b.stage)
}
function todayPlan(size=5,now=Date.now()){
 const list=candidatesFor(s.exam,s.focus)
 return coherentPlan({candidates:list,progress:progressNow(),size,now,freshOrder:freshOrder(list),kindOrder:['sense','writing','trans','paraphrase','fill','cloze','read']})
}
function allDue(now=Date.now()){const p=progressNow();return papers.filter(q=>isDue(p[q.id],now)).sort((a,b)=>p[a.id].dueAt-p[b.id].dueAt)}
function elapsed(reset=false){
 const now=performance.now()
 if(!timer.paused)timer.active+=now-timer.begin
 timer.begin=now
 const ms=Math.round(timer.active)
 if(reset){timer.active=0}
 return ms
}

function header(){
 const n=allDue().length
 $('#head').innerHTML=`<div class="mast">${button('home',boat+'<b>语境岛</b>','brand')}<nav>${page==='quiz'?back():button('review',icon('cards',19)+'复习'+(n?' <i>'+n+'</i>':''),page==='review'?'on':'')+button('stats',icon('chart',19)+'学习记录',page==='stats'||page==='records'?'on':'')}</nav></div>`
}
function home(){
 const now=Date.now(),list=candidatesFor(s.exam,s.focus),p=progressNow()
 const today=coherentPlan({candidates:list,progress:p,size:5,now,freshOrder:freshOrder(list),kindOrder:['sense','writing','trans','paraphrase','fill','cloze','read']})
 const running=s.run&&s.run.results.length<s.run.ids.length?s.run:null
 const remaining=running?running.ids.length-running.results.length:0
 const upcoming=list.filter(q=>p[q.id]).sort((a,b)=>p[a.id].dueAt-p[b.id].dueAt)[0]
 const nextWhen=upcoming&&p[upcoming.id].dueAt>now?`下次复习：${nextDueText(p[upcoming.id],now)}。`:'今天先到这儿，明天再来。'
 const sample=pool(s.exam),years=Math.min(...sample.map(q=>q.year))+'\u2013'+Math.max(...sample.map(q=>q.year))+' 年 · 真题与考场熟词'
 const minutes=Math.max(1,Math.ceil(today.items.length*.8))
 return `<div class="learn"><section class="cover">${art}
 <div class="title"><h1>熟词生义</h1><p>考研 · 四六级｜认识这个词，也要读懂这句话。</p></div></section>
 <section class="settings" aria-label="今日学习">
 <div class="rubric"><h2>今日学习</h2><span>${icon('book',16)}${years}</span></div>
 ${running?`<div class="resume-card"><div><small>接着上次</small><p><b>还剩 ${remaining} 题</b>，接着做完就好。</p></div>${button('resume','继续练习','primary')}</div>`
 :today.items.length?`<div class="today-goal"><small>今天 · ${kindLabel[today.kind]||'综合练习'}</small><p><b>${today.items.length}</b> 道题，大约 ${minutes} 分钟</p><span>${today.dueCount?`其中有 ${today.dueCount} 道是之前练过的。`:'同一题型，由易到难。'}</span></div>`
 :`<div class="today-done"><b>今天先到这儿</b><p>${nextWhen}</p></div>`}
 <div class="formrow"><span class="field">目标考试</span><div class="tracks" role="group" aria-label="目标考试">${Object.entries(exams).map(([x,t])=>button('exam',t+(s.exam===x?icon('selected',16):''),'track',x,'aria-pressed="'+(s.exam===x)+'"')).join('')}</div></div>
 <div class="formrow"><div class="line"><span class="field">练习专项</span></div>
 <div class="goal-pick"><span><b>${goals[s.focus]}</b></span>${button('scope','更换专项','link')}</div></div>
 ${!running&&today.items.length?`<div class="start">${button('start','开始今日练习 · '+today.items.length+' 题','primary')}</div>`:''}
 <footer>${button('material',icon('file',16)+'从材料找真题')}<i></i>${button('about',icon('info',16)+'题源与说明')}</footer>
 </section></div>`
}
function cite(q){return `<a class="cite" href="${esc(q.url)}" target="_blank" rel="noopener noreferrer" title="${q.lineage==='real_exam_excerpt'?'查看原题出处':'查看官方出处或出题依据'}">${source(q)}${icon('external',14)}</a>`}
function markClass(e){return e.outcome==='independent_correct'?'ok':e.outcome==='correct_with_hint'?'hint':e.outcome==='skipped'?'skip':'miss'}
function voyage(run,q){
 const n=run.ids.length,cur=run.at,r=run.results
 return `<section class="voyage" aria-label="第 ${cur+1} 题，共 ${n} 题"><span class="stage">${kindLabel[q.kind]}</span><div class="marks">${run.ids.map((id,i)=>`<i class="${i<r.length?markClass(r[i]):i===cur?'now':''}"></i>`).join('')}</div><span class="counter"><b>${pad(cur+1)}</b> / ${pad(n)}</span></section>`
}
function renderText(q,a){
 if(q.target){
  const at=q.text.toLowerCase().indexOf(q.target.toLowerCase())
  const text=at<0?esc(q.text):esc(q.text.slice(0,at))+'<strong class="key">'+esc(q.text.slice(at,at+q.target.length))+'</strong>'+esc(q.text.slice(at+q.target.length))
  return `<div class="prompt" lang="en">${text}</div>${q.stem?`<div class="stem" lang="en">${esc(q.stem)}</div>`:''}`
 }
 const isBlank=!q.stem
 const text=esc(q.text).replace('___',()=>a?'<mark>'+esc(q.opts[q.ans])+'</mark>':'<span class="gap" aria-label="待填空格"></span>')
 return `<div class="prompt" lang="en">${text}</div>${isBlank?'':`<div class="stem" lang="en">${esc(q.stem).replace(/_+/g,' _____')}</div>`}`
}
function resultMeta(outcome){
 return ({independent_correct:{cls:'ok',i:'selected',text:'自己答对'},correct_with_hint:{cls:'hint',i:'light',text:'看提示后答对'},guessed_correct:{cls:'hint',i:'question',text:'有点蒙，但选对了'},incorrect:{cls:'err',i:'miss',text:'答错了'},revealed:{cls:'neutral',i:'question',text:'看了答案'},guided_correct:{cls:'hint',i:'light',text:'先看解析后答对'},corrected_after_feedback:{cls:'hint',i:'light',text:'订正后答对'}})[outcome]||{cls:'neutral',i:'question',text:outcomes[outcome]||'已完成'}
}
function lampReaction(run,a){
 if(a.outcome==='independent_correct'){
  let streak=1
  for(let i=run.at-1;i>=0&&run.results[i].outcome==='independent_correct';i--)streak++
  return streak>=3?'手感来了。连续 3 题自己答对，灯塔一路亮着。':'灯亮了一下。这个词，你认出来了。'
 }
 if(a.outcome==='correct_with_hint')return '提示帮你接上了思路。下次试着不看它。'
 if(a.outcome==='guessed_correct')return '这次有点蒙，但选对了。趁热再认一次。'
 if(a.outcome==='incorrect')return '这次踩了个坑。记住它，比蒙对有用。'
 if(a.outcome==='revealed')return '看懂就好。下次再自己认出来。'
 if(a.outcome==='guided_correct')return '看了解析才想起来，正常的。下次再自己试。'
 return ''
}
function friendlyWhen(entry){
 if(!entry)return ''
 const ms=entry.dueAt-Date.now()
 if(ms>=20*3600e3&&ms<44*3600e3)return '明天'
 return nextDueText(entry,Date.now())
}
function returnCard(entry,a){
 if(!entry)return ''
 const when=friendlyWhen(entry),stable=entry.status==='stable'
 const hint=['correct_with_hint','guided_correct','guessed_correct'].includes(a.outcome)
 const retry=['incorrect','revealed','guided_correct'].includes(a.outcome)
 const cls=stable?'stable':hint?'hint':retry?'retry':'ok'
 const kicker=stable?'已经记牢':'下次再见'
 const note=stable?'之后偶尔回来看看':a.outcome==='guessed_correct'?'趁热再认一次':hint?'不看提示，再认一次':retry?'试着自己认出它':'再认出来，就更稳了'
 return `<div class="return-moment ${cls}" role="status" aria-label="${kicker}，${when}"><small>${kicker}</small><strong>${when}</strong><span>${note}</span></div>`
}
function quiz(){
 const r=s.run,q=index.get(r.ids[r.at]),a=r.results[r.at],star=s.saved.includes(q.id),answered=!!a,selected=r.draftPick
 const next=r.at===r.ids.length-1?'查看小结':'下一题'
 const wordbank=q.opts.length===15
 const canSpeak=!['trans','writing'].includes(q.kind)
 return `${voyage(r,q)}
 <article class="sheet ${wordbank?'words':'choices'} ${answered?'answered':''}"><div class="reading"><div class="topline">${cite(q)}<div class="tools">${canSpeak?tool('speak','朗读英文节选','vol'):''}${tool('save',star?'取消收藏':'收藏本题','star',star?'saved':'')}</div></div>
 <div class="note">${noteShort[q.kind]||kindLabel[q.kind]}<span>${(!q.lineage||q.lineage==='real_exam_excerpt')?(q.exam==='k'?'BrushUP':'懒笔记')+' 收录':q.lineage==='official_excerpt'?'中国政府网英文版':'语境岛原创'}</span></div>
 ${renderText(q,answered)}
 ${!answered&&r.hintUsed?`<div class="hintbox"><b>给你一点提示</b>${q.guide}<small>用了提示，这题先不算自己答对。</small></div>`:''}
 </div>
 <div class="options ${wordbank?'bank':''}" lang="en">${q.opts.map((v,j)=>button('answer',`<b>${labels[j]}</b><span>${esc(v)}</span>${answered&&(j===q.ans||a.pick===j)?icon(j===q.ans?'selected':'miss',18):''}`,answered?(j===q.ans?'right':a.pick===j?'wrong':''):selected===j?'selected':'',j,answered?'disabled':`aria-pressed="${selected===j}"`)).join('')}</div>
 ${answered?feedback(r,q,a):`<div class="action study-actions">
   ${button('hint',icon('light',16)+(r.hintUsed?'提示已打开':'没把握？看提示'),'muted','',r.hintUsed?'disabled':'')}
  ${button('skip',icon('swap',16)+'跳过本题','muted')}
  ${button('reveal','不会，直接看解析','muted')}
  ${button('submit',icon('selected',16)+'确认答案','primary','',selected===null?'disabled':'')}
 </div>`}
 </article>`
}
function feedback(r,q,a){
 const m=resultMeta(a.outcome),next=r.at===r.ids.length-1?'查看小结':'下一题'
 const entry=progressNow()[q.id]
 return `<section class="feedback" tabindex="-1"><div class="result ${m.cls}">${icon(m.i,18)}${m.text}<span>答案 ${labels[q.ans]} · ${esc(q.opts[q.ans])}</span></div>
 <div class="lamp-line ${m.cls}">${icon('light',16)}<span>${lampReaction(r,a)}</span></div>
 ${returnCard(entry,a)}
 <div class="takeaway"><small>记住这个意思</small><p>${q.meaning}</p></div>
 <details class="why-more"><summary>想多知道一点${icon('chev',16)}</summary><div><p>${q.why}</p><div class="guide"><b>中文导读</b>${q.guide}</div><small>解析：${q.explainSource||'语境岛'} · 仅供学习参考</small></div></details>
  </section><div class="action">${button('report',icon('flag',16)+'题目有问题','muted')}${button('next',next,'primary')}</div>`
}
function countOutcomes(results){const c=Object.fromEntries(Object.keys(outcomes).map(k=>[k,0]));for(const e of results)c[e.outcome]++;return c}
function chips(c,keys){return keys.map(k=>`<span class="chip ${k}"><b>${c[k]||0}</b>${outcomes[k]}</span>`).join('')}
function recap(){
 const r=s.last,c=countOutcomes(r.results),graded=r.results.filter(e=>e.outcome!=='skipped').length
 const level=c.independent_correct>=3?'bright':c.independent_correct>0?'on':'dim'
 const lampText=c.independent_correct>=3?`灯塔今晚很亮。这一组，有 ${c.independent_correct} 道题是你自己认出来的。`:c.independent_correct>0?`灯塔亮了。这一组，你靠自己认出了 ${c.independent_correct} 道。`:'今晚灯塔还暗着。没关系，下次再来，让它亮起来。'
 return `<section class="finish lamp-${level}">${art}<div><h1>本轮小结</h1><p>自己答对 <strong>${c.independent_correct}</strong> / ${graded} 题${c.skipped?` · 跳过 ${c.skipped}`:''}</p><p class="lamp-note">${lampText}</p></div></section>
 <div class="outcome-box"><div class="chips">${chips(c,['independent_correct','correct_with_hint','incorrect','revealed','skipped'].filter(k=>c[k]))}</div></div>
 <div class="list">${r.results.map(e=>row(index.get(e.id),outcomes[e.outcome])).join('')}</div><div class="action">${back()}</div>`
}
function outcomeLabel(e){return outcomes[e.outcome]||outcomes[normalizeAttempt(e).outcome]}
function row(q,status){return `<div class="row"><div><small>${source(q)} · ${status}</small><p>${q.meaning}</p></div>${button('details','回看','link',q.id)}</div>`}
function skillLabel(k){return skills[k]||''}
function review(){
 const now=Date.now(),p=progressNow(),all=papers.filter(q=>p[q.id])
 const dueAll=all.filter(q=>isDue(p[q.id],now)).sort((a,b)=>p[a.id].dueAt-p[b.id].dueAt)
 const future=all.filter(q=>!isDue(p[q.id],now)&&p[q.id].status!=='stable').sort((a,b)=>p[a.id].dueAt-p[b.id].dueAt)
 const stable=all.filter(q=>p[q.id].status==='stable').sort((a,b)=>p[a.id].dueAt-p[b.id].dueAt)
 let list=[]
 if(section==='due')list=dueAll
 else if(section==='future')list=future
 else if(section==='stable')list=stable
 else list=s.saved.map(id=>index.get(id)).filter(Boolean)
 const head=section==='due'?'这些是今天该再看一遍的题。答错的、看过提示或解析的，都会重新排进来。':section==='future'?'这些题还没到复习的时候。现在可以回看解析，不过提前重做不算数。':section==='stable'?'能隔开时间连续两次自己答对，就会放在这里。之后还会偶尔回来复习。':'收藏只是方便以后找回来，和会不会没关系。'
 const rowHtml=list.slice(0,limit).map(q=>{
  if(section==='saved')return row(q,skillLabel(q.skill))
  const e=p[q.id],due=isDue(e,now),status=section==='stable'?'已经记牢':`${statuses[e.status]} · ${nextDueText(e,now)}`
  return `<div class="row"><div><small>${source(q)} · ${status}</small><p>${q.meaning}</p></div>${due?button('practiceOne','复习','mini',q.id):''}${button('details','回看','link',q.id)}</div>`
 }).join('')
 const moreBtn=list.length>limit?button('more','显示更多'+icon('chev',16),'link more'):''
 return `<div class="sub">${back()}<h1>复习</h1><div class="tabs review-tabs">${button('tab','今天要复习 '+dueAll.length,section==='due'?'on':'','due')+button('tab','之后复习 '+future.length,section==='future'?'on':'','future')+button('tab','已经记牢 '+stable.length,section==='stable'?'on':'','stable')+button('tab','收藏 '+s.saved.length,section==='saved'?'on':'','saved')}</div>
 ${section==='due'&&dueAll.length?`<div class="action"><p>${dueAll.length} 道题今天该复习了</p>${button('batchReview','开始复习','primary')}</div>`:''}
 ${list.length?`<p class="section-note">${head}</p>${rowHtml}${moreBtn}`:empty(section==='due'?'今天没有要复习的题。去练几道新的，或者看看之后要复习什么。':section==='future'?'之后要复习的题会出现在这里。':section==='stable'?'还没有已经记牢的题。隔开时间连续两次自己答对，就会出现在这里。':'还没有收藏。在题目右上角点星标就能收藏。')}</div>`
}
function records(){
 const now=Date.now(),p=progressNow(),st=outcomeStats(s.log,p,now),c=Object.fromEntries(Object.keys(outcomes).map(k=>[k,st[k]||0]))
 const first=s.log.map(normalizeAttempt).filter(e=>e.outcome!=='skipped'&&e.outcome!=='corrected_after_feedback'&&e.outcome!=='guided_correct')
 const bars=Object.entries(kindLabel).filter(([k])=>k!=='listen').map(([k,t])=>{
  const a=first.filter(e=>index.get(e.id).kind===k),ind=a.filter(e=>e.outcome==='independent_correct').length
  return a.length?`<div class="bar"><span>${t}</span><div><i style="width:${pct(ind,a.length)}"></i></div><span>${ind} / ${a.length}</span></div>`:''
 }).join('')
 return `<div class="sub">${back()}<h1>学习记录</h1>
 <div class="numbers">${[['练过的题',st.unique],['自己答对的比例',st.independentRate===null?'—':st.independentRate+'%'],['今天该复习',st.due],['已经记牢',st.stable]].map(([t,n])=>`<div><strong>${n}</strong><small>${t}</small></div>`).join('')}</div>
 <div class="outcome-box"><h2>答题情况</h2><div class="chips">${chips(c,['independent_correct','correct_with_hint','incorrect','revealed','guided_correct','skipped'])}</div><p>只有没看提示、没看解析，第一次就选对，才算自己答对。看了提示或解析再答对，都不会算进去。</p></div>
 ${st.graded?`<div class="journal"><section><h2>各题型的情况</h2><p class="muted">按做过的次数算，订正和跳过不算。</p>${bars}</section><section><h2>最近做过</h2>${[...s.log].reverse().slice(0,limit).map(e=>row(index.get(e.id),outcomeLabel(e))).join('')}${s.log.length>limit?button('more','显示更多'+icon('chev',16),'link more'):''}</section></div>`:empty('做完第一题后，这里会慢慢记下你的情况。')}
 <footer>${button('export',icon('down',16)+'保存学习记录')}${button('import',icon('file',16)+'从文件恢复')}</footer>
 <p class="fineprint">保存下来的文件，可以在别的浏览器或电脑上接着用。里面只有你的练习记录，不会保存你粘贴到“从材料找真题”的英文原文。</p>
 <input id="importFile" type="file" accept="application/json,.json" hidden>
 </div>`
}
function dialog(title,body){
 const d=$('#panel')
 d.innerHTML=`<div class="rubric"><h2 id="panel-title">${title}</h2>${tool('close','关闭','close')}</div>${body}`
 if(!d.open)d.showModal()
}
function stop(){if(utterance){speechSynthesis.cancel();utterance=null}}
function draw(reset=true){
 stop()
 if(page==='quiz'&&!s.run)page='home'
 header()
 const render={home,quiz,recap,review,records,stats:records}[page]||home
 $('#main').innerHTML=(durable?'':'<p role="alert">这个浏览器没能保存进度。离开前请先到“学习记录”里保存学习记录。</p>')+render()
 if(reset)window.scrollTo({top:0,behavior:'instant'})
}
function start(list,mode='practice',planned={due:0,new:0}){
 if(!list.length)return
 if(s.run&&s.run.results.length<s.run.ids.length){
  queued=()=>launch(list,mode,planned)
  dialog('上次还没做完','<p>要先接着上次做，还是开始新的一组？已经答过的题都会留着。</p><div class="action">'+button('resume','接着上次','link')+button('replace','开始新的一组','primary')+'</div>')
 }else launch(list,mode,planned)
}
function launch(list,mode='practice',planned={due:0,new:0}){
 s.run={id:'run-'+Date.now(),mode,exam:s.exam,focus:s.focus,ids:list.map(x=>x.id),at:0,results:[],draftPick:null,unsure:false,hintUsed:false,startedAt:Date.now(),planned}
 page='quiz';promptView()
}
function promptView(){
 elapsed(true)
 visit.impressions++
 const r=s.run,q=r&&index.get(r.ids[r.at])
 if(!r||!q){s.run=null;page='home';commit();draw();return}
 track('item_presented',{session:visit.session,itemId:q.id,position:r.at,mode:r.mode,fresh:!progressNow()[q.id]})
 commit();draw()
}
function selectedTick(){visit.actions++}
function submit(){
 const r=s.run
 if(!r||r.results[r.at])return
  if(r.draftPick===null){toast('先选一个答案，再点确认。');return}
 const q=index.get(r.ids[r.at]),pick=r.draftPick,hit=pick===q.ans,ms=elapsed(true),now=Date.now(),p=progressNow(),wasDue=isDue(p[q.id],now),guided=!!s.exposed[q.id]&&(!p[q.id]||s.exposed[q.id]>p[q.id].lastAt)
 const outcome=hit?(r.hintUsed?'correct_with_hint':guided?'guided_correct':'independent_correct'):'incorrect'
 const e={id:q.id,pick,hit,outcome,hintUsed:r.hintUsed,guided,confidence:r.unsure?'unsure':null,time:now,elapsedMs:ms,mode:r.mode,skill:q.skill,exam:q.exam,session:visit.session,runId:r.id,fresh:!p[q.id]}
 s.log.push(e);r.results.push(e);delete s.exposed[q.id]
 if(visit.firstMs===null){visit.firstMs=ms;visit.firstActions=visit.actions}
 if(r.at===r.ids.length-1)visit.firstComplete=true
 track('answer_submitted',{session:visit.session,itemId:q.id,runId:r.id,outcome,correct:hit,hintUsed:r.hintUsed,guided,confidence:e.confidence,elapsedMs:ms,wasDue})
 if(r.mode==='review'&&wasDue)track('review_completed',{session:visit.session,itemId:q.id,outcome,daysDue:Math.floor((now-p[q.id].dueAt)/86400000)})
 const np=progressNow()[q.id]
 if(np)track('review_scheduled',{session:visit.session,itemId:q.id,status:np.status,dueAt:np.dueAt,streak:np.streak})
 track('explanation_viewed',{session:visit.session,itemId:q.id,runId:r.id,outcome})
 const boxPromise=now
 r.draftPick=null;r.unsure=false
 commit();draw(false)
 const box=$('.feedback');if(box)box.focus({preventScroll:true})
 if($('.action')&&$('.action').getBoundingClientRect().bottom>innerHeight-12)$('.action').scrollIntoView({block:'end'})
}
function reveal(){
 const r=s.run;if(!r||r.results[r.at])return
 dialog('要看解析吗？','<p>看了解析，这题先不算自己答对，明天会再遇见它。想再想想，就先不打开。</p><div class="action">'+button('close','我再想想','link')+button('confirmReveal','看解析','primary')+'</div>')
}
function confirmReveal(){
 const r=s.run;if(!r||r.results[r.at])return
 const q=index.get(r.ids[r.at]),p=progressNow(),now=Date.now(),ms=elapsed(true),wasDue=isDue(p[q.id],now)
 const e={id:q.id,pick:-1,hit:false,outcome:'revealed',hintUsed:r.hintUsed,guided:false,confidence:r.unsure?'unsure':null,time:now,elapsedMs:ms,mode:r.mode,skill:q.skill,exam:q.exam,session:visit.session,runId:r.id,fresh:!p[q.id]}
 s.log.push(e);r.results.push(e);delete s.exposed[q.id]
 if(visit.firstMs===null){visit.firstMs=ms;visit.firstActions=visit.actions}
 if(r.at===r.ids.length-1)visit.firstComplete=true
 track('answer_submitted',{session:visit.session,itemId:q.id,runId:r.id,outcome:'revealed',correct:false,hintUsed:r.hintUsed,guided:false,confidence:e.confidence,elapsedMs:ms,wasDue})
 if(r.mode==='review'&&wasDue)track('review_completed',{session:visit.session,itemId:q.id,outcome:'revealed'})
 const np=progressNow()[q.id];if(np)track('review_scheduled',{session:visit.session,itemId:q.id,status:np.status,dueAt:np.dueAt,streak:np.streak})
 r.draftPick=null;r.unsure=false;commit();draw(false)
 const box=$('.feedback');if(box)box.focus({preventScroll:true})
}
function skip(){
 const r=s.run;if(!r||r.results[r.at])return
 const q=index.get(r.ids[r.at]),now=Date.now(),ms=elapsed(true),p=progressNow()
 const e={id:q.id,pick:null,hit:null,outcome:'skipped',hintUsed:r.hintUsed,guided:false,confidence:r.unsure?'unsure':null,time:now,elapsedMs:ms,mode:r.mode,skill:q.skill,exam:q.exam,session:visit.session,runId:r.id,fresh:!p[q.id]}
 s.log.push(e);r.results.push(e)
 track('answer_submitted',{session:visit.session,itemId:q.id,runId:r.id,outcome:'skipped',elapsedMs:ms})
 r.draftPick=null;r.unsure=false
 if(r.at===r.ids.length-1){finishRun();return}
 r.at++;r.hintUsed=false;promptView()
}
function next(){
 const r=s.run;if(!r||!r.results[r.at])return
 if(r.at+1===r.ids.length){finishRun();return}
 r.at++;r.hintUsed=false;r.draftPick=null;r.unsure=false;promptView()
}
function finishRun(){
 const r=s.run;r.finishedAt=Date.now();s.last=r;s.run=null;page='recap'
 track('session_finished',{session:visit.session,runId:r.id,mode:r.mode,outcomes:countOutcomes(r.results)})
 commit();draw()
}
function download(data,filename){
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function save(id){
 const has=s.saved.includes(id);s.saved=has?s.saved.filter(x=>x!==id):[id,...s.saved]
  commit();draw(false);toast(has?'已取消收藏':'已收藏')
}
function markExposed(id){
 // Looking up an answer outside a graded attempt is remembered as guided exposure.
 if(!s.exposed[id])s.exposed[id]=Date.now()
}
function details(q){
 const p=progressNow(),e=p[q.id],now=Date.now()
 const show=s.exposed[q.id]&&(!e||s.exposed[q.id]>e.lastAt)
 dialog('看看这道题',`${cite(q)}<div class="evidence dialog-evidence"><small>${show?'你已经看过原文和解析':'原文和解析'}</small>${renderText(q,true)}</div><div class="guide"><b>中文导读</b>${q.guide}</div><p>${q.meaning}${q.why}</p>
 <div class="dialog-state">${e?statuses[e.status]+' · '+nextDueText(e,now):'还没做过'}${show?' · 已经看过解析，之后答对就不算自己答对了':''}</div>
 <div class="action">${button('bookmark',s.saved.includes(q.id)?'取消收藏':'收藏本题','muted',q.id)}${isDue(e,now)||!e?button('practiceOne',isDue(e,now)?'开始复习':'练这道','primary',q.id):button('close','知道了','primary')}</div>`)
 // Any explanation viewed outside a graded attempt is remembered as guided exposure.
 if(s.exposed[q.id]===undefined){s.exposed[q.id]=Date.now();commit()}
}
function similarNew(q){return similar(q.id,s.log).filter(x=>!progressNow()[x.id])[0]}
function scopeDialog(){
 const options=Object.entries(goals).filter(([k])=>k==='all'||candidatesFor(s.exam,k).length).map(([k,label])=>button('focus',`<span class="scope-choice"><b>${label}</b><small>${goalHint[k]}</small></span>`,s.focus===k?'scope-option on':'scope-option',k)).join('')
 dialog('想专门练哪一类？',`<p>不选也没关系，综合练习就挺好。想集中补一块，再挑一个：</p><div class="scope-list">${options}</div><p class="fineprint">现在选的是${exams[s.exam]}。换考试后，会回到综合练习。</p>`)
}
function empty(t){return `<div class="empty">${art}<p>${t}</p>${button('home','去学习','primary')}</div>`}
function poolMenu(obj){return menu(obj)}

function speak(q){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance)return toast('这个浏览器暂时不能朗读')
 const btn=$('[data-act="speak"]');if(!btn)return
 if(utterance){stop();btn.innerHTML=icon('vol');return}
 const word=s.run.results[s.run.at]?q.opts[q.ans]:'blank'
 const u=new SpeechSynthesisUtterance((q.text+' '+q.stem).replace(/_+/g,word));u.lang='en-US';u.rate=.88
  utterance=u;btn.innerHTML=icon('stop');u.onend=u.onerror=event=>{if(utterance===u){utterance=null;if(btn.isConnected)btn.innerHTML=icon('vol');if(event.error)toast('朗读用不了，可能是这台设备没有英语语音')}};speechSynthesis.speak(u)
}
async function restoreFile(file){
 if(!file)return
 try{
   if(file.size>5*1024*1024)throw Error('这个文件太大了')
  const data=JSON.parse(await file.text());const raw=data&&data.state?data.state:data
  if(!raw||![2,3].includes(raw.schema)||!Array.isArray(raw.log))throw Error('不是语境岛备份')
  pendingImport=cleanState(raw,{keepRun:false});pendingImport.exam=exams[raw.exam]?raw.exam:'k'
  pendingImport.last=null
  dialog('要恢复这份记录吗？',`<p>恢复后，会用文件里的 <b>${pendingImport.log.length}</b> 条练习记录替换现在的进度，收藏也会一起回来。现在的进度不会合并进去。</p><div class="action">${button('close','先不恢复','link')}${button('confirmImport','恢复记录','primary')}</div>`)
 }catch(err){toast('这个文件没法恢复：'+String(err.message).slice(0,48))}
 finally{$('#importFile')&&($('#importFile').value='')}
}
function doImport(){
 if(!pendingImport)return
 s=pendingImport;pendingImport=null;visit=freshVisit();page='home';section='due';track('backup_restored',{session:visit.session,log:s.log.length});commit();draw();toast('学习记录已经回来了')
}
function about(){
 const count=k=>papers.filter(q=>q.kind===k).length,pages=new Set(papers.map(q=>q.url)).size
 dialog('关于语境岛',`<p>语境岛只专注一件事：<b>熟词生义</b>。有些词你明明认识，放进考场句子却换了意思：作文题里的 just 可能不是“刚刚”，address 不是“地址”；翻译里的“新质生产力”“银发经济”也不能逐字硬译；阅读里一个不起眼的词，常常决定整段理解。这里就是把这些容易丢分的地方单独拎出来练。</p>
 <p>现在一共有 ${index.size} 道题：选词填空 ${count('fill')}、完形填空 ${count('cloze')}、阅读理解 ${count('read')}、熟词辨义 ${count('sense')}、写作审题 ${count('writing')}、翻译热词 ${count('trans')}、同义改写 ${count('paraphrase')}。</p>
 <h3>题和解析从哪里来</h3><p>前 ${count('fill')+count('cloze')+count('read')} 道是历年真题节选，来自懒笔记和 BrushUP 的公开整理页面，原来的选项顺序、出处和参考答案都保留了；解析节选自原页面。新增的 4 道阅读熟词题摘自中国政府网英文版的 2026 年报道；写作审题和同义改写是语境岛写的原创模拟题，不是真题；时政热词题依据中国政府网英文版的官方表述。每道题都留了链接，可以点开核对。</p>
 <h3>这里练的是什么</h3><p>有句中的熟词、考场的写作题干、时政热词和同义改写，也有真题里的选词与完形。它们不是整套试卷，也没有听力；主要帮你认出词在具体语境里的意思，不替代系统备考。</p>
 <h3>怎样算学会</h3><p>先自己选。哪次不用提示、不等解析就认出来，就是你自己答对的。隔一天再见还能认出来，就是真的记住了。提示和解析随时可以用，不丢人；它们只是不会替你点亮灯塔。</p>
 <h3>你的记录</h3><p>练习、用时和复习安排只存在当前浏览器里，不会上传。可以在“学习记录”里把记录保存成文件，换设备后再恢复。题目和解析的权利归原作者，答案有疑问可以在答题后点“题目有问题”，反馈也只留在当前浏览器。</p>`)
}
function materialDialog(){
 dialog('从材料找真题',`<p>把一段英文贴进来，看看里面有哪些说法在真题里出现过。只是帮你找相关的题，不判断这个词在文中是什么意思。这段文字不会被保存。</p><textarea id="material" maxlength="5000" aria-label="英文材料" placeholder="把英文段落贴在这里（最多 5,000 个字符）"></textarea><div class="action"><small>只会看前 5,000 个字符</small>${button('match','找一找','primary')}</div><div id="links" aria-live="polite"></div>`)
}
function materialResults(text){
 const result=matches(text)
 return result.length?'<small>下面这些只是可能相关的题，同一个词在文中的意思可能不一样。</small>'+result.map(m=>`<div class="row"><div><strong>${esc(m.form)}</strong><br><small>${source(index.get(m.id))}</small></div>${button('details','看看用法','link',m.id)}${button('practiceOne','去做这题','mini',m.id)}</div>`).join(''):'没有找到眼熟的表达，换个段落再试试。'
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-act]')
 if(!b||b.disabled)return
 const {act,value:v}=b.dataset,r=s.run,q=r&&index.get(r.ids[r.at])
 if(stale){location.reload();return}
 selectedTick()
 if($('#panel').open&&!['match','noop'].includes(act))$('#panel').close()
 switch(act){
  case 'close':return
  case 'home':page='home';section='due';limit=12;commit();draw();return
  case 'review':page='review';section='due';limit=12;draw();return
  case 'stats':case 'records':page='records';limit=12;draw();return
  case 'exam':s.exam=v;s.focus='all';break
  case 'size':return
  case 'scope':return scopeDialog()
  case 'focus':if(Object.hasOwn(goals,v)&&(v==='all'||candidatesFor(s.exam,v).length)){s.focus=v;limit=12};break
  case 'start':return start(todayPlan().items,'daily',{due:todayPlan().dueCount,new:todayPlan().newCount})
  case 'resume':
    if(!s.run){toast('没有可继续的练习');return}
    page='quiz';track('session_resumed',{session:visit.session,runId:s.run.id});return promptView()
  case 'replace':return queued?.()
  case 'save':return save(q.id)
  case 'bookmark':markExposed(v);return save(v)
  case 'hint':
    if(!r||r.results[r.at]||r.hintUsed)return
    r.hintUsed=true;track('hint_opened',{session:visit.session,itemId:r.ids[r.at],runId:r.id,tier:1,atMs:elapsed()});break
  case 'speak':return speak(q)
  case 'confidence':
    if(!r||r.results[r.at])return
    r.unsure=!r.unsure;track('confidence_marked',{session:visit.session,itemId:r.ids[r.at],unsure:r.unsure});break
  case 'answer':
    if(!r||r.results[r.at])return
    {const j=Number(v);if(!Number.isInteger(j)||j<0||j>=q.opts.length)return;r.draftPick=j;track('option_selected',{session:visit.session,itemId:q.id,runId:r.id,optionId:labels[j],selectionCount:1,elapsedMs:elapsed()})}
    break
  case 'submit':return submit()
  case 'reveal':return reveal()
  case 'confirmReveal':return confirmReveal()
  case 'skip':return skip()
  case 'next':return next()
  case 'details':return details(index.get(v))
  case 'practiceOne':return start([index.get(v)],isDue(progressNow()[v],Date.now())?'review':'practice',{due:0,new:0})
  case 'other':{const x=index.get(v);if(x)return start([x],'practice',{due:0,new:0});return}
  case 'batchReview':{const list=allDue().slice(0,10);return start(list,'review',{due:list.length,new:0})}
  case 'tab':section=v;limit=12;break
  case 'more':limit+=12;break
  case 'export':commit();return download({...s,exportedAt:new Date().toISOString()},'isle-v3-backup-'+Date.now()+'.json')
  case 'import':$('#importFile').click();return
  case 'confirmImport':return doImport()
  case 'material':return materialDialog()
  case 'match':$('#links').innerHTML=materialResults($('#material').value);return
  case 'report':return dialog('哪里觉得不对？','<p>你的反馈只会留在当前浏览器里，不会自动发给别人。</p>'+['题目或原文有误','上下文不够','答案不确定','解析没看懂','中文提示太直接'].map(reason=>button('issue',reason,'issue',reason)).join(''))
  case 'issue':
    if(!q)return
    s.issues.push({time:Date.now(),id:q.id,reason:v,outcome:r.results[r.at]?.outcome||null});track('item_feedback',{session:visit.session,itemId:q.id,reason:v});commit();toast('已经记下，谢谢你');return
  case 'about':return about()
 }
 commit();draw(false)
})
document.addEventListener('change',e=>{
 if(e.target.id==='importFile')return restoreFile(e.target.files?.[0])
})
document.addEventListener('visibilitychange',()=>{
 const now=performance.now();if(document.hidden){if(!timer.paused){timer.active+=now-timer.begin;timer.paused=true}stop()}else if(timer.paused){timer.begin=now;timer.paused=false}
})
window.addEventListener('storage',e=>{
 if(e.key!==key)return
 stale=true;stop();dialog('学习记录在别处更新了','<p>刷新一下，免得两边的进度对不上。</p>'+button('reload','刷新','primary'))
})
document.addEventListener('keydown',event=>{
 if(page!=='quiz'||event.ctrlKey||event.metaKey||event.altKey||event.repeat||$('#panel').open||stale)return
 const r=s.run;if(!r)return
 if(event.key==='Enter'){
  event.preventDefault()
  if(r.results[r.at])next();else if(r.draftPick!==null)submit()
  return
 }
 if(r.results[r.at]||event.key.length!==1)return
 const letter=labels.indexOf(event.key.toUpperCase())
 if(letter>=0){
  event.preventDefault();const target=document.querySelectorAll('.options button')[letter];if(target)target.click()
 }
})
if(s.run)visit.impressions++
commit();draw()
if(migrated)toast('已经换成新版：以前的答题记录都还在；上次没做完的那一轮，再从开头做一次。')
