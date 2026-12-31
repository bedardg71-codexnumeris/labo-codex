import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// UNE SEULE SOURCE PAR FAMILLE DE SEUILS (décision de Grégoire, 30 oct. 2026), dans un vrai WebKit, sur le pack de
// démo : A et C suivent les champs de Suivi › Dépistage, P suit les repères de l'échelle.

async function demo(page, avant) {
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && window.PACK_DEMARRAGE, null, { timeout: 30000 });
    await page.evaluate(() => db.setSync('backupNePlusRappeler', 'true'));
    if (avant) await page.evaluate(avant);
    await page.evaluate(() => window.activerModeDemo());
    await page.waitForFunction(() => window.estEnModeDemo && window.estEnModeDemo() && window.dbReady === true && window.demarrageTermine === true, null, { timeout: 30000 });
    await page.evaluate(() => naviguerVers('tableau-bord', 'apercu'));
    await page.evaluate(() => document.getElementById('btn-toggle-panneau-prioritaire').click());
    await expect(page.locator('.prioritaire-tri-btn').first()).toBeVisible();
    // Les trois barres se dessinent à part de la liste : lues trop tôt, il n'y en avait aucune.
    await expect(page.locator('.barre-indicateur')).toHaveCount(3);
}

const LIRE = `() => ({
    filtres: [...document.querySelectorAll('.prioritaire-tri-btn')].map((b) => b.textContent.replace(/\\u00a0/g, ' ')),
    pastilles: [...document.querySelectorAll('.etudiant-suivi-item')].map((i) => [...i.querySelectorAll('.prioritaire-indice')].map((c) => c.textContent.replace(/\\u00a0/g, ' ').trim() + (c.className.includes('critique') ? ' R' : c.className.includes('attention') ? ' J' : ''))),
    fond: [...document.querySelectorAll('.barre-indicateur')].map((b) => b.style.background)
})`;

test('sans rien d’enregistré : les défauts 95 · 90 · 85 et les repères de l’échelle commandent filtres, pastilles et barres', async ({ page }) => {
    await demo(page);
    const r = await page.evaluate('(' + LIRE + ')()');
    expect(r.filtres).toContain('A ou C < 85 %');
    expect(r.filtres).toContain('P < 65 %');
    // La fiche fictive de la capture du 30 oct. : A 84 et C 80 au palier le plus bas, P entre les deux repères.
    // 14 déc. 2026 (PR 138, #1335) : les notes de la démo réécrites par le moteur ; son P passe de 68 à 66,4 %.
    // 16 déc. 2026 (1.278, lot C des traces) : sa dernière copie change dans la démo (décision de Grégoire) ; 66,4 devient 65,3 %.
    expect(r.pastilles.flat()).toEqual(expect.arrayContaining(['A 84 % R', 'C 80 % R', 'P 65,3 % J']));
    // #1076 (9 déc. 2026) : le repère se compare à la note au dixième, pas arrondie à l'unité. La démo réécrite (PR 138) n'a
    // plus la fiche à 64,9 % ; le banc vérifie la règle sur toutes les pastilles P : sous 65 %, rouge ; de 65 % au
    // second repère, jaune ou sans couleur, jamais rouge.
    const p = r.pastilles.flat().filter((t) => t.startsWith('P ')).map((t) => ({ v: parseFloat(t.slice(2).replace(',', '.')), t }));
    expect(p.length).toBeGreaterThan(5);
    for (const { v, t } of p) expect(t.endsWith(' R'), t).toBe(v < 65);
    // Depuis les lucioles (1.275.0, demande n° 142), la bande n'est plus peinte ; les arrêts du fond (78,57 %, 50 %)
    // sont jugés au chiffre près par tests/unit/sentinelle-barres-apercu-2026-10-30.test.js (précédent : barres-apercu-axe).
    expect(r.fond).toEqual(['', '', '']);
});

