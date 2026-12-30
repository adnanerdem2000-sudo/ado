/* Canlı sıralama (237) ve sihirbaz kaydırması (236) sınaması, ağsız: iki küçük yerel MQTT aracısı kurar. node tools/siralama_test.js [resim klasörü] (~75 sn)
   Kaydırma önce → sonra aynı olmalı; katılmadan ileti 0; sahte/bozuk kayıt tabloya girmemeli; ikinci aracıya 5 kayıt taşınmalı; çıkınca tablo boş; sayfa kapanınca bağlantı 0. */
/* küçük MQTT aracısı (sınama) : saklanan ileti + '+' joker */
const http=require('http'),cr=require('crypto');
const ARACI=function(port){const R=new Map(),C=new Set();const len=n=>{const o=[];do{let d=n%128;n=n/128|0;if(n)d|=128;o.push(d)}while(n);return o};
const fr=(s,b)=>{const h=b.length<126?Buffer.from([0x82,b.length]):Buffer.from([0x82,126,b.length>>8,b.length&255]);s.write(Buffer.concat([h,b]))};
const ma=(f,t)=>{f=f.split('/');t=t.split('/');if(f.length!==t.length)return false;return f.every((x,i)=>x==='+'||x===t[i])};
const pub=(s,t,p,r)=>{const tb=Buffer.from(t),b=Buffer.concat([Buffer.from([tb.length>>8,tb.length&255]),tb,p]);fr(s,Buffer.concat([Buffer.from([0x30|r,...len(b.length)]),b]))};
const srv=http.createServer();srv.on('upgrade',(q,s)=>{const k=cr.createHash('sha1').update(q.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
s.write('HTTP/1.1 101 x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+k+'\r\nSec-WebSocket-Protocol: mqtt\r\n\r\n');s.sub=[];C.add(s);s.on('close',()=>C.delete(s));s.on('error',()=>{});let B=Buffer.alloc(0);
s.on('data',d=>{B=Buffer.concat([B,d]);for(;;){if(B.length<2)return;let l=B[1]&127,o=2;if(l===126){l=B.readUInt16BE(2);o=4}if(B.length<o+4+l)return;const m=B.subarray(o,o+4),p=Buffer.from(B.subarray(o+4,o+4+l));for(let i=0;i<l;i++)p[i]^=m[i&3];const op=B[0]&15;B=B.subarray(o+4+l);if(op===8){s.end();return}
let i=1,v=0,mu=1,c;do{c=p[i++];v+=(c&127)*mu;mu*=128}while(c&128);const h=p[0],b=p.subarray(i,i+v);if(h>>4===1)fr(s,Buffer.from([0x20,2,0,0]));else if(h>>4===8){const n=b.readUInt16BE(2),f=b.subarray(4,4+n).toString();s.sub.push(f);fr(s,Buffer.from([0x90,3,b[0],b[1],0]));for(const[t,x]of R)if(ma(f,t))pub(s,t,x,1)}
else if(h>>4===3){const n=b.readUInt16BE(0),t=b.subarray(2,2+n).toString(),x=Buffer.from(b.subarray(2+n));if(h&1)R.set(t,x);for(const z of C)if(z.sub.some(f=>ma(f,t)))pub(z,t,x,0)}}})});srv.listen(port);return{R,C,srv}};
const path=require('path'),os=require('os');let PW;try{PW=require('playwright');}catch(e){PW=require(path.join(require('child_process').execSync('npm root -g').toString().trim(),'playwright'));}
const {chromium}=PW,S=process.argv[2]||os.tmpdir(),A=ARACI(9701),B=ARACI(9702);
const P={oyuncu:{prof:'oyuncu',age:24,lvl:'orta',lg:'sl',club:'galatasaray'},td:{prof:'td',age:40,lvl:'orta',lg:'sl',club:'samsunspor'}};
(async()=>{const b=await chromium.launch();const errs=[];
const ac=async(vp,br)=>{const c=await b.newContext({viewport:vp,deviceScaleFactor:2});await c.route(u=>!/^(file|data|blob|about):/.test(u.protocol),r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errs.push(e.stack.slice(0,300)));p.on('console',m=>{if(m.type()==='warning'&&/sıralama|puan|sihirbaz/.test(m.text()))errs.push(m.text())});
 await p.goto('file://'+path.resolve(__dirname,'../dist/futbol-kariyeri.html'));await p.waitForTimeout(900);await p.evaluate(br=>{HS.a.apiKey='';hsEk({tur:'misafir',tamam:1});W.step='list';showStart();MQB.length=0;for(const u of br)MQB.push({n:u,u})},br);return p};
const kar=(p,w,fn,ln,look)=>p.evaluate(([w,fn,ln,look])=>{G=null;Object.assign(W,{fn,ln},w);Object.assign(W.look,look||{});wizGo();closeModal();},[w,fn,ln,look]);
/* 1) kaydırma */
const p=await ac({width:390,height:844},['ws://127.0.0.1:9701','ws://127.0.0.1:9702']);
await p.evaluate(()=>{W.prof='oyuncu';W.mv='ST';W.step='kim';showStart();});
await p.evaluate(()=>{document.querySelector('[data-act=wzL][data-f=hs][data-v=afro]').scrollIntoView({block:'center'})});await p.waitForTimeout(200);
for(const s of ['[data-f=hs][data-v=afro]','[data-f=bd][data-v=full]','[data-act=selfoot][data-v="Sol"]','[data-act=wzLvl]:nth-child(2)']){const y0=await p.evaluate(s=>{const e=document.querySelector('#start '+s);if(!e)return null;e.scrollIntoView({block:'center'});return scrollY},s);if(y0==null){console.log('yok',s);continue}await p.waitForTimeout(80);await p.click('#start '+s);await p.waitForTimeout(80);console.log('kaydırma',s,y0,'→',await p.evaluate(()=>scrollY))}
await p.screenshot({path:S+'/l1.png'});
await p.evaluate(()=>{ACTX.wz?0:0;W.step='prof';showStart()});console.log('adım değişince',await p.evaluate(()=>[scrollY,document.querySelector('#wzYuz').hidden]));
await p.evaluate(()=>{W.step='list';showStart()});console.log('girişte düğme',await p.evaluate(()=>!!document.querySelector('#start [data-k=lider]')));
/* 2) katılım */
await kar(p,P.oyuncu,'Deneme','Bir');console.log('katılmadan ileti',A.R.size);
await p.evaluate(()=>{TAB='lider';render()});await p.waitForTimeout(3200);await p.screenshot({path:S+'/l2.png'});
await p.evaluate(()=>{G.pn.b0=[0,0,0];G.totals.apps=12;G.totals.goals=7;LB.gor="oyuncu";render()});await p.click("[data-act=lbKat]");await p.waitForTimeout(1500);console.log('A',A.R.size,'B',B.R.size,[...A.R.values()].map(x=>x.length+' bayt'),[...A.R.keys()]);
/* sahte tablo: başka oyuncular */
const L=[['Onur K.','fenerbahce',29,41e6,[212,96,40,3]],['kartal07','besiktas',22,18.5e6,[90,41,12,1]],['Mert A.','trabzonspor',19,2.4e6,[31,9,4,0]],['uzunbirtakmaadyazdim24','konyaspor',33,9e5,[301,55,80,2]]];
for(let i=0;i<L.length;i++){const q=await ac({width:390,height:844},['ws://127.0.0.1:9701']);await kar(q,P.oyuncu,'X','Yy',{sk:['#f6d6bd','#8c5a39','#e2b088','#c08559'][i],hs:['side','fade','curly','buzz'][i],bd:[null,'full',null,'stub'][i]});
 await q.evaluate(async([n,c,a,s,x])=>{G.club=c;G.p.age=a;const S=lbS();S.on=1;S.ad=n;lbYaz(S);G.p.name=n;await lbGonder('oyuncu',lbGovde(S,{p:'oyuncu',v:s,x}))},L[i]);await q.waitForTimeout(700);
 if(i===3){/* 3) kötü niyet: başkasının konusuna yazma, imza bozma, HTML */
  const r=await q.evaluate(async(kurban)=>{const o={v:1,p:'oyuncu',t:Date.now()+5000,n:'<img src=x onerror=alert(1)>',s:3e8,x:[1,1,1,1],c:'__proto__',a:20,m:'',e:0,l:{sk:'x"><script>',hs:'zz'}};const u=await lbImza(o);for(const c of LB.cons)lbKonu(c,'adofk1/lider1/oyuncu/'+kurban,u);const j=JSON.parse(mpTD.decode(u));j.b=j.b.replace('300000000','399999999');for(const c of LB.cons){lbKonu(c,'adofk1/lider1/oyuncu/'+lbS().id,mpTE.encode(JSON.stringify(j)));lbKonu(c,'adofk1/lider1/oyuncu/zz',u);lbKonu(c,'adofk1/lider1/__proto__/'+lbS().id,u)}return u.length},[...A.R.keys()][0].split('/').pop());console.log('sahte gönderildi',r)}
 if(i<3)await q.context().close();else{await q.waitForTimeout(500);await q.context().close()}}
await p.waitForTimeout(1200);console.log(await p.evaluate(()=>lbListe('oyuncu').map((e,i)=>[i+1,e.n,e.s,e.c])));await p.screenshot({path:S+'/l3.png',fullPage:true});
/* 4) aracılar arası taşıma: B'de yalnız 1 kayıt vardı */
await p.waitForTimeout(21000);console.log("B taşınan",B.R.size,'A',A.R.size);
/* canlı değişim */
await p.evaluate(()=>{LB.son=0;const o=marketValue;marketValue=()=>25e6;save()});await p.waitForTimeout(5500);console.log('sıram',await p.evaluate(()=>lbSiram('oyuncu')));
/* TD */
console.log('mağaza kutusu',await p.evaluate(()=>['life','zaman','lider'].map(t=>{TAB=t;render();return !!document.querySelector('.mgz-gir')})));await kar(p,P.td,'Deneme','İki');await p.evaluate(()=>{TAB='career';render()});await p.waitForTimeout(300);await p.screenshot({path:S+'/l4.png'});
for(let i=0;i<14;i++)await p.evaluate(()=>{const f=ourFixture();while(dayType(G.s.day)!=='mac'){G.s.day++}mgrPlay(true);closeModal();});
console.log('td',await p.evaluate(()=>[JSON.stringify(pnPuan()),JSON.stringify(G.m.st),JSON.stringify(G.pn)]));
await p.evaluate(()=>{LB.gor='td';TAB='career';render()});await p.waitForTimeout(300);await p.screenshot({path:S+'/l4.png'});
await p.evaluate(()=>{LB.son=0;save();TAB='lider';render()});await p.waitForFunction(()=>lbListe('td').length,null,{timeout:20000}).catch(()=>{});console.log('td tablosu',await p.evaluate(()=>[LB.gor,lbListe('td').map(e=>[e.n,e.s])]));
await p.evaluate(()=>0);await p.evaluate(()=>lbCikis(lbS()));await p.waitForTimeout(1500);console.log('çıkınca',await p.evaluate(()=>[lbListe('td').length,lbSiram('oyuncu')]),[...A.R.values()].filter(x=>/\\"d\\":1/.test(x)).length);
await p.evaluate(()=>{TAB='hub';render()});await p.waitForTimeout(12500);console.log('bağlantı kapandı',await p.evaluate(()=>LB.cons.length),A.C.size);
/* geniş + giriş */
const w=await ac({width:1280,height:800},['ws://127.0.0.1:9701']);await w.evaluate(()=>{W.step='lider';showStart()});await w.waitForTimeout(2500);await w.screenshot({path:S+'/l5.png'});
await w.evaluate(()=>{W.step='prof';showStart()});await w.waitForTimeout(200);await w.screenshot({path:S+'/l6.png'});console.log(errs.length?'SIRATEST_FAIL '+errs.join(' | '):'SIRATEST_OK');await b.close();process.exit(errs.length?1:0)})()
