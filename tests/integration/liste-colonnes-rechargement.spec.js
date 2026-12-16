import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');
const indexHtml = 'file://' + path.join(racineProjet, 'index.html');

// ÉVALUATION › LISTE — LES CASES « COLONNES : » ET LE TABLEAU DISENT LA MÊME CHOSE (16 déc. 2026).
//
// Relevé par Grégoire, capture à l'appui : après un rechargement, les huit cases
// sont décochées et les huit colonnes restent affichées.
//
// L'état des cases avait deux mémoires : la préférence de session
// (`sessionStorage`, clé `eval-colonnes-visibles`) et le navigateur, qui remet
// lui-même l'état des champs d'une page rechargée ou rouverte. La restauration
// sortait dès que la préférence manquait, et ne savait que masquer : des cases
// décochées par le navigateur, sans préférence en face, restaient en désaccord
// avec le tableau.
//
// ⚠ Ce banc ne peut pas commander la restauration des champs par le navigateur
// (elle dépend du moteur et du type de rechargement). Il pose donc l'état
// qu'elle laisse — des cases décochées SANS événement `change` — puis demande un
// rendu, et mesure la concordance. Aucun `waitForTimeout` : on attend des rendus.

const COLONNES = ['da', 'nom', 'prenom', 'production', 'jeton', 'statut', 'niveau', 'note'];

async function semer(page) {
    await page.goto(indexHtml);
    await page.waitForFunction(() => window.dbReady === true && typeof window.cle === 'function'
        && typeof window.afficherSection === 'function' && typeof window.afficherSousSection === 'function');
    await page.evaluate(() => {
        const t = 'testcolonnes';
        const coursId = 'cours-colonnes';
        window.db.setSync('trimestres', [{ id: t, nom: 'Trimestre test', actif: true }]);
        window.db.setSync('trimestreActif', t);
        window.db.setSync('cours', [{ id: coursId, codeCours: 'FRA101', titre: 'Écriture et littérature' }]); // security-ok: fixture de test
        window.db.setSync('infoCours', { id: coursId, codeCours: 'FRA101', groupe: '01', _groupeCoursId: 'GC_COL' }); // security-ok: fixture de test
        window.db.setSync('groupeCoursActif', { id: 'GC_COL', trimestreId: t });
        window.db.setSync(t + '_groupesCours', [{ id: 'GC_COL', trimestreId: t, coursId, groupeNum: '01', pratiqueId: 'sommative', actif: true }]);
        window.db.setSync(window.cle('groupeEtudiants'), [ // security-ok: fixture de test
            { da: 'TESTCOLA', nom: 'Exemple', prenom: 'Sara', groupe: '01', coursId },
            { da: 'TESTCOLB', nom: 'Modèle', prenom: 'Camille', groupe: '01', coursId }
        ]);
        window.db.setSync(window.cle('productions'), [ // security-ok: fixture de test
            { id: 'p-col-1', titre: 'Artefact fictif', type: 'travail', ponderation: 50 }
        ]);
        window.db.setSync(window.cle('evaluationsSauvegardees'), []); // security-ok: fixture de test
    });
    await page.evaluate(() => window.db.flush());
}

async function ouvrirLaListe(page) {
    await page.waitForFunction(() => window.dbReady === true
        && typeof window.afficherSection === 'function' && typeof window.afficherSousSection === 'function');
    await page.evaluate(() => window.afficherSection('evaluations'));
    await page.waitForFunction(() => !!document.querySelector('#section-evaluations.active'), null, { timeout: 10000 });
    await page.evaluate(() => window.afficherSousSection('evaluations-liste'));
    await page.waitForFunction(() => !!document.querySelector('#evaluations-liste.sous-section.active')
        && document.querySelectorAll('#corps-tableau-evaluations tr').length > 0, null, { timeout: 10000 });
}

// Pour chaque colonne : la case, l'en-tête et la cellule de la première ligne.
// La visibilité se MESURE (largeur peinte), elle ne se lit pas dans une classe.
function releve(page) {
    return page.evaluate((colonnes) => {
        const rang = { da: 2, nom: 3, prenom: 4, production: 5, jeton: 6, statut: 7, niveau: 8, note: 9 };
        const peint = (el) => !!el && el.getBoundingClientRect().width > 0;
        const sortie = {};
        colonnes.forEach((c) => {
            sortie[c] = {
                case: document.querySelector(`#eval-colonnes-selecteur input[data-colonne="${c}"]`).checked,
                entete: peint(document.querySelector(`#entete-evaluations th:nth-child(${rang[c]})`)),
                cellule: peint(document.querySelector(`#corps-tableau-evaluations tr:first-child td:nth-child(${rang[c]})`))
            };
        });
        return sortie;
    }, COLONNES);
}

