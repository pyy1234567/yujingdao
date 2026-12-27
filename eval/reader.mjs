import papers from '../bank/papers.mjs'
import {exams,skills,kinds,plan,pool,stages} from '../engine/reader.mjs'
import assert from 'node:assert/strict'
const count=(bank,fields,key)=>Object.fromEntries(Object.entries(fields).filter(([v])=>v!=='0').map(([v,t])=>[t,bank.filter(x=>String(x[key])===v).length]))
let checks=0
const examsReport={}
for(const exam of Object.keys(exams)){
 const bank=pool(exam)
 examsReport[exams[exam]]={count:bank.length,byType:count(bank,kinds,'kind'),byStage:count(bank,stages,'stage'),bySkill:count(bank,skills,'skill')}
 for(const focus of ['all',...Object.keys(skills),...Object.keys(kinds)]){
  const list=pool(exam,focus)
  if(!list.length)continue
  for(const size of [3,5,10])for(const arm of ['A','B'])for(const progress of [0,Math.floor(list.length/2),list.length]){
    // Synthetic histories exercise invariants only. They are not participant observations.
    const log=list.slice(0,progress).map((q,i)=>({id:q.id,time:i,hit:i%3!==0}))
    const batch=plan({exam,focus,size,log,arm,now:1000})
    assert.equal(batch.length,Math.min(size,list.length))
    assert.equal(new Set(batch).size,batch.length)
    assert(batch.every((q,i)=>list.includes(q)&&(!i||q.stage>=batch[i-1].stage)))
    assert.equal(batch.filter(q=>!log.some(e=>e.id===q.id)).length,Math.min(size,list.length-progress))
    checks++
  }
 }
}
const baseline=bank=>({
 n:bank.length,
 randomExpected:bank.reduce((n,q)=>n+1/q.opts.length,0)/bank.length,
 firstOption:bank.filter(q=>q.ans===0).length/bank.length,
 longestSplitTies:bank.reduce((n,q)=>{
   const len=q.opts.map(x=>x.length),m=Math.max(...len)
   return n+(len[q.ans]===m?1/len.filter(x=>x===m).length:0)
 },0)/bank.length
})
console.log(JSON.stringify({questions:papers.length,sourceLinks:new Set(papers.map(q=>q.url)).size,exams:examsReport,selectionChecks:checks,guessingBaselines:{four:baseline(papers.filter(q=>q.opts.length===4)),fifteen:baseline(papers.filter(q=>q.opts.length===15))}},null,2))
