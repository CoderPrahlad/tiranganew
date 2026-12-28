const test=require('node:test');
const assert=require('node:assert/strict');
const pool=require('./config/db');
const {snapshot,transfer,read}=require('./services/safe');

test('Safe uses complete minutes, retains fractions and does not compound',()=>{
  const rows=[{direction:'debit',amount:14400,at:0}];
  assert.equal(snapshot(rows,59).earned,0);
  assert.equal(snapshot(rows,60).earned,1);
  assert.deepEqual(snapshot(rows,86400),{principal:1440000,estimate:1440,total:1441440,earned:1440,lifetime:1440});
  assert.equal(snapshot(rows,172800).earned,2880);
  rows.push({direction:'credit',amount:10,at:86400});
  assert.equal(snapshot(rows,86400).earned,440);
  assert.equal(snapshot(rows,86400).principal,1440000);
  const half=[{direction:'debit',amount:7200,at:0},{direction:'debit',amount:1,at:60}];
  assert.equal(snapshot(half,120).earned,1);
});

test('Safe transfers use the wallet ledger once, reject stale versions and preserve bonus funds',async t=>{
  let now=0;
  const wallet={id:1,balance:1000,bonus_balance:50};
  const rows=[];
  const query=async(sql,args)=>{
    if(sql.includes('FROM wallets WHERE user_id'))return [[{...wallet}]];
    if(sql.includes('CAST(id AS CHAR)'))return [rows.slice()];
    if(sql.includes('SELECT UNIX_TIMESTAMP()'))return [[{now}]];
    if(sql.startsWith('SELECT txn_id'))return [[]];
    if(sql.startsWith('UPDATE wallets SET balance'))wallet.balance=args[0];
    else if(sql.startsWith('INSERT INTO wallet_ledger')){
      assert.equal(args[4],'main');
      assert.equal(args[6],'adjustment');
      assert.equal(args[1],'safe:1:'+rows.length);
      rows.push({version:String(rows.length+1),at:now,direction:args[5],amount:args[7]});
    }else throw Error(sql);
    return [{}];
  };
  t.mock.method(pool,'query',query);
  t.mock.method(pool,'getConnection',async()=>({query,beginTransaction(){},commit(){},rollback(){},release(){}}));
  const move=(direction,amount,version)=>transfer(1,{direction,amount,version});
  await assert.rejects(move('in',100001,'0'),/Insufficient/);
  await move('in',100000,'0');
  assert.equal(wallet.balance,0);
  await assert.rejects(move('in',100000,'0'),/changed/);
  now=86400;
  assert.equal((await read(1)).total,100100);
  await assert.rejects(move('out',100101,'1'),/Insufficient/);
  await move('out',100100,'1');
  assert.equal(wallet.balance,1001);
  assert.equal(wallet.bonus_balance,50);
  const result=await read(1);
  assert.equal(result.total,0);
  assert.equal(result.lifetime,100);
  assert.deepEqual(result.history.map(row=>row.kind),['Transfer Out','Transfer In']);
});
