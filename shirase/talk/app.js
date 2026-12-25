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
let HSOK=0; // 2026-12-24 つながって、今の文が本当に出た時だけ「見た」にする（前に残した画面を見ただけでは、知らせを消さない）
// 手帳にもどる先（勝江さんは部長のホーム、ほかの人は手帳のアプリ）
if(LS.get('b'))document.querySelector('a.back').href=LS.get('b');
let db=null,me=null,room=null,unsub=null;
let ROOMS={},MSGS=[],sheetId=null; // ROOMS：部屋ごとの入っている人（members）と名前（names）。だれが読んだかを名前で出すため
const js=u=>new Promise((ok,ng)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=ng;document.head.appendChild(s)});
if(P&&K)start().catch(()=>{$('state').textContent='つながりません。電波のある所で開き直してください'});
else $('state').textContent='配送手帳の「kaline」のボタンから開いてください';
async function start(){
  const B='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  await js(B+'app-compat.js');await Promise.all([js(B+'auth-compat.js'),js(B+'firestore-compat.js')]);
  firebase.initializeApp(self.FIREBASE_CONFIG);
  db=firebase.firestore();await db.enablePersistence({synchronizeTabs:true}).catch(()=>{});
  let u=(await firebase.auth().signInAnonymously()).user;
  // 2) この端末を登録する（鍵が合わなければ、ここで断られて何も読めない）
  let dref=db.doc('devices/'+u.uid),d=await dref.get();
  // 同じスマホを前に別の人の手帳で使っていたときは、入り直してから登録する
  if(d.exists&&(d.data().p!==P||d.data().k!==K)){await firebase.auth().signOut();u=(await firebase.auth().signInAnonymously()).user;dref=db.doc('devices/'+u.uid);d=await dref.get()}
  if(!d.exists)await dref.set({p:P,k:K,at:firebase.firestore.FieldValue.serverTimestamp()});
  // 3) その人の今日の分をリアルタイムで受ける
  db.doc('people/'+P).onSnapshot(s=>{me=s.data()||{};const h={name:me.name};LS.set('home',JSON.stringify(h));drawHome(h);$('state').textContent=''},no);
  db.collection('rooms').where('members','array-contains',P).onSnapshot(q=>{
    ROOMS={};q.forEach(x=>{ROOMS[x.id]=x.data({serverTimestamps:'estimate'})});watchLast();drawRooms();if(pend&&ROOMS[pend])openRoom(pend);if(room){if(!ROOMS[room]&&!wait)$('back').onclick();else{wait=0;head();drawMsgs()}}},no);
  let zn={};db.doc('org/zen').onSnapshot(s=>{zn={};((s.data()||{}).people||[]).forEach(x=>{if(x.p)zn[x.p]=x.name});NAME={...zn,...NAME};drawRooms();if(room){head();drawMsgs()}},()=>{});
  db.doc('org/tree').onSnapshot(s=>{ORG=s.data()||{depts:[],people:[]};NAME={...zn};(ORG.people||[]).forEach(x=>NAME[x.p]=x.name);drawRooms();if(!$('org').classList.contains('hide'))drawOrg();if(room){head();drawMsgs()}},()=>{});
  bell();db.waitForPendingWrites().then(ringNow).catch(()=>{});
  const h=location.hash.match(/^#talk\/([A-Za-z0-9_-]+)/);if(h)openRoom(h[1]);
}
// トークの一覧。新しい順。読んでいない数と、最後の1行を出す。数は自分のスマホで数える（読んだ印が無いもの）
let LAST={},LU={};
function watchLast(){Object.keys(LU).forEach(id=>{if(!ROOMS[id]){LU[id]();delete LU[id];delete LAST[id]}});
  Object.keys(ROOMS).forEach(id=>{if(LU[id])return;const j=(ROOMS[id].joined||{})[P];let q=db.collection('rooms/'+id+'/messages');if(j)q=q.where('at','>=',j);
    LU[id]=q.orderBy('at','desc').limit(30).onSnapshot(s=>{const a=s.docs.map(d=>d.data({serverTimestamps:'estimate'}));
      LAST[id]={n:a.filter(m=>m.from!==P&&!(m.readBy||[]).includes(P)).length,m:a[0]};drawRooms()},()=>{delete LU[id]})})}
const tms=t=>t&&t.toDate?+t.toDate():0;
function tlabel(t){if(!t)return'';const d=new Date(t),n=new Date();return d.toDateString()===n.toDateString()?d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'):(d.getMonth()+1)+'/'+d.getDate()}
function drawRooms(){const T=$('rooms');T.textContent='';
  const a=Object.entries(ROOMS).map(([id,r])=>({id,r,l:LAST[id]||{},t:tms((LAST[id]&&LAST[id].m||{}).at)||tms(r.at)})).sort((x,y)=>y.t-x.t);
  a.forEach(({id,r,l,t})=>{const b=el('button','room'),x=el('span','rx');x.append(el('b','',roomName(r)),el('small','',l.m?(l.m.from===P?'自分：':r.kind==='g'?(l.m.fromName||'')+'：':'')+l.m.text:'まだ何もありません'));
    const y=el('span','ry');y.append(el('small','',l.m?tlabel(t):''));if(l.n)y.append(el('span','badge',l.n));b.append(x,y);b.onclick=()=>openRoom(id);T.append(b)});
  if(!a.length)T.append(el('div','nm none','まだトークがありません'))}
// このスマホに知らせが出る形になっていないときだけ教える
function bell(){const x='Notification'in window&&Notification.permission==='granted';$('bell').classList.toggle('hide',x)}
function no(){$('state').textContent='開けませんでした。配送手帳の「kaline」のボタンから開き直してください'}
let pend=null; // 知らせから開いたとき、部屋の一覧が届くまで待つ
function openRoom(id){if(!ROOMS[id]){pend=id;return}pend=null;room=id;MSGS=[];HSOK=0;$('msgs').textContent='';closeSheet();$('home').classList.add('hide');$('talk').classList.remove('hide');$('org').classList.add('hide');head();
  if(unsub)unsub();
  // あとから入った人は、入ったあとの分だけ読める（2026-12-22 勝江さん）
  const j=(ROOMS[id]&&ROOMS[id].joined||{})[P];let qy=db.collection('rooms/'+id+'/messages');if(j)qy=qy.where('at','>=',j);
  unsub=qy.orderBy('at').limitToLast(80).onSnapshot({includeMetadataChanges:true},q=>{const n0=MSGS.length;MSGS=[];q.forEach(d=>MSGS.push({id:d.id,ref:d.ref,m:d.data({serverTimestamps:'estimate'}),wait:d.metadata&&d.metadata.hasPendingWrites}));HSOK=q.metadata&&!q.metadata.fromCache?1:0;
    drawMsgs();if(MSGS.length!==n0)scrollTo(0,document.body.scrollHeight);markRead()},no)}
// 読んだ人・まだの人（送った本人は数えない）
function readers(m){const r=ROOMS[room]||{},nm=r.names||{},rb=m.readBy||[];const jn=r.joined||{},ms=t=>t&&t.toDate?+t.toDate():0,at=ms(m.at);const a=(r.members||[]).filter(p=>p!==m.from&&!(at&&ms(jn[p])>at)).map(p=>({p,name:p===P?'自分':(NAME[p]||nm[p]||'名前なし'),read:rb.includes(p)}));
  return{yes:a.filter(x=>x.read),no:a.filter(x=>!x.read),all:a}}
function readLabel(m){const c=readers(m);if(!c.all.length)return'';if(c.all.length===1)return c.yes.length?'既読':'まだ読んでいません';
  return c.no.length?'既読 '+c.yes.length+'人・まだ '+c.no.length+'人':'全員が既読'}
function drawMsgs(){$('msgs').textContent='';
  MSGS.forEach(({id,m,wait})=>{const el=document.createElement('div');el.className='m'+(m.from===P?' me':'');
    const t=m.at&&m.at.toDate?m.at.toDate():new Date();el.textContent=m.text;
    const s=document.createElement('small');s.textContent=(m.fromName||'')+' '+t.getHours()+':'+String(t.getMinutes()).padStart(2,'0');el.appendChild(s);
    const lb=wait&&m.from===P&&!navigator.onLine?'電波がつながったら送ります':readLabel(m);if(lb){const b=document.createElement('button');b.type='button';b.className='rd'+(readers(m).no.length?'':' all');b.textContent=lb+' ▸';b.onclick=()=>openSheet(id);el.appendChild(b)}
    $('msgs').appendChild(el)});
  if(sheetId)fillSheet()}
// 画面を本当に見ているときだけ「読んだ」にする（ポケットの中・ほかのアプリを見ている間は付けない）
function markRead(){if(!room||document.visibilityState!=='visible')return;if(HSOK&&self.hsYomu)hsYomu(room);
  MSGS.forEach(x=>{if(x.m.from!==P&&!(x.m.readBy||[]).includes(P))x.ref.update({readBy:firebase.firestore.FieldValue.arrayUnion(P)}).catch(()=>{})});}
document.addEventListener('visibilitychange',markRead);
// 押すと「まだの人」「読んだ人」を名前で出す
function openSheet(id){sheetId=id;fillSheet();$('sheet').classList.remove('hide')}
function closeSheet(){sheetId=null;$('sheet').classList.add('hide')}
function fillSheet(){const x=MSGS.find(v=>v.id===sheetId);if(!x)return closeSheet();const c=readers(x.m);$('sheetmsg').textContent=x.m.text;
  const put=(id,a,none)=>{$(id).textContent='';(a.length?a:[{name:none,none:1}]).forEach(v=>{const d=document.createElement('div');d.className='nm'+(v.none?' none':'');d.textContent=v.name;$(id).appendChild(d)})};
  $('noT').textContent='まだの人 '+c.no.length+'人';$('yesT').textContent='読んだ人 '+c.yes.length+'人';put('noL',c.no,'いません');put('yesL',c.yes,'まだいません')}
$('sheetx').onclick=closeSheet;$('sheet').onclick=e=>{if(e.target===$('sheet'))closeSheet()};
$('back').onclick=()=>{if(unsub)unsub();unsub=null;room=null;wait=0;closeSheet();$('msheet').classList.add('hide');$('talk').classList.add('hide');$('home').classList.remove('hide');$('title').textContent='kaline';history.replaceState(null,'',location.pathname)};
$('send').onclick=async()=>{const t=$('txt').value.trim();if(!t||!room||!me)return;$('txt').value='';const r=room;
  const ref=db.collection('rooms/'+r+'/messages').doc();RQ.set([...RQ.get(),{r,m:ref.id,t:Date.now()}]);try{await ref.set({text:t.slice(0,2000),from:P,fromName:me.name,at:firebase.firestore.FieldValue.serverTimestamp(),readBy:[P]})}catch(e){RQ.set(RQ.get().filter(y=>y.m!==ref.id));$('txt').value=t;$('err').textContent='送れませんでした。もう一度「送る」を押してください';return}
  $('err').textContent='';
  // 通知の窓口へ（相手のスマホを鳴らす）。だれが送ったかは窓口が本人の印（idToken）で確かめる。画面は待たない
  ringNow()};
// 相手のスマホを鳴らす。電波が切れた・途中で閉じたときのために、鳴らし終わるまでスマホに控えておき、次に開いたときにやり直す
const RQ={get(){try{return JSON.parse(LS.get('ring')||'[]')}catch(e){return[]}},set(a){LS.set('ring',JSON.stringify(a.slice(-30)))}};
let ringing=0;
async function ringNow(){if(ringing)return;ringing=1;try{for(const x of RQ.get()){if(Date.now()-x.t>864e5){RQ.set(RQ.get().filter(y=>y.m!==x.m));continue}
    const r=await fetch(self.NOTIFY_URL,{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'talkPush',args:[x.r,x.m,await firebase.auth().currentUser.getIdToken()]})});
    const j=await r.json();if(j&&j.ok)RQ.set(RQ.get().filter(y=>y.m!==x.m));else break}}catch(e){}finally{ringing=0}
  if(RQ.get().length)setTimeout(ringNow,15000)}
