// まとめて送る（2026-12-25 立案者：部長「階層ごとにまとめておくれるようにもしてよ」）
// 組織図の部・エリア・役・コースごとに、同じ文を「1人ずつ」に送る。グループは作らない。返事は、送った人にだけ返る
// ・文の番号を先に決めてスマホに控え（tt_mtm）、「まだ無い時だけ作る」で送る。途中で切れても、続きから送り、2回は届かない
// ・知らせは、文を全部送ったあと、1人ずつ順に鳴らす（窓口を詰まらせない）
// ・本人だけに見える集まり（zZen）には、入っている人の中で、上の2つの役の人だけが送れる
// ・使える人：社長と配送部の部長＝全部（2026-12-25 社長も）。どちらも、通っていい道で「話せる」相手だけに届く。エリア長＝自分のエリア・そのコースと、エリア長どうし。ほかの人にはボタンが出ない
self.MTM=(()=>{
const w=(a,b)=>KANA?b:a,gyo=a=>{const s=el('span');s.append(...a);return s},nin=n=>n+NIN(),kt=(...a)=>a.filter(Boolean).map(x=>el('span','kt',x)),ST=()=>firebase.firestore.FieldValue.serverTimestamp(),mat=ms=>new Promise(o=>setTimeout(o,ms));
const naH=x=>KANA&&x.yomi?kana(x.yomi):x.name,naP=p=>{const x=ZEN&&zZen().people.find(v=>v.p===p);return x?naH(x):nameOf(p)};
const BU=id=>(zZen().depts||[]).find(d=>d.id===id)||{},naD=id=>{const d=BU(id);return KANA&&d.yomi?kana(d.yomi):d.name||''},CO=id=>(ZEN.courses||[]).find(c=>c.id===id)||{},naC=c=>KANA&&c.yomi?kana(c.yomi).split(' ')[0]:c.name;
/* ---- だれが、どこへ送れるか ---- */
const shita=id=>{const a=[id];for(let i=0;i<a.length;i++)(zZen().depts||[]).forEach(d=>{if(d.up===a[i]&&!a.includes(d.id))a.push(d.id)});return a};
function yaku(){const x=ZEN&&P&&(zZen().people||[]).find(v=>v.p===P);if(!x)return null;const d=dl(x);if(x.role==='部長'&&d.includes('hai')||x.role==='社長'&&d.includes('top'))return{z:1};
  if(x.role==='エリア長'){const e=d.find(i=>BU(i).up==='hai'&&!zKan(i)&&i!=='donichi');if(e)return{e}}return null}
const yoi=t=>{const y=yaku();if(!y||!t)return false;if(t.k==='d'&&zKan(t.id))return true;if(t.k==='d'&&!BU(t.id).id)return false;if(y.z||t.k==='cho')return true;const s=shita(y.e);return t.k==='d'?s.includes(t.id):t.k==='c'?t.cs.length>0&&t.cs.every(c=>s.includes(CO(c).up)):false};
const hashiru=cs=>{const K=zKyou();return new Set(cs.flatMap(c=>K[c]||[]))};
/** 届け先の人。1人が2つ以上の部に入っていても1回だけ。aru＝届く人、nai＝まだ kaline を入れていない人 */
function hito(t){const H=zZen().people||[];let a=[];
  if(t.k==='zen')a=H;else if(t.k==='cho')a=H.filter(zCho);else if(t.k==='han'){const s=shita(t.id);a=H.filter(x=>x.role==='班長'&&dl(x).some(i=>s.includes(i)))}
  else if(t.k==='c'){const h=hashiru(t.cs);a=H.filter(x=>h.has(x.i))}
  else{const s=shita(t.id),h=hashiru((ZEN.courses||[]).filter(c=>s.includes(c.up)).map(c=>c.id));a=H.filter(x=>dl(x).some(i=>s.includes(i))||!dl(x).length&&h.has(x.i))}
  a=a.filter(x=>x.p===P||(x.o||'o')==='o'); // 通っていい道：話を始められない人には、まとめても送らない
  if(!(t.k==='d'&&zKan(t.id)))a=a.filter(x=>x.p||!/^g/.test(x.i)); // 集まりの紙にだけ名前がある人は、ほかの所の人数に入れない
  const m=new Set([P]);return{aru:a.filter(x=>x.p&&!m.has(x.p)&&m.add(x.p)),nai:a.filter(x=>!x.p)}}
const naT=t=>t.k==='zen'?w('会社全部','かいしゃ ぜんぶ'):t.k==='cho'?w('エリア長','えりあちょう'):t.k==='han'?naD(t.id)+w('の班長','の はんちょう'):t.k==='c'?t.cs.map(c=>naC(CO(c))).join('・')+w('コース',' こーす'):naD(t.id);
const onaji=(a,b)=>a.k===b.k&&a.id===b.id&&a.k!=='c';
/* ---- 組織図のボタン（今見ている所に1つ） ---- */
function botan(T,bu,ima){const y=yaku();if(!y)return;let t={k:'d',id:ima};if(!yoi(t))t={k:'cho'};const n=hito(t).aru.length,b=el('button','mtB');b.innerHTML=GUMI;const s=el('span');
  if(n)s.append(...kt(naT(t)+w('に','に\u00a0'),w('まとめて送る','まとめて おくる'),w('（','（')+nin(n)+'）'));else{b.disabled=true;s.append(...kt(naT(t)+w('は、','は '),w('まだ届く人が','まだ とどく ひとが'),w('いません','いません')))}
  b.append(s);b.onclick=()=>hiraku(t);T.append(b)}
/* ---- 書く画面 ---- */
let T0=null,NUKI=new Set(),HIRO=0,CMI=0,FOTO=null,MATU=0;
function hiraku(t){if(!yoi(t))return;T0=t;NUKI=new Set();HIRO=0;CMI=0;$('mtErr').textContent='';$('mtMiL').classList.add('hide');kaku();$('mt').classList.remove('hide');$('mt').querySelector('.naka').scrollTop=0;fukaku()}
const erabareta=()=>hito(T0).aru.filter(x=>!NUKI.has(x.p));
function kaeruT(t){T0=t;NUKI=new Set();if(t.k!=='c')HIRO=0;kaku()}
function kaku(){const h=hito(T0),n=erabareta().length;
  $('mtNa').textContent='';$('mtNa').append(...(T0.k==='c'?T0.cs.map((c,i)=>naC(CO(c))+(i<T0.cs.length-1?'・':w('コース',' こーす'))):[naT(T0)]).flatMap(x=>kt(x)));if(T0.k==='c'&&!T0.cs.length)$('mtNa').textContent=w('コースを選んでください','こーすを えらんで ください');
  $('mtN').textContent=w('届く人 ','とどく ひと ')+nin(n);$('mtKae').textContent='';$('mtKae').append(...kt(HIRO?w('これで決める','これに する'):w('送る所を変える','おくる ところを かえる')));
  $('mtSen').classList.toggle('hide',!HIRO);if(HIRO)sentaku();
  $('mtH').textContent=h.aru.length?w('名前を押すと、外せます','なまえを おすと はずせます'):w('届く人がいません','とどく ひとが いません');
  const L=$('mtL');L.textContent='';h.aru.forEach(x=>{const no=NUKI.has(x.p),b=el('button','mtP'+(no?' no':''));b.append(el('i','','✓'),el('span','kt',naH(x)));b.setAttribute('aria-pressed',!no);b.onclick=()=>{no?NUKI.delete(x.p):NUKI.add(x.p);kaku()};L.append(b)});
  const M=$('mtMi'),ML=$('mtMiL');M.classList.toggle('hide',!h.nai.length);if(!h.nai.length)ML.classList.add('hide');M.textContent='';M.append(el('span'));M.firstChild.append(...kt(w('まだkalineが無くて','まだ かりんが なくて'),w('届かない人 ','とどかない ひと ')+nin(h.nai.length)));
  ML.textContent='';h.nai.forEach((x,i)=>ML.append(el('span','kt',naH(x)+(i<h.nai.length-1?'、':'')),' '));
  $('mtMae').classList.toggle('hide',!JOBS.length);$('mtT').placeholder=w('ここに書く','ここに かく');$('mtGo').disabled=!n;$('mtGo').textContent=n?w(nin(n)+'へ送る',nin(n)+'へ おくる'):w('送る','おくる');
  $('mtPh').classList.toggle('hide',!FOTO);if(FOTO)$('mtPhI').src=FOTO.th}
function sentaku(){const y=yaku(),S=$('mtSen');S.textContent='';const dan=(d,a)=>{if(!a.length)return;S.append(el('h2','',d));const r=el('div');S.append(r);a.forEach(([t,f])=>{const n=hito(t).aru.length,on=f?t.cs.every(c=>T0.k==='c'&&T0.cs.includes(c)):onaji(t,T0),b=el('button','mtS'+(on?' on':''));b.append(...kt(f?naC(CO(t.cs[0])):naT(t)),el('small','',nin(n)));b.disabled=!n;b.setAttribute('aria-pressed',on);b.onclick=()=>f?f(t.cs[0]):kaeruT(t);r.append(b)})};
  const D=zZen().depts.filter(d=>d.id!=='donichi'),d=x=>({k:'d',id:x.id});
  if(y.z){dan(w('会社と部','かいしゃと ぶ'),[[{k:'zen'}],...D.filter(x=>!x.up).map(x=>[d(x)])]);dan(w('エリアなど','えりあなど'),D.filter(x=>x.up==='hai').flatMap(x=>[x,...D.filter(z=>z.up===x.id)]).map(x=>[d(x)]));dan(w('製造部の班','せいぞうぶの はん'),D.filter(x=>x.up==='sei').map(x=>[d(x)]))}
  else dan(w('自分のエリアなど','じぶんの えりあなど'),D.filter(x=>shita(y.e).includes(x.id)||zKan(x.id)).map(x=>[d(x)]));
  dan(w('役','やく'),[[{k:'cho'}],...(y.z?['hai','sei'].map(id=>({k:'han',id})).filter(t=>{const h=hito(t);return h.aru.length+h.nai.length}).map(t=>[t]):[])]);
  // コース：きょう担当がいるコースだけ。いくつでも選べる
  const K=zKyou(),C=(ZEN.courses||[]).filter(c=>(K[c.id]||[]).length&&(y.z||shita(y.e).includes(c.up))),osu=c=>{const a=T0.k==='c'?[...T0.cs]:[],i=a.indexOf(c);i<0?a.push(c):a.splice(i,1);kaeruT({k:'c',cs:a})};
  if(C.length&&!CMI&&T0.k!=='c'){const b=el('button','btn sub');b.append(gyo(kt(w('コースで選ぶ','こーすで えらぶ'),w('（今日の担当）','（きょうの たんとう）'))));b.onclick=()=>{CMI=1;kaku()};S.append(b)}
  else [...new Set(C.map(c=>c.up))].forEach(u=>dan(naD(u)+w('のコース（今日の担当）','の こーす（きょうの たんとう）'),C.filter(c=>c.up===u).map(c=>[{k:'c',cs:[c.id]},osu])))}
$('mtKae').onclick=()=>{HIRO=HIRO?0:1;CMI=0;kaku()};$('mtMi').onclick=()=>$('mtMiL').classList.toggle('hide');$('mtB').onclick=$('mtjB').onclick=$('mtkNo').onclick=()=>modoru();
const nobiru=()=>{const t=$('mtT');t.style.height='auto';t.style.height=Math.min(t.scrollHeight+4,innerHeight*.34)+'px';if($('mtErr').textContent)$('mtErr').textContent=''};$('mtT').oninput=nobiru;
$('mtCam').onclick=()=>{if(YNG){$('mtErr').textContent='写真は、まだ準備中です';return}$('mtF').click()};
$('mtF').onchange=async()=>{const f=$('mtF').files[0];$('mtF').value='';if(!f)return;$('mtErr').textContent='';try{FOTO=await chiiPH(f);kaku()}catch(e){$('mtErr').textContent=w('この写真は開けませんでした。別の写真を選んでください','この しゃしんは ひらけません。ほかの しゃしんを えらんで ください')}};$('mtPhX').onclick=()=>{FOTO=null;kaku()};
/* ---- 送る前の確かめ ---- */
$('mtGo').onclick=()=>{const a=erabareta(),t=$('mtT').value.trim();$('mtErr').textContent='';if(!me||!me.name){$('mtErr').textContent=w('まだつながっていません。少し待って、もう一度押してください','まだ つながって いません。すこし まって もういちど おして ください');return}
  if(!t&&!FOTO){$('mtErr').textContent=w('先に文を書いてください','さきに ぶんを かいて ください');$('mtT').focus();return}if(!a.length||!yoi(T0))return;
  $('mtT').blur();$('mtkN').textContent=w(nin(a.length)+'に送ります',nin(a.length)+'に おくります');$('mtkH').textContent='';$('mtkH').append(...kt(w('1人ずつに届きます。','1にんずつに とどきます。'),w('返事は、あなただけに','へんじは あなただけに'),w('届きます。','とどきます。')));
  $('mtkL').textContent='';a.forEach(x=>$('mtkL').append(el('span','',naH(x))));$('mtkT').textContent=t;$('mtkP').classList.toggle('hide',!FOTO);if(FOTO)$('mtkP').src=FOTO.img;$('mtk').classList.remove('hide');$('mtk').querySelector('.naka').scrollTop=0;MATU=Date.now()+450;fukaku()};
$('mtkOk').onclick=()=>{if(Date.now()<MATU||!deteru('mtk')||!yoi(T0))return;okuridasu(erabareta(),$('mtT').value.trim(),FOTO)};
/* ---- 控え：x＝1人分。s 1=送れた -1=送れない／h=入れ物へ渡した／n=鳴らした／k 1=消す 2=消えた／y=読んだ／a=文の時刻／o=音が出ない ---- */
let JOBS=[];try{JOBS=JSON.parse(LS.get('mtm')||'[]')}catch(e){}
const shimau=()=>{const s=JSON.stringify(JOBS);LS.set('mtm',s);return LS.get('mtm')===s};
const phK=id=>new URL('mt-photo-'+id,location.href).pathname,URAc=()=>caches.open('tt-ura');
const modosu=n=>new Promise(ok=>{n=Math.min(n,FU);if(n<1)return ok();addEventListener('popstate',()=>setTimeout(ok),{once:true});FU-=n-1;TOBI=1;history.go(-n)});
async function okuridasu(a,t,ph){if(!a.length||!me||!me.name)return;
  const id='j'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),j={id,t:((ph?'（写真）':'')+t).slice(0,2000),na:naT(T0),at:Date.now(),ph:ph?1:0,to:a.map(x=>({p:x.p,r:'d_'+[P,x.p].sort().join('_'),m:db.collection('rooms').doc().id}))},mae=JOBS;
  JOBS=[j,...JOBS].filter((v,i)=>i<20||v.to.some(nokoru));if(!shimau()){JOBS=mae;shimau();modoru();$('mtErr').textContent=w('スマホの空きが無くて送れません','すまほの あきが なくて おくれません');return}
  $('mtk').classList.add('hide');$('mt').classList.add('hide');orgTojiru();$('mtT').value='';nobiru();FOTO=null;miseru(id);modosu(FU-1);
  if(ph)try{await(await URAc()).put(phK(id),new Response(JSON.stringify(ph)))}catch(e){PHO[id]=ph}
  if(!navigator.onLine)ura(j);hashire()}
const PHO={};const foto=async j=>{if(!j.ph)return null;if(!PHO[j.id]){const r=await(await URAc()).match(phK(j.id));PHO[j.id]=r?await r.json():null}return PHO[j.id]};
/** 圏外のまま画面を閉じても、電波が戻ったら裏で送る（sw.js）。文の番号は同じなので、画面と重なっても2回は届かない */
function ura(j){if(self.JIMU)return;try{const u=firebase.auth().currentUser,C=self.FIREBASE_CONFIG;URA(l=>[...l.filter(y=>y.g!==j.id),...j.to.filter(x=>!x.s&&!x.k).map(x=>({g:j.id,r:x.r,m:x.m,text:j.t,from:P,fromName:me.name,rt:u&&u.refreshToken||'',key:C.apiKey,pj:C.projectId,nu:self.NOTIFY_URL||'',...(j.ph?{phk:phK(j.id)}:{}),...(ROOMS[x.r]?{}:{mem:[P,x.p].sort()})}))]).then(()=>navigator.serviceWorker.ready).then(s=>s.sync&&s.sync.register('tk-mada')).catch(()=>{})}catch(e){}}
const uraNuku=ms=>URA(l=>l.filter(y=>!ms.includes(y.m))).catch(()=>{});
const nokoru=x=>!x.s&&!x.k||x.k===1||x.s===1&&!x.n&&!x.k,kinshi=e=>e&&e.code==='permission-denied';
/* ---- 送る（5人ずつ） → 鳴らす（1人ずつ） ---- */
const FL=new Set();let okuT=0,naT_=0,YOYAKU=0;
async function okuru1(j,x){if(FL.has(x.m)||x.k||x.s||!navigator.onLine)return;FL.add(x.m);try{
    if(!ROOMS[x.r])await db.doc('rooms/'+x.r).set({kind:'d',members:[P,x.p].sort(),by:P,at:ST(),unread:{}}).catch(e=>{if(!kinshi(e))throw e}); // もう有る時は断られるだけ
    if(x.k)return;const f=await foto(j),R=db.doc('rooms/'+x.r+'/messages/'+x.m),o={text:j.t,from:P,fromName:me.name,at:ST(),readBy:[P]};if(f){o.th=f.th;x.h=1;await db.doc('rooms/'+x.r+'/photos/'+x.m).set({from:P,img:f.img,at:ST()}).catch(e=>{if(!kinshi(e))throw e})}if(x.k)return;
    if(!x.h){x.h=1;shimau()}let ng=0;await R.set(o).catch(e=>{if(!kinshi(e))throw e;ng=1});
    const d=await R.get();if(d.exists&&!d.metadata.hasPendingWrites){x.s=1;x.a=tms(d.data().at)}else if(ng)x.s=-1;
  }catch(e){}finally{FL.delete(x.m);shimau();egaku()}}
/** 消す：届いた文は、今の1対1と同じ決まり（控えを残して中身を空に）。まだ渡していない分は、送らない */
async function keshi1(j,x){if(FL.has(x.m)||x.k!==1||!navigator.onLine)return;FL.add(x.m);try{const R=db.doc('rooms/'+x.r+'/messages/'+x.m),d=await R.get();
    if(!d.exists||d.data().del)x.k=2;else if(!d.metadata.hasPendingWrites){const v=d.data(),b=db.batch();b.set(db.doc('rooms/'+x.r+'/kesu/'+x.m),{from:P,text:v.text,at:v.at,kat:ST()});b.update(R,{text:'',th:'',del:true});await b.commit();x.k=2}
  }catch(e){if(kinshi(e))x.k=x.h||x.s?3:2}finally{FL.delete(x.m);shimau();egaku()}}
const narabe=async(a,n,f)=>{const q=[...a];await Promise.all([...Array(n)].map(async()=>{while(q.length)await f(q.shift())}))};
async function hashire(){clearTimeout(YOYAKU);if(!db||!me||!me.name)return;narasu();if(okuT)return;okuT=1;try{
    if(navigator.onLine){await narabe(JOBS.flatMap(j=>j.to.filter(x=>!x.s&&!x.k).map(x=>[j,x])),5,async([j,x])=>{await okuru1(j,x);if(x.s)uraNuku([x.m])});
      await narabe(JOBS.flatMap(j=>j.to.filter(x=>x.k===1).map(x=>[j,x])),5,([j,x])=>keshi1(j,x))}
    for(const j of JOBS)if(j.ph&&!j.to.some(x=>!x.s&&!x.k)){delete PHO[j.id];URAc().then(c=>c.delete(phK(j.id))).catch(()=>{})}
  }catch(e){}finally{okuT=0}egaku();narasu();if(JOBS.some(j=>j.to.some(nokoru))){clearTimeout(YOYAKU);YOYAKU=setTimeout(hashire,navigator.onLine?5e3:3e4)}}
async function narasu(){if(naT_||!navigator.onLine)return;naT_=1;try{for(;;){const x=JOBS.slice().reverse().flatMap(j=>j.to).find(x=>x.s===1&&!x.n&&!x.k);if(!x||!navigator.onLine)break;
      if(yonda1(x)||Date.now()-(x.a||0)>864e5){x.n=1;shimau();continue}
      const q=await fetch(self.NOTIFY_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'talkPush',args:[x.r,x.m,await firebase.auth().currentUser.getIdToken(),'na']}),signal:AbortSignal.timeout?AbortSignal.timeout(4e4):undefined}),r=await q.json();if(!r||!r.ok)break;
      x.n=1;if(r.result&&(r.result.nashi||[]).length)x.o=1;shimau();egaku();await mat(250)}}catch(e){}finally{naT_=0}}
