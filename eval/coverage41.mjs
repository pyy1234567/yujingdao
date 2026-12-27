import {cards,alternate,family,state,plan} from '../engine/path.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const src=cards.filter(q=>!q.topic)
const transfer=src.map(q=>{
 const log=[{time:1000,id:q.id,mode:'read',outcome:'independent_correct'}]
 const x=alternate(q,state(log))
 const pool=family(q).filter(y=>!y.topic&&y.text!==q.text)
 if(pool.length)assert.ok(x.text!==q.text&&!x.topic)
 return {exam:q.exam,from:q.id,to:x.id,change:x.text===q.text?'same':x.topic?'report':x.paper===q.exam?'sameExam':'otherExam',differentSource:x.url!==q.url}
})
const byExam={}
for(const exam of ['4','6','k']){
 const rows=transfer.filter(x=>x.exam===exam)
 byExam[exam]={items:rows.length,uniqueExcerpts:new Set(src.filter(q=>q.exam===exam).map(q=>q.text)).size}
 for(const k of ['same','sameExam','otherExam','report'])byExam[exam][k]=rows.filter(x=>x.change===k).length
}
const summary={method:'每个真题训练点单独作为首次学习起点，用固定输入回放下一次选句。衡量语料可用性，不代表用户学习效果。基线为原题再练。',baselineFresh:0,questions:src.length,uniqueExcerpts:new Set(src.map(x=>x.text)).size,news:cards.length-src.length,distinctSources:new Set(cards.filter(q=>q.topic).map(q=>q.url)).size,byExam,alternateExams:transfer.filter(x=>['sameExam','otherExam'].includes(x.change)).length,alternateReports:transfer.filter(x=>x.change==='report').length}
console.log(JSON.stringify(summary,null,2))
writeFileSync('eval/coverage41.json',JSON.stringify({summary,transfer},null,2))
