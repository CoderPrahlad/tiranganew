import {useState, useRef, useEffect} from 'react';
import {ProfileAvatar, Loading, useRemote, errorText, when, coins} from '../components/Member';
import {Link} from 'react-router-dom';
import client from '../api/client';
import useWallet from '../store/walletStore';

import './AccountVip.css';

const money = value => '\u20b9' + coins(value);
const benefits = [['level','Level up rewards'], ['monthly','Monthly reward']];
const base='/images/vip/';
function Icon({name}){
  return <svg aria-hidden="true"><use href={base+'icons.svg#icon-'+name}/></svg>;
}
function Benefit({art,title,description,amount,icon}){
  return <div className="av-row">
    <img src={base+art+'.png'} alt=""/>
    <div>{title}<small>{description}</small></div>
    <aside>{icon ? <span><Icon name={icon}/>{amount}</span> : <>
      <span><img src={base+'gold.png'} alt=""/>{amount}</span>
      <span><Icon name="love"/>0</span>
    </>}</aside>
  </div>;
}

export default function AccountVip({user}) {
  const state = useRemote('/club/vip', 60000);
  const {data} = state;
  const [tab,setTab] = useState('History');
  const [selected,select] = useState(null);
  const [all,expand] = useState(false);
  const [busy,setBusy] = useState('');
  const [message,say] = useState('');
  const track = useRef(null);
  const level = data?.level;
  const index = selected ?? Math.max(1,level || 0);
  useEffect(() => {
    const row = track.current;
    const item = row?.children[index-1];
    if (item) row.scrollLeft = item.offsetLeft - (row.clientWidth - item.clientWidth)/2;
  }, [level]);
  if (!data) return <Loading state={state}/>;
  const tiers = data.tiers.filter(t=>t.id>0);
  const tier = tiers.find(t=>t.id===index) || tiers[0];
  function moveTo(id){
    const row=track.current;
    const item=row.children[id-1];
    if(!item) return;
    select(id);
    row.scrollLeft=item.offsetLeft-(row.clientWidth-item.clientWidth)/2;
  }
  async function receive(reward) {
    if (busy || !reward) return;
    setBusy(reward.key);
    say('');
    try {
      const result = await client.post('/club/vip/claim', {key:reward.key});
      say(money(result.data.received) + ' credited to your INR wallet.');
      useWallet.getState().reload();
    } catch (err) { say(errorText(err)); }
    finally { state.reload(); setBusy(''); }
  }
  return <div className="ac-vip-page">
    <div className="av-hero">
      <div className="av-person">
        <ProfileAvatar id={user.avatar_url}/>
        <div>
          <span className="ac-vip"><img src={base+'badge'+Math.max(level,1)+'.png'} alt=""/><b>VIP{level}</b></span>
          <strong>{user.nickname || 'Member ' + user.public_id}</strong>
        </div>
      </div>
      <div className="av-summary">
        <div><b>{data.exp.toLocaleString('en-IN')} EXP</b>My experience</div>
        <div><b>{data.disabled ? 'Inactive' : <><em>{data.days}</em> Days</>}</b>Payout time</div>
      </div>
    </div>
    <div className="av-content">
      <p className="av-banner">{data.disabled ? 'VIP rewards require a real INR account.' : 'VIP level rewards are settled at 2:00 am on the 1st of every month'}</p>
      <div className="av-carousel" ref={track} role="group" aria-label="VIP levels" tabIndex={0}
        onKeyDown={e=>{
          if(['ArrowLeft','ArrowRight'].includes(e.key)){
            e.preventDefault();
            moveTo(index+(e.key==='ArrowLeft'?-1:1));
          }
        }}
        onScroll={e=>{
          const row=e.currentTarget;
          const center=row.scrollLeft+row.clientWidth/2;
          const current=[...row.children].findIndex(el=>Math.abs(el.offsetLeft+el.clientWidth/2-center)<el.clientWidth/2);
          if(current>=0) select(tiers[current].id);
        }}>
        {tiers.map(t=>{
          const reached=t.id<=level;
          const pct=Math.min(100,data.exp*100/t.exp);
          return <button className="av-tier" key={t.id} aria-pressed={index===t.id}
            onClick={()=>moveTo(t.id)} style={{'--art':'url('+base+'bg'+t.id+'.png)'}}>
            <img className="av-badge" src={base+'badge'+t.id+'.png'} alt=""/>
            <span className="av-name"><img src={base+'rank.png'} alt=""/>VIP{t.id}
              {!reached && <img src={base+'lock.png'} alt=""/>}
              <small>{reached?'Achieved':'Not open yet'}</small>
            </span>
            <span>Upgrading VIP{t.id} requires<br/>{t.exp}EXP</span>
            <span className="av-rate">Bet &#8377;1=1EXP</span>
            <span className="av-number">VIP{t.id}</span>
            <span className="av-track"><i style={{width:pct+'%'}}/></span>
            <span className="av-progress"><b>{Math.floor(data.exp)}/{t.exp}</b>
              {reached?'Level unlocked':Math.ceil(t.exp-data.exp)+' EXP to level up'}</span>
          </button>;
        })}
      </div>
      <section className="av-benefits">
        <h2><Icon name="diamond"/> VIP{tier.id} Benefits level</h2>
        <Benefit art="level" title="Level up rewards" description="Each account can only receive 1 time" amount={tier.level}/>
        <Benefit art="deposit" title="Deposit Reward" description="No deposit reward configured" amount="Inactive" icon="weal3"/>
        <Link to="/account?view=Safe"><Benefit art="safe" title="Safe" description="Daily interest on Safe funds" amount={data.disabled?'Inactive':'0.1%'} icon="weal4"/></Link>
        <Benefit art="rebate" title="Rebate rate" description="Eligible lottery stakes" amount={tier.rebateBps/100+'%'} icon="weal5"/>
        <Benefit art="monthly" title="Monthly reward" description="Once per month" amount={tier.monthly}/>
      </section>
      <section className="av-benefits">
        <h2><Icon name="crown"/> My benefits</h2>
        <div className="av-art">{benefits.map(([kind,name])=>{
          const reward = data.claims.find(c=>c.kind===kind);
          return <div key={kind}>
            <img src={base+kind+'.png'} alt=""/>
            <strong>{name}</strong>
            <small>{reward ? 'VIP'+reward.level+' '+money(reward.amount) : 'No reward due'}</small>
            <button disabled={!reward || !!busy} onClick={()=>receive(reward)}>{busy && busy===reward?.key?'Receiving...':'Receive'}</button>
          </div>;
        })}</div>
        {message && <p role="status">{message}</p>}
      </section>
      <div className="av-tabs">{['History','Rules'].map(name=><button key={name} aria-pressed={name===tab} onClick={()=>setTab(name)}>{name}</button>)}</div>
      {tab==='History' ? <>
        {!data.history.length && <p>No VIP rewards received yet.</p>}
        {data.history.slice(0,all?undefined:4).map(h=><article key={h.id} className="av-record">
          <b>{money(h.amount)}</b><strong>Successfully received</strong>{h.note}<small>{when(h.created_at)}</small>
        </article>)}
        {data.history.length>4 && <button className="av-more" onClick={()=>expand(!all)}>{all?'Show less':'View All'}</button>}
      </> : <div className="av-rules">
        <p>Each &#8377;1 staked from your INR wallet on lottery games earns 1 EXP. Bonus stakes and practice rounds do not earn EXP. Levels do not expire.</p>
        <p>Receive each level reward once, starting with the lowest unclaimed level. All VIP rewards go to your INR wallet.</p>
        <p>At 2 AM IST on the first of each month, your level determines your monthly reward. The rebate uses the previous cycle's cash stakes. Claim before the next cycle starts.</p>
      </div>}
    </div>
  </div>;
}
