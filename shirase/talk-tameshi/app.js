const $=id=>document.getElementById(id);
const LS={get(k){try{return localStorage.getItem('tt_'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('tt_'+k,v)}catch(e){}}};
const HP=new URLSearchParams(location.hash.slice(1));
if(HP.get('p')&&(HP.get('k')||'').length>=32){LS.set('p',HP.get('p'));LS.set('k',HP.get('k'));LS.set('b',/^https:\/\/script\.google\.com\//.test(HP.get('b')||'')?HP.get('b'):'');if(HP.get('y')!==null)yasumiBi(HP.get('y'));if(HP.get('c')!==null)LS.set('kyouC',HP.get('c').slice(0,2000));history.replaceState(null,'',location.pathname)}
function yasumiBi(t){t=String(t).split(',').filter(x=>/^\d{8}$/.test(x)).slice(0,40).join(',');LS.set('yasumibi',t);try{caches.open('hs-conf').then(c=>c.put('/hs-yasumibi',new Response(t))).catch(()=>{})}catch(e){}}
addEventListener('hashchange',()=>{if(/[#&]k=/.test(location.hash))location.reload()}); // 開きっぱなしの画面で専用リンクを開いたとき
const P=LS.get('p'),K=LS.get('k');
function drawHome(h){$('who').textContent=h.name?h.name+'さん':''}
try{const c=JSON.parse(LS.get('home')||'null');if(c&&P)drawHome(c)}catch(e){}
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;let done=0;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')r.update().catch(()=>{})})}).catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||done)return;done=1;const go=()=>{if($('txt').value.trim()||!$('org').classList.contains('hide'))setTimeout(go,3000);else location.reload()};go()})}
let HSOK=0; // 2026-12-24 つながって、今の文が本当に出た時だけ「見た」にする（前に残した画面を見ただけでは、知らせを消さない）
if(LS.get('b'))document.querySelector('a.back').href=LS.get('b');
let db=null,me=null,room=null,unsub=null;
let ROOMS={},MSGS=[],sheetId=null; // ROOMS：部屋ごとの入っている人（members）と名前（names）。だれが読んだかを名前で出すため
const js=u=>new Promise((ok,ng)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=ng;document.head.appendChild(s)});
let hajime=0;function go0(){if(hajime)return;hajime=1;$('retry').classList.add('hide');start().catch(()=>{hajime=0;if(!db){$('state').textContent='つながりません。電波のある所で「もう一度つなぐ」を押してください';$('retry').classList.remove('hide')}else no()})}
if(P&&K)go0();
else $('state').textContent=self.JIMU?'事務所手帳の「kaline」から開いてください':'配送手帳の「kaline」のボタンから開いてください';
async function start(){
  const B='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  await js(B+'app-compat.js');await Promise.all([js(B+'auth-compat.js'),js(B+'firestore-compat.js')]);
  if(!firebase.apps.length)firebase.initializeApp(self.FIREBASE_CONFIG);
  if(!db){db=firebase.firestore();await db.enablePersistence({synchronizeTabs:true}).catch(()=>{})}
  let u=(await firebase.auth().signInAnonymously()).user;
  let dref=db.doc('devices/'+u.uid),d=await dref.get();
  if(d.exists&&(d.data().p!==P||d.data().k!==K)){await firebase.auth().signOut();u=(await firebase.auth().signInAnonymously()).user;dref=db.doc('devices/'+u.uid);d=await dref.get()}
  if(!d.exists)await dref.set({p:P,k:K,at:firebase.firestore.FieldValue.serverTimestamp()});
  db.doc('people/'+P).onSnapshot(s=>{me=s.data()||{};const h={name:me.name};LS.set('home',JSON.stringify(h));drawHome(h);$('state').textContent=''},e=>{no();if(e&&e.code==='permission-denied')kiesaru()});
  db.collection('rooms').where('members','array-contains',P).onSnapshot(q=>{
    ROOMS={};q.forEach(x=>{ROOMS[x.id]=x.data({serverTimestamps:'estimate'})});watchLast();drawRooms();if(pend&&ROOMS[pend])openRoom(pend);if(room){if(!ROOMS[room]&&!wait)heyaDeru();else{wait=0;head();drawMsgs()}}},no);
  const OM={},meibo=(k,s)=>{OM[k]=s.data()||{};const a=OM.tree||{},b=OM.jimu||{},ap=a.people||[],ad=a.depts||[];ORG={...a,depts:[...ad,...(b.depts||[]).filter(d=>!ad.some(x=>x.id===d.id))],people:[...ap,...(b.people||[]).filter(y=>!ap.some(x=>x.p===y.p))]};NAME={};((OM.zen||{}).people||[]).forEach(x=>{if(x.p)NAME[x.p]=x.name});(ORG.people||[]).forEach(x=>NAME[x.p]=x.name);ZEN=OM.zen&&(OM.zen.courses||[]).length?OM.zen:null;drawRooms();if(!$('org').classList.contains('hide'))drawOrg();if(room){head();drawMsgs()}};
  ['tree','jimu','zen'].forEach(k=>db.doc('org/'+k).onSnapshot(s=>meibo(k,s),()=>{}));
  bell();db.waitForPendingWrites().then(ringNow).catch(()=>{});
  const h=location.hash.match(/^#talk\/([A-Za-z0-9_-]+)/);if(h)openRoom(h[1]);
}
function kiesaru(){try{['home','kaki','ato','ring','nas'].forEach(k=>localStorage.removeItem('tt_'+k))}catch(e){}ROOMS={};LAST={};$('rooms').textContent='';if(room)heyaDeru();try{db.terminate().then(()=>db.clearPersistence()).catch(()=>{})}catch(e){}}
let LAST={},LU={};
const MAZE=self.MAZE?1:0;const junbi=n=>{$('err').textContent=n+'は、まだ準備中です'};
let YO={},YL={},YT={},YNG=0;const CHIISAI=MAZE?1e3:10,yoRef=id=>db.doc('rooms/'+id+'/yonda/all');
const yonda=(id,m,p)=>(m.readBy||[]).includes(p)||(tms(m.at)>0&&tms((YO[id]||{})[p])>=tms(m.at));
const uketori=(id,m)=>{const r=ROOMS[id]||{},j=r.joined||{},at=tms(m.at);return(r.members||[]).filter(p=>p!==m.from&&!(at&&tms(j[p])>at))};
const mada=(id,m)=>uketori(id,m).filter(p=>!yonda(id,m,p));
const TEIKEI=/^(了解しました|はい)$/;
function yoIreru(id,s){if(!ROOMS[id])return;const a=(s.exists&&s.data())||{},b=YO[id]||{};if(tms(b[P])>tms(a[P]))a[P]=b[P];YO[id]=a;drawRooms();if(room===id)drawMsgs();yoNaosu(id)}
let HE={};const heRef=id=>db.doc('rooms/'+id+'/yonda/hen'),ookii=id=>((ROOMS[id]||{}).members||[]).length>CHIISAI;
function heIreru(id,s){if(!ROOMS[id])return;HE[id]=(s.exists&&s.data({serverTimestamps:'estimate'}))||{};if(room===id)drawMsgs()}
function yoNg(e){if(e&&e.code==='permission-denied')YNG=1}
function yoMiru(id){if(YL[id])return Promise.resolve();YT[id]=Date.now();if(ookii(id))heRef(id).get().then(s=>heIreru(id,s)).catch(()=>{});return yoRef(id).get().then(s=>yoIreru(id,s)).catch(yoNg)}
function yoZutto(id,f){const h=ookii(id)?heRef(id).onSnapshot(s=>heIreru(id,s),()=>{}):null,y=yoRef(id).onSnapshot(s=>{yoIreru(id,s);if(f)f()},e=>{yoNg(e);delete YL[id];if(f)f()});YL[id]=()=>{y();if(h)h()}}
function yoYameru(id){if(YL[id]){YL[id]();delete YL[id]}}
const yoHoshii=id=>{const r=ROOMS[id];if(!r)return false;if(r.members.length<=CHIISAI)return true;return(room===id?MSGS.map(x=>x.m):[(LAST[id]||{}).m]).some(m=>m&&m.from===P&&!m.del&&!TEIKEI.test(m.text)&&Date.now()-tms(m.at)<864e5&&mada(id,m).length>0)};
function yoNaosu(id){if(YNG)return;const h=yoHoshii(id);if(h&&!YL[id])yoZutto(id);else if(!h)yoYameru(id)}
const yoHajime=id=>new Promise(ok=>{const t=setTimeout(ok,4000),f=()=>{clearTimeout(t);ok()};if(ROOMS[id].members.length<=CHIISAI){if(YL[id])f();else yoZutto(id,f)}else yoMiru(id).then(f)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&db)Object.keys(ROOMS).forEach(id=>{if(Date.now()-(YT[id]||0)>6e4&&!YL[id])yoMiru(id)})});
function watchLast(){Object.keys(LU).forEach(id=>{if(!ROOMS[id]){LU[id]();yoYameru(id);delete LU[id];delete LAST[id];delete YO[id]}});
  Object.keys(ROOMS).forEach(id=>{if(LU[id])return;const machi=LU[id]=()=>{};yoHajime(id).then(()=>{if(LU[id]!==machi||!ROOMS[id])return;const j=(ROOMS[id].joined||{})[P],y=(YO[id]||{})[P];
    const uke=(kara,mou)=>{let q=db.collection('rooms/'+id+'/messages');if(kara)q=q.where('at','>=',kara);
      LU[id]=q.orderBy('at','desc').limit(30).onSnapshot({includeMetadataChanges:true},s=>{const a=s.docs.map(d=>d.data({serverTimestamps:'estimate'}));
        if(!a.length&&kara&&!mou&&!(s.metadata&&s.metadata.fromCache)){LU[id]();const f=LU[id]=()=>{};let z=db.collection('rooms/'+id+'/messages');if(j)z=z.where('at','>=',j);z.orderBy('at','desc').limit(1).get().then(t=>{if(LU[id]===f)uke(t.docs[0]?t.docs[0].data().at:kara,1)}).catch(()=>{if(LU[id]===f)delete LU[id]});return}
        LAST[id]={mada:s.docs.filter(d=>d.metadata&&d.metadata.hasPendingWrites&&d.data().from===P&&!d.data().del).length,a,m:(ROOMS[id]||{}).kind==='g'&&a.find(m=>!TEIKEI.test(m.text)&&!m.del)||a[0]};drawRooms();yoNaosu(id)},()=>{delete LU[id]})};
    uke(tms(y)>tms(j)?y:j)})})}
const midoku=id=>((LAST[id]||{}).a||[]).filter(m=>m.from!==P&&!yonda(id,m,P)).length;
const tms=t=>t&&t.toDate?+t.toDate():0;
function tlabel(t){if(!t)return'';const d=new Date(t),n=new Date();const k=new Date(n);k.setDate(n.getDate()-1);return d.toDateString()===n.toDateString()?d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'):d.toDateString()===k.toDateString()?'きのう':(d.getMonth()+1)+'/'+d.getDate()}
const mijika=t=>{t=String(t||'');const su=SUTA.yomu(t);if(su)return su.t;if(KANA&&KT[t])return KT[t];const r=t.replace(/https?:\/\/[^\s　]+/g,' ').replace(/\s+/g,' ').trim();return r||(/https?:/.test(t)?(KANA?'（ちず・りんく）':'（リンク）'):'')};
const GUMI='<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><circle cx="8.5" cy="8" r="3.6"/><circle cx="16.5" cy="9" r="3"/><path d="M1.5 19c0-4 3.2-6.3 7-6.3s7 2.3 7 6.3z"/><path d="M17 19h5.5c0-3.4-2.4-5.4-5.7-5.4-.6 0-1.200.1-1.700.2C16.500 15 17 16.800 17 19z"/></svg>';
const iroP=p=>{let n=0;for(const c of String(p))n=(n*31+c.charCodeAt(0))%6;return' i'+n};
function shirushi(r){const g=r.kind==='g',b=el('span','ic'+(g?' g':iroP((r.members||[]).find(p=>p!==P))));if(g)b.innerHTML=GUMI;else b.textContent=roomName(r).slice(0,1);return b}
function drawRooms(){const T=$('rooms');T.textContent='';const kaku=LS.get('kakusu')==='1';
  const a=Object.entries(ROOMS).map(([id,r])=>({id,r,l:{...(LAST[id]||{}),n:midoku(id)},t:tms((LAST[id]&&(LAST[id].a||[])[0]||{}).at)||tms(r.at)})).filter(x=>x.r.kind==='g'||x.l.m||!LAST[x.id]).sort((x,y)=>!!y.l.m-!!x.l.m||y.t-x.t);
  a.forEach(({id,r,l})=>{const m=(l.a||[]).find(m=>/^【急ぎ】/.test(m.text||'')&&m.from!==P&&!m.del&&!yonda(id,m,P));if(m){const b=el('button','ue aka'),x=el('span','rx');x.append(el('b','',(KANA?'いそぎ　':'急ぎ　')+roomName(r)),el('small','',kaku?'':mijika(m.text.slice(4))));b.append(x,el('span','ya','›'));b.onclick=()=>openRoom(id);T.append(b)}});
  a.filter(x=>ATO.all()[x.id]).forEach(({id,r})=>{const b=el('button','ue ki'),x=el('span','rx');x.append(el('b','',KANA?roomName(r)+'さんに へんじが まだ':roomName(r)+(r.kind==='g'?'':'さん')+'へ、返事がまだ'));b.append(x,el('span','ya','›'));b.onclick=()=>openRoom(id);T.append(b)});
  a.forEach(({id,r,l,t})=>{const g=r.kind==='g',n=roomName(r),b=el('button','room'+(l.n?' new':'')+(id===room?' ima':'')),x=el('span','rx'),na=el('span','rn'),nb=el('span','nb');nb.append(el('b','',n));na.append(nb);const y0=g||KANA?'':yomiP((r.members||[]).find(p=>p!==P));if(y0)nb.append(el('i','',y0));
    const da=l.m?(l.m.from===P?(KANA?'じぶん：':'自分：'):g?(NAME[l.m.from]?nameOf(l.m.from):l.m.fromName||'')+'：':''):'';
    x.append(na,el('small','',!l.m?(KANA?'まだ なにも ありません':'まだ何もありません'):kaku?(KANA?'ぶんは かくしています':'文は隠しています'):da+(l.m.del?(KANA?'けした ぶん':'消した文'):mijika(l.m.text))));
    if(l.mada&&!navigator.onLine){b.classList.add('mada');x.append(el('span','mk aka',KANA?'まだ とどいて いません':'まだ届いていません'))}else if(l.m&&l.m.from===P&&!l.m.del&&g){const k=mada(id,l.m);if(k.length)x.append(el('span','mk',madaT(k)))}
    const rt=el('span','rt');rt.append(el('time','',l.m?tlabel(t):''));if(l.n)rt.append(el('span','badge',l.n>=30?'30+':l.n));na.append(rt);b.append(shirushi(r),x,el('span','ya','›'));b.onclick=()=>openRoom(id);T.append(b)});
  if(!a.length)T.append(el('div','nm none',KANA?'したの「あいてを えらぶ」から はじめます':'下の「相手を選ぶ」から始めます'))}
function bell(){const x='Notification'in window&&Notification.permission==='granted';$('bell').classList.toggle('hide',x);$('naru').textContent=x?(KANA?'この すまほは おとが なります':'このスマホは、音が鳴ります'):(KANA?'この すまほは まだ なりません':'このスマホは、まだ鳴りません');$('naru').className='naru'+(x?'':' aka')}
function no(){$('state').textContent=self.JIMU?'開けませんでした。事務所手帳の「kaline」から開き直してください':'開けませんでした。配送手帳の「kaline」のボタンから開き直してください'}
$('retry').onclick=()=>{if(db)location.reload();else go0()};
function denpa(){$('off').classList.toggle('hide',navigator.onLine);if(db)drawRooms()}addEventListener('online',()=>{denpa();if(P&&K&&!hajime)go0()});addEventListener('offline',denpa);denpa();
let pend=null; // 知らせから開いたとき、部屋の一覧が届くまで待つ
function openRoom(id){if(!ROOMS[id]){pend=id;return}pend=null;const kara=!$('org').classList.contains('hide');if(room!==id){room=id;MSGS=[];HSOK=0;KAZU=Math.max(40,midoku(id)+10,SAKI);$('msgs').textContent=''}else if(SAKI>KAZU)KAZU=SAKI;SAKI=0;matX();okutta('');kikuX();ISO=false;isogi();if(ROOMS[id].members.length>CHIISAI)yoMiru(id);KAERI=null;kaeriD();narasu0(id);$('txt').value=DR.get(id);nagasa();$('err').textContent='';$('atara').classList.add('hide');if(!kara&&$('talk').classList.contains('hide'))fukaku();closeSheet();$('home').classList.add('hide');$('talk').classList.remove('hide');$('org').classList.add('hide');head();document.body.classList.add('heya');
  if(unsub)unsub();
  const j=(ROOMS[id]&&ROOMS[id].joined||{})[P];let qy=db.collection('rooms/'+id+'/messages');if(j)qy=qy.where('at','>=',j);
  let hatsu=1;const kiku=()=>{if(unsub)unsub();unsub=qy.orderBy('at').limitToLast(KAZU).onSnapshot({includeMetadataChanges:true},q=>{const shita=SOKO_=soko()||!!hatsu,last0=(MSGS[MSGS.length-1]||{}).id,top=MAE,h0=document.body.scrollHeight;MAE=0;MSGS=[];q.forEach(d=>MSGS.push({id:d.id,ref:d.ref,m:d.data({serverTimestamps:'estimate'}),wait:d.metadata&&d.metadata.hasPendingWrites}));
    $('mae').classList.toggle('hide',MSGS.length<KAZU);drawMsgs();const l=MSGS[MSGS.length-1]||{};if(top)scrollTo(0,scrollY+document.body.scrollHeight-h0);else if(TOBU){}else if(hatsu||shita||(l.id!==last0&&l.m&&l.m.from===P)){SOKO_=true;sokohe()}else if(l.id!==last0)$('atara').classList.remove('hide');hatsu=0;HSOK=q.metadata&&!q.metadata.fromCache?1:0;markRead();yoNaosu(id)},no)};MIRU=kiku;kiku()}
let KAZU=40,MAE=0,MIRU=null,SAKI=0;const soko=()=>innerHeight+scrollY>=document.body.scrollHeight-140,sokohe=()=>{scrollTo(0,document.body.scrollHeight);$('atara').classList.add('hide')};
$('mae').onclick=()=>{MAE=1;KAZU+=80;if(MIRU)MIRU()};$('atara').onclick=sokohe;// 上へ戻って読んでいる間は、返事のボタンをたたんで広く見せる
let yT=0;addEventListener('scroll',()=>{const s=soko();if(s)$('atara').classList.add('hide');clearTimeout(yT);yT=setTimeout(()=>{if(room)$('bar').classList.toggle('yomi',!soko()&&scrollY<document.body.scrollHeight-innerHeight-320)},120)},{passive:true});
const DR={all(){try{return JSON.parse(LS.get('kaki')||'{}')}catch(e){return{}}},get(id){return this.all()[id]||''},set(id,t){const a=this.all();if(t)a[id]=t;else delete a[id];LS.set('kaki',JSON.stringify(a))}};
function nagasa(){const n=$('txt').value.length;$('bar').classList.toggle('kaki2',n>0);$('nokori').textContent=n>1800?'あと '+(2000-n)+'字':'';$('txt').style.height='auto';$('txt').style.height=Math.min(170,Math.max(56,$('txt').scrollHeight))+'px'}
$('txt').oninput=()=>{if(room)DR.set(room,$('txt').value);$('err').textContent='';nagasa()};
const HEN=t=>TEIKEI.test(t)?[KANA?'りょうかい':'了解','']:/^できません$/.test(t)?['できません','dame']:/遅れます/.test(t)?[(t.match(/^\d+(分|時間)/)||[KANA?'おくれ':'遅れ'])[0]+(/^\d/.test(t)?(KANA?'おくれ':'遅れ'):''),'oku']:/^あとで返事します$/.test(t)?[KANA?'あとで':'あとで','oku']:/^今日、休みます$/.test(t)?[KANA?'やすみ':'今日休み','dame']:['「'+(mijika(t).length>9?mijika(t).slice(0,9)+'…':mijika(t))+'」','bun'];
function hen(p,m,id,ni){const at=tms(m.at);if(ookii(room)){const h=(HE[room]||{})[p];if(h&&h.m===id)return HEN(h.t)}
  const z=MSGS.filter(v=>v.m.from===p&&!v.m.del&&tms(v.m.at)>at),a=z.filter(v=>v.m.re===id).pop()||z.filter(v=>!v.m.re&&(!ni||tms(v.m.at)<ni)).pop();return a?HEN(a.m.text):null}
function readers(m,id){const nm=(ROOMS[room]||{}).names||{},at=tms(m.at),ni=tms((MSGS.find(v=>v.m.from===m.from&&!v.m.del&&!TEIKEI.test(v.m.text)&&tms(v.m.at)>at)||{m:{}}).m.at);const a=uketori(room,m).map(p=>{const h=hen(p,m,id,ni);return{p,name:p===P?'自分':(NAME[p]?nameOf(p):nm[p]||'名前なし'),read:yonda(room,m,p)||!!h||MSGS.some(v=>v.m.from===p&&tms(v.m.at)>at),hen:h}});
  return{yes:a.filter(x=>x.read),no:a.filter(x=>!x.read),all:a}}
const myoji=p=>{if(KANA&&yomiP(p))return yomiP(p).split(' ')[0];const n=NAME[p]||'名前なし',f=n.split(/[\s　]/)[0];return Object.values(NAME).filter(x=>x.split(/[\s　]/)[0]===f).length>1?n:f};
const madaT=a=>(KANA?'まだ ':'未読 ')+(a.length<=2?a.map(p=>myoji(p)+'さん').join('・'):a.length+(KANA?'にん':'人'));
function readLabel(m,id){const c=readers(m,id);if(!c.all.length)return'';const d=c.all.filter(x=>x.hen&&x.hen[1]==='dame').length,k=d?(KANA?'・できない ':'・できない ')+d+(KANA?'にん':'人'):'';if(c.all.length===1)return c.yes.length?(KANA?'よんだ':'既読'):(KANA?'まだ':'未読');
  return(!c.no.length?(KANA?'みんな よんだ':'全員が既読'):madaT(c.no.map(x=>x.p)))+k}
function hiduke(t){const n=new Date(),k=new Date(n);k.setDate(n.getDate()-1);const w=(KANA?['にち','げつ','か','すい','もく','きん','ど']:'日月火水木金土')[t.getDay()],x=(t.getFullYear()!==n.getFullYear()?t.getFullYear()+(KANA?'ねん':'年'):'')+(t.getMonth()+1)+(KANA?'がつ':'月')+t.getDate()+(KANA?'にち':'日')+'（'+w+'）';return t.toDateString()===n.toDateString()?(KANA?'きょう ':'今日 ')+x:t.toDateString()===k.toDateString()?'きのう '+x:x}
function bun(e,s){const re=/(https?:\/\/[^\s　、。）」]+)|(0\d{1,4}-\d{1,4}-\d{3,4}|0[5789]0\d{8})/g;let i=0,x;s=String(s||'');while((x=re.exec(s))){e.append(s.slice(i,x.index));const a=document.createElement('a');a.textContent=x[0];if(x[1]){let h='';try{h=new URL(x[1]).hostname}catch(e){}a.className='ln';if(/map|goo\.gl/.test(x[1])||/(^|\.)(google\.[a-z.]+|goo\.gl)$/.test(h))h='';a.textContent=(/map|goo\.gl/.test(x[1])?(KANA?'ちずを ひらく':'地図を開く'):KANA?'りんくを ひらく':'リンクを開く')+(h?'（'+h+'）':'');a.href=x[1];a.target='_blank';a.rel='noopener noreferrer'}else a.href='tel:'+x[2].replace(/-/g,'');e.append(a);i=x.index+x[0].length;if(x[1])while(/[ 　]/.test(s[i]||''))i++}e.append(s.slice(i))}
const jikoku=t=>t.getHours()+':'+String(t.getMinutes()).padStart(2,'0');
function drawMsgs(){const T=$('msgs');T.textContent='';if(!MSGS.length)T.append(el('div','hi',KANA?'まだ なにも ありません':'まだ何もありません'));
  let hiM='';const gr=(ROOMS[room]||{}).kind==='g';
  MSGS.filter((x,i)=>!(x.m.del&&MSGS[i+1]&&MSGS[i+1].m.del&&MSGS[i+1].m.from===x.m.from)).forEach(({id,m,wait})=>{const me=m.from===P,h=m.del?null:HEN(m.text||''),e=el('div','m'+(me?' me':'')+(/^【急ぎ】/.test(m.text||'')?' iso':'')+(!me&&h&&/dame|oku/.test(h[1])?' '+h[1]:''));e.id='m_'+id;
    const t=m.at&&m.at.toDate?m.at.toDate():new Date(),hi=hiduke(t);if(hi!==hiM){hiM=hi;T.append(el('div','hi',hi))}
    if(gr&&!me)e.append(el('b','dare',(NAME[m.from]?nameOf(m.from):m.fromName||'')+(!KANA&&yomiP(m.from)?'（'+yomiP(m.from)+'）':'')));
    if(m.re&&!m.del){const o=MSGS.find(v=>v.id===m.re);if(o&&!o.m.del&&(gr||MSGS[MSGS.findIndex(v=>v.id===id)-1]!==o)){const q=el('button','inyo',(o.m.from===P?(KANA?'じぶん':'自分'):myoji(o.m.from)+'さん')+'「'+(mijika(o.m.text).length>14?mijika(o.m.text).slice(0,14)+'…':mijika(o.m.text))+'」'+(KANA?'へ':'への返事'));q.onclick=()=>{const g=document.getElementById('m_'+m.re);if(g)g.scrollIntoView({block:'center'})};e.append(q)}}
    const tx=el('span','tx');if(m.del){tx.textContent=(me?(KANA?'じぶんが':'自分が'):myoji(m.from)+'さんが')+(KANA?' けしました':'消しました');e.classList.add('del')}else{if(m.th){const im=el('img','ph');im.alt='写真';im.onload=()=>{if(SOKO_)sokohe()};im.src=/^data:image\/jpeg;base64,/.test(m.th)?m.th:'';im.onclick=()=>shashin(id,m.th);e.append(im)}const b=m.th?String(m.text).replace(/^（写真）/,''):m.text,su=SUTA.yomu(b);if(su){e.classList.add('sutaM');tx.innerHTML=SUTA.svg(su.id,su.k,t)}else if(!fileE(tx,b,id))bun(tx,KANA&&KT[b]?KT[b]:b)}e.append(tx);
    if(id===TOBU){e.classList.add('hit');setTimeout(()=>{e.scrollIntoView({block:'center'});TOBU=null},60)}
    const w=el('div','btns');w.append(el('small','',jikoku(t)));
    const mz=wait&&me&&!navigator.onLine,lb=mz?(KANA?'まだ とどいて いません':'まだ届いていません'):me&&!m.del?readLabel(m,id):'';
    if(lb){const b=el('button','rd'+(mz?' aka':readers(m,id).no.length?'':' all'),lb);b.append(el('i','','›'));b.onclick=()=>openSheet(id);w.append(b)}
    if(!me&&!m.del){if(KANA&&koe){const k=el('button','rd','こえで きく');k.onclick=()=>yomu(m.text);w.append(k)}const b=el('button','rd ten','…');b.setAttribute('aria-label',KANA?'ほかの こと':'この文に返事・留める・声で聞く');b.onclick=()=>openSheet(id);w.append(b)}
    e.append(w);const hh=ookii(room)&&!me&&((HE[room]||{})[P]||{});if(hh&&hh.m===id)e.append(el('span','jibun',(KANA?'あなたの へんじ：':'あなたの返事：')+(KANA?KT[hh.t]||mijika(hh.t):mijika(hh.t))));
    T.append(e)});
  if(gr&&!TOBU)matome();pinD();if(sheetId)fillSheet()}
const koe='speechSynthesis'in window;function yomu(t){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(String(t).replace(/^【スタンプ[^】]*】/,'').replace(/https?:\S+/g,'').replace(/^【急ぎ】/,'急ぎ。'));u.lang='ja-JP';u.rate=.9;speechSynthesis.speak(u)}catch(e){}}
let SOKO_=false;
let HIRAKU=new Set();function matome(){let g=[];const X=MSGS.map(x=>x),fin=()=>{if(g.length>2&&!HIRAKU.has(g[0].id)){const f=document.getElementById('m_'+g[0].id),b=el('button','matome',(KANA?'りょうかい ':'了解 ')+g.length+(KANA?'にん：':'人：')+(g.length<4&&ROOMS[room].members.length<=CHIISAI?g.map(x=>myoji(x.m.from)+'さん').join('・'):KANA?'なまえを みる':'名前を見る'));const id=g[0].id;b.onclick=()=>{HIRAKU.add(id);drawMsgs()};f.before(b);g.forEach(x=>{const e=document.getElementById('m_'+x.id);if(e)e.remove()})}g=[]};let hi='';X.forEach(x=>{const h=new Date(tms(x.m.at)).toDateString();if(!x.m.del&&x.m.from!==P&&TEIKEI.test(x.m.text)&&(!g.length||h===hi&&x.m.re===g[0].m.re))g.push(x);else fin();hi=h});fin()}
function markRead(){if(!room||document.visibilityState!=='visible')return;if(HSOK&&self.hsYomu)hsYomu(room);
  const id=room,a=MSGS.filter(x=>x.m.from!==P&&!x.wait&&tms(x.m.at));if(!a.length)return;const l=a[a.length-1];if(yonda(id,l.m,P)&&a.every(x=>yonda(id,x.m,P)))return;
  const mae=()=>a.forEach(x=>{if(!(x.m.readBy||[]).includes(P))x.ref.update({readBy:firebase.firestore.FieldValue.arrayUnion(P)}).catch(()=>{})});
  if(YNG)return mae();if(MAZE)mae();YO[id]={...(YO[id]||{}),[P]:l.m.at};drawRooms();yoRef(id).set({[P]:l.m.at},{merge:true}).catch(e=>{if(!YL[id])yoMiru(id).then(()=>{if(YNG)mae()})})}
document.addEventListener('visibilitychange',markRead);
function openSheet(id){sheetId=id;$('sakiL').classList.add('hide');fillSheet();$('sheet').classList.remove('hide');$('sheet').scrollTop=0;fukaku()}
function closeSheet(){sheetId=null;$('sheet').classList.add('hide')}
const NIN=()=>KANA?'にん':'人';
function fillSheet(){const x=MSGS.find(v=>v.id===sheetId);if(!x||x.m.del)return closeSheet();const me=x.m.from===P,c=me?readers(x.m,x.id):{yes:[],no:[],all:[]},A=c.all.length;$('sheetT').textContent=me?(KANA?'だれが よんだか':'だれが読んだか'):(KANA?'この ぶん':'この文');$('sheetmsg').textContent=KANA&&KT[x.m.text]?KT[x.m.text]:SUTA.yomu(x.m.text)?mijika(x.m.text):x.m.text;
  $('yomiB').classList.toggle('hide',!me);$('kesu').classList.toggle('hide',!me);$('kaeriB').classList.toggle('hide',me);$('koeB').classList.toggle('hide',!koe);
  if($('kesu').dataset.id!==x.id){$('kesu').dataset.id=x.id;$('kesu').textContent=KANA?'この ぶんを けす':'この文を消す'}
  const pn=(ROOMS[room]||{}).pin;$('tome').textContent=pn&&pn.m===x.id?(KANA?'うえから はずす':'上に留めたのを外す'):KANA?'うえに とめる':'この文を上に留める';
  if(!me)return;const nas=new Set(((NAS[room]||{}).a)||[]),kaz={};c.all.forEach(v=>{if(v.hen){const k=v.hen[1]==='bun'?(KANA?'ほかの へんじ':'ほかの返事'):v.hen[0];kaz[k]=(kaz[k]||0)+1}});
  $('kazu').textContent=A<2?(c.yes.length?(KANA?'よみました':'読みました'):(KANA?'まだ よんで いません':'まだ読んでいません')):A+(KANA?'にんの うち ':'人のうち、')+c.yes.length+(KANA?'にんが よみました':'人が読みました');
  $('kazu2').textContent='';if(A>1)Object.entries(kaz).sort((a,b)=>b[1]-a[1]).forEach(([k,n])=>$('kazu2').append(el('span','ku fuda',k+' '+n+NIN()),' '));
  const gyo=v=>{const d=el('div','nm'),n=el('span','',v.name);if(!KANA&&yomiP(v.p))n.append(el('small','yo',yomiP(v.p)));d.append(n);if(v.hen)d.append(el('span','ryo '+v.hen[1],v.hen[0]));else if(!v.read&&nas.has(NAME[v.p]))d.append(el('span','ryo oku',KANA?'おとなし':'音が出ない'));return d};
  const put=(id,a)=>{const T=$(id);T.textContent='';T.classList.toggle('hide',!a.length);if(A<=CHIISAI){a.forEach(v=>T.append(gyo(v)));return}const k=new Map();a.forEach(v=>{const q=ORG.people.find(z=>z.p===v.p),d=q&&ORG.depts.find(z=>z.id===dl(q)[0]),n=d?d.name:KANA?'ほか':'そのほか';k.set(n,[...(k.get(n)||[]),v])});k.forEach((l,n)=>{const d=el('div','nm kumi');const s=el('span');l.forEach((v,i)=>s.append(el('span','ku',myoji(v.p)+(nas.has(NAME[v.p])&&!v.read?(KANA?'（おとなし）':'（音なし）'):'')+(i<l.length-1?'、':'')),' '));d.append(el('b','',(KANA&&GK[n]||n)+' '+l.length+NIN()),s);T.append(d)})};
  const ju=v=>!v.hen?3:v.hen[1]==='dame'?0:v.hen[1]==='oku'?1:2,kom=c.all.filter(v=>v.hen&&/dame|oku/.test(v.hen[1])).sort((p,q)=>ju(p)-ju(q)),nk=c.yes.filter(v=>!kom.includes(v)).sort((p,q)=>ju(p)-ju(q)),hi=(i,a)=>$(i).classList.toggle('hide',!a.length);
  $('komT').textContent=KANA?'みて ほしい へんじ':'気をつける返事';hi('komT',kom);{const T=$('komL');T.textContent='';hi('komL',kom);kom.forEach(v=>T.append(gyo(v)))}
  const no=c.no.filter(v=>!kom.includes(v));$('noT').textContent=(KANA?'まだの ひと ':'未読の人 ')+no.length+NIN();hi('noT',no);put('noL',no);$('yesT').textContent=(KANA?'よんだ ひと ':'読んだ人 ')+nk.length+NIN();hi('yesT',nk);put('yesL',nk);
  const fu=Date.now()-tms(x.m.at)<864e5;$('mou').classList.toggle('hide',!no.length||!fu);if(x.id!==MOUI){MOUI=x.id;$('mou').disabled=false;$('mou').textContent=KANA?'まだの ひとを もういちど ならす':'未読の人を もう一度鳴らす'}}
$('kaeriB').onclick=()=>{const id=sheetId;modoru();KAERI=id;kaeriD();setTimeout(()=>$('txt').focus(),80)};$('koeB').onclick=()=>{const x=MSGS.find(v=>v.id===sheetId);if(x)yomu(x.m.text)};
$('sakiB').onclick=()=>{const x=MSGS.find(v=>v.id===sheetId),T=$('sakiL');T.textContent='';T.classList.remove('hide');Object.entries(ROOMS).filter(([id])=>id!==room).forEach(([id,r])=>{const b=el('button','pr');b.append(el('span','',roomName(r)),el('span','ya','›'));b.onclick=()=>{DR.set(id,x.m.text.replace(/^（写真）/,''));closeSheet();if(FU>0){TOBI=1;history.back()}openRoom(id)};T.append(b)});T.scrollIntoView({block:'nearest'})};
let KAERI=null;function kaeriD(){const x=KAERI&&MSGS.find(v=>v.id===KAERI);$('kaeri').classList.toggle('hide',!x);if(x)$('kaeriT').textContent=(x.m.from===P?'自分':myoji(x.m.from)+'さん')+'「'+mijika(x.m.text)+'」'+(KANA?'へ':'への返事')}$('kaeriX').onclick=()=>{KAERI=null;kaeriD()};
let NAS={};try{NAS=JSON.parse(LS.get('nas')||'{}')}catch(e){}
async function narasu0(id){isogi();if(NAS[id]&&Date.now()-NAS[id].t<216e5)return;try{const q=await fetch(self.NOTIFY_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'talkPush',args:[id,'-',await firebase.auth().currentUser.getIdToken(),'mi']})}),j=await q.json();if(j&&j.ok&&j.result&&j.result.nashi){NAS[id]={t:Date.now(),a:j.result.nashi};LS.set('nas',JSON.stringify(NAS));if(room===id)isogi()}}catch(e){}}
let FU=0,TOBI=0;function fukaku(){FU++;history.pushState({f:FU},'')}
const deteru=x=>!$(x).classList.contains('hide');
function modoru(){if(FU>0)history.back();else uchi()}
function uchi(){for(const x of['miru','phbox','setsu'])if(deteru(x)){$(x).classList.add('hide');if(x==='phbox')PH=null;return}if(deteru('haji')&&LS.get('hajime')){$('haji').classList.add('hide');return}if(MAT){matX();fukaku();return}if(deteru('sheet'))closeSheet();else if(deteru('msheet'))$('msheet').classList.add('hide');else if(deteru('org'))orgTojiru();else if(deteru('talk'))heyaDeru()}
addEventListener('popstate',()=>{if(FU>0)FU--;if(TOBI){TOBI--;return}uchi()});
async function torikesu(id){if(YNG)return junbi('消すの');const x=MSGS.find(v=>v.id===id);if(!x||x.m.from!==P)return;const r=db.doc('rooms/'+room+'/messages/'+id),u={text:'',th:'',del:true};try{try{const b=db.batch();b.set(db.doc('rooms/'+room+'/kesu/'+id),{from:P,text:x.m.text,at:x.m.at,kat:firebase.firestore.FieldValue.serverTimestamp()});b.update(r,u);await b.commit()}catch(e){if(e&&e.code!=='permission-denied')throw e;await r.update(u)}$('err').textContent='';RQ.set(RQ.get().filter(y=>y.m!==id));okutta('')}catch(e){$('err').textContent=KANA?'けせませんでした。もういちど おしてください':'消せませんでした。電波のある所でもう一度押してください'}}
$('kesu').onclick=()=>{const b=$('kesu'),h=KANA?'あいての がめんからも けす':'相手の画面からも消す';if(b.textContent!==h){b.textContent=h;return}torikesu(b.dataset.id);modoru()};$('okx').onclick=()=>torikesu($('okx').dataset.id);
let MOUI=null;
$('mou').onclick=async()=>{const b=$('mou'),r=room,id=sheetId;b.disabled=true;b.textContent=KANA?'ならして います':'鳴らしています…';try{const q=await fetch(self.NOTIFY_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'talkPush',args:[r,id,await firebase.auth().currentUser.getIdToken(),'mou']})}),j=await q.json();if(!j.ok)throw 0;b.textContent=j.result>0?j.result+'台を鳴らしました':j.result<0?'さっき鳴らしました。5分あけてください':'鳴らせませんでした。電話してください'}catch(e){b.disabled=false;b.textContent='できませんでした。もう一度押す'}};
$('tome').onclick=async()=>{if(YNG){$('tome').textContent='留めるのは、まだ準備中です';return}const x=MSGS.find(v=>v.id===sheetId);if(!x)return;const r=ROOMS[room]||{},hazu=r.pin&&r.pin.m===x.id;try{await db.doc('rooms/'+room).update({pin:hazu?{m:'',t:''}:{m:x.id,t:mijika(x.m.text).slice(0,80)}});modoru()}catch(e){$('tome').textContent='できませんでした。電波のある所でもう一度'}};
function pinD(){const p=(ROOMS[room]||{}).pin,u=MSGS.filter(x=>/^【急ぎ】/.test(x.m.text||'')&&!x.m.del&&Date.now()-tms(x.m.at)<864e5).pop(),q=p&&p.m?p:u&&{m:u.id,t:mijika(u.m.text.slice(4)),i:1};$('pin').classList.toggle('hide',!q);if(!q)return;$('pin').classList.toggle('aka',!!q.i);$('pinK').textContent=q.i?(KANA?'いそぎ':'急ぎ'):KANA?'だいじ':'大事';$('pinT').textContent=q.t;$('pin').onclick=()=>{const e=document.getElementById('m_'+q.m);if(e)e.scrollIntoView({block:'center'});else{TOBU=q.m;KAZU+=400;if(MIRU)MIRU()}}}
$('sheetx').onclick=modoru;$('back').onclick=modoru;
const heyaDeru=()=>{matX();KAERI=null;$('bar').classList.remove('yomi');document.body.classList.remove('heya');okutta('');if(unsub)unsub();unsub=null;room=null;wait=0;closeSheet();$('msheet').classList.add('hide');$('talk').classList.add('hide');$('home').classList.remove('hide');$('title').textContent='kaline';scrollTo(0,0)};
const ATO={all(){try{return JSON.parse(LS.get('ato')||'{}')}catch(e){return{}}},set(r,v){const x=this.all();if(v)x[r]=1;else delete x[r];LS.set('ato',JSON.stringify(x))}};
const URA=async f=>{const c=await caches.open('tt-ura'),x=await c.match('/tt-ura');const l=f(x?await x.json():[]);await c.put('/tt-ura',new Response(JSON.stringify(l)))};
function uraoku(r,m,o,ph){if(self.JIMU)return;try{const u=firebase.auth().currentUser;URA(l=>[...l,{r,m,th:ph?ph.th:'',img:ph?ph.img:'',text:o.text,from:o.from,fromName:o.fromName,rt:u&&u.refreshToken||'',key:self.FIREBASE_CONFIG.apiKey,pj:self.FIREBASE_CONFIG.projectId,nu:self.NOTIFY_URL||'',re:o.re||'',shi:(ROOMS[r]||{}).kind==='g'&&SHIZUKA.test(o.text)}]).then(()=>navigator.serviceWorker.ready).then(s=>s.sync&&s.sync.register('tk-mada')).catch(()=>{})}catch(e){}}
const SHIZUKA=/^(了解しました|はい)$|^【スタンプ[^】]*】了解！$|^（.+さんを(入れました|外しました)）$|^（.+さんが抜けました）$/;
async function okuru(t,ph,heya,re,mid){if(!(heya||room)||!me||!me.name){$('err').textContent='まだつながっていません。少し待って、もう一度「送る」を押してください';return false}
  const r=heya||room,ref=mid?db.doc('rooms/'+r+'/messages/'+mid):db.collection('rooms/'+r+'/messages').doc(),o={text:t.slice(0,2000),from:P,fromName:me.name,at:firebase.firestore.FieldValue.serverTimestamp(),readBy:[P]};if(re&&!YNG)o.re=re;$('err').textContent='';
  const shizuka=(ROOMS[r]||{}).kind==='g'&&SHIZUKA.test(t);ATO.set(r,t==='あとで返事します');if(!shizuka)RQ.set([...RQ.get(),{r,m:ref.id,t:Date.now(),i:/^【急ぎ】/.test(t)?1:0}]);if(!navigator.onLine)uraoku(r,ref.id,o,ph);if(room===r){okutta(ref.id);if(!navigator.onLine)$('okT').textContent=KANA?'でんぱが もどると おくります':'電波が戻ると送ります'}
  try{if(ph){o.th=ph.th;await db.doc('rooms/'+r+'/photos/'+ref.id).set({from:P,img:ph.img,at:firebase.firestore.FieldValue.serverTimestamp()})}await ref.set(o).catch(e=>{if(o.re&&e&&e.code==='permission-denied'){delete o.re;return ref.set(o)}throw e});URA(l=>l.filter(y=>y.m!==ref.id)).catch(()=>{})}
  catch(e){const aru=await ref.get().then(d=>d.exists&&!d.metadata.hasPendingWrites).catch(()=>false);if(aru){ringNow();return true}RQ.set(RQ.get().filter(y=>y.m!==ref.id));okutta('');if(room===r)$('err').textContent=KANA?'おくれませんでした。もういちど おしてください':'送れませんでした。もう一度押してください';return false}
  ringNow();return true}
