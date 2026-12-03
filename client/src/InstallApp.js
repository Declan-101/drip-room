import React,{useEffect,useState} from 'react';
export default function InstallApp(){
 const [prompt,setPrompt]=useState(null);const [update,setUpdate]=useState(null);const [offline,setOffline]=useState(!navigator.onLine);
 useEffect(()=>{
  const install=event=>{event.preventDefault();setPrompt(event);};const installed=()=>setPrompt(null);const online=()=>setOffline(!navigator.onLine);let mounted=true;
  window.addEventListener('beforeinstallprompt',install);window.addEventListener('appinstalled',installed);window.addEventListener('online',online);window.addEventListener('offline',online);
  if('serviceWorker' in navigator&&process.env.NODE_ENV==='production')navigator.serviceWorker.register('/sw.js').then(registration=>{
   if(!mounted)return;if(registration.waiting)setUpdate(registration.waiting);
   registration.addEventListener('updatefound',()=>{const worker=registration.installing;worker?.addEventListener('statechange',()=>{if(mounted&&worker.state==='installed'&&navigator.serviceWorker.controller)setUpdate(worker);});});
  }).catch(()=>{/* App still works online if installation is unavailable. */});
  return()=>{mounted=false;window.removeEventListener('beforeinstallprompt',install);window.removeEventListener('appinstalled',installed);window.removeEventListener('online',online);window.removeEventListener('offline',online);};
 },[]);
 return <>{offline&&<p className="offline-notice" role="status">You’re offline. Your device demo is available; account changes need a connection.</p>}{(prompt||update)&&<div className="install-controls">{prompt&&<button type="button" className="text-button" onClick={async()=>{await prompt.prompt();await prompt.userChoice;setPrompt(null);}}>Install Drip Room ↗</button>}{update&&<button type="button" className="text-button" onClick={()=>{if(!window.confirm('Reload to update Drip Room? Finish and save any edits first.'))return;navigator.serviceWorker.addEventListener('controllerchange',()=>window.location.reload(),{once:true});update.postMessage('SKIP_WAITING');}}>New version available · reload</button>}</div>}</>;
}
