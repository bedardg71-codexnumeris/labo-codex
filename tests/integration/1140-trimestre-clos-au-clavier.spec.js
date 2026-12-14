import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// #1140 (14 déc. 2026) — LES TROIS GESTES QUE LA RÈGLE CSS NE BLOQUAIT QU'À LA SOURIS, ÉPROUVÉS AU CLAVIER.
//
// Un trimestre clos est en lecture seule par une règle CSS (`body.mode-archive … pointer-events: none`) ; elle
// n'arrête ni Tab ni Entrée. La fiche du 22 oct. (`plans de travail/FICHE-2026-10-22-ecritures-directes-trimestre-clos.md`)
// l'inférait du CSS sans l'avoir éprouvé ; la décision du 10 déc. demande de l'éprouver. Pour chacun des trois :
//   1. la souris n'atteint pas l'élément (`elementFromPoint` rend autre chose) : le CSS tient ;
//   2. le clavier l'atteint (focus, Entrée ou frappe) : le geste PART — c'est le trou ;
//   3. et rien n'est écrit. Pour « Mes notes », le refus de bout en bout : le témoin dit « … clos, en lecture
//      seule … ». Pour l'horaire et la pratique, l'état qu'ils lisent (l'horaire ouvert, la ressource visée) vit dans
//      la portée de leur module, hors d'atteinte d'ici : la spec éprouve que le geste PART au clavier, et le banc
//      Vitest (sentinelle-1140, G) que son refus vient avant toute écriture.
// Les éléments sont ceux de l'application (mêmes id, classes et data-action), posés dans la page pour ne pas
// dépendre de la navigation jusqu'à leur écran.
//
// ⚠ C'est cette spec qui a montré, le 14 déc., que le refus de #1075 ne se déclenchait JAMAIS dans l'application
// (sa sonde `cle('§')` n'était pas namespacée) : « Mes notes » s'écrivait malgré la garde. Corrigé dans modes.js.
//
// Trimestre JETABLE `e2099`, semé par la spec, dans le navigateur de Playwright (son propre profil).
// ⚠ Lancée dans le nuage en Chromium (indice) ; le verdict reste WebKit, sur le Mac.

const patternsAttendus = [
    /version\.json.*access control/i,
    /Cross origin requests are only supported/i,
    /Not allowed to load local resource/i,
    /net::ERR_FILE_NOT_FOUND/i,
    /Failed to load resource/i
];

function brancherEcouteurs(page) {
    const erreurs = [];
    const estAttendue = (m) => patternsAttendus.some((re) => re.test(m));
    page.on('pageerror', (e) => { const m = `pageerror: ${e.message}`; if (!estAttendue(m)) erreurs.push(m); });
    page.on('console', (msg) => { if (msg.type() === 'error') { const m = `console.error: ${msg.text()}`; if (!estAttendue(m)) erreurs.push(m); } });
    page.on('dialog', (d) => d.accept());
    return erreurs;
}

