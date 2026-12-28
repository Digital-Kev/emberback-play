// Comfort: your own keys, bigger text, and colours that are easier to tell apart. All of it is kept in OPT.
const Keys=(()=>{
  // up, down, left and right are walking. Codes name the place on the keyboard, whatever is printed there
  const FIRST={up:'KeyW',down:'KeyS',left:'KeyA',right:'KeyD',dash:'Space',roar:'KeyE',pause:'KeyP'},NAMES={up:'Walk up',down:'Walk down',left:'Walk left',right:'Walk right',dash:'Dash',roar:'Roar',pause:'Pause'};
  // spare keys that work too, as long as they are not in use for something else
  const SPARE={up:['ArrowUp'],down:['ArrowDown'],left:['ArrowLeft'],right:['ArrowRight'],dash:['ShiftLeft','ShiftRight'],roar:['KeyQ'],pause:[]};
  // player 2 on a shared screen, the choice of cards, and the way out
  const TAKEN=/^(Arrow\w+|Enter|NumpadEnter|Slash|ShiftRight|Numpad[0123]|NumpadDecimal|Digit[012389]|Escape|Tab|Meta\w*|F\d+)$/;
  let map=null,grab=null;try{navigator.keyboard&&navigator.keyboard.getLayoutMap&&navigator.keyboard.getLayoutMap().then(m=>{map=m;if(window.EB)Look.apply()}).catch(()=>{})}catch{}
  const of=k=>{const c=OPT.keys&&OPT.keys[k];return typeof c==='string'&&!TAKEN.test(c)?c:FIRST[k]},all=()=>Object.keys(FIRST).map(of);
  const name=c=>{const m=map&&/^(Key|Bracket|Semicolon|Quote|Comma|Period|Minus|Equal|Backslash|Backquote|Intl)/.test(c)&&map.get(c);return m?m.toUpperCase():c.replace(/^(Key|Digit)/,'').replace(/^(Shift|Control|Alt)(Left|Right)$/,'$2 $1').replace('Control','Ctrl').replace(/([a-z])([A-Z])/g,'$1 $2')};
  const A={FIRST,NAMES,of,name,
    // every key that does this just now
    list:k=>{const u=all(),co=shared();return[of(k),...SPARE[k].filter(c=>!u.includes(c)&&!(co&&/^Arrow|ShiftRight/.test(c)))]},
    is:(k,c)=>A.list(k).includes(c),
    kbd:k=>`<kbd>${name(of(k))}</kbd>`,
    get walk(){return['up','left','down','right'].map(A.kbd).join('')},
    // the four walking keys in one word, such as WASD
    get word(){const l=['up','left','down','right'].map(k=>name(of(k)));return l.every(n=>n.length===1)?l.join(''):l.join(', ')},
    get grab(){return grab},wait(k){grab=k},
    // a key was pressed while one was being chosen. Returns what to tell the player
    take(c){const k=grab;if(!k)return'';if(c==='Escape'){grab=null;return'Nothing changed.'}if(TAKEN.test(c))return`${name(c)} is kept for player 2, for choosing cards or for the browser. Press another key.`;
      const was=Object.keys(FIRST).find(q=>q!==k&&of(q)===c);if(was)return`${name(c)} is already used for ${NAMES[was].toLowerCase()}. Press another key.`;grab=null;OPT.keys={...OPT.keys,[k]:c};Store.set('opt',OPT);Look.apply();return`${NAMES[k]} is now ${name(c)}.`},
    reset(){grab=null;delete OPT.keys;Store.set('opt',OPT);Look.apply()}};
  return A;
})();
// Magenta, gold, green and violet can look alike. With clearer colours, danger is deep blue and a shield is white, and nothing else is.
const Look=(()=>{
  const SWAP={0xff3f8e:0x2b35ff,0xff5c9e:0x2b35ff,0xc65cff:0xffffff},ON_DARK='#a5b2ff';
  const A={SIZES:[1,1.2,1.4],
    hue:h=>OPT.clear&&SWAP[h]!==undefined?SWAP[h]:h,
    // the danger colour for the screen's flash, and for words over the picture
    get css(){return OPT.clear?'#2b35ff':'#ff3f8e'},get text(){return OPT.clear?ON_DARK:'#ff5c9e'},get soft(){return OPT.clear?ON_DARK:'#ff8fbb'},get rgb(){return OPT.clear?'43,53,255':'255,63,142'},
    words:t=>OPT.clear?t.replace(/magenta/g,'deep blue').replace(/Magenta/g,'Deep blue').replace(/violet/g,'white').replace(/Violet/g,'White'):t,
    // text on the picture and the HUD has less room on a phone
    get big(){const b=A.SIZES.includes(OPT.big)?OPT.big:1;return innerWidth<700?1+(b-1)*.45:b},
    apply(){const r=document.documentElement,q=s=>document.querySelector(s),b=A.SIZES.includes(OPT.big)?OPT.big:1;r.style.setProperty('--z',A.big);r.style.setProperty('--zs',innerWidth<700?1+(b-1)*.6:b);r.style.setProperty('--danger',A.css);r.classList.toggle('clear',!!OPT.clear);r.classList.toggle('big',b>1);
      const d=q('#bDash kbd'),e=q('#bRoar kbd');if(d)d.textContent=Keys.name(Keys.of('dash'));if(e)e.textContent=Keys.name(Keys.of('roar'))+(S&&shared()?' or /':'');FX.recolour();R.recolour();Studio.recolour()}};
  return A;
})();
