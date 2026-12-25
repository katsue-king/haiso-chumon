// 試しの画面（2026-12-24）。今のトーク（../talk/）には手を付けない。app.js より先に読む
(()=>{const g=k=>{try{return localStorage.getItem(k)}catch(e){return null}},s=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const H=new URLSearchParams(location.hash.slice(1)),Q=new URLSearchParams(location.search),q=k=>H.get(k)||Q.get(k)||'';
// 入り口：#t=1 の付いたリンクを1回開いたスマホだけ。ほかの人が開いたら、今のトークへ送る
if(q('t')==='1')s('tt_ire','1');if(g('tt_ire')!=='1'){location.replace('../talk/'+location.hash);return}
self.MAZE=1;
// 社長手帳の中で開いた時（2026-12-25）：字は大きいので始める。何も聞かない
if(self!==top&&self.name==='shacho-kaline'){self.WAKU=1;if(!g('tt_hajime')){s('tt_hajime','1');s('tt_ji','1')}addEventListener('DOMContentLoaded',()=>{document.getElementById('bell').style.display='none';document.querySelector('a.back').addEventListener('click',e=>{e.preventDefault();parent.postMessage({kaline:'tojiru'},location.origin)})})}
// 事務所手帳から開いた時（2026-12-24）：事務所用の見え方にする。「手帳」で、この画面を閉じて事務所手帳へ戻る
if(!self.WAKU&&H.get('k')&&q('m')!=='jimu'&&g('tt_modoru')==='jimu')s('tt_modoru','');if(q('m')==='jimu'){s('tt_modoru','jimu');s('tt_hajime','1')}
if(!self.WAKU&&g('tt_modoru')==='jimu'){self.JIMU=1;document.title='kaline';document.documentElement.classList.add('jimu');document.getElementById('tame').style.display='none';const l=document.createElement('link');l.rel='stylesheet';l.href='jimu.css';document.head.append(l);
  if(H.get('p')&&H.get('p')!==g('tt_p')){['home','kaki','ato','ring','nas','mtm'].forEach(k=>{try{localStorage.removeItem('tt_'+k)}catch(e){}});try{caches.delete('tt-ura')}catch(e){}}
  addEventListener('DOMContentLoaded',()=>document.querySelector('a.back').addEventListener('click',e=>{const u=e.currentTarget.href;e.preventDefault();window.close();setTimeout(()=>{location.href=u},400)}))}
// だれか：今のトークに入っている印を写すだけ（聞かない・打たない）
if(!self.JIMU&&!(self.WAKU&&H.get('k')))['p','k','b'].forEach(k=>{const v=g('tk_'+k);if(v)s('tt_'+k,v)});
// 残の試し：#c=加東（2コースなら 加東.小野）。きょうから14日分として渡す。#c=- でやめる
const c=q('c');if(c&&!H.get('k'))s('tt_tameC',c==='-'?'':c.slice(0,60));const C=g('tt_tameC')||'';
s('tt_kyouC',C?[...Array(14)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);return''+d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+':'+C}).join(','):'');
if(!H.get('k')&&(q('t')||c))history.replaceState(null,'',location.pathname);
// 営業さんが営業手帳から開いた時は、「手帳」で営業手帳へ戻る（2026-12-24）
if(q('m')==='eigyo')s('tt_modoru','eigyo');if(g('tt_modoru')==='eigyo')addEventListener('DOMContentLoaded',()=>document.querySelectorAll('a.back,#bell').forEach(a=>a.href='https://katsue-king.github.io/shinki-torihiki/'));
addEventListener('hashchange',()=>{if(/[#&][tc]=/.test(location.hash))location.reload()}); // 開いたまま、もう一度リンクを押したとき
// 2026-12-25 13:39 部長「試し、送るとってやつもういらないよね」：上の帯は出さない。残の試しをしている時だけ出す
if(C)document.getElementById('tame').style.display='flex';const e=document.getElementById('tameT');['試し','送ると、本当に届きます'].concat(C?['残は'+C.split('.').join('・')+'コース']:[]).forEach(x=>{const i=document.createElement('i');i.textContent=x;e.append(i)})})();
