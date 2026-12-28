import {Link, useNavigate} from 'react-router-dom';
import {useSite} from '../components/Site';
import './Reader.css';

const titles = {
  guide: "Beginner's Guide",
  about: 'About us',
  confidentiality: 'Confidentiality Agreement',
  risk: 'Risk Disclosure Agreement'
};

const steps = [
  ['How to Register', [
    'Enter your 10-digit mobile number.',
    'Choose a password with 8 to 64 characters.',
    'Enter the same password again to confirm it.',
    'Add an invite code if you have one.',
    'Read the Privacy Agreement and tick the box if you agree.',
    'Tap Register and complete the slider puzzle.'
  ], [0], '/register'],
  ['How to play WinGo', [
    'Open WinGo and select a round duration. Check the period number and countdown before you confirm a selection.',
    'Green covers 1, 3, 5, 7 and 9. Red covers 0, 2, 4, 6 and 8.',
    'Violet covers 0 and 5. A result of 0 is also red, and 5 is also green.',
    'Small covers 0 to 4. Big covers 5 to 9.',
    'Check the round rules and total amount before confirming. Previous results cannot predict the next number.'
  ], [1], '/game/wingo'],
  ['How to deposit', [
    'Open Wallet and choose Deposit. Check the payment method, amount and recipient shown for this request.',
    'Keep the payment reference. If a payment is pending, check your history before trying again.'
  ], [2], '/wallet'],
  ['How to withdraw', [
    'Open Withdraw and check your available balance. Select your own bank account and verify the account details.',
    'Enter the amount and review the request before submitting. You can check its status in Withdrawal history.'
  ], [4,5], '/account?view=Withdraw'],
  ['Check an order', [
    'Game history shows round results. My history shows your own selections. Match the period number in both places to check a result.',
    'If an entry looks wrong, include the period number and time in your support request.'
  ], [6], '/account?view=Game%20history'],
  ['Invitations and promotions', [
    'Open Promotion to find your invitation details. Read the eligibility rules for each offer before sharing your link. Rewards depend on the current offer.'
  ], [7], '/promotion'],
  ['Change your password', [
    'Open Account, go to Settings and select Change password. Enter your current password, then enter and confirm a new one. Save the change.'
  ], [9,10], '/account?view=Change%20password'],
  ['Forgot your password?', [
    'Choose Forgot password on the login screen. Use the phone number linked to your account and follow the verification steps. If you no longer have access to that number, contact customer service.'
  ], [11], '/forgot-password'],
  ['Install the app', [
    'On Home, choose Download APP or Add to Desktop. Select Quick installation to download the current Android APK.'
  ], [], '/downloadCenter'],
  ['About us', [
    'Open About us to read how account information is handled and what risks to consider before playing.'
  ], [13], '/about'],
  ['Gifts', [
    'Open Activity and select Gifts to check the current offers. If redemption is available, follow the instructions and check the expiration date.'
  ], [16], '/activity']
];

function Guide(){
  return <div className="reader-guide">
    {steps.map(([title,lines,pictures,to],i)=><section key={title}>
      <h2>{i+1}. {title}</h2>
      {lines.map(line=><p key={line}>{i===0?'– ':''}{line}</p>)}
      {pictures.map(id=><img key={id} src={'/images/guide/'+id+'.png'} width="390" height="844"
        loading={id===0?'eager':'lazy'} alt={title+' illustrated example'}/>)}
      {i===1&&<small>These examples show an earlier version of the app. Your options and balances may differ.</small>}
      <Link to={to}>{['Register','WinGo','Wallet','Withdraw','Game history','Promotion','Change password','Reset password','Download APP','About us','Activity'][i]} ›</Link>
    </section>)}
  </div>;
}

function About(){
  return <>
    <img className="reader-banner" src="/images/guide/about.svg" alt=""/>
    <nav className="reader-links">
      <Link to="/about/confidentiality">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" width="20" height="24" rx="4" opacity=".48"/><path d="M6 6h11M6 10h8" stroke="currentColor" strokeWidth="2"/><rect x="2" y="16" width="20" height="8" rx="4"/></svg>
        {titles.confidentiality}
      </Link>
      <Link to="/about/risk-disclosure">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="6" opacity=".48"/><path d="M7 0h10v14l-5-3-5 3z"/></svg>
        {titles.risk}
      </Link>
    </nav>
  </>;
}

const confidentiality = [
  ['Your account information','Your phone number identifies your account. Your profile, sign-in history and game records help you review activity and report anything you do not recognise.'],
  ['Payments and support','When you submit a payment request, the details you provide help match it to a transaction. Support staff can review messages you send. Share only the order reference, time and details needed to investigate.'],
  ['What to keep private','Keep your password, one-time codes, payment PINs and recovery keys private. Cover unrelated account details before sharing a screenshot. Never give someone remote access to your device to resolve a payment issue.'],
  ['Shared devices','Sign out when you finish using a shared device. If you notice a login you do not recognise, change your password and report the time of the login to customer service.'],
  ['Questions and corrections','To ask about your account information or report an incorrect record, open Customer Service. Choose the relevant topic and describe what needs correcting. You can follow your request in Progress Query.']
];
const risk = [
  ['Before you play','This platform is intended for adults aged 18 or older. Check whether you are eligible to participate where you live. Read the rules for the game and round you select.'],
  ['You can lose the entire amount','A confirmed entry can lose its full stake. Treat play as entertainment. Never use borrowed money or money set aside for rent, food, bills or other essentials.'],
  ['Results and examples','Past results, charts and winning streaks do not predict the next outcome. Demo balances and sample earnings are illustrative. They do not represent money available for withdrawal.'],
  ['Set a stopping point','Decide how long you will play and how much you can afford to lose before you start. Stop at either limit. If you feel pressure to recover losses, take a break and speak to someone you trust.'],
  ['Delayed or interrupted rounds','If your connection drops after you confirm an entry, check your history before trying again. Compare the period number and transaction reference. Report any mismatch to customer service.']
];

function Agreement({privacy}){
  const {site}=useSite();
  return <article className="reader-article">
    {(privacy?confidentiality:risk).map(([title,body])=><section key={title}><h2>{title}</h2><p>{body}</p></section>)}
    {privacy&&site?.privacy&&<section><h2>Platform privacy notice</h2><p>{site.privacy}</p></section>}
    <Link to="/customer-service">Contact customer service ›</Link>
  </article>;
}

export default function Reader({page}){
  const navigate=useNavigate();
  function back(){
    if(window.history.state?.idx>0)navigate(-1);
    else navigate(page==='guide'||page==='about'?'/':'/about',{replace:true});
  }
  return <div className="reader">
    <header><button onClick={back} aria-label="Back">‹</button><h1>{titles[page]}</h1></header>
    {page==='guide'?<Guide/>:page==='about'?<About/>:<Agreement privacy={page==='confidentiality'}/>}
  </div>;
}