async function ouvrirTrimestreClos(page) {
    const erreurs = brancherEcouteurs(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(() => {
        db.setSync('trimestres', [{ id: 'e2099', nom: 'Été 2099', annee: 2099, session: 'E', actif: true, archive: true }]);
        db.setSync('trimestreActif', 'e2099');
        db.setSync('e2099_horaires', [{ id: 'H1', nom: 'Horaire jetable', seances: [] }]);
        db.setSync('e2099_pratiquesConfigurables', [{ id: 'PRJ', nom: 'Pratique jetable', auteur: 'Fictif' }]);
        db.setSync('e2099_notesRapport', {});
        document.body.classList.add('mode-archive');
        document.body.classList.remove('mode-ecriture-temp');
    });
    expect(await page.evaluate(() => window.estTrimestreArchive())).toBe(true);
    return erreurs;
}

/** Pose un élément de l'application au centre de la page, visible, au-dessus du reste. */
async function poser(page, html) {
    await page.evaluate((h) => {
        const hote = document.createElement('div');
        hote.id = 'banc-1140';
        hote.style.cssText = 'position:fixed;left:40%;top:40%;z-index:2147483646;background:#fff;padding:12px';
        hote.innerHTML = h;
        document.body.appendChild(hote);
    }, html);
}

async function laSourisNAtteintPas(page, selecteur) {
    return page.evaluate((s) => {
        const el = document.querySelector(s);
        const r = el.getBoundingClientRect();
        const vise = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return vise !== el && !el.contains(vise);
    }, selecteur);
}

const texteDuTemoin = (page) => page.evaluate(() => {
    const t = document.querySelector('.temoin-enregistrement-echec-texte');
    return t ? t.textContent : '';
});

test.describe('#1140 · les trois gestes bloqués à la souris seulement, au clavier', () => {
    test('« Supprimer » l\'horaire : Entrée atteint le geste que la souris n\'atteint pas', async ({ page }) => {
        const erreurs = await ouvrirTrimestreClos(page);
        // L'horaire ouvert dans l'éditeur vit dans un `let` de module, hors d'atteinte d'ici : on éprouve que le geste
        // PART au clavier ; que son refus vient avant toute écriture, c'est le banc Vitest (sentinelle-1140, G).
        await page.evaluate(() => {
            window.__appels1140 = 0;
            const vrai = window.supprimerHoraireV2;
            window.supprimerHoraireV2 = function () { window.__appels1140++; return vrai.apply(this, arguments); };
        });
        await page.evaluate(() => {   // le vrai bouton de index.html, sorti de son écran caché
            const b = document.getElementById('v2-btnSupprimerHoraire');
            const hote = document.createElement('div');
            hote.style.cssText = 'position:fixed;left:40%;top:40%;z-index:2147483646;background:#fff;padding:12px';
            hote.appendChild(b);
            b.classList.remove('u-hide');
            b.style.display = 'inline-block';
            document.body.appendChild(hote);
        });
        expect(await laSourisNAtteintPas(page, '#v2-btnSupprimerHoraire')).toBe(true);

        await page.focus('#v2-btnSupprimerHoraire');
        await page.keyboard.press('Enter');

        await expect.poll(() => page.evaluate(() => window.__appels1140)).toBe(1);
        expect(await page.evaluate(() => db.getSync('e2099_horaires', []).map(h => h.id))).toEqual(['H1']);
        expect(erreurs).toEqual([]);
    });

    test('« Mes notes » du rapport : la frappe passe, rien n\'est écrit, le témoin le dit', async ({ page }) => {
        const erreurs = await ouvrirTrimestreClos(page);
        await poser(page, '<textarea id="textarea-notes-rapport-2000001" data-on-change="enregistrerNotesRapport" data-param="2000001"></textarea><button id="banc-1140-suivant">ailleurs</button>');
        expect(await laSourisNAtteintPas(page, '#textarea-notes-rapport-2000001')).toBe(true);

        await page.focus('#textarea-notes-rapport-2000001');
        await page.keyboard.type('Note fictive');
        await page.keyboard.press('Tab');   // le champ perd le focus : `change`, l'écriture sans attendre
        await expect.poll(() => texteDuTemoin(page)).toMatch(/Écrire dans « Mes notes » : ce trimestre est clos, en lecture seule/);

        expect(await page.evaluate(() => document.getElementById('textarea-notes-rapport-2000001').value)).toBe('Note fictive');
        expect(await page.evaluate(() => db.getSync('e2099_notesRapport', {}))).toEqual({});
        expect(erreurs).toEqual([]);
    });

    test('Supprimer une pratique (Réglages › Données) : Entrée atteint « Supprimer », la pratique reste', async ({ page }) => {
        const erreurs = await ouvrirTrimestreClos(page);
        await page.evaluate(() => {
            window.__appels1140 = 0;
            const vrai = window.confirmerSuppressionRessource;
            window.confirmerSuppressionRessource = function () { window.__appels1140++; return vrai.apply(this, arguments); };
            const b = document.getElementById('btn-confirmer-suppression');
            b.disabled = false;   // le nom retapé l'active ; la fenêtre elle-même n'est pas ouverte ici
            const hote = document.createElement('div');
            hote.style.cssText = 'position:fixed;left:40%;top:40%;z-index:2147483646;background:#fff;padding:12px';
            hote.appendChild(b);
            document.body.appendChild(hote);
        });
        const bouton = '#btn-confirmer-suppression';
        expect(await laSourisNAtteintPas(page, bouton)).toBe(true);

        await page.focus(bouton);
        await page.keyboard.press('Enter');

        await expect.poll(() => page.evaluate(() => window.__appels1140)).toBe(1);
        expect(await page.evaluate(() => db.getSync('e2099_pratiquesConfigurables', []).map(p => p.id))).toEqual(['PRJ']);
        expect(erreurs).toEqual([]);
    });
});
