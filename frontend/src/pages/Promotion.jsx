import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Panel,Copy,Loading,useRemote,when,coins} from '../components/Member';
import {Published} from '../components/Site';
import './Tiranga.css';
import './Promotion.css';

const rows=[
  ['team_port','Subordinate data'],['commission','Commission detail'],
  ['invite_reg','Invitation rules'],['server','Agent line customer service'],
  ['rebateRatio','Rebate ratio']
];
const value=n=>Number(n||0).toLocaleString('en-IN',{maximumFractionDigits:2});
function Icon({name}){
  return <svg aria-hidden="true"><use href={'/images/tiranga/agency.svg#icon-'+name}/></svg>;
}
function Column({title,count,stats,open}){
  return <button onClick={open}>
    <strong>{title}</strong>
    <span><b>{count}</b>Number of register</span>
    <span><b>{value(stats?.deposits)}</b>Deposit number</span>
    <span><b>{value(stats?.amount)}</b>Deposit amount</span>
    <span><b>{value(stats?.first)}</b>Number of people making first deposit</span>
  </button>;
}

export default function Promotion(){
  const account=useRemote('/auth/me');
  const state=useRemote('/club/invitations',15000);
  const [panel,open]=useState('');
  const [team,selectTeam]=useState(false);
  const [filter,filterBy]=useState('');
  const [message,say]=useState('');
  const code=String(account.data?.referral_code||'');
  const link=window.location.origin+'/register?ref='+encodeURIComponent(code);
  const data=state.data;
  const direct=data?.refs||[];
  const indirect=data?.teamRefs||[];
  const members=(team?indirect:direct).filter(m=>String(m.public_id).includes(filter.trim()));
  function show(title,isTeam=false){
    filterBy('');
    selectTeam(isTeam);
    say('');
    open(title);
  }
  async function share(){
    try {await navigator.share({title:'Invitation',url:link});}
    catch(e){if(e.name!=='AbortError') say('Use Copy link to share your invitation.');}
  }
  return <div className="agency-page">
    <header>Agency<button aria-label="Subordinate data" onClick={()=>show('Subordinate data')}><Icon name="subordinate"/></button></header>
    <Loading state={state}/>
    {data && <>
      <section className="agency-summary">
        <button onClick={()=>show('Commission detail')}>{value(data.yesterday)}</button>
        <h2>Yesterday's total commission</h2>
        <p>{data.eligible?'Invite friends to earn commission':'Track your invitations and team'}</p>
        <div>
          <Column title="Direct subordinates" count={direct.length} stats={data.direct} open={()=>show('Subordinate data')}/>
          <Column title="Team subordinates" count={data.team} stats={data.indirect} open={()=>show('Subordinate data',true)}/>
        </div>
      </section>
    </>}
    <Loading state={account}/>
    <button className="agency-invite" disabled={!code} onClick={()=>show('Invitation link')}>INVITATION LINK</button>
    <section className="agency-menu">
      {code?<Copy className="agency-row" text={code}><Icon name="copy_Code"/>Copy invitation code<small>{code}</small></Copy>
        :account.data && <p>Invitation code unavailable</p>}
      {rows.map(([icon,title])=>{
        const label=<><Icon name={icon}/>{title}<i aria-hidden="true"/></>;
        return icon==='server'?<Link className="agency-row" key={icon} to="/customer-service">{label}</Link>
          :<button className="agency-row" key={icon} onClick={()=>show(title)}>{label}</button>;
      })}
      {data && <section className="agency-totals">
        <h2><Icon name="promotionData"/>Promotion data</h2>
        <div>
          <button onClick={()=>show('Commission detail')}><b>{value(data.week)}</b>This Week</button>
          <button onClick={()=>show('Commission detail')}><b>{value(data.total)}</b>Total commission</button>
          <button onClick={()=>show('Subordinate data')}><b>{direct.length}</b>Direct Subordinate</button>
          <button onClick={()=>show('Subordinate data',true)}><b>{direct.length+Number(data.team)}</b>Total number of subordinates in the team</button>
        </div>
      </section>}
      <Published section="promotions"/>
    </section>
    {panel && <Panel title={panel} onClose={()=>open('')}>
      {panel==='Invitation link' && <>
        <p>{link}</p>
        <Copy className="member-primary" text={link}>Copy link</Copy>
        {navigator.share && <button className="member-primary" onClick={share}>Share</button>}
        {message && <p role="status">{message}</p>}
      </>}
      {panel==='Subordinate data' && <>
        <div className="member-filters">{['Direct','Team'].map((title,i)=><button key={title}
          aria-pressed={team===Boolean(i)} onClick={()=>{selectTeam(Boolean(i));filterBy('');}}>{title}</button>)}</div>
        <input aria-label="Search member ID" placeholder="Search member ID" value={filter} onChange={e=>filterBy(e.target.value)}/>
        {members.map(m=><div className="member-line" key={m.id}><span>{m.public_id}<small>Registered {when(m.created_at)}</small></span></div>)}
        {data && !members.length && <p>{filter?'No matching members.':'No invited members yet.'}</p>}
      </>}
      {panel==='Commission detail' && data && <>
        <p>Yesterday · ₹{coins(data.yesterday)}<br/>This week · ₹{coins(data.week)}<br/>Total · ₹{coins(data.total)}</p>
        {data.commissions?.length?data.commissions.map(c=><div className="member-line" key={c.id}>{when(c.created_at)}<b>+₹{coins(c.amount)}</b></div>):<p>No commissions recorded yet.</p>}
      </>}
      {panel==='Invitation rules' && <>
        <p>Share your invitation link or code before registration. Direct members sign up with your code. Team members sign up through your direct members. Self-referrals are excluded.</p>
        <p>Deposit number counts completed deposits. First deposits count unique depositors. Commission days start at midnight IST and weeks begin on Monday.</p>
      </>}
      {['Invitation rules','Rebate ratio'].includes(panel) && data && <p>{data.eligible?
        'Each eligible direct registration credits ₹15 to your main balance and ₹50 to the new member’s bonus balance. No percentage rebate applies to team deposits.':
        'Referral commission is currently unavailable for this account.'}</p>}
      {!data && panel!=='Invitation link' && <Loading state={state}/>}
    </Panel>}
  </div>;
}
