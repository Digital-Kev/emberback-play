// Keeps one complete copy of the game for offline play. tools/stamp.js fills in the list below; run it after any change.
// The scripts share one scope, so files from two versions must never mix: a new copy is used only once every file has arrived and matched.
/*stamp*/const VERSION='336096ded32f2924',LOCAL={"css/style.css":"06da043f486236e3","icons/apple-180.png":"56cd8ceb2d1b4575","icons/crest.svg":"175cbc0b9644e473","icons/favicon-48.png":"8360e52ba6b79519","icons/icon-192.png":"23bff6a92cc579c6","icons/icon-512.png":"28c0ab29eff56291","icons/maskable-512.png":"8b388eb6548f5523","index.html":"24ae9f70288fac67","js/app.js":"b34bbc18a3188184","js/audio.js":"a897eebbf81a6396","js/book.js":"cf6236e2276ed43c","js/bosses.js":"7ab0ea1b58f96c22","js/coop.js":"b579a2f93458479a","js/data.js":"83a832a67dec005f","js/fx.js":"a4bf4a0be9de419c","js/journey.js":"3837c5be3df918d6","js/land.js":"365530377017fa06","js/main.js":"0feef6dc8b07a20e","js/models.js":"1e9d50424f192587","js/net.js":"0fca5d61720ea253","js/render.js":"5a231423103a2098","js/school.js":"9f12e0843c36eff2","js/sim.js":"b20d9aa9ba4b2eb2","js/ui.js":"0c31156fc5c730cd","manifest.json":"e118796820d0148e"},CDN=["https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.core.js","https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/EffectComposer.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/MaskPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/OutputPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/Pass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/RenderPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/ShaderPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/postprocessing/UnrealBloomPass.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/CopyShader.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/LuminosityHighPassShader.js","https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/shaders/OutputShader.js"],FONTS="https://fonts.googleapis.com/css2?family=Alegreya+Sans:wght@400;500;700;800&family=Grenze+Gotisch:wght@400;600;700&display=swap";/*end*/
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
