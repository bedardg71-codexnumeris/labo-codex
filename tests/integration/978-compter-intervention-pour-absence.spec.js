import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// ═══════════════════════════════════════════════════════════════════════════════════════════
// #978 (LOT R DE LA 1.279, 17 déc. 2026) — COMPTER UNE INTERVENTION POUR UNE ABSENCE : LE GESTE
//
// Décisions de Grégoire (17 déc., 3 h 45 et 3 h 57) : au passage d'une intervention à « Terminée », pour chaque
// participant·e qui a manqué une séance saisie, une question offre les séances manquées et « Non ». Une séance choisie :
// une présence facultative écrite À LA DATE DE CETTE SÉANCE ; l'assiduité monte.
//
// Dans la démo, à l'écran :
//   (R-a) le passage à « Terminée » ouvre la question, rien n'est coché ; une séance choisie écrit UNE fiche marquée de
//         l'intervention, à la date de la séance ; les périodes présentes de l'élève montent ; la fiche de l'intervention
//         liste la compensation ; l'appel de la séance, rouvert puis réenregistré, la garde ;
//   (R-b) « Retirer » la retire, après confirmation, et l'assiduité redescend.
//
// Contre-épreuve : sur main (a1e4b9de) aucune question ne s'ouvre au passage à « Terminée » : (R-a) et (R-b) rouges.
// Le calcul lui-même (plafond, liste offerte, stock d'avant le 23 nov.) : tests/unit/sentinelle-978-…test.js.
// Noms fictifs (la démo). Stockage propre à chaque essai.
// ═══════════════════════════════════════════════════════════════════════════════════════════

const TITRE = 'Compter cette intervention pour une absence ?';

async function ouvrirDemo(page) {
    page.on('dialog', async (d) => { await d.accept(); });
    await suivreLesReactions(page);
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(async () => { await window.activerModeDemo(); });
    await attendreRepos(page);
}

async function changer(page, selecteur, valeur) {
    const n = await page.evaluate(({ selecteur, valeur }) => {
        const el = document.querySelector(selecteur); if (!el) return 0;
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = valeur; else el.value = valeur;
        el.dispatchEvent(new Event('change', { bubbles: true })); return 1;
    }, { selecteur, valeur });
    expect(n, 'champ introuvable : ' + selecteur).toBe(1);
    await attendreRepos(page);
}

const questionOuverte = (page) => page.evaluate(() => document.getElementById('ui-dialogue-titre')?.textContent || '');
async function repondre(page, texte) {
    const n = await page.evaluate((texte) => {
        const b = [...document.querySelectorAll('#overlay-ui-dialogue button')].find(x => x.textContent.trim() === texte);
        if (!b) return 0; b.click(); return 1;
    }, texte);
    expect(n, 'bouton de la question introuvable : ' + texte).toBe(1);
    await attendreRepos(page);
}

const compensations = (page) => page.evaluate(() => (db.getSync(cle('presences'), []) || []).filter(p => p.interventionId));
const assiduite = (page, da) => page.evaluate((da) => { const a = calculerAssiduite(da); return { presentes: a.periodesPresentes, offertes: a.periodesOffertes }; }, da);

/**
 * Une intervention en préparation, datée d'aujourd'hui, pour un·e élève de la démo qui a manqué au moins une séance
 * saisie ; la fiche est ouverte. Rend l'élève et la séance manquée la plus récente.
 */
