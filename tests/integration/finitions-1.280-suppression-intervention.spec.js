import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// ═══════════════════════════════════════════════════════════════════════════════════════════
// 1.280, LOT 3, MORCEAU 1 (17 déc. 2026) — SUPPRIMER UNE INTERVENTION QUI COMPENSE DES ABSENCES (suite de #978, limite
// L2 du lot R). Depuis la 1.279, supprimer une intervention retire ses compensations ; la question ne le disait pas.
// Texte M1, validé par Grégoire le 17 déc. 2026 (17 h 31) :
//   « Supprimer cette intervention ? Les absences qu'elle compense redeviendront des absences. »
//
// Dans la démo, à l'écran (Suivi › Interventions, bouton « Supprimer » de la liste) :
//   (1) l'intervention compense une absence : la question est M1 ; refusée, rien ne part ; acceptée, l'intervention et sa
//       compensation partent, et l'assiduité de l'élève redescend ;
//   (2) l'intervention ne compense rien : la question d'avant, mot pour mot.
//
// Contre-épreuve : sur main (51a4fe6f3, 1.279.0) la question est « Supprimer cette intervention ? » dans les deux cas :
// (1) rouge, (2) vert. Chromium seulement dans le nuage ; WebKit au verdict du Mac. Noms fictifs (la démo).
// ═══════════════════════════════════════════════════════════════════════════════════════════

const M1 = 'Supprimer cette intervention ? Les absences qu\'elle compense redeviendront des absences.';
const AVANT = 'Supprimer cette intervention ?';

/** La démo, deux interventions fictives pour un·e élève qui a manqué une séance ; la première compense cette séance. */
async function monter(page, questions, reponses) {
    page.on('dialog', async (d) => {
        questions.push(d.message());
        if (reponses.shift() === false) await d.dismiss(); else await d.accept();
    });
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await attendreRepos(page);
    const cas = await page.evaluate(() => {
        const aujourdhui = window.dateLocaleYMD();
        const eleve = (obtenirEtudiantsCoursActif() || []).find(e => seancesManqueesCompensables(e.da, aujourdhui).length > 0);
        if (!eleve) return null;
        const seance = seancesManqueesCompensables(eleve.da, aujourdhui)[0];
        const fiche = (id, titre) => ({ id, titre, date: aujourdhui, heure: '', duree: 2, type: 'groupe', niveauRai: 2, contexte: 'hors-classe',
            description: '', etudiants: [eleve.da], analyse: null, observations: '', notesIndividuelles: {}, criteresCibles: [], objectifVise: '',
            bilan: null, statut: 'completee', groupeCoursId: obtenirIdContexteActif() });
        db.setSync(cle('interventions'), [fiche('INT-M1-A', 'Rattrapage fictif qui compense'), fiche('INT-M1-B', 'Rattrapage fictif sans compensation')]);
        const avant = calculerAssiduite(eleve.da).periodesPresentes;
        const ecrite = ecrireCompensationAbsence({ da: eleve.da, dateSeance: seance.date, periodes: 2, interventionId: 'INT-M1-A' });
        return { da: eleve.da, avant, ecrite };
    });
    expect(cas, 'la démo a un·e élève qui a manqué une séance saisie').not.toBeNull();
    expect(cas.ecrite, 'la compensation du banc est écrite').toBe(true);
    await page.evaluate(() => naviguerVers('suivi', 'interventions'));
    await attendreRepos(page);
    return cas;
}

const etat = (page, da) => page.evaluate((da) => ({
    interventions: (db.getSync(cle('interventions'), []) || []).map(i => i.id).sort(),
    compensations: (db.getSync(cle('presences'), []) || []).filter(p => p.interventionId).map(p => p.interventionId),
    presentes: calculerAssiduite(da).periodesPresentes
}), da);

async function supprimer(page, id) {
    const n = await page.evaluate((id) => {
        const b = document.querySelector('[data-action="supprimerInterventionEtRafraichir"][data-param="' + id + '"]');
        if (!b) return 0; b.click(); return 1;
    }, id);
    expect(n, 'bouton « Supprimer » introuvable : ' + id).toBe(1);
    await attendreRepos(page);
    // #1007 : le codex est proposé d'abord (aucun codex dans ce banc) ; on supprime sans codex, et la question suit.
    const propose = await page.evaluate(() => {
        const b = [...document.querySelectorAll('#overlay-ui-dialogue button')].find(x => /^Supprimer sans (codex|mettre à jour)$/.test(x.textContent.trim()));
        if (!b) return 0; b.click(); return 1;
    });
    expect(propose, 'la proposition du codex précède la question').toBe(1);
    await attendreRepos(page);
}

test('(1) l\'intervention compense une absence : la question le dit (M1) ; refusée, rien ne part ; acceptée, tout part et A redescend', async ({ page }) => {
    test.setTimeout(120000);
    const questions = [];
    const reponses = [false, true];
    const cas = await monter(page, questions, reponses);
    const depart = await etat(page, cas.da);
    expect(depart.compensations).toEqual(['INT-M1-A']);
    expect(depart.presentes, 'la compensation a monté l\'assiduité').toBeGreaterThan(cas.avant);

    await supprimer(page, 'INT-M1-A');
    expect(questions).toEqual([M1]);
    expect(await etat(page, cas.da), '« Annuler » ne retire rien').toEqual(depart);

    await supprimer(page, 'INT-M1-A');
    expect(questions).toEqual([M1, M1]);
    await expect.poll(() => etat(page, cas.da)).toEqual({ interventions: ['INT-M1-B'], compensations: [], presentes: cas.avant });
});

test('(2) l\'intervention ne compense rien : la question d\'avant, mot pour mot', async ({ page }) => {
    test.setTimeout(120000);
    const questions = [];
    const cas = await monter(page, questions, [true]);
    await supprimer(page, 'INT-M1-B');
    expect(questions).toEqual([AVANT]);
    const apres = await etat(page, cas.da);
    expect(apres.interventions).toEqual(['INT-M1-A']);
    expect(apres.compensations, 'la compensation de l\'autre intervention reste').toEqual(['INT-M1-A']);
});
