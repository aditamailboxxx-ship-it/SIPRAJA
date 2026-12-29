'use client';

import { useEffect, useRef, useState } from 'react';
import Script from 'next/script';
import { applyRememberMePreference, clearSimkerdaSession } from '@/lib/simkerdaAuth';

type GoogleIdentity = {
  initialize(options: { client_id:string; nonce:string; callback:(response:{credential:string})=>void }):void;
  renderButton(target:HTMLElement, options:Record<string,string|number>):void;
};

export async function googleRequest<T>(action:string, data:object = {}):Promise<T> {
  const response = await fetch('/api/auth/google',{
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...data,action}),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Tidak dapat menghubungi Google.');
  return result;
}

function enterPortal(remember:boolean) {
  try {
    clearSimkerdaSession();
    applyRememberMePreference(remember);
    sessionStorage.setItem('govsphere_fresh_login','1');
    localStorage.setItem('govsphere_last_activity',String(Date.now()));
  } catch {}
  window.location.assign(new URL('/portal', window.location.origin).href);
}

export function GoogleAccess({ register=false, remember=false }: {
  register?:boolean; remember?:boolean;
}) {
  const button = useRef<HTMLDivElement>(null);
  const [config,setConfig] = useState<{clientId:string;nonce:string}>();
  const [ready,setReady] = useState(false);
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const preferences = useRef({ remember });
  useEffect(()=>{ preferences.current = { remember }; },[remember]);

  useEffect(()=>{
    let current = true;
    // Hindari dua tantangan saat React memasang ulang efek di mode development.
    const timer = window.setTimeout(() => {
      googleRequest<{clientId:string;nonce:string}>('start')
        .then(data=>{ if(current) setConfig(data); })
        .catch(err=>{ if(current) setMessage(err.message); });
    }, 0);
    return ()=>{ current=false; window.clearTimeout(timer); };
  },[]);

  useEffect(()=>{
    if (!ready || !config || !button.current) return;
    const api = (window as Window & {google?:{accounts:{id:GoogleIdentity}}}).google?.accounts.id;
    if (!api) return;
    const container = button.current;
    api.initialize({
      client_id:config.clientId,nonce:config.nonce,
      async callback({credential}) {
        setBusy(true);
        setMessage('');
        try {
          await googleRequest('verify',{credential});
          enterPortal(preferences.current.remember);
        } catch (err) {
          setMessage(err instanceof Error ? err.message : 'Coba lagi.');
          setBusy(false);
        }
      },
    });
    let width = 0;
    const render = () => {
      const next = Math.min(container.clientWidth,400);
      if (!next || next === width) return;
      width = next;
      container.replaceChildren();
      api.renderButton(container,{theme:'outline',size:'large',shape:register?'rectangular':'pill',locale:'id',
        text:register?'signup_with':'signin_with',width});
    };
    render();
    const observer = register ? new ResizeObserver(render) : null;
    observer?.observe(container);
    return ()=>{observer?.disconnect(); container.replaceChildren();};
  },[config,ready,register]);

  return <div className="my-5 space-y-3">
    {config && <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive"
      onReady={()=>setReady(true)} onError={()=>setMessage('Google gagal dimuat. Periksa koneksi internet.')}/>}
    {register && !message && (!ready || !config) && <p role="status" className="text-center text-sm text-slate-600">Memuat pendaftaran Google…</p>}
    {!register && (!ready || !config) && <button type="button" disabled className="w-full rounded-full border border-slate-600 py-3 text-sm text-slate-300">
      Masuk dengan Google
    </button>}
    <div ref={button} className={'flex w-full justify-center '+(busy?'pointer-events-none opacity-50':'')}/>
    {(message || busy) && <p role="status" className={register ? "text-center text-sm text-slate-700" : "text-center text-xs text-amber-200"}>{busy?'Memeriksa akun Google…':message}</p>}
    {register ? <div className="flex items-center gap-4 text-sm text-slate-500">
      <span className="h-px flex-1 bg-slate-300"/>atau<span className="h-px flex-1 bg-slate-300"/>
    </div> : <div className="flex items-center gap-3 text-xs text-slate-400">
      <span className="h-px flex-1 bg-white/15"/>atau masuk dengan akun SIPRAJA<span className="h-px flex-1 bg-white/15"/>
    </div>}
  </div>;
}
