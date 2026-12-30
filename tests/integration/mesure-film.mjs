// Banc JETABLE (30 déc. 2026) : le canevas lit-il l'image d'une vidéo ?
import { webkit } from '@playwright/test';
import { readFileSync } from 'node:fs';
const film = readFileSync(new URL('../fixtures/tableau-blanc-video/mire-6s.webm', import.meta.url)).toString('base64');
const b = await webkit.launch(); console.log('WebKit ' + b.version());
const p = await b.newPage(); await p.setContent('<body></body>');
for (const [hote, blob] of [['visible', true], ['visible', false], ['caché 1px', true]]) {
    const r = await p.evaluate(async ({ film, hote, blob }) => {
        const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
        const d = document.createElement('div'); if (hote !== 'visible') d.style.cssText = 'position:fixed;width:1px;height:1px;overflow:hidden;opacity:0.01'; d.appendChild(v); document.body.appendChild(d);
        v.src = blob ? URL.createObjectURL(new Blob([Uint8Array.from(atob(film), (c) => c.charCodeAt(0))], { type: 'video/webm' })) : 'data:video/webm;base64,' + film;
        const evt = (e, ms) => new Promise((f) => { v.addEventListener(e, () => f('oui'), { once: true }); setTimeout(() => f('DÉLAI'), ms); });
        const meta = await evt('loadedmetadata', 8000); const sortie = { meta, taille: v.videoWidth + 'x' + v.videoHeight, lus: [] };
        for (const t of [0.5, 2.5, 4.5]) {
            let presente = 'non'; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback((_, i) => { presente = i.mediaTime.toFixed(2); });
            const s = evt('seeked', 5000); v.currentTime = t; const seek = await s; await new Promise((f) => setTimeout(f, 700));
            const lire = async (source, opt) => { const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; const x = c.getContext('2d', opt); try { x.drawImage(await source(), 0, 0); } catch (e) { return e.name; } return [...x.getImageData(c.width / 2, c.height / 2, 1, 1).data].join(','); };
            sortie.lus.push({ t, seek, presente, pret: v.readyState, direct: await lire(() => v), memoire: await lire(() => v, { willReadFrequently: true }), bitmap: await lire(() => createImageBitmap(v)) });
        }
        d.remove(); return sortie;
    }, { film, hote, blob });
    console.log(hote + (blob ? ', blob' : ', data') + ' : ' + r.meta + ' ' + r.taille); r.lus.forEach((l) => console.log('   ' + JSON.stringify(l)));
}
await b.close();