$('send').onclick=async()=>{let t=$('txt').value.trim();if(!t){$('txt').focus();return}if(ISO&&!/^【急ぎ】/.test(t))t='【急ぎ】'+t;ISO=false;isogi();const r=room;if(!me||!me.name){okuru(t);return}$('txt').value='';DR.set(r,'');nagasa();const re=KAERI;KAERI=null;kaeriD();
  if(!await okuru(t,null,r,re)){DR.set(r,t);if(room===r){$('txt').value=t;nagasa()}}};
const KT={'了解しました':'りょうかい しました','できません':'できません','着きました':'つきました','あとで返事します':'あとで へんじします','はい':'はい','確認して、折り返します':'かくにんして おりかえします','電話をください':'でんわを ください','今日、休みます':'きょう やすみます','10分ほど遅れます':'10ぷん おくれます','20分ほど遅れます':'20ぷん おくれます','30分ほど遅れます':'30ぷん おくれます','遅れます。時間はまだ分かりません':'おくれます。じかんは まだ わかりません','お客さんから電話がありました。折り返しをお願いします':'おきゃくさんから でんわが ありました','5分ほど遅れます':'5ふん おくれます','1時間ほど遅れます':'1じかん おくれます'};
const dareni=()=>{const r=ROOMS[room]||{},n=(r.members||[]).length-1;return r.kind==='g'?roomName(r)+(KANA?'の '+n+'にん':'の'+n+'人'):roomName(r)+'さん'};
const aite0=()=>{const x=(KAERI&&MSGS.find(v=>v.id===KAERI))||MSGS.filter(v=>v.m.from!==P&&!v.m.del&&!SHIZUKA.test(v.m.text)).pop();return x||null};
let MAT=null;function sugu(t,minna){if(!me||!me.name){okuru(t);return}kikuX();okutta('');$('err').textContent='';const x=aite0(),oo=!minna&&ookii(room)&&x&&navigator.onLine&&!YNG,lm=MSGS[MSGS.length-1],ni=lm&&lm.m.from===P&&lm.m.text===t&&Date.now()-tms(lm.m.at)<6e5||oo&&((HE[room]||{})[P]||{}).m===x.id&&HE[room][P].t===t;MAT={r:room,t,re:x&&x.id,oo};if(LS.get('sugu')==='1'&&!ni){okuruIma();return}
  $('matD').textContent=ni?(KANA?'さっき おくりました。もういちど おくりますか':'さっき送りました。もう一度送りますか'):oo?(KANA?myoji(x.m.from)+'さんだけに かえします':myoji(x.m.from)+'さんだけに返します'):dareni()+(KANA?'に おくりますか':'に送りますか');$('matR').textContent=x?(KANA?'この ぶんに：':'この文に：')+(mijika(x.m.text).length>10?mijika(x.m.text).slice(0,10)+'…':mijika(x.m.text)):'';{const su=SUTA.yomu(t);if(su)$('matT').innerHTML=SUTA.svg(su.id,su.k);else $('matT').textContent=KANA?KT[t]||t:t}$('matW').classList.toggle('hide',!/^(できません|今日、休みます|遅れます)/.test(t)&&!/遅れます$/.test(t));$('mat').classList.remove('hide');$('bar').classList.add('kiite')}
