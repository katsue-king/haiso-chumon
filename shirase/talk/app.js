// 配送手帳の中のトーク（2026-12-23 勝江さん「配送手帳を開いたら、その中で喋る形」）。shin-techou から分けた
// 開いた瞬間に前回の分を出し、届いた分で差し替える。本人かどうかは配送手帳が渡す印で見る（使う人は何も打たない）
// 同じ置き場所（katsue-king.github.io）にほかの手帳もあるので、スマホに残す物の名前は必ず「tk_」で始める
const $=id=>document.getElementById(id);
const LS={get(k){try{return localStorage.getItem('tk_'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('tk_'+k,v)}catch(e){}}};
// その人専用のリンク：#p=人の番号&k=長い鍵。# の後ろは置き場所のサーバーに送られない。読んだらすぐ画面の上から消す
const HP=new URLSearchParams(location.hash.slice(1));
if(HP.get('p')&&(HP.get('k')||'').length>=32){LS.set('p',HP.get('p'));LS.set('k',HP.get('k'));LS.set('b',/^https:\/\/script\.google\.com\//.test(HP.get('b')||'')?HP.get('b'):'');history.replaceState(null,'',location.pathname)}
addEventListener('hashchange',()=>{if(/[#&]k=/.test(location.hash))location.reload()}); // 開きっぱなしの画面で専用リンクを開いたとき
const P=LS.get('p'),K=LS.get('k');
function drawHome(h){$('who').textContent=h.name?h.name+'さん':''}
// 1) まずスマホに残っている前回の画面をすぐ出す（待たない）
try{const c=JSON.parse(LS.get('home')||'null');if(c&&P)drawHome(c)}catch(e){}
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller;let done=0;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')r.update().catch(()=>{})})}).catch(()=>{});
  // 新しい版が届いたら自分で開き直す（書きかけの文があるときは、送るか戻ったあと）
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||done)return;done=1;const go=()=>{if($('txt').value.trim()||!$('org').classList.contains('hide'))setTimeout(go,3000);else location.reload()};go()})}
if(navigator.clearAppBadge)navigator.clearAppBadge().catch(()=>{});
// 手帳にもどる先（勝江さんは部長のホーム、ほかの人は手帳のアプリ）
if(LS.get('b'))document.querySelector('a.back').href=LS.get('b');
let db=null,me=null,room=null,unsub=null;
let ROOMS={},MSGS=[],sheetId=null; // ROOMS：部屋ごとの入っている人（members）と名前（names）。だれが読んだかを名前で出すため
const js=u=>new Promise((ok,ng)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=ng;document.head.appendChild(s)});
let hajime=0;function go0(){if(hajime)return;hajime=1;$('retry').classList.add('hide');start().catch(()=>{hajime=0;if(!db){$('state').textContent='つながりません。電波のある所で「もう一度つなぐ」を押してください';$('retry').classList.remove('hide')}else no()})}
if(P&&K)go0();
else $('state').textContent='配送手帳の「トーク」のボタンから開いてください';
async function start(){
  const B='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  await js(B+'app-compat.js');await Promise.all([js(B+'auth-compat.js'),js(B+'firestore-compat.js')]);
  if(!firebase.apps.length)firebase.initializeApp(self.FIREBASE_CONFIG);
  if(!db){db=firebase.firestore();await db.enablePersistence({synchronizeTabs:true}).catch(()=>{})}
  let u=(await firebase.auth().signInAnonymously()).user;
  // 2) この端末を登録する（鍵が合わなければ、ここで断られて何も読めない）
  let dref=db.doc('devices/'+u.uid),d=await dref.get();
  // 同じスマホを前に別の人の手帳で使っていたときは、入り直してから登録する
  if(d.exists&&(d.data().p!==P||d.data().k!==K)){await firebase.auth().signOut();u=(await firebase.auth().signInAnonymously()).user;dref=db.doc('devices/'+u.uid);d=await dref.get()}
  if(!d.exists)await dref.set({p:P,k:K,at:firebase.firestore.FieldValue.serverTimestamp()});
  // 3) その人の今日の分をリアルタイムで受ける
  db.doc('people/'+P).onSnapshot(s=>{me=s.data()||{};const h={name:me.name};LS.set('home',JSON.stringify(h));drawHome(h);$('state').textContent=''},no);
  db.collection('rooms').where('members','array-contains',P).onSnapshot(q=>{
    ROOMS={};q.forEach(x=>{ROOMS[x.id]=x.data({serverTimestamps:'estimate'})});watchLast();drawRooms();if(pend&&ROOMS[pend])openRoom(pend);if(room){if(!ROOMS[room]&&!wait)heyaDeru();else{wait=0;head();drawMsgs()}}},no);
  db.doc('org/tree').onSnapshot(s=>{ORG=s.data()||{depts:[],people:[]};if(LS.get('yoru')===null){const j=(ORG.people||[]).find(x=>x.p===P);if(j&&![].concat(j.d||[]).includes('area')&&!/部長/.test(j.role||''))yoru(1)}NAME={};(ORG.people||[]).forEach(x=>NAME[x.p]=x.name);drawRooms();if(!$('org').classList.contains('hide'))drawOrg();if(room){head();drawMsgs()}},()=>{});
  bell();db.waitForPendingWrites().then(ringNow).catch(()=>{});
  const h=location.hash.match(/^#talk\/([A-Za-z0-9_-]+)/);if(h)openRoom(h[1]);
}
// トークの一覧。新しい順。読んでいない数と、最後の1行を出す。数は自分のスマホで数える（読んだ印が無いもの）
let LAST={},LU={};
function watchLast(){Object.keys(LU).forEach(id=>{if(!ROOMS[id]){LU[id]();delete LU[id];delete LAST[id]}});
  Object.keys(ROOMS).forEach(id=>{if(LU[id])return;const j=(ROOMS[id].joined||{})[P];let q=db.collection('rooms/'+id+'/messages');if(j)q=q.where('at','>=',j);
    LU[id]=q.orderBy('at','desc').limit(30).onSnapshot({includeMetadataChanges:true},s=>{const a=s.docs.map(d=>d.data({serverTimestamps:'estimate'}));
      LAST[id]={mada:s.docs.filter(d=>d.metadata&&d.metadata.hasPendingWrites&&d.data().from===P&&!d.data().del).length,n:a.filter(m=>m.from!==P&&!(m.readBy||[]).includes(P)).length,m:a[0]};drawRooms()},()=>{delete LU[id]})})}
const tms=t=>t&&t.toDate?+t.toDate():0;
function tlabel(t){if(!t)return'';const d=new Date(t),n=new Date();const k=new Date(n);k.setDate(n.getDate()-1);return d.toDateString()===n.toDateString()?d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'):d.toDateString()===k.toDateString()?'きのう':(d.getMonth()+1)+'/'+d.getDate()}
const mijika=t=>{const s=String(t||''),r=s.replace(/https?:\/\/[^\s　]+/g,' ').replace(/\s+/g,' ').trim();return r||(/https?:/.test(s)?'（リンク）':'')};
function drawRooms(){const T=$('rooms');T.textContent='';
  const a=Object.entries(ROOMS).map(([id,r])=>({id,r,l:LAST[id]||{},t:tms((LAST[id]&&LAST[id].m||{}).at)||tms(r.at)})).filter(x=>x.r.kind==='g'||x.l.m||!LAST[x.id]).sort((x,y)=>!!y.l.n-!!x.l.n||!!y.l.m-!!x.l.m||y.t-x.t);
  a.forEach(({id,r,l,t})=>{const g=r.kind==='g',n=roomName(r),b=el('button','room'+(l.n?' new':'')+(id===room?' ima':'')),x=el('span','rx'),na=el('span','rn');na.append(el('b','',n));const y0=g?'':yomiP((r.members||[]).find(p=>p!==P));if(y0)na.append(el('i','',y0));
    x.append(na,el('small','',l.m?(l.m.from===P?'自分：':g?(l.m.fromName||'')+'：':'')+(l.m.del?'取り消した文':mijika(l.m.text)):'まだ何もありません'));
    if(ATO.all()[id])x.append(el('span','mk',KANA?'あとで やる':'あとでやる'));if(l.mada&&!navigator.onLine){b.classList.add('mada');x.append(el('span','mk','まだ送れていません'))}else if(l.m&&l.m.from===P&&!l.m.del&&g){const k=(r.members||[]).filter(p=>p!==P&&!(l.m.readBy||[]).includes(p)).length;if(k)x.append(el('span','mk','まだ '+k+'人'))}
    const y=el('span','ry');const rt=el('span','rt');rt.append(el('time','',l.m?tlabel(t):''));if(l.n)rt.append(el('span','badge',l.n>=30?'30+':l.n));na.append(rt);if(/^【急ぎ】/.test((l.m||{}).text||'')&&l.n)b.classList.add('mada');b.append(el('span','ic'+(g?' g':''),g?'組':n.slice(0,1)),x,el('span','ya','›'));b.onclick=()=>openRoom(id);T.append(b)});
  if(!a.length)T.append(el('div','nm none','まだトークがありません'))}
// このスマホに知らせが出る形になっていないときだけ教える
function bell(){const x='Notification'in window&&Notification.permission==='granted';$('bell').classList.toggle('hide',x)}
function no(){$('state').textContent='開けませんでした。配送手帳の「トーク」のボタンから開き直してください'}
$('retry').onclick=()=>{if(db)location.reload();else go0()};
// 電波が無いとき、送った文がどうなるかを先に言う
function denpa(){$('off').classList.toggle('hide',navigator.onLine);if(db)drawRooms()}addEventListener('online',()=>{denpa();if(P&&K&&!hajime)go0()});addEventListener('offline',denpa);denpa();
let pend=null; // 知らせから開いたとき、部屋の一覧が届くまで待つ
function openRoom(id){if(!ROOMS[id]){pend=id;return}pend=null;const kara=!$('org').classList.contains('hide');if(room!==id){room=id;MSGS=[];KAZU=Math.max(80,SAKI);$('msgs').textContent=''}else if(SAKI>KAZU)KAZU=SAKI;SAKI=0;okutta('');kikuX();ISO=false;isogi();$('txt').value=DR.get(id);nagasa();$('err').textContent='';$('atara').classList.add('hide');if(!kara&&$('talk').classList.contains('hide'))fukaku();closeSheet();$('home').classList.add('hide');$('talk').classList.remove('hide');$('org').classList.add('hide');head();document.body.classList.add('heya');
  if(unsub)unsub();
  // あとから入った人は、入ったあとの分だけ読める（2026-12-22 勝江さん）
  const j=(ROOMS[id]&&ROOMS[id].joined||{})[P];let qy=db.collection('rooms/'+id+'/messages');if(j)qy=qy.where('at','>=',j);
  let hatsu=1;const kiku=()=>{if(unsub)unsub();unsub=qy.orderBy('at').limitToLast(KAZU).onSnapshot({includeMetadataChanges:true},q=>{const shita=soko(),last0=(MSGS[MSGS.length-1]||{}).id,top=MAE,h0=document.body.scrollHeight;MAE=0;MSGS=[];q.forEach(d=>MSGS.push({id:d.id,ref:d.ref,m:d.data({serverTimestamps:'estimate'}),wait:d.metadata&&d.metadata.hasPendingWrites}));
    $('mae').classList.toggle('hide',MSGS.length<KAZU);drawMsgs();const l=MSGS[MSGS.length-1]||{};if(top)scrollTo(0,scrollY+document.body.scrollHeight-h0);else if(TOBU){}else if(hatsu||l.id!==last0){if(hatsu||shita||(l.m&&l.m.from===P))sokohe();else $('atara').classList.remove('hide')}hatsu=0;markRead()},no)};MIRU=kiku;kiku()}
// 前のトーク・いちばん下・新しい文
let KAZU=80,MAE=0,MIRU=null,SAKI=0;const soko=()=>innerHeight+scrollY>=document.body.scrollHeight-140,sokohe=()=>{scrollTo(0,document.body.scrollHeight);$('atara').classList.add('hide')};
$('mae').onclick=()=>{MAE=1;KAZU+=80;if(MIRU)MIRU()};$('atara').onclick=sokohe;addEventListener('scroll',()=>{if(soko())$('atara').classList.add('hide')},{passive:true});
// 書きかけの文は部屋ごとに取っておく（ほかの人の部屋へ持ちこまない）
const DR={all(){try{return JSON.parse(LS.get('kaki')||'{}')}catch(e){return{}}},get(id){return this.all()[id]||''},set(id,t){const a=this.all();if(t)a[id]=t;else delete a[id];LS.set('kaki',JSON.stringify(a))}};
function nagasa(){const n=$('txt').value.length;$('nokori').textContent=n>1800?'あと '+(2000-n)+'字':'';$('txt').style.height='auto';$('txt').style.height=Math.min(170,Math.max(56,$('txt').scrollHeight))+'px'}
$('txt').oninput=()=>{if(room)DR.set(room,$('txt').value);$('err').textContent='';nagasa()};
// 読んだ人・まだの人（送った本人は数えない）
const HEN=t=>/^了解しました$|^はい$/.test(t)?['了解','']:/^できません$/.test(t)?['できません','dame']:/遅れます/.test(t)?[(t.match(/^\d+分/)||['遅れ'])[0]+(/^\d/.test(t)?'遅れ':''),'oku']:/^あとで返事します$/.test(t)?['あとで','oku']:['返事あり',''];
function hen(p,at){const z=MSGS.filter(v=>v.m.from===p&&!v.m.del&&tms(v.m.at)>at);return z.length?HEN(z[z.length-1].m.text):null}
function readers(m){const r=ROOMS[room]||{},nm=r.names||{},rb=m.readBy||[];const jn=r.joined||{},ms=t=>t&&t.toDate?+t.toDate():0,at=ms(m.at);const a=(r.members||[]).filter(p=>p!==m.from&&!(at&&ms(jn[p])>at)).map(p=>({p,name:p===P?'自分':(NAME[p]||nm[p]||'名前なし'),read:rb.includes(p)||!!hen(p,at),hen:hen(p,at)}));
  return{yes:a.filter(x=>x.read),no:a.filter(x=>!x.read),all:a}}
function readLabel(m){const c=readers(m);if(!c.all.length)return'';if(c.all.length===1)return c.yes.length?'既読':'まだ読んでいません';
  return c.no.length?'既読 '+c.yes.length+'人・まだ '+c.no.length+'人':'全員が既読'}
function hiduke(t){const n=new Date(),k=new Date(n);k.setDate(n.getDate()-1);const w='日月火水木金土'[t.getDay()],x=(t.getFullYear()!==n.getFullYear()?t.getFullYear()+'年':'')+(t.getMonth()+1)+'月'+t.getDate()+'日（'+w+'）';return t.toDateString()===n.toDateString()?'今日 '+x:t.toDateString()===k.toDateString()?'きのう '+x:x}
// 文の中のリンクと電話番号を押せるようにする。文字として置くだけなので、書かれた物が動き出すことはない
function bun(e,s){const re=/(https?:\/\/[^\s　、。）」]+)|(0\d{1,4}-\d{1,4}-\d{3,4}|0[5789]0\d{8})/g;let i=0,x;s=String(s||'');while((x=re.exec(s))){e.append(s.slice(i,x.index));const a=document.createElement('a');a.textContent=x[0];if(x[1]){let h='';try{h=new URL(x[1]).hostname}catch(e){}a.className='ln';if(/map|goo\.gl/.test(x[1])||/(^|\.)(google\.[a-z.]+|goo\.gl)$/.test(h))h='';a.textContent=(/map|goo\.gl/.test(x[1])?'地図を開く':'リンクを開く')+(h?'（'+h+'）':'');a.href=x[1];a.target='_blank';a.rel='noopener noreferrer'}else a.href='tel:'+x[2].replace(/-/g,'');e.append(a);i=x.index+x[0].length}e.append(s.slice(i))}
function drawMsgs(){$('msgs').textContent='';if(!MSGS.length)$('msgs').appendChild(Object.assign(document.createElement('div'),{className:'hi',textContent:'まだ何もありません。下に書いて「送る」を押してください'}));
  let hiM='';const gr=(ROOMS[room]||{}).kind==='g';
  MSGS.filter((x,i)=>!(x.m.del&&MSGS[i+1]&&MSGS[i+1].m.del&&MSGS[i+1].m.from===x.m.from)).forEach(({id,m,wait})=>{const el=document.createElement('div');el.id='m_'+id;el.className='m'+(m.from===P?' me':'')+(/^【急ぎ】/.test(m.text||'')?' iso':'');
    const t=m.at&&m.at.toDate?m.at.toDate():new Date(),hi=hiduke(t);if(hi!==hiM){hiM=hi;const k=document.createElement('div');k.className='hi';k.textContent=hi;$('msgs').appendChild(k)}
    if(gr&&m.from!==P){const n=document.createElement('b');n.className='dare';n.textContent=(NAME[m.from]||m.fromName||'')+(yomiP(m.from)?'（'+yomiP(m.from)+'）':'');el.appendChild(n)}
    const tx=document.createElement('span');tx.className='tx';if(m.del){tx.textContent='取り消しました';el.classList.add('del')}else{if(m.th){const im=document.createElement('img');im.className='ph';im.alt='写真';im.src=/^data:image\/jpeg;base64,/.test(m.th)?m.th:'';im.onclick=()=>shashin(id,m.th);el.appendChild(im)}bun(tx,m.th?String(m.text).replace(/^（写真）/,''):m.text)}el.appendChild(tx);if(id===TOBU){el.classList.add('hit');setTimeout(()=>{el.scrollIntoView({block:'center'});TOBU=null},60)}
    const s=document.createElement('small');s.textContent=t.getHours()+':'+String(t.getMinutes()).padStart(2,'0');el.appendChild(s);
    const lb=wait&&m.from===P&&!navigator.onLine?'電波がつながったら送ります':m.from===P&&!m.del?readLabel(m):'';if(lb){const b=document.createElement('button');b.type='button';b.className='rd'+(readers(m).no.length?'':' all');b.textContent=(KANA?lb.replace('まだ読んでいません','まだ よんでいない').replace('電波がつながったら送ります','でんぱが きたら おくります').replace('全員が既読','みんな よんだ').replace('既読','よんだ').replace('人','にん').replace('人','にん'):lb)+' ▸';b.onclick=()=>openSheet(id);const w=document.createElement('div');w.className='btns';w.appendChild(b);if(!wait){const k=document.createElement('button');k.type='button';k.className='rd tk';const ke=KANA?'けす':'取り消す';k.textContent=ke;k.onclick=()=>{const ho=KANA?'ほんとうに けす':'本当に取り消す';if(k.textContent!==ho){k.textContent=ho;setTimeout(()=>k.textContent=ke,5000);return}torikesu(id)};w.appendChild(k)}el.appendChild(w)}
    $('msgs').appendChild(el)});
  if(sheetId)fillSheet()}
// 画面を本当に見ているときだけ「読んだ」にする（ポケットの中・ほかのアプリを見ている間は付けない）
function markRead(){if(!room||document.visibilityState!=='visible')return;
  MSGS.forEach(x=>{if(x.m.from!==P&&!(x.m.readBy||[]).includes(P))x.ref.update({readBy:firebase.firestore.FieldValue.arrayUnion(P)}).catch(()=>{})});}
document.addEventListener('visibilitychange',markRead);
// 押すと「まだの人」「読んだ人」を名前で出す
function openSheet(id){sheetId=id;fillSheet();$('sheet').classList.remove('hide');fukaku()}
function closeSheet(){sheetId=null;$('sheet').classList.add('hide')}
function fillSheet(){const x=MSGS.find(v=>v.id===sheetId);if(!x)return closeSheet();const c=readers(x.m);$('sheetmsg').textContent=x.m.text;$('kesu').classList.toggle('hide',x.m.from!==P||!!x.m.del);if($('kesu').dataset.id!==x.id){$('kesu').dataset.id=x.id;$('kesu').textContent='この文を取り消す'}
  const put=(id,a,none)=>{$(id).textContent='';(a.length?a:[{name:none,none:1}]).forEach(v=>{const d=document.createElement('div');d.className='nm'+(v.none?' none':'');const yo=v.p?yomiP(v.p):'';d.textContent=v.name+(yo?'（'+yo+'）':'');if(v.hen)d.append(el('span','ryo '+v.hen[1],v.hen[0]));else if(v.p&&id==='yesL')d.append(el('span','nasi','返事なし'));const te=v.p&&id==='noL'?telP(v.p):'';if(te){const k=document.createElement('a');k.className='rd te';k.href='tel:'+te;k.textContent='電話';d.appendChild(k)}$(id).appendChild(d)})};
  $('noT').textContent='まだの人 '+c.no.length+'人';$('yesT').textContent='読んだ人 '+c.yes.length+'人';const fu=Date.now()-tms(x.m.at)<864e5;$('mou').classList.toggle('hide',!c.no.length||!fu||x.m.from!==P||!!x.m.del);if(x.id!==MOUI){MOUI=x.id;$('mou').disabled=false;$('mou').textContent='まだの人だけ もう一度鳴らす'}const pn=(ROOMS[room]||{}).pin;$('tome').textContent=pn&&pn.m===x.id?'留めたのを外す':'この文を上に留める';$('tome').classList.toggle('hide',!!x.m.del);put('noL',c.no,'いません');const ju=v=>!v.hen?1:v.hen[1]==='dame'?-2:v.hen[1]==='oku'?-1:2;c.yes.sort((p,q)=>ju(p)-ju(q));const hn=c.yes.filter(v=>v.hen).length;if(c.all.length>1)$('yesT').textContent='読んだ人 '+c.yes.length+'人（返事 '+hn+'人）';put('yesL',c.yes,'まだいません')}
// スマホの「戻る」で1つ前の画面へ（手帳まで一気に戻らない）
let FU=0,TOBI=0;function fukaku(){FU++;history.pushState({f:FU},'')}
const deteru=x=>!$(x).classList.contains('hide');
function modoru(){if(FU>0)history.back();else uchi()}
function uchi(){for(const x of['miru','phbox','setsu'])if(deteru(x)){$(x).classList.add('hide');if(x==='phbox')PH=null;return}if(deteru('sheet'))closeSheet();else if(deteru('msheet'))$('msheet').classList.add('hide');else if(deteru('org'))orgTojiru();else if(deteru('talk'))heyaDeru()}
addEventListener('popstate',()=>{if(FU>0)FU--;if(TOBI){TOBI--;return}uchi()});
async function torikesu(id){const x=MSGS.find(v=>v.id===id);if(!x||x.m.from!==P)return;try{await x.ref.update({text:'',th:'',del:true});$('err').textContent='';RQ.set(RQ.get().filter(y=>y.m!==id));if(x.m.th)db.doc('rooms/'+room+'/photos/'+id).delete().catch(()=>{});okutta('')}catch(e){$('err').textContent='取り消せませんでした。電波のある所でもう一度押してください'}}
$('kesu').onclick=()=>{const b=$('kesu');if(b.textContent!=='本当に取り消す'){b.textContent='本当に取り消す';return}torikesu(b.dataset.id);modoru()};
let MOUI=null;
$('mou').onclick=async()=>{const b=$('mou'),r=room,id=sheetId;b.disabled=true;b.textContent='鳴らしています…';try{const q=await fetch(self.NOTIFY_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'talkPush',args:[r,id,await firebase.auth().currentUser.getIdToken(),'mou']})}),j=await q.json();if(!j.ok)throw 0;b.textContent=j.result>0?j.result+'台を鳴らしました':j.result<0?'さっき鳴らしました。5分あけてください':'鳴らせませんでした。電話してください'}catch(e){b.disabled=false;b.textContent='できませんでした。もう一度押す'}};
$('tome').onclick=async()=>{const x=MSGS.find(v=>v.id===sheetId);if(!x)return;const r=ROOMS[room]||{},hazu=r.pin&&r.pin.m===x.id;try{await db.doc('rooms/'+room).update({pin:hazu?{m:'',t:''}:{m:x.id,t:mijika(x.m.text).slice(0,80)}});modoru()}catch(e){$('tome').textContent='できませんでした。電波のある所でもう一度'}};
function pinD(){const p=(ROOMS[room]||{}).pin,on=!!(p&&p.m);$('pin').classList.toggle('hide',!on);if(on){$('pinT').textContent=p.t;$('pin').onclick=()=>{const e=document.getElementById('m_'+p.m);if(e)e.scrollIntoView({block:'center'});else{TOBU=p.m;KAZU+=400;if(MIRU)MIRU()}}}}
$('sheetx').onclick=modoru;$('sheet').onclick=e=>{if(e.target===$('sheet'))modoru()};$('back').onclick=modoru;
const heyaDeru=()=>{document.body.classList.remove('heya');okutta('');if(unsub)unsub();unsub=null;room=null;wait=0;closeSheet();$('msheet').classList.add('hide');$('talk').classList.add('hide');$('home').classList.remove('hide');$('title').textContent='トーク';scrollTo(0,0)};
// 「あとで返す」を送ったら、次に自分が何か送るまで一覧に「返事がまだ」と出す（自分のスマホだけ）
const ATO={all(){try{return JSON.parse(LS.get('ato')||'{}')}catch(e){return{}}},set(r,v){const x=this.all();if(v)x[r]=1;else delete x[r];LS.set('ato',JSON.stringify(x))}};
const URA=async f=>{const c=await caches.open('tk-ura'),x=await c.match('/tk-ura');const l=f(x?await x.json():[]);await c.put('/tk-ura',new Response(JSON.stringify(l)))};
function uraoku(r,m,o,ph){try{const u=firebase.auth().currentUser;URA(l=>[...l,{r,m,th:ph?ph.th:'',img:ph?ph.img:'',text:o.text,from:o.from,fromName:o.fromName,rt:u&&u.refreshToken||'',key:self.FIREBASE_CONFIG.apiKey,pj:self.FIREBASE_CONFIG.projectId,nu:self.NOTIFY_URL||'',shi:(ROOMS[r]||{}).kind==='g'&&/^(了解しました|はい)$/.test(o.text)}]).then(()=>navigator.serviceWorker.ready).then(s=>s.sync&&s.sync.register('tk-mada')).catch(()=>{})}catch(e){}}
async function okuru(t,ph){if(!room||!me||!me.name){$('err').textContent='まだつながっていません。少し待って、もう一度「送る」を押してください';return false}
  const r=room,ref=db.collection('rooms/'+r+'/messages').doc(),o={text:t.slice(0,2000),from:P,fromName:me.name,at:firebase.firestore.FieldValue.serverTimestamp(),readBy:[P]};$('err').textContent='';
  const shizuka=(ROOMS[r]||{}).kind==='g'&&/^(了解しました|はい)$/.test(t);ATO.set(r,t==='あとで返事します');if(!shizuka)RQ.set([...RQ.get(),{r,m:ref.id,t:Date.now()}]);if(!navigator.onLine)uraoku(r,ref.id,o,ph);if(navigator.onLine)okutta(ref.id);
  try{if(ph){o.th=ph.th;await db.doc('rooms/'+r+'/photos/'+ref.id).set({from:P,img:ph.img,at:firebase.firestore.FieldValue.serverTimestamp()})}await ref.set(o);URA(l=>l.filter(y=>y.m!==ref.id)).catch(()=>{})}
  catch(e){const aru=await ref.get().then(d=>d.exists&&!d.metadata.hasPendingWrites).catch(()=>false);if(aru){ringNow();return true}RQ.set(RQ.get().filter(y=>y.m!==ref.id));okutta('');if(room===r)$('err').textContent='送れませんでした。もう一度押してください';return false}
  ringNow();return true}
$('send').onclick=async()=>{let t=$('txt').value.trim();if(!t){$('txt').focus();return}if(ISO&&!/^【急ぎ】/.test(t))t='【急ぎ】'+t;ISO=false;isogi();const r=room;if(!me||!me.name){okuru(t);return}$('txt').value='';DR.set(r,'');nagasa();
  if(!await okuru(t)){DR.set(r,t);if(room===r){$('txt').value=t;nagasa()}}};
const KT={'了解しました':'りょうかい しました','できません':'できません','着きました':'つきました','あとで返事します':'あとで へんじします','はい':'はい','確認して、折り返します':'かくにんして おりかえします','電話をください':'でんわを ください','今日、休みます':'きょう やすみます','10分ほど遅れます':'10ぷん おくれます','20分ほど遅れます':'20ぷん おくれます','30分ほど遅れます':'30ぷん おくれます','遅れます。時間はまだ分かりません':'おくれます。じかんは まだ わかりません','お客さんから電話がありました。折り返しをお願いします':'おきゃくさんから でんわが ありました'};
const dareni=k=>{const r=ROOMS[room]||{},n=((r.members||[]).length-1);return r.kind==='g'?roomName(r)+'の'+(k?' '+n+'にん':n+'人'):k?(yomiP((r.members||[]).find(p=>p!==P))||roomName(r))+'さん':roomName(r)+'さん'};
// 押し間違いで飛ばないよう、だれに何を送るかを1回見せてから送る（2回目の審査で多かった）
function kiku1(t){if(LS.get('sugu')==='1'){kikuX();okuru(t);return}$('kikuT').textContent=KANA?dareni(1)+'に「'+(KT[t]||t)+'」を おくりますか':dareni()+'に「'+t+'」を送りますか';$('kikuE').textContent='';$('kikuOk').classList.remove('hide');$('kikuOk').onclick=()=>{kikuX();okuru(t)};kikuO()}
let okure=0;function erabu(dai,a){$('kikuT').textContent=dai;$('kikuE').textContent='';$('kikuOk').classList.add('hide');a.forEach(([n,t])=>{const b=el('button','btn sub',KANA&&typeof t==='string'?(KT[t]||n):KANA?(/急ぎ/.test(n)?'いそぎの しるし':n):n);b.onclick=typeof t==='function'?t:()=>{if(okure){kikuX();okuru(t)}else kiku1(t)};$('kikuE').append(b)});kikuO()}
const kikuO=()=>{okutta('');$('err').textContent='';$('kiku').classList.remove('hide');$('bar').classList.add('kiite')};
document.querySelectorAll('#haya button').forEach(b=>b.onclick=()=>{const k=b.dataset.k;if(k==='okure'){okure=1;erabu(KANA?dareni(1)+'に おくる：なんぷん おくれますか':dareni()+'に送る：何分くらい遅れますか',[['10分','10分ほど遅れます'],['20分','20分ほど遅れます'],['30分','30分ほど遅れます'],['分からない','遅れます。時間はまだ分かりません']]);}
  else if(k==='hoka'){okure=0;erabu(KANA?'ほかの へんじ':'ほかの返事',[['はい','はい'],['電話ください','電話をください'],['今日 休みます','今日、休みます'],['確認して折り返します','確認して、折り返します'],['お客さんから電話あり','お客さんから電話がありました。折り返しをお願いします'],[ISO?'急ぎの印を外す':'急ぎの印を付ける',()=>{ISO=!ISO;isogi();kikuX();$('txt').focus()}],[KANA?'あとでやる（じぶんだけ）':'あとでやる印（自分だけ）',()=>{ATO.set(room,!ATO.all()[room]);kikuX();drawRooms()}]])}else kiku1(b.dataset.t)});
let ISO=false;function isogi(){$('txt').placeholder=KANA?'かく':ISO?'急ぎの文':'書く';$('bar').classList.toggle('iso',ISO)}
const kikuX=()=>{$('kiku').classList.add('hide');$('bar').classList.remove('kiite')};$('kikuNo').onclick=kikuX;
// 送ったすぐ後は、その場で取り消せる
let okT=0;function okutta(id){clearTimeout(okT);$('ok').classList.toggle('hide',!id);if(id)$('okT').textContent=KANA?'おくりました':'送りました';if(id){$('okx').onclick=()=>torikesu(id);okT=setTimeout(()=>$('ok').classList.add('hide'),12000)}}
// 写真：スマホの中で小さくしてから送る（長い辺1280、小さい見本320）。場所などの隠れた情報は、描き直すので付かない
const chiisaku=(im,w,q)=>{const k=Math.min(1,w/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*k));c.height=Math.max(1,Math.round(im.height*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)};
let PH=null;$('cam').onclick=()=>$('file').click();
$('file').onchange=async()=>{const f=$('file').files[0];$('file').value='';if(!f)return;$('err').textContent='';try{const im=await createImageBitmap(f);let img='',w=1280,q=.72;do{img=chiisaku(im,w,q);w*=.8;q-=.06}while(img.length>640000&&w>400);let th=chiisaku(im,320,.6);if(th.length>38000)th=chiisaku(im,220,.5);PH={img,th};$('phimg').src=img;$('phtx').value='';$('phT').textContent=dareni()+'へ送る写真';$('phbox').classList.remove('hide');fukaku()}catch(e){$('err').textContent='この写真は開けませんでした。別の写真を選んでください'}};
$('phok').onclick=async()=>{if(!PH||$('phok').disabled)return;$('phok').disabled=true;const p=PH,x=$('phtx').value.trim();modoru();await okuru('（写真）'+x,p);$('phok').disabled=false};$('phno').onclick=modoru;
function shashin(id,th){$('mirui').src=th;$('miru').classList.remove('hide');fukaku();const u=db.doc('rooms/'+room+'/photos/'+id).get().then(d=>{const v=d.exists&&d.data().img;if(v&&/^data:image\/jpeg;base64,/.test(v))$('mirui').src=v}).catch(()=>{})}
$('mirux').onclick=modoru;
// 相手のスマホを鳴らす。電波が切れた・途中で閉じたときのために、鳴らし終わるまでスマホに控えておき、次に開いたときにやり直す
const RQ={get(){try{return JSON.parse(LS.get('ring')||'[]')}catch(e){return[]}},set(a){LS.set('ring',JSON.stringify(a.slice(-30)))}};
let ringing=0;
async function ringNow(){if(ringing)return;ringing=1;try{for(const x of RQ.get()){if(Date.now()-x.t>864e5){RQ.set(RQ.get().filter(y=>y.m!==x.m));continue}
    const r=await fetch(self.NOTIFY_URL,{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'talkPush',args:[x.r,x.m,await firebase.auth().currentUser.getIdToken()]})});
    const j=await r.json();if(j&&j.ok){RQ.set(RQ.get().filter(y=>y.m!==x.m));if(j.result===0&&room===x.r){const o=!$('ok').classList.contains('hide');$(o?'okT':'err').textContent=(KANA?'とどきました（おとなし）':'届きました（音なしかも）')}}else break}}catch(e){}finally{ringing=0}
  if(RQ.get().length)setTimeout(ringNow,15000)}
