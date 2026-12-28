import {useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {Loading,useRemote} from '../components/Member';
import './DownloadCenter.css';

const apk='/api/games/android.apk';
const modes=['Quick installation','Complete Installation'];

function DownloadIcon({quick=false}){
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d={quick?'M8 1h11l-6 9h6L5 23l4-10H4Z':'M9 2h6v7h5l-8 8-8-8h5zM2 16h5l3 3h4l3-3h5v6H2z'}/>
  </svg>;
}

function History({download,busy}){
  const [mode,setMode]=useState(1);
  const state=useRemote('/games/android/releases');
  return <section className="apk-history" aria-label="Version history">
    <div className="apk-types">{modes.map((label,i)=>
      <button key={label} aria-pressed={i===mode} onClick={()=>setMode(i)}>{label}</button>)}</div>
    <Loading state={state}/>
    {state.data?.releases.length===0&&<p>No APK has been published yet.</p>}
    {state.data?.releases.map((release,i)=><div key={release.publishedAt}>
      {state.data.releases[i-1]?.version!==release.version&&<h2>v{release.version}</h2>}
      <div className="apk-build">
        <span>Build {release.versionCode}</span>
        <time dateTime={release.publishedAt}>{release.publishedAt.slice(0,10)}</time>
        {release.available?<button disabled={busy} aria-label={'Download build '+release.versionCode} onClick={()=>download(mode)}><DownloadIcon/></button>:<small>Unavailable</small>}
      </div>
    </div>)}
  </section>;
}

export default function DownloadCenter(){
  const navigate=useNavigate();
  const [expanded,setExpanded]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  async function download(mode){
    if(busy)return;
    setBusy(true);
    setMessage('Checking availability…');
    try{
      const response=await fetch(apk,{method:'HEAD',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});
      if(response.status===404){
        setMessage('The Android download is currently unavailable. Please check back later.');
        return;
      }
      if(!response.ok||!response.headers.get('content-type')?.includes('application/vnd.android.package-archive'))throw new Error();
      const link=document.createElement('a');
      link.href=apk;
      link.download='';
      document.body.append(link);
      link.click();
      link.remove();
      setMessage(mode===1?'Once the download finishes, open the APK on your Android device and follow the installation prompts.':'Download requested. Check your browser downloads.');
    }catch{
      setMessage('Unable to download the app. Please try again.');
    }finally{
      setBusy(false);
    }
  }
  return <div className="apk-page">
    <header>
      <button aria-label="Back" onClick={()=>window.history.state?.idx?navigate(-1):navigate('/',{replace:true})}>‹</button>
      <h1>Download page</h1>
    </header>
    <img className="apk-banner" src="/images/tiranga/banner-DmKeHgAO.png" alt="Download popular app games"/>
    <div className="apk-actions">
      {modes.map((label,i)=><button key={label} disabled={busy} onClick={()=>download(i)}>
        <DownloadIcon quick={i===0}/>{label}
      </button>)}
      <button aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        <DownloadIcon/>Version history
      </button>
      {message&&<p role="status">{message}</p>}
      {expanded&&<History download={download} busy={busy}/>}
    </div>
  </div>;
}
