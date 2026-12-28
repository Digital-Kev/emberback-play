// Keeps one complete copy of the game for offline play. tools/stamp.js fills in the list below; run it after any change.
// The scripts share one scope, so files from two versions must never mix: a new copy is used only once every file has arrived and matched.
/*stamp*/const VERSION='54f3842ea345e8b1',LOCAL={"css/style.css":"07cd089aa73325fa","icons/apple-180.png":"56cd8ceb2d1b4575","icons/crest.svg":"175cbc0b9644e473","icons/favicon-48.png":"8360e52ba6b79519","icons/icon-192.png":"23bff6a92cc579c6","icons/icon-512.png":"28c0ab29eff56291","icons/maskable-512.png":"8b388eb6548f5523","index.html":"89e1d79dc74c41da","js/app.js":"b34bbc18a3188184","js/audio.js":"3648bab870c22f81","js/book.js":"318ca284503c53bf","js/bosses.js":"fcacc694d4dd1355","js/card.js":"fcc8aecb9a0a6fc4","js/comfort.js":"9e822150236000ed","js/coop.js":"a6457a8fd3314afb","js/data.js":"23112c9591501e6a","js/fx.js":"0118c46cc5acfbc1","js/journey.js":"0bc375cb27f26cc2","js/land.js":"d5015f9cc0e093c2","js/main.js":"a5f3bd48300b691b","js/models.js":"c8b8640d78f80c0f","js/net.js":"bb94afef510f79c8","js/render.js":"8300dd2eff016fc5","js/report.js":"206a4f2ae2457b37","js/road.js":"388eb9c3be6ce6b0","js/scenes.js":"2b4bd23f5bdd9a17","js/school.js":"01f3bcbf87b77d62","js/sim.js":"67a90aaf252708c8","js/tales.js":"cf9a5036c86639b6","js/ui.js":"19e439e915e08ce6","manifest.json":"e118796820d0148e"},CDN=["https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.core.js","https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/EffectComposer.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/MaskPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/OutputPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/Pass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/RenderPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/ShaderPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/UnrealBloomPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/CopyShader.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/LuminosityHighPassShader.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/OutputShader.js"],FONTS="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;500;700;800&family=Grenze+Gotisch:wght@400;600;700&display=swap";/*end*/
const PRE='emberback-play-',NAME=PRE+VERSION,at=p=>new URL(p,registration.scope).href,HOME=at('index.html');
const KNOWN=new Set([...Object.keys(LOCAL).map(at),...CDN,FONTS]);
const hex=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(v=>v.toString(16).padStart(2,'0')).join('').slice(0,16);
const get=async(u,o)=>{const r=await fetch(u,o);if(!r.ok)throw Error(r.status+' '+u);return r};
const old=async u=>{for(const k of await caches.keys())if(k.startsWith(PRE)&&k!==NAME){const m=await (await caches.open(k)).match(u,{ignoreVary:true});if(m)return m}};
async function fill(){
  const c=await caches.open(NAME);
  await Promise.all([
    ...Object.entries(LOCAL).map(async([p,h])=>{const r=await get(at(p),{cache:'reload'});if(await hex(await r.clone().arrayBuffer())!==h)throw Error('not published yet: '+p);await c.put(at(p),r)}),
    // library addresses carry their version, so an older copy is just as good
    ...CDN.map(async u=>c.put(u,await old(u)||await get(u,{mode:'cors',credentials:'omit'}))),
    // the game still works in a plain font, so a blocked font server must not stop the rest
    (async()=>{const r=await get(FONTS,{mode:'cors',credentials:'omit'}),t=await r.clone().text();
      await Promise.all([...t.matchAll(/\/\* latin \*\/[^}]*?url\((https:[^)]+)\)/g)].map(async m=>c.put(m[1],await old(m[1])||await get(m[1],{mode:'cors',credentials:'omit'}))));await c.put(FONTS,r)})().catch(()=>{}),
  ]);
}
addEventListener('install',e=>e.waitUntil(fill().catch(async x=>{await caches.delete(NAME);throw x})));
// other games may live on this address, so only this game's old copies are removed
addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith(PRE)&&k!==NAME).map(k=>caches.delete(k))))));
addEventListener('message',e=>{if(e.data==='take over')skipWaiting()});
// anything not listed, such as finding a friend online, goes straight to the network
addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=r.url.split('#')[0].split('?')[0],key=u===registration.scope?HOME:KNOWN.has(u)?u:KNOWN.has(r.url)||r.url.startsWith('https://fonts.gstatic.com/')?r.url:null;
  if(key)e.respondWith(caches.open(NAME).then(c=>c.match(key,{ignoreVary:true})).then(m=>m||fetch(r)));
});