function matX(){MAT=null;$('mat').classList.add('hide');$('bar').classList.remove('kiite')}
async function okuruIma(){const m=MAT;if(!m)return;matX();KAERI=null;kaeriD();if(!m.oo)return okuru(m.t,null,m.r,m.re);
  ATO.set(m.r,m.t==='あとで返事します');const mae=HE[m.r]||{};HE[m.r]={...mae,[P]:{m:m.re,t:m.t}};drawMsgs();okutta('hen');try{await heRef(m.r).set({[P]:{m:m.re,t:m.t,at:firebase.firestore.FieldValue.serverTimestamp()}},{merge:true});if(!TEIKEI.test(m.t)){RQ.set([...RQ.get(),{r:m.r,m:m.re,t:Date.now(),h:1}]);ringNow()}}catch(e){HE[m.r]=mae;okuru(m.t,null,m.r,m.re)}}
$('matNo').onclick=matX;$('matOk').onclick=()=>{MATE=Date.now()+500;okuruIma()};
let MATE=0;['pointerdown','mousedown','touchstart','click'].forEach(n=>$('bar').addEventListener(n,e=>{if(Date.now()<MATE){e.stopPropagation();e.preventDefault()}},{capture:true,passive:false}));
$('matW').onclick=()=>{const m=MAT;if(!m)return;matX();KAERI=m.re;kaeriD();$('txt').value=(KANA?m.t:m.t)+'。';DR.set(room,$('txt').value);nagasa();$('txt').focus()};
function erabu(dai,a,b2){matX();$('kikuT').textContent=dai;const put=(T,a)=>{T.textContent='';a.forEach(([n,t,k])=>{const b=el('button','btn sub',KANA?(k||KT[t]||n):n);b.onclick=typeof t==='function'?t:()=>sugu(t);T.append(b)})};put($('kikuE'),a);put($('kikuS'),b2||[]);$('kikuH').classList.toggle('hide',!b2);kikuO()}
const kikuO=()=>{okutta('');$('err').textContent='';$('kiku').classList.remove('hide');$('bar').classList.add('kiite')};
const OKURE=()=>erabu(KANA?'なんぷん おくれますか':'どのくらい遅れますか',[['5分','5分ほど遅れます','5ふん'],['10分','10分ほど遅れます','10ぷん'],['20分','20分ほど遅れます','20ぷん'],['30分','30分ほど遅れます','30ぷん'],['1時間','1時間ほど遅れます','1じかん'],['分からない','遅れます。時間はまだ分かりません','わからない']]);
document.querySelectorAll('#haya button').forEach(b=>b.onclick=()=>{const k=b.dataset.m;if(k==='okure')OKURE();
  else if(k==='hoka')erabu(KANA?'ほかの へんじ':'ほかの返事',[['はい','はい','はい'],['電話ください','電話をください','でんわ ください'],['折り返します','確認して、折り返します','おりかえします'],['今日 休みます','今日、休みます','きょう やすむ'],['お客さんから電話あり','お客さんから電話がありました。折り返しをお願いします','おきゃくさんから でんわ']],[...self.JIMU?[]:[[ISO?'急ぎをやめる':'急ぎで書く',()=>{ISO=!ISO;isogi();kikuX();$('txt').focus()},ISO?'いそぎを やめる':'いそぎで かく']],[ATO.all()[room]?'あとで見る印を外す':'あとで見る印',()=>{ATO.set(room,!ATO.all()[room]);kikuX();drawRooms();if(ATO.all()[room])$('err').textContent=KANA?'いちらんの うえに だします':'一覧の上に「返事がまだ」と出します'},'じぶんの しるし']]);else sugu(b.dataset.t)});
