import {useState} from 'react';
import {Link} from 'react-router-dom';
import {Panel,coins} from '../components/Member';
import './WalletOverview.css';

const actions=[
  ['rechargeIcon','Deposit','/wallet?from=overview'],
  ['widthdrawBlue','Withdraw','/account?view=Withdraw&from=overview'],
  ['rechargeHistory','Deposit history','/wallet?view=history&from=overview'],
  ['myWithdrawHistory','Withdrawal history','/account?view=Withdrawal+history&from=overview']
];

function SymbolIcon({name}){
  return <svg aria-hidden="true"><use href={'/images/tiranga/account.svg#icon-'+name}/></svg>;
}

export default function WalletOverview({wallet}){
  const [notice,show]=useState('');
  const balance=wallet.data?.balance;
  const ready=!wallet.error && Number.isFinite(balance);
  const money=n=>ready?(wallet.data.demo?'\u25c9 ':'\u20b9')+coins(n):'—';
  return <div className="wallet-overview">
    <section>
      <SymbolIcon name="wallets"/>
      <strong>{money(balance)}</strong>
      <span>{wallet.data?.demo?'Demo balance':'Total balance'}</span>
      {wallet.error && <button onClick={wallet.reload}>{wallet.error} · Retry</button>}
    </section>
    <article>
      <div className="wo-balances">{['Main wallet','3rd party wallet'].map((name,i)=>{
        const pct=ready && !i && balance>0?100:0;
        return <div key={name}>
          <b style={{'--pct':pct+'%'}}>{ready?pct+'%':'—'}</b>
          <strong>{money(i?0:balance)}</strong>{name}
        </div>;
      })}</div>
      <button className="wo-transfer" onClick={()=>show('Main wallet transfer')}>Main wallet transfer</button>
      <div className="wo-actions">{actions.map(([icon,name,path])=>
        <Link key={name} to={path}><SymbolIcon name={icon}/>{name}</Link>)}</div>
    </article>
    <div className="wo-providers">
      {['ARGame','Lottery'].map(name=><button key={name} onClick={()=>show(name)}>
        <strong>0.00</strong>{name}
      </button>)}
    </div>
    {ready && !wallet.data.demo && <p>Bonus balance {money(wallet.data.bonus_balance || 0)}</p>}
    <Link className="wo-ledger" to="/account?view=Transaction+history&from=overview">Transaction history ›</Link>
    {notice && <Panel title={notice} onClose={()=>show('')}>
      <p>Games use your main wallet directly. There is no separate provider balance to transfer.</p>
      <button className="member-primary" onClick={()=>show('')}>OK</button>
    </Panel>}
  </div>;
}
