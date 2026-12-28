const {calendar} = require('./club');

function summarize(members,commissions,period=calendar()){
  const direct={deposits:0,amount:0,first:0}, indirect={...direct};
  const refs=[],teamRefs=[];
  for(const {depth,deposits,amount,...member} of members){
    const stats=depth===1?direct:indirect;
    (depth===1?refs:teamRefs).push(member);
    stats.deposits+=Number(deposits);
    stats.amount+=Math.round(Number(amount)*100);
    if(Number(deposits)>0) stats.first++;
  }
  direct.amount/=100;
  indirect.amount/=100;
  const midnight=day=>Date.parse(day+'T00:00:00+05:30');
  const today=midnight(period.day), weekStart=midnight(period.week);
  const totals={yesterday:0,week:0,total:0};
  for(const row of commissions){
    const date=new Date(row.created_at).getTime();
    const amount=Math.round(Number(row.amount)*100);
    if(date>=today-86400000 && date<today) totals.yesterday+=amount;
    if(date>=weekStart) totals.week+=amount;
    totals.total+=amount;
  }
  for(const key of Object.keys(totals)) totals[key]/=100;
  return {refs,teamRefs,team:teamRefs.length,direct,indirect,commissions,...totals};
}

async function invitations(db,user){
  // Only expose aggregate deposits. The lists contain registration details only.
  async function level(parents,depth){
    if(!parents.length) return [];
    const [rows]=await db.query(
      `SELECT u.id,u.public_id,u.created_at,COUNT(l.id) deposits,COALESCE(SUM(l.amount),0) amount
         FROM users u
         LEFT JOIN referrals r ON r.referred_id=u.id
         LEFT JOIN wallet_ledger l ON l.user_id=u.id AND l.type='deposit'
           AND l.direction='credit' AND l.bucket='main'
         WHERE COALESCE(u.referred_by,r.referrer_id) IN (?) AND u.id<>?
         GROUP BY u.id,u.public_id,u.created_at ORDER BY u.id DESC`,
      [parents,user]);
    return rows.map(row=>({...row,depth}));
  }
  const direct=await level([user],1);
  const indirect=await level(direct.map(m=>m.id),2);
  const [commissions]=await db.query(
    `SELECT id,amount,created_at FROM wallet_ledger WHERE user_id=?
       AND type='referral' AND direction='credit' AND bucket='main' ORDER BY id DESC`,[user]);
  return summarize([...direct,...indirect],commissions);
}

module.exports={invitations,summarize};
