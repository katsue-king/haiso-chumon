// 設定の「通っていい道」（2026-12-25 立案者：部長「社長とおれの手帳のkaline内の設定にこのままいれて、いつでもかえられるようにして」）
// 出る人：社長と配送部長だけ（役の番号 y0・y6。入れ物の決まりも、この2人にしか読ませない・書かせない）
// 押した所は、まず黄色の点線（まだ効いていない）。「これで決まり」で入れ物に書き、会社のプログラムを呼んで、全員に効かせる
// 2人が同時に変えた時：番号が合わない方が断られるので、新しい形を読んで、自分が変えた所だけを重ねて、もう1回書く
self.MICHI=(()=>{
const N=['社長','工場長','製造','事務所','配送員','エリア長','配送部長','営業','営業部長'],C=['#8a5a00','#8b2f2f','#a8452f','#5a4891','#0b6a3a','#0a5a4a','#0b4f8f','#a3336b','#7d2456'];
const I=['M4 18h16M4 15 3 7l5 4 4-6 4 6 5-4-1 8z','M3 21V10l6 4v-4l6 4V4h4l2 17zM8 18h2M14 18h2','M4 11h16l-2 9H6zM8 11V8M12 11V6M16 11V8','M4 4h16v11H4zM9 20h6M12 15v5','M2 6h12v10H2zM14 10h4l4 3v3h-8zM6 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z','M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z','M2 6h12v10H2zM14 10h4l4 3v3h-8zM5 11h6','M3 8h18v11H3zM9 8V5h6v3M3 13h18','M3 20h18M6 17v-5M11 17V8M16 17V4'];
const HI=['社長','工場長','配送部長','営業部長'],TSUGI={o:'h',h:'r',r:'x',x:'o'},NA={o:'話せる',h:'返事だけ',r:'読むだけ',x:'見えない'},KEY=(i,j)=>N[i]+'>'+N[j],ALL=N.flatMap((a,i)=>N.map((b,j)=>i===j&&HI.includes(a)?'':KEY(i,j))).filter(Boolean),ko=o=>JSON.parse(JSON.stringify(o));
let D=null,B=null,MO=[],S=-1,ref=null,off=null,IMA='',JO='',OKU=0,RI=[],kumi=0,saki=0;
const kaeta=()=>D&&B?ALL.filter(k=>D[k]!==B.m[k]):[],kt=(...a)=>a.filter(Boolean).map(x=>el('span','kt',x)),toki=t=>{const d=new Date(t);return(d.getMonth()+1)+'/'+d.getDate()+' '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0')},yakuN=(p,na)=>{const x=((ZEN&&ZEN.people)||[]).find(v=>v.p===p);return x?N[+x.y.slice(1)]:na||''};
/* 途中の形は、このスマホに控える（閉じても残る） */
const hikae=()=>LS.set('michi',D&&kaeta().length?JSON.stringify({D,m:B.m}):'');
/** 入れ物の新しい形に、ここで変えた所だけを重ねる */
function awase(x){const m0=B?B.m:null;if(!B){let h=null;try{h=JSON.parse(LS.get('michi')||'null')}catch(e){}D={...x.m};if(h&&h.D&&h.m)ALL.forEach(k=>{if(NA[h.D[k]]&&h.D[k]!==h.m[k])D[k]=h.D[k]})}
  else{const y=B.n!==x.n;ALL.forEach(k=>{if(D[k]===m0[k])D[k]=x.m[k]});if(y&&x.by!==P&&!OKU){IMA=yakuN(x.by,x.na)+'が、'+toki(tms(x.at))+'に変えました';MO=[]}}B={m:x.m,n:x.n,by:x.by,na:x.na,at:tms(x.at)}; hikae()}
function hajime(){if(ref||!db)return;ref=db.doc('michi/hyo');off=ref.onSnapshot(s=>{if(!s.exists||s.metadata.hasPendingWrites)return;const x=s.data();if(!x.m||B&&x.n<B.n)return;awase(x);rireki();kaku()},()=>{IMA='読めませんでした。閉じて、開き直してください';ref=null;kaku()})}
async function rireki(){try{const q=await db.collection('michi/hyo/rireki').orderBy('at','desc').limit(6).get();RI=q.docs.map(d=>d.data());kaku()}catch(e){}}
/* ---- 変える ---- */
function kaeru(f,t){if(!D||OKU)return;MO.push({...D});if(MO.length>200)MO.shift();f();IMA=t;JO='';hikae();kaku()}
function osu(i,j){if(!D)return;const k=KEY(i,j);if(!D[k])return;const v=TSUGI[D[k]];kaeru(()=>{D[k]=v},(i===j?N[i]+'どうし':N[i]+' → '+N[j])+'：'+NA[v])}
/* ---- 決める ---- */
const matsu=ms=>new Promise(o=>setTimeout(o,ms));
async function kimeru(){if(OKU||!kaeta().length)return;if(!navigator.onLine){IMA='電波がありません。変えた所は残っています。電波のある所で、もう一度押してください';kaku();return}
  OKU=1;JO='送っています';IMA='';kaku();let ok=0;
  for(let i=0;i<4&&!ok;i++){const n=B.n+1,o={m:{...D},n,at:firebase.firestore.FieldValue.serverTimestamp(),by:P,na:me.name},w=db.batch();w.set(ref,o);w.set(db.doc('michi/hyo/rireki/'+n),o);
    try{await Promise.race([w.commit(),matsu(2e4).then(()=>{throw Error('osoi')})]);ok=1;saki=n;B={m:{...o.m},n,by:P,na:me.name,at:Date.now()}}
    catch(e){try{const s=await ref.get();if(s.exists){const x=s.data();if(x.n===n&&x.by===P&&ALL.every(k=>x.m[k]===o.m[k])){ok=1;saki=n}awase(x)}}catch(e2){}if(!(e&&e.code==='permission-denied'))break;if(!kaeta().length){ok=1;break}}}
  OKU=0;MO=[];hikae();if(!ok){JO='';IMA='送れませんでした。変えた所は残っています。もう一度押してください';kaku();return}
  JO='受け取りました';kaku();rireki();hirogeru()}
/** 会社のプログラムを呼んで、全員に効かせる。届かなくても、15分ごとの仕事が拾う */
async function hirogeru(){if(kumi)return;kumi=1;try{const q=await fetch(self.NOTIFY_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({api:'michiKiku',args:[await firebase.auth().currentUser.getIdToken()]}),signal:AbortSignal.timeout?AbortSignal.timeout(6e4):undefined}),j=await q.json();if(!j||!j.ok||!j.result||j.result.dame)throw 0}catch(e){if(!kiita())JO='osoi'}finally{kumi=0}kaku()}
const kiita=()=>!!(B&&ZEN&&ZEN.mi&&Number(ZEN.n)>=B.n);
/* ---- 画面：始めに1回だけ組み立てる ---- */
const M=[],G={},R=[];let W=null,tate=0;const $$=i=>document.getElementById(i);
function tateru(){if(tate)return;tate=1;const T=$$('michN');T.innerHTML='<section class="mcI" id="mcI"></section><section><h2 id="mcQ"></h2><div id="mcZ"></div><div id="mcS"></div></section><section><h2><span class="kt">マスを押すと変わります</span></h2><div id="mcH"></div><div class="mcL"><span><span class="mcC"><i class="o go2"></i></span>話せる</span><span><span class="mcC"><i class="gh2">返</i></span>返事だけ</span><span><span class="mcC"><i class="gr2">読</i></span>読むだけ</span><span><span class="mcC"><i class="gx2">×</i></span>見えない</span><span><span class="mcC"><i class="yx2"></i></span>まだ効いていない</span></div><div id="mcD"></div></section><section><h2>前の形</h2><div id="mcY"></div></section><div id="mcT"><p id="mcU" role="status"></p><div><button class="mcB" id="mcM">1つもどす</button><button id="mcG">これで決まり</button></div></div>';
  const Z=$$('mcZ');W=document.createElementNS('http://www.w3.org/2000/svg','svg');W.setAttribute('class','mcW');Z.append(W);
  N.forEach((n,i)=>{const b=el('button','mcM');b.style.setProperty('--c',C[i]);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+I[i]+'"/></svg><span'+(n==='エリア長'?' style="font-size:16px"':'')+'>'+(n==='エリア長'?n:n.length>3?n.slice(0,-2)+'<br>'+n.slice(-2):n)+'</span><em></em>';b.onclick=()=>{if(S<0||S===i){S=S===i?-1:i;kaku()}else osu(S,i)};Z.append(b);M.push(b)});
  const H=$$('mcH'),h=el('div','mcR mcH');N.forEach(n=>h.append(el('span','',n)));H.append(h);N.forEach((n,i)=>{const r=el('div','mcR');r.append(el('b','',n+'から'));N.forEach((_,j)=>{const k=KEY(i,j);if(!ALL.includes(k)){r.append(el('span'));return}const c=el('button','mcC');c.append(el('i'));c.onclick=()=>osu(i,j);G[k]=c;r.append(c)});R.push(r);H.append(r)});
  $$('mcM').onclick=()=>{if(!MO.length||OKU)return;D=MO.pop();IMA='1つもどしました';hikae();kaku()};$$('mcG').onclick=kimeru;if(self.ResizeObserver)new ResizeObserver(()=>sen()).observe(Z)}
const kata=k=>D[k]?(B.m[k]===D[k]?'g':'y')+D[k]:'';
function sen(){if(!D||!W)return;const Z=$$('mcZ'),w=Z.clientWidth,h=Z.clientHeight;if(!w)return;const p=N.map((_,i)=>{const a=-Math.PI/2+i*2*Math.PI/9;return[w/2+(w/2-48)*Math.cos(a),h/2-8+(h/2-62)*Math.sin(a)]}),J=['yr','gr','yh','gh','yo','go'],L=[];
  for(let i=0;i<9;i++)for(let j=0;j<9;j++){if(i===j)continue;const a=kata(KEY(i,j));if(S<0){if(i<j){const q=Math.max(J.indexOf(a),J.indexOf(kata(KEY(j,i))));if(q>=0)L.push([i,j,J[q]])}}else if(i===S&&J.includes(a))L.push([i,j,a])}
  L.sort((a,b)=>J.indexOf(a[2])-J.indexOf(b[2]));W.innerHTML=L.map(([i,j,k])=>`<line class="${k}" x1="${p[i][0]}" y1="${p[i][1]}" x2="${p[j][0]}" y2="${p[j][1]}"/>`).join('');M.forEach((b,i)=>{b.style.left=p[i][0]+'px';b.style.top=p[i][1]+'px'})}
function kaku(){if(!tate||$('mich').classList.contains('hide'))return;const inf=$$('mcI');if(!D){inf.textContent=IMA||'読んでいます';return}sen();const n=kaeta().length;
  M.forEach((b,i)=>{const a=S<0||i===S?'':kata(KEY(S,i)),e=b.querySelector('em');b.className='mcM'+(i===S?' on':'')+(a[1]==='x'?' usui':'');e.className=a?a+'2':'';e.textContent=a?NA[a[1]]:'';b.setAttribute('aria-pressed',i===S)});
  ALL.forEach(k=>{const a=kata(k),i=G[k].firstChild;i.className=(a[1]==='o'?'o ':'')+a+'2';i.textContent={o:'',h:'返',r:'読',x:'×'}[a[1]];G[k].setAttribute('aria-label',k.replace('>','から')+'へ：'+NA[a[1]]+(a[0]==='y'?'（まだ効いていない）':''))});R.forEach((r,i)=>r.classList.toggle('on',i===S));
  const q=$$('mcQ');q.textContent='';q.append(...(S<0?kt('役の丸を押します'):kt(N[S]+'から：','相手の丸を押すと変わります')));
  const s=$$('mcS');s.textContent='';if(S>=0){const k=KEY(S,S);if(D[k]){const b=el('button','mcB '+kata(k)+'2',N[S]+'どうし：'+NA[D[k]]);b.onclick=()=>osu(S,S);s.append(b)}const z=el('button','mcB','別の役にする');z.onclick=()=>{S=-1;kaku()};s.append(z)}
  // 上の札：いつ・だれが決めたか・効いたか
  inf.textContent='';if(n){const p=el('p');p.append(...kt('まだ効いていない所が','あります：'+n+'か所'));inf.append(p)}else{const k=kiita(),p=el('p');p.append(...kt(k?'全員に効いています':JO==='osoi'?'決まりました。':'受け取りました。',k?'':JO==='osoi'?'15分ほどで全員に効きます':'全員に広げています'));inf.append(p);if(k)inf.append(el('div','mcK','COMPLETE'));const z=el('p');z.append(...kt(toki(B.at)+'　',yakuN(B.by,B.na)+'が決めました'));inf.append(z)}
  // 気をつける所：だれも始められない組・片方だけの組
  const d=$$('mcD'),a=[],b1=[];N.forEach((x,i)=>N.forEach((y,j)=>{if(j<=i)return;const p=D[KEY(i,j)],q=D[KEY(j,i)];if(p!=='o'&&q!=='o'&&p+q!=='xx')a.push(x+'と'+y);else if(p==='o'&&q==='x')b1.push(x+' → '+y);else if(q==='o'&&p==='x')b1.push(y+' → '+x)}));d.textContent='';const fu=(t,l)=>{if(!l.length)return;const p=el('p','mcA');p.append(...kt(...t),el('br'),...kt(...l.map((x,i)=>x+(i<l.length-1?'、':''))));d.append(p)};fu(['だれも話を','始められません'],a);fu(['○の側から送れます。','×の側は読むだけです'],b1);
  const Y=$$('mcY');Y.textContent='';RI.filter(x=>x.n<B.n).slice(0,5).forEach(x=>{const r=el('div','mcY'),t=el('span');t.append(...kt(toki(tms(x.at))+'　',yakuN(x.by,x.na)));const b=el('button','mcB','この形にする');b.onclick=()=>kaeru(()=>{ALL.forEach(k=>{if(NA[x.m[k]])D[k]=x.m[k]})},'前の形にしました。「これで決まり」で効きます');r.append(t,b);Y.append(r)});if(!Y.firstChild){const p=el('p','','まだありません');p.style.textAlign='center';Y.append(p)}
  $$('mcM').disabled=!MO.length||!!OKU;const g=$$('mcG');g.disabled=!n||!!OKU;g.textContent=OKU?'送っています':n?'これで決まり（'+n+'か所）':'決まっています';$$('mcU').textContent=IMA||(n?'「これで決まり」を押すと、全員に効きます':'いつでも変えられます')}
$('michiB').onclick=()=>{tateru();hajime();$('mich').classList.remove('hide');$('mich').scrollTop=0;fukaku();kaku()};$('michX').onclick=modoru;
return{todoita:()=>{if(tate&&D)kaku();if(!/^y[06]$/.test((me&&me.yaku)||'')&&!$('mich').classList.contains('hide'))modoru()},_t:{D:()=>D,B:()=>B,kaeta,kiita}}})();
