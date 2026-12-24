// かりんの見た目（2026-12-24）。app.js の動きは変えない。描いたあとに、顔・はじまりの札・朝昼夜の絵を足すだけ
(()=>{const NS='http://www.w3.org/2000/svg',mita=new Set();let heyaM=null;
const iro=p=>{let n=0;for(const c of String(p))n=(n*31+c.charCodeAt(0))%6;return n};
const kao=(p,n,g)=>{const e=el('span','kao '+(g?'kg':'k'+iro(p)));e.setAttribute('aria-hidden','true');if(g)e.innerHTML=GUMI;else e.textContent=String(n||'?').slice(0,1);return e};
const aite=r=>(r.members||[]).find(p=>p!==P);
const heyaKao=()=>{const r=ROOMS[room];return r&&kao(aite(r),roomName(r),r.kind==='g')};
const dm=drawMsgs;window.drawMsgs=drawMsgs=function(){dm();if(!room||!ROOMS[room])return;const g=ROOMS[room].kind==='g',hatsu=heyaM!==room;if(hatsu){heyaM=room;mita.clear()}
  const b=document.querySelector('#talk .bar1'),k0=b.querySelector('.kao');if(k0)k0.remove();b.querySelector('.nam').before(heyaKao());
  let mae=null;MSGS.forEach(x=>{const e=document.getElementById('m_'+x.id);if(!e){mae=null;return}
    if(!hatsu&&!mita.has(x.id)&&mita.size)e.classList.add('pon');
    if(g&&x.m.from!==P){e.classList.add('kaoM');if(mae!==x.m.from)e.append(kao(x.m.from,NAME[x.m.from]||x.m.fromName))}mae=x.m.from});
  MSGS.forEach(x=>mita.add(x.id));if(!mita.size)mita.add('-');
  if(MSGS.length<12){const h=el('div');h.id='hajimari';h.append(heyaKao(),el('span','',roomName(ROOMS[room])+(g?'':KANA?' さん':'さん')),el('small','',KANA?'ここから はじまりです':'ここから始まりです'));$('msgs').prepend(h)}
  document.documentElement.classList.toggle('ookii',parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ji'))>1.1);};
// 一覧の上：あいさつと、走る配送車
const H=el('div');H.id='hana';H.innerHTML=`<b></b><span></span><svg viewBox="0 0 360 92" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle id="hi" cx="306" cy="30" r="17" fill="#fff" opacity=".9"/><path d="M0 66Q60 26 124 58T250 48T360 58V92H0z" fill="#fff" opacity=".22"/><path d="M0 74Q90 48 180 68T360 64V92H0z" fill="#2f8f63"/><g fill="#1f7350"><circle cx="40" cy="62" r="9"/><circle cx="52" cy="65" r="7"/><circle cx="232" cy="63" r="8"/></g><g fill="#fff"><path d="M270 66V52l11-9 11 9v14z"/><path d="M296 66V48h22v18z" opacity=".92"/></g><g fill="#ffcf5a"><path d="M277 66v-8h8v8zM300 52h5v5h-5zM309 52h5v5h-5z"/></g><path d="M0 76H360V92H0z" fill="#43566b"/><path d="M0 84H360" stroke="#fff" stroke-width="2" stroke-dasharray="14 12" opacity=".7"/><g id="kuruma"><g><path d="M2 54q0-4 4-4h38v28H2z" fill="#fff"/><path d="M44 57h13q3 0 5 3l6 8v10H44z" fill="#ffd23f"/><path d="M48 60h8l5 8H48z" fill="#bfe3ff"/><path d="M2 68h42v3H2z" fill="#0d62b5"/><text x="23" y="65" font-size="11" font-weight="900" text-anchor="middle" fill="#0b3f73" font-family="sans-serif">花梨</text></g><g fill="#1c2733"><circle cx="15" cy="79" r="6"/><circle cx="55" cy="79" r="6"/></g><g fill="#cfd8e3"><circle cx="15" cy="79" r="2.500"/><circle cx="55" cy="79" r="2.500"/></g></g></svg>`;$('home').prepend(H);
function aisatsu(){const h=new Date().getHours(),t=h>=4&&h<9?'asa':h<16&&h>=9?'hiru':h>=16&&h<19?'yuu':'yoru',n=($('who').textContent||'').replace(/さん$/,'').split(/[ 　]/)[0];H.className=t;H.querySelector('#hi').setAttribute('fill',t==='yuu'?'#ffcf5a':t==='yoru'?'#ffeeb0':'#fff');
  H.querySelector('b').textContent=(n?n+'さん、':'')+(KANA?{asa:'おはようございます',hiru:'おつかれさまです',yuu:'おつかれさまでした',yoru:'おつかれさまでした'}:{asa:'おはようございます',hiru:'お疲れさまです',yuu:'お疲れさまでした',yoru:'お疲れさまでした'})[t];
  const m=Object.keys(ROOMS).reduce((a,id)=>a+(midoku(id)?1:0),0),s=H.querySelector('span');s.textContent=m?(KANA?'まだ よんで いない はなし '+m+'つ':'まだ読んでいない話が'+m+'つ'):(KANA?'ぜんぶ よみました':'全部読みました');s.className=m?'aru':''}
const dr=drawRooms;window.drawRooms=drawRooms=function(){dr();aisatsu()};const dh=drawHome;window.drawHome=drawHome=function(h){dh(h);aisatsu()};aisatsu();if(db)drawRooms()})();
