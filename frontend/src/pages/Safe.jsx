import {useRef,useState} from 'react';
import {Link} from 'react-router-dom';
import {Loading,Panel,coins,errorText,when} from '../components/Member';
import client from '../api/client';
import useWallet from '../store/walletStore';
import './Safe.css';

const cash=amount=>'₹'+coins(amount/100);
function Icon({name}){
  return <svg aria-hidden="true"><use href={'/images/tiranga/safe.svg#icon-'+name}/></svg>;
}

export default function Safe({state}){
  const wallet=useWallet();
  const [panel,open]=useState('');
  const [value,setValue]=useState('');
  const [message,say]=useState('');
  const [error,fail]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  const data=state.data;
  if(!data) return <Loading state={state}/>;
  const incoming=panel==='Transfer In';
  const limit=incoming?Math.round(wallet.data?.balance*100):data.total;
  const amount=Math.round(Number(value)*100);
  const valid=/^\d+(\.\d{1,2})?$/.test(value) && amount>0 && amount<=limit;
  const enabled=!data.disabled && !state.error && !wallet.error && Number.isFinite(wallet.data?.balance);
  function show(name){
    if(pending.current)return;
    open(name);
    setValue('');
    fail('');
  }
  async function transfer(e){
    e.preventDefault();
    if(!valid || !enabled || pending.current)return;
    pending.current=true;
    setBusy(true);
    say('');
    try{
      await client.post('/club/safe',{direction:incoming?'in':'out',amount,version:data.version},{timeout:12000});
      say(panel+' · '+cash(amount)+' completed');
      open('');
    }catch(err){
      fail(err.response?errorText(err):'Check history before retrying. The transfer could not be confirmed.');
      setValue('');
    }finally{
      await Promise.all([wallet.reload(),state.reload()]);
      pending.current=false;
      setBusy(false);
    }
  }
  const records=data.history||[];
  return <div className="safe-page">
    <div className="safe-rate">Interest rate 0.10%</div>
    <section className="safe-card">
      <div><Icon name="vault"/><button onClick={()=>show('Financial security')}><Icon name="safeIcon"/>Financial security</button></div>
      <strong>{data.disabled?'—':cash(data.total)}</strong>
      <div>24-hour estimated revenue <b>{data.disabled?'—':cash(data.estimate)}</b></div>
    </section>
    <section className="safe-summary">
      <div className="safe-income">
        <div><strong>{data.disabled?'—':cash(data.earned)}</strong>Generated revenue<small>My interest rate 0.1%</small></div>
        <div><strong>{data.disabled?'—':cash(data.lifetime)}</strong>Accumulated revenue</div>
      </div>
      <div className="safe-actions">
        {['Transfer Out','Transfer In'].map(label=><button key={label} disabled={!enabled||busy} onClick={()=>show(label)}>{label}</button>)}
      </div>
      <p>{data.disabled?'Safe requires an active INR account.':'ⓘ Transfer funds between your Safe and main wallet at any time.'}</p>
      <button onClick={()=>show('Learn about safes')}>Learn about safes »</button>
    </section>
    <Loading state={state}/>
    {wallet.error && <button onClick={wallet.reload}>{wallet.error} · Retry</button>}
    {message && <p role="status">{message}</p>}
    <h2><Icon name="historyHead"/>Historical records</h2>
    {records.slice(0,panel==='All history'?records.length:3).map(row=>
      <article key={row.id}><div>{row.kind}<small>{when(row.created_at)}</small></div><b>{row.kind==='Transfer In'?'+':'−'}₹{coins(row.amount)}</b></article>)}
    {panel==='All history' && !records.length && <p>No transfers yet.</p>}
    <button className="safe-all" onClick={()=>show(panel==='All history'?'':'All history')}>{panel==='All history'?'Show less':'All history'}</button>
    {panel && panel!=='All history' && <Panel title={panel} onClose={()=>show('')}>
      {panel==='Financial security'?<>
        <p>Transfers stay within your account. Check your balance and transfer history. Never share your password or verification code.</p>
        <Link className="member-primary" to="/customer-service">Customer service</Link>
      </>:panel==='Learn about safes'?<>
        <p>Only your main wallet balance can be transferred in. Funds in the Safe must be transferred out before use.</p>
        <p>Simple interest accrues at 0.10% daily for each full minute between transfers. Partial minutes restart after a transfer. Fractions of a paisa carry forward. Interest does not earn interest.</p>
        <p>Generated revenue is uncollected interest. Transfer Out takes this first, then principal. Accumulated revenue includes all interest earned.</p>
      </>:<form onSubmit={transfer}>
        <p>{incoming?'Main wallet → Safe':'Safe → Main wallet'}</p>
        <p>Available {cash(limit)}</p>
        <label>Amount (₹)<input autoFocus inputMode="decimal" maxLength={15} value={value} disabled={busy}
          onChange={e=>{setValue(e.target.value);fail('');}} placeholder="0.00"/></label>
        <button type="button" disabled={busy} onClick={()=>setValue((limit/100).toFixed(2))}>All</button>
        {value&&!valid&&<p>Enter an amount within your balance with up to two decimal places.</p>}
        {error&&<p role="alert">{error}</p>}
        <button className="member-primary" disabled={!enabled||!valid||busy}>{busy?'Processing…':'Confirm '+panel}</button>
      </form>}
    </Panel>}
  </div>;
}
