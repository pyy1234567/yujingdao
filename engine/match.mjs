import {related} from './context.mjs'
import {weights} from './weights.mjs'
import papers from '../bank/papers.mjs'
// Use only words actually present in the cited paper. Retrieval never produces an answer key.
const cues={
 'k-2002_27':'gizmos','k-2003_32':'monopoly','k-2004_23':'tip service','k-2005_37':'talking',
 'k-2006_37':'bummer','k-2007_22':'mania','k-2009_23':'ruts','k-2011_28':'poached','k-2012_26':'reneging on',
 'k-2014_36':'harm','k-2015_32':'flagged up','k-2018_35':'concentration','k-2020_25':'proposal',
 'r4-2019_47':'renting','r4-2020_47':'gambling','l4-2017_7':'metal-coloured','l4-2019_10':'expensive',
 'l4-2023_14':'clouds','l4-2024_13':'sell','l4-2025_15':'selfish','l6-2017_23':'hungry','l6-2018_9':'figure it out',
 'l6-2019_3':'professional','l6-2021_8':'data','l6-2022_18':'passive','l6-2023_8':'society',
 'l6-2024_22':'interconnected','l6-2025_3':'indignant'
}
const forms={coined:['coin','coins'],housed:['house','houses'],accounts:['account'],struck:['strike','strikes'],ruts:['rut'],poached:['poach'],constitutes:['constitute'],rated:['rate'],triggered:['trigger'],chronicles:['chronicle'],sealed:['seal'],flocked:['flock'],run:['runs','running','ran']}
const anchors=papers.filter(q=>(q.lineage===undefined||q.lineage==='real_exam_excerpt')&&!q.target).map(q=>{
 const term=cues[q.id]||q.opts[q.ans]
 const base=q.text.replace('___',term)
 const context=base.toLowerCase().includes(term.toLowerCase())?base:q.stem
 const marked=context.replace(new RegExp(term,'i'),'**$&**')
 return {id:q.id,term,kind:'word',items:[term,...forms[term]||[]].map(x=>[0,marked.replace('**'+term+'**','**'+x+'**')])}
})
export function matches(input){
 return related(input,anchors,weights).map(m=>({id:m.topic.id,form:m.form}))
}
