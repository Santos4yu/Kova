import { useState } from "react";
import { Glass, PanelHead } from "@/components/ui/Glass";
import { Segmented } from "@/components/ui/Segmented";
import { TeamLogo } from "@/components/ui/TeamLogo";
import { PlayerPhoto } from "@/components/ui/PlayerPhoto";
import { UserCheck, UserX } from "lucide-react";
import * as api from "@/data/api";
const SLOTS=["PG","SG","SF","PF","C"];
// "Jalen Brunson" -> "J. Brunson" (computer layout; suffixes like Jr. stay).
const shortName=name=>{const parts=String(name||'').split(' ');return parts.length>1?`${parts[0][0]}. ${parts.slice(1).join(' ')}`:name;};
const injuryTag=status=>/^(out|suspended|suspension)$/i.test(status)?'OUT':/^questionable$/i.test(status)?'Q':/^doubtful$/i.test(status)?'DOUBT':/^day[- ]to[- ]day$/i.test(status)?'DTD':null;
export function DepthChart({player,onPick,lineup=new Map(),onLineup,counts,summary,onShowChart}) {
 const teams=[...new Set([player.team,player.opp].filter(Boolean))];
 const [team,setTeam]=useState(player.team);
 const resource=api.useDepth(team);
 const data=api.depthChart(team);
 const columns=Math.max(4,...SLOTS.map(slot=>data?.positions?.[slot]?.length||0));
 const injuries=api.injuries(team);
 return <Glass className="panel depth-chart">
  <PanelHead title="Depth chart" aside={<Segmented label="Depth chart team" size="sm" value={team} onChange={setTeam} options={teams.map(abbr=>({value:abbr,label:<span className="depth-team"><span aria-hidden="true"><TeamLogo abbr={abbr} size={17}/></span>{abbr}</span>}))}/>}/>
  {summary&&<div className="depth-summary" role="status"><span><b>{summary.games}</b> games match · {summary.games?<><b className={summary.hits/summary.games>=.6?'good':summary.hits/summary.games<=.4?'bad':''}>{Math.round(summary.hits/summary.games*100)}%</b> over {summary.line} {summary.stat} ({summary.label})</>:'no games match'}</span>{onShowChart&&<button type="button" className="research-action" onClick={onShowChart}>See chart</button>}</div>}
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
    const own=team===player.team&&entry.id!==player.id&&onLineup;
    const mode=lineup.get(entry.id);
    const n=own&&counts?counts(entry.id):null;
    return <td key={i} className={mode?`has-filter is-${mode}`:undefined}><div className="depth-cell"><button type="button" className={`depth-player ${entry.id===player.id?'is-selected':''}`} disabled={!roster} onClick={()=>onPick(entry.id)} aria-label={`Research ${person.name}${tag?`, ${report.status}`:''}`}><PlayerPhoto player={person} height={32}/><span><strong>{person.name}</strong><strong className="depth-short" aria-hidden="true">{shortName(person.name)}</strong>{tag&&<small className={`depth-injury injury-${tag.toLowerCase()}`} title={report.note||report.status}>{tag}</small>}{n&&<small className="depth-sub">{n.with} with · {n.without} without</small>}</span></button>
     {own&&<span className="depth-filters" role="group" aria-label={`Filter games by ${person.name}`}>
      <button type="button" className={`depth-filter is-without ${mode==='without'?'is-on':''}`} aria-pressed={mode==='without'} disabled={!n?.without&&mode!=='without'} title={n?.without?`Games ${person.name} sat this season: ${n.without}`:`${person.name} hasn't sat a game this season`} aria-label={`Without ${person.name} (${n?.without||0} games)`} onClick={()=>onLineup(entry.id,'without')}><UserX size={14} aria-hidden="true"/></button>
      <button type="button" className={`depth-filter is-with ${mode==='with'?'is-on':''}`} aria-pressed={mode==='with'} disabled={!n?.with&&mode!=='with'} title={`Games with ${person.name} this season: ${n?.with||0}`} aria-label={`With ${person.name} (${n?.with||0} games)`} onClick={()=>onLineup(entry.id,'with')}><UserCheck size={14} aria-hidden="true"/></button>
     </span>}</div></td>;
   })}</tr>)}</tbody></table>
  </div>:<p className="empty">No sourced depth chart is available.</p>}
 </Glass>;
}