addEventListener('online',ringNow);
// ===== 組織図（2026-12-22 勝江さん「ラインワークスみたいに組織図で」）=====
// org/tree＝{depts:[{id,name,up}],people:[{p,name,d,role}]}。書くのは会社アカウントのプログラムだけ
let ORG={depts:[],people:[]},NAME={},PICK=new Set(),DEPT=null,OPEN=new Set(),ADD=null,wait=0,mk=0;
const nameOf=p=>p===P?'自分':(NAME[p]||'名前なし');
// 1対1は相手の名前、グループは付けた名前
function roomName(r){if(!r)return'トーク';if(r.kind==='d')return nameOf((r.members||[]).find(p=>p!==P));return r.name||'トーク'}
function head(){const r=ROOMS[room];$('title').textContent=roomName(r);$('mem').textContent='👥 '+((r&&r.members)||[]).length+'人';$('mem').classList.toggle('hide',!r||r.kind==='d')}
// d は部署1つでも、いくつか（配列）でもよい（ラインワークスと同じ）
const dl=x=>[].concat(x.d||[]);
const under=id=>{const ids=[id];for(let i=0;i<ids.length;i++)ORG.depts.filter(d=>d.up===ids[i]&&!ids.includes(d.id)).forEach(d=>ids.push(d.id));return [...new Set(ORG.people.filter(x=>dl(x).some(i=>ids.includes(i))).map(x=>x.p))]};
const canPick=p=>p!==P&&!(ADD&&ROOMS[ADD]&&ROOMS[ADD].members.includes(p));
function openOrg(add){ADD=add||null;PICK=new Set();DEPT=null;$('orgq').value='';$('gn').value='';mk=0;OPEN=new Set(ORG.depts.filter(d=>!d.up).map(d=>d.id));
  $('home').classList.add('hide');$('talk').classList.add('hide');$('org').classList.remove('hide');$('title').textContent=add?'人を足す':'だれと話す';drawOrg();scrollTo(0,0)}
