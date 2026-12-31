/* ================= v213: menü müziği ================= */
/* Hazır ses dosyası yok: müzik cihazda bir kez hesaplanır (OfflineAudioContext, ses iş parçacığında) ve iki döngü olarak çalınır:
   8 ölçülük eşlik (akor, bas, davul) ve 12 ölçülük ezgi. Uzunlukları farklı olduğu için birleşim 24 ölçüde (~74 sn) bir yinelenir.
   Maçta, sahada oynanan anlarda, törende ve mağazada susar. Düzeyi "Oyun sesleri"nden bağımsızdır (218: __adoMuzik).
   Kayıt: setsGet().mz (0–100). Tarayıcılar sesi ancak ilk dokunuştan sonra açar. */
const MUZ={ac:null,g:null,buf:null,src:[],is:null,cal:false,zm:0},MUZ_VAR=40,MUZ_BPM=78,MUZ_OL=240/MUZ_BPM;
function muzYuzde(){const v=setsGet().mz;return v==null||isNaN(+v)?MUZ_VAR:clamp(Math.round(+v),0,100);}
const muzDuzey=()=>Math.pow(muzYuzde()/100,1.6)*1.3;
const muzHz=n=>440*Math.pow(2,(n-69)/12);
/* akorlar (Fa majör 7, Mi minör 7, La minör 7, Sol 6); ezgi La minör pentatonikte kaldığı için hangi akora denk gelirse gelsin uyar */
const MUZ_AK=[[41,[57,60,64,67]],[41,[57,60,64,67]],[40,[55,59,62,67]],[40,[55,59,62,67]],[45,[55,60,64,69]],[45,[55,60,64,69]],[43,[55,59,62,64]],[43,[55,57,62,64]]];
/* [ölçü, vuruş, nota, süre (vuruş)] */
const MUZ_EZ=[[0,0,76,1.5],[0,2,74,.5],[0,2.5,72,1.5],[1,1,69,1],[1,2.5,72,1.5],[2,0,74,2.5],[2,3,67,1],[4,.5,69,.5],[4,1,72,.5],[4,1.5,74,1],[4,3,76,1],[5,0,79,2],[5,2.5,76,1.5],[6,0,74,1],[6,1.5,72,.5],[6,2,69,2],[8,0,81,1.5],[8,2,79,.5],[8,2.5,76,1.5],[9,1,74,1],[9,2.5,76,1.5],[10,0,72,1],[10,1.5,74,.5],[10,2,69,2]];
function muzGurultu(A){const n=A.sampleRate|0,b=A.createBuffer(1,n,A.sampleRate),d=b.getChannelData(0);let s=22222;for(let i=0;i<n;i++){s=(s*16807)%2147483647;d[i]=s/1073741823.5-1;}return b;}
function muzTus(A,out,f,t,sure,v,pan){/* elektrikli piyano: temel + üst ses, çekiç tıkı kısa söner */
  const g=A.createGain(),p=A.createStereoPanner?A.createStereoPanner():null;g.gain.value=0;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(v*.32,t+.5);g.gain.exponentialRampToValueAtTime(.0001,t+sure+1.1);
  const o=A.createOscillator(),m=A.createOscillator(),mg=A.createGain();o.frequency.value=f;m.frequency.value=f*2;mg.gain.setValueAtTime(f*.9,t);mg.gain.exponentialRampToValueAtTime(f*.04,t+.45);m.connect(mg);mg.connect(o.frequency);o.connect(g);
  if(p){p.pan.value=pan||0;g.connect(p);p.connect(out);}else g.connect(out);for(const x of [o,m]){x.start(t);x.stop(t+sure+1.2);}}
function muzEslik(A,out){const G0=muzGurultu(A),v=MUZ_OL/4;
  const lp=A.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1300;lp.Q.value=.3;lp.connect(out);
  MUZ_AK.forEach(([bas,ak],i)=>{const t=i*MUZ_OL;
    if(!(i%2))ak.forEach((n,j)=>[-5,5].forEach(d=>{const o=A.createOscillator(),g=A.createGain(),s=MUZ_OL*2;o.type='sawtooth';o.frequency.value=muzHz(n);o.detune.value=d;g.gain.value=0;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.021,t+1.1);g.gain.setValueAtTime(.021,t+s-.5);g.gain.linearRampToValueAtTime(.0001,t+s+.9);o.connect(g);g.connect(lp);o.start(t);o.stop(t+s+1);}));
    for(const [b,w] of i%2?[[0,.06],[1.5,.04]]:[[.5,.04],[2,.06],[3.5,.038]])ak.forEach((n,j)=>muzTus(A,out,muzHz(n),t+b*v+j*.012,.9,w,(j-1.5)*.22));
    for(const [b,n,s] of [[0,bas,1.4],[1.75,bas,.4],[2.5,bas+(i%2?7:12),1]]){const o=A.createOscillator(),g=A.createGain(),x=t+b*v;o.type='triangle';o.frequency.value=muzHz(n);g.gain.value=0;g.gain.setValueAtTime(.0001,x);g.gain.linearRampToValueAtTime(.2,x+.02);g.gain.exponentialRampToValueAtTime(.0001,x+s*v+.12);o.connect(g);g.connect(out);o.start(x);o.stop(x+s*v+.2);}
    for(const b of i%2?[0,2.5]:[0,1.75,2.5]){const o=A.createOscillator(),g=A.createGain(),x=t+b*v;o.frequency.setValueAtTime(118,x);o.frequency.exponentialRampToValueAtTime(43,x+.11);g.gain.value=0;g.gain.setValueAtTime(b?.2:.27,x);g.gain.exponentialRampToValueAtTime(.0001,x+.26);o.connect(g);g.connect(out);o.start(x);o.stop(x+.3);}
    const vur=(x,sr,f,q,tp,am)=>{const s=A.createBufferSource(),h=A.createBiquadFilter(),g=A.createGain();s.buffer=G0;s.loop=true;h.type=tp;h.frequency.value=f;h.Q.value=q;g.gain.value=0;g.gain.setValueAtTime(am,x);g.gain.exponentialRampToValueAtTime(.0001,x+sr);s.connect(h);h.connect(g);g.connect(out);s.start(x,(x*.37)%.9);s.stop(x+sr+.02);};
    for(const b of [1,3])vur(t+b*v,.16,1750,.8,'bandpass',.13);
    for(let k=0;k<8;k++)vur(t+(k*.5+(k%2?.06:0))*v,k%2?.035:.05,7200,.7,'highpass',k%2?.016:.028);});}
