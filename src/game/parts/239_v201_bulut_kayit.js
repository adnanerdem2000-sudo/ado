/* ================= v201: bulut kayıt — Google hesabıyla girenlerin kariyerleri hesapta saklanır, cihazlar arasında eşitlenir ================= */
/* Sunucuda iki yer: bilgi/<uid>/<kariyer> küçük özet ve sürüm (r), kayit/<uid>/<kariyer> kaydın kendisi (sıkıştırılmış metin); ikisi tek istekle birlikte yazılır.
   Sürüm denetimi sunucu kuralındadır: gönderen, bildiği son sürümü (o) yazar; başka cihaz arada yazdıysa istek reddedilir ve oyuncuya sorulur. Hiçbir kayıt sormadan ezilmez.
   hsS().kb[kariyer]={u hesap, r son eşitlenen sürüm, lt eşitlendiği andaki yerel kayıt zamanı}. */
const HB={bul:null,st:{},t:{},is:{},son:{},esP:null,esT:0,sor:null},HB_ARA=90000;
const hbKb=id=>(hsS().kb||{})[id]||null;
function hbKbYaz(id,o){const S=hsS();S.kb=S.kb||{};if(o)S.kb[id]=Object.assign({},S.kb[id],o);else delete S.kb[id];hsYaz(S);}
const hbMeta=id=>slotsList().find(x=>x.id===id)||null;
const hbBenim=id=>{const k=hbKb(id);return !k||k.u===hsS().uid;};
const hbDegisti=id=>{const m=hbMeta(id),k=hbKb(id);return !!m&&(!k||(m.t||0)>(k.lt||0));};
/* paketleme: deflate + base64; tarayıcıda yoksa oyunun kendi sıkıştırması */
async function hbPaket(s){if(typeof CompressionStream==='undefined')return 'LZ1:'+LZ.c16(s);const u=new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());
  let b='';for(let i=0;i<u.length;i+=32768)b+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return 'Z1:'+btoa(b);}
async function hbAc(d){if(typeof d!=='string')return null;if(!d.startsWith('Z1:'))return svParse(d);return JSON.parse(mpTD.decode(await adoAc(lbU8(d.slice(3)))));}
/* ---------- gönder ---------- */
async function hbGonder(id,zorla){if(!hsVar()||!hsGoogle()||hsS().bit||HB.is[id]||!hbBenim(id))return false;const uid=hsS().uid;
  if(G&&G.sid===id&&(SV.dirty||SV.busy))svFlushSync();const m=hbMeta(id);if(!m)return false;if(!zorla&&!hbDegisti(id)){HB.st[id]='tamam';return true;}
  HB.is[id]=1;HB.st[id]='gidiyor';try{const L=kvOku(id);if(!L.g){HB.st[id]='hata';return false;}
    const d=await hbPaket(JSON.stringify(L.g)),k=hbKb(id),o=zorla?zorla.r:(k&&k.r)||0,r=Math.max(Date.now(),o+1);
    const b={r,o,t:m.t||r,ad:lbAd(m.name)||'Kariyer',m:m.prof||'oyuncu',k:m.club||'',y:m.year|0,a:m.age|0,n:m.apps|0,b:d.length};
    await hsDb('PATCH','',{['bilgi/'+uid+'/'+id]:b,['kayit/'+uid+'/'+id]:d});if(hsS().uid!==uid)return false;
    if(!hbMeta(id)){hbSilinecek(id);return false;}/* gönderilirken silindi */
    hbKbYaz(id,{u:uid,r,lt:m.t||0});(HB.bul=HB.bul||{})[id]=b;HB.son[id]=Date.now();HB.st[id]='tamam';return true;
  }catch(e){if(e.durum===401||e.durum===403){/* sürüm kuralı reddetti: bulutta daha yeni kayıt var */
      try{const c=await hsDb('GET','bilgi/'+uid+'/'+id);const k=hbKb(id);if(c&&(!k||c.r!==k.r)){(HB.bul=HB.bul||{})[id]=c;HB.st[id]='cakisma';if(G&&G.sid===id)hbSor(id);return false;}
        if(!c&&k){hbKbYaz(id,{r:0});HB.st[id]='bekliyor';hbPlan(id,1500);return false;}}catch(x){}}
    HB.st[id]=e.kod==='AG'?'bekliyor':'hata';if(e.kod!=='AG')console.warn('bulut kayıt',e);return false;}
  finally{delete HB.is[id];hbRozet();}}
