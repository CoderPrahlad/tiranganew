import {useState} from 'react';
import {Period} from './RoundEffects';

const sum = result => result.reduce((total,n)=>total+Number(n),0);
const formats = {
  k3:{start:3,end:18,big:11,label:'Dice total'},
  moto:{start:1,end:10,big:6,label:'Podium',positions:['1st','2nd','3rd']},
  '5d':{start:0,end:9,big:5,label:'Digit',positions:[...'ABCDE']},
};
const standard={start:0,end:9,big:5,label:'Number'};

function stats(results,n) {
  let first=-1, last=-1, count=0, streak=0, longest=0;
  results.forEach((result,i)=>{
    if(result!==n) {streak=0;return;}
    if(first<0) first=i;
    last=i;
    count++;
    longest=Math.max(longest,++streak);
  });
  return {
    missing:first<0?results.length:first,
    average:count<2?'—':Math.round((last-first)/(count-1)-1),
    count,longest
  };
}

export function WinGoChart({history,game,seconds}) {
  const [page,setPage]=useState(0);
  const [position,select]=useState(0);
  const {start,end,big,label,positions}=formats[game] || standard;
  const digits=Array.from({length:end-start+1},(_,i)=>start+i);
  const sample=history.slice(0,100);
  const value=row=>game==='k3'?sum(row.result):Number(row.result[position]);
  const results=sample.map(value);
  const values=digits.map(n=>stats(results,n));
  const rows=sample.slice(page*10,page*10+10);
  const points=rows.map((row,i)=>((value(row)-start+.5)*100/digits.length)+','+(i*10+5)).join(' ');
  return <div className="win-chart" style={{'--columns':digits.length}}>
    {positions && <div className="chart-positions" aria-label={label}>{positions.map((title,i)=>
      <button key={title} aria-pressed={i===position} onClick={()=>select(i)}>{title}</button>)}</div>}
    <div className="win-chart-scroll"><div className={game==='k3'?'dice-chart':undefined}>
    <div className="win-chart-head"><b>Period</b><b>{label}</b></div>
    <div className="win-stats">
      <div><strong>Statistic</strong><span>(last {sample.length} Periods)</span></div>
      <div><span>Winning Numbers</span>{digits.map(n=><i key={n}>{n}</i>)}</div>
      {Object.entries({missing:'Missing',average:'Avg missing',count:'Frequency',longest:'Max consecutive'}).map(([key,label])=>
        <div key={key}><span>{label}</span>{values.map((v,n)=><span key={n}>{v[key]}</span>)}</div>)}
    </div>
    <div className="win-trend">
      <svg viewBox={'0 0 100 '+rows.length*10} preserveAspectRatio="none" aria-hidden="true">
        <polyline points={points} stroke="#f43c46" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke"/>
      </svg>
      {rows.map(row=>{
        const {closes_at}=row;
        const n=value(row);
        return <div key={closes_at}>
          <Period game={game} seconds={seconds} ms={closes_at}/>
          {digits.map(d=><i key={d} className={d===n?'hit hit-'+n:''}>{d}</i>)}
          <b className={n>=big?'large':''}>{n>=big?'B':'S'}</b>
        </div>;
      })}
    </div>
    </div></div>
    {sample.length>10 && <div className="history-pager">
      <button aria-label="Previous chart page" disabled={!page} onClick={()=>setPage(page-1)}>‹</button>
      {page+1}/{Math.ceil(sample.length/10)}
      <button aria-label="Next chart page" disabled={(page+1)*10>=sample.length} onClick={()=>setPage(page+1)}>›</button>
    </div>}
  </div>;
}

export function StrategyPreview({history,seconds,game}) {
  const key=game+'-preview-'+seconds;
  const {big,start,end,label}=game==='5d'?{start:0,end:45,big:23,label:'Sum'}:formats[game]||standard;
  const [selection,setSelection]=useState(()=>{
    try {return sessionStorage.getItem(key);} catch {return null;}
  });
  const [showHistory,toggle]=useState(false);
  const [help,setHelp]=useState(false);
  const results=history.slice(0,100).map(row=>(game==='moto'?Number(row.result[0]):sum(row.result))>=big?'Big':'Small');
  function select(side) {
    const next=side===selection?null:side;
    setSelection(next);
    try {
      if(next) sessionStorage.setItem(key,next);
      else sessionStorage.removeItem(key);
    } catch { /* The preview also works without browser storage. */ }
  }
  return <div className="win-strategy">
    <section>
      <div className="win-strategy-title">
        <button onClick={()=>setHelp(!help)} aria-expanded={help}>Betting Strategy ⓘ</button>
        <button onClick={()=>toggle(!showHistory)} aria-expanded={showHistory}>◷ History</button>
      </div>
      {help && <p>This preview highlights past results only. It cannot predict future draws or place bets.</p>}
      {showHistory ? <div className="win-sample">{history.slice(0,10).map((row,i)=>
        <p key={row.closes_at}><Period game={game} seconds={seconds} ms={row.closes_at}/><b>{results[i]}</b></p>)}
        {!results.length&&'No data'}</div> :
        <div className="win-choice"><img src="/images/tiranga/history-empty.svg" alt=""/>
          {selection ? 'BigSmall · '+selection : 'Please select a strategy'}
        </div>}
      <small>Preview only · No automatic bets</small>
    </section>
    {['Big','Small'].map(side=>{
      const matches=results.filter(s=>s===side).length;
      return <section key={side}>
        <div className="win-strategy-name">
          <div><span className="strategy-avatar" aria-hidden="true">🦁</span>Micheal</div>
          <div>BigSmall<p>{label} · {side==='Big'?big+'–'+end:start+'–'+(big-1)}</p>
            <span className="strategy-tag">{side}</span> <span className="strategy-tag">Preview</span>
          </div>
        </div>
        <p>Result frequency <strong>{results.length?(100*matches/results.length).toFixed(1)+'%':'—'}</strong></p>
        <p>Matching rounds <b>{matches}</b></p><p>Total rounds <b>{results.length}</b></p>
        <button className="win-follow" aria-pressed={selection===side} onClick={()=>select(side)}>
          {selection===side?'Stop preview':'Follow Strategy'}
        </button>
      </section>;
    })}
  </div>;
}
