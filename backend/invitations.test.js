const test=require('node:test');
const assert=require('node:assert/strict');
const {summarize,invitations}=require('./services/invitations');

test('agency separates levels and omits personal deposit amounts',async()=>{
  const queries=[];
  const db={query:async(sql,args)=>{
    queries.push(args);
    return [[
      [{id:2,deposits:2,amount:'30.20'},{id:3,deposits:0,amount:0}],
      [{id:4,deposits:1,amount:'12.70'}], []
    ][queries.length-1]];
  }};
  const report=await invitations(db,1);
  assert.deepEqual(queries,[[[1],1],[[2,3],1],[1]]);
  assert.deepEqual(report.direct,{deposits:2,amount:30.2,first:1});
  assert.deepEqual(report.indirect,{deposits:1,amount:12.7,first:1});
  assert.deepEqual(report.refs,[{id:2},{id:3}]);
  assert.deepEqual(report.teamRefs,[{id:4}]);
});

test('commission uses IST day and Monday week boundaries',()=>{
  const rows=['2026-12-26T18:29:59Z','2026-12-26T18:30:00Z','2026-12-27T18:30:00Z']
    .map(created_at=>({created_at,amount:'15.00'}));
  const report=summarize([],rows,{day:'2026-12-28',week:'2026-12-28'});
  assert.equal(report.yesterday,15);
  assert.equal(report.week,15);
  assert.equal(report.total,45);
});
