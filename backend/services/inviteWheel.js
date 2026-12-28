const {randomInt} = require('node:crypto');
const pool = require('../config/db');
const {transaction, reject} = require('./club');

const prizes = [50000,8000,2000,3000,5000,10,500,1000];
const duration = 72 * 3600000;
let ready;

function update(round, action, version, invites, now, draw = randomInt) {
  if (action && round.version !== version) reject(409,'Wheel changed. Refresh and try again.');
  const expired = !round.ends || round.ends <= now;
  if (action === 'gift') {
    if (!expired) reject(409,'Gift already opened.');
    round = {version:round.version, ends:now+duration, baseline:invites, used:0,
      amount:draw(4500,4800)*10, records:[]};
    round.records.push({label:'Gift', amount:round.amount, at:now});
  } else if (expired) {
    if (action) reject(409,'Round expired. Choose a new gift.');
    return {version:round.version, remaining:0};
  }
  const spins = () => Math.max(0,1+invites-round.baseline-round.used);
  if (action === 'spin') {
    if (!spins() || round.amount >= prizes[0]) reject(409,'No spin available.');
    const index = draw(prizes.length);
    round.used++;
    round.amount += prizes[index];
    round.records.push({label:'Spin',index,amount:prizes[index],at:now});
  }
  if (action === 'claim') {
    if (round.claimed || round.amount < prizes[0]) reject(409,'Reward unavailable.');
    round.claimed = true;
    round.records.push({label:'Wheel reward saved',amount:round.amount,at:now});
  }
  if (action) round.version++;
  return {...round, remaining:round.ends-now, spins:spins(), prizes};
}

async function wheel(uid, action, version) {
  ready ||= pool.query(`CREATE TABLE IF NOT EXISTS invite_wheels (
    user_id BIGINT UNSIGNED PRIMARY KEY, progress LONGTEXT NOT NULL
  ) ENGINE=InnoDB`).catch(err=>{ready=null;throw err;});
  await ready;
  return transaction(async db=>{
    // Serialize gift selection and spins across devices, including the first gift.
    await db.query('SELECT id FROM users WHERE id=? FOR UPDATE',[uid]);
    const [[row]] = await db.query('SELECT progress FROM invite_wheels WHERE user_id=?',[uid]);
    const [[{count}]] = await db.query('SELECT COUNT(DISTINCT referred_id) AS count FROM referrals WHERE referrer_id=?',[uid]);
    const result = update(row ? JSON.parse(row.progress) : {version:0}, action, version, Number(count), Date.now());
    if (action) {
      const {remaining,spins,prizes,...progress} = result;
      await db.query('INSERT INTO invite_wheels(user_id,progress) VALUES(?,?) ON DUPLICATE KEY UPDATE progress=VALUES(progress)',
        [uid,JSON.stringify(progress)]);
    }
    return result;
  });
}
module.exports = {wheel,update};
