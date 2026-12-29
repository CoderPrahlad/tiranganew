// API dates are UTC instants. Wall-clock inputs from publishing tools are IST.
const zone = 'Asia/Kolkata';
const parts = new Intl.DateTimeFormat('en-GB', {
  timeZone:zone, year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', second:'2-digit', hourCycle:'h23'
});
function calendar(value) {
  if(value==null || value==='') return null;
  // Older provider JSON contains UTC SQL timestamps without a zone.
  if(typeof value==='string' && /^\d{4}-\d\d-\d\d[ T]\d\d:\d\d:\d\d(?:\.\d+)?$/.test(value))
    value=value.replace(' ','T')+'Z';
  const d=new Date(value);
  if(!Number.isFinite(d.getTime())) return null;
  const {year,month,day,hour,minute,second}=Object.fromEntries(parts.formatToParts(d).map(p=>[p.type,p.value]));
  return {date:day+'/'+month+'/'+year,iso:year+'-'+month+'-'+day,clock:hour+':'+minute+':'+second,
    time:String(Number(hour)%12||12).padStart(2,'0')+':'+minute+':'+second+(Number(hour)<12?' AM':' PM')};
}
export function dateIST(value) { return calendar(value)?.date ?? '—'; }
export function timeIST(value) { return calendar(value)?.time ?? '—'; }
export function when(value) {
  const c=calendar(value);
  return c ? c.date+' '+c.time : '—';
}
export function periodId(value,game,seconds) {
  const code={30:'10005',60:'10001',180:'10002',300:'10003'}[seconds];
  if(game==='wingo' && code && value!=null) {
    const close=Number(value);
    if(!Number.isFinite(close) || close<=0)return '—';
    // Midnight closes the previous UTC day's last draw.
    const day=new Date(close-1);
    const date=day.toISOString().slice(0,10).replaceAll('-','');
    const sequence=Math.ceil((close-day.setUTCHours(0,0,0,0))/(seconds*1000));
    return date+code+String(sequence).padStart(4,'0');
  }
  const c=calendar(value);
  return c ? (c.iso+c.clock).replace(/\D/g,'') : '—';
}
export function inputIST(value) {
  const c=calendar(value);
  return c ? c.iso+'T'+c.clock : '';
}
export function fromInputIST(value) {
  return value ? new Date(value+'+05:30').toISOString() : null;
}

export function paymentOrderNumber(prefix, {id, created_at}) {
  const stamp = inputIST(created_at).replace(/\D/g, '');
  if (!stamp || !/^\d+$/.test(String(id))) return id;
  return prefix + stamp + String(id).padStart(6, '0');
}
