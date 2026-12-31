#!/usr/bin/env node
/* Çeviri dosyasını oyunun okuduğu veriye çevirir: node tools/dil/sozluk.js en  (tools/dil/en.json → src/game/data/dil_en.js).
   Yer tutucu sayısı uymayan satırları bildirir. {} sırayla, {0} {1}… numarayla, {o} sıra sayısı (3 → 3rd). */
const fs=require('fs'),path=require('path'),R=path.resolve(__dirname,'../..'),k=process.argv[2]||'en',S=JSON.parse(fs.readFileSync(`${R}/tools/dil/${k}.json`,'utf8'));let kotu=0;
for(const [a,b] of Object.entries(S)){const n=(a.match(/\{\}/g)||[]).length,Y=b.match(/\{(\d|o)?\}/g)||[];if(Y.some(y=>/\d/.test(y))?Y.some(y=>+y.slice(1,-1)>=n):Y.length>n){console.log('yer tutucu:',a.slice(0,100),'→',b.slice(0,100));kotu++;}}
fs.writeFileSync(`${R}/src/game/data/dil_${k}.js`,`var DIL_${k.toUpperCase()} = ${JSON.stringify(S)};\n`);console.log(Object.keys(S).length+' metin yazıldı',kotu?kotu+' sorunlu':'');process.exit(kotu?1:0);
