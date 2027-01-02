import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import {
    ouvrirEspaceVide, ouvrirPanneau, bulle, carte, enDemo, releve, ecarts, horsDeLaDemo, peuplerUnTrimestreReel, sansInsecable
} from './harness/deux-temps-de-banc.js';

// =======================================================================
// LE PARCOURS « VISER LE NIVEAU SUIVANT » (1.324, 1er JANVIER 2027)
// =======================================================================
// Consigne : `plans de travail/CONSIGNE-2027-01-01-parcours-niveau-suivant.md`. Dans l'application réelle, à 1180 × 820 :
//   A · « Je regarde » : la carte du panneau ; les neuf bulles, mot pour mot (les mots sont ceux de
//       `ParcoursNiveauSuivant.textesModele`, que la sentinelle Vitest confronte à la consigne) ; la liseuse montre la
//       page de chaque production (une image chargée, de vraie largeur), sans recouvrir la bulle ; « Remplir » pose la
//       rétroaction modèle dans la liseuse ; la fin ; AUCUNE clé ne change, ni dans la démo ni hors d'elle.
//   B · « Nous faisons » : refusé sans évaluation faite ; avec une évaluation, la bulle 2 nomme le critère au niveau le
//       plus bas, la bulle 4 désigne le champ de rétroaction, et le parcours n'y écrit rien.
// Jugé sous Chromium dans le conteneur : WebKit n'y existe pas, Safari et l'iPad restent dus au Mac.
//
// Les break-tests des mots et des règles sont ceux de la sentinelle Vitest (même date) ; ce banc n'en a pas reçu en propre.

const ID = 'niveau-suivant';
const CAPTURES = process.env.PNS_CAPTURES || '';
async function capture(page, nom) {
    if (!CAPTURES) return;
    fs.mkdirSync(CAPTURES, { recursive: true });
    await page.screenshot({ path: path.join(CAPTURES, `${nom}.png`) });
}
const etape = (page) => page.evaluate(() => ParcoursMoteur.etapeCourante());
const dansLaBulle = (page, nom) => bulle(page).getByRole('button', { name: nom, exact: true });

const lire = (page) => page.evaluate(() => {
    const b = document.getElementById('parcours-bulle');
    if (!b) return null;
    const t = (e) => (e ? e.textContent.replace(/ /g, ' ').replace(/\s+/g, ' ').trim() : '');
    const vu = (e) => !!e && !e.hidden && e.offsetParent !== null;
    const un = (sel) => { const e = b.querySelector(sel); return vu(e) ? t(e) : ''; };
    const lignes = [];
    const boite = b.querySelector('.parcours-bulle-lignes');
    [...(boite ? boite.children : [])].forEach((e) => {
        if (e.tagName === 'UL') [...e.children].forEach((li) => lignes.push(['c', t(li.querySelector('.parcours-bulle-ligne-texte'))]));
        else if (e.className === 'pns-question') lignes.push(['q', t(e)]);
        else if (e.className === 'parcours-bulle-note') lignes.push(['n', t(e)]);
    });
    const r = b.getBoundingClientRect();
    const l = document.getElementById('pns-liseuse');
    const rl = l ? l.getBoundingClientRect() : null;
    const img = l ? l.querySelector('.pns-liseuse-image') : null;
    return {
        attente: b.classList.contains('est-en-attente'),
        coupee: !!boite && boite.scrollHeight > boite.clientHeight + 1,
        titre: un('.parcours-bulle-titre'), objectif: un('.parcours-bulle-objectif:not(.parcours-bulle-atteint)'), atteint: un('.parcours-bulle-atteint'),
        compteur: un('#parcours-bulle-rang'), lignes, boutons: [...b.querySelectorAll('.parcours-bulle-boutons button')].filter(vu).map(t),
        dansLEcran: r.left >= 0 && r.top >= 0 && r.right <= document.documentElement.clientWidth + 0.5 && r.bottom <= window.innerHeight + 0.5,
        liseuse: l ? { titre: t(l.querySelector('.pns-liseuse-titre')), production: l.dataset.production, largeurImage: img && !img.hidden ? img.naturalWidth : 0,
            recouvreLaBulle: r.left < rl.right && rl.left < r.right && r.top < rl.bottom && rl.top < r.bottom,
            retro: l.querySelector('.pns-liseuse-retro').hidden ? null : t(l.querySelector('.pns-liseuse-retro-texte')) } : null
    };
});

