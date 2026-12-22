// MESURE — ce que la page calcule au repos (machines modestes, piste B, 22 déc. 2026).
//
// Usage, depuis tests/ :   node mesures/repos.mjs [racine d'un arbre] [secondes]
//   racine   : un arbre du dépôt (défaut : celui-ci). Donner un autre arbre (git worktree) compare avant et après.
//   secondes : durée de chaque observation, sans toucher à rien (défaut 10).
//
// Trois scènes, dans Chromium sans écran :
//   1. l'accueil d'un espace vide, en-tête visible (le ciel des lucioles se dessine : la boucle tourne, c'est voulu) ;
//   2. le même accueil, les deux ciels retirés de l'affichage (attendu : 0 appel à requestAnimationFrame) ;
//   3. la démo, sur le suivi du groupe (attendu : aucune animation dont les images clés touchent autre chose
//      que `transform` ou `opacity`) ;
//   4. la même, ciels retirés : ce que coûtent les lucioles du suivi à elles seules.
// Pour chaque scène : appels à requestAnimationFrame, animations en cours et propriétés animées, et le temps de
// calcul du processus de rendu (tâches, styles, mise en page) lu par le protocole de Chromium.

import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const racine = path.resolve(process.argv[2] || '..');
const secondes = Number(process.argv[3] || 10);
const DERNIER_DRAPEAU = 'migration_pratiqueId_to_configurable_id_done';
const executable = '/opt/pw-browsers/chromium';

const navigateur = await chromium.launch(fs.existsSync(executable) ? { executablePath: executable } : {});
const contexte = await navigateur.newContext({ viewport: { width: 1180, height: 820 } });
const page = await contexte.newPage();
page.on('dialog', (d) => d.dismiss().catch(() => {}));
await page.addInitScript(() => {
    window.__rAF = 0;
    const vrai = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => { window.__rAF++; return vrai(f); };
});
const cdp = await contexte.newCDPSession(page);
await cdp.send('Performance.enable');
const lire = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));

async function observer(scene) {
    await page.waitForTimeout(1500);   // laisser retomber ce que la scène vient de déclencher
    const avant = await lire();
    const rafAvant = await page.evaluate(() => window.__rAF);
    await page.waitForTimeout(secondes * 1000);
    const apres = await lire();
    const etat = await page.evaluate(() => {
        const proprietes = {};
        const animations = document.getAnimations().filter((a) => a.playState === 'running');
        animations.forEach((a) => {
            const cles = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : [];
            const noms = new Set();
            cles.forEach((k) => Object.keys(k).forEach((n) => { if (!['offset', 'easing', 'composite', 'computedOffset'].includes(n)) noms.add(n); }));
            const cle = (a.animationName || a.transitionProperty || 'autre') + ' : ' + [...noms].sort().join(', ');
            proprietes[cle] = (proprietes[cle] || 0) + 1;
        });
        return { rAF: window.__rAF, animationsEnCours: animations.length, parAnimation: proprietes };
    });
    const ms = (n) => Math.round((apres[n] - avant[n]) * 1000);
    return {
        scene, secondes,
        appelsRAF: etat.rAF - rafAvant,
        animationsEnCours: etat.animationsEnCours,
        parAnimation: etat.parAnimation,
        calculMs: { taches: ms('TaskDuration'), styles: ms('RecalcStyleDuration'), miseEnPage: ms('LayoutDuration'), script: ms('ScriptDuration') },
        recalculsDeStyles: apres.RecalcStyleCount - avant.RecalcStyleCount
    };
}

const resultats = [];
await page.goto('file://' + path.join(racine, 'index.html'));
await page.waitForFunction((d) => window.dbReady === true && window.db?.getSync?.(d, false) === true, DERNIER_DRAPEAU, { timeout: 60000 });
resultats.push(await observer('accueil, en-tête visible'));

await page.addStyleTag({ content: '#bulles-container, #bulles-container-nav { display: none !important; }' });
resultats.push(await observer('accueil, ciels retirés de l’affichage'));

await page.reload();
await page.waitForFunction((d) => window.dbReady === true && window.db?.getSync?.(d, false) === true, DERNIER_DRAPEAU, { timeout: 60000 });
await page.click('#entete-menu-bouton');
await page.click('#menu-demo-explorer');
await page.waitForSelector('body.mode-demo', { timeout: 60000 });
await page.locator('#parcours-bulle').getByRole('button', { name: 'Explorer seul·e' }).click({ timeout: 30000 });
await page.waitForSelector('#section-suivi .barre-etudiant', { timeout: 30000 });
const lucioles = await page.locator('.barre-etudiant').count();
resultats.push(Object.assign(await observer('démo, suivi du groupe'), { luciolesDuSuivi: lucioles }));

await page.addStyleTag({ content: '#bulles-container, #bulles-container-nav { display: none !important; }' });
resultats.push(Object.assign(await observer('démo, suivi du groupe, ciels retirés de l’affichage'), { luciolesDuSuivi: lucioles }));

await navigateur.close();
process.stdout.write(JSON.stringify({ racine, resultats }, null, 2) + '\n');
