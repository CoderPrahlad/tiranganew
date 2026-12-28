const test = require('node:test');
const assert = require('node:assert/strict');
const {update} = require('./services/inviteWheel');

test('one gift per 72 hours, even on retry',()=>{
  const first = update({version:0},'gift',0,9,1000,()=>4773);
  assert.equal(first.amount,47730);
  assert.equal(first.remaining,72*3600000);
  assert.throws(()=>update(first,'gift',0,9,1001),/changed/);
  assert.throws(()=>update(first,'gift',1,9,1001),/already/);
  assert.equal(update(first,null,null,9,first.ends).remaining,0);
  const next = update(first,'gift',1,10,first.ends,()=>4500);
  assert.equal(next.amount,45000);
  assert.equal(next.spins,1);
});

test('one free spin, then one per new referral and one claim',()=>{
  let round = update({version:0},'gift',0,9,1000,()=>4773);
  assert.throws(()=>update(round,'claim',1,9,1001),/unavailable/);
  round = update(round,'spin',1,9,1002,()=>6);
  assert.equal(round.amount,48230);
  assert.equal(round.spins,0);
  assert.throws(()=>update(round,'spin',1,10,1003),/changed/);
  assert.throws(()=>update(round,'spin',2,9,1003),/No spin/);
  round = update(round,'spin',2,10,1004,()=>2);
  assert.equal(round.amount,50230);
  assert.equal(round.spins,0);
  assert.throws(()=>update(round,'spin',3,11,1005),/No spin/);
  round = update(round,'claim',3,10,1006);
  assert.equal(round.claimed,true);
  assert.throws(()=>update(round,'claim',4,10,1007),/unavailable/);
  assert.equal(round.records.length,4);
});
