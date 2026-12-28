import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attendreApplication } from './harness/attendre-application.js';
import { explorerSeul } from './harness/entree-demo-de-banc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexHtml = 'file://' + path.join(path.resolve(__dirname, '..', '..'), 'index.html');

// LE MOTEUR RELIT UNE COHORTE DEPUIS UN CODEX DATA ANONYMISÉ (28 déc. 2026).
// Consigne : plans de travail/CONSIGNE-2026-12-28-moteur-relit-une-cohorte-d-un-fichier.md (§ 3, cinq critères).
//
// La méthode, la même pour chaque essai :
//   1. DANS LA DÉMO (données fictives), on relève ce que l'application calcule pour chaque élève, par ses propres
//      lecteurs : `simulerIndices`, `lireObjetSuivi`, `NoteCibles.lireEleve`, les évaluations enregistrées.
//   2. On fabrique le fichier anonymisé par le chemin de « Clore » (`Reserve.lireGroupeCoursEnBase`, puis
//      `CodexDataAnonyme.construire`). La démo est exclue d'office des archives : le banc lève ce filtre le temps de
//      la lecture. La table « DA → identifiant du fichier » n'existe que dans la mémoire de l'appel : le banc la lit
//      là pour comparer élève par élève ; le fichier, lui, ne la porte pas.
//   3. DANS UNE AUTRE PAGE, au stockage neuf, on relit le fichier (`RelectureCohorte.simulerCohorteDepuisCodexData`)
//      et on compare.
// Les pratiques cumulative et par dénotation n'existent pas dans la démo : le banc en pose deux, fictives, dans la
// bibliothèque de la démo AVANT de fabriquer le fichier, avec les jugements de dénotation de trois élèves.

const CUMULATIVE = {
    id: 'banc-cumulative', nom: 'Cumulative (banc)', dansBibliotheque: true,
    calcul_note: { methode: 'moyenne_ponderee' }, configuration: { type: 'sommative' }
};
const DENOTATION = {
    id: 'banc-denotation', nom: 'Dénotation (banc)', dansBibliotheque: true,
    calcul_note: { methode: 'jugement_global' },
    configuration: {
        type: 'denotation', modeDEN: 'eliminee', suggestion: { methode: 'mode' },
        objectifs: [{ id: 'banc-cible-1', nom: 'Lire' }, { id: 'banc-cible-2', nom: 'Écrire' }]
    }
};
const GROUPES = [
    { gc: 'GC_DEMO', pratique: 'demo-std-litt', cours: '601-101-MQ' },
    { gc: 'GC_DEMO_STD', pratique: 'demo-cib-litt', cours: '601-998-DM' }
];

async function entrerDansLaDemo(page) {
    await page.setViewportSize({ width: 1180, height: 820 });
    await page.goto(indexHtml);
    await attendreApplication(page);
    await page.click('#entete-menu-bouton');
    await page.click('#menu-demo-explorer');
    await expect(page.locator('body')).toHaveClass(/mode-demo/, { timeout: 30000 });
    await explorerSeul(page);
}

