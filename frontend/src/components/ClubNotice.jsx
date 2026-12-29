import {useNavigate} from 'react-router-dom';
import client from '../api/client';
import '../pages/Home.css';
import {useEffect,useRef,useState} from 'react';
import useAuthStore from '../store/authStore';
import './LoginOffers.css';
import {useSite} from './Site';

import HomeImage from './HomeImage';
import SandboxPreview,{activeDemo} from './SandboxPreview';

export const lotteryIds = new Set(['wingo','k3','5d','trx','moto']);

function GameNotice({game,onClose}) {
  const navigate=useNavigate();
  const token=useAuthStore(s=>!!s.accessToken);
  const viewer=useAuthStore(s=>s.user?.demo);
  const [prompt,setPrompt]=useState(!lotteryIds.has(game.id));
  const [status,setStatus]=useState('loading');
  const [entryInfo,setEntryInfo]=useState(null);
  const preview=!prompt && (status==='demo'||new URLSearchParams(window.location.search).get('hzura')==='demo');
  const dialog=useRef(null);
  useEffect(()=>{
    if(!prompt && !preview && status!=='login')return;
    const el=dialog.current;
    el.showModal();
    return ()=>el.close();
  },[prompt,preview,status]);
  const closeRef=useRef(onClose);
  closeRef.current=onClose;
  useEffect(()=>{
    if(status!=='unavailable')return;
    const timer=setTimeout(()=>closeRef.current(),2500);
    return ()=>clearTimeout(timer);
  },[status]);
  useEffect(()=>{
    if(prompt || preview)return;
    setStatus('loading');
    const controller=new AbortController();
    const {signal}=controller;
    async function open(){
      try {
        const {data}=await client.get('/games',{signal,timeout:10000});
        const entry=data.categories.flatMap(c=>c.games).find(g=>g.slug===game.id);
        if(signal.aborted)return;
        setEntryInfo(entry);
        if(!entry?.launchable&&!entry?.depositPrompt&&!viewer&&!lotteryIds.has(game.id)){
          const demo=await activeDemo(game.id,signal).catch(()=>false);
          if(signal.aborted)return;
          if(demo)return setStatus('demo');
        }
        if(!entry?.launchable)return setStatus('unavailable');
        if(viewer)return setStatus('unavailable');
        if(!token)return setStatus('login');
        const result=await client.post('/games/launch',{code:game.id},{signal,timeout:15000});
        if(!signal.aborted)window.location.assign(result.data.url);
      } catch { if(!signal.aborted)setStatus('unavailable'); }
    }
    open();
    return ()=>controller.abort();
  },[game.id,token,viewer,preview,prompt]);
  if(!prompt && !preview && (status==='loading'||status==='unavailable'))return <div role="status"
    style={{position:'fixed',bottom:100,left:'50%',transform:'translateX(-50%)',background:'#202450',color:'white',padding:'12px 18px',borderRadius:14,zIndex:9999,width:'max-content',maxWidth:'90vw'}}>
    {status==='loading'?'Opening game…':'Game unavailable. Please try again later.'}
    <button style={{marginLeft:12}} aria-label="Close" onClick={onClose}>×</button>
  </div>;
  return <dialog ref={dialog} className="club-notice game-notice" aria-labelledby="game-title" onCancel={onClose}>
    <h2 id="game-title">{entryInfo?.name || game.title}</h2>
    <div aria-live="polite">
      <div className="notice-cover">
        <HomeImage id={game.artId || game.id} upload={game.thumbnail || entryInfo?.thumbnail}/>
      </div>
      {preview?<SandboxPreview key={game.id} game={game}/>:prompt?
        <p>A wallet deposit is optional and won’t unlock unavailable games.</p>
        :<p>{status==='login'?'Sign in to play.':'Checking game availability…'}</p>}
    </div>
    {prompt&&<button onClick={()=>token?navigate('/wallet?amount=1000'):navigate('/login',{state:{walletDeposit:true}})}>Deposit ₹1,000</button>}
    {prompt&&<button className="game-dismiss" onClick={()=>setPrompt(false)}>Continue without deposit</button>}
    {!preview&&status==='login'&&<button onClick={()=>navigate('/login',{state:{launchGame:game.id}})}>Sign in</button>}
    <button className="game-dismiss" onClick={onClose}>Close</button>
  </dialog>;
}

