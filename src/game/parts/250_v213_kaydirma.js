/* ================= v213: seçim yapınca sayfa yerinde kalır ================= */
/* Ekran her seçimde baştan çizildiği için sayfa, pencere ya da liste kutusu başa dönüyordu (openModal pencereyi her çizimde en üste alır).
   Tıklamadan önce basılan öğenin ekrandaki yeri ve kayan kutular yazılır; çizimden sonra aynı ekrandaysak hepsi geri konur ve basılan öğe parmağın altında kalır.
   Başka sayfaya, adıma, güne ya da pencereye geçilmişse dokunulmaz. Bilerek başa giden düğme eklenirse KY_ATLA'ya yazılır. */
const KY_ATLA=/^(tab|navGo|kmaAc|gzSayi|ibSel|readmsg|grsGit|goInbox|stJump)$/,KY_SOHBET=/(^|\s)(v163-chat|ng-log|mp-chat|dd-log|jub-l|ib-read|mv-feed)(\s|$)/;
const KY={once:null,no:0};
const kyKok=()=>{const m=$('#modal');if(m&&!m.hidden)return $('#modalCard');const s=$('#start');return s&&!s.hidden?s:$('#view');};
const kyImza=e=>e.tagName+JSON.stringify({...e.dataset})+(e.name||'')+(e.id||'');
const kyYer=()=>{const s=G&&G.s;return [G?TAB:'',G?G.phase:'',s?s.year+'.'+s.week+'.'+s.day:'',G?'':W.step,!!(typeof MR!=='undefined'&&MR)].join('|');};
const kyBaslik=k=>{const h=k&&k.querySelector('h1,h2,h3');return h?h.textContent.trim():'';};
const kyDugme=k=>new Set([...k.querySelectorAll('[data-act]')].map(kyImza));
const kyBul=(k,im,i)=>{let n=0,son=null;for(const e of k.getElementsByTagName(im.t))if(kyImza(e)===im.s){son=e;if(n++===i)return e;}return son;};
/* kayan kutular: sınıfı ve o sınıftaki sırasıyla tanınır (baştan çizilen kutu yeni bir öğedir) */
function kyKutular(k,el){const O=[],say={};for(const e of [k,...k.querySelectorAll('div,ul,ol,section,nav,table,tbody')]){const c=e.id+'/'+e.className,i=say[c]=(say[c]||0)+1;if((e.scrollTop>0||e.scrollLeft>0)&&!KY_SOHBET.test(e.className))O.push({c,i,e,y:e.scrollTop,x:e.scrollLeft,ust:e.contains(el)});}return O;}
function kyAl(el){const k=kyKok();if(!k||!k.contains(el))return null;const im={t:el.tagName,s:kyImza(el)};let i=0;for(const e of k.getElementsByTagName(im.t)){if(e===el)break;if(kyImza(e)===im.s)i++;}
  return {k,im,i,el,top:el.getBoundingClientRect().top,y:window.scrollY,yer:kyYer(),bas:kyBaslik(k),dug:kyDugme(k),kutu:kyKutular(k,el),no:++KY.no};}
function kyKoy(o){const k=kyKok();if(!k||k!==o.k||kyYer()!==o.yer)return false;let el=o.el.isConnected&&k.contains(o.el)&&kyImza(o.el)===o.im.s?o.el:kyBul(k,o.im,o.i);if(el&&!el.offsetParent)el=null;
  /* basılan öğe kalmadıysa (ör. "seç" → "seçildi") ekran aynı mı: başlık aynı, düğmelerin en az yarısı duruyor */
  if(!el){if(kyBaslik(k)!==o.bas||!o.dug.size)return false;const Y=kyDugme(k);let n=0;for(const x of o.dug)if(Y.has(x))n++;if(n*2<Math.max(o.dug.size,Y.size))return false;}
  if(o.kutu.length){const say={};for(const e of [k,...k.querySelectorAll('div,ul,ol,section,nav,table,tbody')]){const c=e.id+'/'+e.className,i=say[c]=(say[c]||0)+1,q=o.kutu.find(x=>x.e===e||!x.e.isConnected&&x.c===c&&x.i===i);if(!q||q.e===e&&!q.ust)continue;if(e.scrollTop!==q.y)e.scrollTop=q.y;if(e.scrollLeft!==q.x)e.scrollLeft=q.x;}}
  if(Math.abs(window.scrollY-o.y)>1)window.scrollTo({top:o.y,left:0,behavior:'instant'});
  if(el){let f=el.getBoundingClientRect().top-o.top;if(Math.abs(f)>1){for(let q=el.parentElement;q&&q!==document.body&&Math.abs(f)>1;q=q.parentElement){if(q.scrollHeight>q.clientHeight+1&&/auto|scroll/.test(getComputedStyle(q).overflowY)){const y=q.scrollTop;q.scrollTop=y+f;f-=q.scrollTop-y;}if(q.id==='modalCard')break;}
      if(Math.abs(f)>1&&!k.closest('#modal'))window.scrollTo({top:window.scrollY+f,left:0,behavior:'instant'});}
    if(k.id==='modalCard'&&document.activeElement!==el&&el!==o.el)try{el.focus({preventScroll:true});}catch(e){}}
  return true;}
const kyHedef=e=>{const el=e.target&&e.target.closest&&e.target.closest(e.type==='change'?'select,input':'[data-act]');return !el||KY_ATLA.test(el.dataset.act||'')||el.closest('#tabs,#top')?null:el;};
for(const tur of ['click','change']){
  document.addEventListener(tur,e=>{KY.once=null;try{const el=kyHedef(e);if(el)KY.once=kyAl(el);}catch(x){}},true);
  /* bu dinleyici en son eklendiği için oyunun kendi işleyicilerinden sonra çalışır; bir kare sonra, gecikmeli çizimler için bir kez daha bakılır */
  document.addEventListener(tur,()=>{const o=KY.once;KY.once=null;if(!o)return;try{if(!kyKoy(o))return;const y=window.scrollY,t=o.k.scrollTop;requestAnimationFrame(()=>{try{if(KY.no===o.no&&(!o.el.isConnected||window.scrollY!==y||o.k.scrollTop!==t))kyKoy(o);}catch(x){}});}catch(x){}});}
/* maç ekranındaki pencereler (takım ekranı, hakem kararı, canlı skorlar): içerik değişmediyse dokunulmaz, değiştiyse kayan kutular yerinde kalır.
   an: pencerenin sekmesi/adımı; değişince baştan başlanır */
function kyCiz(kap,html,an){if(!kap)return;const ayni=kap.__ky===an;if(ayni&&kap.__kh===html&&kap.firstChild)return;const T='div,ul,ol,section,main,table',O=[],say={},K=e=>(e.id||'')+'/'+(e.className||'').replace(/\b(on|sel|acik)\b/g,'').trim();
  if(ayni){if(kap.scrollTop>0)O.push([null,0,kap.scrollTop,kap.scrollLeft]);for(const e of kap.querySelectorAll(T)){const c=K(e),i=say[c]=(say[c]||0)+1;if(e.scrollTop>0||e.scrollLeft>0)O.push([c,i,e.scrollTop,e.scrollLeft]);}}
  kap.innerHTML=html;kap.__ky=an;kap.__kh=html;if(!O.length)return;const s2={};for(const e of [kap,...kap.querySelectorAll(T)]){let q;if(e===kap)q=O.find(x=>x[0]===null);else{const c=K(e),i=s2[c]=(s2[c]||0)+1;q=O.find(x=>x[0]===c&&x[1]===i);}if(q){e.scrollTop=q[2];e.scrollLeft=q[3];}}}
