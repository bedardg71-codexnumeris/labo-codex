import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { attendreRepos, suivreLesReactions } from './harness/attendre-repos.js';

// #1265 (10 déc. 2026) — à 390 px, la rangée des filtres du Suivi (« A→Z », « P < … », « A ou C < … »,
// « Suivi », « RàI 2-3 ») débordait à droite du panneau des noms (capture de l'étape 2 du septième parcours).
// Le groupe-cours est monté par les formulaires du Cadre, comme parcours-7-lire-ta-classe-2026-11-09.spec.js
// (dont le montage est repris tel quel) ; les présences sont prises à l'écran de saisie.
// ⚠ Chromium dans le nuage : la vérification finale de l'apparence se fait dans Safari, sur le Mac.
// Noms manifestement fictifs.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');
const CAPTURES = process.env.CAPTURES_1265 || '';


const DEBUT = '2026-08-17';
const FIN_COURS = '2026-12-11';
const FIN_TRIMESTRE = '2026-12-21';
const MARDI = '2026-08-25';
const JEUDI = '2026-08-27';

const ELEVES = [
    { da: '2109001', nom: 'Loutre', prenom: 'Agile' },
    { da: '2109002', nom: 'Hérisson', prenom: 'Brave' },
    { da: '2109003', nom: 'Héron', prenom: 'Calme' },
    { da: '2109004', nom: 'Lynx', prenom: 'Discret' },
    { da: '2109005', nom: 'Mésange', prenom: 'Espiègle' },
    { da: '2109006', nom: 'Marmotte', prenom: 'Fidèle' }
];
const ECARTE = ELEVES[0];
const GRILLE = { id: 'G_DEPISTAGE_BANC', nom: 'Grille de lecture (banc)', type: 'analytique', criteres: [
    { id: 'c_structure', nom: 'Structure', ponderation: 40, type: 'analytique', description: 'Organiser le propos' },
    { id: 'c_nuance', nom: 'Nuance', ponderation: 30, type: 'analytique', description: 'Nuancer le propos' },
    { id: 'c_langue', nom: 'Langue', ponderation: 30, type: 'analytique', description: 'Écrire une langue correcte' }
] };

async function poserTheme(page, clair) {
    await page.evaluate((c) => {
        definirPreference('modeClair', c);
        document.body.classList.toggle('mode-clair', c);
    }, clair);
}

async function viderStockage(page) {
    await page.evaluate(async () => {
        localStorage.clear();
        if (window.db && db.memoryCache) db.memoryCache.clear();
        await new Promise((res) => {
            const req = indexedDB.deleteDatabase('LaboCodexDB');
            req.onsuccess = req.onerror = req.onblocked = () => res();
            setTimeout(res, 1500);
        });
    });
}

/**
 * Un groupe-cours RÉEL, monté par les formulaires du Cadre (le patron de graphique-suit-les-presences) :
 * trimestre, cours, six élèves, horaire mardi-jeudi de deux périodes, groupe-cours actif.
 * `grille` : une grille de critères au trimestre ; `designee` : elle est la grille de dépistage.
 */
