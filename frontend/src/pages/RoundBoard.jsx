import {Countdown,NumberBall,duration} from './LotteryFrame';
import {Period,CountdownCover} from './RoundEffects';

export function RoundTicket({data,left,showRules,children}) {
  return <section className="wg-ticket">
    <div>
      <button type="button" onClick={showRules}>&#9432; How to play</button>
      <p>{data.name} {duration(data.seconds)}</p>
      <div className="wg-recent" aria-label="Last results">{children}</div>
    </div>
    <div>
      <b>Time remaining</b>
      <Countdown left={left}/>
      <strong><Period game={data.name==='WinGo'?'wingo':undefined} seconds={data.seconds} ms={data.closes_at}/></strong>
    </div>
  </section>;
}

export function RoundActions({multiplier,multipliers,onMultiplierChange,random,disabled}) {
  return <div className="wg-actions">
    <button type="button" disabled={disabled} onClick={random}>Random</button>
    {multipliers.map(value=><button key={value} type="button" aria-pressed={multiplier===value}
      onClick={()=>onMultiplierChange(value)}>X{value}</button>)}
  </div>;
}

export function NumberBoard({data,group,choose,locked,selected=[],left,children,caption,colors,hint, ...actions}) {
  const choices=data.options[group]||[];
  const numbers=choices.filter(n=>Number.isInteger(Number(n)));
  const saved=new Set(data.mine.filter(row=>row.seconds===data.seconds && row.closes_at===data.closes_at).map(row=>row.choice));
  const available=numbers.filter(n=>!saved.has(group+':'+n));
  function paint(n) {
    if(colors) return colors[n-1];
    const green=group==='Total'?n%2===0:n%2===1;
    return green?'#18ba69':'#ff4045';
  }
  const button=(value,body)=>{
    const id=group+':'+value;
    return <button type="button" key={id} className={'wg-'+value} aria-label={group+' '+value}
      disabled={saved.has(id)} aria-pressed={selected.includes(id)} onClick={()=>choose(id)}>{body||value}</button>;
  };
  return <section className="wg-board round-zone">
    <CountdownCover left={left}/>
    {children}
    {data.enabled?<fieldset disabled={locked}>
      {caption&&<p>{caption}</p>}
      {numbers.length>0 && <div className={'wg-numbers'+(group==='Total'?' dice-numbers':'')}>
        {numbers.map(n=>button(n,<><NumberBall number={n} color={paint(n)}/>{hint&&<small>{hint(n)}</small>}</>))}
      </div>}
      <RoundActions {...actions} disabled={!available.length} random={()=>{
        if(available.length) choose(group+':'+available[Math.floor(Math.random()*available.length)]);
      }}/>
      {[['Big','Small'],['Odd','Even']].map(pair=><div key={pair[0]} className="wg-size">
        {pair.filter(value=>choices.includes(value)).map(value=>button(value))}
      </div>)}
    </fieldset>:<p>Predictions paused by admin.</p>}
  </section>;
}
