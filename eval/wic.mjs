import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {features,probability} from '../engine/context.mjs'
import assert from 'node:assert/strict'
const zip=process.argv[2]||'../WiC_dataset.zip'
const sha256=createHash('sha256').update(readFileSync(zip)).digest('hex')
assert.equal(sha256,'f1a2fb67d903c5b9b1180f1035d4228f7c0254e8f5f868d556235457046bd4b2')
function read(split){
  const unpack=suffix=>execFileSync('python',['-c','import sys,zipfile;sys.stdout.buffer.write(zipfile.ZipFile(sys.argv[1]).read(sys.argv[2]))',zip,split+'/'+split+'.'+suffix+'.txt'],{encoding:'utf8',maxBuffer:3e6}).trim().split(/\r?\n/)
  const answers=unpack('gold'),data=unpack('data')
  assert.equal(answers.length,data.length)
  return data.map((row,index)=>{
    const [word,pos,indices,a,b]=row.split('\t'),[i,j]=indices.split('-').map(Number)
    const x=features(a.split(' '),i,b.split(' '),j)
    return {line:index+1,word,pos,x,y:Number(answers[index]==='T')}
  })
}
const train=read('train'),dev=read('dev'),test=read('test')
function fit(){
  const weights=train[0].x.map(()=>0)
  for(let t=0;t<800;t++){
    const grad=weights.map((w,i)=>i? -2*w:0)
    for(const {x,y} of train){
      const residual=y-probability(x,weights)
      for(let i=0;i<x.length;i++) grad[i]+=residual*x[i]
    }
    for(let i=0;i<grad.length;i++) weights[i]+=0.56*grad[i]/train.length
  }
  return weights.map(x=>+x.toFixed(7))
}
const weights=fit()
const model=d=>probability(d.x,weights)
function metrics(rows,score,threshold=.5){
  let tp=0,tn=0,fp=0,fn=0,brier=0
  for(const r of rows){
    const p=score(r)
    brier+=(p-r.y)**2
    if(p>=threshold) r.y?tp++:fp++
    else r.y?fn++:tn++
  }
  return {n:rows.length,accuracy:(tp+tn)/rows.length,brier:brier/rows.length,tp,tn,fp,fn}
}

const errors=test.filter(r=>Number(model(r)>=.5)!==r.y)
const mistakes=[0,1].flatMap(y=>errors.filter(x=>x.y===y).sort((a,b)=>Math.abs(model(b)-y)-Math.abs(model(a)-y)).slice(0,3).map(d=>({line:d.line,lemma:d.word,same:!!y,score:model(d)})))
const report={source:'https://pilehvar.github.io/wic/package/WiC_dataset.zip',sha256,trainingN:train.length,
 dev:metrics(dev,model),test:{prior:metrics(test,()=>.5),contentOverlap:metrics(test,r=>r.x[4]),context:metrics(test,model)},
 slices:{noun:metrics(test.filter(r=>r.pos==='N'),model),verb:metrics(test.filter(r=>r.pos==='V'),model),noSharedContent:metrics(test.filter(r=>!r.x[4]),model),sharedContent:metrics(test.filter(r=>r.x[4]),model)},mistakes}
console.log(report)
writeFileSync('engine/weights.mjs','// WiC v1.0, Pilehvar & Camacho-Collados (CC BY-NC 4.0). See eval/wic.mjs.\nexport const weights = '+JSON.stringify(weights)+'\n')
writeFileSync('eval/wic.json',JSON.stringify(report,null,2)+'\n')
