// Display-only fixtures for demo accounts. Never submitted to the payment API.
export const demoDeposits = [
  {id:101, amount:100, paymentMethod:'upi-x', status:'approved', utr:'DEMO-00000101', created_at:'2026-12-22T18:15:28Z'},
  {id:100, amount:100, paymentMethod:'upi-qr', status:'rejected', created_at:'2026-12-22T18:14:42Z'}
];

export const demoWithdrawals = [
  {id:201, amount:400, method:'bank', status:'successful', utr:'DEMO-00000201', created_at:'2026-11-07T19:03:17Z'},
  {id:200, amount:300, method:'upi', status:'successful', utr:'DEMO-00000200', created_at:'2026-11-02T21:29:54Z'}
];