function muzEzgi(A,out){const v=MUZ_OL/4,d=A.createDelay(1),fb=A.createGain(),w=A.createGain(),lp=A.createBiquadFilter();d.delayTime.value=v*.75;fb.gain.value=.34;w.gain.value=.3;lp.type='lowpass';lp.frequency.value=2600;
  const giris=A.createGain();giris.connect(out);giris.connect(d);d.connect(lp);lp.connect(fb);fb.connect(d);lp.connect(w);w.connect(out);
  for(const [o,b,n,s] of MUZ_EZ)muzTus(A,giris,muzHz(n),(o*4+b)*v,s*v,.17,n>74?.18:-.12);}
/* döngü: kuyruk (son sesin sönüşü) başa eklenir, dikiş duyulmaz */
async function muzHesap(ol,ciz){const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext,L=ol*MUZ_OL,K=4;let A,hz=32000;try{A=new OC(2,Math.ceil((L+K)*hz),hz);}catch(e){hz=44100;A=new OC(2,Math.ceil((L+K)*hz),hz);}
  ciz(A,A.destination.__adoReal||A.destination);const B=await new Promise((ok,no)=>{A.oncomplete=e=>ok(e.renderedBuffer);const p=A.startRendering();if(p&&p.then)p.then(ok,no);});
  const n=Math.round(L*hz),S=A.createBuffer(2,n,hz);for(let c=0;c<2;c++){const g=B.getChannelData(c),h=S.getChannelData(c);h.set(g.subarray(0,n));for(let i=n;i<g.length;i++)h[i-n]+=g[i];}return S;}
const muzHesapla=()=>MUZ.is=MUZ.is||Promise.all([muzHesap(8,muzEslik),muzHesap(12,muzEzgi)]).then(b=>MUZ.buf=b).catch(e=>{console.warn('müzik',e);MUZ.is=null;MUZ.yok=1;});
/* müziğin susacağı yerler */
const muzSus=()=>document.hidden||muzYuzde()===0||(typeof FX!=='undefined'&&FX)||(typeof MR!=='undefined'&&MR)||(typeof TR!=='undefined'&&TR)||(typeof REF!=='undefined'&&REF)||(typeof BDC!=='undefined'&&BDC)||(typeof MZ!=='undefined'&&MZ&&MZ.ac)||[...document.querySelectorAll('#match,#fx')].some(x=>!x.hidden&&getComputedStyle(x).display!=='none');
async function muzBasla(){if(MUZ.yok||MUZ.bas)return;MUZ.bas=1;const AC=window.AudioContext||window.webkitAudioContext;if(!AC||!(window.OfflineAudioContext||window.webkitOfflineAudioContext)){MUZ.yok=1;return;}
  try{const A=MUZ.ac=new AC();A.__adoMuzik=1;const g=MUZ.g=A.createGain();g.gain.value=0;g.connect(A.destination);await muzHesapla();if(!MUZ.buf)return;
    const t=A.currentTime+.1;for(const b of MUZ.buf){const s=A.createBufferSource();s.buffer=b;s.loop=true;s.connect(g);s.start(t);MUZ.src.push(s);}
    MUZ.zm=setInterval(muzBak,700);muzBak();}catch(e){console.warn('müzik',e);MUZ.yok=1;}}
function muzBak(){const A=MUZ.ac;if(!A||!MUZ.buf)return;const sus=muzSus();
  if(sus){if(MUZ.cal){MUZ.cal=false;MUZ.g.gain.setTargetAtTime(0,A.currentTime,.25);clearTimeout(MUZ.dur);MUZ.dur=setTimeout(()=>{if(!MUZ.cal)A.suspend().catch(()=>{});},1400);}return;}
  if(!MUZ.cal||A.state!=='running'){clearTimeout(MUZ.dur);if(A.state!=='running')A.resume().catch(()=>{});MUZ.cal=true;MUZ.g.gain.setTargetAtTime(muzDuzey(),A.currentTime,.6);}}
function muzKaydet(v){const s=setsGet();s.mz=clamp(Math.round(+v||0),0,100);setsPut(s);if(!MUZ.bas&&s.mz)muzBasla();if(MUZ.cal&&s.mz)MUZ.g.gain.setTargetAtTime(muzDuzey(),MUZ.ac.currentTime,.05);muzBak();}
/* ilk dokunuş: iOS sesi yalnız dokunma bitince açar */
for(const o of ['pointerup','keydown','touchend'])document.addEventListener(o,()=>{if(!muzYuzde())return;if(!MUZ.bas)muzBasla();else if(MUZ.ac&&MUZ.ac.state!=='running'&&!muzSus())MUZ.ac.resume().catch(()=>{});},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>muzBak());
