/* ================= v202: tırmanış — alttan başlayan kariyerin basamakları ================= */
/* Her kariyer alttan başlar (HAZIR_BASLANGIC, 083). G.tir = {basamak: [kulüp, sezon, yaş, lig adı]}: o düzeye ilk çıkış.
   Basamak, kulübün ligindeki tier değeridir; altyapı ligleri (0–2) tek basamaktır. Hakemin kulübü olmadığı için onda gösterilmez. */
const TIR=[[2,'Altyapı'],[3,'Amatör lig'],[4,'Bölgesel Amatör Lig'],[5,'3. Lig'],[6,'2. Lig'],[7,'1. Lig'],[8,'Süper Lig'],[9,'Avrupa’nın büyük ligleri']];
const tirB=lg=>{const L=LEAGUES[lg];return L?clamp(L.tier||0,2,9):0;};
const tirVar=()=>!!(G&&G.s&&G.p&&G.phase!=='tryout'&&G.staff!=='ref');
function tirTik(){if(!tirVar())return;const ilk=!G.tir,T=G.tir=G.tir||{};
  if(ilk)for(const h of G.history||[]){const c=CLUBS[h.club],lg=LEAGUES[h.league]?h.league:c&&c.league,b=tirB(lg);if(c&&b&&!T[b])T[b]=[h.club,h.year,h.age,LEAGUES[lg].name];}
  const c=CLUBS[G.club];if(!c||!['season','off'].includes(G.phase)||G.mustMove&&!G.contract)return;
  if(G.phase==='off'&&!(G.history||[]).length)return;/* ilk imzadan önce geçici kulüp */
  const b=tirB(c.league);if(!b||T[b])return;const eski=Object.keys(T).map(Number),en=Math.max(0,...eski);T[b]=[c.id,seasonLabel(G.s.year),G.p.age,LEAGUES[c.league].name];
  if(ilk||!eski.length||b<=en||b<4)return;const i=T[Math.min(...eski)],a=CLUBS[i[0]];
  msg('event',`Yeni basamak: ${LEAGUES[c.league].name}`,`${a?a.name:i[3]} ile ${i[3]} düzeyinde başlayan yolculuk, ${c.name} ile ${LEAGUES[c.league].name} düzeyine ulaştı.${b<9?` Sıradaki basamak: ${TIR.find(x=>x[0]===b+1)[1]}.`:' Artık en üst basamaktasın.'}`);}
save=(old=>function(){try{tirTik();}catch(e){console.warn('tırmanış',e);}return old.apply(this,arguments);})(save);
/* kariyer kurulurken geçici kulüple (ilk teklif seçilmeden önce) yazılan basamak silinir */
wizGo=(old=>function(){const r=old.apply(this,arguments);try{if(G&&G.tir){delete G.tir;if(G.phase==='season'&&!G.mustMove)tirTik();save();}}catch(e){}return r;})(wizGo);
function tirKart(){if(!tirVar())return '';const T=G.tir||{},k=Object.keys(T).map(Number);if(!k.length)return '';const en=Math.max(...k),su=tirB((CLUBS[G.club]||{}).league),alt=Math.min(...k),L=TIR.filter(([b])=>b>=Math.min(alt,3)).reverse();
  return `<section class="panel tir"><p class="sub-h"><span>Tırmanış</span><span>${en>alt?`${en-alt} basamak çıktın`:'yolun başındasın'}</span></p><ol>${L.map(([b,ad])=>{const x=T[b],c=x&&CLUBS[x[0]];
    return `<li class="${x?'ok':b<en?'at':''}${b===su?' su':''}"><i></i><div><b>${esc(ad)}</b>${x?`<span>${c?crestSVG(c,16):''}${esc(c?c.name:'')}${x[3]&&x[3]!==ad?' · '+esc(x[3]):''}</span>`:b<en?'<span>Bu basamağı atladın</span>':b===en+1?'<span>Sıradaki hedef</span>':''}</div>${x?`<small>${esc(x[1])}<br>${x[2]} yaş</small>`:''}</li>`;}).join('')}</ol></section>`;}
viewCareer=(old=>function(){const h=old.apply(this,arguments);try{const i=h.indexOf('</section>');return h.startsWith('<section class="panel pn-k"')&&i>0?h.slice(0,i+10)+tirKart()+h.slice(i+10):tirKart()+h;}catch(e){return h;}})(viewCareer);

/* ---------- iş değiştirince yıl ilerliyor ama yaş artmıyordu (yaş yalnız aynı kulüpte devam edince artıyordu) ---------- */
const tirYas=(old=>function(){const once=G&&G.s&&G.p&&(G.history||[]).length?[G.s.year,G.p.age]:null;const r=old.apply(this,arguments);
  try{if(once&&G.s.year>once[0]&&G.p.age===once[1]){G.p.age+=G.s.year-once[0];if(G.lic&&isStaff())licTick();for(const v of Object.values(G.tir||{}))if(v[0]===G.club&&v[1]===seasonLabel(G.s.year))v[2]=G.p.age;save();render();}}catch(e){console.warn('yaş',e);}return r;});
mgrSign=tirYas(mgrSign);staffSign=tirYas(staffSign);
/* ---------- üst lige çıkmanın koşulu lisans: kursa kaydolunabildiğinde bir kez haber ver ---------- */
function tirLisans(){if(!G||!G.lic||!['season','off'].includes(G.phase)||!(G.mode==='mgr'&&!isRole()||G.staff==='yrd')||G.lic.hb===G.lic.lv)return;const c=licCan();if(!c||!c.ok)return;G.lic.hb=G.lic.lv;
  msg('board',`${LIC[c.L.next].n} kursuna kaydolabilirsin`,`Şu anki lisansın “${LIC_LG[G.lic.lv]}” düzeyi için geçerli; daha üst liglerden teklif almak için sıradaki lisans gerekiyor. ${LIC[c.L.next].n} için deneyimin ve itibarın yeterli, ücret ${money(c.L.fee)}. Kayıt, ana sayfadaki “Antrenörlük lisansı” bölümünden yapılır.`);}
save=(old=>function(){try{tirLisans();}catch(e){console.warn('lisans',e);}return old.apply(this,arguments);})(save);

/* ---------- futbolcu: sezon içinde en çok bir kez kulüp değiştirir (aynı sezonda üç dört lig birden atlanıyordu) ---------- */
const tirTas=()=>!!(G&&isPl()&&G.phase==='season'&&!G.mustMove&&G.tasY===G.s.year);
genOffers=(old=>function(kind){return kind==='mid'&&tirTas()?0:old.apply(this,arguments);})(genOffers);
acceptOffer=(old=>function(o){if(o&&!o.renew&&tirTas())return toast('Bu sezon zaten bir kez kulüp değiştirdin. Yeni transfer için sezon sonunu bekle.');
  const c=G&&G.club,sz=G&&G.phase==='season',r=old.apply(this,arguments);try{if(sz&&isPl()&&G.club!==c){G.tasY=G.s.year;save();}}catch(e){}return r;})(acceptOffer);