addEventListener('online',ringNow);
// ===== 組織図（2026-12-22 勝江さん「ラインワークスみたいに組織図で」）=====
// org/tree＝{depts:[{id,name,up}],people:[{p,name,d,role}]}。書くのは会社アカウントのプログラムだけ
let ORG={depts:[],people:[]},NAME={},PICK=new Set(),DEPT=null,OPEN=new Set(),ADD=null,wait=0,mk=0;
const nameOf=p=>p===P?'自分':(NAME[p]||'名前なし');
// 1対1は相手の名前、グループは付けた名前
function roomName(r){if(!r)return'トーク';if(r.kind==='d')return nameOf((r.members||[]).find(p=>p!==P));return r.name||'トーク'}
const telP=p=>{const x=ORG.people.find(v=>v.p===p),t=String(x&&x.tel||'').replace(/[^0-9]/g,'');return t.length>=10?t:''};
function head(){const r=ROOMS[room];const te=r&&r.kind==='d'?telP((r.members||[]).find(p=>p!==P)):'';$('tel').classList.toggle('hide',!te);if(te)$('tel').href='tel:'+te;$('title').textContent=matchMedia('(min-width:1000px)').matches?'トーク':roomName(r);$('hn').textContent=roomName(r);$('hy').textContent=r&&r.kind==='d'?yomiP((r.members||[]).find(p=>p!==P)):'';$('talk').classList.toggle('grp',!!r&&r.kind==='g');$('send').textContent=r&&r.kind==='g'?(r.members.length-1)+(KANA?'にんへ おくる':'人へ送る'):(KANA?'おくる':'送る');$('mem').textContent=((r&&r.members)||[]).length+(KANA?'にん':'人')+' ▸';pinD();$('mem').classList.toggle('hide',!r||r.kind==='d')}
// d は部署1つでも、いくつか（配列）でもよい（ラインワークスと同じ）
const dl=x=>[].concat(x.d||[]);
const under=id=>{const ids=[id];for(let i=0;i<ids.length;i++)ORG.depts.filter(d=>d.up===ids[i]&&!ids.includes(d.id)).forEach(d=>ids.push(d.id));return [...new Set(ORG.people.filter(x=>dl(x).some(i=>ids.includes(i))).map(x=>x.p))]};
const canPick=p=>p!==P&&!(ADD&&ROOMS[ADD]&&ROOMS[ADD].members.includes(p));
function openOrg(add){ADD=add||null;PICK=new Set();DEPT=null;$('orgq').value='';$('gn').value='';mk=0;OPEN=new Set(ORG.depts.filter(d=>!d.up).map(d=>d.id));
  $('home').classList.add('hide');$('talk').classList.add('hide');$('org').classList.remove('hide');fukaku();document.body.classList.remove('heya');$('title').textContent=add?'人を足す':'だれと話す';drawOrg();scrollTo(0,0)}