export default function ClubNotice({game,onClose}){
  return game?<GameNotice game={game} onClose={onClose}/>:<Welcome onClose={onClose}/>;
}

function Welcome({onClose}){
  const navigate=useNavigate();
  const userId=useAuthStore(s=>s.user?.id);
  const {bannerArt}=useSite();
  const ref=useRef(null);
  const [step,next]=useState(0);
  const [failed,fail]=useState(false);
  const key='tiranga-deposit-day-'+userId;
  const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
  const title=['XMAS SPECIAL BONUS 🎄','SCAM ALERT','Extra first deposit bonus'][step];
  useEffect(()=>{
    const dialog=ref.current;
    const before=document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow='hidden';
    return ()=>{dialog.close();document.body.style.overflow=before;};
  },[]);
  function confirm(){
    if(step===1){
      try {if(localStorage.getItem(key)===today())return onClose();} catch {}
    }
    next(step+1);
  }
  function remember(e){
    try {
      if(e.target.checked)localStorage.setItem(key,today());
      else localStorage.removeItem(key);
      fail(false);
    }catch{e.target.checked=false;fail(true);}
  }
  return <dialog ref={ref} className={'login-offers step-'+step} aria-label={title} onCancel={onClose}>
    <header>{title}{step===2&&<small>Preview only · Check Activity for active rewards</small>}</header>
    <div key={step} className="offer-scroll">
      {step===0&&(bannerArt?.tirangaWelcome?<img src={bannerArt.tirangaWelcome} alt="Christmas offer"/>:
        <div className="xmas-art">✦ ❄ Tiranga ❄ ✦<b>CHRISTMAS<br/>RECHARGE BONUS</b>
          <img src="/images/activity/week-gift.png" alt=""/>
          <strong>5%</strong>VIP 2 · Offer preview<small>Check Activity for current offers</small>
        </div>)}
      {step===1&&<div className="security-sheet"><b>SECURITY NOTICE</b><h2>Scam Alert</h2>Protect your account, OTP, and funds.
        <article><strong>Withdrawal Security Warning</strong>
          <ol><li>You never need to share an OTP to receive a withdrawal.</li>
          <li>Keep your OTP, password and PIN private, even if someone claims to be from customer service.</li>
          <li>Ignore unexpected payment links. Open the app directly to check your account.</li></ol>
        </article>
        <article><strong>Beware of Calls &amp; Messages</strong>Anyone asking you to transfer money to release a withdrawal may be trying to scam you. End the conversation.</article>
        <article><strong>Need help?</strong>Contact customer service through your account. Report suspicious transactions to your bank immediately.</article>
      </div>}
      {step===2&&[[100000,800],[50000,500],[10000,200]].map(([amount,reward])=>
        <article key={amount}><div>First deposit <em>{amount}</em><em>+ ₹{reward}.00</em></div>
          <p>Example bonus for a first deposit of ₹{amount}</p>
          <div><span>0/{amount}</span><button onClick={()=>navigate(amount>50000?'/activity/welcome':'/wallet?amount='+amount)}>{amount>50000?'Details':'Deposit'}</button></div>
        </article>)}
    </div>
    <footer>{step<2?<button onClick={confirm}>Confirm</button>:<>
      <label><input type="checkbox" onChange={remember}/> No more reminders today</label>
      <button onClick={()=>navigate('/activity')}>Activity</button>
      {failed&&<small role="alert">Couldn’t save preference</small>}
    </>}</footer>
    {step===2&&<button className="offer-close" aria-label="Close" onClick={onClose}>×</button>}
  </dialog>;
}
