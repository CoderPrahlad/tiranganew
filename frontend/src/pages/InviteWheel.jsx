import {useEffect,useRef,useState} from 'react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import client from '../api/client';
import {Panel,errorText} from '../components/Member';
import './InviteWheel.css';

const money = n => '₹'+(n/100).toFixed(2);
const wait = ms => new Promise(resolve=>setTimeout(resolve,ms));
function Timer({seconds}) {
  return [Math.floor(seconds/3600), Math.floor(seconds/60)%60, seconds%60]
    .map(n=>String(n).padStart(2,'0')).join(':');
}

export default function InviteWheel(){
  const [round,setRound]=useState();
  const [seconds,setSeconds]=useState(0);
  const [busy,setBusy]=useState('');
  const [angle,setAngle]=useState(0);
  const [panel,setPanel]=useState('');
  const [error,setError]=useState('');
  const pending=useRef(false);
  const navigate=useNavigate();
  const {state}=useLocation();
  function apply(data){
    setRound({...data,deadline:Date.now()+data.remaining});
    setSeconds(Math.ceil(data.remaining/1000));
  }
  async function load(){
    if(pending.current) return;
    pending.current=true;
    setError('');
    try { apply((await client.get('/club/wheel')).data); }
    catch(e){ setError(errorText(e)); }
    finally { pending.current=false; }
  }
  useEffect(()=>{
    load();
    window.addEventListener('focus',load);
    return ()=>window.removeEventListener('focus',load);
  },[]);
  useEffect(()=>{
    if(!round?.remaining) return;
    const timer=setInterval(()=>{
      const left=Math.ceil((round.deadline-Date.now())/1000);
      if(left<=0 && !pending.current){
        clearInterval(timer);
        setPanel('');
        setRound({version:round.version,remaining:0});
        setAngle(0);
      }
      setSeconds(Math.max(0,left));
    },1000);
    return ()=>clearInterval(timer);
  },[round]);

  async function play(action,box){
    if(pending.current) return;
    pending.current=true;
    setBusy(box || action);
    setError('');
    try {
      const {data}=await client.post('/club/wheel',{action,version:round.version});
      const result=data.records.at(-1);
      const delay=action==='spin'?3200:action==='gift'?650:0;
      if(action==='spin') setAngle(a=>Math.ceil(a/360)*360+1800-result.index*45);
      if(delay) await wait(delay);
      apply({...data,remaining:Math.max(0,data.remaining-delay)});
      setPanel(action);
    } catch(e) {
      if(e.response?.status===409) {
        try { apply((await client.get('/club/wheel')).data); } catch { /* Retry below */ }
      }
      setError(errorText(e));
    } finally { pending.current=false; setBusy(''); }
  }
  const back=<button className="iw-back" aria-label="Back" onClick={()=>state?.from?navigate(-1):navigate('/')}>‹</button>;
  const retry=error && <button className="iw-error" role="alert" onClick={load}>{error} · Retry</button>;
  if(!round?.remaining) return <main className="iw iw-choose">
    {back}{retry}
    {round ? <>
      <div className="iw-inset">
        <h1>Cash everyday</h1>
        <div className="iw-boxes">{[1,2,3,4].map(i=><button key={i} disabled={!!busy} aria-label={'Gift '+i}
          className={busy===i?'opening':''} onClick={()=>play('gift',i)}><i/><b/></button>)}</div>
      </div>
      <p>Choose your reward</p>
      <small>Invite Wheel only · No wallet credit</small>
    </> : !error && <p>Loading…</p>}
  </main>;
  const left=Math.max(0,50000-round.amount);
  const invite=<Link className="iw-button" to="/promotion">INVITE FRIENDS TO GET SPIN</Link>;
  const records=<section className="iw-record">{[...round.records].reverse().map(r=>
    <div key={r.at}><span>{r.label}<small>{new Date(r.at).toLocaleString('en-IN')}</small></span>{money(r.amount)}</div>)}</section>;
  const titles={gift:'Your gift',spin:'Spin reward',rules:'Invite Wheel rules',history:'Record',
    short:'Insufficient amount',empty:'No spins left',confirm:'Save wheel reward',claim:'Wheel reward saved'};
  return <main className="iw">
    <header>{back}<h1>Invite Wheel</h1>
      <button aria-label="Rules" onClick={()=>setPanel('rules')}>?</button>
      <button aria-label="Record" onClick={()=>setPanel('history')}>☷</button>
    </header>
    {retry}
    <p>My Amount(<Timer seconds={seconds}/>)</p>
    <strong className="iw-amount">{money(round.amount)}</strong>
    <button className="iw-button" disabled={!!busy || round.claimed} onClick={()=>setPanel(left?'short':'confirm')}>
      {round.claimed?'SAVED':'CASH OUT'}</button>
    <div className="iw-inset">
      <div className="iw-stage">
        <div className="iw-disc" style={{transform:'rotate('+angle+'deg)'}}>
          {round.prizes.map((n,i)=><span key={i} style={{transform:'rotate('+i*45+'deg)'}}>
            ₹{n===10?'0.10':n/100}<b>{[0,1,4].includes(i)?'💸':'🪙'}</b></span>)}
        </div>
        <button className="iw-spin" disabled={!!busy || !left} onClick={()=>round.spins?play('spin'):setPanel('empty')}>
          {left?'X'+round.spins:'✓'}<small>{left?'FREE SPIN':'COMPLETE'}</small>
        </button>
      </div>
    </div>
    {!!left && invite}
    <p>{left?'Only '+money(left)+' left to reach ₹500.00':'₹500 target reached'}</p>
    <small>Invite Wheel only · No wallet credit or cash payout</small>
    <h2>Record</h2>{records}
    {panel && <Panel title={titles[panel]} onClose={()=>setPanel('')}>
      {['gift','spin'].includes(panel) && <><strong className="iw-win">+{money(round.records.at(-1).amount)}</strong>
        <p>Added to your Invite Wheel amount only.</p></>}
      {panel==='rules' && <p>Choose a gift worth ₹450–₹479.90. You have 72 hours, one free spin and one extra spin per new referral. Each of the eight sectors has an equal chance. At ₹500 or more, save your result in the wheel record. This promotion has no cash value and never changes your wallet.</p>}
      {panel==='history' && records}
      {panel==='short' && <p>You need {money(left)} more to cash out</p>}
      {['empty','short'].includes(panel) && invite}
      {['confirm','claim'].includes(panel) && <p>{money(round.amount)} · Wheel record only. No money will be transferred to your wallet.</p>}
      <button className="iw-button" disabled={!!busy} onClick={()=>panel==='confirm'?play('claim'):setPanel('')}>
        {panel==='confirm'?'Save reward':'OK'}</button>
    </Panel>}
  </main>;
}