function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e}
function person(x){const b=el('button','pr'+(PICK.has(x.p)?' on':''));b.append(el('i','',PICK.has(x.p)?'✓':''),el('span','',x.name+(yomi(x)?'（'+yomi(x)+'）':'')));const me=x.p===P,inn=!me&&!canPick(x.p);if(me||inn||x.role)b.append(el('small','',me?'自分':inn?'もう入っています':x.role));
  b.setAttribute('aria-pressed',PICK.has(x.p));if(!canPick(x.p))b.disabled=true;else b.onclick=()=>{PICK.has(x.p)?PICK.delete(x.p):PICK.add(x.p);DEPT=null;mk=0;drawOrg()};return b}
function dept(d){const box=el('div','dp'),h=el('div','dh'),ps=under(d.id),can=ps.filter(canPick),all=can.length&&can.every(p=>PICK.has(p)),o=OPEN.has(d.id);
  const n=el('button','nm1',(o?'▼ ':'▶ ')+d.name+'（'+ps.length+'人）');n.setAttribute('aria-expanded',o);n.onclick=()=>{o?OPEN.delete(d.id):OPEN.add(d.id);drawOrg()};
  const a=el('button','al'+(all?' on':''),all?'✓ 全員':'全員を選ぶ');a.disabled=!can.length;a.onclick=()=>{can.forEach(p=>all?PICK.delete(p):PICK.add(p));DEPT=!all&&PICK.size===can.length?d.id:null;mk=0;drawOrg()};
  h.append(n,a);box.append(h);if(o){ORG.people.filter(x=>dl(x).includes(d.id)).forEach(x=>box.append(person(x)));ORG.depts.filter(x=>x.up===d.id).forEach(x=>box.append(dept(x)))}return box}
