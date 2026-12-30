import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE (30 décembre 2026) — TOUT CE QUI PRÉCÈDE LA NOTE FINALE EST « PROVISOIRE », DANS TOUTES LES FAMILLES.
//
// Principe de Grégoire (30 déc.) : la note finale est celle qu'on envoie en fin de trimestre ; tout ce qui précède est
// provisoire. Il remplace celui du 30 oct., qui réservait « note provisoire » aux pratiques alternatives et faisait dire
// « Note actuelle du cours » à la cumulative (#1207). Ce banc lit les mots à l'écran (les chaînes et les gabarits de js/,
// le HTML de index.html, sans les commentaires) et refuse « note actuelle », sauf dans les Nouvelles déjà publiées.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');

const NOTE_ACTUELLE = /\bnotes?(?:\s|&nbsp;)+actuelles?\b/i;
const NOUVELLES_PUBLIEES = 'js/changelog-data.js';

function fichiersJs(dossier) {
    return readdirSync(dossier, { withFileTypes: true }).flatMap(e => {
        const chemin = path.join(dossier, e.name);
        if (e.isDirectory()) return fichiersJs(chemin);
        return e.name.endsWith('.js') ? [chemin] : [];
    });
}

// Les textes qu'un fichier .js peut mettre à l'écran : ses chaînes et les morceaux de ses gabarits.
function textesDuJs(source) {
    const textes = [];
    const jetons = acorn.tokenizer(source, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true });
    for (const jeton of jetons) {
        if ((jeton.type.label === 'string' || jeton.type.label === 'template') && typeof jeton.value === 'string') {
            textes.push(jeton.value);
        }
    }
    return textes;
}

function textesDuHtml(source) {
    return source.replace(/<!--[\s\S]*?-->/g, '').split('\n');
}

const enTrop = textes => textes.filter(t => NOTE_ACTUELLE.test(t)).map(t => t.trim().slice(0, 160));

describe('« note actuelle » : plus nulle part à l\'écran', () => {
    it('ni dans js/, hors des Nouvelles déjà publiées, ni dans index.html', () => {
        const js = fichiersJs(path.join(racine, 'js')).flatMap(chemin => {
            const fichier = path.relative(racine, chemin).split(path.sep).join('/');
            return fichier === NOUVELLES_PUBLIEES ? [] : enTrop(textesDuJs(readFileSync(chemin, 'utf8'))).map(t => `${fichier} : ${t}`);
        });
        expect([...js, ...enTrop(textesDuHtml(readFileSync(path.join(racine, 'index.html'), 'utf8')))]).toEqual([]);
    });

    it('le détecteur voit le mot sous toutes ses formes, et pas dans un commentaire', () => {
        const source = [
            '// note actuelle dans un commentaire',
            'const a = \'Sa note actuelle\';',
            'const b = "Les notes actuelles";',
            'const c = `La Note&nbsp;actuelle ${a}`;',
            'const d = \'La note\\u00a0actuelle\';',
            'const noteActuelle = true;',
        ].join('\n');
        expect(enTrop(textesDuJs(source))).toHaveLength(4);
        expect(enTrop(textesDuHtml('<!-- note actuelle -->\n<p>Note actuelle</p>'))).toHaveLength(1);
    });
});

