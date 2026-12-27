import dictionary from '../bank/dictionary.mjs'
import translations from '../bank/translations.mjs'
import edits from '../bank/translation-edits.mjs'
import {cards,library} from './path.mjs'
import papers from '../bank/papers.mjs'

const phrases=Object.fromEntries(`
absorbed in|be absorbed in|专心于；沉浸于
access to|access to|接近或进入的机会；使用或获取的权利
accounted for|account for|占（比例）；解释；说明原因
adjust for|adjust for|对……作调整；控制……的影响
bear this in mind|bear in mind|记住；牢记
bring … to light|bring to light|揭露；使人发现
broader picture|broader picture|全局；更广泛的情况
calls for|call for|要求；需要；呼吁；去接某人
cast a shadow over|cast a shadow over|给……蒙上阴影；对……产生不利影响
come at a cost|come at a cost|需要付出代价
coming across as|come across as|给人以……的印象
command centers|command center|指挥中心；控制中心
confused with|confuse with|把……与……混淆；误认为
dictated by|dictate|由……决定；受……支配
dipping into|dip into|略加浏览；涉猎；动用（积蓄）
drowned out|drown out|（声音）盖过；淹没
engaging in|engage in|从事；参与
factored in|factor in|将……考虑在内
flagged up|flag up|标记；提醒人们注意
geared towards|gear towards|以……为目标；使适合
hinted at|hint at|暗示；略微提及
inclined to|inclined to|倾向于；有……意愿
lead study author|lead study author|研究主要作者
leads to|lead to|导致；通向
levels out|level out|趋于平稳；变平
lumped in with|lump in with|把……混为一类
making ends meet|make ends meet|使收支平衡；勉强维持生活
measures of fluid intelligence|measures of fluid intelligence|流体智力测评
meeting point|meeting point|会面地点；交汇点
outer shell|outer shell|外壳；外在防护；比喻心理防线
overflowing with|overflow with|充满；洋溢着
passed themselves off as|pass off as|冒充；假称
paved the way|pave the way|铺路；创造条件
presented as|present as|呈现为；描述为
presented with|present with|给以；使面临
removed from|removed from|远离；与……大不相同
reneging on|renege on|违背（承诺或协议）
served up|serve up|端上（食物）；提供
shows up|show up|出现；显露；使难堪
started out|start out|开始；起初是；出发
stems from|stem from|起源于；源于
stock up on|stock up on|大量储备；备足
the case|the case|实际情况；相关案件
took over|take over|接管；接替；占据主导
volume of work|volume of work|工作量
went by|go by|（时间）流逝；经过；依据
wouldn't hurt|wouldn't hurt|不妨；做了也无妨
`.trim().split('\n').map(line=>{const [word,base,meanings]=line.split('|');return [word,{word,base,meanings,phonetic:'',forms:[]}]}))
for(const d of Object.values(phrases))phrases[d.base]??=d
const curated={
 account:'n. 账户、账目、记述、解释\nv. 认为、视为\naccount for 占比、解释原因',
 remain:'v. 保持、仍然是、留下、剩余\nremains 遗迹、遗体',
 plant:'n. 植物、工厂、发电站、成套设备\nv. 种植、安放、植入',
 rate:'n. 比率、速度、费用、等级\nv. 评分、评价、划分等级',
 bid:'n. 出价、投标、尝试、争取\nv. 出价、竞标、努力争取',
 address:'n. 地址、演说\nv. 应对、处理、向……讲话、称呼',
 subject:'n. 主题、学科、受试者、主语\nv. 使遭受、使服从\nadj. 受……影响的',
 'run on':'靠……运转、持续不停、说个没完',
 'call for':'要求、需要、呼吁、去接某人'
}
const forms=new Map()
for(const d of Object.values(dictionary))for(const form of d.forms)if(!forms.has(form))forms.set(form,d.word)
const normalize=text=>text.trim().toLowerCase().replace(/\s+/g,' ')
export function wordKey(word){
 const w=normalize(word),d=phrases[w]||dictionary[w]
 return d?.base||d?.word||forms.get(w)||w
}
export function lookup(word){
 const w=normalize(word),d=phrases[w]||dictionary[w]||dictionary[forms.get(w)]
 if(!d||!d.meanings)return null
 const cleaned=curated[d.base||w]
 if(typeof cleaned==='string')return {word:w,headword:d.base||w,phonetic:dictionary[d.base]?.phonetic||d.phonetic,meanings:cleaned}
 if(phrases[w])return {word:w,headword:d.base,phonetic:'',meanings:d.meanings}
 const base=dictionary[d.base]
 const main=base||d
 const extra=base&&d.word!==base.word&&!/的(?:过去|复数|第三人称|现在分词)/.test(d.meanings)?d.meanings:''
 return {word:w,headword:d.base||d.word,phonetic:main.phonetic,meanings:[main.meanings,extra].filter(Boolean).join('\n')}
}
export function fullTranslation(q){return edits[q.origin||q.id]||translations[q.origin||q.id]||''}
export function senses(word){
 const key=wordKey(word)
 return [...new Set(cards.filter(q=>wordKey(q.target)===key).map(q=>q.good))]
}
export function wrongWords(exam,log,saved=[]){
 const groups=new Map()
 const history=log.filter(e=>e.outcome==='incorrect'&&library.get(e.id)?.exam===exam)
 const ids=saved.length?saved:history.slice().reverse().map(e=>e.id)
 for(const id of ids){
  const q=library.get(id)
  if(!q||q.exam!==exam)continue
  const key=wordKey(q.target)
  const group=groups.get(key)||{word:key,ids:[],targets:[],meanings:[]}
  if(!group.ids.some(x=>library.get(x).sense===q.sense))group.ids.push(id)
  if(!group.targets.includes(q.target))group.targets.push(q.target)
  if(!group.meanings.includes(q.good))group.meanings.push(q.good)
  groups.set(key,group)
 }
 return [...groups.values()]
}
export function learningCounts(exam,log){
 const learned=new Set(),correct=new Set(),reviewed=new Set()
 for(const e of log){
  const q=library.get(e.id)
  if(!q||q.exam!==exam||e.outcome==='skipped')continue
  if(learned.has(q.sense)&&e.pick!==-1&&e.outcome!=='revealed')reviewed.add(q.sense)
  learned.add(q.sense)
  if(e.outcome==='independent_correct')correct.add(q.sense)
 }
 return {learned:learned.size,correct:correct.size,reviewed:reviewed.size}
}
const wordTokens=text=>normalize(text).match(/[a-z]+(?:'[a-z]+)?/g)||[]
export function examEvidence(word){
 const key=wordKey(word),multi=key.includes(' ')
 const contains=text=>multi?(' '+normalize(text).replace(/[^a-z' ]/g,' ')+' ').includes(' '+key+' '):wordTokens(text).some(w=>wordKey(w)===key)
 const tested=cards.filter(q=>!q.topic&&(wordKey(q.target)===key||contains(q.target)))
 const covered=new Set(tested.map(q=>q.url+'|'+q.text))
 const seen=new Set()
 const mentions=papers.filter(q=>{
  if(q.exam==='all'||q.id.startsWith('trap-'))return false
  const text=q.text.replace('___',q.opts?.[q.ans]||'')
  const id=q.url+'|'+text
  if(seen.has(id)||covered.has(id)||!contains(text))return false
  seen.add(id);return true
 })
 return {tested:tested.sort((a,b)=>b.year-a.year),mentions:mentions.sort((a,b)=>b.year-a.year)}
}
export function translationChunks(text,limit=450){
 const out=[];let chunk=''
 const bytes=s=>new TextEncoder().encode(s).length
 for(const token of text.match(/\S+\s*/g)||[]){
  if(bytes(token)>limit){
   if(chunk){out.push(chunk.trim());chunk=''}
   for(const char of token){if(bytes(chunk+char)>limit){out.push(chunk);chunk=''}chunk+=char}
  }else if(bytes(chunk+token)>limit){out.push(chunk.trim());chunk=token}
  else chunk+=token
 }
 if(chunk.trim())out.push(chunk.trim())
 return out
}
export const translateText=async function(text,{fetcher=globalThis.fetch,signal,storage,provider='MyMemory'}={}){
 const input=text.trim()
 if(!input)throw Error('请先输入英文。')
 const local=cards.find(q=>normalize(q.text)===normalize(input))
 if(local)return {text:fullTranslation(local).replace(/\[\[|\]\]/g,''),source:'题库译文'}
 const google=provider==='Google'
 const key='isle-translation-v43:'+provider+':'+input
 try{if(storage===undefined)storage=globalThis.localStorage;const hit=storage?.getItem(key);if(hit)return {text:hit,source:provider}}catch{}
 const output=[]
 for(const chunk of translationChunks(input)){
  if(signal?.aborted)throw new DOMException('Aborted','AbortError')
  const controller=new AbortController(),abort=()=>controller.abort()
  signal?.addEventListener('abort',abort,{once:true})
  const timeout=setTimeout(abort,12000)
  try{
   const url=google?'https://translate.googleapis.com/translate_a/single?'+new URLSearchParams({client:'gtx',sl:'en',tl:'zh-CN',dt:'t',q:chunk}):'https://api.mymemory.translated.net/get?'+new URLSearchParams({q:chunk,langpair:'en|zh-CN'})
   const r=await fetcher(url,{signal:controller.signal,referrerPolicy:'no-referrer'})
   if(r.status===429)throw Error('翻译额度已用完。')
   const data=await r.json(),t=google?data?.[0]?.map?.(line=>line[0]).join(''):data.responseData?.translatedText
   if(!r.ok||(!google&&Number(data.responseStatus)!==200)||data.quotaFinished||!t||/^MYMEMORY WARNING/i.test(t))throw Error(data.quotaFinished?'今日在线翻译额度已用完。':'翻译暂时不可用。')
   if(!/[\u3400-\u9fff]/.test(t))throw Error('未获得中文译文，请检查输入后重试。')
   output.push(t)
  }catch(e){if(signal?.aborted)throw e;if(e.name==='AbortError'||e instanceof TypeError)throw Error('连接翻译服务失败，请检查网络后重试。');throw e}
  finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort)}
 }
 const result=output.join('\n')
 try{storage?.setItem(key,result)}catch{}
 return {text:result,source:provider}
}