// ひらがなでも探せる（名簿に yomi があればそれを使う）
const YOMI={'勝江':'かつえ','喜田':'きだ','川元':'かわもと','山本':'やまもと','勝目':'かつめ'},kana=t=>t.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)),yomi=x=>kana(x.yomi||YOMI[x.name.split(/\s/)[0]]||''),yomiP=p=>{const x=ORG.people.find(v=>v.p===p);return x?yomi(x):''};
function drawOrg(){const q=$('orgq').value.replace(/\s/g,''),T=$('tree');T.textContent='';
  if(q){const box=el('div','dp');const hit=ORG.people.filter(x=>x.name.replace(/\s/g,'').includes(q)||yomi(x).includes(kana(q)));hit.forEach(x=>box.append(person(x)));if(!hit.length)box.append(el('div','nm none','見つかりません'));T.append(box)}
  else if(!ORG.people.length)T.append(el('div','nm none','名簿はまだ入っていません'));else ORG.depts.filter(d=>!d.up).forEach(d=>T.append(dept(d)));
  const n=PICK.size;$('picked').textContent=n?'選んだ人 '+n+'人：'+[...PICK].map(p=>nameOf(p)+(yomiP(p)?'（'+yomiP(p)+'）':'')).join('、'):'1人と話すときは、名前を1つ押してから下のボタンを押します';
  $('gname').classList.toggle('hide',!mk);const g=$('orggo');g.disabled=!n;g.textContent=!n?'トークを始める':ADD?n+'人を足す':n===1?nameOf([...PICK][0])+'さんとトーク':mk?'この名前で作る':(n+1)+'人のグループを作る'}