function attendu(masquees) {
    return Object.fromEntries(COLONNES.map((c) => {
        const visible = !masquees.includes(c);
        return [c, { case: visible, entete: visible, cellule: visible }];
    }));
}

// Ce que laisse un navigateur qui remet l'état des champs : la propriété
// `checked` change, aucun `change` n'est émis, rien n'est écrit en session.
function decocherSansEvenement(page, colonnes) {
    return page.evaluate((cols) => {
        cols.forEach((c) => {
            document.querySelector(`#eval-colonnes-selecteur input[data-colonne="${c}"]`).checked = false;
        });
    }, colonnes);
}

async function redemanderLeRendu(page) {
    await page.evaluate(() => {
        document.getElementById('corps-tableau-evaluations').innerHTML = '';
        window.filtrerListeEvaluations();
    });
    await page.waitForFunction(() => document.querySelectorAll('#corps-tableau-evaluations tr').length > 0, null, { timeout: 10000 });
}

test('garde-fou du banc : le tableau est peint, les huit colonnes sont là', async ({ page }) => {
    await semer(page);
    await ouvrirLaListe(page);
    expect(await releve(page)).toEqual(attendu([]));
});

test('des cases décochées sans préférence de session reviennent cochées, colonnes affichées', async ({ page }) => {
    // La capture du 16 déc. : huit cases décochées, huit colonnes affichées.
    await semer(page);
    await ouvrirLaListe(page);

    await decocherSansEvenement(page, COLONNES);
    expect(await page.evaluate(() => sessionStorage.getItem('eval-colonnes-visibles'))).toBeNull();

    await redemanderLeRendu(page);

    expect(await releve(page)).toEqual(attendu([]));
});

test('la préférence de session l\'emporte sur l\'état que le navigateur a laissé aux cases', async ({ page }) => {
    await semer(page);
    await ouvrirLaListe(page);

    // Le vrai geste : un clic, relayé par le dispatcher de main.js.
    await page.evaluate(() => document.querySelector('#eval-colonnes-selecteur input[data-colonne="jeton"]').click());
    expect(await releve(page)).toEqual(attendu(['jeton']));

    // Les cases dérivent sans événement (toutes décochées), la préférence reste.
    await decocherSansEvenement(page, COLONNES);
    await redemanderLeRendu(page);

    expect(await releve(page)).toEqual(attendu(['jeton']));
});

test('une colonne masquée le reste après un vrai rechargement, et revient quand on la recoche', async ({ page }) => {
    await semer(page);
    await ouvrirLaListe(page);

    await page.evaluate(() => {
        document.querySelector('#eval-colonnes-selecteur input[data-colonne="da"]').click();
        document.querySelector('#eval-colonnes-selecteur input[data-colonne="niveau"]').click();
    });
    expect(await releve(page)).toEqual(attendu(['da', 'niveau']));

    await page.reload();
    await ouvrirLaListe(page);
    expect(await releve(page)).toEqual(attendu(['da', 'niveau']));

    await page.evaluate(() => document.querySelector('#eval-colonnes-selecteur input[data-colonne="da"]').click());
    expect(await releve(page)).toEqual(attendu(['niveau']));
});

test('une préférence de session illisible retombe sur « tout visible »', async ({ page }) => {
    await semer(page);
    await ouvrirLaListe(page);

    await page.evaluate(() => sessionStorage.setItem('eval-colonnes-visibles', '{pas du json'));
    await decocherSansEvenement(page, ['nom', 'note']);
    await redemanderLeRendu(page);

    expect(await releve(page)).toEqual(attendu([]));
});

test('le navigateur n\'est pas invité à remettre lui-même l\'état des cases', async ({ page }) => {
    await semer(page);
    const valeurs = await page.evaluate(() =>
        [...document.querySelectorAll('#eval-colonnes-selecteur input[data-colonne]')].map((c) => c.getAttribute('autocomplete')));
    expect(valeurs).toEqual(COLONNES.map(() => 'off'));
});
