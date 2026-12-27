import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import papers from '../bank/papers.mjs'
import {matches} from '../engine/match.mjs'
import {index,skills,exams,source,pool,mistakes,similar,stats,plan,DAY} from '../engine/reader.mjs'
import {summarizeReader} from '../eval/reader-pilot.mjs'
test('811 sourced items: 796 exam excerpts plus 15 official/current-affairs and original trap items',()=>{
 assert.equal(index.size,811)
 assert.equal(new Set(papers.map(q=>q.url)).size,105)
 assert.equal(new Set(papers.map(q=>q.url+'#'+q.n)).size,index.size)
 assert.equal(papers.filter(q=>q.kind==='listen').length,0)
 for(const q of papers){
  assert(source(q).includes(String(q.year))&&source(q).includes('题'))
  const url=new URL(q.url)
  assert.equal(url.protocol,'https:')
  assert.equal(url.hostname,q.exam==='k'?'bu.cnies.org':q.exam==='all'?'english.www.gov.cn':'english-exam.lazynote.cn')
  if(q.exam!=='all')assert(url.pathname.includes(q.year+'-'))
  assert.equal(new Set(q.opts).size,q.kind==='fill'?15:4)
  assert(q.opts[q.ans]&&q.guide&&q.why&&q.meaning)
  assert.equal(q.text.split('___').length,q.stem?1:2)
  assert.equal(q.id.split('_')[1],String(q.n))
  assert(!/原创|模拟|自编/.test(q.text+q.stem+q.guide))
  if(q.kind==='fill')assert.deepEqual([...q.opts].sort(),q.opts)
 }
 for(const exam of Object.keys(exams)){
  assert.ok(pool(exam).length>=100)
  assert.ok(pool(exam,'fill').length+pool(exam,'cloze').length>=100)
 }
})
test('every selectable mode follows the declared order, without duplicates or early repeats',()=>{
 const report=JSON.parse(execFileSync(process.execPath,['eval/reader.mjs'],{encoding:'utf8'}))
 assert.equal(report.selectionChecks,684)
 assert.deepEqual(report,JSON.parse(readFileSync('eval/reader.json','utf8').replace(/^\uFEFF/,'')))
})
test('the answer letter belongs to the original paper, not an always-first convention',()=>{
 const q=plan({exam:'k'})[0]
 assert.equal(q.id,'k-2019_2');assert.equal(q.opts[q.ans],'run');assert.equal(q.ans,2)
 const w=index.get('6-2024-12-1_35')
 assert.equal(w.opts[12],'scrape')
 assert.equal(w.ans,12)
 assert.equal(index.get('k-2007_22').opts[1],'craze.')
})
test('weak-skill ranking inside the chosen exam and stage differs from the control',()=>{
 const log=[{id:'k-2022_1',hit:false,time:50}]
 const opts={exam:'k',size:1,now:100,log}
 assert.equal(plan(opts)[0].skill,'word')
 const log2=[{id:'k-2017_3',hit:false,time:50}]
 assert.equal(plan({...opts,log:log2})[0].skill,'phrase')
 assert.notEqual(plan({...opts,arm:'A',log:log2})[0].skill,'phrase')
})
test('review separates exact corrections from other unseen items',()=>{
 const id='k-2019_2',log=[{id,hit:false,time:1}]
 assert.equal(mistakes(log)[0].id,id)
 const items=similar(id,log)
 assert(items.length&&items.every(q=>q.id!==id&&q.exam==='k'&&q.skill==='word'))
 log.push({id:items[0].id,hit:true,time:2})
 assert.equal(stats(log).corrected,0)
 log.push({id,hit:true,time:3})
 assert.deepEqual(stats(log),{unique:2,total:3,wrong:0,corrected:1,hit:2})
})
test('materials match real paper IDs only',()=>{
 assert.equal(matches('Nothing cccccc.').length,0)
 for(const id of ['k-2019_2','k-2015_32','6-2021-06-1_27','4-2025-12-1_32']){
   const q=index.get(id)
   assert(matches(q.text.replace('___',q.opts[q.ans])).some(x=>x.id===id))
 }
})
test('pilot groups, duplicate detection, and delayed same-skill distinction',()=>{
 const f={schema:2,arm:'A',visits:[{session:10,impressions:1,firstActions:2}],log:[
  {id:'k-2019_2',pick:-1,hit:false,time:0},
  {id:'k-2019_2',pick:2,hit:true,time:1},
  {id:'k-2022_1',pick:0,hit:true,time:DAY}
 ]}
 const g=summarizeReader([f]).A
 assert.equal(g.retryAfterMiss.attempts,1)
 assert.equal(g.nextUnseenSameSkillAfterMiss24h.attempts,1)
 assert.throws(()=>summarizeReader([f,f]))
 assert.deepEqual(summarizeReader([]),{})
})
test('built standalone loads only real papers with embedded artwork',()=>{
 const html=readFileSync('语境岛.html','utf8')
 assert(html.includes('data:image/webp;base64,'))
 assert(!/原创拓展|The survey revealed a quirk|bank\/lexicon|bank\/discourse|island\.webp|url\("gull\.webp"\)/.test(html))
 assert(papers.every(q=>html.includes(q.url)))
})