$('toOrg').onclick=()=>openOrg();$('orgq').oninput=drawOrg;
$('orgback').onclick=modoru;const orgTojiru=()=>{$('org').classList.add('hide');if(ADD)openRoom(ADD);else{$('home').classList.remove('hide');$('title').textContent='トーク'}};
let busy=0;$('orggo').onclick=async()=>{const a=[...PICK];if(!a.length||busy)return;
  if(!ADD&&a.length>1&&!mk){mk=1;const d=ORG.depts.find(x=>x.id===DEPT);$('gn').value=d?d.name:a.slice(0,3).map(nameOf).join('、')+(a.length>3?'ほか':'');drawOrg();return}
  busy=1;try{
    if(ADD){const id=ADD;const u={members:firebase.firestore.FieldValue.arrayUnion(...a)};a.forEach(p=>u['joined.'+p]=firebase.firestore.FieldValue.serverTimestamp());await db.doc('rooms/'+id).update(u);openRoom(id);if(FU>1){TOBI=1;history.back()}return}
    const g=a.length>1,ms=[P,...a].sort(),id=g?db.collection('rooms').doc().id:'d_'+ms.join('_');
    if(!ROOMS[id]){const r={kind:g?'g':'d',members:ms,by:P,at:firebase.firestore.FieldValue.serverTimestamp(),unread:{}};if(g){r.name=$('gn').value.trim().slice(0,40)||'グループ';if(DEPT)r.dept=DEPT}
      await db.doc('rooms/'+id).set(r);if(!ROOMS[id])ROOMS[id]=r;wait=1}
    openRoom(id)}catch(e){$('picked').textContent='できませんでした。電波のある所でもう一度押してください'}finally{busy=0}};
