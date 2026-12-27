import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// #1082, lot C de la 1.300 (24 déc. 2026) — trois écarts de « Préparer » où un geste défaisait
// un travail sans le dire. Chacun a été vu ROUGE avant son correctif.
//
//  5.77 · le choix « Jeton de reprise » du sélecteur commun remettait à vide la production
//         réglée à la main sur un fichier (« Production de ce fichier ») ; l'écran promet,
//         sous ce sélecteur, que le commun « ne l'écrasera pas ».
//  5.69 · le jeton de reprise était offert pour un nouveau fichier SANS élève, reconnu par
//         « même nom, même taille » face à une copie rattachée.
//  5.70 · le balayage d'après import se taisait quand un jeton était refusé (jetons épuisés,
//         maximum par production) : la reprise entrait sans jeton, sans un mot.

// ─────────────────────────────────────────────────────────────────────────────
// 5.77
// ─────────────────────────────────────────────────────────────────────────────

describe('#1082 · 5.77 · le mode « Jeton de reprise » du lot respecte les choix faits fichier par fichier', () => {
    let queue;
    let win;

    const fichier = (id) => ({
        id, etudiantDA: 'DA-' + id, productionId: '', productionIdParLea: false,
        estReprise: false, parseLea: {}, pipelineStatut: 'pret'
    });

    beforeEach(() => {
        queue = [fichier('F1'), fichier('F2'), fichier('F3')];
        const travauxImport = {
            obtenirFileDAttente: () => queue,
            setProductionGlobale: () => {},
            getProductionGlobale: () => '',
            trouverEtudiantParDA: () => null,
            indicesDeLaCopie: (i) => [i],
            ecrireSurLaCopie: (i, champs) => { Object.assign(queue[i], champs); return [i]; },
            persisterFileDAttente: () => {}
        };
        win = chargerScript('js/travaux-ui.js', {
            travauxImport,
            travauxStockage: { obtenirThumbnailSync: () => null, formaterTaille: () => '' },
            obtenirDonneesSelonMode: () => [],
            echapperHtml: (s) => String(s),
            setTimeout: () => 0,
            clearTimeout: () => {}
        }, { addEventListener: () => {}, removeEventListener: () => {} });
    });

    it('une production réglée à la main sur un fichier survit au choix « Jeton de reprise » du lot', () => {
        win.travauxUI.changerProductionPipeline(1, 'PROD-SPECIALE');
        win.travauxUI.associerProductionGlobale('__jeton_reprise__');

        expect(queue[1].productionId).toBe('PROD-SPECIALE');
        expect(queue[1].estReprise).toBe(false);
        // Témoin : les autres fichiers passent bien en reprise, production à choisir.
        expect(queue[0]).toMatchObject({ estReprise: true, productionId: '' });
        expect(queue[2]).toMatchObject({ estReprise: true, productionId: '' });
    });

    it('la production visée par le jeton du lot ne s\'écrit pas sur le fichier réglé à la main', () => {
        win.travauxUI.changerProductionPipeline(1, 'PROD-SPECIALE');
        win.travauxUI.associerProductionGlobale('__jeton_reprise__');
        win.travauxUI.associerJetonProduction('PROD-REPRISE');

        expect(queue.map(f => f.productionId)).toEqual(['PROD-REPRISE', 'PROD-SPECIALE', 'PROD-REPRISE']);
    });

    it('un jeton choisi sur un fichier précis, avec sa production, survit au sélecteur commun', () => {
        win.travauxUI.changerProductionPipeline(0, '__jeton_reprise__');
        win.travauxUI.changerJetonProductionPipeline(0, 'PROD-A');

        // Le lot reçoit la même production que celle que vise le jeton : le fichier reste une reprise.
        win.travauxUI.associerProductionGlobale('PROD-A');
        expect(queue[0]).toMatchObject({ estReprise: true, productionId: 'PROD-A' });
        expect(queue[1]).toMatchObject({ estReprise: false, productionId: 'PROD-A' });

        // Puis le lot passe en mode jeton, pour une autre production : la sienne ne bouge pas.
        win.travauxUI.associerProductionGlobale('__jeton_reprise__');
        win.travauxUI.associerJetonProduction('PROD-B');
        expect(queue[0]).toMatchObject({ estReprise: true, productionId: 'PROD-A' });
        expect(queue[1]).toMatchObject({ estReprise: true, productionId: 'PROD-B' });
    });

    it('revenir à « — » sur le fichier rend la main au sélecteur commun (comme #313)', () => {
        win.travauxUI.changerProductionPipeline(0, '__jeton_reprise__');
        win.travauxUI.changerProductionPipeline(0, '');
        win.travauxUI.associerProductionGlobale('__jeton_reprise__');

        expect(queue[0]).toMatchObject({ estReprise: true, productionId: '' });
    });

    it('sans réglage à la main, tout le lot passe en reprise (comportement intact)', () => {
        queue[2].productionId = 'PROD-LEA';
        queue[2].productionIdParLea = true;
        win.travauxUI.associerProductionGlobale('__jeton_reprise__');

        expect(queue.every(f => f.estReprise && f.productionId === '')).toBe(true);
        expect(queue[2].productionIdParLea).toBe(false);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5.69 et 5.70
// ─────────────────────────────────────────────────────────────────────────────

const DA = '3333333';
const PRODUCTION = 'PROD_ARTEFACT_6';

function monter({ evaluations = [], fichiers = [], refuser = () => false } = {}) {
    const actifs = fichiers.map(f => Object.assign({}, f));
    const notifs = [];
    let evals = evaluations.map(e => Object.assign({}, e));
    const noms = { '3333333': { prenom: 'Zoé', nom: 'Lavoie' }, '4444444': { prenom: 'Malik', nom: 'Tremblay' } };

    const win = chargerScript('js/travaux-ui.js', {
        db: { getSync: (k, d) => d, setSync: () => {} },
        cle: (k) => k,
        obtenirDonneesSelonMode: (k) => (k === 'evaluationsSauvegardees' ? evals : []),
        sauvegarderDonneesSelonMode: () => true,
        notifications: {
            succes: (t, m) => notifs.push({ type: 'succes', t, m }),
            erreur: (t, m) => notifs.push({ type: 'erreur', t, m }),
            info: (t, m) => notifs.push({ type: 'info', t, m }),
            avertissement: (t, m) => notifs.push({ type: 'avertissement', t, m })
        },
        echapperHtml: (s) => String(s),
        travauxStockage: {
            obtenirFichiersGroupeActif: () => actifs,
            obtenirFichiersTravaux: () => actifs,
            obtenirFichiersEtudiant: (da) => actifs.filter(f => f.etudiantDA === da),
            mettreAJourFichier: (id, modifs) => { Object.assign(actifs.find(x => x.id === id), modifs); return true; }
        },
        anonymiserNom: () => null,
        travauxImport: { trouverEtudiantParDA: (da) => noms[da] || null },
        obtenirConfigJetons: () => ({ actif: true, reprise: { nombre: 2, maxParProduction: 1, archiverOriginale: true } }),
        verifierDisponibiliteJeton: () => true,
        // `silencieux` : comme le vrai, un refus rend `null` sans un mot.
        appliquerJetonReprise: (evaluationId) => {
            const originale = evals.find(e => e.id === evaluationId);
            if (!originale || refuser(originale)) return null;
            const nouvelle = {
                id: 'EVAL_REPRISE_' + originale.etudiantDA, etudiantDA: originale.etudiantDA,
                productionId: originale.productionId, repriseDeId: originale.id, jetonRepriseApplique: true
            };
            originale.remplaceeParId = nouvelle.id;
            evals = evals.concat([nouvelle]);
            return nouvelle;
        }
    }, { addEventListener: () => {}, removeEventListener: () => {} });

    return { win, notifs, actifs };
}

describe('#1082 · 5.69 · le jeton de reprise n\'est jamais offert pour un fichier sans élève', () => {
    const { win } = monter();
    const existant = { id: 'F_EXISTANT', etudiantDA: DA, productionId: PRODUCTION, nomFichier: 'IMG_0412.jpg' };

    it('même élève, même production : le doublon peut être une reprise (témoin)', () => {
        expect(win.travauxUI._doublonPeutEtreUneReprise({
            fichierExistant: existant,
            fichierPrepare: { etudiantDA: DA, nomFichier: 'artefact6-v2.pdf' },
            productionId: PRODUCTION
        })).toBe(true);
    });

    it('nouveau fichier sans DA, reconnu par « même nom, même taille » : pas de jeton', () => {
        expect(win.travauxUI._doublonPeutEtreUneReprise({
            fichierExistant: existant,
            fichierPrepare: { etudiantDA: '', nomFichier: 'IMG_0412.jpg' },
            productionId: PRODUCTION,
            critere: 'nom-taille'
        })).toBe(false);
    });

    it('nouveau fichier avec élève mais sans production (« même nom, même taille ») : pas de jeton', () => {
        expect(win.travauxUI._doublonPeutEtreUneReprise({
            fichierExistant: existant,
            fichierPrepare: { etudiantDA: DA, nomFichier: 'IMG_0412.jpg' },
            productionId: '',
            critere: 'nom-taille'
        })).toBe(false);
    });

    it('la fenêtre de doublon décide du bouton par cette garde, plus par l\'élève de l\'existant', async () => {
        const { readFileSync } = await import('node:fs');
        const source = readFileSync(new URL('../../js/travaux-ui.js', import.meta.url), 'utf8');
        expect(source).toContain('if (jetonsActifs && _doublonPeutEtreUneReprise(d)) {');
        expect(source).not.toContain('if (jetonsActifs && d.fichierExistant.etudiantDA) {');
    });
});

describe('#1082 · 5.70 · le balayage d\'après import dit qu\'un jeton a été refusé', () => {
    const originale = (da) => ({ id: 'EVAL_' + da, etudiantDA: da, productionId: PRODUCTION, noteFinale: 70, dateEvaluation: '2026-11-01T10:00:00.000Z' });
    const copie = (da) => ({ id: 'F_ORIG_' + da, etudiantDA: da, productionId: PRODUCTION, nomFichier: 'a6.pdf', dateImport: '2026-10-30T10:00:00.000Z' });
    const reprise = (da) => ({ id: 'F_REPRISE_' + da, etudiantDA: da, productionId: PRODUCTION, nomFichier: 'a6-reprise.pdf', estReprise: true, evaluationId: '', dateImport: '2026-11-10T10:00:00.000Z' });

    it('jeton refusé : la reprise reste importée, sans jeton, et un avis nomme l\'élève', async () => {
        const { win, notifs, actifs } = monter({
            evaluations: [originale(DA)],
            fichiers: [copie(DA), reprise(DA)],
            refuser: () => true
        });

        const bilan = await win.travauxUI._appliquerJetonsReprisePostImport();

        expect(bilan.jetons).toBe(0);
        expect(bilan.refuses).toEqual(['Zoé Lavoie']);
        expect(actifs.find(f => f.id === 'F_REPRISE_' + DA)).toMatchObject({ estReprise: true, evaluationId: '' });
        const avis = notifs.filter(n => n.type === 'erreur');
        expect(avis).toHaveLength(1);
        expect(avis[0].t).toBe('Jeton non appliqué');
        expect(avis[0].m).toBe('Le fichier de Zoé Lavoie est importé comme reprise, mais aucun jeton n’a été consommé '
            + '(jetons épuisés ou maximum de reprises atteint pour cette production). À vérifier dans la liste des évaluations.');
    });

    it('deux refus dans le lot : un seul avis, au pluriel', async () => {
        const { win, notifs } = monter({
            evaluations: [originale(DA), originale('4444444')],
            fichiers: [copie(DA), reprise(DA), copie('4444444'), reprise('4444444')],
            refuser: () => true
        });

        await win.travauxUI._appliquerJetonsReprisePostImport();

        const avis = notifs.filter(n => n.type === 'erreur');
        expect(avis).toHaveLength(1);
        expect(avis[0].m.startsWith('Les fichiers de Zoé Lavoie, Malik Tremblay sont importés comme reprises, mais aucun jeton')).toBe(true);
    });

    it('un refus et un jeton accordé dans le même lot : chacun est compté de son côté', async () => {
        const { win, notifs } = monter({
            evaluations: [originale(DA), originale('4444444')],
            fichiers: [copie(DA), reprise(DA), copie('4444444'), reprise('4444444')],
            refuser: (e) => e.etudiantDA === DA
        });

        const bilan = await win.travauxUI._appliquerJetonsReprisePostImport();

        expect(bilan.jetons).toBe(1);
        expect(bilan.refuses).toEqual(['Zoé Lavoie']);
        expect(notifs.filter(n => n.type === 'erreur')).toHaveLength(1);
    });

    it('aucun refus : aucun avis rouge (témoin négatif)', async () => {
        const { win, notifs } = monter({ evaluations: [originale(DA)], fichiers: [copie(DA), reprise(DA)] });

        const bilan = await win.travauxUI._appliquerJetonsReprisePostImport();

        expect(bilan.jetons).toBe(1);
        expect(bilan.refuses).toEqual([]);
        expect(notifs.filter(n => n.type === 'erreur')).toEqual([]);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// Les mots (5.18, 5.85) : lus dans la source, là où ils sont écrits.
// ─────────────────────────────────────────────────────────────────────────────

describe('#1082 · les mots du lot', () => {
    const lire = async (chemin) => (await import('node:fs')).readFileSync(new URL('../../' + chemin, import.meta.url), 'utf8');

    it('5.18 · l\'infobulle du filtre Statut s\'accorde au féminin', async () => {
        const source = await lire('js/accompagnement-contenu-hover.js');
        expect(source).toContain('Filtre par statut de progression : non reçue, reçue, importée, annotée, évaluée, non verrouillée (ne compte pas encore dans la note)');
        expect(source).not.toContain('non reçu, reçu, importé, annoté, évalué,');
    });

    it('5.85 · le texte sous « Configurer le stockage sur disque » dit que c\'est un réglage de sécurité', async () => {
        const source = await lire('js/travaux-ui.js');
        expect(source).toContain('Par sécurité, l\\\'accès au dossier sera redemandé à chaque démarrage. Pour le mémoriser : ');
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5.23 et 5.49 — propositions validées par Grégoire le 24 déc. 2026.
// ─────────────────────────────────────────────────────────────────────────────

function chargerListe(fichiers, productions) {
    return chargerScript('js/liste-evaluations.js', {
        db: { get: async () => null, getSync: (k, d) => (d !== undefined ? d : null), set: async () => {}, setSync: () => {}, removeSync: () => {} },
        cle: (k) => 'test_' + k,
        echapperHtml: (t) => (t == null ? '' : String(t)),
        obtenirLibelleStatut: (s) => 'Statut ' + s,
        obtenirDonneesSelonMode: (quoi) => (quoi === 'productions' ? productions : []),
        obtenirNomCartouche: () => '-',
        obtenirNoteAffichee: () => '-',
        notifications: { succes() {}, erreur() {}, info() {}, warning() {} },
        travauxStockage: {
            obtenirFichiersTravaux: () => fichiers,
            obtenirFichiersGroupeActif: () => fichiers,
            obtenirAnnotationFichier: () => null
        },
        travauxResolution: {
            trouverFichierPourEvaluation: ({ etudiantDA, productionId }) =>
                fichiers.find(f => f.etudiantDA === etudiantDA && f.productionId === productionId) || null
        },
        annotationContientDuContenu: () => false
    });
}

describe('#1082 · 5.23 · « Fichier sous … » ne s\'écrit qu\'une fois par élève', () => {
    const PRODUCTIONS = [
        ...Array.from({ length: 4 }, (_, i) => ({ id: 'p_art' + (i + 1), titre: 'Artefact ' + (i + 1), type: 'artefact' })),
        { id: 'p_folio', titre: 'Portfolio de fin de session', type: 'portfolio' }
    ];
    const YANN = { da: '9000058', nom: 'Exemple', prenom: 'Yann', groupe: '00007' };
    const LOU = { da: '9000200', nom: 'Postiche', prenom: 'Lou', groupe: '00007' };
    const SOUS_LE_PORTFOLIO = (da, id) => ({ id, etudiantDA: da, productionId: 'p_folio' });

    function lignes(fichiers, etudiants) {
        const win = chargerListe(fichiers, PRODUCTIONS);
        const l = win._construireLignesEvaluations([], PRODUCTIONS, etudiants);
        return { win, lignes: l };
    }
    const affichees = (l) => l.filter(x => x.fichierAutreProduction && x.mentionFichierSousAffichee !== false);

    it('un fichier sous le portfolio : la mention existe sur quatre lignes, une seule s\'affiche, la première', () => {
        const { win, lignes: l } = lignes([SOUS_LE_PORTFOLIO(YANN.da, 'ft1')], [YANN]);
        expect(l.filter(x => x.fichierAutreProduction)).toHaveLength(4);   // la règle de #605 ne bouge pas

        win._marquerUneMentionFichierSousParEleve(l);

        expect(affichees(l)).toHaveLength(1);
        expect(affichees(l)[0].productionId).toBe('p_art1');
    });

    it('deux élèves : une mention chacun', () => {
        const { win, lignes: l } = lignes([SOUS_LE_PORTFOLIO(YANN.da, 'ft1'), SOUS_LE_PORTFOLIO(LOU.da, 'ft2')], [YANN, LOU]);
        win._marquerUneMentionFichierSousParEleve(l);
        expect(affichees(l).map(x => x.da)).toEqual([YANN.da, LOU.da]);
    });

    it('la mention suit le filtre : c\'est la première ligne AFFICHÉE qui la porte', () => {
        const { win, lignes: l } = lignes([SOUS_LE_PORTFOLIO(YANN.da, 'ft1')], [YANN]);
        win._marquerUneMentionFichierSousParEleve(l);
        const filtrees = l.filter(x => x.productionId === 'p_art3');
        win._marquerUneMentionFichierSousParEleve(filtrees);
        expect(affichees(filtrees)).toHaveLength(1);
    });

    it('la ligne dessinée : la mention paraît sur la première, pas sur les suivantes', () => {
        const { win, lignes: l } = lignes([SOUS_LE_PORTFOLIO(YANN.da, 'ft1')], [YANN]);
        win._marquerUneMentionFichierSousParEleve(l);
        const html = l.map(x => win._genererLigneHTML(x));
        expect(html.filter(h => h.includes('Fichier sous'))).toHaveLength(1);
        expect(html[0]).toContain('Fichier sous');
    });

    it('le tableau borne la mention avant de dessiner, et la ligne lit le drapeau', async () => {
        const source = (await import('node:fs')).readFileSync(new URL('../../js/liste-evaluations.js', import.meta.url), 'utf8');
        expect(source).toContain('marquerUneMentionFichierSousParEleve(lignesFiltrees);\n        corpsTableau.innerHTML = lignesFiltrees.map(');
        expect(source).toContain(': mentionFichierSousADire(ligne)');
    });
});

describe('#1082 · 5.49 · la question de la corbeille dit les fichiers qui restent', () => {
    const win = chargerListe([], []);
    const F = { id: 'F_REPRISE', etudiantDA: 'DA1', productionId: 'P1' };
    const STOCK = [
        { id: 'F_ORIGINAL', etudiantDA: 'DA1', productionId: 'P1' },
        { id: 'F_AUTRE_PROD', etudiantDA: 'DA1', productionId: 'P2' },
        { id: 'F_AUTRE_ELEVE', etudiantDA: 'DA2', productionId: 'P1' }
    ];

    it('compte les autres fichiers du même couple, pas le fichier lui-même ni ceux d\'ailleurs', () => {
        expect(win._compterAutresFichiersDuCouple(F, STOCK)).toBe(1);
        expect(win._compterAutresFichiersDuCouple(F, STOCK.concat([F]))).toBe(1);
        expect(win._compterAutresFichiersDuCouple({ id: 'X' }, STOCK)).toBe(0);   // fichier sans élève ni production
    });

    it('des évaluations partent et un autre fichier reste : la phrase, au singulier', () => {
        expect(win._phraseFichiersQuiRestent(2, 1)).toBe(' L\'autre fichier de cet·te étudiant·e pour cette production reste, sans évaluation.');
    });

    it('plusieurs fichiers restent : les mots validés', () => {
        expect(win._phraseFichiersQuiRestent(1, 2)).toBe(' Les autres fichiers de cet·te étudiant·e pour cette production restent, sans évaluation.');
    });

    it('témoins négatifs : aucune évaluation ne part, ou aucun autre fichier : rien de plus', () => {
        expect(win._phraseFichiersQuiRestent(0, 3)).toBe('');
        expect(win._phraseFichiersQuiRestent(2, 0)).toBe('');
    });

    it('la fenêtre « Supprimer définitivement ? » ajoute cette phrase à la portée', async () => {
        const source = (await import('node:fs')).readFileSync(new URL('../../js/liste-evaluations.js', import.meta.url), 'utf8');
        expect(source).toContain('compterAutresFichiersDuCouple(fichierCible, travauxStockage.obtenirFichiersTravaux())');
        expect(source).toContain("+ phraseFichiersQuiRestent(nbEvaluations, nbAutresFichiers);");
    });
});

describe('#1082 · 5.20, suite · les pastilles de la colonne Statut s\'accordent comme le filtre', () => {
    const fs = require('node:fs'), path = require('node:path');
    const lire = (f) => fs.readFileSync(path.resolve(__dirname, '../..', f), 'utf8');
    const MOTS = { 'non-recu': 'Non reçue', 'recu': 'Reçue', 'importe': 'Importée', 'annote': 'Annotée', 'evalue': 'Évaluée' };

    it('chaque statut de la Liste se dit au féminin', () => {
        const source = lire('js/liste-evaluations.js');
        const corps = source.match(/function obtenirLibelleStatut\(statut\) \{[\s\S]*?return libelles\[statut\]/)[0];
        const libelles = Object.fromEntries([...corps.matchAll(/'([a-z-]+)': '([^']+)'/g)].map(m => [m[1], m[2]]));
        expect(libelles).toMatchObject(MOTS);
    });

    it('le filtre et la pastille disent les mêmes mots', () => {
        const select = lire('index.html').match(/id="filtre-statut-eval"[\s\S]*?<\/select>/)[0];
        for (const mot of Object.values(MOTS)) expect(select).toContain('>' + mot + '<');
    });
});
