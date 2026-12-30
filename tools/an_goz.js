/* Futbolcu anlarının GÖRÜNEN hareketini ölçer (3B motor, bot oynar): node tools/an_goz.js <sahne,sahne…> <tohum>
   oyuncu>12: 12 m/sn'yi aşan gövde karesi · dönüş>16: rad/sn · top>45: m/sn · sapma: görüntü–fizik farkı (m). Tekrar başlangıcındaki tek kare kesmedir. */
const path=require('path');let PW;try{PW=require('playwright');}catch(e){PW=require(path.join(require('child_process').execSync('npm root -g').toString().trim(),'playwright'));}const {chromium}=PW;const OYUN=path.resolve(__dirname,'../dist/futbol-kariyeri.html');
const [sahne='f_ceza,penalti,g_kurtar',tohum=3]=process.argv.slice(2);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:320,height:320}});
p.on('pageerror',e=>console.log('PE',e.stack.slice(0,500)));p.on('console',m=>{if(/warn|error/.test(m.type())&&!/Driver|ERR_|permissions|AudioContext/.test(m.text()))console.log(m.text().slice(0,300))});
await p.route(u=>!/^(file|data|blob|about):/.test(u.protocol),r=>r.abort());await p.goto('file://'+OYUN);await p.waitForTimeout(500);
await p.evaluate(()=>{G=null;Object.assign(W,{prof:'oyuncu',fn:'Test',ln:'Kullanıcı',age:24,lvl:'orta',lg:'sl',club:'galatasaray'});wizGo();closeModal();G.tutSeen=true;for(let e=document.querySelector('#mvStage');e;e=e.parentElement)e.hidden=false;window.requestAnimationFrame=()=>0;an3Hiz=()=>{};drawGates=drawParts=drawWeather=drawOverlay=()=>{};});
for(const id of sahne.split(',')){const r=await p.evaluate(async([id,tohum])=>{let sd=+tohum;Math.random=()=>{sd=sd*16807%2147483647;return sd/2147483647;};const sc=PZ_SC[id];PZ.cur={sc};let son=null;
 startMoment(sc.type,{sub:sc.sub||null,capt:false,wx:'acik',wind:0,cond:80,us:CLUBS[G.club],opp:CLUBS.fenerbahce,a:G.p.a,energy:80,morale:60,up:G.p.up,num:9,pos:Object.keys(sc.w)[0]},'t',r=>{son=r&&r.code||'?';});
 let T=1000,k=0;AN3.dpr=0.1;const O={},hata=[];let pv=null,pb=null,mxA=0,mxB=0,sapA=0,sapB=0,n=0,aN=0,bN=0,yN=0;const t0=performance.now();
 while(MG.S&&k<900&&performance.now()-t0<26000){const S=MG.S,h=S.hero,B=S.ball;k++;MG.last=T;T+=1000/60;
  if(S.phase==='play'){const c=mgCtx();if(S.mode==='set'&&!S.kicked&&!S.run&&S.live>0.5){S.aim.x=36.5;S.aim.z=1.2;S.charge=.6;setKick();}
   else if(c==='atk'&&B.owner===h){IN.jx=(34-h.x)*.05;IN.jy=-1;if(h.y<18||S.live>2.2)heroShoot(.6);}
   else if(c==='def'){const o=B.owner||B,l=Math.hypot(o.x-h.x,o.y-h.y)||1;IN.jx=(o.x-h.x)/l;IN.jy=(o.y-h.y)/l;if(l<1.4)standTackle();else if(l<2.6&&k%40===0){press('b');release('b');}}
   else if(c==='gk'&&B.kind==='shot'&&!B.owner&&B.vy<-4&&B.y<10&&S._u!==B.lastT){S._u=B.lastT;const q=fzGecis(h.y);IN.jx=q?Math.sign(q.x-h.x)*CAMV.s:0;press('a');release('a');}
   else if(S.mode==='air'&&S.drop){const l=Math.hypot(S.drop.x-h.x,S.drop.y-h.y);IN.jx=l>.3?(S.drop.x-h.x)/l:0;IN.jy=l>.3?(S.drop.y-h.y)/l:0;if(B.z<3&&B.vz<0&&Math.hypot(B.x-h.x,B.y-h.y)<3&&!S._k){S._k=1;press('a');release('a');}}}
  const ph=S.phase;mgLoop(T);if(MG.S!==S||!AN3.R)continue;const R=AN3.R,g=R._gb,dt=Math.max(1e-3,AN3.now-(O.now||AN3.now-16.7))/1000;O.now=AN3.now;
  const P=S.all.map((e,i)=>{const a=R.actor(i);return [a.dX,a.dZ,a.dYaw,a.ac?a.ac.k:0];});
  if(pv&&S.phase===ph&&k>5)P.forEach((q,i)=>{const w=pv[i],v=Math.hypot(q[0]-w[0],q[1]-w[1])/dt,e=S.all[i],s=Math.hypot(q[0]-(105-e.y),q[1]-e.x);let y=Math.abs(q[2]-w[2])%6.2832;y=Math.min(y,6.2832-y)/dt;if(v>12){aN++;hata.push(k+' '+S.phase+' oyuncu'+i+(e.isGK?'K':'')+' v='+v.toFixed(1)+' ak='+q[3]+'<'+w[3]+' e.z='+(e.z||0).toFixed(2)+(e.wall?' baraj':''));}if(y>16){yN++;if(yN%4==1)hata.push(k+' '+S.phase+' DÖNÜŞ '+i+(e.isGK?'K':'')+' y='+y.toFixed(0)+' ak='+q[3]+' hiz='+Math.hypot(e.vx||0,e.vy||0).toFixed(1)+(e.wall?' baraj':''));}mxA=Math.max(mxA,v);sapA=Math.max(sapA,s);});
  if(pb&&S.phase===ph&&k>5){const v=Math.hypot(g.x-pb[0],g.y-pb[1],g.z-pb[2])/dt,s=Math.hypot(g.x-(105-B.y),g.z-B.x);mxB=Math.max(mxB,v);sapB+=s;n++;if(v>45){bN++;hata.push(k+' '+S.phase+' top v='+v.toFixed(0)+' fiz='+Math.hypot(B.vx,B.vy).toFixed(0)+' sap='+s.toFixed(2)+' '+(B.kind||''));}}
  pv=P;pb=[g.x,g.y,g.z];if(k%30===0)await 0;}
 if(MG.S){MG.S=null;}return {id,kare:k,ms:Math.round((performance.now()-t0)/k),son,'oyuncu>12':aN,'dönüş>16':yN,enhizli:+mxA.toFixed(1),'gövde sapma':+sapA.toFixed(2),'top>45':bN,topmax:+mxB.toFixed(0),'top sapma ort':+(sapB/n).toFixed(2),hata:hata.slice(0,14)};},[id,tohum]);const h=r.hata;delete r.hata;console.log(JSON.stringify(r));h.forEach(x=>console.log('   ',x));}
await b.close();})().catch(e=>{console.log('HATA',e.message.slice(0,600));process.exit(1)});
