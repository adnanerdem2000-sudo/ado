#!/usr/bin/env node
/* src/game/data/iklim.js üretimi: şehirler (sehir.json), kulüp → şehir (kulup_sehir.json) ve aylık iklim ortalamaları (normal.json).
   Kaynak: kulüplerin şehri ve stat konumu Wikidata (CC0) + elle denetim; koordinat ve yükselti Open-Meteo geocoding (GeoNames); iklim NASA POWER 2014-2023.
   Kullanım: node tools/iklim/uret.js   (ağ gerekmez) → ardından bash build.sh
   Yeni kulüp: kulup_sehir.json'a "kulüp_id":"TR|Şehir" ekle; şehir yeniyse sehir.json'a konumunu yaz ve nasa_cek.js'i çalıştır. */
'use strict';const fs=require('fs'),path=require('path'),D=__dirname,S=require('./sehir.json'),K=require('./kulup_sehir.json'),N=require('./normal.json');
const AL=[];for(let i=35;i<127;i++)if(![39,60,92,96].includes(i))AL.push(String.fromCharCode(i));const c=x=>AL[Math.max(0,Math.min(87,Math.round(x)))];
const gi={},G=[],TZ=[],SH=[],sh={};
for(const k in S){const s=S[k],g=Math.round(s.lat*2)/2+'_'+Math.round(s.lon/.625)*.625,n=N[g];if(!n)throw Error('iklim yok: '+k+' '+g);
  if(gi[g]==null){gi[g]=G.length;G.push(n[1].map(a=>c(a[0]+36)+c(a[1]+50)+c(a[2]*9)+c(a[3]*87)+c(a[4]*87)+c(a[5]*87)+c(a[6]*87)+c(a[7]*87)+c(a[8]*.87)).join(''));}
  let t=TZ.indexOf(s.tz);if(t<0)t=TZ.push(s.tz)-1;const dt=Math.round((n[0]-(s.el==null?n[0]:s.el))*.055)/10;sh[k]=SH.length;
  SH.push([k.split('|')[1],k.split('|')[0],Math.round(s.lat*100),Math.round(s.lon*100),t,gi[g],Math.round(dt*10)].join('|'));}
const C=SH.map(()=>[]);for(const id in K){if(sh[K[id]]==null)throw Error('şehir yok: '+id+' '+K[id]);C[sh[K[id]]].push(id);}
const o='var IKL={"tz":'+JSON.stringify(TZ.join('|'))+',"s":'+JSON.stringify(SH.map((x,i)=>x+'|'+C[i].join(',')).join('\n'))+',"g":'+JSON.stringify(G.join(''))+'};\n';
fs.writeFileSync(path.join(D,'../../src/game/data/iklim.js'),o);console.log(SH.length,'şehir',G.length,'iklim noktası',Object.keys(K).length,'kulüp',Math.round(o.length/1024),'KB');
