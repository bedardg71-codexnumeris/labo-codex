import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racineProjet = path.resolve(__dirname, '..', '..');

// GOLDEN MASTER — #319 Lot 1 (canonicalisation du vocabulaire interne du wizard).
//
// Contrat : à entrées égales, l'assistant produit le MÊME objet `pratique`
// sauvegardé avant et après la refonte. L'objet est déjà canonique à l'écriture
// (normaliserIdPratique au point de sauvegarde) — le Lot 1 retire la couche
// legacy INTERNE (deduireTypePratique renvoyait `pan-standards`, comparaisons,
// canonVersInterne), sans changer la sortie. Ce test fige cette sortie sur 4
// parcours (SOM, STD-objectifs, STD-artefacts, SPE) ; il doit rester vert
// pendant tout le Lot 1. Les golden ci-dessous ont été extraits du code
// pré-Lot-1 (objets déjà canoniques).
//
// Champ volatil `dateCreation` retiré avant comparaison ; `id` fixé via
// wizardState.pratiqueId pour neutraliser genererIdUnique.

let store = [];
const db = {
    getSync: (k, def) => {
        if (k === 'pratiquesConfigurables') return store;
        if (k === 'modalitesEvaluation') return {};
        return def !== undefined ? def : null;
    },
    setSync: (k, v) => { if (k === 'pratiquesConfigurables') store = v; }
};
// Réplique de la normalisation du registre (pratique-registre.js) : la couche
// défensive à l'écriture/lecture, CONSERVÉE par le plan.
const normMap = {
    'pan-standards': 'standards', 'pan-maitrise': 'standards',
    'pan-specifications': 'specifications', 'pan-denotation': 'denotation'
};
const globaux = {
    db, cle: (k) => k,
    notifications: { erreur: () => {}, succes: () => {} },
    normaliserIdPratique: (t) => normMap[t] || t,
    genererIdUnique: () => 'id-genere',
    // Rendu (a2) : wizardV2VoieRapide déclenche afficherEtapeWizardV2 → genererRadioCards.
    echapperHtml: (s) => String(s == null ? '' : s),
    // #898 (lot 34) : la branche d'adoption passe par la VRAIE question de pratiques-bibliotheque.js (chargé plus bas
    // dans le même sandbox). Renvoi par fermeture : un identifiant nu du wizard ne voit pas les exports d'un co-chargé.
    demanderEchelleAdoption: (...a) => win.demanderEchelleAdoption(...a),
    poserEchelleAdoption: (...a) => win.poserEchelleAdoption(...a),
    uiDialogues: { demanderChoix: async () => { throw new Error('aucune question attendue pour un modèle SPE'); } }
};
// SSOT #328 Lot 1 : le wizard écrit modalitesEvaluation via le module
// propriétaire — chargé d'abord dans le même sandbox (même db/cle mockés).
const win = chargerScript('js/pratiques/modalites-evaluation.js', globaux);
// 29 nov. 2026 (calcul hybride unique) : l'assistant règle les deux blocs d'une pratique d'après le modèle du calcul (registre).
{ const registre = chargerScript('js/pratiques/pratique-registre.js', {}, {}); win.lireModeleDeuxBlocs = registre.lireModeleDeuxBlocs; win.rangementPropreDeLaPratique = registre.rangementPropreDeLaPratique; }
chargerScript('js/wizard-pratique-v2.js', globaux, win);
chargerScript('js/pratiques-bibliotheque.js', globaux, win);

async function produire(pratiqueId, reponses) {
    store = [];
    win.wizardState.reponses = reponses;
    win.wizardState.pratiqueId = pratiqueId;
    win.wizardState.modeEdition = false;
    await win.creerPratiqueV2();
    const obj = store[0] ? { ...store[0] } : null;
    if (obj) delete obj.dateCreation;
    return obj;
}