function hbPlan(id,ms){if(HB.t[id])return;HB.t[id]=setTimeout(()=>{HB.t[id]=0;hbGonder(id);},ms);}
save=(old=>function(){const r=old.apply(this,arguments);try{if(G&&G.sid&&hsGoogle()&&HB.st[G.sid]!=='cakisma'){const g=Date.now()-(HB.son[G.sid]||0);hbPlan(G.sid,Math.max(6000,HB_ARA-g));}}catch(e){}return r;})(save);
/* oyundan çıkarken, ekran kapanırken ve internet gelince bekleyenleri gönder */
async function hbHepsi(){if(!hsVar()||!hsGoogle())return;for(const x of slotsList())if(hbBenim(x.id)&&hbDegisti(x.id)&&HB.st[x.id]!=='cakisma'){const k=hbKb(x.id);if(k&&k.r&&HB.bul&&!HB.bul[x.id]&&(x.t||0)<=(k.lt||0))continue;await hbGonder(x.id);}}
document.addEventListener('visibilitychange',()=>{if(!hsGoogle())return;if(document.visibilityState==='hidden'){if(G&&G.sid&&HB.st[G.sid]!=='cakisma')hbGonder(G.sid);}else hbEsit();});
window.addEventListener('online',()=>{hbEsit(true);try{lbYayin().catch(()=>{});}catch(e){}});
/* ---------- eşitle ---------- */
function hbEsit(zorla){if(!hsVar()||!hsGoogle()||hsS().bit)return Promise.resolve();if(HB.esP)return zorla?HB.esP.then(()=>{if((hsS().sil||[]).length)return hbEsit(true);}):HB.esP;if(!zorla&&Date.now()-HB.esT<20000)return Promise.resolve();
  return HB.esP=(async()=>{try{const S0=hsS(),uid=S0.uid;
      for(const id of S0.sil||[]){await hsDb('PATCH','',{['bilgi/'+uid+'/'+id]:null,['kayit/'+uid+'/'+id]:null});const S=hsS();S.sil=(S.sil||[]).filter(x=>x!==id);hsYaz(S);}
      const B=await hsDb('GET','bilgi/'+uid)||{};if(hsS().uid!==uid)return;HB.bul=B;HB.esT=Date.now();
      for(const [id,c] of Object.entries(B)){const m=hbMeta(id),k=hbKb(id);if(!m||(k&&k.u!==uid))continue;
        if(k&&k.r===c.r){if(HB.st[id]==='cakisma')HB.st[id]='';continue;}
        const acik=G&&G.sid===id;if(k&&!hbDegisti(id)&&!acik){await hbIndir(id);continue;}HB.st[id]='cakisma';if(acik)hbSor(id);}
      await hbHepsi();
    }catch(e){if(e.kod!=='AG'&&e.kod!=='YENIDEN_GIRIS')console.warn('eşitleme',e);}finally{HB.esP=null;hbRozet();}})();}
async function hbIndir(id){const uid=hsS().uid,c=(HB.bul||{})[id],g=await hbAc(await hsDb('GET','kayit/'+uid+'/'+id));if(!g||kvGecerli(g))throw new HsHata('BOZUK');g.sid=id;const s=JSON.stringify(g);
  const yaz=v=>{try{localStorage.setItem(SLOT_PRE+id,v);return true;}catch(e){return false;}};if(!yaz(s)&&!yaz('LZ1:'+LZ.c16(s))){kvYedekleriSil(null);if(!yaz('LZ1:'+LZ.c16(s)))throw new HsHata('YER');}
  const g0=G;let m;try{G=g;m=slotMeta();}finally{G=g0;}m.t=c&&c.t||Date.now();const L=slotsList().filter(x=>x.id!==id);L.unshift(m);L.sort((a,b)=>(b.t||0)-(a.t||0));slotsWrite(L);
  hbKbYaz(id,{u:uid,r:c?c.r:0,lt:m.t});HB.st[id]='tamam';HB.son[id]=Date.now();}
function hbSilinecek(id){const S=hsS();S.sil=[...new Set([...(S.sil||[]),id])];hsYaz(S);if(HB.bul)delete HB.bul[id];setTimeout(()=>hbEsit(true),0);}
slotDel=(old=>function(id){const k=hbKb(id),r=old.apply(this,arguments);try{clearTimeout(HB.t[id]);HB.t[id]=0;delete HB.st[id];if(k){hbKbYaz(id,null);if(hsGoogle()&&k.u===hsS().uid&&k.r)hbSilinecek(id);}}catch(e){}return r;})(slotDel);
/* ---------- iki cihazda farklı ilerleyen kariyer ---------- */
const hbSatir=(b,m)=>`<li><b>${b}</b><span>${seasonLabel(m.y)} · ${m.a} yaş${m.n?` · ${m.n} maç`:''}</span><small>Son oynama: ${esc(new Date(m.t).toLocaleString('tr-TR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}))}</small></li>`;
function hbSor(id){const c=(HB.bul||{})[id],m=hbMeta(id);if(!c||!m||HB.sor===id&&!$('#modal').hidden)return;const mc=$('#match');if(mc&&!mc.hidden)return;HB.sor=id;
  openModal(`<h3>Hangisiyle devam edilsin?</h3><p><b>${esc(m.name||'Kariyer')}</b> iki cihazda farklı ilerledi. Seçmediğin kayıt silinir.</p><ul class="hb-l">${hbSatir('Bu cihaz',{y:m.year,a:m.age,n:m.apps,t:m.t||Date.now()})}${hbSatir('Bulut',c)}</ul>
    <div class="offer-btns"><button class="cta sm" data-act="hbSec" data-id="${esc(id)}" data-k="cihaz">Bu cihazdakini kullan</button><button class="cta sm" data-act="hbSec" data-id="${esc(id)}" data-k="bulut">Buluttakini kullan</button><button class="btn ghost sm" data-act="closeModal">Sonra</button></div>`);}
