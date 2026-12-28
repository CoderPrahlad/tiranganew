import {LogoSpinner} from '../components/TabTransition';
import {prepareGame} from '../api/round';

import {useState,useEffect,useRef} from 'react';
import {useLocation,useNavigate} from 'react-router-dom';
import ClubNotice from '../components/ClubNotice';
﻿import {useSite} from '../components/Site';
import Leaderboard from '../components/Leaderboard.jsx';
import SectionPanel from '../components/SectionPanel.jsx';
import {Loading,useRemote} from '../components/Member';
import { sections } from '../data/games.js';
import './Home.css';
import './Tiranga.css';
import './HomeResults.css';
import {HomeTop,HomeFooter,groups} from '../components/TirangaHome';
import useAuthStore from '../store/authStore';

const guestCovers={
  slots:['JILI','PG','JDB','Microgaming','CQ9','Evolution'],
  sports:['Sports','Sports','ARBET'],
  casino:['Crazy Time','Dragon Tiger','American Roulette','Super Andar Bahar','Auto Roulette','Super Sic Bo'],
  fishing:['Fishing','Fishing','Jackpot Fishing','Dinosaur Tycoon','Bombing Fishing','Happy Fishing']
};

function GuestRewards(){
  const dialog=useRef(null);
  const navigate=useNavigate();
  useEffect(()=>{
    function promptLogin(e){
      if(!e.target.closest('.club-card,.club-section-title button,.club-banner a,.tg-nav a:not([href="/"]),.tg-info a[href="/wallet"]')) return;
      e.preventDefault();
      e.stopPropagation();
      dialog.current.showModal();
    }
    document.addEventListener('click',promptLogin,true);
    return ()=>document.removeEventListener('click',promptLogin,true);
  },[]);
  return <dialog ref={dialog} className="tg-rewards" aria-labelledby="rewards-title"
    onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
    <section>
      <img src="/images/tiranga/event-gift.png" alt=""/>
      <h2 id="rewards-title">Event Rewards</h2>
      <p>Log in to participate in the <span>event rewards</span> and unlock all 8 exclusive rewards</p>
      <button onClick={()=>navigate('/login')}>Log in now to participate</button>
      <button onClick={()=>dialog.current.close()}>Don't log in yet, continue browsing</button>
    </section>
  </dialog>;
}

const art = new Map(sections.flatMap(s=>s.games).map(g=>[g.id,g]));

const order = ['popular','lottery','original','slots','sports','casino','fishing','rummy'];
const priority = id => order.includes(id) ? order.indexOf(id) : order.length;

