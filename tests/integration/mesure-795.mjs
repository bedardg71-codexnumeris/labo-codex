// Banc JETABLE (29 déc. 2026) : que devient la réserve après une installation ratée ou interrompue ?
import { webkit } from '@playwright/test';
import { attendreApplication } from './harness/attendre-application.js';
import { publier, reserveDe, ouvrirServeur, jeterLesPublications } from './harness/serveur-de-publication.js';

const pub = publier(), build = reserveDe(pub).build, SUR = reserveDe(pub).fichiers.length;
const PIEGE = '/js/pack-demo-10.js';
const pause = (ms) => new Promise((f) => setTimeout(f, ms));
const ETAT = () => (async () => {
    const r = await navigator.serviceWorker.getRegistration();
    const e = r ? ['installing', 'waiting', 'active'].filter((k) => r[k]).map((k) => k + ':' + r[k].state).join(',') || 'inscription vide' : 'aucune inscription';
    const j = (await window.reserveHorsLigne.journal()).map((t) => t.issue + ' ' + (t.ranges || 0) + (t.motif ? ' (' + t.motif.slice(0, 60) + ')' : '')).join(' ; ');
    const s = await window.reserveHorsLigne.etat();
    return { complet: !!s.complet, ligne: e + ' | register ' + (window.__reg || 'pas appelé') + ' (objet rendu : ' + (window.__r ? (['installing', 'waiting', 'active'].filter((k) => window.__r[k]).map((k) => k + ':' + window.__r[k].state).join(',') || 'vide') : '-') + ')' + ' | journal : ' + (j || 'vide') };
})();
const TEMOIN = () => {
    if (!('serviceWorker' in navigator)) return;
    const v = navigator.serviceWorker.register.bind(navigator.serviceWorker);
    navigator.serviceWorker.register = (...a) => { window.__reg = 'en attente'; const p = v(...a);
        p.then((r) => { window.__reg = 'résolu'; window.__r = r; }, (e) => { window.__reg = 'rejeté ' + e.name + ' ' + e.message; }); return p; };
};
async function suivre(page, s, duree) {
    const t0 = Date.now(); const lignes = []; let der = '', complet = false;
    while (Date.now() - t0 < duree && !complet) {
        const e = await Promise.race([page.evaluate(ETAT), pause(5000).then(() => ({ ligne: 'PAGE MUETTE 5 s' }))]).catch((x) => ({ ligne: 'erreur ' + x.message.slice(0, 80) }));
        if (e.ligne !== der) { lignes.push('      ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s : ' + e.ligne); der = e.ligne; }
        complet = e.complet; await pause(400);
    }
    if (lignes.length > 9) lignes.splice(5, lignes.length - 9, '      …');
    return { complet, lignes, sec: ((Date.now() - t0) / 1000).toFixed(1) };
}
const casser = (s) => s.detourner((q, r, c) => { if (c !== PIEGE) return false; r.writeHead(500); r.end(); return true; });
const jusquAuPiege = async (s) => { for (let i = 0; i < 600 && !s.demandes.includes(PIEGE); i++) await pause(50); };
const jusquALaFin = async (p) => { for (let i = 0; i < 100; i++) { if (!(await p.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.installing))) return; await pause(200); } };
const S = {
    'A échec, serveur coupé, page fermée aussitôt (comme l’essai 7)': async (s, p) => { casser(s); await p.ouvrir(); await jusquAuPiege(s); await s.arreter(); await pause(1500); await p.fermer(); s.detourner(null); await s.demarrer(); },
    'F échec, serveur coupé, page GARDÉE puis rechargée': async (s, p) => { casser(s); await p.ouvrir(); await jusquAuPiege(s); await s.arreter(); await pause(3000); s.detourner(null); await s.demarrer(); },
    'G échec, serveur coupé, installation finie, PUIS page fermée': async (s, p) => { casser(s); await p.ouvrir(); await jusquAuPiege(s); await s.arreter(); await jusquALaFin(p.page); await pause(3000); await p.fermer(); s.detourner(null); await s.demarrer(); },
    'H comme A, page neuve 20 s plus tard': async (s, p) => { casser(s); await p.ouvrir(); await jusquAuPiege(s); await s.arreter(); await pause(1500); await p.fermer(); s.detourner(null); await s.demarrer(); await pause(20000); },
    'I serveur coupé pendant l’installation, page fermée, page neuve': async (s, p) => { await p.ouvrir(); await jusquAuPiege(s); await s.arreter(); await pause(1500); await p.fermer(); await s.demarrer(); },
    'B échec terminé, page gardée puis rechargée (comme l’essai 8)': async (s, p) => { casser(s); await p.ouvrir(); await jusquAuPiege(s); await jusquALaFin(p.page); s.detourner(null); },
    'C échec terminé, page fermée, page neuve': async (s, p) => { casser(s); await p.ouvrir(); await jusquAuPiege(s); await jusquALaFin(p.page); await p.fermer(); s.detourner(null); },
    'D aucune panne : page fermée PENDANT l’installation, page neuve': async (s, p) => { await p.ouvrir(); await jusquAuPiege(s); await p.fermer(); },
    'E serveur coupé pendant l’installation, page gardée puis rechargée': async (s, p) => { await p.ouvrir(); await jusquAuPiege(s); await s.arreter(); await pause(3000); await s.demarrer(); },
};
async function jouer(nom, prepare) {
    const s = await ouvrirServeur(pub); const nav = await webkit.launch();
    const ctx = await nav.newContext(); await ctx.addInitScript(TEMOIN);
    const garde = await ctx.newPage(); // garde le navigateur ouvert quand la page se ferme
    const p = { page: null, async ouvrir() { this.page = this.page || await ctx.newPage(); await this.page.goto(s.origine); await attendreApplication(this.page); }, async fermer() { await this.page.close(); this.page = null; } };
    const dire = [];
    try {
        await prepare(s, p); s.oublierLesDemandes(); await p.ouvrir();
        const demandes = () => 'sw.js ' + s.demandes.filter((d) => d === '/sw.js').length + ', piège ' + s.demandes.filter((d) => d === PIEGE).length;
        let r = await suivre(p.page, s, 25000);
        dire.push('   première réouverture : ' + (r.complet ? 'COMPLÈTE en ' + r.sec + ' s' : 'PAS COMPLÈTE après 25 s') + ' (demandes : ' + demandes() + ')', ...r.lignes);
        if (!r.complet) { s.oublierLesDemandes(); await p.fermer(); await pause(35000); await p.ouvrir(); r = await suivre(p.page, s, 20000);
            dire.push('   Luciole fermée 35 s puis rouverte : ' + (r.complet ? 'COMPLÈTE en ' + r.sec + ' s' : 'PAS COMPLÈTE') + ' (demandes : ' + demandes() + ')', ...r.lignes); }
        if (!r.complet) { s.oublierLesDemandes(); await p.page.reload(); await attendreApplication(p.page); r = await suivre(p.page, s, 12000);
            dire.push('   après un rechargement : ' + (r.complet ? 'COMPLÈTE en ' + r.sec + ' s' : 'PAS COMPLÈTE') + ' (demandes : ' + demandes() + ')', ...r.lignes); }
    } catch (e) { dire.push('   ERREUR DU BANC : ' + e.message.slice(0, 300)); }
    void garde; await nav.close().catch(() => {}); await s.arreter();
    console.log('■ ' + nom + '\n' + dire.join('\n'));
}
const choix = process.argv[2] || '', b = await webkit.launch(); console.log('WebKit ' + b.version() + ' ; build ' + build + ', ' + SUR + ' fichiers'); await b.close();
const liste = Object.entries(S).filter(([n]) => !choix || choix.includes(n[0]));
const file = liste.slice(); await Promise.all([1, 2, 3].map(async () => { while (file.length) { const [n, f] = file.shift(); await jouer(n, f); } }));
jeterLesPublications(); process.exit(0);
