import {useState} from 'react';
import {Link,useNavigate,useSearchParams} from 'react-router-dom';
import useAuthStore from '../store/authStore';
import {LanguageButton,useLanguage} from '../Language';
import {Loading,errorText,useRemote,when} from '../components/Member';
import {useSite} from '../components/Site';
import client from '../api/client';
import AccountNotifications from './AccountNotifications';
import './Account.css';
import './HelpPages.css';

const topics=['Deposit Not Received','Withdrawal problem','IFSC Modification','Change Login Password',
  'Change bank name','Modify Bank Information','Modify UPI','Add USDT Address','Change USDT Address',
  'Activity Bonus','【Tiranga】Official Channel','Check Tiranga Official Website','Online service'];

function Notifications({signedIn}){
  const inbox=useRemote(signedIn?'/notifications':null,15000);
  const navigate=useNavigate();
  return <section className="help-inbox">
    <header><button aria-label="Back" onClick={()=>window.history.state?.idx?navigate(-1):navigate('/')}>‹</button>
      <h1>Notification</h1>
    </header>
    <AccountNotifications key={String(signedIn)} inbox={inbox} guest={!signedIn}/>
  </section>;
}

function Tickets(){
  const state=useRemote('/club/support',15000);
  return <>
    <Loading state={state}/>
    {state.data?.tickets.length===0&&<p>No requests yet.</p>}
    {state.data?.tickets.map(ticket=><article key={ticket.id}>
      <strong>#{ticket.id} · {ticket.answered?'Answered':'Submitted'}</strong>
      <time>{when(ticket.created_at)}</time>
      <p>{ticket.body}</p>
      {!!ticket.answered&&<Link to="/notifications">View replies in Notifications</Link>}
    </article>)}
  </>;
}

function RequestForm({topic}){
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [ticket,setTicket]=useState(null);
  async function submit(e){
    e.preventDefault();
    if(busy)return;
    const details=e.currentTarget.elements.details.value.trim();
    if(details.length<4)return setError('Please describe the issue in more detail.');
    setBusy(true);
    setError('');
    try{
      const {data}=await client.post('/club/support',{body:topics[topic]+'\n'+details},{timeout:15000});
      setTicket(data.id);
    }catch(err){setError(errorText(err))}
    finally{setBusy(false)}
  }
  if(ticket)return <><p role="status">Request #{ticket} submitted. Replies appear in Notifications.</p>
    <Link to="?topic=13">Progress Query</Link></>;
  return <form onSubmit={submit}>
    <label>Describe your issue
      <textarea name="details" required minLength={4} maxLength={999-topics[topic].length}
        placeholder={topic<2?'Include your order reference, date and amount.':'Enter the details of your request.'}/>
    </label>
    <p>Do not share passwords, OTPs, PINs, private keys or full bank details.</p>
    {error&&<p role="alert">{error}</p>}
    <button disabled={busy}>{busy?'Submitting…':'Submit for review'}</button>
  </form>;
}

function Service({signedIn}){
  const [params]=useSearchParams();
  const {telegramUrl,site}=useSite();
  const {lang,t}=useLanguage();
  const channel=telegramUrl||site?.social;
  const [address,setAddress]=useState('');
  const [result,setResult]=useState('');
  const raw=params.get('topic');
  const topic=/^(?:[0-9]|1[0-3])$/.test(raw)?Number(raw):null;
  const title=topic===13?'Progress Query':topics[topic];
  return <section className="self-service">
    <header>
      <Link to="/" aria-label="Home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 10 12 2l9 8v11h-7v-7h-4v7H3Z"/></svg></Link>
      <h1>{t('Self Service Center')}</h1>
      <div>{lang.id==='en'&&<img src="/images/service/flag.png" alt=""/>}<LanguageButton/></div>
    </header>
    <img className="service-banner" src="/images/service/banner.png" alt="Welcome to the Self Service Customer Service Center"/>
    {topic===null?<main>
      <h2>{t('Self Service')}</h2>
      <nav>{topics.map((name,i)=>{
        const content=<>{i<12?<img src={'/images/service/topic'+i+'.png'} alt=""/>:<span aria-hidden="true">☏</span>}{t(i===3&&lang.id!=='en'?'Change password':name)}</>;
        if(i===10&&channel)return <a key={name} href={channel} target="_blank" rel="noopener noreferrer">{content}</a>;
        return <Link key={name} to={'?topic='+i}>{content}</Link>;
      })}</nav>
      <h2>Kind tips</h2>
      <p>1. Select a topic and submit your request for review.</p>
      <p>2. Check Progress Query for updates and Notifications for replies.</p>
      <Link className="service-action" to="?topic=13">{t('Progress Query')}</Link>
    </main>:<main className="service-detail">
      <Link to="/customer-service">‹ {t('Self Service')}</Link>
      <h2>{t(title)}</h2>
      {topic===11?<><p>Current website</p><Link to="/">{window.location.origin}</Link>
        <form onSubmit={e=>{
          e.preventDefault();
          try{
            const url=new URL(address.includes('://')?address:'https://'+address);
            setResult(!url.username&&!url.password&&url.origin===window.location.origin?'Matches the current website.':'Does not match the current website.');
          }catch{setResult('Enter a valid website address.')}
        }}>
          <label>Website address<input required value={address} onChange={e=>{setAddress(e.target.value.trim());setResult('')}}/></label>
          <button>Compare address</button>
          <p role="status">{result}</p>
        </form></>:
       topic===3?<Link to={signedIn?'/account?view=Change%20password':'/forgot-password'}>{signedIn?'Change password':'Reset password'}</Link>:
       topic===10?<><p>The official channel is currently unavailable.</p><Link to="?topic=12">Online service</Link></>:
       <>
         {topic===12&&site?.support&&<p>{site.support}</p>}
         {!signedIn?<Link className="service-action" to="/login" state={{support:true,topic}}>Log in to continue</Link>:
          topic===13?<Tickets/>:<RequestForm topic={topic} key={topic}/>}
       </>}
    </main>}
  </section>;
}

export default function HelpPages({service=false}){
  const signedIn=useAuthStore(s=>!!s.accessToken);
  return service?<Service signedIn={signedIn}/>:<Notifications signedIn={signedIn}/>;
}
