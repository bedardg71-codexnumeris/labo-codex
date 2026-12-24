// #1286 (24 déc. 2026) — octets par pixel d'un JPEG selon l'encodeur du navigateur (WebKit du Mac, libjpeg ailleurs).
// Usage : node tests/mesures/poids-jpeg-1286.mjs RACINE_DU_DEPOT. Lit deux photos de copies fictives, n'écrit rien.
import path from 'node:path'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const racine=path.resolve(process.argv[2]); const req=createRequire(racine+'/tests/package.json'); const pw=req('@playwright/test');
const ph=n=>fs.readFileSync(racine+'/tests/fixtures/perspective-coins/'+n).toString('base64');
for (const m of ['webkit','chromium']) { let b; try{b=await pw[m].launch();}catch(e){console.log(m,'absent');continue;}
 const p=await b.newPage(); const r=await p.evaluate(async(photos)=>{
  const enc=(c,q)=>new Promise(r=>c.toBlob(b=>r(b.size),'image/jpeg',q)); const out={};
  const s=document.createElement('canvas'); s.width=s.height=128; const x=s.getContext('2d'); const d=x.createImageData(128,128); let g=1;
  for(let i=0;i<128*128;i++){ g=(g*1103515245+12345)%2147483648; const v=(((i%128)>>3)+((i>>7)>>3))%4===0?60:215; const b=(g>>16)%25; d.data.set([v+b,v+b-6,v+b-14,255],i*4);} x.putImageData(d,0,0);
  out.sonde={}; for(const q of [.8,.88,.92]) out.sonde[q]=await enc(s,q);
  for(const [n,b64] of Object.entries(photos)){ const im=new Image(); im.src='data:image/jpeg;base64,'+b64; await im.decode();
   for(const [cas,max,q] of [['seule1400',1400,.8],['seule1400',1400,.88],['resmax',3300,.88],['resmax',3300,.92],['petite',1200,.92],['petite',1200,.88]]){ const k=Math.min(1,max/Math.max(im.width,im.height)); const c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext('2d').drawImage(im,0,0,c.width,c.height); out[n+' '+cas+' q'+q]=[c.width,c.height,+(await enc(c,q)/(c.width*c.height)).toFixed(4)]; } }
  return out; },{loutre:ph('loutre-pleine-image.jpg'),tapir:ph('tapir-sur-le-bureau.jpg')});
 console.log(m,JSON.stringify(r,null,1).replace(/\n\s+(?=[\d\]])/g,' ')); await b.close(); }
