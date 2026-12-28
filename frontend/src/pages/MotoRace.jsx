import {useState} from 'react';
import LotteryHistory from './LotteryHistory';
import {when} from '../../../shared/ist.mjs';
import {Period,RoundResults} from './RoundEffects';
import RaceBike from './RaceBike';
import {RoundTicket,NumberBoard} from './RoundBoard';
import './MotoRace.css';

const ranks=['1st','2nd','3rd'];
const colors=['#fb383e','#4964ff','#ffab20','#22ca64','#27a4ff','#ab49ff','#b86531','#04cbb9','#8fc1e6','#ff7537'];
const numbers=colors.map((_,i)=>i+1);
const fmt=n=>Number(n).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});


function Ball({n}) {
  return <span className="mr-ball" style={{'--paint':colors[n-1]}}><b>{n}</b></span>;
}

function Podium({row}){
  return <div className="mr-podium"><Period ms={row.closes_at}/>{row.result.map((n,i)=><span key={i}>{ranks[i]} <b style={{background:colors[n-1]}}>{n}</b></span>)}</div>;
}
export default function MotoRace({data,left,showRules,notice,...actions}) {
  const [rank,setRank]=useState('1st');
  const [bike,setBike]=useState(2);

  const {history,mine,seconds}=data;
  const races=history.slice(0,100);
  return <>
    <RoundTicket data={data} left={left} showRules={showRules}>
      {history.length?history[0].result.slice(0,3).map((n,i)=><span className="race-medal" key={i}>{ranks[i]} <Ball n={n}/></span>):'First race pending'}
    </RoundTicket>
    <NumberBoard {...actions} group={rank} colors={colors} left={left} data={data} caption="Number 9X · Size and parity 2X">
      <div className="mr-ranks">{ranks.map(r=><button key={r} aria-pressed={rank===r} onClick={()=>setRank(r)}>{r} Number</button>)}</div>
    </NumberBoard>
    {notice&&<p role="status">{notice}</p>}
    <details className="mr"><summary>Bike statistics and results</summary>
    <div className="mr-stage">
      <div className="mr-list">{numbers.map(n=><button aria-label={'Bike '+n} key={n} aria-pressed={bike===n} onClick={()=>setBike(n)}><RaceBike color={colors[n-1]} number={n}/></button>)}</div>
      <div className="mr-rider" key={bike}><RaceBike color={colors[bike-1]} number={bike} rider/></div>
      <div className="mr-stats"><b>NO.{bike}</b>{races.length===1?'Last race':'Last '+races.length+' races'}
        {ranks.map((r,i)=>{
          const hits=races.filter(row=>row.result[i]===bike).length;
          return <div key={r}>{r} <strong>{hits}</strong><i style={{width:Math.min(47,hits*3)+'%'}}/></div>;
        })}
      </div>
    </div>
    {history.length?<details className="mr-results"><summary><Podium row={history[0]}/></summary>
      <div>{races.slice(1).map(row=><Podium key={row.closes_at} row={row}/>)}</div></details>:<p>Waiting for the first race</p>}
    </details>
    <LotteryHistory game="moto" seconds={seconds} history={history} mine={mine} total={data.historyTotal} practice={data.practice}
      renderPersonal={rows=><div className="mr-entries">{rows.map(item=>{
        const [r,n]=item.choice.split(':');
        return <div className="mr-entry" key={item.id??item.closes_at+item.choice}>{r}
          {Number(n)?<Ball n={n}/>:<b>{n}</b>}
          <div><Period ms={item.closes_at}/><small>{when(item.submitted_at||item.closes_at)}</small></div>
          <div>{item.archived?'Archived':item.correct==null?'Pending':item.correct?'Win':'Loss'}<small>{fmt(item.points??item.stake)}</small></div>
        </div>;
      })}</div>}/>
    <RoundResults game="moto" name={data.name} mine={mine}/>
  </>;
}
