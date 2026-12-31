#!/usr/bin/env node
/* İngilizce gezide (gez.js --dil en) ekranda kalan Türkçe kelimeleri bulur: sözlüğün Türkçe yanında geçip İngilizce yanında hiç geçmeyen, özel ad olmayan kelimeler.
   node tools/dil/kalan.js <dil> <gez.json…> [--n 120]   Çıktı: kelime oranı ve en sık kalan yazılar */
const fs=require('fs'),path=require('path'),A=process.argv.slice(2),i=A.indexOf('--n'),N=i<0?120:+A.splice(i,2)[1],SOZ=JSON.parse(fs.readFileSync(path.resolve(__dirname,A.shift()+'.json'))),G={};
for(const f of A)for(const [s,n] of Object.entries(JSON.parse(fs.readFileSync(f))))G[s]=(G[s]||0)+n;
const K=/[\p{L}]+/gu,T=new Set(),E=new Set();for(const k in SOZ){for(const m of k.matchAll(K))if(m[0][0]!==m[0][0].toLocaleUpperCase('tr-TR'))T.add(m[0]);for(const m of SOZ[k].matchAll(K))E.add(m[0].toLowerCase());}
const tur=w=>w.length>1&&(T.has(w)||T.has(w.toLocaleLowerCase('tr-TR')))&&!E.has(w.toLowerCase());
let t=0,b=0;const Y=[];for(const [s,n] of Object.entries(G)){const W=s.match(K)||[];t+=W.length;const B=W.filter(w=>tur(w)&&!(w[0]!==w[0].toLowerCase()&&!T.has(w)&&W.length<4));b+=B.length;if(B.length)Y.push([B.length,n,s,B]);}
console.log(Object.keys(G).length+' yazı, Türkçe kalan kelime %'+(100*b/t).toFixed(2)+' ·',Y.length,'yazıda');
Y.sort((a,b)=>b[0]-a[0]||b[1]-a[1]);for(const y of Y.slice(0,N))console.log(y[0]+'×'+y[1]+' ['+y[3].slice(0,5).join(',')+'] '+y[2].slice(0,260));
