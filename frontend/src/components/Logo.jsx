import {Art,useSite} from './Site';

export default function Logo() {
  const {site}=useSite();
  const className="max-h-8 max-w-28 object-contain";
  return <Art src={site?.tirangaLogo} alt="Tiranga" className={className}
    fallback={<img src="/images/tiranga/logo.png" alt="Tiranga" className={className}/>}/>;
}