const plat = (x) => sansInsecable(x);
const attendues = (page, liste, k) => page.evaluate(([liste, k]) => {
    const t = window.ParcoursNiveauSuivant[liste][k];
    return { titre: t.titre, production: t.production || '', lignes: t.lignes.map((l) => [l[0], l[1].replace(/ /g, ' ').replace(/\s+/g, ' ').trim()]) };
}, [liste, k]);

async function bulleA(page, k, lignes, total) {
    await expect.poll(async () => {
        const b = await lire(page);
        return b && !b.attente && (await etape(page)) === k ? JSON.stringify(b.lignes) : '';
    }, { message: `bulle ${k + 1} : ses lignes`, timeout: 15000 }).toBe(JSON.stringify(lignes));
    const b = await lire(page);
    expect(b.compteur, `bulle ${k + 1} : le compteur`).toBe(`${k + 1} sur ${total}`);
    expect(b.dansLEcran, `bulle ${k + 1} : dans l'écran`).toBe(true);
    expect(b.coupee, `bulle ${k + 1} : son texte n'est pas coupé`).toBe(false);
    return b;
}

test('A · « Je regarde » : la carte, les neuf bulles mot pour mot, la liseuse, « Remplir », rien ne change dans les données', async ({ page }) => {
    test.setTimeout(240000);
    page.setDefaultTimeout(20000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirEspaceVide(page, 1180, 820);
    await peuplerUnTrimestreReel(page);
    const avant = await releve(page);

    await ouvrirPanneau(page);
    await expect(carte(page, ID).locator('.assistance-parcours-titre')).toHaveText('Viser le niveau suivant');
    expect(plat(await carte(page, ID).locator('.assistance-parcours-ligne').textContent())).toBe("De la lecture d'une production à une rétroaction qui dit quoi faire ensuite.");
    await expect(carte(page, ID).locator('.assistance-pastille')).toHaveText('4');
    expect(await page.evaluate(() => window.Assistance.parcours().map((p) => p.id))).toEqual(['decouvrir', 'monter', 'lire-ta-classe', 'niveau-suivant', 'cibles', 'pratique']);

    await carte(page, ID).locator('.assistance-modele-bouton').click();
    await expect(bulle(page)).toBeVisible({ timeout: 20000 });
    expect(await enDemo(page)).toBe(true);
    const demoAvant = await releve(page);

    const NOMS = { tapir: 'Tapir Doux', loutre: 'Loutre Enjouée', antilope: 'Antilope Vaillante' };
    for (let k = 0; k < 9; k++) {
        const a = await attendues(page, 'textesModele', k);
        if (k === 8) a.lignes.push(['c', 'Touche « Le refaire avec ma classe », « Voir le parcours 5 », ou « Terminer »']);
        const b = await bulleA(page, k, a.lignes, 9);
        expect(b.titre, `bulle ${k + 1} : le titre`).toBe(a.titre);
        if (k === 0) expect(b.objectif).toBe("À la fin de ce parcours, tu seras en mesure de voir où se situe un résultat en fonction de sa structure, puis de préparer une rétroaction qui aidera l'étudiant·e à passer au niveau suivant.");
        if (a.production) {
            await expect.poll(async () => (await lire(page)).liseuse && (await lire(page)).liseuse.largeurImage, { message: `bulle ${k + 1} : la page est chargée` }).toBeGreaterThan(800);
            const l = (await lire(page)).liseuse;
            expect(l.production).toBe(a.production);
            expect(l.titre).toBe(`${NOMS[a.production]} · production sur « Deux-Rives »`);
            expect(l.recouvreLaBulle, `bulle ${k + 1} : la bulle ne couvre pas la liseuse`).toBe(false);
        } else expect(b.liseuse, `bulle ${k + 1} : sans liseuse`).toBeNull();
        await capture(page, `modele-${k + 1}`);
        if (k === 7) {
            expect(b.boutons).toEqual(['Remplir']);
            expect(b.liseuse.retro).toBe('La rétroaction s’écrira ici.');
            await dansLaBulle(page, 'Remplir').click();
            await bulleA(page, 7, [a.lignes[0]], 9);
            const apres = await lire(page);
            expect(apres.liseuse.retro).toBe(plat(await page.evaluate(() => window.ParcoursNiveauSuivant.retroactionModele)));
            expect(apres.boutons).toEqual(['Suivant']);
            await capture(page, 'modele-8-rempli');
        }
        if (k < 8) { expect((await lire(page)).boutons).toEqual(['Suivant']); await dansLaBulle(page, 'Suivant').click(); }
        else {
            expect(b.atteint).toBe("Objectif atteint : tu es en mesure de voir où se situe un résultat en fonction de sa structure, puis de préparer une rétroaction qui aidera l'étudiant·e à passer au niveau suivant.");
            expect(b.boutons).toEqual(['Le refaire avec ma classe', 'Voir le parcours 5', 'Terminer']);
        }
    }
    // Le modèle n'a rien écrit : ni dans la démo, ni hors d'elle (à part l'état du panneau, propre à l'appareil).
    expect(ecarts(demoAvant, await releve(page), (k) => !/laboCodex\.(assistance|outilsRecents)/.test(k)), 'le modèle n’écrit aucune donnée').toEqual([]);
    await dansLaBulle(page, 'Terminer').click();
    await expect(bulle(page)).toBeHidden();
    await expect(page.locator('#pns-liseuse')).toHaveCount(0);
    expect(await page.evaluate(() => window.Assistance.etatModeleDe('niveau-suivant').etat)).toBe('fait');
    await page.evaluate(() => desactiverModeDemo());
    await expect.poll(() => enDemo(page)).toBe(false);
    expect(ecarts(avant, await releve(page), horsDeLaDemo), 'hors de la démo, rien ne change').toEqual([]);
    expect(erreurs).toEqual([]);
});

// ---------- B · « Nous faisons » ----------

const T = 'a2026';
async function poserUneClasse(page, avecEvaluation) {
    await page.evaluate(({ T, avecEvaluation }) => {
        // security-ok: fixtures littérales du banc, aucune source externe ; noms fictifs.
        const coursId = 'cours-pns';
        window.db.setSync('trimestres', [{ id: T, nom: 'Automne 2026', annee: 2026, session: 'A', actif: true,
            dateDebut: '2026-08-24', dateFinCours: '2026-12-11', dateFin: '2026-12-22' }]);
        window.db.setSync('trimestreActif', T);
        window.db.setSync('backupProchainRappel', '2027-06-01T14:00:00.000Z');
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]);
        window.db.setSync(T + '_groupesCours', [{ id: 'GC_PNS', trimestreId: T, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC_PNS' });
        window.db.setSync('groupeCoursActif', { id: 'GC_PNS', trimestreId: T });
        window.db.setSync(T + '_groupeEtudiants', [{ da: '1111111', nom: 'Fictif', prenom: 'Alpha', groupe: '01', coursId, groupeCoursId: 'GC_PNS' }]);
        window.db.setSync(T + '_echellesTemplates', [{ id: 'E_PNS', nom: 'IDME', niveaux: [
            { code: 'I', nom: 'Insuffisant', min: 0, max: 54, valeurCalcul: 40 },
            { code: 'D', nom: 'En développement', min: 55, max: 74, valeurCalcul: 65 },
            { code: 'M', nom: 'Maîtrisé', min: 75, max: 89, valeurCalcul: 80 },
            { code: 'E', nom: 'Étendu', min: 90, max: 100, valeurCalcul: 95 }
        ] }]);
        window.db.setSync(T + '_grillesTemplates', [{ id: 'G_PNS', nom: 'Grille de l’analyse', criteres: [
            { id: 'c_structure', nom: 'Structure', ponderation: 30 },
            { id: 'c_rigueur', nom: 'Rigueur', ponderation: 30 },
            { id: 'c_nuance', nom: 'Nuance', ponderation: 40 }
        ] }]);
        window.db.setSync(T + '_productions', [{ id: 'P_PNS', titre: 'Analyse 1', type: 'travail', ponderation: 40, coursId, grilleId: 'G_PNS', echelleId: 'E_PNS' }]);
        if (avecEvaluation) {
            window.db.setSync(T + '_evaluationsSauvegardees', [{
                id: 'EV_PNS', etudiantDA: '1111111', productionId: 'P_PNS', groupeCoursId: 'GC_PNS', coursId,
                grilleId: 'G_PNS', echelleId: 'E_PNS', statutRemise: 'evalue', statutIntegrite: 'recevable',
                dateEvaluation: '2026-11-02T08:00:00.000Z', noteFinale: 72, niveauFinal: 'D', verrouillee: false,
                criteres: [
                    { critereId: 'c_structure', critereNom: 'Structure', niveauSelectionne: 'M', ponderation: 30, retroaction: '' },
                    { critereId: 'c_rigueur', critereNom: 'Rigueur', niveauSelectionne: 'E', ponderation: 30, retroaction: '' },
                    { critereId: 'c_nuance', critereNom: 'Nuance', niveauSelectionne: 'D', ponderation: 40, retroaction: '' }
                ],
                retroactionFinale: '', pointsAnalytiques: {}
            }]);
        }
    }, { T, avecEvaluation });
    await page.reload(); await page.waitForFunction(() => window.demarrageTermine === true);
    await page.waitForFunction(() => typeof window.db !== 'undefined' && window.db.ready && window.Assistance && window.ParcoursNiveauSuivant, null, { timeout: 30000 });
}

test('B1 · « Nous faisons » : sans évaluation faite, le parcours est refusé, avec sa phrase', async ({ page }) => {
    test.setTimeout(120000);
    await ouvrirEspaceVide(page, 1180, 820);
    await poserUneClasse(page, false);
    expect(await page.evaluate(() => window.ParcoursNiveauSuivant.refus())).toBe("Évalue d'abord une production : ce parcours part d'une évaluation faite.");
    await ouvrirPanneau(page);
    await carte(page, ID).locator('.assistance-parcours-bouton').click();
    await expect(bulle(page)).toBeHidden();
    await expect.poll(async () => plat(await carte(page, ID).textContent())).toContain("Évalue d'abord une production : ce parcours part d'une évaluation faite.");
});

test('B2 · « Nous faisons » : les cinq bulles, le critère au niveau le plus bas, le champ de rétroaction laissé à la personne', async ({ page }) => {
    test.setTimeout(180000);
    page.setDefaultTimeout(20000);
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    await ouvrirEspaceVide(page, 1180, 820);
    await poserUneClasse(page, true);
    await ouvrirPanneau(page);
    await carte(page, ID).locator('.assistance-parcours-bouton').click();
    await expect(bulle(page)).toBeVisible();

    // 1 · La personne ouvre elle-même une évaluation : la bulle attend.
    let a = await attendues(page, 'textes', 0);
    await bulleA(page, 0, a.lignes, 5);
    await capture(page, 'pratique-1');
    await page.evaluate(() => modifierEvaluation('EV_PNS'));
    // 2 · Le critère suggéré : « Nuance » (D), le plus bas des trois (M, E, D).
    a = await attendues(page, 'textes', 1);
    const b2 = await bulleA(page, 1, [['n', "L'application te propose le critère au niveau le plus bas : Nuance."]].concat(a.lignes), 5);
    expect(b2.titre).toBe('Le critère à travailler');
    await capture(page, 'pratique-2');
    await dansLaBulle(page, 'Suivant').click();
    // 3 · Les quatre questions.
    a = await attendues(page, 'textes', 2);
    expect(a.lignes.filter((l) => l[0] === 'q')).toHaveLength(4);
    await bulleA(page, 2, a.lignes, 5);
    await dansLaBulle(page, 'Suivant').click();
    // 4 · Le champ de rétroaction : désigné, jamais rempli par le parcours.
    a = await attendues(page, 'textes', 3);
    await bulleA(page, 3, a.lignes, 5);
    await capture(page, 'pratique-4');
    // Le champ désigné est « Un mot pour ton étudiant·e », celui qui s'imprime sur le PDF ; la rétroaction générée n'est pas touchée.
    const genereeAvant = await page.inputValue('#retroactionFinale1');
    await expect(page.locator('#motPourEtudiant1')).toBeVisible();
    expect(await page.inputValue('#motPourEtudiant1'), 'le parcours n’écrit rien dans le champ').toBe('');
    await page.fill('#motPourEtudiant1', 'Tu nommes bien les contrastes. Relie-en deux dans ta prochaine analyse.');
    await dansLaBulle(page, 'Suivant').click();
    // 5 · La fin.
    a = await attendues(page, 'textes', 4);
    const b5 = await bulleA(page, 4, a.lignes.concat([['c', 'Touche « Voir le parcours 5 », ou « Terminer »']]), 5);   // le moteur nomme la suite qu'il offre
    expect(b5.boutons).toEqual(['Voir le parcours 5', 'Terminer']);
    expect(b5.atteint).toContain('Objectif atteint : tu es en mesure de voir où se situe un résultat');
    expect(await page.inputValue('#motPourEtudiant1')).toBe('Tu nommes bien les contrastes. Relie-en deux dans ta prochaine analyse.');
    expect(await page.inputValue('#retroactionFinale1'), 'la rétroaction générée reste telle quelle').toBe(genereeAvant);
    await dansLaBulle(page, 'Terminer').click();
    await expect(bulle(page)).toBeHidden();
    expect(await page.evaluate(() => window.Assistance.etatDe('niveau-suivant').etat)).toBe('fait');
    expect(erreurs).toEqual([]);
});

// 2 janv. 2027 (1.324) : sous le zoom, « Remplir » agissait, mais la bulle ne changeait qu'au retour à l'échelle 1
// (le moteur ne récrivait rien sous le zoom ; corrigé dans `suivreLignes`, banc du moteur : parcours-fleches). Ici, le
// cas vécu : la bulle 8 de « Je regarde ». Zoom simulé (Playwright ne pince pas) ; le pincement réel se juge sur l'iPad.
test('C · sous le zoom, « Remplir » change la bulle 8 tout de suite : « Suivant » à la place de « Remplir »', async ({ page }) => {
    test.setTimeout(120000);
    page.setDefaultTimeout(20000);
    await ouvrirEspaceVide(page, 1180, 820);
    await ouvrirPanneau(page);
    await carte(page, ID).locator('.assistance-modele-bouton').click();
    await expect(bulle(page)).toBeVisible({ timeout: 20000 });
    await page.evaluate(() => window.ParcoursMoteur.allerA(7));
    await expect.poll(async () => { const b = await lire(page); return b && !b.attente ? b.boutons.join('|') : ''; }, { timeout: 15000 }).toBe('Remplir');
    await page.evaluate(() => {
        Object.defineProperty(window.visualViewport, 'scale', { configurable: true, get: () => 1.2 });
        window.visualViewport.dispatchEvent(new Event('resize'));
    });
    const coin = await page.evaluate(() => { const r = document.getElementById('parcours-bulle').getBoundingClientRect(); return [r.left, r.top]; });
    await dansLaBulle(page, 'Remplir').click();
    await expect.poll(async () => (await lire(page)).boutons.join('|'), { message: 'sous le zoom, la bulle passe à « Suivant »', timeout: 5000 }).toBe('Suivant');
    const b = await lire(page);
    expect(b.liseuse.retro).toBe(plat(await page.evaluate(() => window.ParcoursNiveauSuivant.retroactionModele)));
    expect(b.lignes.length, 'une seule ligne reste').toBe(1);
    expect(await page.evaluate(() => window.ParcoursMoteur.placement().zoom), 'toujours sous le zoom').toBe(true);
    expect(await page.evaluate(() => { const r = document.getElementById('parcours-bulle').getBoundingClientRect(); return [r.left, r.top]; }), 'le coin de la bulle n’a pas bougé').toEqual(coin);
});
