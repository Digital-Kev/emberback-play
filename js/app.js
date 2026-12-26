// Installing the game as an app, playing offline, and moving to a new version without interrupting a journey.
const App=(()=>{
  const on='serviceWorker'in navigator&&isSecureContext&&!/claude/.test(location.hostname)&&window.top===window;
  const alone=matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone===true;
  const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
  let reg=null,done=false,moving=false,checked=0;
  // only the title screen may reload: never a journey, a camp or a half-typed code
  const idle=()=>S.demo&&!Net.role&&$('screen').classList.contains('title');
  const A={
    get can(){return on&&!alone&&!done&&(ios||!!window.askInstall)},
    show(){const b=$('inst');if(b)b.hidden=!A.can},
    async install(){const q=window.askInstall;if(!q)return UI.install();window.askInstall=null;q.prompt();const r=await q.userChoice;if(r.outcome==='accepted')done=true;A.show()},
    // called whenever the title screen appears
    title(){A.show();if(!reg)return;if(reg.waiting)A.move();else if(Date.now()-checked>600000){checked=Date.now();reg.update().catch(()=>{})}},
    move(){if(reg.waiting&&navigator.serviceWorker.controller&&idle()){moving=true;reg.waiting.postMessage('take over')}},
  };
  addEventListener('askinstall',A.show);addEventListener('appinstalled',()=>{done=true;window.askInstall=null;A.show()});
  if(on)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{reg=r;checked=Date.now();A.move();
    r.addEventListener('updatefound',()=>{const w=r.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed')A.move()})})}).catch(e=>console.info('Offline play is not available here:',e.message));
  if(on)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(moving&&idle())location.reload()});
  return A;
})();
