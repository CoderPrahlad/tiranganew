import {useState} from 'react';
import {Link, Navigate, useLocation, useNavigate, useSearchParams} from 'react-router-dom';
import {MemberPage, Loading, Panel, useRemote, coins, when} from '../components/Member';
import {Published} from '../components/Site';
import './Tiranga.css';
import './Activity.css';

const base = '/images/activity/';
const shortcuts = [
  ['events','Activity Award','activityReward-BoOhZCc8'],
  ['rebate','Betting rebate','BettingRebate-CX5vPPvO'],
  ['jackpot','Super Jackpot','superJackpot-Dhs_EeS5'],
  ['welcome','First gift','memberGift-CF2kldda'],
  ['wheel','Invite Wheel','invite_wheel-Bw4Ypz7O']
];
const detailViews = ['rebate','jackpot','welcome','daily'];
const cards = [
  ['gift','Gifts','Enter the redemption code to receive gift rewards'],
  ['daily','Attendance bonus','The more consecutive days you sign in, the higher the reward will be.']
];
const banners = [
  ['deposit','💸 First Deposit Bonus 💸','welcome'],
  ['checkin','💰 Get Daily Check-in Bonus 💰','daily'],
  ['aviator','Aviator Multiplier Bonus'],
  ['recharge','Cumulative Recharge Rewards'],
  ['video','Creative Video Rewards'],
  ['login','Daily Login Mystery Rewards'],
  ['wingo','WINGO Win Streak Bonus'],
  ['affiliate','Tiranga Affiliate Gold Rewards','referral'],
  ['mission','⚙️ Mission Bonus ⚙️'],
  ['agent','Agent Commission','referral']
];
const titles = Object.fromEntries([...shortcuts,...cards,...banners,
  ['history','Bonus details'],['weekly','Weekly rewards']]);

function GiftPage({back}) {
  const [message, setMessage] = useState('');
  function receive(event) {
    event.preventDefault();
    setMessage(event.currentTarget.elements.code.value.trim()
      ? 'Gift code redemption is currently unavailable.'
      : 'Please enter a gift code.');
  }
  return <section className="gift-page" aria-label="Gifts">
    <div className="gift-hero">
      <button type="button" aria-label="Back" onClick={back}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" aria-hidden="true"><path d="M16 3 7 12l9 9"/></svg>
      </button>
      <h1>Hi</h1>
      <p>We have a gift for you</p>
      <img src={base+'gift-crown.png'} alt=""/>
    </div>
    <div className="gift-content">
      <form onSubmit={receive}>
        <label htmlFor="gift-code">Please enter the gift code below</label>
        <input id="gift-code" name="code" placeholder="Please enter gift code" autoComplete="off" onChange={()=>setMessage('')}/>
        <button type="submit">Receive</button>
        {message && <p role="status">{message}</p>}
      </form>
      <section>
        <h2><img src={base+'giftHistory.svg'} alt=""/>History</h2>
        <div className="gift-empty"><img src="/images/tiranga/history-empty.svg" alt=""/>No data</div>
      </section>
      <section>
        <h2><img src={base+'shuoming.svg'} alt=""/>Redemption Notes</h2>
        <ul>
          <li>Each gift code can be used once. Check the offer for reward details.</li>
          <li>Check the minimum spend and expiry date before using a coupon.</li>
        </ul>
      </section>
    </div>
  </section>;
}

function ActivityPanel({view, close, data, format, state}) {
  const [phase, setPhase] = useState('active');
  const banner = banners.find(([id]) => id === view);
  const type = banner?.[2] || view;
  const events = data.events.filter(e => view === 'events' || e.type === type);
  const filtered = events.filter(e => e.phase === phase);
  const invite = type === 'referral';
  return <Panel title={titles[view]} onClose={close}>
    {!data ? <Loading state={state}/> : view === 'history' ? <>
      {!data.demo && <div className="member-line"><span>Available bonus</span><b>{format(data.available)}</b></div>}
      {data.claims.length ? data.claims.map(c => <div key={c.id} className="member-line">
        <span>{c.name}<small>{when(c.created_at)}</small></span>
        <b className="credit">+{format(c.amount)}</b>
      </div>) : <p>No rewards recorded yet.</p>}
    </> : <>
      {banner && <img src={base+view+'.jpg'} alt=""/>}
      {view === 'events' && <Published section="activities"/>}
      {events.length > 0 && <div className="member-filters">
        {['active','upcoming','expired'].map(f => <button key={f} aria-pressed={phase === f} onClick={() => setPhase(f)}>{f}</button>)}
      </div>}
      {filtered.map(e => <article className="member-line" key={e.id}>
        <span>{e.name}<small>{e.description}</small>
          {e.valid_from && <small>Starts {when(e.valid_from)}</small>}
          {e.valid_to && <small>Ends {when(e.valid_to)}</small>}
        </span>
      </article>)}
      {!filtered.length && <p>No {phase} offers available.</p>}
      {filtered.length > 0 && phase === 'active' && <p>Reward claims are closed.</p>}
      {invite && <Link className="activity-link" to="/promotion">View invitations and commission</Link>}
      <Link className="activity-link" to="/activity?view=history">Bonus details</Link>
      <Link className="activity-link" to="/customer-service">Customer service</Link>
    </>}
  </Panel>;
}

export default function Activity() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const view = params.get('view');
  const show = name => name === 'checkin' ? navigate('/activity/daily',{state:{fromActivity:true}})
    : name === 'wheel' ? navigate('/invite-wheel', {state:{from:'/activity'}})
    : detailViews.includes(name) ? navigate('/activity/'+name,{state:{fromActivity:true}})
    : setParams({view:name}, {state:{activityPanel:true}});
  const close = () => location.state?.activityPanel ? navigate(-1) : setParams({}, {replace:true});
  const state = useRemote(view === 'gift' ? null : '/club/activity', 20000);
  const data = state.data;
  const format = amount => data.demo ? coins(amount) + ' demo coins' : '₹' + coins(amount);

  if (view === 'gift') return <GiftPage back={params.get('from') === 'account' ? ()=>navigate('/account',{replace:true}) : close}/>;
  if (detailViews.includes(view)) return <Navigate replace to={"/activity/"+view}/>;
  if (view === "wheel") return <Navigate replace to="/invite-wheel"/>;
  return <div className="club-activity"><MemberPage>
    <section className="activity-summary">
      <Link to="/"><img src="/images/tiranga/logo.png" alt="Tiranga"/></Link>
      <Loading state={state}/>
      {data && <>
        <div><span>Today's bonus<strong>{format(data.today)}</strong></span>
          <span>Total bonus<strong>{format(data.total)}</strong></span></div>
        <button onClick={() => show('history')}>Bonus details</button>
      </>}
    </section>
    <div className="activity-shortcuts">
      {shortcuts.map(([id,title,icon]) => <button key={id} onClick={() => show(id)}>
        <img src={base+icon+'.png'} alt=""/>{title}
      </button>)}
    </div>
    <div className="activity-pair">
      {cards.map(([id,title,description]) => <button key={id} onClick={() => show(id)}>
        <img src={base+id+'.png'} alt=""/>
        <b>{title}</b><span>{description}</span>
      </button>)}
    </div>
    <div className="activity-posters">
      {banners.map(([id,title]) => <button key={id} onClick={() => show(id)}>
        <img loading="lazy" src={base+id+'.jpg'} alt=""/>{title}
      </button>)}
      <span>No more</span>
    </div>
    {Object.hasOwn(titles,view) && <ActivityPanel key={view} view={view} close={close} data={data} state={state} format={format}/>}
  </MemberPage></div>;
}