let ISO=false;const yoruka=()=>{if(MAZE)return false;const n=new Date().getHours();return n<5||n>=22};function isogi(){$('txt').placeholder=KANA?'かく':'書く';$('bar').classList.toggle('iso',ISO);const y=yoruka(),r=ROOMS[room]||{},na=((NAS[room]||{}).a||[]).filter(n=>(r.members||[]).some(p=>p!==P&&NAME[p]===n)),nT=na.length>3?na.length+(KANA?'にんの すまほ':'人のスマホ'):na.map(n=>n.split(/[\s　]/)[0]+'さん').join('・');
  $('isoB').classList.toggle('hide',!ISO&&!y&&!na.length);$('isoT').textContent=ISO?(KANA?'いそぎ：よるも やすみも なります':'急ぎ：夜や休みでも鳴ります'):na.length?(KANA?nT+'は おとが でません':nT+'は音が出ません'):KANA?'よるは おとなしで とどきます':'夜は、音なしで届きます';$('isoX').classList.toggle('hide',!ISO&&!y);$('isoX').textContent=KANA?(ISO?'やめる':'いそぎに する'):ISO?'やめる':'急ぎにする'}$('isoX').onclick=()=>{ISO=!ISO;isogi();$('txt').focus()};
$('txt').onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('send').click()}};
const kikuX=()=>{$('kiku').classList.add('hide');$('bar').classList.remove('kiite')};$('kikuNo').onclick=kikuX;
let okT=0;function okutta(id){clearTimeout(okT);$('ok').classList.toggle('hide',!id);$('okx').classList.toggle('hide',!id||id==='hen');if(id){$('okx').dataset.id=id;$('okT').textContent=KANA?'おくれました':'送れました';okT=setTimeout(()=>$('ok').classList.add('hide'),12000)}}
const chiisaku=(im,w,q)=>{const k=Math.min(1,w/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)};
let PH=null;$('cam').onclick=()=>YNG?junbi('写真'):$('file').click();
$('file').onchange=async()=>{const F=[...$('file').files],f=F[0];$('file').value='';if(!f)return;if(F.length>1)return nanmai(F);$('err').textContent='';try{const im=await createImageBitmap(f);let img='',w=1280,q=.72;do{img=chiisaku(im,w,q);w*=.8;q-=.06}while(img.length>640000&&w>400);let th=chiisaku(im,320,.6);if(th.length>38000)th=chiisaku(im,220,.5);PH={img,th};$('phimg').src=img;$('phtx').value='';$('phT').textContent=dareni()+(KANA?'に おくる しゃしん':'へ送る写真');$('phbox').classList.remove('hide');fukaku()}catch(e){$('err').textContent='この写真は開けませんでした。別の写真を選んでください'}};
$('phok').onclick=async()=>{if(!PH||$('phok').disabled)return;$('phok').disabled=true;const p=PH,x=$('phtx').value.trim();modoru();SOKO_=true;await okuru('（写真）'+x,p);$('phok').disabled=false};$('phno').onclick=modoru;
function shashin(id,th){$('mirui').src=th;$('miru').classList.remove('hide');fukaku();const u=db.doc('rooms/'+room+'/photos/'+id).get().then(d=>{const v=d.exists&&d.data().img;if(v&&/^data:image\/jpeg;base64,/.test(v))$('mirui').src=v}).catch(()=>{})}
$('mirux').onclick=modoru;
const RQ={get(){try{return JSON.parse(LS.get('ring')||'[]')}catch(e){return[]}},set(a){LS.set('ring',JSON.stringify(a.slice(-30)))}};
let ringing=0;
async function ringNow(){if(ringing||!navigator.onLine)return;ringing=1;try{for(const x of RQ.get()){if(Date.now()-x.t>864e5){RQ.set(RQ.get().filter(y=>y.m!==x.m));continue}
    const r=await fetch(self.NOTIFY_URL,{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'talkPush',args:[x.r,x.m,await firebase.auth().currentUser.getIdToken(),x.h?'hen':'na']})});
    const j=await r.json();if(j&&j.ok){RQ.set(RQ.get().filter(y=>y.m!==x.m));if(room===x.r&&!x.h){const na=(j.result&&j.result.nashi)||[],o=!$('ok').classList.contains('hide'),yo=yoruka()&&!x.i;if(j.result&&j.result.nashi&&j.result.nashi.length){NAS[x.r]={t:Date.now(),a:[...new Set([...((NAS[x.r]||{}).a||[]),...j.result.nashi])]};LS.set('nas',JSON.stringify(NAS))}
      const nT=na.length<=3?na.map(n=>n.split(/[\s　]/)[0]+'さん').join('・'):na.length+NIN(),t=na.length?(KANA?'おくれました。'+nT+'は おとが でません':'送れました。'+nT+'は音が出ません'):x.i?(KANA?'いそぎで ならしました':'急ぎで鳴らしました'):yo?(KANA?'おくれました（よるなので おとなし）':'送れました（夜なので音なし）'):KANA?'おくれました':'送れました';if(o)$('okT').textContent=t;else if(na.length)$('err').textContent=t}}else break}}catch(e){}finally{ringing=0}
  if(RQ.get().length)setTimeout(ringNow,15000)}
