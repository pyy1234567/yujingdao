import test from 'node:test'
import assert from 'node:assert/strict'
import {cards,plan,library,trail,family,state,alternate} from '../engine/path.mjs'
import {source} from '../engine/reader.mjs'
const day=86400000,now=Date.now()
const log=(q,time=now,outcome='independent_correct',mode='read')=>({id:q.id,time,mode,outcome,hintUsed:outcome==='correct_with_hint'})
const sourceCards=cards.filter(q=>!q.topic)
test('source labels, date, exercise integrity and transfer citations',()=>{
 assert.equal(sourceCards.length,347)
 assert.equal(new Set(sourceCards.map(q=>q.text)).size,315)
 assert.equal(new Set(cards.filter(q=>q.topic).map(q=>q.url)).size,12)
 for(const q of cards){
  assert.match(q.url,/^https:/)
  assert.ok([1,2,3].includes(q.difficulty))
  assert.ok(!q.text.includes('___'))
  assert.equal(q.zh.split('_').length,2)
  assert.ok(q.text.includes(q.cue))
  if(q.topic)assert.ok(q.url.includes(q.publishedAt.replace('-','').replace('-','/')))
  else if(q.exam!=='k'){
   const set=Number(q.id.split('-')[3].split('_')[0])
   assert.ok(source(q).includes('第'+' 一二三'[set]+'套'),q.id)
  }
  if(q.id.startsWith('link-'))assert.ok(family(q).some(x=>x.id!==q.id&&!x.topic))
 }
})
test('fresh sources beat same-sentence replay on all eligible exam items',()=>{
 let count=0
 for(const q of sourceCards){
  const p=state([log(q)])
  const x=alternate(q,p)
  assert.equal(x.exam,q.exam)
  assert.equal(x.sense,q.sense)
  if(family(q).some(y=>y.text!==q.text&&!y.topic)){
   assert.notEqual(x.text,q.text);assert.ok(!x.topic);count++
   if(family(q).some(y=>y.text!==q.text&&!y.topic&&y.paper===q.exam))assert.equal(x.paper,q.exam)
  }
 }
 assert.equal(count,116)
})
test('transfer requires a fresh, unassisted, non-binary attempt after the interval',()=>{
 const q=cards.find(q=>q.target==='accounts'),a=log(q)
 const next=alternate(q,state([a]))
 assert.equal(next.year,2026)
 for(const e of [log(q,now+day),log(next,now+300),log(next,now+day,'correct_with_hint'),log(next,now+day,'independent_correct','judge'),log(next,now+day,'revealed')]){
  assert.ok(!state([a,e])[q.id].transferred)
 }
 assert.ok(state([a,log(next,now+day)])[q.id].transferred)
 assert.ok(!state([a,log(next,now+3),log(next,now+day)])[q.id].transferred)
 assert.equal(plan('k',[a],1,'mix',now+day)[0].id,next.id)
})
test('different senses of the same spelling never transfer',()=>{
 for(const word of ['moderate','remains','scale','engaging','tell']){
  const group=cards.filter(q=>q.target===word)
  assert.ok(new Set(group.map(q=>q.sense)).size>=2,word)
  for(const q of group)assert.ok(family(q).every(x=>x.sense===q.sense))
 }
})
test('plans separate goals, modes and difficulty, prevent repeat prompts within a group',()=>{
 for(const e of ['4','6','k']){
  for(const scope of ['mix','paper','news']){
   const list=plan(e,[],10,scope)
   assert.equal(list.length,10)
   assert.ok(list.every(q=>q.exam===e))
   if(scope!=='mix')assert.ok(list.every(q=>!!q.topic===(scope==='news')))
   for(const key of ['target','text','good','sense'])assert.equal(new Set(list.map(q=>q[key])).size,10)
  }
  const make=o=>plan(e,[],10).map((q,i)=>log(q,now-100+i,o))
  const good=make('independent_correct'),bad=make('incorrect')
  const sum=l=>plan(e,l,5).reduce((n,q)=>n+q.difficulty,0)
  assert.ok(sum(good)>sum(bad))
  assert.equal(trail(e,[...good,...bad,...bad]).level,1)
 }
})
test('cross-exam examples retain provenance and never change a separate exam history',()=>{
 const q=cards.find(q=>q.target==='remain'),p=state([log(q)])
 const alt=alternate(q,p)
 assert.equal(alt.paper,'4')
 assert.equal(alt.exam,'k')
 assert.ok(!p[alt.origin])
 assert.equal(library.get(alt.id).url,library.get(alt.origin).url)
})
