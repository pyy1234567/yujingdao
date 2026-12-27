import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import papers from '../bank/papers.mjs'
import {make,assess,names} from '../engine/sense.mjs'
import {library,plan as choices,cards} from '../engine/path.mjs'
import {rebuildProgress} from '../engine/learning.mjs'
test('395 distinct items with a source, intact context, cue and one Chinese blank',()=>{
 assert.equal(cards.length,395)
 assert.equal(new Set(cards.map(q=>q.id)).size,cards.length)
 assert.equal(cards.filter(q=>q.topic).length,48)
 for(const q of library.values()){
 if(q.topic)assert.match(q.url,/english.www.gov.cn/)
 else if(!q.origin.startsWith('link-')){
 const src=papers.find(x=>x.id===q.origin.replace('+',''))
 assert.equal(q.text,src.text.replace('___',src.opts[src.ans]))
 }
 assert.ok(q.url&&q.why&&q.cue)
 assert.equal(q.zh.split('_').length,2)
 const spans=[...q.target.split(' … '),q.cue].map(t=>[q.text.indexOf(t),t.length]).sort((a,b)=>a[0]-b[0])
 let end=0
 for(const [i,n] of spans){assert.ok(i>=end,q.id);end=i+n}
 }
})
test('all four modes and mixed practice show distinct Chinese answers and score correctly',()=>{
 for(const q of library.values())for(const m of Object.keys(names)){
 const it=make(q,m,0,[])
 assert.equal(new Set(it.opts).size,it.opts.length)
 for(const str of it.opts){assert.match(str,/\p{Script=Han}/u);assert.doesNotMatch(str,/[A-Za-z]/)}
 if(m==='judge')assert.equal(it.ans,it.claim===q.good?0:1)
 else assert.equal(it.opts[it.ans],q.good)
 assert.equal(assess(it,it.ans).outcome,'independent_correct')
 assert.equal(assess(it,-1).outcome,'revealed')
 assert.equal(assess(it,(it.ans+1)%it.opts.length).outcome,'incorrect')
 assert.equal(assess({...it,hint:true},it.ans).outcome,'correct_with_hint')
 }
})
test('switch format on retry and require delayed recall',()=>{
 const group=choices('k',[],5).map((q,i)=>make(q,'mix',i,[]))
 assert.deepEqual(group.map(x=>x.mode),['read','gap','judge','read','gap'])
 const it=group[0],a=assess(it,it.ans),id=it.id
 assert.equal(make(library.get(id),'mix',0,[a]).mode,'gap')
 assert.equal(rebuildProgress([a,{...a,time:a.time+5000}])[id].streak,1)
 assert.equal(rebuildProgress([a,{...a,time:a.time+86400000}])[id].status,'stable')
})
test('offline build includes interaction modes and audio controls',()=>{
 const html=readFileSync('语境岛.html','utf8')
 for(const label of [...Object.values(names),'词义配对','轻触反馈','再练薄弱词','data:image/webp;base64,'])assert.ok(html.includes(label),label)
})
