import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #668, LOT 6 (24 déc. 2026) — L'ENCADRÉ DE L'ÉPREUVE UNIFORME, dans la vraie page :
//   · les vingt évaluations de la démo (grille « Français écrit », mode Catégories) reçoivent l'encadré,
//     bâti depuis leurs nombres ; leur commentaire gelé garde le verdict (voie b, 15 oct. 2026) ;
//   · la densité, mesurée au rendu (piège nommé par la consigne) : de combien l'encadré allonge la page ;
//   · une production sans erreur reçoit la phrase du palier « zéro erreur », sans projection.
// Montage : celui de `critere-algorithmique-etape-0`. Captures : CAPTURES_668=<dossier>.

async function ouvrir(page) {
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true, null, { timeout: 20000 });
    await page.evaluate(() => {
        db.setSync('trimestres', [{ id: 'a2032', nom: 'Automne 2032', actif: true }]);
        db.setSync('trimestreActif', 'a2032');
        db.setSync('backupNePlusRappeler', 'true');
    });
    await page.reload();
    await page.waitForFunction(() => window.dbReady === true && window.demarrageTermine === true && window.syntheseRetroactionData && window.projectionAlgo && window.PACK_DEMARRAGE, null, { timeout: 20000 });
    return erreurs;
}

test('les vingt productions de la démo reçoivent l’encadré, depuis leurs nombres ; la page s’allonge d’au plus 135 px', async ({ page }) => {
    const erreurs = await ouvrir(page);
    const r = await page.evaluate(() => {
        const P = window.PACK_DEMARRAGE;
        const k = (b) => cle(b);
        // security-ok: les données du pack démo livré par l'application, copiées dans le trimestre du banc.
        ['grillesTemplates', 'echellesTemplates', 'productions', 'groupeEtudiants', 'modalitesEvaluation', 'pratiquesConfigurables'].forEach((c) => db.setSync(k(c), JSON.parse(JSON.stringify(P[c]))));
        db.setSync(k('cartouches_GRILLE_DEMO_1759529438501'), JSON.parse(JSON.stringify(P.cartouches_GRILLE_DEMO_1759529438501)));
        const evs = P.evaluationsSauvegardees.filter((e) => e.grilleId === 'GRILLE_DEMO_1759529438501');
        const html = (ev) => window.syntheseRetroactionRendu.rendreSyntheseHTML(
            window.syntheseRetroactionData.construireFeedback(JSON.parse(JSON.stringify(ev)), { id: 'F_DEMO' }, null));
        const hauteur = (h) => {
            const d = document.createElement('div');
            d.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 816px;';
            d.innerHTML = h;   // security-ok: le HTML du rendu de la synthèse, échappé par `esc`.
            document.body.appendChild(d);
            const boite = d.querySelector('[data-encadre-projection]');
            const mesure = { page: d.firstElementChild.scrollHeight, encadre: boite ? boite.offsetHeight : 0,
                texte: boite ? boite.innerText.replace(/\s+/g, ' ').trim() : '',
                rangee: boite ? Array.from(boite.children[2].children).map((c) => c.offsetHeight) : [] };
            d.remove();
            return mesure;
        };
        const mesures = evs.map((ev) => hauteur(html(ev)));
        // La même page SANS l'encadré : la projection éteinte sur le critère de la grille, le temps de la mesure.
        const grilles = db.getSync(k('grillesTemplates'), []);
        const critere = grilles.find((g) => g.id === 'GRILLE_DEMO_1759529438501').criteres.find((c) => c.type === 'algorithmique');
        const avant = critere.modeleProjection;
        critere.modeleProjection = 'aucune';
        db.setSync(k('grillesTemplates'), grilles);
        const sans = evs.map((ev) => hauteur(html(ev)));
        critere.modeleProjection = avant;
        if (avant === undefined) delete critere.modeleProjection;
        db.setSync(k('grillesTemplates'), grilles);
        // Une production sans erreur : la première, ses nombres changés.
        const zero = JSON.parse(JSON.stringify(evs[0]));
        const id = Object.keys(zero.donneesAlgorithmiques)[0];
        zero.donneesAlgorithmiques[id] = { erreurs: 0, mots: 512, noteCalculee: 30, pourcentage: 100 };
        const premier = html(evs[0]);
        const plusLongue = mesures.reduce((m, x, i) => (x.page > mesures[m].page ? i : m), 0);
        return { total: evs.length, avecEncadre: mesures.filter((m) => m.encadre > 0).length, sansEncadre: sans.filter((m) => m.encadre > 0).length,
            allongement: Math.max(...mesures.map((m, i) => m.page - sans[i].page)), hauteurMax: Math.max(...mesures.map((m) => m.page)),
            hauteurMaxSans: Math.max(...sans.map((m) => m.page)), encadreMax: Math.max(...mesures.map((m) => m.encadre)),
            tiennentAvec: mesures.filter((m) => m.page <= 1056).length, tiennentSans: sans.filter((m) => m.page <= 1056).length,
            rangeeInegale: mesures.filter((m) => new Set(m.rangee).size > 1).length,
            texte0: mesures[0].texte, commentaire0: (premier.match(/En prévision de l[^<]*/) || [''])[0],
            texteZero: hauteur(html(zero)).texte, htmlPremier: premier, htmlLong: html(evs[plusLongue]), htmlZero: html(zero) };
    });
    expect(r).toMatchObject({ total: 20, avecEncadre: 20, sansEncadre: 0, rangeeInegale: 0 });
    // La première production de la démo : 15 erreurs sur 500 mots, 27 erreurs projetées sur 900, « Risqué ».
    expect(r.texte0).toContain('Sur tes 500 mots, 15 erreurs ont été comptées. À ce rythme, un texte de 900 mots en compterait environ 27. L’épreuve en tolère 30.');
    console.log('[668 lot 6] commentaire', r.commentaire0 || '(la première production de la démo ne porte pas la phrase : texte personnalisé ou cartouche)');
    expect(r.texteZero).toContain('Aucune erreur n’a été comptée sur tes 512 mots.');
    expect(r.texteZero).not.toContain('À ce rythme');
    // La densité : l'encadré tient en cinq lignes, sans la ligne du service six.
    expect(r.encadreMax).toBeLessThanOrEqual(125);
    expect(r.allongement).toBeLessThanOrEqual(135);
    console.log('[668 lot 6] hauteurs', JSON.stringify({ allongement: r.allongement, hauteurMax: r.hauteurMax, hauteurMaxSans: r.hauteurMaxSans, encadreMax: r.encadreMax,
        pagesDeLaHauteurLettre: { sansEncadre: r.tiennentSans, avecEncadre: r.tiennentAvec, sur: r.total } }));
    if (process.env.CAPTURES_668) {
        for (const [nom, h] of [['pdf-encadre-demo', r.htmlPremier], ['pdf-encadre-plus-longue', r.htmlLong], ['pdf-encadre-zero-erreur', r.htmlZero]]) {
            const p = await page.context().newPage();
            await p.setViewportSize({ width: 816, height: 1056 });
            await p.setContent(h);
            await p.locator('body > div').screenshot({ path: path.join(process.env.CAPTURES_668, nom + '.png') });
            await p.locator('[data-encadre-projection]').screenshot({ path: path.join(process.env.CAPTURES_668, nom + '-detail.png') });
            await p.close();
        }
    }
    expect(erreurs).toEqual([]);
});
