import { useState } from "react";
import type { Puzzle } from "./data";
import { SvgCharacter } from "./Characters";
export const lineEdges = [[0,1],[1,2],[2,3],[3,0],[0,2],[0,4],[4,2]];
export const islandEdges = [[0,1],[0,2],[1,3],[3,2],[2,4],[3,4]];
export function PathGame({p,onResult}: {p:Puzzle;onResult:(ok:boolean,text?:string)=>void}) {
  const islands=p.id===27, edges=islands?islandEdges:lineEdges;
  const points=islands?[[10,50],[35,15],[60,75],[60,25],[90,50]]:[[20,80],[50,35],[80,80],[50,60],[50,10]];
  const [path,setPath]=useState<number[]>(islands?[0]:[]), [used,setUsed]=useState<number[]>([]);
  const done=islands?path.length===5&&path[4]===4:used.length===edges.length;
  function step(i:number) {
    if(done)return;
    if(!path.length){setPath([i]);return;}
    const last=path[path.length-1];
    const edge=edges.findIndex(([a,b])=>a===last&&b===i||a===i&&b===last);
    if(edge<0)return;
    if(islands?path.includes(i):used.includes(edge))return;
    const next=[...path,i], nextUsed=[...used,edge];setPath(next);setUsed(nextUsed);
    if(islands?next.length===5&&i===4:nextUsed.length===edges.length)onResult(true,p.explanation);
  }
  return <>
    <svg className="graph" viewBox="0 0 100 100" data-path={path.join(',')}>
      {edges.map(([a,b],i)=><line key={i} x1={points[a][0]} y1={points[a][1]} x2={points[b][0]} y2={points[b][1]} stroke={used.includes(i)?'#1738c5':'#cbd1df'} strokeWidth={used.includes(i)?3:2} data-used={used.includes(i)} />)}
      {points.map(([x,y],i)=><g key={i} role="button" tabIndex={0} aria-label={`${islands?'Island':'Friend'} ${String.fromCharCode(65+i)}`} aria-disabled={done} onClick={()=>step(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();step(i);}}}>
        <circle cx={x} cy={y} r={7} fill={path.includes(i)?'#d6e1ff':'#ffe8b0'} stroke={path[path.length-1]===i?'#1738c5':'transparent'} strokeWidth={1.4}/>
        <SvgCharacter index={i} x={x} y={y} size={11}/>
        <text x={x} y={y+11} textAnchor="middle" fontSize={4} fill="#14234b">{String.fromCharCode(65+i)}{islands&&i===0?' ▶':islands&&i===4?' ⚑':''}</text>
      </g>)}
    </svg>
    <div className="controls path-controls"><span>{islands?path.length:used.length} / {islands?5:edges.length} {islands?'islands':'lines'}</span><button className="secondary" disabled={path.length<=(islands?1:0)} onClick={()=>{setPath(path.slice(0,-1));setUsed(used.slice(0,-1));}}>Undo</button></div>
  </>;
}
