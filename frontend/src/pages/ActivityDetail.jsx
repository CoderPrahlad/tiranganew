import {useState} from 'react';
import {Link,Navigate,useLocation,useNavigate,useParams} from 'react-router-dom';
import {Panel,Loading,useRemote,coins,when,errorText} from '../components/Member';
import {dateIST} from '../../../shared/ist.mjs';
import client from '../api/client';
import useWallet from '../store/walletStore';
import './ActivityDetail.css';

function Icon({name}){
  return <svg aria-hidden="true"><use href={'/images/activity/details.svg#icon-'+name}/></svg>;
}

const categories = [['All','all'],['Lottery','lottery'],['Casino','video'],['Rummy','chess'],
  ['Slots','slot'],['Sports','sport'],['Fishing','fish']];

function Rebate(){
  const state=useRemote('/club/vip',30000);
  const [category,select]=useState('All');
  const [historyOpen,open]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,say]=useState('');
  const supported=category==='All'||category==='Lottery';
  const reward=supported && state.data?.claims?.find(c=>c.kind==='monthly');
  const history=supported ? state.data?.history?.filter(c=>c.claimKey?.startsWith('vip:monthly:')) || [] : [];
  const total=rows=>rows.reduce((sum,row)=>sum+Number(row.amount),0);
  const today=dateIST(Date.now());
  async function receive(){
    if(!reward || busy) return;
    setBusy(true);
    try {
      const {data}=await client.post('/club/vip/claim',{key:reward.key});
      say('₹'+coins(data.received)+' credited to your INR wallet.');
      useWallet.getState().reload();
    } catch(err){say(errorText(err));}
    finally {state.reload();setBusy(false);}
  }
  return <>
    <nav className="ad-tabs" aria-label="Rebate categories">
      {categories.map(([title,icon])=><button key={title} aria-pressed={category===title} onClick={e=>{
        select(title);say('');e.currentTarget.scrollIntoView({inline:'center',block:'nearest'});
      }}><Icon name={icon}/>{title}</button>)}
    </nav>
    <section className="ad-rebate">
      <h2>{category}-Total betting rebate</h2>
      <button className="ad-count" onClick={state.reload}><Icon name="rebateRealTime"/> Real-time count</button>
      <strong><Icon name="rebate"/> {coins(reward?.amount||0)}</strong>
      <p>Upgrade VIP level to increase rebate rate</p>
      <div><span>Today rebate<b>{total(history.filter(r=>dateIST(r.created_at)===today))}</b></span>
        <span>Total rebate<b>{total(history)}</b></span></div>
      <small>{supported?'Includes the monthly VIP reward and lottery rebate.':'No rebate available for this category.'}</small>
      <Loading state={state}/>
      <button className="ad-action" disabled={!reward || busy} onClick={receive}>One-Click Rebate</button>
      {message && <p role="status">{message}</p>}
    </section>
    <h2 className="ad-history">Rebate history</h2>
    <button className="ad-all" onClick={()=>open(true)}>All history</button>
    {historyOpen && <Panel title={category+' rebate history'} onClose={()=>open(false)}>
      {history.map(row=><article key={row.id}>{row.note} · ₹{coins(row.amount)}<small>{when(row.created_at)}</small></article>)}
      {!history.length && <p>No rebate records yet.</p>}
    </Panel>}
  </>;
}

function Jackpot(){
  const [modal,set]=useState('');
  return <>
    <section className="ad-jackpot">
      <h2>Super Jackpot</h2>
      <p>When you get the Super Jackpot in 【Slots】Can get 1 additional bonus</p>
      <p>The reward is valid for 3 day, and you will not be able to claim it after it expires!</p>
    </section>
    <button className="ad-action ad-batch" disabled><Icon name="super_no"/>Receive in batches</button>
    <div className="ad-options">
      <button onClick={()=>set('Rule')}><Icon name="rule"/>Rule</button>
      <button onClick={()=>set('Winning star')}><Icon name="winningStar"/>Winning star</button>
    </div>
    <section className="ad-empty"><Icon name="empty"/>You don't have a big jackpot yet, let's bet</section>
    <Link className="ad-action ad-go" to="/#sec-slots">Go bet</Link>
    {modal && <Panel title={modal} onClose={()=>set('')}>
      {modal==='Rule'?<p>Each qualifying Slots Super Jackpot earns one additional bonus. Claim it within 3 days. No jackpot rewards are currently available.</p>:<p>No winners published yet.</p>}
    </Panel>}
  </>;
}

