import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — les textes relus par Grégoire le 15 oct. 2026 (15 h 27), posés sur la consigne de Cowork
// (`plans de travail/CONSIGNE-LOT-2026-10-15-textes-relus.md`, source : `TEXTES-A-RELIRE-2026-10-15.md`).
// Chaque texte se lit là où il vit (bulles, glossaire, fenêtres, écran) ; les mots qui viennent d'une
// autre source (les paliers de présence) sont lus à cette source, jamais recopiés ici.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const HOVER = lire('js/accompagnement-contenu-hover.js');
const POPUP = lire('js/accompagnement-contenu-popup.js');
const TERME = lire('js/accompagnement-contenu-terme.js');
const WIZARD = lire('js/wizard-pratique-v2.js');
const INDEX = lire('index.html');

/** Le texte d'une bulle, par sa clé (guillemets simples, apostrophes typographiques ou échappées). */
const bulle = (cle) => {
    const m = HOVER.match(new RegExp(`'${cle}':\\s*\\n?\\s*'((?:[^'\\\\]|\\\\.)*)'`));
    expect(m, `la bulle ${cle} manque`).toBeTruthy();
    return m[1].replace(/\\'/g, "'");
};
/** Une entrée d'un catalogue d'objets, de sa clé à la suivante. */
const entree = (src, cle) => tranche(src, `'${cle}': {`, '\n    }', { longueurMin: 60 });
const MOTS = (() => {
    const q = lire('js/contexte-qualification.js');
    const mots = (nom) => [...q.match(new RegExp(`const ${nom} = \\[([^\\]]+)\\]`))[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
    return { presence: mots('MOTS_PRESENCE'), remise: mots('MOTS_REMISE') };
})();

// ↻ Lot « points i » (2 déc. 2026, décision 5 de Grégoire) : la fenêtre « Comprendre l'Exploration des pratiques » est
// découpée en deux infobulles (d'où viennent les données ; les maquettes) ; le reste tombe (« Construction de la note »,
// « Résultat – profils-types », le tiret « non constructible », « Ce que ces réglages changent »). Textes PROPOSÉS
// (plans de travail/TEXTES-2026-12-02-infobulles.md, n° 21 et 22). Break-test (3 déc. 2026) : attendu altéré → rouge.
describe('Bloc 1 — l\'aide de l\'Exploration, en deux infobulles', () => {
    it('le titre n\'a plus de bouton d\'aide ; la source des données et les maquettes portent chacune leur infobulle', () => {
        const comparateur = lire('js/comparateur-pratiques.js');
        expect(tranche(comparateur, 'function entete(titre) {', '\n    }')).not.toContain('btn-aide-contextuelle');
        expect(POPUP).not.toContain("'comparateur-pratiques'");
        expect(comparateur).toContain('<label class="comparateur-source-label" data-tooltip="expl-source">Source des données : ');
        expect(comparateur).toContain('<span class="exploration-tag-essai" data-tooltip="expl-maquette">maquette</span>');
        expect(comparateur.match(/data-tooltip="expl-maquette">Dériver une maquette<\/button>/g)).toHaveLength(2);
        for (const bout of ['des profils fictifs fabriqués à partir de ton échelle', 'ton groupe actif', 'comparer n’écrit rien']) {
            expect(bulle('expl-source'), bout).toContain(bout);
        }
        for (const bout of ['une copie d’essai d’une de tes pratiques', 'adopte-la ou jette-la', 'elle n’apparaît nulle part ailleurs']) {
            expect(bulle('expl-maquette'), bout).toContain(bout);
        }
    });

    it('les trois termes du glossaire, et ni « souche » ni « pratique aboutie »', () => {
        for (const [cle, terme] of [['comparateur-pratiques', 'Exploration des pratiques'], ['maquette-pratique', 'Maquette (de pratique)'], ['deriver-maquette', 'Dériver une maquette']]) {
            const e = entree(TERME, cle);
            expect(e).toContain(`terme: '${terme}'`);
            expect(e).toContain("categorie: 'Pratiques de notation'");
            // ↻ #1152, lot 3 (28 oct. 2026) : le libellé de js/config.js, « Exploration des pratiques » (consigne du lot 3, §2.1).
            // ↻ Lot 3 « Les pages sans doublons » (7 nov. 2026) : les renvois d'onglet passent au libellé court.
            expect(e).toContain("voir: 'Labo › Exploration'");
            expect(e, `${cle} : un mot du code`).not.toMatch(/souche|pratique aboutie/i);
        }
        expect(entree(TERME, 'maquette-pratique')).toContain('« dormant »');
        for (const cle of ['expl-source', 'expl-maquette']) expect(bulle(cle), cle).not.toMatch(/souche|pratique aboutie/i);
    });
});

describe('Bloc 2 — l\'aide de l\'import d\'un trimestre à l\'autre', () => {
    // Les bibliothèques en deux colonnes : leur section d'import est une configuration du composant.
    // ↻ #1156 (25 oct. 2026) : les productions et les pratiques passent en deux colonnes à leur tour.
    const EN_DONNEES = ['js/grilles.js', 'js/echelles.js', 'js/cartouches.js', 'js/productions-bibliotheque-ui.js', 'js/pratiques-gestion.js'];
    const BIBLIOTHEQUES = [
        ['js/grilles.js', 'importerToutGrillesTrimestreModal', 'grilles'],
        ['js/echelles.js', 'importerToutEchellesTrimestreModal', 'échelles'],
        ['js/cartouches.js', 'importerToutCartouchesTrimestreModal', 'cartouches'],
        ['js/productions-bibliotheque-ui.js', 'importerToutTrimestreModal', 'productions'],
        ['js/pratiques-gestion.js', 'importerToutPratiquesTrimestreModal', 'pratiques'],
    ];

    it('le terme « Trimestres séparés » remplace le namespacing', () => {
        expect(TERME).not.toContain('namespacing-prefixe-trimestre');
        expect(TERME).not.toMatch(/terme: 'Namespacing|sont préfixées par le trimestre actif/);
        const e = entree(TERME, 'trimestres-separes');
        expect(e).toContain("terme: 'Trimestres séparés'");
        expect(e).toContain("categorie: 'Réglages'");
        expect(e).toContain('l’original reste intact');
    });

    // ↻ Lot « points i » (2 déc. 2026) : la fenêtre « Importer depuis un autre trimestre » est devenue l'infobulle du repli
    // (`biblio-import-autre-trimestre`), posée par le composant pour les cinq bibliothèques ; plus de bouton d'aide. « (importée) »
    // n'y est plus. js/pratiques-gestion.js passe encore `aide:` au composant, qui ne le lit plus : le fichier était hors du
    // lot (session voisine). Texte PROPOSÉ (TEXTES-2026-12-02-infobulles.md, n° 20). Break-test (3 déc. 2026) : attendu altéré → rouge.
    it('l\'infobulle du repli « Importer depuis un autre trimestre », posée par le composant pour les cinq bibliothèques', () => {
        expect(POPUP).not.toContain("'import-autre-trimestre'");
        const texte = bulle('biblio-import-autre-trimestre');
        expect(texte).toContain('Importer crée une copie dans ton trimestre actif');
        expect(texte).toContain('le modèle d’origine reste intact');
        for (const f of EN_DONNEES) {
            expect(lire(f), f).toMatch(/importAutreTrimestre: \{\s*titre: 'Importer depuis un autre trimestre',/);
            if (f !== 'js/pratiques-gestion.js') expect(lire(f), f).not.toContain("aide: 'import-autre-trimestre'");
        }
        const composant = lire('js/bibliotheque-ui.js');
        expect(composant).toContain(`'<summary class="biblio2-repli-titre" data-tooltip="biblio-import-autre-trimestre">' + echapperHtml(o.titre) + '</summary>'`);
        expect(composant).not.toContain('o.aide');
    });

    // ↻ #479 (1.296) : les échelles quittent cette liste. Leur import copie désormais dans le trimestre actif,
    // comme celui des grilles, et leur bulle le dit (texte PROPOSÉ le 23 déc. 2026, à valider par Grégoire).
    const DANS_LA_BIBLIOTHEQUE = ['productions'];
    it('chaque « Tout importer » porte sa bulle, avec le nom de sa bibliothèque', () => {
        for (const [f, action, nom] of BIBLIOTHEQUES) {
            // #1154, #1155 : les fenêtres en deux colonnes passent l'action et la bulle en données au composant,
            // qui écrit « Tout importer ».
            const m = EN_DONNEES.includes(f)
                ? lire(f).match(new RegExp(`actionTout: '${action}',\\s*tooltipTout: '([\\w-]+)'`))
                : lire(f).match(new RegExp(`data-action="${action}"[^>]*data-tooltip="([\\w-]+)">Tout importer`));
            expect(m, f).toBeTruthy();
            const texte = bulle(m[1]);
            // ↻ Texte corrigé par Grégoire le 25 oct. 2026 (#1156, consigne du lot 3, § 3.2) : les échelles et
            // les productions s'importent dans la bibliothèque, et leur bulle le dit, mot pour mot. Les trois
            // autres disent vrai : elles gardent « dans ton trimestre actif ».
            // BREAK-TEST (25 oct.) : « ta bibliothèque » remis en « ton trimestre actif » pour les productions → ROUGE.
            const lieu = DANS_LA_BIBLIOTHEQUE.includes(nom) ? 'ta bibliothèque' : 'ton trimestre actif';
            expect(texte).toContain(`Copie toutes les ${nom} de ce trimestre dans ${lieu}`);
            if (DANS_LA_BIBLIOTHEQUE.includes(nom)) {
                expect(texte).toBe(`Copie toutes les ${nom} de ce trimestre dans ta bibliothèque. Les originales restent intactes.`);
            }
            expect(texte).toContain('restent intactes');
        }
        expect(bulle('import-trimestre-tout-grilles')).toContain('avec leurs rétroactions');
        expect(bulle('import-trimestre-tout-pratiques')).toContain('Vérifie ensuite leur échelle et leur grille.');
    });
});

describe('Bloc 3 — les bulles de l\'assistant de pratique', () => {
    const liste = (() => {
        const m = WIZARD.match(/const ETAPES_AVEC_INFOBULLE = \[([^\]]+)\]/);
        expect(m).toBeTruthy();
        return [...m[1].matchAll(/'([\w-]+)'/g)].map((x) => x[1]);
    })();

    // ↻ 4 déc. 2026 (l'assistant repensé) : onze → neuf. « Approche d'évaluation » et l'écran des productions retenues
    // sont partis, leurs bulles avec eux.
    it('neuf étapes, chacune avec sa bulle au catalogue, et aucune bulle orpheline', () => {
        expect(liste).toHaveLength(9);
        for (const id of liste) {
            expect(WIZARD, `l'étape ${id} n'existe plus`).toContain(`id: '${id}',`);
            bulle('wizard-etape-' + id);
        }
        const auCatalogue = [...HOVER.matchAll(/'wizard-etape-([\w-]+)':/g)].map((m) => m[1]);
        expect(auCatalogue.sort()).toEqual([...liste].sort());
    });

    it('le titre de l\'étape porte la bulle, et la perd sur une étape sans bulle', () => {
        const affichage = tranche(WIZARD, 'function afficherEtapeWizardV2(etapeId) {', 'mettreAJourProgression();');
        expect(affichage).toContain("titreEl.setAttribute('data-tooltip', 'wizard-etape-' + etapeId)");
        expect(affichage).toContain("titreEl.removeAttribute('data-tooltip')");
    });

    it('« Approche d\'évaluation » est partie avec sa bulle (4 déc. 2026) ; la phrase d\'avant Cowork ne revient pas', () => {
        expect(HOVER).not.toContain('wizard-etape-approche-evaluation');
        expect(HOVER).not.toContain('wizard-etape-config-portfolio');
        expect(HOVER).not.toContain('pas la moyenne de tous les essais');
        expect(WIZARD.length).toBeGreaterThan(50000);
        expect(WIZARD).not.toContain("id: 'approche-evaluation',");
    });
});

describe('Blocs 6, 7, 8 — le profil et le réglage décrivent, ils ne prescrivent pas', () => {
    it('6c : la ligne des équipes, telle quelle', () => {
        expect(lire('js/equipes.js')).toContain('`Au plus une personne de plus par équipe : il en reste trop, une équipe sera de ${reste}.`');
    });

    it('6b : aucun chiffre de repère dans les bulles du dégradé', () => {
        expect(HOVER).not.toMatch(/'tdb-zones-couleur':/);
        expect(bulle('tdb-observer')).not.toMatch(/\d/);
    });

    it('7 : les recommandations de la carte « Contexte d\'apprentissage » parlent au conditionnel', () => {
        const q = lire('js/contexte-qualification.js');
        const recos = [...q.matchAll(/recommandation: '((?:[^'\\]|\\.)*)'/g)].map((m) => m[1]);
        expect(recos).toHaveLength(4);
        for (const r of recos) {
            expect(r).toMatch(/^À la lumière de ces données, /);
            expect(r).toMatch(/pourrai(en)?t/);
            expect(r).not.toMatch(/recommandée?s?|requise?|immédiate|[Mm]aintenir|doit|fragile|critique/);
        }
    });

    it('7 bis : la carte Mobilisation n\'affiche plus la décomposition M = (A + C) / 2 (« c\'est abandonné »)', () => {
        const carte = tranche(lire('js/profil-etudiant-sections-affichage.js'), 'function genererSectionMobilisation(da) {', '\nfunction ');
        expect(carte).not.toContain("Décomposition de l'indice M\n");
        expect(carte).not.toMatch(/M = \(A \+ C\) \/ 2 = \(\$\{indices\.A\}/);
    });

    it('7 ter : ni l\'indicateur « Mobilisation (M) », ni l\'indice M lui-même (verdict de Cowork de 16 h 02)', () => {
        const carte = tranche(lire('js/profil-etudiant-sections-affichage.js'), 'function genererSectionMobilisation(da) {', '\nfunction ');
        expect(carte).not.toContain('<span class="profil-indicateur-label">Mobilisation (M)</span>');
        expect(carte).not.toContain('${indices.M}');
        const retour = tranche(lire('js/indices.js'), '        A: (A === null) ? null : Math.round(Math.round(A * 100 * 1e6) / 1e6),', '\n    };');
        expect(retour, 'calculerTousLesIndices rend de nouveau M').not.toMatch(/\bM:/);
        // Les branches de la prose lisent A et C, pas M : `interpreterMobilisation` reste, et a d'autres lecteurs.
        expect(carte).toContain('interpreterMobilisation(A, C)');
    });

    it('8 : le réglage des seuils prend les mots de la table, lus à leur source', () => {
        const reglage = tranche(INDEX, '<label for="v2-seuil-fragile"', '<!-- ╔', { longueurMin: 200 });
        // Les trois champs fixent le bas des paliers 2, 1 et 0 (70, 80, 85 par défaut).
        expect(reglage).toContain(`>« ${MOTS.presence[2]} » à partir de</label>`);
        expect(reglage).toContain(`>« ${MOTS.presence[1]} » à partir de</label>`);
        expect(reglage).toContain(`>« ${MOTS.presence[0]} » à partir de</label>`);
        expect(reglage).not.toMatch(/Fragile si|Acceptable si|Bon si/);
        expect(bulle('depist-seuil-fragile')).toContain(`« ${MOTS.remise[2]} »`);
        expect(bulle('depist-seuil-acceptable')).toContain(`« ${MOTS.remise[1]} »`);
        expect(bulle('depist-seuil-bon')).toContain(`« ${MOTS.remise[0]} »`);
        for (const cle of ['depist-seuil-fragile', 'depist-seuil-acceptable', 'depist-seuil-bon']) {
            expect(bulle(cle), cle).not.toMatch(/Nécessite|préoccupante|satisfaisante|À surveiller/);
        }
    });
});

describe('Bloc 9 — les deux étapes vides ont quitté l\'assistant, leurs valeurs restent', () => {
    it('ni « Nombre d\'évaluations » ni « Tes seuils personnels », ni une route vers elles', () => {
        expect(WIZARD).not.toMatch(/id: 'nb-evaluations'|id: 'seuils-personnels'/);
        expect(WIZARD).not.toMatch(/=> 'nb-evaluations'|=> 'seuils-personnels'|return 'nb-evaluations'|'seuils-personnels';/);
        expect(WIZARD).not.toMatch(/seuilVaBien|seuilDifficulte|seuilGrandeDifficulte|r\.nbEvaluationsPrevues/);
    });

    it('une pratique rouverte garde ses seuils et son nombre d\'évaluations (rien n\'est effacé)', () => {
        const champs = WIZARD.match(/const CHAMPS_EDITES_PAR_L_ASSISTANT = \[([^\]]+)\]/)[1];
        expect(champs).not.toMatch(/'seuils'|'nbEvaluationsPrevues'/);
    });
});
