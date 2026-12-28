import {useEffect,useState} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {Panel} from './Member';
import {LanguageButton} from '../Language';
import useAuthStore from '../store/authStore';
import AnnouncementBar from './AnnouncementBar';
import BannerSlider from './BannerSlider';

const base='/images/tiranga/';
export const groups=['Popular','Lottery','Casino','Slots','Sports','Rummy','Fishing','Original'];
const promos=Array.from({length:6},(_,i)=>({id:'local'+i,image_url:base+'banner'+i+'.jpg',link_url:'/activity'}));
const depositBanner={id:'first-deposit',image_url:'/images/activity/deposit.jpg',link_url:'/wallet'};
const navigation=[['/','Home','home'],['/activity','Activity','activity'],['/invite-wheel','Get ₹500','wheel'],['/promotion','Promotion','promotion2'],['/account','Account','main']];
function Icon({name}){
  return <svg aria-hidden="true"><use href={base+'icons.svg#icon-'+name}/></svg>;
}

export function HomeNav(){
  const {pathname}=useLocation();
  return <nav className="tg-nav" aria-label="Main navigation">
    {navigation.map(([to,title,name])=><Link key={name} to={to} state={name==="wheel"?{from:pathname}:undefined} aria-current={pathname===to?'page':undefined}>
      {name==='wheel'?<img className="tg-wheel" src={base+'wheel.svg'} alt=""/>:<Icon name={name}/>}
      <span>{title}</span>
    </Link>)}
  </nav>;
}

export function HomeTop({banners,alerts,categories,bannerArt}){
  const [compact,setCompact]=useState(false);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setCompact(entry.boundingClientRect.bottom<=91),{rootMargin:'-90px 0px 0px'});
    observer.observe(document.querySelector('.tg-categories'));
    return ()=>observer.disconnect();
  },[]);
  const [menu,setMenu]=useState(false);
  const user=useAuthStore(s=>!!s.accessToken);
  const notices=alerts.length?alerts:[{id:'welcome',title:'Welcome to the Tiranga Games!',content:'Greetings, Gamers and Enthusiasts! Play responsibly. 18+ only.'}];
  return <>
    <header className="tg-head" hidden={compact}>
      <Link to="/"><img src={base+'logo.png'} alt="Tiranga"/></Link>
      {user ? <button aria-label="Messages and account" onClick={()=>setMenu(true)}><Icon name="messageIconRed"/></button>
        : <div className="tg-auth"><Link to="/login">Log in</Link><Link to="/register">Register</Link></div>}
    </header>
    {menu&&<Panel title={menu===true?"Messages":menu} onClose={()=>setMenu(false)}>
      {menu!==true?<p>No games available in this category right now.</p>:<div className="tg-menu">
        <Link to="/notifications">Notification</Link>
        {user?<><Link to="/account">Account</Link><Link to="/wallet">Wallet</Link></>:<><Link to="/login">Log in</Link><Link to="/register">Register</Link></>}
        {notices.map(a=><article key={a.id}><b>{a.title}</b><p>{a.content}</p></article>)}
      </div>}
    </Panel>}
    <BannerSlider categories={categories} art={bannerArt} banners={[depositBanner,...banners,...promos]}/>
    <AnnouncementBar announcements={notices}/>
    <div className="tg-categories">
      {groups.map(title=>{
        const id=title.toLowerCase();
        return <a key={id} href={'#sec-'+id} onClick={e=>{if(!document.getElementById('sec-'+id)){e.preventDefault();setMenu(title)}}}>
          <img src={base+id+'-bg.png'} alt=""/>
          <img src={base+id+'.png'} alt=""/>
          <strong>{title}</strong>
        </a>;
      })}
    </div>
    {compact&&<nav className="tg-quick">{groups.map(title=><a key={title} href={"#sec-"+title.toLowerCase()} onClick={e=>{if(!document.getElementById("sec-"+title.toLowerCase())){e.preventDefault();setMenu(title)}}}><img src={base+title.toLowerCase()+".png"} alt=""/>{title}</a>)}</nav>}
  </>;
}

export function HomeFooter(){
  return <footer className="tg-footer">
    <section className="tg-info">
      <header>
        <img src={base+'logo.png'} alt="Tiranga"/>
        <img className="tg-age" src={base+'info0.svg'} alt="18+"/>
        <Link to="/customer-service" aria-label="Customer support"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#ff4d50"/><path fill="white" d="M12 10q-5 4 3 14t12 5l2-3-6-5-3 2-4-6 2-2-3-6Z"/><path d="M21 9q9 1 10 11M21 13q5 1 6 7" fill="none" stroke="white" strokeWidth="1.5"/></svg></Link>
      </header>
      <div className="tg-partners">
        {['CQ9','Microgaming','JDB','Evolution','JILI','Choice'].map((name,i)=>
          <img key={name} src={base+'info'+(i+1)+'.svg'} alt={name}/>)}
      </div>
      <p>The Tiranga platform advocates fairness, justice, and openness. Explore lottery, original games, sports and slots.</p>
      <p>Check the rules and available game modes before playing. Demo results are illustrative only.</p>
      <p>Open your <Link to="/wallet">Wallet</Link> to review deposits and withdrawals. Contact customer service for help.</p>
      <aside>Gambling can be addictive, please play rationally.<br/>Tiranga only accepts customers above the age of 18.</aside>
    </section>
    <nav className="tg-links" aria-label="Help and settings">
      <div><img src={base+'info7.svg'} alt=""/>Language <LanguageButton/></div>
      <Link to="/notifications"><img src={base+'info8.svg'} alt=""/>Announcement</Link>
      <Link to="/customer-service"><img src={base+'info9.svg'} alt=""/>24/7 Customer service</Link>
      <Link to="/beginners-guide"><img src={base+'info10.svg'} alt=""/>Beginner's Guide</Link>
      <Link to="/about"><img src={base+'info11.svg'} alt=""/>About us</Link>
      <Link to="/downloadCenter"><img src={base+'info12.svg'} alt=""/>Download APP</Link>
    </nav>
    <Link className="tg-add" to="/downloadCenter"><img src={base+'app.ico'} alt=""/>Add to Desktop</Link>
  </footer>;
}