// #900 / #935 (lot N6, 23 sept. 2026) — LE CONTRAT CHANGE, DÉLIBÉRÉMENT : l'assistant cesse d'écrire les champs
// qu'aucun lecteur ne lit (rang, moyenne du groupe, doublon `reglesSommatives`, `varianteCalcul`,
// `portfolio.hybride`) et écrit le seuil sous le nom que le moteur lit (`seuilAcceptable`). Chaque retrait est
// mesuré dans `sentinelle-lot-n6-reglages-sans-lecteur.test.js` ; le golden décrit la nouvelle sortie.
const GOLDEN = {
    SOM: {
        id: 'fixe-SOM', nom: 'Golden SOM', auteur: '', etablissement: '', description: '', discipline: '',
        type: 'sommative', variante: 'classique', pratiques: ['SOM'], dansBibliotheque: true,
        configuration: {},
        calcul_note: { methode: 'moyenne_ponderee' },   // bloc 9 (15 oct. 2026) : plus de nbEvaluationsPrevues
        // Jetons par défaut (décision de Grégoire, 29 oct. 2026) — LE CONTRAT CHANGE, DÉLIBÉRÉMENT : une pratique créée sans
        // réglage de jetons les refuse explicitement (sentinelle-jetons-par-defaut-2026-10-29, section D).
        jetons: { actif: false }
    },
    // #443 (10 août 2026) : le golden STD_obj est RETIRÉ AVEC la fonctionnalité.
    // Un golden décrit un parcours que l'application OFFRE ; le parcours « par
    // objectifs » n'existe plus (carte retirée du wizard, décision Grégoire).
    // ⚠ On ne l'a pas « mis à jour » sur ce que le code émet désormais : un
    // golden réaligné sur le code qu'il surveille ne surveille plus rien.
    STD_art: {
        id: 'fixe-STD_art', nom: 'Golden STD-art', auteur: '', etablissement: '', description: '', discipline: '',
        type: 'standards', variante: 'n-meilleurs', pratiques: ['STD'], dansBibliotheque: true,
        configuration: {
            approcheEvaluation: 'par-artefacts', echelleId: 'ech1', grilleId: 'gr1',
            portfolio: { nombreARetenir: 7, methodeSelection: 'meilleurs',
                minimumCompletion: 3 }
        },
        calcul_note: { methode: 'conversion_niveaux' },
        jetons: { actif: false }   // jetons par défaut (29 oct. 2026), comme SOM ; SPE porte sa réponse, rien d'autre
    },
    SPE: {
        id: 'fixe-SPE', nom: 'Golden SPE', auteur: '', etablissement: '', description: '', discipline: '',
        type: 'specifications', variante: 'bundles', pratiques: ['SPE'], dansBibliotheque: true,
        configuration: {
            seuilAcceptable: 100,
            modeleBundle: 'standard',
            // #1193 (14 déc. 2026, décision de Grégoire du 10 déc.) — LE CONTRAT CHANGE, DÉLIBÉRÉMENT : une pratique neuve
            // porte ses deux seuils, ceux de l'échelle ; ici aucune échelle n'en dit, ce sont les défauts du moteur.
            seuilReussite: 60,
            seuilExcellence: 80
        },
        calcul_note: { methode: 'specifications' },
        // ↻ 1.320 (1er janv. 2027) — LE CONTRAT CHANGE, DÉLIBÉRÉMENT : les jetons d'une pratique neuve par spécifications
        // s'écrivent dans le bloc plat, par l'écrivain de la démarche « Construire une note » (avant : `configuration.jetons`).
        jetons: { actif: true, nombreDelai: 3, nombreReprise: 2, delaiDuree: 3, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' }
    }
};

const REPONSES = {
    SOM: { calcNoteFinale: 'moyenne', reglesSommatives: [], nom: 'Golden SOM', nbEvaluationsPrevues: 6 },
    STD_art: { calcNoteFinale: 'niveaux', approcheEvaluation: 'par-artefacts', modeSelectionPortfolio: 'n_meilleurs',
        nbArtefactsSoumis: 12, nbArtefactsRetenus: 7, minAvantCalculFormatif: 3, utiliserPortfolio: true,
        reprisesPermises: 'limite', echelleId: 'ech1', grilleId: 'gr1', nom: 'Golden STD-art' },
    SPE: { calcNoteFinale: 'acceptable', seuilAcceptabilite: 100, utiliserJetons: true,
        nbJetonsDelai: 3, dureeDelaiJours: 3, nbJetonsReprise: 2, modeleBundle: 'standard', nom: 'Golden SPE' }
};

describe('Golden master #319 — objet pratique produit (invariant Lot 1)', () => {
    for (const cas of ['SOM', 'STD_art', 'SPE']) {
        it(`parcours ${cas} — objet sauvegardé identique au golden`, async () => {
            const obj = await produire('fixe-' + cas, REPONSES[cas]);
            expect(obj).toEqual(GOLDEN[cas]);
        });
    }

    it('le type sauvegardé est canonique pour les 3 parcours (jamais pan-*)', async () => {
        for (const cas of ['SOM', 'STD_art', 'SPE']) {
            const obj = await produire('fixe-' + cas, REPONSES[cas]);
            expect(obj.type).not.toMatch(/^pan-/);
        }
    });
});

describe('#319 Lot 1 — canonicalisation du vocabulaire interne', () => {
    it('deduireTypePratique renvoie le code canonique (plus pan-*)', () => {
        expect(win.deduireTypePratique({ calcNoteFinale: 'moyenne' }).type).toBe('sommative');
        expect(win.deduireTypePratique({ calcNoteFinale: 'niveaux', approcheEvaluation: 'par-artefacts' }).type).toBe('standards');
        expect(win.deduireTypePratique({ calcNoteFinale: 'acceptable' }).type).toBe('specifications');
    });

    it('le source du wizard ne contient plus de chaînes legacy pan-standards / pan-specifications', () => {
        const src = readFileSync(path.join(racineProjet, 'js/wizard-pratique-v2.js'), 'utf8');
        expect(src).not.toMatch(/'pan-standards'/);
        expect(src).not.toMatch(/'pan-specifications'/);
    });

    it('l\'étape morte mode-configuration est purgée (plus de champ modeConfig)', () => {
        const src = readFileSync(path.join(racineProjet, 'js/wizard-pratique-v2.js'), 'utf8');
        expect(src).not.toMatch(/'mode-configuration'/);
        expect(src).not.toMatch(/modeConfig/);
    });
});

// ─────────────────────────────────────────────────────────────────────────────
// #319 Lot 2 (a7) — Écran d'entrée à deux portes + adoption d'un modèle par CLONE.
// La reconstruction depuis les réponses PERDRAIT la config des gabarits (SPE :
// forfaits/typesTravaux). L'adoption clone donc le gabarit intégral.
// ─────────────────────────────────────────────────────────────────────────────

const GABARIT_SPE = {
    id: 'SPE-chimie-contrats', nom: 'Modèle Chimie', description: 'Notation par contrats',
    type: 'specifications', auteur: 'Gabarit Labo Codex', discipline: 'Chimie', estGabarit: true,
    pratiques: ['SPE'],
    configuration: {
        seuilAcceptable: 75,
        typesTravaux: [ { id: 1, nom: 'Prise de position' }, { id: 2, nom: 'Test' } ],
        forfaits: [ { id: 1, lettre: 'A', note: 90, travaux: { 1: 3, 2: 2 } } ]
    }
};

function adopter(pratiqueId, extra = {}) {
    return produire(pratiqueId, {
        _modeleAdopte: true,
        _gabaritSource: JSON.parse(JSON.stringify(GABARIT_SPE)),
        nom: 'Ma copie chimie', prenom: 'Greg', nomAuteur: 'L',
        ...extra
    });
}

describe('#319 Lot 2 (a7) — adoption d\'un modèle = clone fidèle', () => {
    it('préserve la configuration intégrale du gabarit (forfaits/typesTravaux)', async () => {
        const obj = await adopter('fixe-clone');
        expect(obj.configuration).toEqual(GABARIT_SPE.configuration);
        expect(obj.type).toBe('specifications');
        expect(obj.pratiques).toEqual(['SPE']);
    });

    it('attribue un nouvel id, le nom/auteur du récap, et entre en bibliothèque', async () => {
        const obj = await adopter('fixe-clone-2');
        expect(obj.id).toBe('fixe-clone-2'); // pratiqueId fixé par produire (sinon genererIdUnique)
        expect(obj.nom).toBe('Ma copie chimie');
        expect(obj.auteur).toBe('Greg L');
        expect(obj.dansBibliotheque).toBe(true);
    });

    it('le clone n\'est plus marqué comme gabarit/seed', async () => {
        const obj = await adopter('fixe-clone-3');
        expect(obj.estGabarit).toBeUndefined();
        expect(obj.dateAjoutBiblio).toBeUndefined();
    });

    it('conserve la discipline du gabarit si le récap ne la fournit pas', async () => {
        const obj = await adopter('fixe-clone-4');
        expect(obj.discipline).toBe('Chimie');
    });

    it('le clone n\'aliase pas le gabarit source (copie profonde)', async () => {
        const source = JSON.parse(JSON.stringify(GABARIT_SPE));
        const obj = await produire('fixe-clone-5', {
            _modeleAdopte: true, _gabaritSource: source, nom: 'X', prenom: 'A', nomAuteur: 'B'
        });
        obj.configuration.forfaits[0].note = 0; // mutation du clone
        expect(source.configuration.forfaits[0].note).toBe(90); // source intacte
    });
});

describe('#319 Lot 2 (a7) — navigation des deux portes', () => {
    // #1176 (port sur la 1.270, 10 déc. 2026) : le lot du 9 nov. posait la question « Une production non recevable » à l'adoption
    // d'un modèle. Le port ne la pose pas : un modèle saute toujours au récapitulatif (promesse du 21 nov. ; le parcours
    // « Évaluer une première production » en dépend). Question rendue à Grégoire (rapport du 10 déc.).
    it('porte « modèle » → choix-modele → récapitulatif', () => {
        expect(win.obtenirEtapeSuivante('entree-pratique', { porteEntree: 'modele' })).toBe('choix-modele');
        expect(win.obtenirEtapeSuivante('choix-modele', {})).toBe('recapitulatif');
        expect(win.obtenirEtapeSuivante('choix-modele', { porteEntree: 'modele', _modeleAdopte: true })).toBe('recapitulatif');
    });

    // 4 déc. 2026 (décisions de Grégoire du 29 nov.) : l'entrée a TROIS portes. « Décrire » mène à la question 1,
    // « Je sais ce que je veux » aux trois cartes de famille.
    it('porte « décrire » → la question 1 (construction-note)', () => {
        expect(win.obtenirEtapeSuivante('entree-pratique', { porteEntree: 'decrire' })).toBe('construction-note');
    });

    it('porte « je sais ce que je veux » → les trois cartes de famille', () => {
        expect(win.obtenirEtapeSuivante('entree-pratique', { porteEntree: 'famille' })).toBe('choix-famille');
        const champ = win.ETAPES_WIZARD['entree-pratique'].champs.find(c => c.id === 'porteEntree');
        expect(champ.options.map(o => o.value)).toEqual(['modele', 'famille', 'decrire']);
    });

    it('compteur d\'étapes de la porte « modèle » = 3 (entrée → choix → récap)', () => {
        win.wizardState.reponses = { porteEntree: 'modele' };
        win.wizardState.etapeInitiale = 'entree-pratique';
        expect(win.calculerNbEtapes()).toBe(3);
    });
});

describe('4 déc. 2026 · cliquet d\'absence — la voie rapide a quitté l\'assistant', () => {
    // Remplace le bloc « #319 Lot 2 (a2) — voie rapide ». La voie rapide (un lien sous la question 1, puis un écran
    // à quatre cartes) est devenue la porte « Je sais ce que je veux » de l'entrée : ses routes sont jugées par
    // `sentinelle-assistant-pratique-2026-12-04`. Même endroit du fichier, invariant inverse.
    it('ni l\'étape, ni son ouvreur, ni le lien-action ne reviennent', () => {
        expect(win.ETAPES_WIZARD['voie-rapide']).toBeUndefined();
        expect(win.ETAPES_WIZARD['calcul-note-finale']).toBeUndefined();
        expect(win.wizardV2VoieRapide).toBeUndefined();
        const src = readFileSync(path.join(racineProjet, 'js/wizard-pratique-v2.js'), 'utf8');
        expect(src.length).toBeGreaterThan(50000);
        expect(src).not.toMatch(/wizardV2VoieRapide|lien-action|genererLienAction/);
    });

    it('#343-T4b — compteur jamais « numéro > total » sur le chemin DEN (porte « je sais ce que je veux »)', () => {
        // L'invariant d'origine, sur le chemin d'aujourd'hui : config-denotation atteinte par les cartes de famille
        // (historique de trois écrans → numéro 4), alors que la projection depuis l'entrée s'arrête tôt faute de
        // `familleChoisie`. calculerProgression borne le total au numéro courant.
        win.wizardState.etapeInitiale = 'entree-pratique';
        win.wizardState.etapeActuelle = 'config-denotation';
        win.wizardState.historique = ['entree-pratique', 'choix-famille', 'choix-alternative'];
        win.wizardState.reponses = { porteEntree: 'famille' };
        expect(win.calculerNbEtapes()).toBeLessThan(4); // la projection seule diverge encore
        const { numActuel, numTotal } = win.calculerProgression();
        expect(numActuel).toBe(4);
        expect(numTotal).toBeGreaterThanOrEqual(numActuel); // invariant : jamais « 4/3 »
        win.wizardState.etapeActuelle = undefined;
        win.wizardState.historique = [];
        win.wizardState.reponses = {};
    });
});

describe('#903 · cliquet d\'absence — le déclaratif des reprises a quitté l\'assistant', () => {
    // Remplace le bloc « #319 Lot 3 (a3) — reprises configurables ». Le champ était écrit
    // (configuration.reprises, portfolio.reprisesPermises) et lu par AUCUN calcul : tranché
    // par Grégoire le 17 sept. 2026, retiré le 21. Même endroit du fichier, invariant inverse.
    // La réponse `reprisesPermises` reste dans REPONSES.STD_art EXPRÈS : elle prouve qu'une
    // réponse résiduelle n'est plus écrite. Ce que garde une pratique DÉJÀ enregistrée est
    // jugé par `sentinelle-903-909-…`.
    it('le helper champsReprises n\'existe plus, et aucune étape n\'offre le champ', () => {
        expect(win.champsReprises).toBeUndefined();
        for (const etape of Object.values(win.ETAPES_WIZARD)) {
            expect((etape.champs || []).some(c => c.id === 'reprisesPermises' || c.id === 'infoReprisesPedago')).toBe(false);
        }
    });

    it('une Sommative neuve n\'écrit pas configuration.reprises, même si la réponse traîne', async () => {
        const obj = await produire('fixe-rep-som', { ...REPONSES.SOM, reprisesPermises: 'limite' });
        expect(obj.configuration.reprises).toBeUndefined();
    });

    it('un portfolio neuf n\'écrit pas reprisesPermises, même si la réponse traîne', async () => {
        const obj = await produire('fixe-rep-art', { ...REPONSES.STD_art, reprisesPermises: 'non' });
        expect(obj.configuration.reprises).toBeUndefined();
        expect('reprisesPermises' in obj.configuration.portfolio).toBe(false);
    });

    it('rouvrir une pratique ne relit plus les reprises dans les réponses', () => {
        store = [{ id: 'r1', nom: 'X', type: 'sommative', configuration: { reprises: { permises: true, mode: 'limite' } } }];
        win.wizardState.reponses = {};
        win.chargerPratiqueExistante('r1');
        expect(win.wizardState.reponses.reprisesPermises).toBeUndefined();
    });
});

describe('#443 · cliquet d\'absence — la branche « par objectifs » ne revient pas', () => {
    // Remplace le bloc « #319 Lot 3 (a4) — garde-fou nombre d'objectifs » : ce
    // garde-fou vivait dans `config-objectifs-definition`, étape retirée le
    // 10 août avec l'approche qu'elle configurait (décision Grégoire, #443).
    // Le cliquet prend sa place — même endroit du fichier, invariant inverse.
    // 4 déc. 2026 : « Approche d'évaluation » (écran d'information à une carte pré-cochée) et « Configuration des
    // productions retenues » partent à leur tour — la règle se demande à « Quels résultats comptent dans la note ? »,
    // le nombre à retenir aux réglages, avec les mots de la fiche.
    for (const morte of ['config-objectifs-definition', 'mode-calcul-objectifs', 'config-mode-calcul', 'approche-evaluation', 'config-portfolio']) {
        it(`l'étape ${morte} est purgée`, () => {
            expect(win.ETAPES_WIZARD[morte]).toBeUndefined();
        });
    }

    it('une pratique qui retient des résultats passe des réglages à l\'échelle, sans écran d\'approche', () => {
        const r = { porteEntree: 'decrire', constructionNote: 'cumul', repriseOfferte: 'non', resultatsQuiComptent: 'meilleurs' };
        expect(win.obtenirEtapeSuivante('reglages-cumul', r)).toBe('echelle-performance');
    });
});

describe('#319 Lot 3 — a11 + purge config-reprises', () => {
    it('#903 : la carte Remplacement (a11) a quitté l\'assistant avec sa phrase', () => {
        const src = readFileSync(path.join(racineProjet, 'js/wizard-pratique-v2.js'), 'utf8');
        expect(src.length).toBeGreaterThan(50000);
        expect(src).not.toMatch(/reprise sans pénalité/);
    });
    it('l\'étape morte config-reprises est purgée', () => {
        expect(win.ETAPES_WIZARD['config-reprises']).toBeUndefined();
    });
});

// #1176 (9 nov. 2026, décision 5 de Grégoire du 8 nov.) — UNE NOUVELLE PRATIQUE DEMANDE CE QUE VAUT UNE COPIE NON RECEVABLE,
// sans réponse cochée d'avance ; la réponse devient sa règle (`configuration.sortCopieNonRecevable`). Rouvrir une pratique
// et ré-enregistrer sans toucher la réponse n'écrit rien qu'il n'y avait déjà (la lecture n'est pas une écriture).
describe('#1176 · l\'étape « Une production non recevable » : la réponse devient la règle de la pratique', () => {
    const registre = chargerScript('js/pratiques/pratique-registre.js', {}, {});
    async function avecRegistre(fn) {
        win.SORTS_COPIE_NON_RECEVABLE = registre.SORTS_COPIE_NON_RECEVABLE;
        win.sortCopieNonRecevableDeLaPratique = registre.sortCopieNonRecevableDeLaPratique;
        try { return await fn(); } finally { delete win.SORTS_COPIE_NON_RECEVABLE; delete win.sortCopieNonRecevableDeLaPratique; }
    }

    it('l\'étape : deux réponses, exigée, rien de coché d\'avance ; sautée en dénotation', () => {
        const etape = win.ETAPES_WIZARD['copie-non-recevable'];
        const champs = etape.getChampsDynamiques({ typePratique: 'sommative' });
        expect(champs[0]).toMatchObject({ id: 'sortCopieNonRecevable', type: 'radio-cards', required: true });
        expect(champs[0].options.map(o => o.value)).toEqual(['ecarter', 'zero']);
        // Le rendu ne coche une carte d'avance que par `default` (genererRadioCards, #443) : ni l'un ni l'autre ici.
        expect(champs[0]).not.toHaveProperty('default');
        expect(win.genererRadioCards(champs[0])).not.toMatch(/\bchecked\b/);
        expect(etape.condition({ typePratique: 'sommative' })).toBe(true);
        expect(etape.condition({ typePratique: 'denotation' })).toBe(false);
        expect(win.obtenirEtapeSuivante('grille-criteres', { typePratique: 'standards' })).toBe('copie-non-recevable');
        expect(win.obtenirEtapeSuivante('config-denotation', { typePratique: 'denotation' })).toBe('infos-base');
    });

    it('création : la réponse s\'écrit dans la configuration (sommative « l\'écarter », spécifications « lui mettre 0 »)', async () => {
        await avecRegistre(async () => {
            expect((await produire('n-som', { ...REPONSES.SOM, sortCopieNonRecevable: 'ecarter' })).configuration.sortCopieNonRecevable).toBe('ecarter');
            expect((await produire('n-spe', { ...REPONSES.SPE, sortCopieNonRecevable: 'zero' })).configuration.sortCopieNonRecevable).toBe('zero');
        });
    });

    it('un modèle adopté ne reçoit aucune règle écrite, même si une réponse traîne ; le gabarit source n\'est pas touché', async () => {
        await avecRegistre(async () => {
            const source = JSON.parse(JSON.stringify(GABARIT_SPE));
            const obj = await produire('n-modele', { _modeleAdopte: true, _gabaritSource: source, nom: 'X', prenom: 'A', nomAuteur: 'B', sortCopieNonRecevable: 'ecarter' });
            expect(obj.configuration).not.toHaveProperty('sortCopieNonRecevable');
            expect(source.configuration).not.toHaveProperty('sortCopieNonRecevable');
        });
    });

    it('rouvrir sans changer la réponse n\'écrit pas la lecture ; la changer l\'écrit ; une règle écrite se garde', async () => {
        await avecRegistre(async () => {
            const lu = (regle, ecrite) => ({ _sortCopieNonRecevableLu: { regle, ecrite }, sortCopieNonRecevable: regle });
            expect((await produire('r1', { ...REPONSES.SOM, ...lu('zero', false) })).configuration).not.toHaveProperty('sortCopieNonRecevable');
            expect((await produire('r2', { ...REPONSES.SOM, ...lu('zero', false), sortCopieNonRecevable: 'ecarter' })).configuration.sortCopieNonRecevable).toBe('ecarter');
            expect((await produire('r3', { ...REPONSES.SOM, ...lu('zero', true) })).configuration.sortCopieNonRecevable).toBe('zero');
            // La famille change à l'assistant (sommative lue « zero » → standards, qui lirait « ecarter ») : la réponse
            // montrée s'écrit (relecture du 9 nov.).
            expect((await produire('r4', { ...REPONSES.STD_art, ...lu('zero', false) })).configuration.sortCopieNonRecevable).toBe('zero');
        });
    });

    it('sans réponse (registre absent, ou dénotation), rien ne s\'écrit', async () => {
        expect((await produire('s1', { ...REPONSES.SOM, sortCopieNonRecevable: 'ecarter' })).configuration).not.toHaveProperty('sortCopieNonRecevable');
        await avecRegistre(async () => {
            const den = await produire('s2', { calcNoteFinale: 'jugement', ciblesDenotation: [{ id: 'c1', nom: 'Lire' }], nom: 'DEN', sortCopieNonRecevable: 'zero' });
            expect(den.configuration).not.toHaveProperty('sortCopieNonRecevable');
        });
    });
});
