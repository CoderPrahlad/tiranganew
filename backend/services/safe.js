const {postToLedger}=require('./ledger');
const {transaction,reject}=require('./club');
const pool=require('../config/db');

// At 0.10% per day, 1,440,000 paise-minutes earn one paisa.
// Keep fractions across transfers and never pay interest on uncollected interest.
function snapshot(rows,now){
  let principal=0,earned=0,lifetime=0,fraction=0n;
  let since=rows[0]?.at ?? now;
  function settle(at){
    const minutes=Math.max(0,Math.floor((at-since)/60));
    const units=fraction+BigInt(principal)*BigInt(minutes);
    const income=Number(units/1440000n);
    fraction=units%1440000n;
    earned+=income;
    lifetime+=income;
    since=at;
  }
  for(const row of rows){
    settle(Number(row.at));
    const amount=Math.round(Number(row.amount)*100);
    if(row.direction==='debit') principal+=amount;
    else {
      const income=Math.min(earned,amount);
      earned-=income;
      principal-=amount-income;
      if(principal<0) throw Error('Safe ledger imbalance');
    }
  }
  settle(now);
  return {principal,earned,lifetime,total:principal+earned,estimate:Math.floor(principal/1000)};
}

async function entries(db,user){
  const [rows]=await db.query(
    `SELECT CAST(id AS CHAR) AS version, direction, amount, created_at, UNIX_TIMESTAMP(created_at) AS at
       FROM wallet_ledger WHERE user_id=? AND bucket='main' AND type='adjustment'
       AND idempotency_key LIKE 'safe:%' ORDER BY id`,[user]);
  const [[{now}]]=await db.query('SELECT UNIX_TIMESTAMP() AS now');
  return {rows,version:rows.at(-1)?.version || '0',...snapshot(rows,Number(now))};
}

async function read(user){
  const {rows,...summary}=await entries(pool,user);
  return {...summary,history:rows.reverse().map(({version,direction,amount,created_at})=>({
    id:version,kind:direction==='debit'?'Transfer In':'Transfer Out',amount,created_at
  }))};
}

async function transfer(user,{direction,amount,version}){
  return transaction(async db=>{
    const [[wallet]]=await db.query('SELECT balance FROM wallets WHERE user_id=? FOR UPDATE',[user]);
    if(!wallet) reject(404,'Wallet not found.');
    const current=await entries(db,user);
    if(current.version!==version) reject(409,'Safe changed. Refresh and check history before retrying.');
    const incoming=direction==='in';
    const balance=Math.round(Number(wallet.balance)*100);
    if(amount>(incoming?balance:current.total)) reject(400,'Insufficient balance.');
    if((incoming?current.total:balance)+amount>99999999999999) reject(400,'Balance limit exceeded.');
    const entry=await postToLedger(db,{
      userId:user,direction:incoming?'debit':'credit',type:'adjustment',amount:amount/100,
      idempotencyKey:'safe:'+user+':'+version,note:incoming?'Safe transfer in':'Safe transfer out'
    });
    if(entry.duplicate) reject(409,'Transfer already recorded.');
    return {txnId:entry.txnId};
  });
}

module.exports={read,transfer,snapshot};