describe('#1207, révisé le 30 déc. 2026 — « Note provisoire » au profil et au PDF, dans toutes les familles', () => {
    const lire = f => readFileSync(path.join(racine, f), 'utf8');
    const sections = lire('js/profil-etudiant-sections-affichage.js');
    const COPIE = {
        id: 'E1', etudiantDA: '111', productionId: 'A1', grilleId: 'G1', echelleId: 'ECH', niveauFinal: 'D', noteFinale: 74,
        criteres: [{ critereId: 'c1', critereNom: 'Structure', niveauSelectionne: 'D', ponderation: 100 }]
    };

    /** Le PDF de bout en bout, de `construireFeedback` au rendu : la vraie porte de chaque famille. */
    function pdf({ famille, notesFinales = false, jetons = false, hybride = false }) {
        const sommative = famille === 'sommative';
        const categories = hybride ? { selection: { ponderation: 65 }, obligatoires: { ponderation: 35 } } : undefined;
        const productions = hybride
            ? [{ id: 'A1', titre: 'Artefact 1', type: 'artefact-portfolio', categorie: 'selection' }, { id: 'A9', titre: 'Artefact 9', type: 'artefact-portfolio', categorie: 'obligatoire' }]
            : [{ id: 'A1', titre: 'Artefact 1', type: 'artefact-portfolio' }];
        const copies = hybride ? [COPIE, { ...COPIE, id: 'E9', productionId: 'A9' }] : [COPIE];
        const retenus = copies.map((c) => ({ productionId: c.productionId, niveau: 'D', note: 74, bloc: c.productionId === 'A9' ? 'obligatoires' : 'selection' }));
        const data = chargerScript('js/synthese-retroaction-data.js', {
            db: { getSync: (k, d) => (d !== undefined ? d : null), get: async () => null, set: async () => {}, setSync: () => {} },
            cle: (k) => 'test_' + k,
            evaluationNonRemise: () => false, evaluationTravailEnCours: () => false,   // 29 nov. 2026 : la liste des obligatoires lit ces deux règles du registre
            obtenirEchelleResolue: () => null,
            obtenirDonneesSelonMode: (k) => (k === 'productions' ? productions : k === 'evaluationsSauvegardees' ? copies : []),
            obtenirTrimestreActif: () => ({ id: 'T1', nom: 'A2026' }),
            obtenirEtudiantsCoursActif: () => [],
            obtenirGroupesCours: () => [],
            travauxStockage: { obtenirAnnotationFichier: () => null },
            travauxOutils: { AUTOCOLLANTS: [] },
            obtenirPreference: () => null,
            obtenirIdPratiqueActive: () => 'P1',
            obtenirConfigPratiqueActive: () => (sommative ? { notesFinales } : { configuration: { notesFinales, categories } }),
            jetonsDeclares: () => (jetons ? { actif: true } : null),
            // 29 nov. 2026 (décision 3) : la ligne de calcul du PDF vient des deux blocs du calcul unique (`portfolio.blocs`).
            calculerDetailsNoteFinale: () => (sommative ? null : { portfolio: { methodeSelection: hybride ? 'hybride' : 'meilleurs', moyenne: 74, nombreEvalues: copies.length, artefactsRetenus: retenus,
                blocs: hybride ? {
                    selection: { poids: 65, moyenne: 74, repartition: 'egales', termes: [{ note: 74, poids: 1 }], diviseur: 1, contribution: 74 * 65 / 100 },
                    obligatoires: { poids: 35, moyenne: 74, repartition: 'egales', productionIds: ['A9'], termes: [{ productionId: 'A9', evaluationId: 'E9', note: 74, poids: 1, absente: false }], diviseur: 1, contribution: 74 * 35 / 100 }
                } : { selection: null, obligatoires: null } } }),
            simulerIndices: () => (sommative ? { recit: { famille: 'SOM', synthese: { noteFinale: 74 }, resultats: [{ sort: 'compte', label: 'Artefact 1', note: 74 }] } } : { recit: null })
        });
        const rendu = chargerScript('js/synthese-retroaction-rendu.js', {
            db: { getSync: (k, d) => (d !== undefined ? d : null) },
            cle: (k) => 'test_' + k,
            echapperHtml: (s) => String(s)
        });
        const html = rendu.syntheseRetroactionRendu.rendreSyntheseHTML(data.syntheseRetroactionData.construireFeedback(COPIE, { id: 'F1' }, null));
        return html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, '\'').replace(/\s+/g, ' ');
    }

    it('PDF, sommative, sans jetons : le titre et la mention', () => {
        const t = pdf({ famille: 'sommative' });
        expect(t).toContain('Note provisoire');
        expect(t).toContain('Cette note peut changer selon tes prochains travaux.');
        expect(t).not.toMatch(/note actuelle/i);
    });

    it('PDF, sommative, avec jetons : la mention validée', () => {
        const t = pdf({ famille: 'sommative', jetons: true });
        expect(t).toContain('Cette note peut changer selon tes prochains travaux et l\'application de jetons.');
    });

    it('PDF, sommative aux notes finalisées : « Note finale », et aucune mention', () => {
        const t = pdf({ famille: 'sommative', notesFinales: true });
        expect(t).toContain('Note finale');
        expect(t).not.toMatch(/provisoire/i);
        expect(t).not.toContain('peut changer');
    });

    it('PDF, pratique alternative, sans jetons : les trois mots d\'avant', () => {
        const t = pdf({ famille: 'standards' });
        expect(t).toContain('Note provisoire');
        expect(t).toContain('Note provisoire — peut changer selon tes prochains travaux.');
    });

    it('PDF, pratique alternative, avec jetons : la mention d\'avant', () => {
        expect(pdf({ famille: 'standards', jetons: true })).toContain('Note provisoire — peut changer selon tes prochains travaux et l\'application de jetons.');
    });

    describe('la ligne de calcul reprend le mot du titre, ses deux formes', () => {
        it('sommative non finalisée : « Note provisoire = … »', () => {
            const t = pdf({ famille: 'sommative' });
            expect(t).toContain('Note provisoire = 74 %');
            expect(t).not.toContain('Note finale');
        });
        it('sommative finalisée : « Note finale = … »', () => {
            const t = pdf({ famille: 'sommative', notesFinales: true });
            expect(t).toContain('Note finale = 74 %');
            expect(t).not.toContain('Note provisoire');
        });
        it('pratique alternative non finalisée : « Note provisoire = … »', () => {
            const t = pdf({ famille: 'standards' });
            expect(t).toContain('Note provisoire = 74 %');
            expect(t).not.toContain('Note finale');
        });
        it('pratique alternative finalisée : « Note finale = … »', () => {
            const t = pdf({ famille: 'standards', notesFinales: true });
            expect(t).toContain('Note finale = 74 %');
            expect(t).not.toContain('Note provisoire');
        });
        it('forme avec contributions, non finalisée : « Note provisoire = … pts + … pts = … »', () => {
            const t = pdf({ famille: 'standards', hybride: true });
            expect(t).toMatch(/Note provisoire = 48,1 pts \+ 25,9 pts = 74 %/);
            expect(t).not.toContain('Note finale');
        });
        it('forme avec contributions, finalisée : « Note finale = … pts + … pts = … »', () => {
            const t = pdf({ famille: 'standards', hybride: true, notesFinales: true });
            expect(t).toMatch(/Note finale = 48,1 pts \+ 25,9 pts = 74 %/);
            expect(t).not.toContain('Note provisoire');
        });
    });

    describe('« Notes finales » : le réglage et le glossaire disent le titre remplacé', () => {
        it('le réglage, mot pour mot', () => {
            const html = lire('index.html');
            expect(html).toContain('Active le titre « Note finale » sur les PDF de rétroaction, à la place de « Note provisoire », et retire la liste « Artefacts à venir ». À activer en fin de session, quand les notes sont arrêtées.');
        });
        it('le glossaire, mot pour mot, et le reste inchangé', () => {
            // ↻ 27 nov. 2026 (trois familles) : le mode à deux blocs s'appelle « Deux blocs » au menu ; le glossaire le cite ainsi.
            const terme = lire('js/accompagnement-contenu-terme.js');
            expect(terme).toContain('Une case de la pratique de notation, à cocher quand les notes sont arrêtées. Les PDF de rétroaction titrent alors « Note finale », à la place de « Note provisoire », et ne listent plus les « Artefacts à venir ». En mode « Deux blocs », une production obligatoire non remise compte alors pour zéro');
        });
    });

    it('l\'export garde « provisoire » dans toutes les pratiques : un état du fichier, décidé par Grégoire le 31 oct.', () => {
        expect(lire('js/export-resultats-finaux.js')).toContain("statut = (ctx.notesFinales === true && !(r.details && r.details.estProvisoire)) ? 'final' : 'provisoire';");
    });

    it('profil, sommative : le titre et la formule', () => {
        const carte = tranche(sections, 'function _genererNoteSessionSommative(', '\n}\n');
        expect(carte).toContain("estFinale ? 'Note finale de session' : 'Note provisoire de session'");
        expect(carte).toContain("estFinale ? 'Note finale' : 'Note provisoire'} = ");
    });

    it('profil, standards (R5) : le mot des lignes de calcul suit la case, et aucune ligne ne l\'écrit en dur', () => {
        expect(tranche(sections, 'function _motDeLaFormule(', '\n}\n')).toContain("details.estFinale ? 'Note finale' : 'Note provisoire'");
        const carte = tranche(sections, 'function genererSectionProductions(', 'htmlNoteFinale = _genererNoteSessionSommative(da)').replace(/<!--[\s\S]*?-->/g, '').replace(/\/\/.*$/gm, '');
        expect(carte).not.toMatch(/`Note finale (=|pondérée|\()/);
        expect(carte.match(/\$\{_motDeLaFormule\(detailsNoteFinale\)\}/g)).toHaveLength(4);
    });

    it('profil, standards : les deux cartes gardent « Note provisoire de session »', () => {
        const avantLaSommative = tranche(sections, 'function genererSectionProductions(', 'htmlNoteFinale = _genererNoteSessionSommative(da)');
        expect(avantLaSommative.match(/'Note provisoire de session'/g)).toHaveLength(2);
    });

    it('la carte de la sommative ne s\'écrit que sans détail de portfolio : les deux autres ne la voient jamais', () => {
        expect(sections).toContain('if (!detailsNoteFinale) htmlNoteFinale = _genererNoteSessionSommative(da);');
        expect(lire('js/profil-etudiant-actions.js')).toContain('if (!estFamilleStandards) return null;');
    });
});

describe('Les mots de la note, aux surfaces du niveau RàI', () => {
    const lire = f => readFileSync(path.join(racine, f), 'utf8');

    it.each([
        ['js/profil-etudiant-calculs.js', 'Note du cours à ce jour sous le seuil minimal de réussite, avec une difficulté sur un critère de fondation.'],
        ['js/profil-etudiant-calculs.js', 'il fixe le niveau jusqu\\\'à ce que la note du cours s\\\'affiche.'],
        ['js/profil-etudiant-calculs.js', 'La note du cours ne s\\\'affiche pas encore : le niveau l\\\'attend.'],
        ['js/atelier-algo.js', 'Jusqu’à ce que la note du cours s’affiche. Ensuite,'],
        ['js/tableau-bord-apercu.js', 'en attente de sa note du cours.'],
        ['js/accompagnement-contenu-hover.js', 'd’après la note du cours à ce jour, devant le seuil'],
        ['js/accompagnement-contenu-terme.js', 'Tant que la note du cours ne s’affiche pas, un signalement diagnostique'],
        ['js/guides-pedagogiques.js', 'Note du cours à ce jour sous ce seuil, palier 2'],
    ])('%s : « %s »', (fichier, mots) => {
        expect(lire(fichier)).toContain(mots);
    });
});

/*
 * BREAK-TESTS de R5, le profil en standards (31 oct. 2026), chaque changement du code annulé après sa mesure, avec la spec WebKit profil-r5 :
 *   le mot toujours « Note finale » : 2 Vitest, 4 WebKit ; le mot toujours « Note provisoire » : 1 Vitest, 4 WebKit ; la case inversée : 1 Vitest, 4 WebKit ; hybride, contributions en dur : 1 Vitest, 1 WebKit ; hybride, pondérée en dur : 1 Vitest, 1 WebKit ; classique, pondérée en dur : 1 Vitest, 1 WebKit ; classique, à 100 % en dur : 1 Vitest, 1 WebKit
 */
