import {useState,useEffect} from 'react';
import {when} from '../../../shared/ist.mjs';
import client from '../api/client';
import {Period,numberColors} from './RoundEffects';
import {Faces} from './K3Dice';
import {duration} from './LotteryFrame';
import './LotteryHistory.css';
import {WinGoChart, StrategyPreview} from './WinGoHistory';
import {Link} from 'react-router-dom';

const sum = numbers=>numbers.reduce((a,b)=>a+b,0);

function Results({game,rows,seconds}) {
  if(game==='moto') return <table>
    <thead><tr><th>Period</th><th>1st</th><th>2nd</th><th>3rd</th></tr></thead>
    <tbody>{rows.map(row=><tr key={row.closes_at}>
      <td><Period game={game} seconds={row.seconds} ms={row.closes_at}/></td>
      {row.result.slice(0,3).map((n,i)=><td key={i}><b className="race-place">{n}</b></td>)}
    </tr>)}</tbody>
  </table>;
  const k3=game==='k3';
  const digits=game==='5d';
  return <table>
    <thead><tr><th>Period</th>
      {k3 ? <><th colSpan="3">Sum</th><th>Results</th></>
        : digits ? <><th>Result</th><th>Sum</th></>
        : <><th>Number</th><th>Big Small</th><th>Color</th></>}
    </tr></thead>
    <tbody>{rows.map(({closes_at,result})=>{
      const n=sum(result);
      const colors=numberColors(n);
      return <tr key={closes_at}>
        <td><Period game={game} seconds={seconds} ms={closes_at}/><small>{when(closes_at)}</small></td>
        {k3 ? <>
          <td>{n}</td><td>{n<11?'Small':'Big'}</td><td>{n%2?'Odd':'Even'}</td>
          <td><Faces values={result}/></td>
        </> : digits ? <>
          <td><span className="history-digits">{result.map((v,i)=><b key={i}>{v}</b>)}</span></td>
          <td><span className="five-total" aria-label={n+' '+(n<23?'Small':'Big')+' '+(n%2?'Odd':'Even')}>
            {n} <b>{n<23?'S':'B'}</b><b>{n%2?'O':'E'}</b>
          </span></td>
        </> : <>
          <td><b className={'history-number '+colors.join(' ')}>{n}</b></td>
          <td>{n<5?'Small':'Big'}</td>
          <td><span className="history-colors" role="img" aria-label={colors.join(' and ')}>
            {colors.map(color=><i key={color} className={color}/>)}
          </span></td>
        </>}
      </tr>;
    })}</tbody>
  </table>;
}

function Personal({rows,game}) {
  return <table>
    <thead><tr><th>Period</th><th>Pick</th><th>Match</th><th>Result</th></tr></thead>
    <tbody>{rows.map(row=><tr key={row.id??row.closes_at+'-'+row.seconds+'-'+row.choice}>
      <td><Period game={game} seconds={row.seconds} ms={row.closes_at}/><small>{duration(row.seconds)}</small></td>
      <td>{row.choice.replace(':',' ')}{row.submitted_at&&<small>{when(row.submitted_at)}</small>}</td>
      <td>{row.archived?'Archived':row.correct==null?'Pending':row.correct?'Correct':'Miss'}</td>
      <td>{row.result ? game==='k3'?<Faces values={row.result}/>:row.result.join(' ') : '—'}</td>
    </tr>)}</tbody>
  </table>;
}

export default function LotteryHistory({game,seconds,history,mine,total,practice,renderPersonal}) {
  const [tab,setTab]=useState('Game history');
  const [page,setPage]=useState(1);
  const [older,setOlder]=useState(null);
  const personal=tab==='My history';
  const tabs=['Game history','Chart','Follow Strategy','My history'];
  const count=personal?mine.length:Math.min(500,total);
  const pages=Math.max(1,Math.ceil(count/10));
  const latest=history[0]?.closes_at;
  const request=tab==='Game history' && page>1 ? game+'-'+seconds+'-'+page+'-'+latest : null;

  useEffect(()=>{
    if (!request) return;
    const controller=new AbortController();
    client.get(practice?'/lottery/practice/'+game:'/lottery/'+game+'/history',{params:{seconds,page},signal:controller.signal,timeout:10000})
      .then(({data})=>setOlder({request,rows:data.rows}))
      .catch(()=>{if(!controller.signal.aborted) setOlder({request,error:true});});
    return ()=>controller.abort();
  },[game,seconds,page,request,practice]);

  const loading=request && older?.request!==request;
  const rows=personal ? mine.slice((page-1)*10,page*10)
    : request ? older?.rows : history.slice(0,10);
  return <section className="round-history" id="wg-history" aria-label="Round history">
    <div className="history-tabs">
      {tabs.map(name=><button key={name} aria-pressed={tab===name}
        onClick={event=>{
          event.currentTarget.scrollIntoView({block:'nearest',inline:'center'});
          setTab(name);setPage(1);
        }}>{name}</button>)}
    </div>
    {personal && <div className="win-detail"><Link to={"/account?view=Game%20history&game="+game}>Detail 〉</Link></div>}
    {tab==='Follow Strategy' ? <StrategyPreview game={game} history={history} seconds={seconds}/>
      : loading ? <p>Loading results…</p>
      : request && older.error ? <p role="alert">Could not load this page. Try again.</p>
      : personal && !rows?.length ? <div className="win-empty"><img src="/images/tiranga/history-empty.svg" alt=""/>No data</div>
      : !rows?.length ? <p>{personal?'No predictions yet':'Waiting for the first result'}</p>
      : tab==='Chart' ? <WinGoChart seconds={seconds} history={history} game={game}/>
      : personal && renderPersonal ? renderPersonal(rows)
      : personal ? <Personal rows={rows} game={game}/> : <Results seconds={seconds} game={game} rows={rows}/>}
    {tab!=='Chart' && tab!=='Follow Strategy' && pages>1 && <div className="history-pager">
      <button aria-label="Previous page" disabled={page===1} onClick={()=>setPage(page-1)}>‹</button>
      <span aria-live="polite">{page}/{pages}</span>
      <button aria-label="Next page" disabled={page>=pages || loading} onClick={()=>setPage(page+1)}>›</button>
    </div>}
  </section>;
}