test('un réglage enregistré n’est pas réécrit, et tout le suit ; idme figé reste dans l’objet sans être lu', async ({ page }) => {
    const enregistre = { nombreProductionsAnalyse: 3, progressionArtefacts: 0.05, directionRisque: 0.05, defiSpecifique: 0.7,
        idme: { insuffisant: 0.64, developpement: 0.75, maitrise: 0.85 }, interpretation: { excellent: 0.75, bon: 0.7, acceptable: 0.65 } };
    await demo(page, `db.setSync('seuilsInterpretation', ${JSON.stringify(enregistre)})`);
    const r = await page.evaluate('(' + LIRE + ')()');
    expect(r.filtres).toContain('A ou C < 65 %');
    expect(r.pastilles.flat()).toEqual(expect.arrayContaining(['A 84 %', 'C 80 %']));
    expect(await page.evaluate(() => db.getSync('seuilsInterpretation', null))).toEqual(enregistre);
});

test('le bouton de la carte « Les constats » n’écrit aucun nombre (↻ #1424 : il remet aussi les phrases)', async ({ page }) => {
    await demo(page);
    const texte = await page.evaluate(() => document.querySelector('[data-action="restaurerConstatsDefautV2"]').textContent.replace(/\s+/g, ' ').trim());
    expect(texte).toBe('Remettre les valeurs par défaut');
});

test('Outils d’observation : le champ du bas accepte 85, le désordre est refusé, « Restaurer » lit les défauts, l’Aide aussi', async ({ page }) => {
    await demo(page);
    await page.evaluate(() => naviguerVers('labo', 'outils-observation')).catch(() => {});
    const r = await page.evaluate(() => {
        const champ = (id) => document.getElementById(id);
        const poser = (b, a, h) => { champ('v2-seuil-fragile').value = b; champ('v2-seuil-acceptable').value = a; champ('v2-seuil-bon').value = h; };
        const lu = () => db.getSync('seuilsInterpretation', null)?.interpretation ?? null;
        const max = champ('v2-seuil-fragile').max;
        poser(86, 91, 96);
        const accepte = window.sauvegarderSeuilsV2();
        const apres = lu();
        poser(91, 86, 96);
        const refuse = window.sauvegarderSeuilsV2();
        const apresRefus = lu();
        window.restaurerConstatsDefautV2();
        const restaure = lu();
        const aide = [...document.querySelectorAll('#aide-table-paliers-a-c tbody tr')].map((l) => [...l.children].map((c) => c.textContent.replace(/ /g, ' ')));
        return { max, accepte, apres, refuse, apresRefus, restaure, aide };
    });
    expect(Number(r.max)).toBeGreaterThanOrEqual(85);
    expect(r.accepte).toBeTruthy();
    expect(r.apres).toEqual({ excellent: 0.96, bon: 0.91, acceptable: 0.86 });
    expect(r.refuse).toBe(false);
    expect(r.apresRefus).toEqual(r.apres);
    expect(r.restaure).toEqual({ excellent: 0.95, bon: 0.9, acceptable: 0.85 });
    expect(r.aide).toEqual([
        ['≥ 95 %', 'Aucune absence ou presque', 'Aucun travail manquant ou presque'],
        ['90-94 %', 'Absences rares', 'Travaux manquants rares'],
        ['85-89 %', 'Quelques absences', 'Quelques travaux manquants'],
        ['< 85 %', 'Absences très fréquentes', 'Travaux manquants très fréquents']
    ]);
});

// L'orange brûlé (Grégoire, 30 oct. 2026, « Attention au mode sombre ») : lu à l'écran, sur les fonds empilés tels qu'ils paraissent.
const MESURER_CONTRASTE = `(selecteur) => {
    const element = [...document.querySelectorAll(selecteur)].find((e) => e.getClientRects().length > 0);
    if (!element) return null;
    // ↻ 8 déc. 2026 (1.269.0, verdict WebKit) : un fond posé par color-mix() se lit « color(srgb r g b / a) », canaux de 0
    // à 1 ; lus comme des octets, ils noircissaient le fond (mesuré : 4,11:1 au lieu d'environ 5,3:1 en mode clair).
    const canaux = (c) => {
        const v = c.match(/[\\d.]+/g).map(Number);
        return c.startsWith('color(srgb') ? v.map((x, i) => (i < 3 ? x * 255 : x)) : v;
    };
    const couches = [];
    for (let n = element; n; n = n.parentElement) {
        const c = canaux(getComputedStyle(n).backgroundColor);
        if (c.length === 3 || c[3] > 0) couches.push(c);
        if (c.length === 3 || c[3] === 1) break;
    }
    const fond = couches.reduceRight((dessous, [r, g, b, a = 1]) => [r, g, b].map((v, i) => v * a + dessous[i] * (1 - a)), [255, 255, 255]);
    const lum = (rgb) => rgb.map((c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
    const [haut, bas] = [lum(canaux(getComputedStyle(element).color)), lum(fond)].sort((x, y) => y - x);
    return { couleur: getComputedStyle(element).color, contraste: (haut + 0.05) / (bas + 0.05) };
}`;