addEventListener('online',ringNow);
let KUMI=0,ORG={depts:[],people:[]},NAME={},PICK=new Set(),DEPT=null,OPEN=new Set(),ADD=null,wait=0,mk=0;
const nameOf=p=>p===P?(KANA?'じぶん':'自分'):KANA&&yomiP(p)||NAME[p]||'名前なし',GK={'エリア長':'えりあちょう','配送 全員':'はいそう ぜんいん','本社':'ほんしゃ','滝野':'たきの','三田':'さんだ','姫路':'ひめじ'};
function roomName(r){if(!r)return'トーク';if(r.kind==='d')return nameOf((r.members||[]).find(p=>p!==P));return KANA&&GK[r.name]||r.name||'トーク'}
function head(){const r=ROOMS[room];$('title').textContent=matchMedia('(min-width:1000px)').matches?'kaline':roomName(r);$('hn').textContent=roomName(r);$('hy').textContent=r&&r.kind==='d'&&!KANA?yomiP((r.members||[]).find(p=>p!==P)):'';$('talk').classList.toggle('grp',!!r&&r.kind==='g');$('send').textContent=r&&r.kind==='g'?(r.members.length-1)+(KANA?'にんへ おくる':'人へ送る'):(KANA?'おくる':'送る');$('mem').innerHTML=GUMI.replace('28','24').replace('28','24');$('mem').append(((r&&r.members)||[]).length+NIN());$('mem').setAttribute('aria-label','入っている人を見る');pinD();$('mem').classList.toggle('hide',!r||r.kind==='d')}
const dl=x=>[].concat(x.d||[]);
const under=id=>{const ids=[id];for(let i=0;i<ids.length;i++)ORG.depts.filter(d=>d.up===ids[i]&&!ids.includes(d.id)).forEach(d=>ids.push(d.id));return [...new Set(ORG.people.filter(x=>dl(x).some(i=>ids.includes(i))).map(x=>x.p))]};
const canPick=p=>p!==P&&!(ADD&&ROOMS[ADD]&&ROOMS[ADD].members.includes(p));
function openOrg(add){ADD=add||null;KUMI=add?1:0;PICK=new Set();DEPT=null;$('orgq').value='';$('gn').value='';mk=0;OPEN=new Set(ORG.depts.filter(d=>!d.up).map(d=>d.id));
  $('home').classList.add('hide');$('talk').classList.add('hide');$('org').classList.remove('hide');fukaku();document.body.classList.remove('heya');$('title').textContent=add?'人を足す':'だれと話す';drawOrg();scrollTo(0,0)}
function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e}
function person(x){const b=el('button','pr'+(PICK.has(x.p)?' on':''));if(KUMI)b.append(el('i','',PICK.has(x.p)?'✓':''));b.append((()=>{const n=el('span','',KANA?yomi(x)||x.name:x.name);if(!KANA&&yomi(x))n.append(el('small','yo',yomi(x)));return n})());const me=x.p===P,inn=!me&&!canPick(x.p);if(me||inn||x.role)b.append(el('small','',me?(KANA?'じぶん':'自分'):inn?(KANA?'はいって います':'もう入っています'):KANA?({'部長':'ぶちょう'}[x.role]||x.role):x.role));
  if(KUMI)b.setAttribute('aria-pressed',PICK.has(x.p));else if(!me)b.append(el('span','ya','›'));if(!canPick(x.p))b.disabled=true;else b.onclick=()=>{if(!KUMI){PICK=new Set([x.p]);hajimeru();return}PICK.has(x.p)?PICK.delete(x.p):PICK.add(x.p);DEPT=null;mk=0;drawOrg()};return b}
function dept(d){const box=el('div','dp'),h=el('div','dh'),ps=under(d.id),can=ps.filter(canPick),all=can.length&&can.every(p=>PICK.has(p)),o=OPEN.has(d.id);
  const n=el('button','nm1',(o?'▼ ':'▶ ')+(KANA&&GK[d.name]||d.name)+'（'+ps.length+(KANA?'にん':'人')+'）');n.setAttribute('aria-expanded',o);n.onclick=()=>{o?OPEN.delete(d.id):OPEN.add(d.id);drawOrg()};
  const a=el('button','al'+(all?' on':''),all?(KANA?'✓ ぜんいん':'✓ 全員'):KANA?'ぜんいん':'全員を選ぶ');a.disabled=!can.length;a.onclick=()=>{can.forEach(p=>all?PICK.delete(p):PICK.add(p));DEPT=!all&&PICK.size===can.length?d.id:null;mk=0;drawOrg()};
  h.append(n);if(KUMI)h.append(a);box.append(h);if(o){ORG.people.filter(x=>dl(x).includes(d.id)).forEach(x=>box.append(person(x)));ORG.depts.filter(x=>x.up===d.id).forEach(x=>box.append(dept(x)))}return box}
