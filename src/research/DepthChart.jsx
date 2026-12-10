import { useState } from "react";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { Segmented } from "@/components/ui/Segmented";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import * as api from "@/data/api";
const SLOTS=["PG","SG","SF","PF","C"];
const injuryTag=status=>/^(out|suspended|suspension)$/i.test(status)?'OUT':/^questionable$/i.test(status)?'Q':/^doubtful$/i.test(status)?'DOUBT':/^day[- ]to[- ]day$/i.test(status)?'DTD':null;
export function DepthChart({player,onPick}) {
 const teams=[...new Set([player.team,player.opp].filter(Boolean))];
 const [team,setTeam]=useState(player.team);
 const resource=api.useDepth(team);
 const data=api.depthChart(team);
 const columns=Math.max(4,...SLOTS.map(slot=>data?.positions?.[slot]?.length||0));
 const injuries=api.injuries(team);
 return <Glass className="panel depth-chart">
  <PanelHead title="Depth chart" aside={<Segmented label="Depth chart team" size="sm" value={team} onChange={setTeam} options={teams.map(abbr=>({value:abbr,label:<span className="depth-team"><span aria-hidden="true"><TeamLogo abbr={abbr} size={17}/></span>{abbr}</span>}))}/>}/>
  <div className="depth-meta"><span>ESPN listed depth{data?.fetchedAt&&<> · Checked <time dateTime={data.fetchedAt}>{new Date(data.fetchedAt).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'})}</time></>}</span><span className="depth-key"><b>OUT</b> Out <b>Q</b> Questionable <b>DOUBT</b> Doubtful <b>DTD</b> Day-to-day</span></div>
  {resource.status==='loading'?<p className="empty" role="status">Loading {team} depth chart…</p>:resource.status==='error'?<div className="depth-error"><p className="empty">Depth chart unavailable for {team}.</p><button type="button" className="research-action" onClick={resource.retry}>Try again</button></div>:data?.positions?<div key={team} className="depth-scroll" tabIndex={0} role="region" aria-label={`${team} depth chart, scroll for backups`}>
   <table className="depth-table"><thead><tr><th scope="col">Pos</th>{Array.from({length:columns},(_,i)=><th key={i} scope="col">{i===0?'Listed starter':i===1?'2nd':i===2?'3rd':`${i+1}th`}</th>)}</tr></thead>
   <tbody>{SLOTS.map(slot=><tr key={slot}><th scope="row">{slot}</th>{Array.from({length:columns},(_,i)=>{
    const entry=data.positions[slot]?.[i];
    if(!entry)return <td key={i}><span className="depth-missing">—</span></td>;
    const roster=api.player(entry.id);
    const person=roster||{id:entry.id,espnId:entry.id,name:entry.name||'Name unavailable',team,league:'NBA'};
    const report=injuries.find(row=>String(row.id)===entry.id||row.name===person.name);
    const tag=injuryTag(report?.status||'');
    return <td key={i}><button type="button" className={`depth-player ${entry.id===player.id?'is-selected':''}`} disabled={!roster} onClick={()=>onPick(entry.id)} aria-label={`Research ${person.name}${tag?`, ${report.status}`:''}`}><PlayerPhoto player={person} height={32}/><span><strong>{person.name}</strong>{tag&&<small className={`depth-injury injury-${tag.toLowerCase()}`} title={report.note||report.status}>{tag}</small>}</span></button></td>;
   })}</tr>)}</tbody></table>
  </div>:<p className="empty">No sourced depth chart is available.</p>}
 </Glass>;
}
