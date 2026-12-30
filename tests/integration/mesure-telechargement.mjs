// Banc JETABLE (30 déc. 2026) : quelle façon de télécharger un fichier ne part pas ?
import { webkit } from '@playwright/test';
const b = await webkit.launch(); console.log('SONDE WebKit ' + b.version() + ' ' + process.platform);
const cas = [];
for (const dansLaPage of [false, true]) for (const liberer of ['aussitôt', 'après 2 s']) for (const ext of ['.luciole', '.zip', '.json']) for (const type of ext === '.json' ? ['application/json'] : ['application/zip', '']) cas.push({ dansLaPage, liberer, ext, type });
for (const o of cas) {
    const lus = [];
    for (let i = 0; i < 3; i++) {
        const p = await b.newPage(); await p.setContent('<button id="b">x</button>');
        const t = p.waitForEvent('download', { timeout: 4000 }).then(async (d) => (await d.failure()) ? 'raté' : 'oui').catch(() => 'RIEN');
        await p.evaluate((o) => { document.getElementById('b').onclick = async () => {
            await new Promise((f) => setTimeout(f, 50));
            const a = document.createElement('a'), u = URL.createObjectURL(new Blob([new Uint8Array(5000)], { type: o.type }));
            a.href = u; a.download = 'essai' + o.ext; if (o.dansLaPage) document.body.appendChild(a); a.click(); if (o.dansLaPage) a.remove();
            if (o.liberer === 'aussitôt') URL.revokeObjectURL(u); else setTimeout(() => URL.revokeObjectURL(u), 2000);
        }; }, o);
        await p.click('#b'); lus.push(await t); await p.close();
    }
    console.log('SONDE ' + (o.dansLaPage ? 'lien dans la page' : 'lien hors page') + ', libéré ' + o.liberer + ', ' + o.ext + ' (' + (o.type || 'sans type') + ') : ' + lus.join(' '));
}
await b.close();
