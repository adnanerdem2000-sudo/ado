/* ================= v215: küçük olayların seyreltilmesi — her gün bir şey çıkmasın =================
   Kullanıcı isteği: davet, yemek, röportaj gibi olaylar arada bir olsun. Üç kural, hepsi tek yerde:
   1) Özel hayat olayları (EVENTS: davet, aile, röportaj, sponsor, kamp sahnesi…) bütün kaynaklar için ortak bir hakla gelir: en az SY_HAK gün arayla bir tane.
   2) Cevap istemeyen küçük haberler (kart durumu, kıskançlık, idmandan notlar…) tek tek gelmez; dört haftada bir "Kısa notlar" iletisinde toplanır.
   3) Tekrarlayan istek ve soruların arasında en az SY_ARA gün vardır.
   Maç, sözleşme, transfer, sakatlık, milli takım ve ceza haberleri bu kuralların dışındadır. Durum G.sy'dedir (eski kayıtta boş başlar). */
const SY_HAK=38,SY_ONEMLI=new Set(['ag_rep','ag_act','sz172_forma']);
const SY_ARA={yr_req:42,sc_opp:24,sc_reg:42,pr172_sem:56,pr172_pv:35,sz_talk:24,sz_basin:28,coach:28};
/* dört haftada bir toplananlar */
const SY_NOT=/^(Kart durumu|Kıskançlık|Kaptandan konuşma|Antrenörden geri bildirim|Çift kale maçta parladın|Hocadan tebrik|Forma rekabeti|Takım ruhu|Haftalık program uygulandı|Teknik direktörden not|Tedavi başladı|Vakalar asistana devredildi|Yük kararının sonucu|Rakip gözlemciler|Maç sonrası özet|VAR yine gündemde|Hakem kararları tartışılıyor|Haftanın \d|Genç oyuncu kadroda|Başkandan prim müjdesi|Bir mentorun var|MHK kural semineri|Lider huzursuz|Oyuncuyu kaçırdın|Gözlem raporu|\d+\. hafta: BAY|Transfer dönemi bekleniyor)/;
/* aynı başlık en az bu kadar gün arayla gelir */
const SY_TEK=[[/^Haftalık program bekleniyor/,56,'prg'],[/^Transfer dönemi kapandı/,20,'trk'],[/^Menajer teklifi:/,24,'mnj'],[/^Hazırlık maçı kadrosu/,400,'hzk']];
/* karar penceresi zaten karşına çıkar; aynısı bir de ileti olarak gelmez */
const SY_PENCERE=new Set(['yr_tr','yr_an','yr_req','sc_dead','sc_opp','sc_reg','pr172_sc','pr172_sem','pr172_fb','pr172_ft','pr172_ret','pr172_ld','pr172_pv']);
function sy15(){const S=G.sy=G.sy||{};S.l=S.l||{};S.nt=S.nt||[];return S;}
/* son t gün içinde bu anahtar kullanıldı mı; kullanılmadıysa işaretler */
function syIzin(k,gun){const S=sy15(),n=absDay();if(S.l[k]!=null&&n-S.l[k]<gun&&n>=S.l[k])return false;S.l[k]=n;return true;}
let SY_SUS=0;
msg=(old=>function(t,title,body,extra){try{if(G&&G.s&&G.phase==='season'&&!SY_SUS){const T=String(title||'');
    if(extra&&extra.ev&&EVENTS[extra.ev.id]&&!SY_ONEMLI.has(extra.ev.id)){const id='ev_'+extra.ev.id,S=sy15(),n=absDay();if(S.l[id]!=null&&n>=S.l[id]&&n-S.l[id]<100)return;if(!syIzin('hayat',SY_HAK))return;S.l[id]=n;}
    else if(extra&&extra.ev&&extra.ev.id==='ag_rep'){if(!syIzin('ag_rep',60))return;}
    else if(!extra||(!extra.offer&&!extra.ev&&!extra.pr)){
      if(T==='Kadro açıklandı'&&isPl()){/* yalnız durumun değişince haber olur; maç kartında hep yazar */const r=(G.s.squad||{}).role,S=sy15();if(S.kd===r)return;S.kd=r;}
      else if(SY_NOT.test(T)){const S=sy15();S.nt.push([T,String(body||'').replace(/<[^>]+>/g,'').replace(/\s*\n\s*/g,' · ').slice(0,170)]);if(S.nt.length>24)S.nt.shift();return;}}
    const tk=SY_TEK.find(x=>x[0].test(T));if(tk&&!syIzin('t_'+tk[2],tk[1]))return;
    if(extra&&extra.pr&&!syIzin('sz_basin',SY_ARA.sz_basin))return;}}catch(e){console.warn('v215 ileti',e);}
  return old.apply(this,arguments);})(msg);
function syNotlar(){const S=sy15(),n=absDay();if(S.son==null||n<S.son)S.son=n;if(n-S.son<28||!S.nt.length)return;S.son=n;
  const by=new Map();for(const [t,b] of S.nt){const k=t.replace(/:.*$/,'');(by.get(k)||by.set(k,[]).get(k)).push([t,b]);}S.nt=[];
  const sat=[...by.values()].slice(-6).map(L=>{const [t,b]=L[L.length-1];return `• ${t}${L.length>1?` (${L.length})`:''}: ${b}`;});
  SY_SUS++;try{msg('coach','Kısa notlar',sat.join('\n'));}finally{SY_SUS--;}}
nextDay=(old=>function(){const r=old.apply(this,arguments);try{if(G&&G.s&&G.phase==='season')syNotlar();}catch(e){console.warn('v215 notlar',e);}return r;})(nextDay);
v155Push=(old=>function(ev){let sus=false;try{if(ev&&!ev.acil){const a=SY_ARA[ev.k];if(a&&(ev.k!=='coach'||isRole())&&!syIzin(ev.k,a))return;sus=SY_PENCERE.has(ev.k);}}catch(e){}
  if(!sus)return old.apply(this,arguments);const om=msg;msg=function(){};try{return old.apply(this,arguments);}finally{msg=om;}})(v155Push);
/* kamp sahneleri: her kampta bir tane, yıldan yıla değişir */
sz172PushSc=(old=>function(S){try{const L=['taktik','oda','kond','kaptan'];if(S.k!==L[(G.s.year+(G.p.age||0))%4])return false;if(!syIzin('hayat',SY_HAK)&&absDay()-(sy15().l.kamp||-99)<60)return false;sy15().l.kamp=absDay();}catch(e){}return old.apply(this,arguments);})(sz172PushSc);
/* oyuncuların görüşme isteği: arada bir */
talkAdd=(old=>function(p,type){try{const m=fmInit();if(!isRole()&&!m.talks.some(t=>t.k===p.k)&&m.talks.length<3&&!syIzin('sz_talk',SY_ARA.sz_talk))return;}catch(e){}return old.apply(this,arguments);})(talkAdd);
