import { useEffect, useRef, useState } from "react";
import { Character } from "./Characters";
import { DragBoard, DragTile, DropSlot } from "./DragTiles";
const names=['Chipdora','Pengsa','Upalupa'], pictures=[5,1,2];
type Crossing={banks:number[];side:number};
export function RiverGame({onResult}:{onResult:(ok:boolean,text?:string)=>void}) {
  const [banks,setBanks]=useState([0,0,0]), [side,setSide]=useState(0), [passenger,setPassenger]=useState<number|null>(null), [moving,setMoving]=useState(false), [history,setHistory]=useState<Crossing[]>([]), [unsafe,setUnsafe]=useState<number[]>([]);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
  const done=banks.every(b=>b===1)&&side===1&&!moving;
  function sail(){
    if(moving||done)return;
    const next=[...banks], destination=1-side;if(passenger!==null)next[passenger]=destination;
    const bad=[[0,1],[1,2]].flatMap(([a,b],i)=>next[a]===next[b]&&next[a]!==destination?[i]:[]);
    if(bad.length){setUnsafe(bad);onResult(false,'Those two would be left alone. Choose another passenger.');return;}
    setUnsafe([]);setHistory([...history,{banks:[...banks],side}]);setSide(destination);setMoving(true);
    timer.current=setTimeout(()=>{setBanks(next);setPassenger(null);setMoving(false);if(next.every(b=>b===1)&&destination===1)onResult(true,'Everyone crossed safely!');},450);
  }
  return <DragBoard onDrop={(tile,target)=>{
    if(tile.kind!=='passenger'||target!=='boat'||moving||done)return false;
    const i=Number(tile.value);if(banks[i]!==side)return false;setPassenger(i);setUnsafe([]);return true;
  }}>
    <div className="river-pairs" aria-label="Do not leave these pairs alone">{[[0,1],[1,2]].map(([a,b],i)=><div key={i} className={unsafe.includes(i)?'unsafe':''}><Character index={pictures[a]}/><span>⚡</span><Character index={pictures[b]}/></div>)}</div>
    <div className="river-game">
      <div className="river-shores">{[0,1].map(bank=><div key={bank} className="river-shore"><span>{bank?'Finish ⚑':'Start'}</span><div className="river-roster">{names.map((name,i)=>banks[i]===bank&&passenger!==i?<DragTile key={i} tile={{kind:'passenger',value:String(i),label:name,preview:<Character index={pictures[i]}/>}} disabled={bank!==side||moving||done}><Character index={pictures[i]}/><small>{name}</small></DragTile>:null)}</div></div>)}</div>
      <div className="river-water"><div className="river-boat" style={{left:side?'78%':'22%'}}><Character index={0}/><DropSlot target="boat" label="Boat passenger seat" className="boat-seat" disabled={moving||done}>{passenger===null?'+':<Character index={pictures[passenger]}/>}</DropSlot><span className="boat-hull" aria-hidden="true"/></div></div>
    </div>
    <div className="controls"><button disabled={moving||done} onClick={sail}>Sail {side?'←':'→'}</button><button className="secondary" disabled={passenger===null||moving||done} onClick={()=>setPassenger(null)}>Leave boat</button><button className="secondary" disabled={!history.length||moving} onClick={()=>{const previous=history[history.length-1];setBanks(previous.banks);setSide(previous.side);setPassenger(null);setUnsafe([]);setHistory(history.slice(0,-1));}}>Undo</button></div>
  </DragBoard>;
}