// ↻ 9 déc. 2026 (1.269.0, verdict WebKit) : basculer le mode lance la transition de fond de `.etudiant-suivi-item` (0,2 s) ;
// lue pendant ce temps, WebKit rend le fond en « oklab(…) », que MESURER_CONTRASTE prend pour des octets (4,12 et 4,37:1
// mesurés sous charge, 4,5 au moins une fois la transition finie). On mesure donc l'écran arrêté, après les transitions.
const basculer = (page, clair) => page.evaluate(async (c) => {
    document.body.classList.toggle('mode-clair', c);
    await Promise.allSettled(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished));
}, clair);

test('la zone sous le seuil est en orange brûlé dans les deux modes, à 4,5:1 au moins, dans les pastilles et la liste', async ({ page }) => {
    await demo(page);
    for (const [clair, pastille] of [[false, 'rgb(255, 154, 92)'], [true, 'rgb(148, 60, 0)']]) {
        await basculer(page, clair);
        const p = await page.evaluate(`(${MESURER_CONTRASTE})('.prioritaire-indice-critique')`);
        expect(p.couleur).toBe(pastille);
        expect(p.contraste).toBeGreaterThanOrEqual(4.5);
    }
    await page.evaluate(() => naviguerVers('suivi', 'liste'));
    await expect(page.locator('td strong[style*="--zone-bas-texte"]').first()).toBeAttached();
    for (const [clair, liste] of [[false, 'rgb(240, 126, 51)'], [true, 'rgb(168, 68, 0)']]) {
        await basculer(page, clair);
        const l = await page.evaluate(`(${MESURER_CONTRASTE})('td strong[style*="--zone-bas-texte"]')`);
        expect(l.couleur).toBe(liste);
        expect(l.contraste).toBeGreaterThanOrEqual(4.5);
    }
});

// Le jaune « signalé » (Grégoire, 30 oct. 2026, 22 h 55) : lu à l'écran. ↻ 25 déc. 2026 (1.297) : la liste en clair est foncée, `#855a00`, 4,5:1 au moins.
test('le jaune suit le mode : pastilles à 4,5:1 au moins dans les deux, liste éclaircie en sombre', async ({ page }) => {
    await demo(page);
    for (const [clair, pastille] of [[false, 'rgb(255, 224, 130)'], [true, 'rgb(95, 82, 0)']]) {
        await basculer(page, clair);
        const p = await page.evaluate(`(${MESURER_CONTRASTE})('.prioritaire-indice-attention')`);
        expect(p.couleur).toBe(pastille);
        expect(p.contraste).toBeGreaterThanOrEqual(4.5);
    }
    await page.evaluate(() => naviguerVers('suivi', 'liste'));
    await expect(page.locator('td strong[style*="--zone-signale-texte"]').first()).toBeAttached();
    await basculer(page, false);
    const sombre = await page.evaluate(`(${MESURER_CONTRASTE})('td strong[style*="--zone-signale-texte"]')`);
    expect(sombre.couleur).toBe('rgb(250, 204, 21)');
    expect(sombre.contraste).toBeGreaterThanOrEqual(4.5);
    await basculer(page, true);
    const clair = await page.evaluate(`(${MESURER_CONTRASTE})('td strong[style*="--zone-signale-texte"]')`);
    expect(clair.couleur).toBe('rgb(133, 90, 0)');
    expect(clair.contraste).toBeGreaterThanOrEqual(4.5);
});
