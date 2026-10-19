import { Character } from "./Characters";
import type { Puzzle } from "./data";
export function FriendClueGame({p,onResult}:{p:Puzzle;onResult:(ok:boolean,text?:string)=>void}) {
  return <>
    <div className="friend-pool" aria-label="One Pochaco, one SingYangy, and one Mini Koro">{[0,7,4].map(i=><span key={i}><Character index={i}/><small>× 1</small></span>)}</div>
    <div className="friend-clue-cards">
      <div aria-label="Mia has Pochaco"><strong>Mia</strong><Character index={0}/></div>
      <div aria-label="Leo does not have SingYangy"><strong>Leo</strong><span className="friend-excluded"><Character index={7}/><span>×</span></span></div>
      <div aria-label="Sam has one of the remaining friends"><strong>Sam</strong><span className="friend-unknown">?</span></div>
    </div>
    <div className="friend-question" role="img" aria-label="Who has Mini Koro?"><Character index={4}/><span>→ ?</span></div>
    <div className="controls friend-answers">{['Mia','Leo','Sam'].map(name=><button key={name} onClick={()=>onResult(name==='Leo',name==='Leo'?p.explanation:'Check who already has Pochaco, and who cannot have SingYangy.')} >{name}</button>)}</div>
  </>;
}