function FirstGift(){
  const [details,show]=useState(false);
  return <>
    <section className="ad-gift">
      <h2>First gift</h2>
      <p>There are two types of new member gift package rewards：</p>
      <div><i>1</i>Bonus for first deposit negative profit</div>
      <div><i>2</i>Play games and get bonuses only for new members</div>
      <button onClick={()=>show(true)}>Activity details</button>
    </section>
    <section className="ad-start"><b>Event start time</b>2024-06-06 00:00:00</section>
    <table className="ad-table">
      <thead><tr><th>Conditions of participation</th><th>Get Compensation Bonus</th><th>Bonus limit</th></tr></thead>
      <tbody><tr><td>First deposit for new users</td><td>Total <em>30%</em> compensation from First Deposit Amount</td><td><em>₹200.00</em></td></tr></tbody>
    </table>
    <p className="ad-note">ⓘ The membership system that meets the standard automatically distributes bonuses</p>
    <button className="ad-availability" onClick={()=>show(true)}>Offer currently unavailable</button>
    {details && <Panel title="First gift" onClose={()=>show(false)}>
      <p>First deposit compensation for new members is 30% of the first deposit, up to ₹200. A second package covers new member game bonuses.</p>
      <p>This offer is currently inactive. Deposits and play will not trigger a first gift.</p>
    </Panel>}
  </>;
}

function Attendance(){
  const [panel,setPanel]=useState('');
  return <>
    <section className="attendance-hero">
      <h2>Attendance bonus</h2>
      <p>Get rewards based on consecutive login days</p>
      <div>Attended consecutively <b>0</b> Day</div>
      <p>Accumulated</p>
      <strong>&#8377;0.00</strong>
      <footer>
        <button onClick={()=>setPanel('Game Rules')}>Game Rules</button>
        <button onClick={()=>setPanel('Attendance history')}>Attendance history</button>
      </footer>
    </section>
    <ol className="attendance-days">
      {[4,20,65,180,450,2200,6000].map((amount,i)=><li key={amount}>
        <span>&#8377;{coins(amount)}</span>
        <img src={'/images/activity/'+(i===6?'week-gift':'coin')+'.png'} alt=""/>
        <small>{i+1} Day</small>
      </li>)}
    </ol>
    <button className="ad-action attendance-button" onClick={()=>setPanel('Attendance')}>Attendance</button>
    {panel && <Panel title={panel} onClose={()=>setPanel('')}>
      {panel==='Game Rules' && <p>The schedule shows rewards for seven consecutive login days. Day 7 has the highest reward.</p>}
      <p>{panel==='Attendance history'?'No attendance records available.':'Attendance check-in and reward claims are currently unavailable.'}</p>
    </Panel>}
  </>;
}

const pages={daily:['Attendance',Attendance],rebate:['Rebate',Rebate],jackpot:['Super Jackpot',Jackpot],welcome:['Activity details',FirstGift]};
export default function ActivityDetail(){
  const {offer}=useParams();
  const navigate=useNavigate();
  const {state}=useLocation();
  if(!Object.hasOwn(pages,offer)) return <Navigate replace to="/activity"/>;
  const [title,Content]=pages[offer];
  return <div className="ad-page">
    <header><button aria-label="Back" onClick={()=>state?.fromActivity?navigate(-1):navigate('/activity',{replace:true})}>‹</button>{title}</header>
    <Content/>
  </div>;
}