export default function Home() {
  const guest=useAuthStore(s=>!s.accessToken);
  const location=useLocation(),navigate=useNavigate();
  const pending = useRef(null);
  const [opening, setOpening] = useState(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function openLottery(id) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setOpening({id});
    try {
      await Promise.all([import('./Game.jsx'), prepareGame(id, controller.signal)]);
      if (!controller.signal.aborted) navigate('/game/' + id);
    } catch {
      if (!controller.signal.aborted) {
        controller.abort();
        setOpening({id, failed:true});
      }
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }
  const [notice,show]=useState(()=>location.state?.welcome?{}:null);
  useEffect(()=>{
    if(location.state?.welcome)navigate('/',{replace:true,state:null});
  },[location.state,navigate]);
  const {site,bannerArt}=useSite();
  const catalogue=useRemote('/games',30000);
  const banners=useRemote('/games/banners',30000);
  const alerts=useRemote('/games/announcements',30000);
  const preview = !catalogue.data && !!catalogue.error;
  useEffect(()=>{
    if(location.hash !== '#sec-slots' || (!catalogue.data && !preview)) return;
    const slots=document.getElementById('sec-slots');
    if(slots) slots.scrollIntoView();
    else document.querySelector('.tg-categories a[href="#sec-slots"]')?.click();
    navigate('/',{replace:true});
  },[location.hash,catalogue.data,preview,navigate]);
  const categories=catalogue.data?.categories.map(c=>({
    title:c.name,image:c.image,id:c.slug,games:c.games.map(g=>({
      from:'#233487',to:'#396aee',icon:'🎮',...art.get(g.slug),id:g.slug,launchable:g.launchable,title:g.name,thumbnail:g.thumbnail,featured:g.featured,isNew:g.isNew,popular:g.popular
    }))
  })) || (preview ? sections.map(c=>({...c,games:c.games.map(g=>({...g}))})) : []);
  const byId=new Map(categories.flatMap(c=>c.games).map(game=>[game.id,game]));
  const covers = ['aviator.jpeg','chicken-road-2.png','vortex.png','wingo30.png','aviator-dark.png','mines.png'];
  const referenceRtp = [97.51,97.96,96.03,96.2,96.55,97.38];
  const picks = ['aviator','chicken-road-2','vortex','wingo','aviator','mines'].map((id,i)=>{
    const game=byId.get(id);
    if(!game&&!preview&&!guest)return null;
    return {...game,id,title:game?.title||['Aviator','Chicken Road 2','Vortex','Win Go','Aviator','Mines'][i],
      artId:'pick-'+i,referenceRtp:referenceRtp[i],thumbnail:'/images/tiranga/'+covers[i]};
  });
  for(const title of groups){
    const id=title.toLowerCase();
    if(!categories.some(c=>c.id===id))categories.push({title,id,games:[]});
  }
  const popular=categories.find(c=>c.id==='popular');
  popular.title='Platform recommendation';
  const moreGames=popular.games.filter(g=>!picks.some(p=>p?.id===g.id));
  popular.games=picks.filter(Boolean);
  const lottery=categories.find(c=>c.id==='lottery');
  const names={wingo:'Win Go',k3:'K3','5d':'5D',trx:'Trx Win Go',moto:'MotoRace'};
  const sequence=['wingo','k3','5d','trx','moto'];
  lottery.games=lottery.games.map(g=>names[g.id]?{...g,title:names[g.id],thumbnail:'/images/tiranga/'+g.id+'.png'}:g)
    .sort((a,b)=>sequence.indexOf(a.id)-sequence.indexOf(b.id));
  const original=categories.find(c=>c.id==='original');
  const featured=[picks[0],picks[1],...(preview||catalogue.data?[{id:'pubg-mini',title:'PUBG Mini',thumbnail:'/images/tiranga/pubg-mini.png'}]:[]),picks[2],picks[4],picks[5]]
    .filter(Boolean).map(({referenceRtp,...game})=>game);
  original.games=[...featured,...original.games,...moreGames.filter(g=>!original.games.some(o=>o.id===g.id))];
  const rummy=categories.find(c=>c.id==='rummy');
  const vendors=['v8poker','koolbet'];
  rummy.games=[
    ...vendors.map(id=>({...byId.get(id),id,title:'Rummy',thumbnail:'/images/tiranga/'+id+'.png'})),
    ...rummy.games.filter(g=>!vendors.includes(g.id))
  ];
  categories.sort((a,b) => (a===rummy?100:priority(a.id)) - (b===rummy?100:priority(b.id)));
  if(guest){
    const rates=[96.37,97.87,97.15,97.98,97.23,96.36];
    popular.games=picks.map((g,i)=>({...g,referenceRtp:rates[i]}));
    lottery.games=sequence.map(id=>({id,title:names[id],thumbnail:'/images/tiranga/'+id+'.png'}));
    original.games=[picks[0],picks[1],{id:'pubg-mini',title:'PUBG Mini',thumbnail:'/images/tiranga/pubg-mini.png'},picks[2],picks[4],{...picks[5],thumbnail:'/images/tiranga/original0.png'}]
      .map(g=>({...g,referenceRtp:null}));
    rummy.games=rummy.games.slice(0,2);
    for(const category of categories){
      const id=category.id;
      if(!order.includes(id)) category.games=[];
      if(guestCovers[id]) category.games=guestCovers[id].map((title,i)=>({
        id:id+i,title,thumbnail:'/images/tiranga/'+id+i+'.png'
      }));
    }
  }
  return (
    <>
      {guest&&<GuestRewards/>}
      <HomeTop categories={categories} alerts={alerts.data?.announcements||[]} banners={banners.data?.banners||[]} bannerArt={bannerArt}/>
      {opening && <div className="game-opening">
        {opening.failed ? <div role="alert">Unable to load game.
          <button onClick={() => openLottery(opening.id)}>Retry</button>
        </div> : <LogoSpinner/>}
        <button onClick={() => {pending.current?.abort(); pending.current=null; setOpening(null);}}>Cancel</button>
      </div>}
      {site?.maintenance&&<p className="px-3 py-2 text-sm text-amber-200 break-words">{site.maintenance}</p>}
      {!guest&&(preview ? <button className="club-retry" onClick={catalogue.reload}>Offline preview &middot; Retry connection</button> : <Loading state={catalogue}/>)}
      {categories.filter(c=>c.id!=='hzura' && c.games.length).map(section => <SectionPanel key={section.id} onLottery={openLottery} section={section} onNotice={game=>show({game})}/>)}

      <Leaderboard/>
      <HomeFooter/>
      {notice&&<ClubNotice game={notice.game} onClose={()=>show(null)}/>}
    </>
  );
}
