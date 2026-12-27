import test from 'node:test'
import assert from 'node:assert/strict'
import traps from '../bank/traps.mjs'

test('familiar-word exam lab: 15 items across reading, writing, translation and paraphrase',()=>{
 assert.equal(traps.length,15)
 const counts=Object.fromEntries([...new Set(traps.map(q=>q.kind))].map(k=>[k,traps.filter(q=>q.kind===k).length]))
 assert.deepEqual(counts,{sense:4,writing:4,trans:5,paraphrase:2})
 assert.equal(new Set(traps.map(q=>q.id)).size,15)
 assert.equal(new Set(traps.map(q=>q.n)).size,15)
 for(const q of traps){
  assert.equal(q.exam,'all');assert.equal(q.year,2026)
  assert.equal(q.opts.length,4);assert.equal(new Set(q.opts).size,4)
  assert(Number.isInteger(q.ans)&&q.ans>=0&&q.ans<4)
  assert(q.guide&&q.why&&q.meaning&&q.explainSource)
  assert(q.sourceLabel.includes('2026')&&q.sourceLabel.includes('题'))
  assert(new URL(q.url).hostname==='english.www.gov.cn')
  if(q.kind==='sense'||q.kind==='writing'){
   assert(q.target&&q.text.toLowerCase().includes(q.target.toLowerCase()))
   assert.equal(q.text.split(q.target).length,2)
  }
  if(q.kind==='writing'||q.kind==='paraphrase'){
   assert.equal(q.lineage,'original_exam_style')
   assert.match(q.sourceLabel,/原创/)
   assert.match(q.sourceLabel,/非真题/)
  }
 }
})

test('official excerpts and hot terms keep dates, source URL, and no invisible AI rewriting claims',()=>{
 const official=traps.filter(q=>q.lineage==='official_excerpt')
 assert.equal(official.length,4)
 for(const q of official){
  assert.match(q.sourceLabel,/中国政府网/)
  assert.match(q.publishedAt,/^2026-\d\d-\d\d$/)
  assert(q.url.includes(q.publishedAt.slice(0,4))&&q.url.includes(q.publishedAt.slice(5,7)))
  assert(q.explainSource.includes('原文出自中国政府网'))
 }
 const trans=traps.filter(q=>q.kind==='trans')
 assert.equal(trans.length,5)
 for(const q of trans){
  assert.match(q.sourceLabel,/时政热词翻译题/)
  assert(q.explainSource.includes('官方英文表述'))
 }
})
