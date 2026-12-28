import LotteryHistory from './LotteryHistory';
import {CountdownCover, RoundResults} from './RoundEffects';
import {useEffect, useState} from 'react';
import {useReducedMotion} from 'framer-motion';
import {RoundTicket,NumberBoard} from './RoundBoard';
import {DiceTray, Faces} from './K3Dice';
import './K3.css';

const patterns = {
  Pair: {label:'2 same', example:[4,4,2], hint:'Exactly two dice match', ways:90},
  Triple: {label:'3 same', example:[3,3,3], hint:'All three dice match', ways:6},
  'All different': {label:'Different', example:[1,3,5], hint:'Three different numbers', ways:120},
};
const ways=[1,3,6,10,15,21,25,27,27,25,21,15,10,6,3,1];
const probability = count => Number((100*count/216).toFixed(2))+'%';
export default function K3({data,left,locked,pick,message,choose,showRules,...actions}) {
  const {history,mine,options,enabled}=data;
  const [tab,setTab]=useState('Total');
  const pattern=patterns[tab];
  const reducedMotion = useReducedMotion();
  const [revealed,setRevealed] = useState(history[0]?.closes_at ?? 0);
  const latest = history[0]?.closes_at ?? 0;
  const landing = enabled && !reducedMotion && !data.waitingForRoll && latest>revealed ? latest : 0;
  useEffect(()=>{
    if (!enabled || reducedMotion) setRevealed(latest);
  },[enabled,reducedMotion,latest]);
  const closing = enabled && left<=5;
  // Keep this round out of the history and chart until the last die stops.
  const visibleHistory = landing ? history.filter(row=>row.closes_at<=revealed) : history;
  const visibleMine = landing ? mine.map(row=>row.seconds===data.seconds && row.closes_at===landing
    ? {...row,result:null,correct:null} : row) : mine;
  const status = !enabled ? 'Predictions paused by admin.'
    : pick ? 'Saved · '+pick.choice.replace(':',': ')+' · Choose another'
    : closing ? 'Round closing…' : '';

  return <>
    <RoundTicket data={data} left={left} showRules={showRules}>
      <DiceTray last={history[0]} spinning={(closing || data.waitingForRoll) && !reducedMotion} landing={landing} onStop={setRevealed}/>
    </RoundTicket>
    <div className="k3-tabs" role="group" aria-label="Prediction type">
      {['Total',...options.Pattern].map(key=><button key={key} aria-pressed={tab===key}
        onClick={()=>setTab(key)}>{patterns[key]?.label || key}</button>)}
    </div>
    {pattern?<section className="wg-board k3-pattern round-zone">
      <CountdownCover left={left}/>
      <Faces values={pattern.example}/>
      <p>{pattern.hint} &middot; {probability(pattern.ways)}</p>
      <button disabled={locked} onClick={()=>choose('Pattern:'+tab)}>Predict {pattern.label}</button>
    </section>:<NumberBoard {...actions} data={data} group="Total" hint={n=>probability(ways[n-3])} left={left} locked={locked} choose={choose}/>}
    {status&&<p className="wg-free" role="status">{status}</p>}
    {message&&<p role="alert">{message}</p>}
    <RoundResults game="k3" name={data.name} mine={visibleMine}/>
    <LotteryHistory practice={data.practice} game="k3" seconds={data.seconds} history={visibleHistory} mine={visibleMine}
      total={Math.max(0,data.historyTotal-(landing?1:0))}/>
  </>;
}
