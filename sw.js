// Keeps one complete copy of the game for offline play. tools/stamp.js fills in the list below; run it after any change.
// The scripts share one scope, so files from two versions must never mix: a new copy is used only once every file has arrived and matched.
/*stamp*/const VERSION='1cb183d3ff82a8dc',LOCAL={"css/style.css":"a8afd49323db2ed9","icons/apple-180.png":"56cd8ceb2d1b4575","icons/crest.svg":"175cbc0b9644e473","icons/favicon-48.png":"8360e52ba6b79519","icons/icon-192.png":"23bff6a92cc579c6","icons/icon-512.png":"28c0ab29eff56291","icons/maskable-512.png":"8b388eb6548f5523","index.html":"e1d0d73939dd2c6f","js/app.js":"b34bbc18a3188184","js/audio.js":"3648bab870c22f81","js/bonds.js":"71dc4f945df9371d","js/book.js":"b1358dcbc362d17f","js/bosses.js":"fcacc694d4dd1355","js/card.js":"3079e61a51787240","js/comfort.js":"9e822150236000ed","js/coop.js":"3d62eb0038f77aeb","js/data.js":"41a5f3a8a223509f","js/fx.js":"0118c46cc5acfbc1","js/journey.js":"b31ad37a1cb96a50","js/land.js":"d5015f9cc0e093c2","js/main.js":"145e8281c24f2715","js/models.js":"ccd811c25c7e3f61","js/net.js":"410715b46927d2e9","js/render.js":"0c76ab37fc14c035","js/report.js":"773f3cb2e15aa941","js/road.js":"388eb9c3be6ce6b0","js/scenes.js":"2b4bd23f5bdd9a17","js/school.js":"01f3bcbf87b77d62","js/sim.js":"c6d26455286f5b27","js/tales.js":"cf9a5036c86639b6","js/ui.js":"aa6a5df565f0c7b3","manifest.json":"e118796820d0148e"},CDN=["https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.core.js","https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/EffectComposer.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/MaskPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/OutputPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/Pass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/RenderPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/ShaderPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/UnrealBloomPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/CopyShader.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/LuminosityHighPassShader.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/OutputShader.js"],FONTS="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;500;700;800&family=Grenze+Gotisch:wght@400;600;700&display=swap";/*end*/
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