/** Ce que l'application calcule dans la démo, puis le fichier anonymisé de ses deux groupes. */
async function releverPuisFabriquer(page) {
    return page.evaluate(async ({ GROUPES, CUMULATIVE, DENOTATION }) => {
        const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
        // Les deux pratiques du banc, dans la bibliothèque de la démo.
        const biblio = (db.getSync('demo_pratiquesConfigurables', []) || []).filter((p) => p.id !== CUMULATIVE.id && p.id !== DENOTATION.id);
        db.setSync('demo_pratiquesConfigurables', biblio.concat([CUMULATIVE, DENOTATION]));

        const app = {};
        for (const g of GROUPES) {
            await window.changerGroupeCoursActifV2(g.gc);
            await attendre(1200);
            const eleves = (obtenirDonneesSelonMode('groupeEtudiants') || []).map((e) => e.da);
            if (g.gc === 'GC_DEMO') {
                // Dénotation : trois élèves jugés (deux cibles confirmées ; une seule, la garde ramène la note sous 60 ; aucun pour les autres).
                denotationJugements.ecrireJugementDenotation(DENOTATION.id, eleves[0], { ciblesAtteintes: { 'banc-cible-1': true, 'banc-cible-2': true }, noteFinale: 82, justification: '' });
                denotationJugements.ecrireJugementDenotation(DENOTATION.id, eleves[1], { ciblesAtteintes: { 'banc-cible-1': true, 'banc-cible-2': false }, noteFinale: 74, justification: '' });
                denotationJugements.ecrireJugementDenotation(DENOTATION.id, eleves[2], { ciblesAtteintes: { 'banc-cible-1': true, 'banc-cible-2': true }, noteFinale: 61, justification: '' });
            }
            const conf = (designerPratiqueActive().donnees || {}).configuration || {};
            const evaluations = db.getSync('demo_evaluationsSauvegardees', []) || [];
            app[g.gc] = { eleves: {} };
            eleves.forEach((da) => {
                const note = (id) => { const r = simulerIndices(da, id); return r ? { P: r.P, C: r.C, ok: r.noteConstructible, cause: r.causeNonConstructible } : null; };
                app[g.gc].eleves[da] = {
                    propre: note(g.pratique),
                    specifications: note('demo-spe-litt'),
                    cumulative: note(CUMULATIVE.id),
                    denotation: note(DENOTATION.id),
                    saisieDenotation: denotationJugements.lireJugementDenotation(DENOTATION.id, da),
                    nonRecevable: evaluations.some((e) => e.etudiantDA === da && evaluationNonRecevable(e)),
                    objets: lireObjetSuivi(da),
                    cibles: conf.type === 'cibles'
                        ? NoteCibles.lireEleve(conf, da).retenue.lignes.map((l) => ({ id: l.cible.id, niveau: l.retenu ? String(l.retenu.niveau) : null, sansDonnee: !!l.sansDonnee }))
                        : null,
                    niveaux: evaluations.filter((e) => e.etudiantDA === da).map((e) => ({ id: e.id, niveaux: (e.criteres || []).map((c) => [c.critereNom, c.niveauSelectionne]) }))
                };
            });
        }

        const a = window.estRessourceDemo, b = window.filtrerRessourcesNonDemo;
        window.estRessourceDemo = () => false; window.filtrerRessourcesNonDemo = (x) => x;
        try {
            const lectures = [];
            for (const g of GROUPES) lectures.push(await Reserve.lireGroupeCoursEnBase('demo', g.gc));
            const session = CodexDataAnonyme.construire(lectures, { pseudonyme: 'Harfang du banc' });
            const versFichier = {};
            Object.keys(session._secret.secret.parDA).forEach((da) => { versFichier[da] = session._secret.secret.parDA[da].id; });
            // Le fichier tel qu'il serait écrit puis relu : du texte.
            return { app, versFichier, texte: JSON.stringify(session.document) };
        } finally { window.estRessourceDemo = a; window.filtrerRessourcesNonDemo = b; }
    }, { GROUPES, CUMULATIVE, DENOTATION });
}

/** Une autre page, au stockage neuf ; `trimestre: true` y crée et ouvre un trimestre vide (hiver 2031). */
async function ouvrirAilleurs(browser, { trimestre }) {
    const contexte = await browser.newContext();
    const page = await contexte.newPage();
    const erreurs = [];
    page.on('pageerror', (e) => erreurs.push(String(e)));
    await page.goto(indexHtml);
    await attendreApplication(page);
    const ouvert = await page.evaluate((creer) => {
        if (creer) creerTrimestre('H', '2031', true);
        return {
            id: obtenirTrimestreId(),
            pratiques: (db.getSync(cle('pratiquesConfigurables'), []) || []).length,
            echelles: (db.getSync(cle('echellesTemplates'), []) || []).filter((e) => /DEMO/.test(e.id)).length,
            eleves: (db.getSync(cle('groupeEtudiants'), []) || []).length
        };
    }, trimestre);
    return { contexte, page, erreurs, ouvert };
}

