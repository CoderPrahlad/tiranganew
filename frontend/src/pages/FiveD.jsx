import {useState} from 'react';
import {NumberBall} from './LotteryFrame';
import {RoundResults} from './RoundEffects';
import {RoundTicket,NumberBoard} from './RoundBoard';
import './FiveD.css';

export default function FiveD({data,left,showRules,message,children,...actions}) {
  const [group,setGroup]=useState('A');
  const result=data.history[0]?.result;
  const total=result?.reduce((a,b)=>a+Number(b),0);
  return <>
    <RoundTicket data={data} left={left} showRules={showRules}>
      {result?result.map((n,i)=><NumberBall key={i} number={n} color={n%2?'#18ba69':'#ff4045'}/>):'First draw pending'}
    </RoundTicket>
    <NumberBoard {...actions} data={data} left={left} group={group}
      caption={group==='Sum'?'Previous sum: '+(total??'—')+' · Big starts at 23':data.practice?'': 'Number 9X · Size and parity 2X'}>
      <div className="five-tabs" role="group" aria-label="Digit or sum">
        {[...'ABCDE','Sum'].map(key=><button key={key} aria-pressed={group===key} onClick={()=>setGroup(key)}>{key}</button>)}
      </div>
    </NumberBoard>
    {message&&<p role="status">{message}</p>}
    {children}
    <RoundResults game="5d" name={data.name} mine={data.mine}/>
  </>;
}
