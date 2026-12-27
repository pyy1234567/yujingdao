import papers from '../bank/papers.mjs'
import {predict} from './memory.mjs'
export const exams={'4':'英语四级','6':'英语六级',k:'考研英语'}
export const skills={word:'熟词生义',phrase:'短语搭配',scene:'情景语义',context:'上下文语义',implicit:'隐含语义',passage:'篇章关键语义'}
export const kinds={fill:'选词填空',cloze:'完形填空',read:'阅读理解',sense:'熟词辨义',writing:'写作审题',trans:'翻译热词',paraphrase:'同义改写',listen:'听力文字'}
export const stages=['','局部识义','结合句意','跨句推断']
export const index=new Map(papers.map(q=>[q.id,q]))
export const DAY=86400000
export function source(q){
 if(q.sourceLabel)return q.sourceLabel
  const early=q.exam==='k'&&q.year<2005&&q.kind==='read'
  const where=early?'阅读第'+(1+Math.floor((q.n-21)/5))+'篇第'+((q.n-21)%5+1)+'题':'第'+q.n+'题'
  if(q.exam==='k')return q.year+' 年考研英语'+(q.year>=2010?'一':'')+' · '+where
  const month=q.kind==='listen'?6:q.kind==='read'?12:Number(q.id.split('-')[2])
  return q.year+' 年 '+month+' 月'+(q.exam==='4'?'四':'六')+'级第'+(['','一','二','三'][q.sourceSet||Number(q.id.split('-')[3]?.split('_')[0])]||(q.kind==='read'?'二':'一'))+'套 · '+where
}
export function pool(exam,focus='all'){
 return papers.filter(q=>(q.exam===exam||q.exam==='all')&&(focus==='all'||focus===q.kind||focus===q.skill))
}
export function profile(log,now=Date.now()){
 const items=new Map(),groups=new Map()
 for(const e of log){
  const q=index.get(e.id)
  if(!q)continue
  for(const [map,id] of [[items,e.id],[groups,q.exam+q.skill]]){
    const v=map.get(id)||{correct:0,wrong:0}
    v[e.hit?'correct':'wrong']++
    v.last=e.time;v.hit=e.hit;v.days=Math.max(0,(now-e.time)/DAY)
    map.set(id,v)
  }
 }
 return {items,groups}
}
export function risk(x){
 return x?1-predict(x):0
}
export function plan({exam,focus='all',size=5,log=[],arm='normal',now=Date.now(),candidates=pool(exam,focus)}){
 const {items,groups}=profile(log,now)
 const pending=candidates.filter(q=>!items.has(q.id))
 const n=Math.min(size,candidates.length)
 const selected=[],used=new Set(),types=new Set()
 // First cover unseen questions. Once these run out, favour weak and older records.
 for(const fresh of [true,false]){
  const choices=fresh?[...pending]:candidates.filter(q=>items.has(q.id))
  const remaining=Math.min(choices.length,n-selected.length)
  for(let i=0;i<remaining;i++){
    const target=remaining===1?1:1+Math.round(2*i/(remaining-1))
    function score(q){
      const a=items.get(q.id), b=groups.get(q.exam+q.skill)
      const need=arm==='A'?0:((a?(a.hit?0:7)+risk(a)*2:0)+(b&&b.wrong?risk(b)*2+.45*b.wrong/(b.correct+b.wrong):0))
      const variety=(used.has(q.skill)?0:1)+(types.has(q.kind)?0:.35)
      const opener=['k-2019_2','4-2025-12-1_32','6-2021-06-1_27'].includes(q.id)
      const value=(opener&&!a ? .18 : 0)+(q.year-2002)*.004
      return need+variety+value-Math.abs(target-q.stage)*10+Math.min(1,(a?.days||0)/7)-(a?.hit ? .25*(a.correct+a.wrong):0)
    }
    choices.sort((a,b)=>score(b)-score(a))
    const q=choices.shift()
    used.add(q.skill);types.add(q.kind);selected.push(q)
  }
 }
 return selected.sort((a,b)=>a.stage-b.stage)
}
export function mistakes(log,now=Date.now()){
 const {items}=profile(log,now)
 return [...items.keys()].filter(id=>!items.get(id).hit).sort((a,b)=>risk(items.get(b))-risk(items.get(a))).map(id=>index.get(id))
}
export function similar(id,log){
 const q=index.get(id)
 const seen=new Set(log.map(e=>e.id))
 return pool(q.exam,q.skill).filter(x=>x.exam===q.exam&&x.id!==id&&!seen.has(x.id)).sort((a,b)=>Math.abs(a.stage-q.stage)-Math.abs(b.stage-q.stage))
}
export function stats(log){
 const {items}=profile(log)
 const hit=log.filter(e=>e.hit).length
 return {hit,total:log.length,unique:items.size,wrong:mistakes(log).length,corrected:[...items.values()].filter(v=>v.hit&&v.wrong).length}
}