ACTX.hbSec=async el=>{const id=el.dataset.id,c=(HB.bul||{})[id];if(!c)return closeModal();el.disabled=true;HB.sor=null;
  if(el.dataset.k==='cihaz'){HB.st[id]='';const ok=await hbGonder(id,{r:c.r});closeModal();toast(ok?'Bu cihazdaki kayıt buluta gönderildi':'Buluta gönderilemedi, yeniden denenecek');hbRozet();return;}
  try{clearTimeout(HB.t[id]);HB.t[id]=0;const acik=G&&G.sid===id;if(acik){SV.seq++;SV.dirty=false;SV.busy=false;clearTimeout(SV.t);}await hbIndir(id);closeModal();if(acik){G=null;ACTX.slotGo({dataset:{id}});}else hsCiz();toast('Buluttaki kayıt açıldı');}
  catch(e){console.warn('bulut',e);el.disabled=false;toast(e.kod==='YER'?'Bu cihazda kayıt için yer kalmadı':'Buluttan alınamadı, yeniden dene');}};
ACTX.slotGo=(old=>function(el){const id=el.dataset.id;if(HB.st[id]==='cakisma'&&(HB.bul||{})[id]){HB.sor=null;return hbSor(id);}return old.apply(this,arguments);})(ACTX.slotGo);
/* ---------- giriş ekranı: durum yazıları ve yalnız bulutta duran kariyerler ---------- */
function hbYazi(id){if(!hbBenim(id))return 'Başka bir hesaba bağlı';const s=HB.st[id];return s==='cakisma'?'Bulutta farklı bir kayıt var':s==='gidiyor'?'Buluta gönderiliyor…':hbDegisti(id)?'Buluta gönderilecek':'Bulutta kayıtlı';}
function hbDurumMetni(){const L=slotsList().filter(x=>hbBenim(x.id)),b=L.filter(x=>hbDegisti(x.id)).length;return !L.length?'Kariyer açınca hesabına kaydedilir.':b?`${b} kariyer buluta gönderilmeyi bekliyor.`:'Bütün kariyerlerin hesabında kayıtlı.';}
function hbListe(st){const L=slotsList();for(const x of L){const b=st.querySelector(`[data-act=slotGo][data-id="${CSS.escape(x.id)}"]`),d=b&&b.closest('.slot').children[b.closest('.slot').querySelector('svg')?1:0];if(!d)continue;let s=d.querySelector('.hb-d');if(!s){s=document.createElement('small');s.className='hb-d';d.appendChild(s);}const t=hbYazi(x.id);if(s.textContent!==t)s.textContent=t;}
  const U=Object.entries(HB.bul||{}).filter(([id])=>!L.some(x=>x.id===id)).sort((a,b)=>b[1].t-a[1].t);let k=st.querySelector('#hbBul');if(!U.length){if(k)k.remove();return;}
  if(!k){k=document.createElement('div');k.id='hbBul';const y=st.querySelector('[data-act=wz][data-k=prof]');y?y.before(k):st.appendChild(k);}
  k.innerHTML=`<p class="field-label" style="margin:6px 0 8px">Hesabındaki diğer kariyerler</p><ul class="slots">${U.map(([id,c])=>{const q=lbVar(CLUBS,c.k)?CLUBS[c.k]:null;return `<li class="slot">${q?crestSVG(q,40):''}<div><b>${esc(c.ad)}</b><small>${esc(lbVar(PROF,c.m)?PROF[c.m].n:'')}${q?' · '+esc(q.name):''}</small><small>${seasonLabel(c.y|0)} · ${c.a|0} yaş${c.n?` · ${c.n|0} maç`:''}</small></div><div class="slot-b"><button class="cta sm" data-act="hbAc" data-id="${esc(id)}">Bu cihazda aç</button></div></li>`;}).join('')}</ul>`;}
ACTX.hbAc=async el=>{const id=el.dataset.id;el.disabled=true;el.textContent='Açılıyor…';try{await hbIndir(id);ACTX.slotGo({dataset:{id}});}catch(e){console.warn('bulut',e);el.disabled=false;el.textContent='Bu cihazda aç';toast(e.kod==='YER'?'Bu cihazda kayıt için yer kalmadı':e.kod==='BOZUK'?'Kayıt okunamadı':'Buluttan alınamadı, yeniden dene');}};
function hbRozet(){try{const st=$('#start');if(hsGoogle()&&!G&&!st.hidden&&W.step==='list')hbListe(st);}catch(e){console.warn('bulut',e);}}
showStart=(old=>function(){const r=old.apply(this,arguments);if(W.step==='list'&&hsGoogle()){hbRozet();hbEsit();}return r;})(showStart);
setTimeout(()=>{if(G)hbEsit();},2500);
