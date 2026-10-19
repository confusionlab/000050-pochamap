import { useEffect, useState } from "react";
import { Character } from "./Characters";
export function LastPickGame({onResult}:{onResult:(ok:boolean,text?:string)=>void}) {
  const [remaining,setRemaining]=useState(8), [turn,setTurn]=useState<'you'|'pengsa'|'done'>('you'), [last,setLast]=useState('');
  useEffect(()=>{
    if(turn!=='pengsa')return;
    const timer=setTimeout(()=>{
      const take=remaining%3||Math.min(2,remaining), next=remaining-take;
      setRemaining(next);setLast(`Pengsa took ${take}.`);
      if(!next){setTurn('done');onResult(false,'Pengsa took the last one. Try again!');}
      else setTurn('you');
    },600);
    return()=>clearTimeout(timer);
  },[turn]);
  function take(n:number){
    if(turn!=='you'||n>remaining)return;
    const next=remaining-n;setRemaining(next);setLast(`You took ${n}.`);
    if(!next){setTurn('done');onResult(true,'You took the last one!');}else setTurn('pengsa');
  }
  return <>
    <div className="pick-players"><span className={turn==='you'?'active':''}><Character index={0}/>You</span><span className={turn==='pengsa'?'active':''}><Character index={1}/>Pengsa</span></div>
    <div className="pick-tokens">{Array.from({length:8},(_,i)=><span className={i<remaining?'':'taken'} key={i}>{i<remaining?<Character index={i}/>:null}</span>)}</div>
    <div className="pick-status" role="status"><strong>{remaining} left</strong><span>{turn==='you'?'Your turn':turn==='pengsa'?'Pengsa’s turn…':'Finished'}{last&&` · ${last}`}</span></div>
    <div className="controls">{[1,2].map(n=><button key={n} disabled={turn!=='you'||n>remaining} onClick={()=>take(n)}>Take {n}</button>)}</div>
  </>;
}
