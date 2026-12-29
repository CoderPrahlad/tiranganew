import {useState} from 'react';
import './CashTicket.css';

export default function OrderNumber({value}) {
  const [message,setMessage]=useState('');
  async function copy(){
    try {
      await navigator.clipboard.writeText(String(value));
      setMessage('Copied');
    } catch {setMessage('Select the number to copy');}
  }
  return <div><dt>Order number</dt><dd><span style={{userSelect:'all'}}>{value}</span>
    <button type="button" onClick={copy} aria-label="Copy order number">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
        <rect x="3" y="6" width="15" height="15" rx="2"/><path d="M7 6V3h14v14h-3"/>
      </svg>
    </button>
    {message&&<small role="status">{message}</small>}
  </dd></div>;
}
