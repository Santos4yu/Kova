import { statByKey, valueOf } from "@/data/stats";
const mean = (games, stat) => games.reduce((n,g)=>n+valueOf(g,stat),0)/games.length;
const ordinal = n => n + (n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'));
export function trendNotes({player,stat,games,defense}) {
 const played=games.filter(g=>g.type!=='pre'&&g.min>0);
 const season=played.filter(g=>g.current!==false);
 const unit=statByKey(stat).short;
 const notes=[];
 if(defense?.rank&&Number.isFinite(defense.value)&&defense.teams>=25){
  const position=defense.starters ? `starting ${player.pos}s` : ({G:'guards',F:'forwards',C:'centers'}[player.pos]||(player.pos ? player.pos+'s' : 'this position'));
  const tough=defense.rank>20;
  const place=tough?defense.teams-defense.rank+1:defense.rank;
  const rank=place===1?'the '+(tough?'fewest':'most'):`the ${ordinal(place)}-${tough?'fewest':'most'}`;
  notes.push(`${tough?'Tough matchup: ':''}${player.opp} allows ${rank} ${unit} to ${position} (${defense.value.toFixed(1)} per game).`);
 }
 if(!season.length) return notes.join(' ');
 const baseline=mean(season,stat);
 const splits=(player.out||[]).map(name=>({name,games:season.filter(g=>g.without?.includes(name))})).filter(s=>s.games.length>=5&&s.games.length<season.length).map(s=>({...s,average:mean(s.games,stat)})).sort((a,b)=>Math.abs(b.average-baseline)-Math.abs(a.average-baseline));
 const split=splits[0];
 if(split&&Math.abs(split.average-baseline)>=Math.max(.5,baseline*.05)) notes.push(`${split.name} is out. In ${split.games.length} games without him, he averaged ${split.average.toFixed(1)} ${unit} versus ${baseline.toFixed(1)} this season.`);
 const head=played.filter(g=>g.opp===player.opp).slice(0,3);
 if(head.length>=3&&(!split||notes.length<2)) notes.push(`Last ${head.length} vs ${player.opp}: ${mean(head,stat).toFixed(1)} ${unit}, ${mean(head,stat)>=baseline?'above':'below'} his ${baseline.toFixed(1)} season average.`);
 else if(season.length>=3){const recent=season.slice(0,5); notes.push(`Last ${recent.length}: ${mean(recent,stat).toFixed(1)} ${unit} per game; season ${baseline.toFixed(1)} (${season.length} games).`);}
 return notes.slice(0,3).join(' ');
}
