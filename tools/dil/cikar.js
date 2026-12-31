#!/usr/bin/env node
/* Oyundaki Türkçe metinleri kaynaktan çıkarır: node tools/dil/cikar.js [çıktı.json]
   Her metin, ekrandaki bir yazı parçasıdır (HTML etiketleri ayıklanır); değişken yerler {} ile gösterilir. */
const fs=require('fs'),path=require('path'),R=path.resolve(__dirname,'../..');let ts;try{ts=require('typescript');}catch(e){ts=require(path.join(require('child_process').execSync('npm root -g').toString().trim(),'typescript'));}
const H='\u0001',N=new Map();
const norm=s=>s.replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
function ekle(s,f){s=norm(s).replace(/\u0001/g,'{}').replace(/\{[a-zA-Z]{1,6}\}/g,'{}');if(!/[A-Za-zÇĞİÖŞÜçğıöşüâîû]{2}/.test(s.replace(/\{\}/g,'')))return;const o=N.get(s)||{n:0,f:new Set()};o.n++;o.f.add(f);N.set(s,o);}
function html(s,f){/* öznitelikler */s.replace(/(?:title|aria-label|placeholder|alt|data-key)="([^"]*)"/g,(m,a)=>{ekle(a,f);});
  s=s.replace(/<style[\s\S]*?<\/style>/g,'').replace(/<!--[\s\S]*?-->/g,'');for(const p of s.split(/<\/?[a-zA-Z][^<>]*>|<[a-zA-Z][^<>]*$|^[^<>]*"[^<>]*>/))ekle(p,f);}
const TRH=/[çğıöşüÇĞİÖŞÜâ]/;
function js(src,f){const sf=ts.createSourceFile(f,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
  const g=(n)=>{if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)){const t=n.text,p=n.parent;
      if(ts.isPropertyAssignment(p)&&p.name===n){}else if(t.length>1&&!/^[#.\w-]+$/.test(t)||/^[A-ZÇĞİÖŞÜ][a-zçğıöşü]{2,}$/.test(t)||TRH.test(t)){if(/</.test(t))html(t,f);else if(!/^[\w.#:\[\]=>\-\s*,()'"+~^$]*$/.test(t)||/^[A-ZÇĞİÖŞÜ][\wçğıöşü]+( [\wçğıöşüÇĞİÖŞÜ,.!?]+)*[.!?…]?$/.test(t))ekle(t,f);}}
    else if(ts.isTemplateExpression(n)){let t=n.head.text;for(const s of n.templateSpans)t+=H+s.literal.text;if(/</.test(t)||/>/.test(t))html(t,f);else if(/[A-Za-zÇĞİÖŞÜçğıöşü]{2}/.test(t.replace(/\u0001/g,'')))ekle(t,f);}
    ts.forEachChild(n,g);};g(sf);}
const L=[];for(const f of fs.readdirSync(R+'/src/game/parts'))if(f.endsWith('.js'))L.push(['oyun',R+'/src/game/parts/'+f]);
(function g(d){for(const f of fs.readdirSync(d)){const p=d+'/'+f;if(fs.statSync(p).isDirectory())g(p);else if(f.endsWith('.js'))L.push(['mac',p]);}})(R+'/src/adoball/js');
for(const [k,p] of L)js(fs.readFileSync(p,'utf8'),k+':'+path.basename(p));
html(fs.readFileSync(R+'/src/adoball/body.html','utf8').replace(/<script[\s\S]*?<\/script>/g,''),'mac:body');html(fs.readFileSync(R+'/src/shell/body.html','utf8').replace(/<script[\s\S]*?<\/script>/g,''),'oyun:body');
const O=[...N].map(([s,o])=>({s,n:o.n,f:[...o.f]}));if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(O));
let k=0,by={};for(const o of O){k+=o.s.length;const g=o.f[0].split(':')[0];by[g]=(by[g]||0)+1;}console.log(O.length+' metin, '+k+' karakter',by);
if(require.main===module&&process.argv[3]){const D={};for(const o of O)for(const f of o.f)D[f]=(D[f]||0)+o.s.length;console.log(Object.entries(D).sort((a,b)=>b[1]-a[1]).slice(0,40).map(x=>x.join(' ')).join('\n'));}