async function ouvrirInterventionDUnAbsent(page) {
    await ouvrirDemo(page);
    const cas = await page.evaluate(() => {
        const aujourdhui = window.dateLocaleYMD();
        const eleve = (obtenirEtudiantsCoursActif() || []).find(e => seancesManqueesCompensables(e.da, aujourdhui).length > 0);
        if (!eleve) return null;
        db.setSync(cle('interventions'), [{ id: 'INT-978', titre: 'Rattrapage fictif banc 978', date: aujourdhui, heure: '', duree: 2, type: 'groupe', niveauRai: 2,
            contexte: 'hors-classe', description: '', etudiants: [eleve.da], analyse: null, observations: '', notesIndividuelles: {}, criteresCibles: [],
            objectifVise: '', bilan: null, statut: 'en-cours', groupeCoursId: obtenirIdContexteActif() }]);
        return { da: eleve.da, nom: eleve.prenom + ' ' + eleve.nom, manquees: seancesManqueesCompensables(eleve.da, aujourdhui) };
    });
    expect(cas, 'la démo a un·e élève qui a manqué une séance saisie').not.toBeNull();
    await page.evaluate(() => naviguerVers('suivi', 'interventions'));
    await attendreRepos(page);
    await page.evaluate(() => ouvrirIntervention('INT-978'));
    await attendreRepos(page);
    return cas;
}

/** Passe à « Terminée » et choisit la première séance offerte (la plus récente). */
async function terminerEtChoisirLaPremiereSeance(page) {
    await changer(page, 'input[name="interventionStatut"][value="completee"]', true);
    expect(await questionOuverte(page)).toBe(TITRE);
    await page.evaluate(() => document.querySelector('#overlay-ui-dialogue input[type="radio"]').click());
    await repondre(page, 'Enregistrer');
}

