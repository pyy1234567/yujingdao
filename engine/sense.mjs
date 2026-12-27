import {family} from './path.mjs'
export const names={mix:'穿插练习',read:'看句辨义',gap:'补全译文',judge:'译义判断',ear:'听句辨义'}
export function shuffle(list){
 const a=[...list]
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[j],a[i]]=[a[i],a[j]]}
 return a
}
export function make(q,mode,number,log){
 const prior=log.filter(e=>family(q).some(x=>x.id===e.id)).at(-1)
 if(mode==='mix'){
   const order=['read','gap','judge','read','gap']
   mode=order[number%5]
   if(q.topic)mode='gap'
   if(prior)mode=prior.mode==='gap'?'read':'gap'
 }
 if(mode==='judge'){
   const claim=Math.random()<.5?q.common:q.good
   return {id:q.id,mode,claim,opts:['译得对','译错了'],ans:claim===q.good?0:1}
 }
 const opts=shuffle([q.common,q.good,q.other])
 return {id:q.id,mode,opts,ans:opts.indexOf(q.good)}
}
export function assess(item,pick){
 const hit=pick===item.ans
 const outcome=pick<0?'revealed':!hit?'incorrect':item.hint?'correct_with_hint':'independent_correct'
 return {id:item.id,mode:item.mode,pick,hit,outcome,hintUsed:!!item.hint,time:Date.now()}
}