function el(t,c,x){const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;if(t==='button')e.type='button';return e}
function person(x){const b=el('button','pr'+(PICK.has(x.p)?' on':''));b.append(el('i','',PICK.has(x.p)?'✓':''),el('span','',x.name));const me=x.p===P,inn=!me&&!canPick(x.p);if(me||inn||x.role)b.append(el('small','',me?'自分':inn?'もう入っています':x.role));
  b.setAttribute('aria-pressed',PICK.has(x.p));if(!canPick(x.p))b.disabled=true;else b.onclick=()=>{PICK.has(x.p)?PICK.delete(x.p):PICK.add(x.p);DEPT=null;mk=0;drawOrg()};return b}
function dept(d){const box=el('div','dp'),h=el('div','dh'),ps=under(d.id),can=ps.filter(canPick),all=can.length&&can.every(p=>PICK.has(p)),o=OPEN.has(d.id);
  const n=el('button','nm1',(o?'▼ ':'▶ ')+d.name+'（'+ps.length+'人）');n.setAttribute('aria-expanded',o);n.onclick=()=>{o?OPEN.delete(d.id):OPEN.add(d.id);drawOrg()};
  const a=el('button','al'+(all?' on':''),all?'✓ 全員':'全員');a.disabled=!can.length;a.onclick=()=>{can.forEach(p=>all?PICK.delete(p):PICK.add(p));DEPT=!all&&PICK.size===can.length?d.id:null;mk=0;drawOrg()};
  h.append(n,a);box.append(h);if(o){ORG.people.filter(x=>dl(x).includes(d.id)).forEach(x=>box.append(person(x)));ORG.depts.filter(x=>x.up===d.id).forEach(x=>box.append(dept(x)))}return box}
