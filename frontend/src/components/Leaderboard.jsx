import {useEffect,useState} from 'react';
import {useReducedMotion} from 'framer-motion';

const wins=[
  ['XEL','fortune','14.40'],['SYD','superace','160.00'],['NHC','s4','150.00'],
  ['TTG','boom','13.10'],['GCQ','s2','320.00'],['QPI','aviator','588.00']
];
const rankings=[
  ['Mem***KYA','294,980,000.00',5],['B***G','6,507,905.60',6],['Dee***aat','4,157,367.76',5],
  ['Mem***DXO','3,685,731.00',0],['Mem***NNY','2,670,720.50',5],
  ['Mem***PRR','1,757,916.90',5],['R***sbi','1,716,548.50',5],
  ['Mem***3AT','1,633,934.68',5],['Mem***BVD','1,537,208.38',5],['Mem***QOY','1,494,524.60',5]
];

function Avatar({id}){
  return <img className="tg-avatar" loading="lazy" src={'/images/tiranga/avatar'+id+'.png'} alt=""/>;
}

export default function Leaderboard(){
  const [start,setStart]=useState(0);
  const reduced=useReducedMotion();
  useEffect(()=>{
    if(reduced)return;
    const timer=setInterval(()=>setStart(i=>(i+1)%wins.length),5000);
    return ()=>clearInterval(timer);
  },[reduced]);
  return <section className="tg-results">
    <h2>Winning information <small>Demo</small></h2>
    <ul>{Array.from({length:5},(_,i)=>{
      const index=(start+i)%wins.length;
      const [name,game,amount]=wins[index];
      return <li key={name} className="tg-win">
        <Avatar id={index}/><b>Mem***{name}</b>
        <img loading="lazy" className="tg-prize" src={'/images/games/'+game+'.webp'} alt=""/>
        <div><strong>Receive ₹{amount}</strong><span>Winning amount</span></div>
      </li>;
    })}</ul>
    <h2>Today's earnings chart <small>Demo</small></h2>
    <ol className="tg-podium">{rankings.slice(0,3).map(([name,amount,id],i)=>
      <li key={name}>
        <Avatar id={id}/><span className="tg-crown" aria-hidden="true">♛</span>
        <span className="tg-medal">N0{i+1}</span><b>{name}</b><strong>₹{amount}</strong>
      </li>)}</ol>
    <ol start="4">{rankings.slice(3).map(([name,amount,id],i)=>
      <li className="tg-place" key={name}><b>{i+4}</b><Avatar id={id}/><span>{name}</span><strong>₹{amount}</strong></li>)}</ol>
  </section>;
}
