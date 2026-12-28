const test=require('node:test');
const assert=require('node:assert/strict');
const express=require('express');
const sharp=require('sharp');
const pool=require('./config/db');
const usdt=require('./src/routes/usdtPreview');

test('BEP20 settings and pending receipts remain separate from TRC20',async t=>{
  const settings=new Map();
  const receipts=[];
  let column='char(34)';
  const query=async(sql,args)=>{
    if(sql.startsWith('SHOW COLUMNS')) return [[{Type:column}]];
    if(sql.startsWith('SELECT setting_value')) return [[{setting_value:settings.get(args[0])}]];
    if(sql.startsWith('SELECT is_enabled')) return [[{is_enabled:true}]];
    if(sql.startsWith('SELECT 1 FROM payment_providers')) return [[{ok:1}]];
    if(sql.startsWith('INSERT INTO site_settings')) settings.set(args[0],args[1]);
    else if(sql.startsWith('SELECT id FROM users')) return [[{id:1}]];
    else if(sql.startsWith('INSERT INTO manual_payment_requests')){
      assert.match(sql,/pending/);
      assert.deepEqual(args,[1,'921.00','a'.repeat(64)]);
      return [{insertId:7}];
    } else if(sql.startsWith('INSERT INTO trc20_receipts')) receipts.push(args);
    else assert.match(sql,/INSERT INTO audit_logs/);
    return [];
  };
  t.mock.method(pool,'query',query);
  t.mock.method(pool,'getConnection',async()=>({query,beginTransaction(){},commit(){},rollback(){},release(){}}));
  const app=express();
  app.use(express.json(),(req,res,next)=>{
    req.user={sub:1};
    req.admin={id:2,role:'super_admin'};
    next();
  });
  app.route('/bep20').get(usdt.member).put(usdt.save).post(usdt.submit);
  app.get('/trc20',usdt.member);
  const server=app.listen(0,'127.0.0.1');
  t.after(()=>server.close());
  await new Promise(resolve=>server.once('listening',resolve));
  const call=(method,body,path='/bep20')=>fetch('http://127.0.0.1:'+server.address().port+path,{
    method,headers:{'content-type':'application/json'},body:JSON.stringify(body)
  });
  const address='0x'+'b'.repeat(40);
  assert.equal((await call('PUT',{address})).status,503);
  column='varchar(42)';
  assert.equal((await call('PUT',{address:'T'+'a'.repeat(33)})).status,400);
  assert.equal((await call('PUT',{address})).status,200);
  assert.equal(settings.get('payments.bep20.address'),address);
  assert.equal((await call('GET',undefined,'/trc20')).status,503);
  assert.equal((await (await call('GET')).json()).address,address);
  const image=await sharp({create:{width:8,height:8,channels:3,background:'white'}}).jpeg().toBuffer();
  const body={quantity:'10',address,reference:'0x'+'A'.repeat(64),image:'data:image/jpeg;base64,'+image.toString('base64')};
  assert.equal((await call('POST',{...body,reference:'invalid'})).status,400);
  assert.equal((await call('POST',{...body,address:'other'})).status,409);
  assert.equal((await call('POST',body)).status,201);
  assert.equal(receipts.length,1);
  assert.deepEqual(receipts[0].slice(0,3),[7,'10',address]);
});
