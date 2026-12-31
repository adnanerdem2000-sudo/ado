#!/usr/bin/env node
/* İngilizce gezide (gez.js --dil en) ekranda Türkçe kalan yazıları bulur ve kaynaktaki anahtarına bağlar.
   node tools/dil/eksik.js <metin.json> <gez.json…> [--cikti ek.json]   Ölçü: ekranda görünen harflerin yüzde kaçı çevrildi. */
const fs=require('fs'),path=require('path'),vm=require('vm');const A=process.argv.slice(2),i=A.indexOf('--cikti'),OUT=i<0?null:A.splice(i,2)[1];
const kod=fs.readFileSync(path.resolve(__dirname,'../../src/game/parts/249_v213_dil.js'),'utf8').split('/* ==DOM==')[0];const cx={console};vm.createContext(cx);vm.runInContext(kod+';this.dilMotor=dilMotor;this.DIL_AYAR=DIL_AYAR;',cx);
const M=JSON.parse(fs.readFileSync(A.shift())),EN=JSON.parse(fs.readFileSync(path.resolve(__dirname,'en.json'))),G={};for(const f of A)for(const [s,n] of Object.entries(JSON.parse(fs.readFileSync(f))))G[s]=(G[s]||0)+n;
const E=cx.dilMotor(EN,cx.DIL_AYAR.en),S={};M.forEach((o,i)=>{if(EN[o.s]===undefined)S[o.s]='\u0001'+i+'\u0002'+'{}'.repeat((o.s.match(/\{\}/g)||[]).length);});const K=cx.dilMotor(Object.assign({},Object.fromEntries(Object.keys(EN).map(k=>[k,k])),S),{});
let t=0,b=0;const U={},Y=[],par=s=>{const P=[];s.split('\uE000').forEach((x,i)=>{if(i)P.push(null);if(x)P.push(x);});return P;};
const olc=(m,s)=>{if(!s.includes('\uE000'))return m.puan(s);const P=par(s),r=m.satir(P);if(r){const y=r.map(x=>typeof x==='number'?'◦':x).join('');return [y,m.son(P)];}let e=0;return [P.map(x=>{if(x==null)return '◦';const r=m.puan(x);e+=r[1];return r[0];}).join(''),e];};
for(const [s,n] of Object.entries(G)){const h=(s.match(/\p{L}/gu)||[]).length,[y,e]=olc(E,s);t+=h;b+=Math.min(h,e);const [z]=olc(K,s);let v=0;for(const m of z.matchAll(/\u0001(\d+)\u0002/g)){U[m[1]]=(U[m[1]]||0)+n;v=1;}if(e&&!v)Y.push([s,y,e]);}
console.log(Object.keys(G).length+' yazı, çevrilen harf %'+(100-100*b/t).toFixed(1),'· eksik anahtar',Object.keys(U).length,'· kaynağa bağlanamayan',Y.length);
if(OUT)fs.writeFileSync(OUT,JSON.stringify({k:Object.entries(U).sort((a,b)=>b[1]-a[1]).map(([i])=>M[i].s),y:Y}));
