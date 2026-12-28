import {useState} from 'react';
import GameCard from './GameCard.jsx';

export default function SectionPanel({section,onNotice,onLottery}){
  const [page,setPage]=useState(0);
  const [all,expand]=useState(false);
  const pages=Math.ceil(section.games.length/6);
  const index=Math.max(0,Math.min(page,pages-1));
  const games=all?section.games:section.games.slice(index*6,index*6+6);
  function move(delta){expand(false);setPage(index+delta);}
  return <section id={'sec-'+section.id} className="club-panel">
    <div className="club-section-title">
      <h2>{section.id==='popular'&&<svg aria-hidden="true"><use href="/images/tiranga/icons.svg#icon-hot"/></svg>}{section.title}</h2>
      {pages>0&&<>
        <button aria-pressed={all} onClick={()=>pages>1?expand(!all):document.getElementById("sec-"+section.id)?.scrollIntoView()}>{all?'Less':'All '+section.games.length+' \u203a'}</button>
        {pages>1&&!all&&<><button aria-label={'Previous '+section.title} disabled={!index} onClick={()=>move(-1)}>‹</button>
        <button aria-label={'Next '+section.title} disabled={index+1>=pages} onClick={()=>move(1)}>›</button></>}
      </>}
    </div>
    <div className="grid grid-cols-3">
      {games.map(game=><div className="tg-tile" key={game.artId || game.id}>
        <GameCard game={game} onNotice={onNotice} onLottery={onLottery}/>
        {game.referenceRtp && <div className="tg-rtp" title="Reference RTP from the saved home page" style={{'--rate':game.referenceRtp+'%'}}>
          <span>Ref. RTP</span><span>{game.referenceRtp}%</span>
        </div>}
      </div>)}
    </div>
  </section>;
}