/** Relit le fichier dans la page ; rend les résultats par cours et par pratique demandée, et l'état du stockage avant et après. */
async function relire(page, texte, demandes) {
    return page.evaluate(({ texte, demandes }) => {
        const photo = () => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]));
        const avant = photo();
        const document = JSON.parse(texte);
        const dossiers = RelectureCohorte.dossiers(document);
        const resultats = {};
        demandes.forEach(([cours, pratique]) => {
            const dossier = dossiers.find((d) => d.indexOf(cours) !== -1);
            resultats[cours + ' / ' + (pratique || 'la sienne')] = RelectureCohorte.simulerCohorteDepuisCodexData(document, dossier, pratique || undefined);
        });
        return {
            resultats,
            stockageInchange: photo() === avant,
            documentInchange: JSON.stringify(document) === texte,
            lectureRendue: db._lectureDetournee === null,
            contexteEfface: obtenirDonneesSimulationOuNull('evaluationsSauvegardees') === null && sourceFermeeActive() === false
        };
    }, { texte, demandes });
}

const parIdentifiant = (resultat) => Object.fromEntries(resultat.eleves.map((e) => [e.da, e]));

test.describe('le moteur relit une cohorte depuis un codex data anonymisé', () => {
    test.describe.configure({ timeout: 240000 });

    test('critères 1, 2, 3 et 5 : les notes, les objets suivis et les jugements des deux groupes de la démo, un autre trimestre vide étant ouvert', async ({ page, browser }) => {
        await entrerDansLaDemo(page);
        const { app, versFichier, texte } = await releverPuisFabriquer(page);
        // Le fichier ne porte aucun DA : ses identifiants sont des lettres.
        Object.keys(versFichier).forEach((da) => { expect(texte).not.toContain(da); expect(versFichier[da]).toMatch(/^E-[A-Z]{8}$/); });

        for (const trimestre of [true, false]) {
            const ailleurs = await ouvrirAilleurs(browser, { trimestre });
            // L'épreuve qui compte : le trimestre ouvert n'a ni la pratique, ni les échelles, ni les élèves de la démo.
            expect(ailleurs.ouvert.id).toBe(trimestre ? 'h2031' : '');
            expect(ailleurs.ouvert.pratiques).toBe(0);
            expect(ailleurs.ouvert.echelles).toBe(0);
            expect(ailleurs.ouvert.eleves).toBe(0);

            const lu = await relire(ailleurs.page, texte, GROUPES.map((g) => [g.cours, null]));
            expect(lu.stockageInchange).toBe(true);
            expect(lu.documentInchange).toBe(true);
            expect(lu.lectureRendue).toBe(true);
            expect(lu.contexteEfface).toBe(true);

            for (const g of GROUPES) {
                const r = lu.resultats[g.cours + ' / la sienne'];
                expect(r.ok, g.cours).toBe(true);
                expect(r.pratique.id).toBe(g.pratique);
                expect(r.pratique.source).toBe('fichier');
                const fichier = parIdentifiant(r);
                const das = Object.keys(app[g.gc].eleves);
                expect(r.eleves.length).toBe(10);
                expect(das.length).toBe(10);
                das.forEach((da) => {
                    const a = app[g.gc].eleves[da];
                    const f = fichier[versFichier[da]];
                    expect(f, 'élève ' + da).toBeTruthy();
                    // Critères 1 et 2 : la même note, le même « constructible », la même cause quand la note manque.
                    expect([f.P, f.C, f.noteConstructible], g.gc + ' ' + da).toEqual([a.propre.P, a.propre.C, a.propre.ok]);
                    expect(f.causeNonConstructible || null).toBe(a.propre.cause || null);
                    expect(f.note.valeur).toBe(a.propre.ok ? a.propre.P : null);
                    // Aucun identifiant prêté ne reste dans ce qui est rendu.
                    expect(JSON.stringify(f)).not.toMatch(/"[RQXZKWJV]\d{6}"/);
                });
            }

            // Critère 5, « Par standards » : les objets suivis (une cible chacun) et le niveau retenu par cible sont ceux de l'application.
            const cib = parIdentifiant(lu.resultats['601-998-DM / la sienne']);
            Object.keys(app.GC_DEMO_STD.eleves).forEach((da) => {
                const a = app.GC_DEMO_STD.eleves[da];
                const f = cib[versFichier[da]];
                expect(f.objetsSuivis.mode).toBe('cibles');
                expect(f.objetsSuivis).toEqual(JSON.parse(JSON.stringify(a.objets).split(da).join(versFichier[da])));
                expect(f.jugement.forme).toBe('cibles');
                expect(f.jugement.valeur.cibles.map((c) => ({ id: c.cibleId, niveau: c.niveau, sansDonnee: c.sansDonnee }))).toEqual(a.cibles);
                f.jugement.valeur.cibles.forEach((c) => expect(['meilleur', 'recent', 'deuxieme']).toContain(c.regle));
            });

            // Critère 5, hybride : par évaluation, les niveaux par critère sont ceux qui sont enregistrés ; chaque critère dit son type.
            const hyb = parIdentifiant(lu.resultats['601-101-MQ / la sienne']);
            let observationsDansLApplication = 0;
            let observationsDepuisLeFichier = 0;
            Object.keys(app.GC_DEMO.eleves).forEach((da) => {
                const a = app.GC_DEMO.eleves[da];
                const f = hyb[versFichier[da]];
                expect(f.jugement.forme).toBe('criteres');
                const lus = Object.fromEntries(f.jugement.valeur.map((e) => [e.evaluationId, e]));
                expect(a.niveaux.length).toBeGreaterThan(0);
                a.niveaux.forEach((e) => {
                    // Un identifiant d'évaluation peut être composé du DA : le fichier y a mis l'identifiant de l'élève.
                    const lue = lus[e.id.split(da).join(versFichier[da])];
                    expect(lue, 'évaluation ' + e.id).toBeTruthy();
                    if (lue.nonRecevable) {
                        // Règle 7 de l'anonymisation : une production non recevable part sans ses niveaux.
                        expect(lue.criteres).toEqual([]);
                        return;
                    }
                    expect(lue.criteres.map((c) => [c.nom, c.donneeBrute.niveauAttribue])).toEqual(e.niveaux);
                    lue.criteres.forEach((c) => expect(['holistique', 'analytique', 'algorithmique']).toContain(c.type));
                });
                // Les objets suivis : un critère SANS lien vers un objectif se lit comme dans l'application.
                expect(f.objetsSuivis.mode).toBe('criteres');
                const parId = Object.fromEntries(f.objetsSuivis.objets.map((o) => [o.id, o]));
                // Hors les observations faites au critère (écart connu, plus bas), et hors ce que la GRILLE DE DÉPISTAGE
                // donne à un critère (son poids pour l'ordre, sa complexité SOLO) : en mode démo, l'application en
                // désigne une d'office à la lecture (#749, la première grille du pack) ; le fichier, lui, n'est pas « la
                // démo » et n'en nomme aucune. Un vrai trimestre range ce choix dans `grilleDepistage`, qui part.
                const sansObservations = (o) => {
                    const c = JSON.parse(JSON.stringify(o).split(da).join(versFichier[da]));
                    delete c.traces.observations; delete c.traces.conversations; delete c.derniere;
                    delete c.ponderation; delete c.niveauSOLO; delete c.horsDepistage;
                    return c;
                };
                a.objets.objets.filter((o) => !o.objectif).forEach((o) => {
                    expect(sansObservations(parId[o.id]), 'critère ' + o.id).toEqual(sansObservations(o));
                    observationsDansLApplication += o.traces.observations + o.traces.conversations;
                });
                f.objetsSuivis.objets.forEach((o) => { observationsDepuisLeFichier += o.traces.observations + o.traces.conversations; });
                // ÉCART CONNU, DIT AU RAPPORT (constat 1) : dans l'application, un critère relié à un objectif de la carte
                // d'alignement est suivi SOUS cet objectif (#1259). La carte ne part pas dans le fichier
                // (`planification_mindmap`, laissée exprès) : depuis le fichier, ces critères se lisent un par un, chacun
                // au niveau que l'application lui donne à l'intérieur de l'objectif. Le jour où la carte partira, cette
                // partie de l'essai rougira : c'est voulu.
                const objectifs = a.objets.objets.filter((o) => o.objectif);
                expect(objectifs.length).toBeGreaterThan(0);
                objectifs.forEach((o) => {
                    expect(parId[o.id]).toBeUndefined();
                    o.criteres.forEach((c) => {
                        expect(parId[c.cle], 'critère ' + c.cle + ' de l\'objectif').toBeTruthy();
                        expect(parId[c.cle].retenu.code).toBe(c.niveau.code);
                        expect(parId[c.cle].etat).toBe(c.etat);
                    });
                });
            });
            // ÉCART CONNU, DIT AU RAPPORT (constat 3) : une observation faite à un critère est rangée sous un ensemble
            // nommé d'après le groupe-cours (« criteres:<groupe-cours> »). Le fichier remplace l'identifiant du
            // groupe-cours par un identifiant neutre, mais laisse l'ancien dans le nom de l'ensemble : depuis le fichier,
            // ces observations ne se rattachent plus à leur critère. Elles ne comptent dans aucune note.
            expect(observationsDansLApplication).toBeGreaterThan(0);
            expect(observationsDepuisLeFichier).toBe(0);
            // Ce que le calcul a demandé et que le fichier ne porte pas est nommé, pas tu.
            expect(Object.keys(lu.resultats['601-101-MQ / la sienne'].lecturesAbsentes)).toContain('planification_mindmap');
            expect(ailleurs.erreurs).toEqual([]);
            await ailleurs.contexte.close();
        }
    });

    test('critère 4 et les autres familles : spécifications, cumulative, dénotation, et une pratique sans rapport avec le groupe', async ({ page, browser }) => {
        await entrerDansLaDemo(page);
        const { app, versFichier, texte } = await releverPuisFabriquer(page);
        const ailleurs = await ouvrirAilleurs(browser, { trimestre: true });
        const lu = await relire(ailleurs.page, texte, [
            ['601-101-MQ', 'demo-spe-litt'], ['601-101-MQ', CUMULATIVE.id], ['601-101-MQ', DENOTATION.id],
            ['601-101-MQ', 'demo-cib-litt'], ['601-998-DM', 'demo-std-litt'], ['601-101-MQ', 'pratique-qui-n-existe-pas']
        ]);
        expect(lu.stockageInchange).toBe(true);
        const das = Object.keys(app.GC_DEMO.eleves);
        let nonRecevables = 0;

        // Les trois autres familles, sur le groupe hybride : la note de l'application, élève par élève.
        for (const [nom, id, forme, famille] of [['specifications', 'demo-spe-litt', 'specifications', 'SPE'], ['cumulative', CUMULATIVE.id, 'criteres', 'SOM'], ['denotation', DENOTATION.id, 'denotation', 'DEN']]) {
            const r = lu.resultats['601-101-MQ / ' + id];
            expect(r.ok, nom).toBe(true);
            expect(r.pratique.famille, nom).toBe(famille);
            const fichier = parIdentifiant(r);
            das.forEach((da) => {
                const a = app.GC_DEMO.eleves[da][nom];
                const f = fichier[versFichier[da]];
                if (nom === 'cumulative' && app.GC_DEMO.eleves[da].nonRecevable) {
                    // ÉCART CONNU, DIT AU RAPPORT (constat 2) : l'élève a une production non recevable (plagiat). Dans
                    // l'application, la cumulative la compte pour 0. Le fichier la porte SANS sa note (règle 7 de
                    // l'anonymisation, reprise de l'export de recherche) et le calcul ne compte pas une production sans
                    // note : la note refaite est plus haute. Le jugement rendu la nomme, pour qu'on le voie.
                    expect(f.P, 'cumulative ' + da).toBeGreaterThan(a.P);
                    expect(f.jugement.valeur.filter((e) => e.nonRecevable && e.noteFinale === null).length).toBe(1);
                    nonRecevables++;
                    return;
                }
                expect([f.P, f.noteConstructible], nom + ' ' + da).toEqual([a.P, a.ok]);
                expect(f.jugement.forme).toBe(forme);
                // Jamais un 0 muet : une note absente porte sa cause quand l'application en dit une.
                if (!f.noteConstructible) { expect(f.note.valeur).toBeNull(); expect(f.causeNonConstructible || null).toBe(a.cause || null); }
            });
        }
        expect(nonRecevables).toBe(1);
        // Le banc n'est pas creux : chaque famille rend au moins une vraie note, et elles ne sont pas toutes égales.
        const notes = (id) => lu.resultats['601-101-MQ / ' + id].eleves.filter((e) => e.noteConstructible).map((e) => e.P);
        expect(new Set(notes('demo-spe-litt')).size).toBeGreaterThan(1);
        expect(new Set(notes(CUMULATIVE.id)).size).toBeGreaterThan(1);
        expect(notes(DENOTATION.id).length).toBe(3);

        // Spécifications : par production, acceptable ou non devant le seuil de son type ; l'ensemble atteint donne la note.
        lu.resultats['601-101-MQ / demo-spe-litt'].eleves.forEach((e) => {
            const j = e.jugement.valeur;
            expect(j.lisible).toBe(true);
            expect(j.productions.length).toBeGreaterThan(0);
            j.productions.forEach((p) => { expect(p.seuil).toBe(70); expect(p.acceptable).toBe(p.note >= 70); });
            const acceptables = {};
            j.productions.forEach((p) => { if (p.acceptable) acceptables[p.type] = (acceptables[p.type] || 0) + 1; });
            Object.keys(j.comptesParType).forEach((t) => expect(acceptables[t] || 0).toBe(j.comptesParType[t]));
            expect(j.ensembleAtteint.noteFixe).toBe(e.P);
        });

        // Dénotation : la note saisie et les cibles confirmées ; l'élève à qui une cible manque a une note gardée sous sa note saisie.
        const den = parIdentifiant(lu.resultats['601-101-MQ / ' + DENOTATION.id]);
        das.forEach((da) => {
            const saisie = app.GC_DEMO.eleves[da].saisieDenotation;
            const j = den[versFichier[da]].jugement.valeur;
            expect(j.saisi).toBe(!!saisie);
            if (saisie) { expect(j.noteSaisie).toBe(saisie.noteFinale); expect(j.ciblesAtteintes).toEqual(saisie.ciblesAtteintes); }
        });
        const garde = den[versFichier[das[1]]];
        expect(garde.jugement.valeur.noteSaisie).toBe(74);
        expect(garde.P).toBeLessThan(60);

        // Critère 4 : une pratique qui ne peut rien lire du groupe rend « non constructible » AVEC sa cause, jamais un 0 muet.
        for (const cle of ['601-101-MQ / demo-cib-litt', '601-998-DM / demo-std-litt']) {
            const r = lu.resultats[cle];
            expect(r.ok, cle).toBe(true);
            expect(r.eleves.length).toBe(10);
            r.eleves.forEach((e) => {
                expect(e.noteConstructible, cle).toBe(false);
                expect(e.note.valeur).toBeNull();
                expect(String(e.note.cause || '').length, cle).toBeGreaterThan(10);
                expect(e.note.position.etat).toBe('sansRepere');
                expect(e.note.position.raison).toBe('note-non-constructible');
            });
        }
        // Une pratique que ni le fichier ni l'application ne connaissent : un refus motivé, aucun élève, aucune note.
        const inconnue = lu.resultats['601-101-MQ / pratique-qui-n-existe-pas'];
        expect(inconnue.ok).toBe(false);
        expect(inconnue.motif).toBe('pratique-introuvable');
        expect(inconnue.eleves).toEqual([]);
        expect(ailleurs.erreurs).toEqual([]);
        await ailleurs.contexte.close();
    });

    test('c\'est le fichier qui fait la note, pas le trimestre ouvert : mêmes identifiants de pratique, réglages différents', async ({ page, browser }) => {
        await entrerDansLaDemo(page);
        const { app, versFichier, texte } = await releverPuisFabriquer(page);
        // Le fichier est retouché : le seuil des spécifications passe de 70 à 95, et la première cible pèse 60 au lieu de 25.
        const retouche = JSON.parse(texte);
        retouche.bibliotheques.pratiques.find((p) => p.id === 'demo-spe-litt').configuration.typesTravaux.forEach((t) => { t.seuilAcceptable = 95; });
        Object.keys(retouche.groupes).forEach((d) => {
            const g = retouche.groupes[d];
            (g.demo_ensemblesCibles || []).forEach((ens) => { if (ens.id === 'ENSC_DEMO_STD') ens.cibles[0].poids = 60; });
        });
        const texteRetouche = JSON.stringify(retouche);
        const demandes = [['601-101-MQ', 'demo-spe-litt'], ['601-998-DM', null]];

        // Dans la démo OUVERTE (qui porte les mêmes pratiques, aux réglages d'origine), et pendant un lot de calculs
        // (le cache de lecture du lot garde ce que la démo a dit).
        const dansLaDemo = await page.evaluate(({ texteRetouche, demandes }) => {
            const document = JSON.parse(texteRetouche);
            const dossiers = RelectureCohorte.dossiers(document);
            demarrerCacheLecture();
            try {
                const avant = obtenirDonneesSelonMode('groupeEtudiants').map((e) => e.da);
                const resultats = {};
                demandes.forEach(([cours, pratique]) => {
                    resultats[cours] = RelectureCohorte.simulerCohorteDepuisCodexData(document, dossiers.find((d) => d.indexOf(cours) !== -1), pratique || undefined);
                });
                // Le cache du lot n'a rien pris du fichier : la démo relit ses propres élèves, par leur DA.
                const apres = obtenirDonneesSelonMode('groupeEtudiants').map((e) => e.da);
                return { resultats, memeCache: JSON.stringify(avant) === JSON.stringify(apres), das: apres };
            } finally { terminerCacheLecture(); }
        }, { texteRetouche, demandes });
        expect(dansLaDemo.memeCache).toBe(true);
        dansLaDemo.das.forEach((da) => expect(da).toMatch(/^(DEMO\d{3}|\d{7})$/));

        const ailleurs = await ouvrirAilleurs(browser, { trimestre: true });
        const lu = await relire(ailleurs.page, texteRetouche, demandes);

        const notes = (r) => Object.fromEntries(r.eleves.map((e) => [e.da, [e.P, e.noteConstructible]]));
        // La même lecture dans la démo ouverte et dans le trimestre vide.
        expect(notes(dansLaDemo.resultats['601-101-MQ'])).toEqual(notes(lu.resultats['601-101-MQ / demo-spe-litt']));
        expect(notes(dansLaDemo.resultats['601-998-DM'])).toEqual(notes(lu.resultats['601-998-DM / la sienne']));
        // Et ce n'est plus la note de l'application : le réglage retouché du fichier a bien été lu.
        const spe = notes(dansLaDemo.resultats['601-101-MQ']);
        const changeesSpe = Object.keys(app.GC_DEMO.eleves).filter((da) => spe[versFichier[da]][0] !== app.GC_DEMO.eleves[da].specifications.P);
        expect(changeesSpe.length).toBeGreaterThan(0);
        const cib = notes(dansLaDemo.resultats['601-998-DM']);
        const changeesCib = Object.keys(app.GC_DEMO_STD.eleves).filter((da) => cib[versFichier[da]][0] !== app.GC_DEMO_STD.eleves[da].propre.P);
        expect(changeesCib.length).toBeGreaterThan(0);
        await ailleurs.contexte.close();
    });

    test('lecture seule, même quand le calcul échoue ; et un document qui n\'en est pas un est refusé avec son motif', async ({ page, browser }) => {
        await entrerDansLaDemo(page);
        const { texte } = await releverPuisFabriquer(page);
        const ailleurs = await ouvrirAilleurs(browser, { trimestre: true });
        const r = await ailleurs.page.evaluate((texte) => {
            const document = JSON.parse(texte);
            const dossier = RelectureCohorte.dossiers(document)[0];
            const photo = () => JSON.stringify(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)]));
            const avant = photo();
            const sortie = {};
            // Le calcul casse en plein milieu : la source se rouvre quand même.
            const vrai = window.simulerIndices;
            window.simulerIndices = () => { throw new Error('panne du banc'); };
            try { RelectureCohorte.simulerCohorteDepuisCodexData(document, dossier); sortie.panne = 'aucune'; } catch (e) { sortie.panne = e.message; } finally { window.simulerIndices = vrai; }
            sortie.lectureRendue = db._lectureDetournee === null;
            sortie.contexteEfface = sourceFermeeActive() === false;
            // Des entrées qui ne sont pas un codex data, un groupe absent, un groupe sans élève.
            sortie.rien = RelectureCohorte.simulerCohorteDepuisCodexData(null, dossier).motif;
            sortie.sansGroupes = RelectureCohorte.simulerCohorteDepuisCodexData({ format: 'codex-data' }, dossier).motif;
            sortie.groupeAbsent = RelectureCohorte.simulerCohorteDepuisCodexData(document, 'h2099-cours-grZ').motif;
            const vide = JSON.parse(texte);
            Object.keys(vide.groupes[dossier]).forEach((k) => { if (/_groupeEtudiants$/.test(k)) vide.groupes[dossier][k] = []; });
            sortie.sansEleve = RelectureCohorte.simulerCohorteDepuisCodexData(vide, dossier).motif;
            sortie.stockageInchange = photo() === avant;
            // Hors de toute relecture, une lecture ordinaire lit bien le stockage.
            db.setSync('banc_relecture_temoin', { a: 1 });
            sortie.lectureOrdinaire = db.getSync('banc_relecture_temoin', null);
            db.removeSync('banc_relecture_temoin');
            return sortie;
        }, texte);
        expect(r.panne).toBe('panne du banc');
        expect(r.lectureRendue).toBe(true);
        expect(r.contexteEfface).toBe(true);
        expect(r.rien).toBe('document-illisible');
        expect(r.sansGroupes).toBe('document-illisible');
        expect(r.groupeAbsent).toBe('groupe-introuvable');
        expect(r.sansEleve).toBe('aucun-eleve');
        expect(r.stockageInchange).toBe(true);
        expect(r.lectureOrdinaire).toEqual({ a: 1 });
        await ailleurs.contexte.close();
    });

    // Grégoire, 28 déc. 2026 : « c'est l'utilisateur qui doit trancher sur l'échelle, pas Luciole ». Le groupe hybride de
    // la démo emploie plus d'une échelle et sa pratique n'en désigne aucune : sans désignation, la note n'est située
    // devant rien ; désignée par l'appelant, elle l'est devant CETTE échelle ; une seule échelle au fichier se prend d'office.
    test('l\'échelle qui situe la note : désignée par l\'utilisateur, sinon la seule du fichier, jamais déduite', async ({ page, browser }) => {
        await entrerDansLaDemo(page);
        const { texte } = await releverPuisFabriquer(page);
        const ailleurs = await ouvrirAilleurs(browser, { trimestre: true });
        const r = await ailleurs.page.evaluate((texte) => {
            const document = JSON.parse(texte);
            const dossier = RelectureCohorte.dossiers(document).find((d) => d.indexOf('601-101-MQ') !== -1);
            const positions = (res) => res.eleves.filter((e) => e.noteConstructible).map((e) => e.note.position);
            const sans = RelectureCohorte.simulerCohorteDepuisCodexData(document, dossier);
            const echelles = sans.echellesDuFichier;
            const parEchelle = {};
            echelles.forEach((e) => { parEchelle[e.id] = positions(RelectureCohorte.simulerCohorteDepuisCodexData(document, dossier, undefined, e.id)); });
            const inconnue = positions(RelectureCohorte.simulerCohorteDepuisCodexData(document, dossier, undefined, 'ECH-QUI-N-EXISTE-PAS'));
            // Le même fichier, réduit à UNE échelle : elle se prend d'office.
            const une = JSON.parse(texte);
            const gardee = une.bibliotheques.echelles[0];
            une.bibliotheques.echelles = [gardee];
            const seule = positions(RelectureCohorte.simulerCohorteDepuisCodexData(une, dossier));
            return { echelles, sans: positions(sans), notes: sans.eleves.map((e) => e.P), notesAvec: echelles.map((e) => RelectureCohorte.simulerCohorteDepuisCodexData(document, dossier, undefined, e.id).eleves.map((x) => x.P)), parEchelle, inconnue, seule, gardee: String(gardee.id) };
        }, texte);
        expect(r.echelles.length).toBeGreaterThan(1);
        expect(r.sans.length).toBeGreaterThan(0);
        r.sans.forEach((p) => { expect(p.etat).toBe('sansRepere'); expect(p.raison).toBe('echelle-non-designee'); expect(p.echelleId).toBeNull(); });
        r.echelles.forEach((e) => {
            expect(r.parEchelle[e.id].length).toBe(r.sans.length);
            r.parEchelle[e.id].forEach((p) => { expect(p.echelleId).toBe(e.id); expect(p.echelleChoisiePar).toBe('utilisateur'); });
        });
        // Désigner une échelle situe la note ; cela ne la change pas.
        r.notesAvec.forEach((notes) => expect(notes).toEqual(r.notes));
        r.inconnue.forEach((p) => { expect(p.etat).toBe('sansRepere'); expect(p.raison).toBe('echelle-introuvable'); });
        r.seule.forEach((p) => { expect(p.echelleId).toBe(r.gardee); expect(p.echelleChoisiePar).toBe('seule-echelle'); });
        expect(ailleurs.erreurs).toEqual([]);
        await ailleurs.contexte.close();
    });
});
