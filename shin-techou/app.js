// 新しい手帳（土台）：開いた瞬間に前回の分を出し、届いた分で差し替える
// 同じ置き場所（katsue-king.github.io）にほかの手帳もあるので、スマホに残す物の名前は必ず「nt_」で始める
const $=id=>document.getElementById(id);
const LS={get(k){try{return localStorage.getItem('nt_'+k)}catch(e){return null}},set(k,v){try{localStorage.setItem('nt_'+k,v)}catch(e){}}};
// その人専用のリンク：#p=人の番号&k=長い鍵。# の後ろは置き場所のサーバーに送られない。読んだらすぐ画面の上から消す
const HP=new URLSearchParams(location.hash.slice(1));
if(HP.get('p')&&(HP.get('k')||'').length>=32){LS.set('p',HP.get('p'));LS.set('k',HP.get('k'));history.replaceState(null,'',location.pathname)}
addEventListener('hashchange',()=>{if(/[#&]k=/.test(location.hash))location.reload()}); // 開きっぱなしの画面で専用リンクを開いたとき
const P=LS.get('p'),K=LS.get('k');
function drawHome(h){$('who').textContent=h.name?h.name+'さん':'';$('load').textContent=h.load??'—';$('course').textContent=h.course?h.course+'コース':''}
// 1) まずスマホに残っている前回の画面をすぐ出す（待たない）
try{const c=JSON.parse(LS.get('home')||'null');if(c&&P)drawHome(c)}catch(e){}
// 画面が出るまでの秒を、試し版の間だけ下に出す
try{new PerformanceObserver(l=>{const e=l.getEntriesByName('first-contentful-paint')[0];if(e)$('sec').textContent='画面が出るまで '+(e.startTime/1000).toFixed(2)+'秒'}).observe({type:'paint',buffered:true})}catch(e){}
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js');
if(navigator.clearAppBadge)navigator.clearAppBadge().catch(()=>{});
let db=null,me=null,room=null,unsub=null;
const js=u=>new Promise((ok,ng)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=ng;document.head.appendChild(s)});
if(P&&K)start().catch(()=>{$('state').textContent='つながりません。電波のある所で開き直してください'});
else $('state').textContent='この画面は試し版です。まだ中身は入っていません';
async function start(){
  const B='https://www.gstatic.com/firebasejs/10.12.2/firebase-';
  await js(B+'app-compat.js');await Promise.all([js(B+'auth-compat.js'),js(B+'firestore-compat.js')]);
  firebase.initializeApp(self.FIREBASE_CONFIG);
  db=firebase.firestore();await db.enablePersistence({synchronizeTabs:true}).catch(()=>{});
  const u=(await firebase.auth().signInAnonymously()).user;
  // 2) この端末を登録する（鍵が合わなければ、ここで断られて何も読めない）
  const dref=db.doc('devices/'+u.uid);const d=await dref.get();
  if(!d.exists)await dref.set({p:P,k:K,at:firebase.firestore.FieldValue.serverTimestamp()});
  // 3) その人の今日の分をリアルタイムで受ける
  db.doc('people/'+P).onSnapshot(s=>{me=s.data()||{};const h={name:me.name,load:me.load,course:me.course};LS.set('home',JSON.stringify(h));drawHome(h);$('state').textContent=''},no);
  db.collection('rooms').where('members','array-contains',P).onSnapshot(q=>{
    $('rooms').textContent='';q.forEach(x=>{const r=x.data(),n=(r.unread&&r.unread[P])||0;
      const el=document.createElement('div');el.className='room';const a=document.createElement('span');a.textContent=r.name||'トーク';el.appendChild(a);
      if(n){const b=document.createElement('span');b.className='badge';b.textContent=n;el.appendChild(b)}
      el.onclick=()=>openRoom(x.id,r.name);$('rooms').appendChild(el)})},no);
  setupBell(dref);
  const h=location.hash.match(/^#talk\/([A-Za-z0-9_-]+)/);if(h)openRoom(h[1],'');
}
function no(){$('state').textContent='この端末は登録されていません'}
function openRoom(id,name){room=id;$('home').classList.add('hide');$('talk').classList.remove('hide');$('title').textContent=name||'トーク';
  if(unsub)unsub();
  unsub=db.collection('rooms/'+id+'/messages').orderBy('at').limitToLast(80).onSnapshot(q=>{$('msgs').textContent='';
    q.forEach(d=>{const m=d.data(),el=document.createElement('div');el.className='m'+(m.from===P?' me':'');
      const t=m.at&&m.at.toDate?m.at.toDate():new Date();el.textContent=m.text;
      const s=document.createElement('small');s.textContent=(m.fromName||'')+' '+t.getHours()+':'+String(t.getMinutes()).padStart(2,'0')+(m.from===P&&m.readBy&&m.readBy.length>1?'　既読'+(m.readBy.length-1):'');
      el.appendChild(s);$('msgs').appendChild(el);
      if(m.from!==P&&!(m.readBy||[]).includes(P))d.ref.update({readBy:firebase.firestore.FieldValue.arrayUnion(P)}).catch(()=>{})});
    scrollTo(0,document.body.scrollHeight);
    db.doc('rooms/'+id).update({['unread.'+P]:0}).catch(()=>{})},no)}
$('back').onclick=()=>{if(unsub)unsub();room=null;$('talk').classList.add('hide');$('home').classList.remove('hide');$('title').textContent='配送手帳';history.replaceState(null,'',location.pathname)};
$('send').onclick=async()=>{const t=$('txt').value.trim();if(!t||!room||!me)return;$('txt').value='';const r=room;
  const ref=await db.collection('rooms/'+r+'/messages').add({text:t.slice(0,2000),from:P,fromName:me.name,at:firebase.firestore.FieldValue.serverTimestamp(),readBy:[P]});
  // 通知の窓口へ（相手のスマホを鳴らす）。だれが送ったかは窓口が本人の印（idToken）で確かめる。画面は待たない
  if(self.NOTIFY_URL)fetch(self.NOTIFY_URL,{method:'POST',mode:'no-cors',body:JSON.stringify({room:r,msg:ref.id,idToken:await firebase.auth().currentUser.getIdToken()})}).catch(()=>{})};
async function setupBell(dref){if(!('Notification'in window)||!self.VAPID_KEY||!self.NOTIFY_URL)return;
  const go=async()=>{const p=await Notification.requestPermission();if(p!=='granted')return;
    await js('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
    const reg=await navigator.serviceWorker.ready;const tok=await firebase.messaging().getToken({vapidKey:self.VAPID_KEY,serviceWorkerRegistration:reg});
    if(tok)await dref.update({fcm:tok});$('bell').classList.add('hide')};
  if(Notification.permission==='granted')go();else{$('bell').classList.remove('hide');$('bell').onclick=go}}
