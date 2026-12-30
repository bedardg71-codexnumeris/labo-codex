// Banc JETABLE (30 déc. 2026) : quel réglage rend l'image d'une vidéo transparente dans un canevas ?
import { webkit } from '@playwright/test';
import { readFileSync } from 'node:fs';
const lireFilm = (n) => readFileSync(new URL('../fixtures/tableau-blanc-video/' + n, import.meta.url)).toString('base64');
const films = { couleurs: lireFilm('couleurs-12s.webm'), mire: lireFilm('mire-6s.webm') };
const b = await webkit.launch(); console.log('SONDE WebKit ' + b.version());
const cas = [
    ['témoin : taille du film', {}], ['mire', { film: 'mire' }],
    ['élément 2 x 2', { video: 'width:2px;height:2px' }], ['élément 16 x 9', { video: 'width:16px;height:9px' }], ['élément 160 x 90', { video: 'width:160px;height:90px' }],
    ['hôte 2 x 2 coupé, film entier', { hote: 'position:fixed;left:0;bottom:0;width:2px;height:2px;overflow:hidden' }],
    ['opacité 0.01', { hote: 'opacity:0.01' }],
    ['hôte de Luciole', { hote: 'position:fixed;left:0;bottom:0;width:2px;height:2px;overflow:hidden;opacity:0.01;pointer-events:none', video: 'width:2px;height:2px' }],
    ['hôte de Luciole, élément à la taille du film', { hote: 'position:fixed;left:0;bottom:0;width:2px;height:2px;overflow:hidden;opacity:0.01;pointer-events:none', video: 'width:320px;height:180px' }],
    ['hors page', { hors: true }], ['deux vidéos', { deux: true }]
];
for (const [nom, o] of cas) {
    const p = await b.newPage(); await p.setContent('<body></body>');
    const r = await p.evaluate(async ({ film, o }) => {
        const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(film), (c) => c.charCodeAt(0))], { type: 'video/webm' }));
        const creer = async (hote, video, hors) => {
            const v = document.createElement('video'), d = document.createElement('div'); v.muted = true; v.preload = 'auto'; v.playsInline = true;
            d.style.cssText = hote || ''; v.style.cssText = video || ''; d.appendChild(v); if (!hors) document.body.appendChild(d);
            const m = new Promise((f) => { v.onloadedmetadata = f; setTimeout(f, 5000); }); v.src = url; await m; return v;
        };
        if (o.deux) await creer();
        const v = await creer(o.hote, o.video, o.hors), lus = [];
        for (const t of [1.05, 5.5]) {
            const s = new Promise((f) => { v.onseeked = () => f(1); setTimeout(() => f(0), 4000); }); v.currentTime = t; const ok = await s; await new Promise((f) => setTimeout(f, 600));
            const c = document.createElement('canvas'); c.width = 320; c.height = 180; const x = c.getContext('2d'); x.drawImage(v, 0, 0, 320, 180);
            lus.push((ok ? '' : 'DÉLAI ') + [...x.getImageData(288, 162, 1, 1).data].join(','));
        }
        return lus;
    }, { film: films[o.film || 'couleurs'], o });
    console.log('SONDE ' + nom + ' : ' + r.join(' | ')); await p.close();
}
await b.close();
