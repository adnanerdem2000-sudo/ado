#!/usr/bin/env node
/* Ekranda görünen yazıları (gez.js çıktıları) kaynaktaki metinlerle eşler: hangi anahtar kaç kez görünüyor, hangi yazı hiçbirine uymuyor.
   node tools/dil/esle.js <metin.json (cikar.js)> <gez1.json> [gez2.json…] [--sozluk en.json] --cikti <önek>  → <önek>_anahtar.json, <önek>_kalan.json */
const fs=require('fs'),path=require('path'),vm=require('vm');const A=process.argv.slice(2),opt=k=>{const i=A.indexOf(k);if(i<0)return null;const v=A[i+1];A.splice(i,2);return v;},ON=opt('--cikti')||'esle';
const kod=fs.readFileSync(path.resolve(__dirname,'../../src/game/parts/249_v213_dil.js'),'utf8').split('/* ==DOM==')[0];const cx={console};vm.createContext(cx);vm.runInContext(kod.replace('const dilSec=','var dilSec=')+';this.dilMotor=dilMotor;this.DIL_AYAR=DIL_AYAR;',cx);
const M=JSON.parse(fs.readFileSync(A.shift())),G={};for(const f of A)for(const [s,n] of Object.entries(JSON.parse(fs.readFileSync(f))))G[s]=(G[s]||0)+n;
/* her anahtarın "çevirisi" kendi numarasıdır: hangi anahtarların kullanıldığı çıktıdan okunur */
const S={};M.forEach((o,i)=>{const n=(o.s.match(/\{\}/g)||[]).length;S[o.s]='\u0001'+i+'\u0002'+'{}'.repeat(n)+'';});
const E=cx.dilMotor(S,{}),U={},K=[];for(const [s,n] of Object.entries(G)){const [y,b]=E.puan(s);for(const m of y.matchAll(/\u0001(\d+)\u0002/g))U[m[1]]=(U[m[1]]||0)+n;if(b)K.push([s,n,b]);}
const L=Object.entries(U).map(([i,n])=>[M[i].s,n]).sort((a,b)=>b[1]-a[1]);fs.writeFileSync(ON+'_anahtar.json',JSON.stringify(L));K.sort((a,b)=>b[1]*b[2]-a[1]*a[2]);fs.writeFileSync(ON+'_kalan.json',JSON.stringify(K));
console.log(Object.keys(G).length+' görünen yazı →',L.length+' anahtar',L.reduce((a,x)=>a+x[0].length,0)+' karakter;',K.length+' yazı tam eşleşmedi');