addEventListener('online',()=>hashire());addEventListener('offline',()=>egaku());
/* ---- 読んだ人（1対1の「どこまで読んだか」をそのまま見る） ---- */
const yonda1=x=>{if(x.y)return true;if(x.s!==1||!x.a)return false;if(tms((YO[x.r]||{})[x.p])>=x.a||((LAST[x.r]||{}).a||[]).some(m=>m.from===P&&tms(m.at)===x.a&&(m.readBy||[]).includes(x.p))){x.y=1;return true}return false};
const henji=x=>{if(!x.a)return'';const a=((LAST[x.r]||{}).a||[]).filter(m=>m.from===x.p&&!m.del&&tms(m.at)>x.a);return a.length?mijika(a[a.length-1].text):''};
const kazoe=j=>{const a=j.to.filter(x=>x.k!==2);return{n:a.length,y:a.filter(yonda1).length,s:a.filter(x=>x.s===1).length,ng:a.filter(x=>x.s===-1).length,nk:a.filter(x=>!x.s&&!x.k).length,nr:a.filter(x=>x.s===1&&!x.n&&!x.k).length,ks:j.to.filter(x=>x.k===1).length,kz:!a.length}};
const yonB=c=>w(c.n+'人のうち、'+c.y+'人が読みました',c.n+'にんの うち '+c.y+'にんが よみました');
/** 一覧の上の札：3日以内か、まだ終わっていない物だけ、新しい方から2つまで */
function ue(T,kakusu){JOBS.filter(j=>Date.now()-j.at<2592e5||j.to.some(nokoru)).filter(j=>!kazoe(j).kz).slice(0,2).forEach(j=>{const c=kazoe(j),b=el('button','mtC');b.append(el('b','',naKana(j)+w('へまとめて送った文','へ まとめて おくった ぶん')),el('em','',kakusu?w('文は隠しています','ぶんは かくしています'):mijika(j.t)),el('span','',c.nk?(navigator.onLine?w('送っています ','おくって います ')+c.s+'／'+c.n:w('電波が戻ると送ります','でんぱが もどると おくります')):yonB(c)));b.onclick=()=>{miseru(j.id);fukaku()};T.append(b)});if(!EH&&deteru('mtj'))kaku2()}
const naKana=j=>j.na;
/* ---- だれが読んだかの画面 ---- */
let MJ=null,KS=0,EG=0,EH=0,KATA='';
function miseru(id){MJ=id;KS=0;KATA='';kaku2();$('mtj').classList.remove('hide');$('mtj').scrollTop=0;kakunin2()}
/** 描き直し：続けて来ても0.1秒に1回。一覧の札も一緒に新しくする */
function egaku(){if(EG)return;EG=1;setTimeout(()=>{EG=0;if(deteru('home')&&me){EH=1;drawRooms();EH=0}if(deteru('mtj'))kaku2()},100)}
/** 前の画面の人は、文の方に「読んだ」を付けるので、開いた時に1回だけ見にいく */
async function kakunin2(){const j=JOBS.find(v=>v.id===MJ);if(!j||!db||!navigator.onLine)return;await narabe(j.to.filter(x=>x.s===1&&!x.k&&!yonda1(x)),5,async x=>{try{const d=await db.doc('rooms/'+x.r+'/messages/'+x.m).get();if(!d.exists)return;const v=d.data();if(v.del)x.k=2;if((v.readBy||[]).includes(x.p))x.y=1}catch(e){}});shimau();egaku()}
function kaku2(){const N=$('mtjN');if(MJ==='*'){if(KATA==='*'+JOBS.length)return;KATA='*'+JOBS.length;N.textContent='';JOBS.forEach(j=>{const c=kazoe(j),b=el('button','mtC'),d=new Date(j.at);b.append(el('b','',naKana(j)+w('へ　','へ　')+(d.getMonth()+1)+'/'+d.getDate()+' '+jikoku(d)),el('em','',mijika(j.t)),el('span','',c.kz?w('消しました','けしました'):yonB(c)));b.onclick=()=>miseru(j.id);N.append(b)});return}
  const j=JOBS.find(v=>v.id===MJ);if(!j)return;const y0=$('mtj').scrollTop,c=kazoe(j),kata=JSON.stringify([MJ,KS,c,KANA,navigator.onLine,j.to.map(x=>[x.s,x.k,x.o,x.y,henji(x)])]);if(N.firstChild&&kata===KATA)return;KATA=kata;N.textContent=''; // 変わっていない時は描き直さない（押している途中のボタンが消えないように）
  const d=new Date(j.at);
  N.append(el('p','ato',naKana(j)+w('へ　','へ　')+tlabel(j.at).replace(/^きのう.*/,'')+(d.toDateString()===new Date().toDateString()?'':'　'+jikoku(d))),el('div','bun',j.t));
  const sj=(t,k)=>N.append(Object.assign(el('p',k),{textContent:t}));
  if(c.kz)sj(w('全員の画面から消しました','ぜんいんの がめんから けしました'),'kaz');
  else{sj(yonB(c),'kaz');const b=el('div','mtY'),i=el('i');i.style.width=(c.n?c.y/c.n*100:0)+'%';b.append(i);N.append(b);
    sj(c.ks?(navigator.onLine?w('消しています…','けして います'):w('電波が戻ると消えます','でんぱが もどると きえます')):c.nk?(navigator.onLine?w('送っています ','おくって います ')+c.s+'／'+c.n:w('電波がありません。戻ると、続きから自動で送ります','でんぱが ありません。もどると じどうで おくります')):c.nr?w('全員に届きました。順に音を鳴らしています ','とどきました。じゅんに ならして います ')+(c.s-c.nr)+'／'+c.s:w(nin(c.s)+'に届きました',nin(c.s)+'に とどきました'),'ato')}
  const hako=(t,a,k)=>{if(!a.length)return;N.append(el('h2','',t+' '+nin(a.length)));const H=el('div','hako');N.append(H);a.forEach(x=>{const b=el('button','mtR'),s=el('span'),h=henji(x);s.append(naP(x.p));if(h)s.append(el('small','',w('返事：','へんじ：')+h));else if(k==='no'&&x.o)s.append(el('small','usu',w('音が出ないスマホです','おとが でない すまほです')));b.append(s,el('span','ya','›'));b.onclick=()=>heyaHe(x);H.append(b)})};
  const a=j.to.filter(x=>x.k!==2),ng=a.filter(x=>x.s===-1),r=a.filter(yonda1);
  if(ng.length){hako(w('送れなかった人','おくれなかった ひと'),ng);const b=el('button','btn on',w('この人たちに、もう一度送る','もういちど おくる'));b.onclick=()=>{ng.forEach(x=>{x.s=0});shimau();kaku2();hashire()};N.append(b)}
  hako(w('まだ読んでいない人','まだ よんで いない ひと'),a.filter(x=>x.s!==-1&&!yonda1(x)),'no');hako(w('読んだ人','よんだ ひと'),r.sort((p,q)=>!!henji(q)-!!henji(p)));
  if(!c.kz&&!c.ks){const b=el('button','btn abu hanasu');b.id='mtKesu';b.append(gyo(kt(KS?w('本当に','ほんとうに\u00a0'):'',KS?w(nin(c.n)+'の画面から消す',nin(c.n)+'の がめんから けす'):w('まとめて消す','まとめて けす'))));b.onclick=()=>{if(YNG){b.textContent=w('消すのは、まだ準備中です','けすのは まだ じゅんびちゅう');return}if(!KS){KS=1;kaku2();return}KS=0;kesu(j)};N.append(b);if(j.to.some(x=>x.k===3))sj(w('消せなかった人がいます。その人との話から、1つずつ消してください','けせなかった ひとが います'),'ato')}
  $('mtj').scrollTop=y0}
async function kesu(j){const te=j.to.filter(x=>!x.k&&!(x.s===-1));te.forEach(x=>{x.k=1});j.to.forEach(x=>{if(x.s===-1)x.k=2});shimau();kaku2();await uraNuku(te.map(x=>x.m));hashire()}
async function heyaHe(x){if(!ROOMS[x.r])return;$('mtj').classList.add('hide');$('mt').classList.add('hide');if(deteru('org'))orgTojiru();await modosu(FU);openRoom(x.r)}
$('mtMae').onclick=()=>{MJ='*';KATA='';kaku2();$('mtj').classList.remove('hide');$('mtj').scrollTop=0;fukaku()};
let TZ=0;return{botan,ue,tsuzuki(){if(TZ)return;const f=()=>{if(!me||!me.name)return setTimeout(f,300);hashire()};TZ=1;f()},kesuZenbu(){JOBS=[];caches.delete('tt-ura').catch(()=>{})},_t:{yaku,hito,yoi,jobs:()=>JOBS}}})();