function drawOrg(){const q=$('orgq').value.replace(/\s/g,''),T=$('tree');T.textContent='';
  if(q){const box=el('div','dp');const hit=ORG.people.filter(x=>x.name.replace(/\s/g,'').includes(q));hit.forEach(x=>box.append(person(x)));if(!hit.length)box.append(el('div','nm none','見つかりません'));T.append(box)}
  else if(!ORG.people.length)T.append(el('div','nm none','名簿はまだ入っていません'));else ORG.depts.filter(d=>!d.up).forEach(d=>T.append(dept(d)));
  const n=PICK.size;$('picked').textContent=n?'選んだ人 '+n+'人：'+[...PICK].map(nameOf).join('、'):'話したい人を選んでください';
  $('gname').classList.toggle('hide',!mk);const g=$('orggo');g.disabled=!n;g.textContent=!n?'トークを始める':ADD?n+'人を足す':n===1?nameOf([...PICK][0])+'さんとトーク':mk?'この名前で作る':n+'人のグループを作る'}
$('toOrg').onclick=()=>openOrg();$('orgq').oninput=drawOrg;
$('orgback').onclick=()=>{$('org').classList.add('hide');if(ADD)openRoom(ADD);else{$('home').classList.remove('hide');$('title').textContent='kaline'}};
let busy=0;$('orggo').onclick=async()=>{const a=[...PICK];if(!a.length||busy)return;
  if(!ADD&&a.length>1&&!mk){mk=1;const d=ORG.depts.find(x=>x.id===DEPT);$('gn').value=d?d.name:a.slice(0,3).map(nameOf).join('、')+(a.length>3?'ほか':'');drawOrg();return}
  busy=1;try{
    if(ADD){const id=ADD;const u={members:firebase.firestore.FieldValue.arrayUnion(...a)};a.forEach(p=>u['joined.'+p]=firebase.firestore.FieldValue.serverTimestamp());await db.doc('rooms/'+id).update(u);openRoom(id);return}
    const g=a.length>1,ms=[P,...a].sort(),id=g?db.collection('rooms').doc().id:'d_'+ms.join('_');
    if(!ROOMS[id]){const r={kind:g?'g':'d',members:ms,by:P,at:firebase.firestore.FieldValue.serverTimestamp(),unread:{}};if(g){r.name=$('gn').value.trim().slice(0,40)||'グループ';if(DEPT)r.dept=DEPT}
      await db.doc('rooms/'+id).set(r);if(!ROOMS[id])ROOMS[id]=r;wait=1}
    openRoom(id)}catch(e){$('picked').textContent='できませんでした。電波のある所でもう一度押してください'}finally{busy=0}};