async function monterGroupe(page, { largeur = 1180, hauteur = 820, clair = false, grille = true, designee = false } = {}) {
    await page.setViewportSize({ width: largeur, height: hauteur });
    await page.goto(indexHtml);
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await viderStockage(page);
    await page.reload();
    await page.waitForLoadState('domcontentloaded');
    await attendreApplication(page);
    await page.evaluate(({ DEBUT, FIN_COURS, FIN_TRIMESTRE, ELEVES, GRILLE, grille, designee }) => {
        db.setSync('trimestres', [{ id: 'a2026', nom: 'Automne 2026', annee: 2026, session: 'A', actif: true }]);
        db.setSync('trimestreActif', 'a2026');
        db.setSync(cle('cadreCalendrier'), { dateDebut: DEBUT, finCours: FIN_COURS, finTrimestre: FIN_TRIMESTRE }); // security-ok: fixture de test locale
        db.setSync('cours', [{ id: 'COURS_P7', codeCours: '601-101-MQ', nomCours: 'Littérature' }]);
        db.setSync('enseignants', [{ id: 'ENS_P7', prenom: 'Prof', nom: 'Fictif' }]); // security-ok: fixture de test locale
        db.setSync(cle('groupeEtudiants'), ELEVES.map((e) => Object.assign({ groupe: '00001' }, e))); // security-ok: fixture de test locale
        db.setSync(cle('horaires'), []); // security-ok: fixture de test locale
        db.setSync(cle('groupesCours'), []); // security-ok: fixture de test locale
        if (grille) db.setSync(cle('grillesTemplates'), [GRILLE]); // security-ok: fixture de test locale
        if (designee) definirPreference('grilleReferenceDepistage', GRILLE.id);
        naviguerVers('calendrier', 'trimestre');
    }, { DEBUT, FIN_COURS, FIN_TRIMESTRE, ELEVES, GRILLE, grille, designee });
    await attendreRepos(page);

    await page.evaluate(() => window.nouveauHoraireV2());
    await attendreRepos(page);
    await page.evaluate(() => {
        document.getElementById('v2-hor-groupeAssocie').value = '00001';
        document.getElementById('v2-hor-nom').value = 'Mardi et jeudi';
        document.getElementById('v2-hor-nbSeances').value = '2';
        window.mettreAJourSeancesHoraireV2();
    });
    await attendreRepos(page);
    await page.evaluate(() => {
        [['Mardi', 0], ['Jeudi', 1]].forEach(([jour, i]) => {
            document.getElementById(`v2-hor-seance-${i}-jour`).value = jour;
            document.getElementById(`v2-hor-seance-${i}-debut`).value = '08:00';
            document.getElementById(`v2-hor-seance-${i}-fin`).value = '10:00';
            document.getElementById(`v2-hor-seance-${i}-periodes`).value = '2';
        });
        window.sauvegarderHoraireV2();
    });
    await attendreRepos(page);

    await page.evaluate(() => window.nouveauGroupeCoursV2());
    await attendreRepos(page);
    const champsRefuses = await page.evaluate(() => {
        const horaireId = db.getSync(cle('horaires'), [])[0]?.id;
        const poser = (id, valeur) => {
            const el = document.getElementById(id);
            if (!el) return `champ absent : ${id}`;
            el.value = valeur;
            return el.value === valeur ? null : `valeur refusée par ${id} : ${valeur}`;
        };
        const refus = [poser('v2-gc-trimestre', 'a2026'), poser('v2-gc-cours', 'COURS_P7'), poser('v2-gc-groupe', '00001'),
            poser('v2-gc-horaire', horaireId), poser('v2-gc-enseignant', 'ENS_P7')].filter(Boolean);
        window.sauvegarderGroupeCoursV2();
        return refus;
    });
    await attendreRepos(page);
    expect(champsRefuses, 'le formulaire du groupe-cours a refusé une valeur').toEqual([]);
    await page.evaluate(() => window.changerGroupeCoursActifV2(db.getSync(cle('groupesCours'), [])[0].id));
    await attendreRepos(page);
    await poserTheme(page, clair);
}

/** Une séance prise à l'écran de saisie : tout le monde présent (« Confirmer la séance »), ou une personne absente. */
async function prendrePresences(page, date, { absent = null } = {}) {
    await page.evaluate(() => naviguerVers('suivi', 'saisie'));
    await attendreRepos(page);
    await page.evaluate((d) => {
        const champ = document.getElementById('date-cours');
        champ.value = d;
        champ.dispatchEvent(new Event('change', { bubbles: true }));
    }, date);
    await attendreRepos(page);
    if (absent) {
        const champ = page.locator(`#tbody-saisie-presences input[id="periodes_${absent}"]`);
        await champ.fill('0');
        await champ.blur();   // le `change` d'un champ numérique part au blur ; l'enregistrement suit 1,5 s après
        await attendreRepos(page, { horizon: 2000 });
    } else {
        await page.click('[data-action="confirmerSeancePresences"]');
        await attendreRepos(page, { horizon: 2000 });
    }
}

for (const [largeur, hauteur] of [[390, 844], [820, 1180]]) {
    test(`#1265 · la rangée des filtres reste dans le panneau des noms à ${largeur} px`, async ({ page }) => {
        test.setTimeout(180000);
        await suivreLesReactions(page);
        page.on('dialog', (d) => d.accept().catch(() => {}));
        await monterGroupe(page, { largeur, hauteur });
        await prendrePresences(page, MARDI);
        await prendrePresences(page, JEUDI, { absent: ELEVES[0].da });
        await page.evaluate(() => naviguerVers('suivi', 'groupe'));
        await attendreRepos(page);
        await page.click('#btn-toggle-panneau-prioritaire');
        await expect(page.locator('#suivi-tri-boutons .prioritaire-tri-btn')).toHaveCount(5);
        const mesure = await page.evaluate(() => {
            const panneau = document.getElementById('panneau-suivi-etudiants').getBoundingClientRect();
            const boutons = [...document.querySelectorAll('#suivi-tri-boutons .prioritaire-tri-btn')]
                .map((b) => ({ texte: b.textContent, droite: b.getBoundingClientRect().right }));
            return { droitePanneau: panneau.right, boutons };
        });
        if (CAPTURES) await page.locator('#panneau-suivi-etudiants').screenshot({ path: path.join(CAPTURES, `1265-${largeur}.png`) });
        const dehors = mesure.boutons.filter((b) => b.droite > mesure.droitePanneau + 0.5).map((b) => b.texte);
        expect(dehors, 'filtres coupés à droite du panneau').toEqual([]);
    });
}