const KUMIB=el('button','btn sub');
const kana=t=>t.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)),yomi=x=>kana(x.yomi||''),yomiP=p=>{const x=ORG.people.find(v=>v.p===p&&v.yomi)||(ZEN?ZEN.people:[]).find(v=>v.p===p);return x?yomi(x):''};
// 相手を選ぶ＝組織図（2026-12-24 立案者：勝江さん）。社長 → 部長・工場長 → エリア長 → コース名 → きょうの担当。org/zen が無い間と、グループを作る時は、前の形のまま
let ZEN=null,ZB=LS.get('zb')||'hai',ZE=LS.get('ze')||'';
const zFU=t=>FU2(t).replace(/[對対]/g,'対').replace(/[﨑崎]/g,'崎').replace(/[髙高]/g,'高').replace(/[壄埜]/g,'埜').replace(/[廣広]/g,'広').replace(/[澤沢]/g,'沢');
const zKyou=()=>{const d=new Date();return(ZEN.kyou||{})[''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')]||{}};
const zBr=t=>{const f=document.createDocumentFragment();String(t).split(/(?=[（(])|(?<=[ァ-ヶー])(?=[一-龠])|(?<=[一-龠])(?=[ァ-ヶ])/).forEach(x=>f.append(el('span','kt',x)));return f}; // 折ってよい所だけで折る
const zNa=x=>KANA&&x.yomi?kana(x.yomi).split(' ')[0]:x.name;
/** 1人分の札。ue＝上の行（コース名か役）。まだ入れていない人は「まだ」と出して押せない */
function zFuda(x,ue,cls){const jb=x&&x.p&&x.p===P,b=el('button','zf'+(cls?' '+cls:'')+(x&&x.p?'':' mada')),t=el('span','zt');if(ue){const u=el('span','zu');u.append(zBr(ue));t.append(u)}
  if(x){const n=el('span','zn');n.append(...x.name.split(' ').flatMap((v,i)=>i?[' ',el('span','kt',v)]:[el('span','kt',v)]));if(KANA&&x.yomi)n.textContent=kana(x.yomi);else if(cls==='cho'&&x.p&&!jb)n.append(el('small','zs1',KANA?'と はなす':'さんと話す'));if(x.role&&!String(ue||'').includes(x.role))n.append(el('small','zy',x.role));t.append(n)}
  b.append(t);if(x)b.append(jb?el('span','zm',KANA?'じぶん':'自分'):x.p?el('span','ya','›'):el('span','zm','まだ'));
  if(!x||!x.p||jb)b.disabled=true;else b.onclick=()=>{PICK=new Set([x.p]);hajimeru()};if(x&&!x.p)b.setAttribute('aria-label',(ue?ue+' ':'')+x.name+'　まだkalineを入れていません');return b}
// エリア長は、エリア長の所に1回だけ（2026-12-24 19:08 勝江さん「これはエリア長のとこにあるやつだけでいい」）。コースを走る日も、代わりに入る日も、コースの並びには重ねない。走るコースはエリア長の札に出す
const ZY={'社長':'しゃちょう','部長':'ぶちょう','工場長':'こうじょうちょう','エリア長':'えりあちょう','班長':'はんちょう'},zCho=x=>x.role==='エリア長',zHashiru=(x,K)=>(ZEN.courses||[]).filter(c=>(K[c.id]||[]).includes(x.i)),zKyouC=(x,K)=>{const a=zHashiru(x,K).map(c=>KANA&&c.yomi?kana(c.yomi).split(' ')[0]:c.name);return a.length?(KANA?'きょうは ':'今日は')+a.join('・'):''};
function zCourse(c,K,L){const a0=(K[c.id]||[]).map(i=>ZEN.people.find(x=>x.i===i)).filter(Boolean),a=a0.filter(x=>!zCho(x)),n=KANA&&c.yomi?kana(c.yomi).split(' ')[0]:c.name;if(!a0.length)L.append(zFuda(null,n,'kara'));a.forEach(x=>L.append(zFuda(x,n)))}
function drawZen(T,q0){const K=zKyou(),D=ZEN.depts||[],C=ZEN.courses||[],H=ZEN.people||[],iru=x=>dl(x),na=id=>(D.find(d=>d.id===id)||{}).name||'',deru=c=>!c.hi||K[c.id];
  const list=(t,cls)=>{if(t)T.append(el('p','zh',t));const L=el('div','zl'+(cls?' '+cls:''));T.append(L);return L};
  const q=q0.normalize('NFKC').split(/\s+/).map(w=>zFU(w).replace(/([ぁ-ん一-龠])[a-z]+$/,'$1').replace(/(さん|こーす)$/,'')).filter(Boolean);
  if(q.length){const hit=[],ari=new Set(),au=a=>{const s=a.filter(Boolean).map(zFU);return q.every(w=>s.some(v=>v.includes(w)))};
    C.filter(deru).forEach(c=>{const d=D.find(z=>z.id===c.up)||{},a0=(K[c.id]||[]).map(i=>H.find(x=>x.i===i)).filter(Boolean),a=a0.filter(x=>!zCho(x)),o=[c.name,...String(c.yomi||'').split(' '),d.name,d.yomi];
      if(!a0.length&&au(o))hit.push([3,()=>zFuda(null,na(c.up)+'　'+c.name,'kara')]);a.forEach(x=>{if(au([...o,x.name.replace(' ',''),x.yomi,...String(x.k||'').split(' '),x.role,ZY[x.role]])){ari.add(x.i);hit.push([x.p?0:1,()=>zFuda(x,na(c.up)+'　'+c.name)])}})});
    H.filter(x=>!ari.has(x.i)).forEach(x=>{const ds=iru(x).map(i=>D.find(z=>z.id===i)).filter(Boolean),up=ds.map(d=>D.find(z=>z.id===d.up)).filter(Boolean);if(au([x.name.replace(' ',''),x.yomi,...String(x.k||'').split(' '),x.role,ZY[x.role],...[...ds,...up].flatMap(d=>[d.name,d.yomi]),...(zCho(x)?zHashiru(x,K).flatMap(c=>[c.name,...String(c.yomi||'').split(' ')]):[])]))hit.push([x.p?0:2,()=>zFuda(x,zCho(x)?ds[0].name+'のエリア長　'+zKyouC(x,K):[...new Set([...up,...ds].map(d=>d.name))].slice(-2).join('　')||x.role)])});
    const L=list('');hit.sort((a,b)=>a[0]-b[0]).forEach(h=>L.append(h[1]()));if(!hit.length)L.append(el('div','nm none',KANA?'みつかりません':'見つかりません'));setumei(T,hit.length);return}
  // 図（2026-12-24 19:03 勝江さんの並び）：社長 → 配送部・営業部・製造部（部長・工場長が横に並ぶ）、離して事務所 → エリア長4人 → そのエリアのコースと、きょうの担当
  const zu=el('div','zu0');T.append(zu);H.filter(x=>iru(x).includes('top')).forEach(x=>zu.append(zFuda(x,x.role,'top')));
  const chou=/^(部長|工場長)$/,kasira=(id,re)=>H.find(x=>iru(x).includes(id)&&re.test(x.role)),bu=D.filter(d=>!d.up);if(!bu.some(d=>d.id===ZB))ZB='hai';
  const dan=(a,ima,osu,cls,re)=>{const r=el('div','zd '+cls);a.forEach(d=>{const h=kasira(d.id,re),b=el('button',(d.id===ima?'on':'')+(d.id==='jimu'?' hanare':''));b.append(el('b','',KANA&&d.yomi?kana(d.yomi):d.name));if(h){if(cls==='bu')b.append(el('small','',KANA?({'部長':'ぶちょう','工場長':'こうじょうちょう'}[h.role]||h.role):h.role));const s=el('span','');if(KANA&&h.yomi)s.textContent=kana(h.yomi);else h.name.split(' ').forEach((v,i)=>s.append(i?' ':'',el('i','',v)));b.append(s)}b.setAttribute('aria-pressed',d.id===ima);b.setAttribute('aria-label',d.name+(h?' '+h.role+' '+h.name:''));b.onclick=()=>osu(d.id);r.append(b)});zu.append(r);return r};
  const osu=k=>id=>{if(k==='zb')ZB=id;else ZE=id;LS.set(k,id);drawOrg();const e=$('tree').querySelector('.zh');if(e&&e.getBoundingClientRect().top>innerHeight-160){const r=$('tree').querySelector(k==='ze'?'.zd.ei':'.zd.bu');scrollTo({top:scrollY+r.getBoundingClientRect().top-90,behavior:'smooth'})}}; // コースが下に隠れている時だけ、上へ寄せる
  dan(bu,ZB,osu('zb'),'bu',chou);const h=kasira(ZB,chou);if(h)zu.append(zFuda(h,h.role,'cho'));
  const ko=D.filter(d=>d.up===ZB&&(d.id!=='donichi'||C.some(c=>c.up===d.id&&deru(c))));let ima=ZB;
  if(ko.length){ima=ko.some(d=>d.id===ZE)?ZE:ko[0].id;if(ZB==='hai')zu.append(el('p','zl0',KANA?'えりあちょう':'エリア長'));dan(ko,ima,osu('ze'),'ei n'+ko.length,/^エリア長$/)}
  const cho=ima!==ZB&&kasira(ima,/^エリア長$/);if(cho){const b=zFuda(cho,cho.role,'cho'),k=zKyouC(cho,K);if(k)b.querySelector('.zt').append(el('small','zk',k));zu.append(b)}
  const zen=new Set(Object.values(K).flat()),so=ima===ZB?[ima]:[ima,...D.filter(d=>d.up===ima).map(d=>d.id)];
  so.forEach(id=>{const cs=C.filter(c=>c.up===id&&deru(c));const f=cs.filter(c=>!(K[c.id]||[]).length||(K[c.id]||[]).some(i=>{const x=H.find(y=>y.i===i);return x&&!zCho(x)}));if(f.length){const L=list(na(id)+(KANA?'の こーすと きょうの たんとう':'のコースと、今日の担当'));f.forEach(c=>zCourse(c,K,L))}});
  const hoka=H.filter(x=>so.some(i=>iru(x).includes(i))&&x!==h&&x!==cho&&!(C.some(c=>so.includes(c.up))&&zen.has(x.i)));if(hoka.length){const L=list(C.some(c=>so.includes(c.up))?(KANA?'ほかの ひと':'ほかの人'):na(ima)+(KANA?'の ひと':'の人'));hoka.sort((a,b)=>!!b.p-!!a.p).forEach(x=>L.append(zFuda(x,'')))}
  setumei(T,1)}
function setumei(T,n){if(n&&T.querySelector('.zf.mada:not(.kara)'))T.append(el('p','zs',KANA?'「まだ」の ひとは かりんを いれて いません':'「まだ」の人は、kalineをまだ入れていないので、送れません'))}
function drawOrg(){const q=$('orgq').value.replace(/\s/g,''),T=$('tree'),Z=ZEN&&!KUMI;T.textContent='';$('org').classList.toggle('zen',!!Z);
  if(Z)drawZen(T,$('orgq').value);else if(q){const box=el('div','dp');const hit=ORG.people.filter(x=>!(KUMI&&x.d==='jimu')&&x.name.replace(/\s/g,'').includes(q)||!(KUMI&&x.d==='jimu')&&yomi(x).includes(kana(q)));hit.forEach(x=>box.append(person(x)));if(!hit.length)box.append(el('div','nm none','見つかりません'));T.append(box)}
  else if(!ORG.people.length)T.append(el('div','nm none','名簿はまだ入っていません'));else ORG.depts.filter(d=>!d.up&&!(KUMI&&d.id==='jimu')).forEach(d=>T.append(dept(d)));
  T.append(KUMIB);
  const n=PICK.size;$('orgH').textContent=ADD?(KANA?'たす ひとを おします':'足す人の名前を押します。前の話は、その人には見えません'):KUMI?(KANA?'いれる ひとを ぜんぶ おします':'入れる人の名前を全部押します'):KANA?'なまえを おすと はなせます':'名前を押すと、すぐ話せます';KUMIB.classList.toggle('hide',!!KUMI||!!self.JIMU);KUMIB.textContent=KANA?'なんにんかで はなす':'何人かでグループを作る';$('orgbar').classList.toggle('hide',!KUMI&&!$('picked').dataset.e);$('orggo').classList.toggle('hide',!KUMI);
  $('picked').textContent=$('picked').dataset.e||(n?(KANA?'えらんだ ひと '+n+'にん：':'選んだ人 '+n+'人：')+[...PICK].map(nameOf).join('、'):KANA?'まだ えらんで いません':'まだ選んでいません');$('picked').dataset.e='';
  $('gname').classList.toggle('hide',!mk);const g=$('orggo');g.disabled=!n||(!ADD&&n<2);g.textContent=ADD?(KANA?'たす':n?n+'人を足す':'足す'):n<2?(KANA?'2にんから つくれます':'2人から作れます'):KANA?'つくる':mk?'この名前で作る':(n+1)+'人のグループを作る'}
KUMIB.onclick=()=>{KUMI=KUMI?0:1;PICK=new Set();DEPT=null;mk=0;drawOrg()};
$('toOrg').onclick=()=>openOrg();$('orgq').oninput=drawOrg;
$('orgback').onclick=modoru;const orgTojiru=()=>{$('org').classList.add('hide');if(ADD)openRoom(ADD);else{$('home').classList.remove('hide');$('title').textContent='kaline'}};
let busy=0;$('orggo').onclick=()=>hajimeru();async function hajimeru(){const a=[...PICK];if(!a.length||busy)return;
  if(!ADD&&a.length>1&&!mk){mk=1;const d=ORG.depts.find(x=>x.id===DEPT);$('gn').value=d?d.name:a.slice(0,3).map(nameOf).join('、')+(a.length>3?'ほか':'');drawOrg();return}
  busy=1;try{
    if(ADD){const id=ADD;const u={members:firebase.firestore.FieldValue.arrayUnion(...a)};a.forEach(p=>u['joined.'+p]=firebase.firestore.FieldValue.serverTimestamp());await db.doc('rooms/'+id).update(u);await okuru('（'+a.map(p=>NAME[p]||'').join('さん、')+'さんを入れました）',null,id);openRoom(id);if(FU>1){TOBI=1;history.back()}return}
    const g=a.length>1,ms=[P,...a].sort(),id=g?db.collection('rooms').doc().id:'d_'+ms.join('_');
    if(!ROOMS[id]){const r={kind:g?'g':'d',members:ms,by:P,at:firebase.firestore.FieldValue.serverTimestamp(),unread:{}};if(g){r.name=$('gn').value.trim().slice(0,40)||'グループ';if(DEPT)r.dept=DEPT}
      await db.doc('rooms/'+id).set(r);if(!ROOMS[id])ROOMS[id]=r;wait=1}
    openRoom(id)}catch(e){$('picked').dataset.e='できませんでした。電波のある所でもう一度押してください';drawOrg()}finally{busy=0}}
let HAZU=0;$('mhazu').onclick=()=>{HAZU=HAZU?0:1;drawMem()};
function drawMem(){const r=ROOMS[room];if(!r)return;$('mT').textContent=(KANA?'はいって いる ひと ':'入っている人 ')+r.members.length+NIN();$('mL').textContent='';
  const jun=p=>{const q=ORG.people.find(z=>z.p===p);return p===P?-1:q?ORG.depts.findIndex(z=>z.id===dl(q)[0]):99};let md=null;[...r.members].sort((a,b)=>jun(a)-jun(b)).forEach(p=>{const q=ORG.people.find(z=>z.p===p),dn=q&&(ORG.depts.find(z=>z.id===dl(q)[0])||{}).name||'';if(r.members.length>CHIISAI&&p!==P&&dn!==md){md=dn;$('mL').append(el('div','nm mid',KANA&&GK[dn]||dn))}const d=el('div','nm','');{const n=el('span','',p===P?nameOf(p)+'（'+(KANA?yomiP(p)||NAME[p]:NAME[p])+'）':nameOf(p));if(p!==P&&!KANA&&yomiP(p))n.append(el('small','yo',yomiP(p)));d.append(n)}if(HAZU&&r.by===P&&p!==P&&!r.dept){const b=el('button','','外す');b.onclick=()=>{if(b.textContent==='外す'){b.textContent='本当に外す';return}db.doc('rooms/'+room).update({members:firebase.firestore.FieldValue.arrayRemove(p)}).then(()=>{okuru('（'+(NAME[p]||'')+'さんを外しました）',null,room);drawMem()}).catch(()=>{b.textContent='できません'})};d.append(b)}$('mL').append(d)});
  $('mhazu').classList.toggle('hide',r.by!==P||!!r.dept);$('mhazu').textContent=HAZU?'外すのをやめる':'人を外す';$('madd').classList.toggle('hide',!!r.dept);$('mleave').classList.toggle('hide',!!r.dept);$('mleave').textContent='このグループを抜ける'}
$('mem').onclick=()=>{HAZU=0;drawMem();$('msheet').classList.remove('hide');fukaku()};$('mx').onclick=modoru;
$('madd').onclick=()=>{$('msheet').classList.add('hide');if(FU>0)FU--;openOrg(room);};
$('mleave').onclick=()=>{const b=$('mleave');if(b.textContent!=='本当に抜ける'){b.textContent='本当に抜ける';return}const id=room;$('msheet').classList.add('hide');heyaDeru();if(FU>0){const n=FU;FU=0;TOBI=1;history.go(-n)}okuru('（'+me.name+'さんが抜けました）',null,id).then(()=>db.doc('rooms/'+id).update({members:firebase.firestore.FieldValue.arrayRemove(P)})).catch(()=>{})};
let TOBU=null,SAG=0,FUKASA=500;const FU2=t=>kana(String(t).normalize('NFKC')).toLowerCase().replace(/\s/g,'');
const SF={r:'',k:'',p:0};
const kagiri=(k)=>{const n=new Date(),y=n.getFullYear(),m=n.getMonth(),d=n.getDate(),D=(a,b,c)=>+new Date(a,b,c),w=(n.getDay()+6)%7;let x;if(k==='今日')return[D(y,m,d),D(y,m,d+1)];if(/^(きのう|昨日)$/.test(k))return[D(y,m,d-1),D(y,m,d)];if(k==='先週')return[D(y,m,d-w-7),D(y,m,d-w)];if(k==='今月')return[D(y,m,1),D(y,m+1,1)];if(k==='先月')return[D(y,m-1,1),D(y,m,1)];
  if(x=k.match(/^(\d{1,2})(?:月|\/)(\d{1,2})日?$/)){const yy=D(y,x[1]-1,+x[2])>+n?y-1:y;return[D(yy,x[1]-1,+x[2]),D(yy,x[1]-1,+x[2]+1)]}if(x=k.match(/^(\d{1,2})月$/)){const yy=x[1]-1>m?y-1:y;return[D(yy,x[1]-1,1),D(yy,+x[1],1)]}return null};
const sagaIma=()=>JSON.stringify([$('q').value,SF]);function sagaD(){clearTimeout(SAG);const on=!!($('q').value.trim()||SF.r||SF.k||SF.p);FUKASA=500;$('rooms').classList.toggle('hide',on);$('hits').classList.toggle('hide',!on);$('qdl').classList.toggle('on',on||$('qdl').classList.contains('on')&&document.activeElement===$('q'));document.querySelectorAll('#qb button').forEach(b=>b.classList.toggle('on',SF.k===b.dataset.v));$('qp').classList.toggle('on',!!SF.p);const j=SF.k&&!/^[^\d]+$/.test(SF.k);$('qdB').textContent=j?SF.k:KANA?'ひにちを えらぶ':'日にちを選ぶ';$('qdB').classList.toggle('on',!!j);if(!on){$('hits').textContent='';return}$('hits').textContent=KANA?'さがして います':'探しています…';SAG=setTimeout(sagasu,300)}
$('q').oninput=sagaD;$('q').onfocus=()=>{$('qdl').classList.add('on');const s=$('qr'),v=s.value;s.textContent='';s.append(new Option(KANA?'だれでも':'だれとの話でも',''));Object.entries(ROOMS).forEach(([id,r])=>s.append(new Option(roomName(r),id)));s.value=v};$('qr').onchange=()=>{SF.r=$('qr').value;sagaD()};$('qp').onclick=()=>{SF.p=SF.p?0:1;sagaD()};$('qx').onclick=()=>{$('q').value='';SF.r=SF.k='';SF.p=0;$('qr').value='';sagaD();$('qdl').classList.remove('on')};
function iro(t){const s=el('small'),w=$('q').value.trim(),i=w?t.indexOf(w):-1;if(i<0)s.textContent=t;else s.append(t.slice(0,i),el('mark','',w),t.slice(i+w.length));return s}
const tlabel2=t=>{const d=new Date(t);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
document.querySelectorAll('#qb button').forEach(b=>b.onclick=()=>{SF.k=SF.k===b.dataset.v?'':b.dataset.v;sagaD()});$('qdB').onclick=()=>{try{$('qd').showPicker()}catch(e){$('qd').focus()}};$('qd').onchange=()=>{const v=$('qd').value.split('-').map(Number);if(v[1]){SF.k=v[1]+'/'+v[2];sagaD()}};
async function sagasu(){if(!db)return;const ima=sagaIma(),q0=FU2($('q').value),kq=kagiri($('q').value.normalize('NFKC').trim()),q=kq?'':q0,kk=[SF.k&&kagiri(SF.k),kq].filter(Boolean),H=[];let MADA=0;
  try{for(const id of Object.keys(ROOMS)){if(SF.r&&SF.r!==id)continue;const r=ROOMS[id],j=(r.joined||{})[P];if(q&&!SF.k&&!SF.p&&(FU2(roomName(r)).includes(q)||FU2(r.name||'').includes(q)||r.kind==='d'&&(FU2(NAME[(r.members||[]).find(p=>p!==P)]||'').includes(q)||FU2(yomiP((r.members||[]).find(p=>p!==P))).includes(q))))H.push({id,t:Infinity,r});
    let c=db.collection('rooms/'+id+'/messages');if(j)c=c.where('at','>=',j);const s=await c.orderBy('at','desc').limit(FUKASA).get();if(s.size>=FUKASA)MADA=1;let n=0;s.docs.forEach(d=>{n++;const m=d.data({serverTimestamps:'estimate'}),t=tms(m.at);if(!m.del&&(!SF.p||m.th)&&kk.every(k=>t>=k[0]&&t<k[1])&&(!q||FU2(m.text).includes(q)))H.push({id,r,m,mid:d.id,n,t})})}}catch(e){$('hits').textContent='探せませんでした。電波のある所でもう一度';return}
  if(sagaIma()!==ima)return;const T=$('hits');T.textContent='';H.sort((a,b)=>b.t-a.t).slice(0,60).forEach(h=>{const b=el('button','room'),x=el('span','rx'),na=el('span','rn'),nb=el('span','nb');nb.append(el('b','',roomName(h.r)));na.append(nb);if(h.m){const D=new Date(h.t),rt=el('span','rt');rt.append(el('time','',(D.getMonth()+1)+'/'+D.getDate()+' '+tlabel2(h.t)));na.append(rt)}
    if(h.m&&h.m.th&&/^data:image\/jpeg;base64,/.test(h.m.th)){const i=el('img','ko');i.alt='写真';i.src=h.m.th;b.append(i)}x.append(na,iro(h.m?(h.m.from===P?'自分：':h.r.kind==='g'?(h.m.fromName||'')+'：':'')+mijika(h.m.text):KANA?'ひらく':'この相手を開く'));b.append(x,el('span','ya','›'));b.onclick=()=>{if(h.m){TOBU=h.mid;SAKI=h.n+20}openRoom(h.id)};T.append(b)});
  if(!H.length)T.append(el('div','nm none',KANA?'みつかりません':'見つかりません'));if(MADA){const b=el('button','btn sub',KANA?'もっと まえも さがす':'もっと昔も探す');b.onclick=()=>{FUKASA+=2000;b.textContent='探しています…';sagasu()};T.append(b)}}
function ji(n){document.body.classList.toggle('dai',n===2);document.documentElement.style.setProperty('--ji',[1,1.18,1.4][n]||1);document.querySelectorAll('#jis button,#hji button').forEach(b=>b.classList.toggle('on',+b.dataset.n===n))}
const MOTO=new Map();
let KANA=0;function kotoba(n){KANA=n;document.body.classList.toggle('kana',!!n);document.querySelectorAll('[data-k]').forEach(e=>{const f=e.placeholder!==undefined&&e.tagName==='INPUT'?'placeholder':'textContent';if(!MOTO.has(e))MOTO.set(e,e[f]);e[f]=n?e.dataset.k:MOTO.get(e);if(n&&f==='textContent'&&/^(P|SMALL|DIV)$/.test(e.tagName)){e.textContent='';e.dataset.k.split(' ').forEach(w=>e.append(el('span','ku',w),' '))}});document.querySelectorAll('#haya button').forEach(b=>{if(!MOTO.has(b))MOTO.set(b,b.textContent);b.textContent=n?b.dataset.h:MOTO.get(b)});document.querySelectorAll('#kos button,#hko button').forEach(b=>b.classList.toggle('on',+b.dataset.n===n));isogi();bell();if(me)$('who').textContent=(n&&yomiP(P)||me.name||'')+(me.name?'さん':'');$('qdB').textContent=n?'ひにちを えらぶ':'日にちを選ぶ';if(typeof yasuD==='function')yasuD();drawRooms();if(!$('org').classList.contains('hide'))drawOrg();if(room){head();drawMsgs()}}
function kurai(n){document.documentElement.classList.toggle('yami',n===1);document.querySelectorAll('#yas button').forEach((b,i)=>b.classList.toggle('on',i===n))}
kurai(+(LS.get('yami')||0));document.querySelectorAll('#yas button').forEach((b,i)=>b.onclick=()=>{LS.set('yami',i);kurai(i)});setTimeout(()=>kotoba(+(LS.get('kana')||0)),0);document.querySelectorAll('#kos button,#hko button').forEach(b=>b.onclick=()=>{LS.set('kana',b.dataset.n);kotoba(+b.dataset.n)});
ji(+(LS.get('ji')||0));document.querySelectorAll('#jis button,#hji button').forEach(b=>b.onclick=()=>{LS.set('ji',b.dataset.n);ji(+b.dataset.n)});
if(P&&K&&!LS.get('hajime'))$('haji').classList.remove('hide');$('hajiOk').onclick=()=>{LS.set('hajime','1');$('haji').classList.add('hide')};
function erabi(q,k,f){const D=()=>document.querySelectorAll(q+' button').forEach((b,i)=>b.classList.toggle('on',i===+(LS.get(k)||0)));document.querySelectorAll(q+' button').forEach((b,i)=>b.onclick=()=>{LS.set(k,i);D();if(f)f()});D()}
erabi('#oks','sugu');erabi('#kks','kakusu',()=>drawRooms());
{const a=$('yoA'),b=$('yoB'),v=(LS.get('jikan')||'22-5').split('-'),p=()=>{const t=a.value+'-'+b.value;LS.set('jikan',t);try{caches.open('hs-conf').then(c=>c.put('/hs-jikan',new Response(t))).catch(()=>{})}catch(e){}};[19,20,21,22,23].forEach(h=>a.append(new Option(h+'時',h)));[4,5,6,7,8].forEach(h=>b.append(new Option(h+'時',h)));a.value=v[0];b.value=v[1];a.onchange=b.onchange=p}
async function yoru(v){if(!MAZE)try{const c=await caches.open('hs-conf');await c.put('/hs-yoru',new Response(v))}catch(e){}LS.set('yoru',v);$('yo1').classList.toggle('on',v!=='0');$('yo0').classList.toggle('on',v==='0')}
yoru(['0','1'].includes(LS.get('yoru'))?LS.get('yoru'):'d');$('yo0').onclick=()=>yoru('0');$('yo1').onclick=()=>yoru('1');
{const h=new Date(),k=h.getFullYear()*1e4+(h.getMonth()+1)*100+h.getDate(),n=String(LS.get('yasumibi')||'').split(',').filter(x=>+x>=k).sort()[0];if(n){const a=+n.slice(4,6),b=+n.slice(6);$('yasuH').textContent='シフトの次の休み：'+a+'月'+b+'日';$('yasuH').dataset.k='つぎの やすみ： '+a+'がつ'+b+'にち'}}
async function yasu(t){try{const c=await caches.open('hs-conf');await c.put('/hs-yasumi',new Response(String(t)))}catch(e){}LS.set('yasu',t);yasuD()}
function yasuD(){const on=+(LS.get('yasu')||0)>Date.now();$('yasu').classList.toggle('on',on);$('yasu').textContent=KANA?(on?'もとに もどす':'あしたの あさまで ならさない'):on?'鳴らしていません（押すと戻す）':'あしたの朝5時まで鳴らさない'}
$('yasu').onclick=()=>{const d=new Date();if(d.getHours()>=5)d.setDate(d.getDate()+1);d.setHours(5,0,0,0);yasu(+(LS.get('yasu')||0)>Date.now()?0:+d)};yasuD();
$('seto').onclick=()=>{$('setsu').classList.remove('hide');fukaku()};$('setx').onclick=modoru;
if(self.ResizeObserver)new ResizeObserver(()=>{if($('bar').classList.contains('yomi'))return;const s=soko();document.documentElement.style.setProperty('--bar',$('bar').offsetHeight+'px');if(s&&room)sokohe()}).observe($('bar'));
const IRO=()=>LS.get('suta')||'cha';
function sutaD(iro){matX();$('kikuT').textContent=iro?(KANA?'ねこの いろ':'猫の色'):(KANA?'すたんぷ':'スタンプ');$('kikuH').classList.add('hide');$('kikuS').textContent='';const T=$('kikuE');T.textContent='';const g=el('div','sutaG');
  (iro?SUTA.N.map(x=>x.k):SUTA.narabi()).forEach(i=>{const b=el('button');b.innerHTML=iro?SUTA.svg('ryokai',i).replace(/<text.*<\/text>/,'').replace('viewBox="-4 -4 248 250"','viewBox="20 -4 200 222"'):SUTA.svg(i,IRO());
    if(iro){const n=SUTA.N.find(x=>x.k===i).n;b.append(el('span','',n));b.setAttribute('aria-label',n);if(i===IRO())b.classList.add('on');b.onclick=()=>{LS.set('suta',i);sutaD()}}else b.onclick=()=>sugu(SUTA.bun(i,IRO()),1);g.append(b)});
  const c=el('button','btn sub sutaI',iro?(KANA?'すたんぷに もどる':'スタンプに戻る'):(KANA?'ねこの いろを かえる':'猫の色を変える'));c.onclick=()=>sutaD(!iro);T.append(g,c);kikuO();g.scrollTop=0}
$('sutaB').onclick=()=>sutaD();
const USHIRO={n:'(?=さん|くん|君|ちゃん|さま|様|部長|社長|班長)',c:'(?=コース|方面|営業所|便|トラック|回収)',w:''};
let KH=null,KHm=null;const hyo=()=>{const k=ORG&&ORG.kotoba;if(!k)return[];const t=typeof k==='string'?k:JSON.stringify(k);if(t!==KHm){KHm=t;try{KH=JSON.parse(t).sort((a,b)=>b[0].length-a[0].length).map(x=>[new RegExp((x[2]==='n'?'(?<![一-龥])':'')+x[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+USHIRO[x[2]],'g'),x[0],x[1],x[2]])}catch(e){KH=[]}}return KH};
const naosu=s=>{const a=[];hyo().forEach(([re,w,ok])=>{if(re.test(s)){re.lastIndex=0;s=s.replace(re,ok);a.push([w,ok])}re.lastIndex=0});return{s,a}};
const uchiNo=()=>{const a=new Set((ORG.people||[]).map(x=>x.name.split(/[\s　]/)[0]));hyo().forEach(x=>a.add(x[2]));return[...a].filter(x=>x.length>1)};
const ichiban=x=>{if(!x.isFinal||x.length<2)return x[0].transcript;const u=uchiNo();let b=x[0].transcript,m=-1;for(let i=0;i<x.length;i++){const t=x[i].transcript,n=u.filter(w=>t.includes(w)).length;if(n>m){m=n;b=t}}return b};
const KANSU={'〇':0,'零':0,'一':1,'二':2,'三':3,'四':4,'五':5,'六':6,'七':7,'八':8,'九':9},kazu=s=>s.replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/(プラス|マイナス)\s*([一二三四五六七八九]?)十([一二三四五六七八九]?)/g,(m,p,a,b)=>p+((a?KANSU[a]:1)*10+(b?KANSU[b]:0))).replace(/(プラス|マイナス)\s*([〇零一二三四五六七八九])/g,(m,p,a)=>p+KANSU[a]);
const kyouC=()=>{const n=new Date(),h=''+n.getFullYear()+String(n.getMonth()+1).padStart(2,'0')+String(n.getDate()).padStart(2,'0'),x=(LS.get('kyouC')||'').split(',').find(x=>x.startsWith(h+':'));return x?x.slice(9).split('.').filter(Boolean):[]};
const HIN=[[/^(おかず|お数|御数|お菜)$/,'おかず'],[/^(ライス|ごはん|ご飯|らいす)$/,'ライス'],[/^(味噌汁|みそ汁|みそしる)$/,'みそ汁']];
function zanBun(s){const t=kazu(s).replace(/＋|\+/g,'プラス').replace(/[−－](?=\s*\d)/g,'マイナス'),re=/([^\s、。,・]{1,14}?)?\s*(?:が|は|を|も|、|\s)?\s*(プラス|マイナス)\s*(\d{1,3})\s*(?:個|つ|食)?/g;
  if(!/(プラス|マイナス)\s*\d/.test(t))return null;const cm=/([^\s、。はがの]{1,8}?)(コース)/.exec(t.replace(/(うち|私|自分|今日|こっち)の?コース/g,'　')),b=[];let x,mae='';
  const u=t.replace(/(うち|私|自分|今日|こっち)の?コース(とか|は|が|の|、)*/g,'').replace(/えっと|えーと|あのー?|今日は|今日も|ですね|です|でした|になります|になってます|お願いします/g,'、').replace(cm?new RegExp(cm[0].replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(は|が|の|、)*'):/$^/,'、');
  while((x=re.exec(u))){let n=(x[1]||'').replace(/^(で|と|あと|それと|それから|、)+/,'').replace(/(が|は|を|も)$/,'');const h=HIN.find(h=>h[0].test(n));if(h)n=h[1];if(!n)n=mae;const g=x[2]==='プラス'?'＋':'−',i=b.findIndex(y=>y[0]===n);if(i>=0)b[i][1]=g+x[3];else b.push([n,g+x[3]]);mae=n}
  if(!b.length)return null;const nokori=u.replace(re,'').replace(/[、。\s]|で|と|あと|それと|それから/g,'');const c=cm?[cm[1]]:kyouC();
  return{t:(c.length===1?c[0]+'コース　':'')+b.map(y=>y[0]+y[1]).join('　')+(nokori.length>1?'　'+nokori:''),c}}
{const SR=window.SpeechRecognition||window.webkitSpeechRecognition,B=$('koeK');let nao=[],naoZ=[];const naoD=()=>{const a=[...naoZ,...nao].filter((x,i,l)=>l.findIndex(y=>y[0]===x[0])===i),e=$('naoB');e.classList.toggle('hide',!a.length);if(a.length)$('naoT').textContent=a.map(x=>x[0]+'→'+x[1]).join('、')};$('naoX').onclick=()=>{let v=$('txt').value;[...naoZ,...nao].forEach(x=>v=v.split(x[1]).join(x[0]));$('txt').value=v;naoZ=[];nao=[];naoD();DR.set(room,v)};$('send').addEventListener('click',()=>{naoZ=[];nao=[];naoD()});
let R=null,on=false,moto='',kita=false,hajime=0;
const namae=()=>{B.textContent=on?(KANA?'とめる':'止める'):(KANA?'こえで かく':'声で書く');B.classList.toggle('on',on);B.setAttribute('aria-pressed',on);$('txt').placeholder=on?(KANA?'はなして ください':'話してください'):(KANA?'かく':'書く')};
const tomeru=()=>{on=false;namae();const r=R;R=null;if(r){r.onresult=r.onend=r.onerror=null;try{r.stop()}catch(e){}}DR.set(room,$('txt').value);nagasa()};
const dame={'not-allowed':'マイクが許可されていません。スマホの設定でマイクを許可してください','service-not-allowed':'マイクが許可されていません。スマホの設定でマイクを許可してください',network:'電波が弱くて聞き取れません。電波のある所でもう一度',"audio-capture":'マイクが使えません。ほかのアプリがマイクを使っていないか見てください'};
const totonoeru=ro=>{if(room!==ro)return;const z=zanBun($('txt').value);if(!z)return;const put=v=>{$('txt').value=v;DR.set(ro,v);nagasa()};if(z.c.length>1)erabu(KANA?'どの こーすですか':'どのコースですか',z.c.map(c=>[c,()=>{kikuX();put(c+'コース　'+z.t)}]));else put(z.t);if(!z.c.length)$('err').textContent='今日のコースが分かりませんでした。コース名を足してください'};
const kiku=()=>{naoZ=[...naoZ,...nao];nao=[];const r=R=new SR();r.lang='ja-JP';r.interimResults=true;r.continuous=false;r.maxAlternatives=5;kita=false;moto=$('txt').value;const ro=room;
  r.onresult=e=>{if(room!==ro)return tomeru();let s='';for(const x of e.results)s+=ichiban(x);if(s)kita=true;const n=naosu(s.trim());nao=n.a;$('txt').value=(moto+(moto&&!/[\s。、！？]$/.test(moto)?'、':'')+n.s).slice(0,2000);naoD();nagasa()};
  r.onerror=e=>{const m=dame[e.error];if(m){tomeru();$('err').textContent=m}};
  r.onend=()=>{if(R!==r)return;DR.set(ro,$('txt').value);if(on&&kita&&room===ro&&Date.now()-hajime<12e4){try{kiku();return}catch(e){}}const nashi=!$('txt').value.trim();tomeru();totonoeru(ro);if(nashi)$('err').textContent=KANA?'きこえませんでした。もういちど おしてください':'聞こえませんでした。もう一度押してください'};
  r.start()};
if(!SR)B.classList.add('hide');else{namae();B.onclick=()=>{$('err').textContent='';if(on){tomeru();totonoeru(room);return}okutta('');try{speechSynthesis.cancel()}catch(e){}on=true;naoZ=[];nao=[];naoD();hajime=Date.now();namae();try{kiku()}catch(e){tomeru();$('err').textContent='声の入力を始められませんでした。もう一度押してください'}};
  $('send').addEventListener('click',()=>{if(on)tomeru()},true);$('back').addEventListener('click',()=>{if(on)tomeru()},true);document.addEventListener('visibilitychange',()=>{if(document.hidden&&on)tomeru()})}}
const chiiPH=async f=>{const im=await createImageBitmap(f);let img='',w=1280,q=.72;do{img=chiisaku(im,w,q);w*=.8;q-=.06}while(img.length>640000&&w>400);let th=chiisaku(im,320,.6);if(th.length>38000)th=chiisaku(im,220,.5);return{img,th}};
const kakunin=(d,t,f)=>erabu(d,[[KANA?'おくる':'送る',f]],null)||($('kikuE').prepend(el('b','okuruN',t)));
function nanmai(F){F=F.slice(0,20);const r=room;kakunin(dareni()+(KANA?'に おくりますか':'に送りますか'),'写真 '+F.length+'枚',async()=>{kikuX();let n=0;for(const f of F){okuriT('写真を送っています '+(++n)+'／'+F.length);try{await okuru('（写真）',await chiiPH(f),r)}catch(e){$('err').textContent=f.name+' は開けませんでした'}}okuriT('')})}
const okuriT=t=>{const e=$('okuri');e.textContent=t;e.classList.toggle('hide',!t)};
const FMAX=20,FZEN=100,FKAZU=30,MB=n=>n<1e6?Math.max(1,Math.round(n/1e3))+'KB':(n/1e6).toFixed(1)+'MB';
const mado=async(api,args)=>{const q=await fetch(self.NOTIFY_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api,args:[...args,await firebase.auth().currentUser.getIdToken()]})}),j=await q.json();if(j&&!j.ok)throw new Error('ファイルは、まだ準備中です');if(!j||!j.result||j.result.dame)throw new Error(j&&j.result&&j.result.dame||'');return j.result};
const b64=f=>new Promise((o,n)=>{const r=new FileReader();r.onload=()=>o(String(r.result).split(',')[1]||'');r.onerror=n;r.readAsDataURL(f)});
function fileOkuru(F,dir){F=[...F].filter(f=>f.size&&!/(^|\/)(\.|~\$|Thumbs\.db$|desktop\.ini$)/i.test(f.webkitRelativePath||f.name));const z=F.reduce((a,f)=>a+f.size,0),big=F.find(f=>f.size>FMAX*1e6);$('err').textContent='';
  if(!F.length){$('err').textContent='送れるファイルが入っていません';return}if(big){$('err').textContent=big.name+' は大きすぎます（1つ'+FMAX+'MBまで）';return}if(F.length>FKAZU||z>FZEN*1e6){$('err').textContent='多すぎます。'+FKAZU+'個、合わせて'+FZEN+'MBまでです';return}
  const r=room,na=dir?(F[0].webkitRelativePath||'').split('/')[0]||'フォルダー':F[0].name+(F.length>1?' ほか'+(F.length-1)+'個':''),t=(dir?'【フォルダー】':'【ファイル】')+na.slice(0,120)+'（'+(dir||F.length>1?F.length+'個・':'')+MB(z)+'）';
  kakunin(dareni()+(KANA?'に おくりますか':'に送りますか'),t.replace(/^【(.+?)】/,'$1　'),async()=>{kikuX();if(!navigator.onLine){$('err').textContent='電波がありません。電波のある所でもう一度';return}
    const id=db.collection('rooms/'+r+'/messages').doc().id;let n=0;try{for(const f of F){okuriT('送っています '+(++n)+'／'+F.length+'　'+f.name);const d=await b64(f);for(let k=0;;k++){try{await mado('talkFileOku',[r,id,n-1,dir?(f.webkitRelativePath||f.name).split('/').slice(1).join('／'):f.name,f.type,d]);break}catch(e){if(k>1||e.message)throw e}}}
      okuriT('');await okuru(t,null,r,null,id)}catch(e){okuriT('');if(room===r)$('err').textContent=e.message||'送れませんでした。電波のある所でもう一度'}})}
$('fileB').onclick=()=>{if(YNG)return junbi('ファイル');const a=[[KANA?'ふぁいる':'ファイル',()=>{kikuX();$('fs').click()}]];if('webkitdirectory'in document.createElement('input'))a.push([KANA?'ふぉるだー':'フォルダー',()=>{kikuX();$('fd').click()}]);erabu(KANA?'どちらを おくりますか':'どちらを送りますか',a)};
$('fs').onchange=()=>{const F=[...$('fs').files];$('fs').value='';if(F.length)fileOkuru(F)};$('fd').onchange=()=>{const F=[...$('fd').files];$('fd').value='';if(F.length)fileOkuru(F,1)};
const FRE=/^【(ファイル|フォルダー)】(.+)（([^（）]+)）$/;
function fileE(tx,b,id){const m=FRE.exec(b||'');if(!m)return false;const B=el('button','fairu');B.append(el('b','',m[2]),el('small','',m[1]+'　'+m[3]),el('span','hiraku',KANA?'ひらく':'開く'));B.onclick=()=>fileHiraku(id,B);tx.append(B);return true}
const orosu=async(r,id,x)=>{const j=await mado('talkFileToru',[r,id,x.i]),s=atob(j.d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);const a=document.createElement('a'),l=URL.createObjectURL(new Blob([u],{type:j.t||'application/octet-stream'}));a.href=l;a.download=x.n.split('／').pop();document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(l),6e4)};
async function fileHiraku(id,B){const r=room,h=B.querySelector('.hiraku');if(B.disabled)return;B.disabled=true;h.textContent=KANA?'まって ください':'取っています…';try{const {l}=await mado('talkFileToru',[r,id,-1]);if(!l.length)throw new Error('ファイルが見つかりません');if(l.length===1){await orosu(r,id,l[0]);h.textContent=KANA?'ほぞん しました':'スマホに保存しました'}
    else{h.textContent=l.length+'個';B.after(...l.map(x=>{const b=el('button','fairu ko1');b.append(el('b','',x.n),el('small','',MB(x.z)),el('span','hiraku',KANA?'ひらく':'開く'));b.onclick=async()=>{const s=b.querySelector('.hiraku');s.textContent='取っています…';try{await orosu(r,id,x);s.textContent='保存しました'}catch(e){s.textContent='できませんでした。もう一度押す'}};return b}));return}}
  catch(e){h.textContent=e.message||'できませんでした。もう一度押す'}B.disabled=false}
