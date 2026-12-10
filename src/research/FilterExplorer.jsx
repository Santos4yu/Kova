import { useState } from "react";
import { RangeSlider } from "@/components/ui/RangeSlider";
import { statByKey, valueOf } from "@/data/stats";
const fields = [
 {key:'minutes',label:'Minutes',group:'Stats',full:[0,48],read:g=>g.min},
 {key:'usage',label:'Usage',group:'Stats',full:[0,60],read:g=>g.usage},
 {key:'attempts',label:'FG attempts',group:'Stats',full:[0,50],read:g=>g.fga},
 {key:'defenseRange',label:'Position defense',group:'Defense',full:[1,30],read:(g,t)=>g.pregame?.defenseRanks?.[t?.pos]?.[t?.stat],target:t=>t?.defense,presets:[['Soft',1,10],['Middle',11,20],['Tough',21,30]]},
 {key:'paceRange',label:'Pace',group:'Defense',full:[1,30],read:g=>g.pregame?.paceRank,target:t=>t?.pace,presets:[['Fast',1,10],['Middle',11,20],['Slow',21,30]]},
 {key:'margin',label:'Final margin',group:'Game',full:[0,40],read:g=>Number.isFinite(g.margin)?Math.min(40,Math.abs(g.margin)):null}
];
export function FilterExplorer({log,pool,stat,line,target,filters,set}) {
 const [selected,select]=useState('minutes');
 const field=fields.find(f=>f.key===selected), range=filters[selected]||field.full, ranked=Boolean(field.presets);
 const values=log.filter(g=>Number.isFinite(field.read(g,target)));
 const bins=Array.from({length:ranked?30:24},()=>({hit:0,miss:0}));
 for(const game of values){const i=Math.min(bins.length-1,Math.max(0,Math.floor((field.read(game,target)-field.full[0])/(field.full[1]-field.full[0]+1)*bins.length))); bins[i][valueOf(game,stat)>line?'hit':'miss']++;}
 const peak=Math.max(1,...bins.map(b=>b.hit+b.miss));
 const hits=pool.filter(g=>valueOf(g,stat)>line).length;
 const average=pool.length?(pool.reduce((sum,g)=>sum+valueOf(g,stat),0)/pool.length).toFixed(1):'—';
 const next=field.target?.(target), any=range.every((v,i)=>v===field.full[i]);
 return <section className="filter-explorer">
  <div className="filter-active">{fields.filter(f=>filters[f.key]?.some((v,i)=>v!==f.full[i])).map(f=><button type="button" key={f.key} aria-label={`Remove ${f.label} filter`} onClick={()=>set(f.key,f.full)}>✓ {f.label} {filters[f.key].join('–')} ×</button>)}</div>
  <div className="filter-categories">{['Stats','Defense','Game'].map(group=><div className="filter-category" key={group}><strong>{group}</strong><div>{fields.filter(f=>f.group===group).map(f=>{const available=log.some(g=>Number.isFinite(f.read(g,target)));return <button type="button" key={f.key} disabled={!available} aria-pressed={selected===f.key} onClick={()=>select(f.key)}>{f.label}{!available?' · No data':''}</button>;})}</div></div>)}</div>
  <div className="filter-detail"><header><h3>{field.label}</h3>{next!=null&&<span className="filter-next">Next #{next}</span>}</header>
   <div className="filter-readout"><strong>{any?'Any':`${ranked?'#':''}${range[0]}–${range[1]}`}</strong><span>Avg {statByKey(stat).short} <b>{average}</b> · Hit rate <b className={pool.length && hits/pool.length >= .7 ? "good" : pool.length && hits/pool.length <= .4 ? "bad" : ""}>{pool.length?`${Math.round(hits/pool.length*100)}%`:'—'}</b><small>{pool.length} of {log.length} games</small></span></div>
   <div className="filter-histogram" role="img" aria-label={`${field.label} distribution: green cleared the current line, red did not. ${values.length} games with data.`}>{bins.map((b,i)=>{const v=field.full[0]+i/(bins.length-1)*(field.full[1]-field.full[0]);return <div key={i} className={v<range[0]||v>range[1]?'is-outside':''}><i style={{height:`${b.miss/peak*100}%`}}/><b style={{height:`${b.hit/peak*100}%`}}/></div>;})}{next!=null&&<span className="histogram-next" style={{left:`${(next-1)/29*100}%`}}/>}</div>
   <RangeSlider label={field.label} min={field.full[0]} max={field.full[1]} value={range} onChange={v=>set(selected,v)}/>
   <div className="filter-endpoints"><span>{ranked?'#':''}{field.full[0]}</span><span>{ranked?'#':''}{field.full[1]}{selected==='margin'?'+':''}</span></div>
   <div className="filter-presets"><button type="button" aria-pressed={any} onClick={()=>set(selected,field.full)}>Any</button>{field.presets?.map(([name,lo,hi])=><button type="button" key={name} aria-pressed={range[0]===lo&&range[1]===hi} onClick={()=>set(selected,[lo,hi])}>{name}<small>{lo}–{hi}</small></button>)}</div>
   {ranked&&<p>{selected==='defenseRange'?'#1 allows the most.':'#1 is fastest.'} Historical ranks use data available before each game. {values.length} games have ranks.</p>}
  </div>
 </section>;
}
