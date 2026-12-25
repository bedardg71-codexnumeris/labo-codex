import { test, expect } from '@playwright/test';
import { indexHtml } from './harness/classe-de-banc.js';
import { attendreApplication } from './harness/attendre-application.js';

// #1363 (22 déc. 2026) — RIEN N'EST ÉCRASÉ QUAND LA BASE RÉPOND APRÈS LA PAGE.
//
// Au-delà de 25 Ki caractères, une clé ne vit qu'en IndexedDB : tant que `db-ready` n'est pas parti, `getSync` la
// rend vide. Le démarrage (js/main.js) et les gabarits (js/gabarits-utils.js) partaient à DOMContentLoaded, sans
// attendre : base en retard, la valeur de départ d'un module REMPLAÇAIT les données (les interventions du trimestre
// par `[]`, la bibliothèque de grilles par les trois gabarits). Sous WebKit, `db-ready` part à quelques dizaines de
// millisecondes de DOMContentLoaded, d'un côté ou de l'autre selon la machine ; le retard est donc PROVOQUÉ ici
// (la base s'ouvre une demi-seconde après la page), pour que l'essai ne dépende pas de la machine.
//
// ▣ BREAK-TEST (22 déc.) : sur main (1.283.0), les deux essais sont ROUGES (0 sur 32), sous WebKit et Chromium.
// Données FICTIVES.
//
// 1.294, lot A (24 déc. 2026) : le chargeur (js/demarrage-apres-la-base.js) retient `DOMContentLoaded` jusqu'à la
// base. Le retard se compte donc depuis l'appel à `open` (compté depuis DOMContentLoaded, le banc s'interbloquait),
// et l'attente « base pas encore lisible à DOMContentLoaded » est retirée : elle est fausse par construction.
// À sa place, le banc vérifie que le retard a bien eu lieu, et que DOMContentLoaded n'a atteint les modules qu'après.

const RETARD = 500;   // après l'appel à `open`, quelle que soit la vitesse de chargement

const grilles = Array.from({ length: 32 }, (_, i) => ({ id: 'FICTIF_' + i, nom: 'Grille fictive ' + i, type: 'holistique', dansBibliotheque: true,
    criteres: [{ id: 'CR_' + i, nom: 'Critère fictif', type: 'holistique', ponderation: 100 }], description: 'x'.repeat(1200) }));
const interventions = Array.from({ length: 32 }, (_, i) => ({ id: 'FICTIF_' + i, type: 'individuelle', titre: 'Rencontre fictive ' + i,
    date: '2032-10-01', statut: 'planifiee', etudiants: [], notes: 'x'.repeat(1200) }));

for (const [quoi, cle, objets] of [
    ['les 32 grilles de la bibliothèque', 'bibliothequeGrilles', grilles],
    ['les 32 interventions du trimestre', 'a2032_interventions', interventions]
]) test(`base en retard sur la page : ${quoi} sont encore là`, async ({ page }) => {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.addInitScript((retard) => {
        document.addEventListener('DOMContentLoaded', () => { window.__baseLisibleAuDcl = window.dbReady === true; });
        window.addEventListener('db-ready', () => { window.__baseLisibleA = window.__baseLisibleA ?? performance.now(); }, true);
        if (!localStorage.getItem('__banc_retard')) return;
        const ouvrir = IDBFactory.prototype.open;
        IDBFactory.prototype.open = function (...a) {
            const demande = {};
            window.__ouvertureDemandeeA = window.__ouvertureDemandeeA ?? performance.now();
            setTimeout(() => {
                const vraie = ouvrir.apply(this, a);
                Object.defineProperty(demande, 'result', { get: () => vraie.result });
                Object.defineProperty(demande, 'error', { get: () => vraie.error });
                ['onsuccess', 'onerror', 'onupgradeneeded', 'onblocked'].forEach((k) => {
                    vraie[k] = (e) => { if (demande[k]) demande[k].call(vraie, e); };
                });
            }, retard);
            return demande;
        };
    }, RETARD);

    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.evaluate(async ({ cle, objets }) => {
        await db.set('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        await db.set('trimestreActif', 'a2032');
        await db.set(cle, objets);   // security-ok: banc, données fictives
        await db.flush();
        localStorage.setItem('__banc_retard', '1');
    }, { cle, objets });
    expect(await page.evaluate((k) => db.memoryCache.has(k), cle), 'la clé dépasse le seuil : IndexedDB seule').toBe(true);

    await page.reload();
    await attendreApplication(page);
    expect(await page.evaluate(() => window.__baseLisibleA - window.__ouvertureDemandeeA), 'le retard est réel').toBeGreaterThanOrEqual(RETARD);
    expect(await page.evaluate(() => window.__baseLisibleAuDcl), 'DOMContentLoaded n’atteint les modules qu’une fois la base lisible').toBe(true);
    // Le démarrage est fini : les gabarits, semés après la base, sont dans la bibliothèque.
    const lire = (k) => page.evaluate(async (c) => { await db.flush(); return ((await db.get(c)) || []).map((o) => o.id); }, k);
    await expect.poll(async () => (await lire('bibliothequeGrilles')).filter((id) => id.startsWith('GABARIT_')).length).toBeGreaterThan(0);
    expect((await lire(cle)).filter((id) => id.startsWith('FICTIF_')).length).toBe(32);
});