test('(R-a) « Terminée » : la question, une séance choisie, une fiche à la date de la séance, A monte, l\'appel réenregistré la garde', async ({ page }) => {
    test.setTimeout(120000);
    const cas = await ouvrirInterventionDUnAbsent(page);
    const seance = cas.manquees[0];
    const avant = await assiduite(page, cas.da);
    expect(await compensations(page)).toEqual([]);

    await changer(page, 'input[name="interventionStatut"][value="completee"]', true);
    expect(await questionOuverte(page)).toBe(TITRE);
    const question = await page.evaluate(() => ({
        message: document.querySelector('#overlay-ui-dialogue #ui-dialogue-question').textContent,
        options: [...document.querySelectorAll('#overlay-ui-dialogue .ui-dialogue-choix-ligne span')].map(s => s.textContent),
        coches: document.querySelectorAll('#overlay-ui-dialogue input[type="radio"]:checked').length,
        boutons: [...document.querySelectorAll('#overlay-ui-dialogue button')].map(b => b.textContent.trim())
    }));
    expect(question.message).toContain(cas.nom);
    expect(question.options).toHaveLength(cas.manquees.length + 1);
    expect(question.options[0]).toMatch(/^Absence du .+ \(\d+(,\d+)? périodes? sur \d+\)$/);
    expect(question.options[question.options.length - 1]).toBe('Non');
    expect(question.coches, 'rien de coché d\'avance').toBe(0);
    expect(question.boutons).toEqual(['Pas maintenant', 'Enregistrer']);

    await page.evaluate(() => document.querySelector('#overlay-ui-dialogue input[type="radio"]').click());
    await repondre(page, 'Enregistrer');
    expect(await questionOuverte(page)).toBe('');

    const ecrites = await compensations(page);
    expect(ecrites).toHaveLength(1);
    expect(ecrites[0]).toMatchObject({ date: seance.date, da: cas.da, periodesPresentes: 2, facultatif: true, interventionId: 'INT-978' });
    const apres = await assiduite(page, cas.da);
    expect(apres.offertes, 'le dénominateur ne bouge pas').toBe(avant.offertes);
    expect(apres.presentes).toBe(avant.presentes + Math.min(2, seance.periodesSeance - seance.periodesPresentes));

    // La fiche de l'intervention liste la compensation.
    const liste = await page.evaluate(() => document.getElementById('interventionCompensations')?.textContent.replace(/\s+/g, ' ').trim() || '');
    expect(liste).toContain('Absences compensées');
    expect(liste).toContain(cas.nom + ' : absence du ');
    expect(liste).toContain('Retirer');

    // Le profil de l'élève (Grégoire, 17 déc., 9 h 41) : l'absence reste dans la liste et porte « compensée » (ou
    // « compensée en partie » si l'intervention couvre moins que ce qui a été manqué) ; les autres absences ne portent rien.
    const pastilles = await page.evaluate(async (da) => {
        const pause = (ms) => new Promise(r => setTimeout(r, ms));
        afficherProfilComplet(da); await pause(500);
        changerSectionProfil('mobilisation'); await pause(500);
        return Array.from(document.querySelectorAll('.badge-absence[data-action="naviguerVersPresenceAvecDate"]')).map(b => ({
            date: b.dataset.param, mention: b.querySelector('.badge-absence-compensee')?.textContent.trim() || '' }));
    }, cas.da);
    const manque = seance.periodesSeance - seance.periodesPresentes;
    expect(pastilles.find(p => p.date === seance.date), 'l\'absence reste listée').toEqual({ date: seance.date, mention: manque <= 2 ? 'compensée' : 'compensée en partie' });
    expect(pastilles.filter(p => p.date !== seance.date && p.mention), 'les autres absences ne portent rien').toEqual([]);

    // L'appel de la séance, rouvert : la ligne de l'élève montre SA fiche d'appel (pas la compensation) ; réenregistré, la
    // compensation reste et la fiche d'appel ne devient pas facultative.
    await page.evaluate(() => naviguerVers('presences', 'saisie'));
    await attendreRepos(page);
    await changer(page, '#date-cours', seance.date);
    const champ = '#periodes_' + cas.da;
    expect(await page.evaluate((s) => document.querySelector(s)?.value, champ), 'la ligne lit la fiche de l\'appel').toBe(String(seance.periodesPresentes));
    await page.evaluate((s) => { const el = document.querySelector(s); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, champ);
    await page.evaluate(() => window.viderEnregistrementPresences());
    await attendreRepos(page);
    const duJour = await page.evaluate(({ da, date }) => (db.getSync(cle('presences'), []) || []).filter(p => p.da === da && p.date === date), { da: cas.da, date: seance.date });
    expect(duJour.filter(p => p.interventionId), 'la compensation reste').toHaveLength(1);
    expect(duJour.filter(p => !p.interventionId && p.facultatif === true), 'la fiche d\'appel ne devient pas facultative').toHaveLength(0);
    expect(await assiduite(page, cas.da)).toEqual(apres);
});

test('(R-b) « Retirer » : une confirmation, la fiche de compensation part, A redescend', async ({ page }) => {
    test.setTimeout(120000);
    const cas = await ouvrirInterventionDUnAbsent(page);
    const avant = await assiduite(page, cas.da);
    const empreinteAppel = await page.evaluate(() => JSON.stringify((db.getSync(cle('presences'), []) || []).filter(p => !p.interventionId)));
    await terminerEtChoisirLaPremiereSeance(page);
    expect(await compensations(page)).toHaveLength(1);

    await page.evaluate(() => document.querySelector('#interventionCompensations [data-action="retirerCompensationIntervention"]').click());
    await attendreRepos(page);
    expect(await questionOuverte(page)).toBe('Retirer cette compensation ?');
    await repondre(page, 'Annuler');
    expect(await compensations(page), '« Annuler » ne retire rien').toHaveLength(1);

    await page.evaluate(() => document.querySelector('#interventionCompensations [data-action="retirerCompensationIntervention"]').click());
    await attendreRepos(page);
    await repondre(page, 'Retirer');
    expect(await compensations(page)).toEqual([]);
    expect(await assiduite(page, cas.da)).toEqual(avant);
    expect(await page.evaluate(() => JSON.stringify((db.getSync(cle('presences'), []) || []).filter(p => !p.interventionId))), 'les fiches d\'appel sont intactes').toBe(empreinteAppel);
    expect(await page.evaluate(() => !!document.getElementById('interventionCompensations')), 'la liste disparaît').toBe(false);
});