let HAZU=0;$('mhazu').onclick=()=>{HAZU=HAZU?0:1;drawMem()};
// 入っている人：見る・足す・抜ける。外せるのは作った人だけ
function drawMem(){const r=ROOMS[room];if(!r)return;$('mT').textContent='入っている人 '+r.members.length+'人';$('mL').textContent='';
  r.members.forEach(p=>{const d=el('div','nm',nameOf(p)+(p!==P&&yomiP(p)?'（'+yomiP(p)+'）':''));if(HAZU&&r.by===P&&p!==P&&!r.dept){const b=el('button','','外す');b.onclick=()=>{if(b.textContent==='外す'){b.textContent='本当に外す';return}db.doc('rooms/'+room).update({members:firebase.firestore.FieldValue.arrayRemove(p)}).then(drawMem).catch(()=>{b.textContent='できません'})};d.append(b)}$('mL').append(d)});
  $('mhazu').classList.toggle('hide',r.by!==P||!!r.dept);$('mhazu').textContent=HAZU?'外すのをやめる':'人を外す';$('madd').classList.toggle('hide',!!r.dept);$('mleave').classList.toggle('hide',!!r.dept);$('mleave').textContent='このグループを抜ける'}
$('mem').onclick=()=>{HAZU=0;drawMem();$('msheet').classList.remove('hide');fukaku()};$('mx').onclick=modoru;$('msheet').onclick=e=>{if(e.target===$('msheet'))modoru()};
$('madd').onclick=()=>{$('msheet').classList.add('hide');if(FU>0)FU--;openOrg(room);};
$('mleave').onclick=()=>{const b=$('mleave');if(b.textContent!=='本当に抜ける'){b.textContent='本当に抜ける';return}const id=room;$('msheet').classList.add('hide');heyaDeru();if(FU>0){const n=FU;FU=0;TOBI=1;history.go(-n)}db.doc('rooms/'+id).update({members:firebase.firestore.FieldValue.arrayRemove(P)}).catch(()=>{})};

