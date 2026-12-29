import { webkit } from '@playwright/test';
import { attendreApplication } from './harness/attendre-application.js';
import { publier, ouvrirServeur, jeterLesPublications } from './harness/serveur-de-publication.js';
const pub=publier(),pause=(m)=>new Promise(f=>setTimeout(f,m)),P='/js/pack-demo-10.js';
const lire=(p)=>p.evaluate(async()=>{const g=await navigator.serviceWorker.getRegistration();const c=await caches.open('essai');await c.put('/x-essai',new Response('a'));const e=await window.reserveHorsLigne.etat();
 return 'trouvée '+!!g+', complète '+!!e.complet+', sert la page '+!!navigator.serviceWorker.controller+', cache utilisable '+!!(await c.match('/x-essai'))});
{const b=await webkit.launch();console.log('WebKit '+b.version());await b.close()}
const jouer=async(panne,ms)=>{const s=await ouvrirServeur(pub);const n=await webkit.launch(),ctx=await n.newContext();await ctx.newPage();const L=[];
 const ouvrir=async()=>{const p=await ctx.newPage();await p.goto(s.origine);await attendreApplication(p);return p};let p;
 if(panne){s.detourner((q,r,c)=>{if(c!==P)return false;r.writeHead(500);r.end();return true});p=await ouvrir();for(let i=0;i<600&&!s.demandes.includes(P);i++)await pause(50);await s.arreter();await pause(4000);await p.close();s.detourner(null);await s.demarrer()}
 p=await ouvrir();await pause(9000);L.push('ouverte : '+await lire(p));await p.close();await pause(ms);p=await ouvrir();await pause(5000);L.push('fermée '+ms/1000+' s : '+await lire(p));
 await s.arreter();let h='non';try{await p.reload({timeout:8000});await attendreApplication(p);h='oui'}catch(e){}L.push('se recharge sans réseau : '+h);
 console.log('■',panne?'première installation ratée':'témoin sans panne',ms/1000+' s\n  '+L.join('\n  '));await n.close()};
await Promise.all([jouer(true,1000),jouer(true,8000),jouer(true,16000),jouer(false,8000),jouer(false,16000)]);jeterLesPublications();process.exit(0)