// 入っている人：見る・足す・抜ける。外せるのは作った人だけ
function drawMem(){const r=ROOMS[room];if(!r)return;$('mT').textContent='入っている人 '+r.members.length+'人';$('mL').textContent='';
  r.members.forEach(p=>{const d=el('div','nm',nameOf(p));if(r.by===P&&p!==P&&!r.dept){const b=el('button','','外す');b.onclick=()=>{if(b.textContent==='外す'){b.textContent='本当に外す';return}db.doc('rooms/'+room).update({members:firebase.firestore.FieldValue.arrayRemove(p)}).then(drawMem).catch(()=>{b.textContent='できません'})};d.append(b)}$('mL').append(d)});
  $('madd').classList.toggle('hide',!!r.dept);$('mleave').classList.toggle('hide',!!r.dept);$('mleave').textContent='このグループを抜ける'}
$('mem').onclick=()=>{drawMem();$('msheet').classList.remove('hide')};$('mx').onclick=()=>$('msheet').classList.add('hide');
$('madd').onclick=()=>{$('msheet').classList.add('hide');openOrg(room)};
$('mleave').onclick=()=>{const b=$('mleave');if(b.textContent!=='本当に抜ける'){b.textContent='本当に抜ける';return}const id=room;$('msheet').classList.add('hide');$('back').onclick();db.doc('rooms/'+id).update({members:firebase.firestore.FieldValue.arrayRemove(P)}).catch(()=>{})};
