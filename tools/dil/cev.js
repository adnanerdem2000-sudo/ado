#!/usr/bin/env node
/* Bir metnin nasıl çevrildiğini gösterir: node tools/dil/cev.js <dil> "metin" ["metin"…]  Çıktı: çeviri · karşılığı bulunmayan harf sayısı */
const fs=require('fs'),path=require('path'),vm=require('vm'),[,,d,...T]=process.argv,k=fs.readFileSync(path.resolve(__dirname,'../../src/game/parts/249_v213_dil.js'),'utf8').split('/* ==DOM==')[0],c={console};vm.createContext(c);vm.runInContext(k+';this.m=dilMotor;this.a=DIL_AYAR;',c);
const m=c.m(JSON.parse(fs.readFileSync(path.resolve(__dirname,d+'.json'))),c.a[d]);for(const t of T){const [y,n]=m.puan(t);console.log(t,'→',y,'·',n);}
