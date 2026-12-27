import {readFileSync} from 'node:fs'
import {index,DAY} from '../engine/reader.mjs'
const rate=(n,d)=>d?+(n/d).toFixed(4):null
const median=a=>{
 const v=a.filter(Number.isFinite).sort((a,b)=>a-b)
 return v.length?(v[Math.floor(v.length/2)]+v[Math.floor((v.length-1)/2)])/2:null
}
function bucket(events){
 return {attempts:events.length,accuracy:rate(events.filter(x=>x.hit).length,events.length)}
}
export function summarizeReader(files){
 const arms={},seen=new Set()
 for(const f of files){
  if(f.schema!==2||!['A','B','normal'].includes(f.arm)||!Array.isArray(f.visits)||!Array.isArray(f.log))throw Error('需要真题版导出记录')
  const first=f.visits.find(v=>v.impressions)
  if(!first)continue
  const id=f.arm+'-'+first.session
  if(seen.has(id))throw Error('同一浏览器记录重复，请只保留最新一份')
  seen.add(id)
  const attempts=[],redo=[],near=[],delayed=[],seenQ=new Set(),last=new Map(),wait=new Map()
  for(const e of f.log){
   const q=index.get(e.id)
   if(!q||e.hit!==(e.pick===q.ans)||!Number.isFinite(e.time))throw Error('无法核对作答记录')
   const key=q.exam+':'+q.skill
   const prev=last.get(q.id)
   if(!seenQ.has(q.id)){
    if(wait.has(key)){
     near.push(e)
     if(e.time-wait.get(key)>=DAY)delayed.push(e)
     wait.delete(key)
    }
    seenQ.add(q.id)
   }else if(prev&&!prev.hit)redo.push(e)
   if(!e.hit)wait.set(key,e.time)
   attempts.push(e);last.set(q.id,e)
  }
  const a=arms[f.arm]??=[]
  a.push({first,attempts,redo,near,delayed,issues:f.issues?.length||0})
 }
 return Object.fromEntries(Object.entries(arms).map(([key,rows])=>{
  const all=k=>rows.flatMap(r=>r[k])
  return [key,{browsers:rows.length,firstSessionFinished:rate(rows.filter(r=>r.first.firstComplete).length,rows.length),
   firstSessionFeedback:rate(rows.filter(r=>r.first.firstMs!=null).length,rows.length),
   medianActiveMs:median(rows.map(r=>r.first.firstMs)),medianActions:median(rows.map(r=>r.first.firstActions)),
   all:bucket(all('attempts')),retryAfterMiss:bucket(all('redo')),nextUnseenSameSkillAfterMiss:bucket(all('near')),
   nextUnseenSameSkillAfterMiss24h:bucket(all('delayed')),issues:rows.reduce((n,r)=>n+r.issues,0)}]
 }))
}
if(process.argv[1]?.endsWith('reader-pilot.mjs')){
 if(!process.argv[2])throw Error('请传入经用户同意提供的真题版记录，每个浏览器每组一份')
 console.log(JSON.stringify(summarizeReader(process.argv.slice(2).map(file=>JSON.parse(readFileSync(file,'utf8')))),null,2))
}