// ===== 言葉で探す（自分が入っている部屋だけ。新しい方から1部屋500件まで） =====
let TOBU=null,SAG=0,FUKASA=500;const FU2=t=>kana(String(t).normalize('NFKC')).toLowerCase().replace(/\s/g,'');
$('q').oninput=()=>{clearTimeout(SAG);const q=FU2($('q').value);FUKASA=500;$('rooms').classList.toggle('hide',!!q);$('hits').classList.toggle('hide',!q);$('qdl').classList.toggle('on',!!q);if(!q){$('hits').textContent='';return}$('hits').textContent='探しています…';SAG=setTimeout(()=>sagasu(q),350)};
function iro(t){const s=el('small'),w=$('q').value.trim(),i=w?t.indexOf(w):-1;if(i<0)s.textContent=t;else s.append(t.slice(0,i),el('mark','',w),t.slice(i+w.length));return s}
const tlabel2=t=>{const d=new Date(t);return d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')};
document.querySelectorAll('#qb button').forEach(b=>b.onclick=()=>{$('q').value=b.textContent;$('q').oninput()});$('qd').onchange=()=>{const v=$('qd').value.split('-').map(Number);if(v[1]){$('q').value=v[1]+'/'+v[2];$('q').oninput()}};
async function sagasu(q){if(!db)return;const H=[];let MADA=0;const nw=new Date(),kn=new Date(nw);kn.setDate(nw.getDate()-1);const tuki=q==='今月'?nw.getMonth()+1:q==='先月'?(nw.getMonth()||12):+(q.match(/^(\d{1,2})月$/)||[])[1]||0,hibi=q==='今日'?nw:q==='きのう'||q==='昨日'?kn:null;const hd=q.match(/^(\d{1,2})(?:月|\/)(\d{1,2})日?$/);try{for(const id of Object.keys(ROOMS)){const r=ROOMS[id];const j=(r.joined||{})[P];let c=db.collection('rooms/'+id+'/messages');if(j)c=c.where('at','>=',j);const s=await c.orderBy('at','desc').limit(FUKASA).get();
    if(FU2(roomName(r)).includes(q)||r.kind==='d'&&yomiP((r.members||[]).find(p=>p!==P)).includes(q))H.push({id,t:Infinity,r});let n=0;if(s.size>=FUKASA)MADA=1;s.docs.forEach(d=>{n++;const m=d.data({serverTimestamps:'estimate'});const dd=new Date(tms(m.at)),hi=hd&&dd.getMonth()+1==hd[1]&&dd.getDate()==hd[2]||tuki&&dd.getMonth()+1===tuki||hibi&&dd.toDateString()===hibi.toDateString();if(!m.del&&(hi||FU2(m.text).includes(q)))H.push({id,r,m,mid:d.id,n,t:tms(m.at)})})}}catch(e){$('hits').textContent='探せませんでした。電波のある所でもう一度';return}
  if(FU2($('q').value)!==q)return;const T=$('hits');T.textContent='';H.sort((a,b)=>b.t-a.t).slice(0,60).forEach(h=>{const b=el('button','room'),x=el('span','rx');const na=el('span','rn'),yo=h.r.kind==='d'?yomiP((h.r.members||[]).find(p=>p!==P)):'';na.append(el('b','',roomName(h.r)));if(yo)na.append(el('i','',yo));if(h.m){const rt=el('span','rt');rt.append(el('time','',(new Date(h.t).getMonth()+1)+'/'+new Date(h.t).getDate()+' '+tlabel2(h.t)));na.append(rt)}x.append(na,iro(h.m?(h.m.from===P?'自分':h.m.fromName||'')+'：'+mijika(h.m.text):'この人・グループを開く'));b.append(x,el('span','ya','›'));b.onclick=()=>{if(h.m){TOBU=h.mid;SAKI=h.n+20}openRoom(h.id)};T.append(b)});
  if(!H.length)T.append(el('div','nm none','見つかりません'));if(MADA){const b=el('button','btn sub','もっと昔も探す');b.onclick=()=>{FUKASA+=2000;b.textContent='探しています…';sagasu(q)};T.append(b)}}
// 設定：字の大きさ／夜は鳴らさない（22時から朝5時。このスマホだけ）
function ji(n){document.body.classList.toggle('dai',n===2);document.documentElement.style.setProperty('--ji',[1,1.18,1.4][n]||1);document.querySelectorAll('#jis button').forEach((b,i)=>b.classList.toggle('on',i===n))}
// 暗い画面・ひらがなの画面（このスマホだけ）
const MOTO=new Map(),HIRA=[['#toOrg','あいて'],['#pinD','だいじ'],['#okT','おくりました'],['#kikuNo','やめる'],['#okx','けす'],['#send','おくる'],['#cam','しゃしん'],['#back','◀ もどる'],['#kikuOk','おくる'],['#seto','せってい'],['#sheetx','とじる'],['#mx','とじる'],['#setx','とじる'],['#phok','この しゃしんを おくる'],['#mou','まだの ひとだけ もういちど ならす']];
let KANA=0;function kotoba(n){KANA=n;document.querySelectorAll('#haya button').forEach(b=>{if(!MOTO.has(b))MOTO.set(b,b.textContent);b.textContent=n?b.dataset.h:MOTO.get(b)});HIRA.forEach(([q,t])=>{const e=document.querySelector(q);if(!MOTO.has(e))MOTO.set(e,e.textContent);e.textContent=n?t:MOTO.get(e)});document.querySelectorAll('#kos button').forEach((b,i)=>b.classList.toggle('on',i===n));isogi();if(room){head();drawMsgs()}}
function kurai(n){document.documentElement.classList.toggle('yami',n===1);document.querySelectorAll('#yas button').forEach((b,i)=>b.classList.toggle('on',i===n))}
kurai(+(LS.get('yami')||0));document.querySelectorAll('#yas button').forEach((b,i)=>b.onclick=()=>{LS.set('yami',i);kurai(i)});setTimeout(()=>kotoba(+(LS.get('kana')||0)),0);document.querySelectorAll('#kos button').forEach((b,i)=>b.onclick=()=>{LS.set('kana',i);kotoba(i)});
ji(+(LS.get('ji')||0));document.querySelectorAll('#jis button').forEach((b,i)=>b.onclick=()=>{LS.set('ji',i);ji(i)});
async function yoru(v){try{const c=await caches.open('hs-conf');await c.put('/hs-yoru',new Response(v?'1':'0'))}catch(e){}LS.set('yoru',v?'1':'0');$('yo1').classList.toggle('on',!!v);$('yo0').classList.toggle('on',!v)}
if(LS.get('yoru')!==null)yoru(LS.get('yoru')==='1');else{$('yo0').classList.add('on')}$('yo0').onclick=()=>yoru(0);$('yo1').onclick=()=>yoru(1);
function sugu(n){LS.set('sugu',n);document.querySelectorAll('#oks button').forEach((b,i)=>b.classList.toggle('on',i===n))}
sugu(+(LS.get('sugu')||0));document.querySelectorAll('#oks button').forEach((b,i)=>b.onclick=()=>sugu(i));
async function yasu(t){try{const c=await caches.open('hs-conf');await c.put('/hs-yasumi',new Response(String(t)))}catch(e){}LS.set('yasu',t);yasuD()}
function yasuD(){const on=+(LS.get('yasu')||0)>Date.now();$('yasu').classList.toggle('on',on);$('yasu').textContent=on?'鳴らしていません（押すと戻す）':'あしたの朝5時まで鳴らさない'}
$('yasu').onclick=()=>{const d=new Date();if(d.getHours()>=5)d.setDate(d.getDate()+1);d.setHours(5,0,0,0);yasu(+(LS.get('yasu')||0)>Date.now()?0:+d)};yasuD();
$('seto').onclick=()=>{$('setsu').classList.remove('hide');fukaku()};$('setx').onclick=modoru;$('setsu').onclick=e=>{if(e.target===$('setsu'))modoru()};
// 下の段の高さが変わっても、最後の文とボタンが隠れないようにする
if(self.ResizeObserver)new ResizeObserver(()=>{const s=soko();document.documentElement.style.setProperty('--bar',$('bar').offsetHeight+'px');if(s&&room)sokohe()}).observe($('bar'));
