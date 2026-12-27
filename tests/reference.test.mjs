import test from 'node:test'
import assert from 'node:assert/strict'
import {cards,library} from '../engine/path.mjs'
import {lookup,wordKey,fullTranslation,wrongWords,learningCounts,examEvidence,translationChunks,translateText} from '../engine/reference.mjs'

test('all feedback contexts have full translations with balanced emphasis, including cross-exam variants',()=>{
 for(const q of library.values()){
  const text=fullTranslation(q)
  assert.ok(text.length>4,q.id)
  assert.ok(text.includes('[['),q.id)
  assert.equal((text.match(/\[\[/g)||[]).length,(text.match(/\]\]/g)||[]).length,q.id)
  assert.ok(!/<\/?b>|ZXQ\d|undefined/.test(text),q.id)
 }
 assert.match(fullTranslation(cards.find(q=>q.id==='4-2019-06-1_27')),/尝试/)
 assert.match(fullTranslation(cards.find(q=>q.id==='4-2023-6-2_30')),/发电站/)
})
test('lookup resolves inflections and phrases without treating answer distractors as definitions',()=>{
 assert.equal(wordKey('ACCOUNTS'),'account')
 assert.equal(wordKey('rated'),'rate')
 assert.match(lookup('plant').meanings,/植物/)
 assert.match(lookup('rated').meanings,/比率/)
 assert.match(lookup('passed themselves off as').meanings,/冒充/)
 assert.equal(lookup('zqxnonword'),null)
 for(const q of cards)assert.ok(lookup(q.target)?.meanings,q.target)
})
test('wrong-word notebook retains corrected words, excludes revealed-only words, groups inflections, separates exams',()=>{
 const a=cards.find(q=>q.id==='k-2024_15'),b=cards.find(q=>q.id==='k-2022_1')
 const log=[{id:a.id,outcome:'incorrect'},{id:a.id,outcome:'independent_correct'},{id:b.id,outcome:'revealed'}]
 assert.equal(wrongWords('k',log).length,1)
 assert.deepEqual(wrongWords('4',log),[])
 assert.deepEqual(wrongWords('k',[],[]),[])
 assert.equal(wrongWords('k',[],[b.id]).length,1)
})
test('review count measures subsequent actual answers, not first success or opening an answer',()=>{
 const q=cards[0]
 const e={id:q.id,pick:0,outcome:'independent_correct'}
 assert.deepEqual(learningCounts(q.exam,[e]),{learned:1,correct:1,reviewed:0})
 assert.equal(learningCounts(q.exam,[e,{...e,pick:-1,outcome:'revealed'}]).reviewed,0)
 assert.equal(learningCounts(q.exam,[e,{...e,outcome:'incorrect'}]).reviewed,1)
 assert.equal(learningCounts(q.exam,[e,e,e]).reviewed,1)
})
test('exam evidence uses full words and excludes current affairs from exam claims',()=>{
 const e=examEvidence('account')
 assert.ok(e.tested.some(q=>q.target==='accounts'))
 assert.ok(e.tested.every(q=>!q.topic&&q.year&&q.url))
 assert.ok(examEvidence('art').tested.every(q=>!q.target.toLowerCase().includes('started')))
 assert.equal(examEvidence('zqxnonword').tested.length,0)
})
test('translation splits by UTF-8 bytes without dropping content',()=>{
 for(const text of ['Hello world. '.repeat(120),'é'.repeat(550),'你好'.repeat(160)]){
  const pieces=translationChunks(text)
  assert.ok(pieces.every(p=>new TextEncoder().encode(p).length<=450))
  assert.equal(pieces.join('').replace(/\s/g,''),text.replace(/\s/g,''))
 }
})
test('offline corpus translation never calls the network',async()=>{
 const q=cards[0]
 const out=await translateText(q.text,{fetcher:()=>{throw Error('Network used')},storage:null})
 assert.equal(out.source,'题库译文')
 assert.ok(!out.text.includes('[['))
})
test('online translation validates responses, caches success, rejects quota errors and cancellation',async()=>{
 const mem=new Map(),storage={getItem:k=>mem.get(k),setItem:(k,v)=>mem.set(k,v)}
 let calls=0
 const fetcher=async()=>{calls++;return {ok:true,json:async()=>({responseStatus:200,responseData:{translatedText:'这是完整的译文。'}})}}
 await translateText('A separate test sentence.',{fetcher,storage})
 await translateText('A separate test sentence.',{fetcher,storage})
 assert.equal(calls,1)
 await assert.rejects(()=>translateText('Other sentence.',{storage:null,fetcher:async()=>({ok:true,json:async()=>({quotaFinished:true,responseStatus:429})})}),/额度/)
 await assert.rejects(()=>translateText('Other sentence.',{storage:null,fetcher:async()=>({ok:true,json:async()=>({responseStatus:200,responseData:{translatedText:'Other sentence.'}})})}),/中文/)
 const c=new AbortController();c.abort()
 await assert.rejects(()=>translateText('Other sentence.',{fetcher,storage:null,signal:c.signal}),{name:'AbortError'})
})
