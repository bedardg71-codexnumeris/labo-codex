import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { RACINE } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';
import * as F from '../fixtures/portrait-fictif.js';

// =====================================================================
// PORTRAIT DE FIN DE TRIMESTRE, LOT 2 (24 déc. 2026) — LE CONTENU DU PORTRAIT DU GROUPE
// =====================================================================
//
// `js/portrait-trimestre.js` tire le contenu du portrait d'un codex data anonymisé fait en mémoire. Ce banc
// le juge sur un trimestre FICTIF (tests/fixtures/portrait-fictif.js), avec les modules RÉELS : l'anonymisation
// (`codex-data-anonyme.js`), la règle de l'objet suivi (`objet-suivi.js`, `criteres-du-cours.js`, `note-cibles.js`)
// et les chiffres de l'appréciation (`appreciation-enseignement.js`). Seuls les lecteurs qui vivent dans de gros
// fichiers d'écran sont passés par le banc : les mots des tampons et des codes, le critère d'un tampon, la famille.
//
// CONTRE-ÉPREUVES : chaque règle a la sienne, par mutation de la source EN MÉMOIRE ; une mutation qui ne
// remplace rien est refusée (« Témoin inerte »).

const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const SOURCE = lire('js/portrait-trimestre.js');
const SOURCE_PDF = lire('js/portrait-trimestre-pdf.js');
const SOURCE_PRODUCTION = lire('js/portrait-trimestre-production.js');

const cleCritere = (() => {
    const s = lire('js/profil-etudiant-helpers.js');
    const i = s.indexOf('function cleCritere(nom) {');
    const j = s.indexOf('\n}\n', i);
    if (i === -1 || j === -1) throw new Error('cleCritere a bougé dans profil-etudiant-helpers.js');
    return new Function(s.substring(i, j + 2) + '\nreturn cleCritere;')();
})();

function monter(muter) {
    const code = muter ? muter(SOURCE) : SOURCE;
    if (muter && code === SOURCE) throw new Error('Témoin inerte : la mutation n\'a rien remplacé');
    const f = fonctionsDeLEchelle();
    const win = {
        cleCritere, ordonnerNiveauxParPlage: f.ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau: f.valeurNumeriqueDuNiveau,
        VERSION_MAJEURE: 'banc', evaluationNonRecevable: (e) => !!e && e.statutIntegrite === 'plagiat',
        ProductionDiagnostique: { estDiagnostique: (p) => !!(p && p.diagnostique) }
    };
    const g = { ordonnerNiveauxParPlage: f.ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau: f.valeurNumeriqueDuNiveau, cleCritere };
    ['js/pratiques/inscriptions-cibles.js', 'js/pratiques/ensembles-cibles.js', 'js/pratiques/criteres-du-cours.js',
        'js/pratiques/note-cibles.js', 'js/pratiques/objet-suivi.js', 'js/appreciation-enseignement.js', 'js/note-pourcentage.js'].forEach((s) => chargerScript(s, g, win));
    new Function('window', lire('js/codex-data-anonyme.js'))(win);
    new Function('window', code)(win);
    return win;
}

const REGLES = {
    critereDuTampon: F.critereDuTampon,
    famille: (p) => ({ nom: 'Famille ' + p.type, resume: 'résumé du banc' }),
    evaluationEntreDansLaNote: (e) => !e.remplaceeParId,
    likert: [{ valeur: 1, label: 'Pas du tout d\u2019accord' }, { valeur: 2, label: 'Plutôt en désaccord' }, { valeur: 3, label: 'Plutôt d\u2019accord' }, { valeur: 4, label: 'Tout à fait d\u2019accord' }]
};

/** Le portrait du groupe 00001, de bout en bout : la lecture fictive, l'anonymisation réelle, le contenu. */
function portrait(win, options) {
    const o = options || {};
    const lecture = o.lecture || F.lecture(o.variante || 'cumulative', o.sans);
    if (o.plus) Object.assign(lecture.donnees, o.plus);
    const session = win.CodexDataAnonyme.construire([lecture], { pseudonyme: '[enseignant\u00b7e]', annotations: F.LECTEURS });
    const contenu = win.PortraitTrimestre.contenu({
        document: session.document, trimestre: F.T, entete: F.ENTETE,
        appreciation: o.sans && o.sans.appreciation ? null : F.appreciation(F.GC1),
        inclureCommentaires: o.inclureCommentaires, regles: Object.assign({}, REGLES, o.regles || {})
    });
    return { session, contenu: sansInsecable(contenu), texte: win.PortraitTrimestre.enTexte(sansInsecable(contenu)) };
}
// Le formateur de l'application pose une espace insécable devant « % » (js/note-pourcentage.js) : le banc compare en espaces simples.
function sansInsecable(contenu) { return JSON.parse(JSON.stringify(contenu).replace(/\u00a0/g, ' ')); }
const partie = (contenu, id) => contenu.parties.find((p) => p.id === id) || null;
const textePartie = (win, contenu, id) => {
    const p = partie(contenu, id);
    return p ? win.PortraitTrimestre.enTexte({ titre: '', entete: [], parties: [p] }) : '';
};

describe('Portrait, lot 2 — les cinq parties (P7)', () => {
    const win = monter();
    it('paraissent dans l\'ordre, avec leurs titres, sous l\'en-tête du groupe-cours', () => {
        const { contenu } = portrait(win);
        expect(contenu.titre).toBe('Le portrait du groupe');
        expect(contenu.entete).toEqual(['601-101-MQ \u2013 Écriture et littérature', 'Groupe 00001 \u00b7 Automne 2031 \u00b7 6 élèves', 'Portrait produit le 20 décembre 2031']);
        expect(contenu.parties.map((p) => p.titre)).toEqual(['Ta configuration', 'Les résultats du groupe', 'Tes rétroactions', 'L\u2019appréciation des élèves', 'Ton bilan']);
    });

    it('RÈGLE 1 : une partie sans contenu ne paraît pas, titre compris (chacune des cinq, à son tour)', () => {
        const vide = F.lecture('cumulative', { notes: true, bilan: true, retenu: true, appreciation: true });
        const T = F.T + '_';
        // Rien que des élèves : aucune partie.
        const nue = { dossier: vide.dossier, meta: vide.meta, donnees: { [T + 'groupeEtudiants']: vide.donnees[T + 'groupeEtudiants'], [T + 'groupesCours']: vide.donnees[T + 'groupesCours'] } };
        expect(portrait(win, { lecture: nue, sans: { appreciation: true } }).contenu.parties).toEqual([]);
        // Sans rétroaction posée.
        const sansRetro = F.lecture('cumulative');
        sansRetro.donnees[T + 'annotationsTravaux'] = [];
        expect(portrait(win, { lecture: sansRetro }).contenu.parties.map((p) => p.id)).toEqual(['configuration', 'resultats', 'appreciation', 'bilan']);
        // Sans appréciation ; sans bilan ni « ce que je retiens ».
        expect(portrait(win, { sans: { appreciation: true } }).contenu.parties.map((p) => p.id)).toEqual(['configuration', 'resultats', 'retroactions', 'bilan']);
        expect(portrait(win, { sans: { bilan: true, retenu: true } }).contenu.parties.map((p) => p.id)).toEqual(['configuration', 'resultats', 'retroactions', 'appreciation']);
        // Sans copie ni note : les résultats ne paraissent pas ; sans cours décrit : la configuration non plus.
        const sansResultats = F.lecture('cumulative', { notes: true });
        sansResultats.donnees[T + 'evaluationsSauvegardees'] = [];
        expect(portrait(win, { lecture: sansResultats }).contenu.parties.map((p) => p.id)).not.toContain('resultats');
        const sansConfiguration = F.lecture('cumulative');
        ['productions', 'grillesTemplates', 'echellesTemplates', 'pratiquesConfigurables'].forEach((k) => { delete sansConfiguration.donnees[T + k]; });
        expect(portrait(win, { lecture: sansConfiguration }).contenu.parties.map((p) => p.id)).not.toContain('configuration');
    });

    it('CONTRE-ÉPREUVE de la règle 1 : sans le filtre, une partie vide paraît avec son titre', () => {
        const mute = monter((s) => s.replace('].filter(function(p) { return p.blocs.length > 0; });', '];'));
        expect(portrait(mute, { sans: { appreciation: true } }).contenu.parties.map((p) => p.id)).toContain('appreciation');
    });
});

describe('Portrait, lot 2 — les résultats du groupe', () => {
    const win = monter();
    it('RÈGLE 2 : les notes finales sont celles de notesLivrees ; une note null est comptée à part, jamais comme un 0 (P9)', () => {
        const { contenu } = portrait(win);
        const blocs = partie(contenu, 'resultats').blocs;
        const tranches = blocs.find((b) => b.type === 'tableau' && b.entetes[0] === 'Tranche');
        expect(tranches.lignes).toEqual([['Sous 60 %', '1'], ['60 à 69 %', '0'], ['70 à 79 %', '1'], ['80 à 89 %', '3'], ['90 à 100 %', '0']]);
        const textes = blocs.filter((b) => b.type === 'texte').map((b) => b.texte);
        expect(textes).toContain('Aucune note livrée : 1 élève');
        // 57, 72, 80, 88, 89 : la moyenne et la médiane des cinq notes livrées, pas de six.
        expect(textes).toContain('Moyenne : 77,2. Médiane : 80.');
    });

    it('CONTRE-ÉPREUVE de la règle 2 : une note null comptée comme un 0 gonflerait « Sous 60 % »', () => {
        const mute = monter((s) => s.replace('if (n === null) sansNote++; else notes.push(n);', 'notes.push(n === null ? 0 : n);'));
        const tranches = partie(portrait(mute).contenu, 'resultats').blocs.find((b) => b.type === 'tableau' && b.entetes[0] === 'Tranche');
        expect(tranches.lignes[0]).toEqual(['Sous 60 %', '2']);
    });

    it('RÈGLE 2 : sans notesLivrees, aucune répartition ; la phrase P8 et les notes de chaque évaluation à la place', () => {
        const { contenu, texte } = portrait(win, { sans: { notes: true } });
        expect(texte).toContain('Les notes finales de ce trimestre ne sont pas inscrites dans Luciole. Voici les notes de chaque évaluation.');
        expect(texte).not.toContain('Tranche | Élèves');
        expect(texte).not.toContain('Aucune note livrée');
        const tableau = partie(contenu, 'resultats').blocs.find((b) => b.type === 'tableau' && b.entetes[0] === 'Évaluation');
        // La copie diagnostique et la copie non recevable n'y sont pas : P1 a six copies, P2 en a cinq.
        expect(tableau.lignes).toEqual([['Analyse d\u2019un conte', '6', '68,7', '70'], ['Dissertation critique', '5', '80,4', '82']]);
    });

    it('RÈGLE 3 : les critères viennent d\'ObjetSuivi, les plus réussis d\'abord ; diagnostique et non recevable n\'y comptent pas (P10)', () => {
        const { contenu } = portrait(win);
        const tableau = partie(contenu, 'resultats').blocs.find((b) => b.type === 'tableau' && b.entetes[0] === 'Critère');
        expect(tableau.entetes).toEqual(['Critère', 'En force', 'En progression', 'En défi', 'Sans repère']);
        expect(tableau.lignes).toEqual([['Structure', '4', '2', '0', '0'], ['Rigueur', '4', '1', '1', '0'], ['Français écrit', '2', '2', '2', '0']]);
    });

    it('RÈGLE 3 : en « Par standards », ce sont les cibles, au niveau retenu par la pratique', () => {
        const { contenu, texte } = portrait(win, { variante: 'standards' });
        const tableau = partie(contenu, 'resultats').blocs.find((b) => b.type === 'tableau' && b.entetes[0] === 'Cible');
        expect(tableau.lignes).toEqual([['Analyser un texte littéraire', '4', '2', '0', '0'], ['Rédiger un texte structuré', '4', '1', '1', '0'], ['Réviser sa langue', '2', '2', '2', '0']]);
        expect(texte).toContain('Niveau retenu : le meilleur niveau');
        expect(texte).toContain('Analyser un texte littéraire | 2');   // la cible et son poids, dans la configuration
        expect(texte).not.toContain('critère par critère');
    });

    it('RÈGLE 4 : aucun seuil de petits nombres : une tranche d\'un seul élève est écrite telle quelle', () => {
        const { texte } = portrait(win);
        expect(texte).toContain('Sous 60 % | 1');
        expect(texte).not.toMatch(/moins de|masqué|trop petit/i);
    });
});

describe('Portrait, lot 2 — les rétroactions, l\'appréciation, le bilan', () => {
    const win = monter();
    it('RÈGLE 5 : une rétroaction porte un critère seulement quand un lien existe', () => {
        const { contenu } = portrait(win);
        const lignes = partie(contenu, 'retroactions').blocs.find((b) => b.type === 'tableau').lignes;
        expect(lignes).toEqual([
            ['12. Accord du participe passé : Vérifie l\u2019auxiliaire.', 'Code', '8', '3', 'Français écrit'],
            ['Bravo : Beau passage.', 'Tampon', '3', '3', '\u2013'],
            ['Plan à revoir : Annonce ton plan dès l\u2019introduction.', 'Tampon', '3', '2', 'Structure']
        ]);
    });

    it('CONTRE-ÉPREUVE de la règle 5 : sans lien déclaré, rien n\'est deviné (le tampon « Plan à revoir » n\'a plus de critère)', () => {
        const { contenu } = portrait(win, { regles: { critereDuTampon: () => '' } });
        const lignes = partie(contenu, 'retroactions').blocs.find((b) => b.type === 'tableau').lignes;
        expect(lignes[2][4]).toBe('\u2013');
        // Et un code dont la grille ne porte pas le sous-critère : pas de critère non plus.
        const sansSousCritere = F.lecture('cumulative');
        sansSousCritere.donnees[F.T + '_grillesTemplates'] = [Object.assign({}, F.GRILLE, { criteres: F.GRILLE.criteres.map((c) => ({ id: c.id, nom: c.nom, ponderation: c.ponderation })) })];
        const autres = partie(portrait(win, { lecture: sansSousCritere }).contenu, 'retroactions').blocs.find((b) => b.type === 'tableau').lignes;
        expect(autres[0][4]).toBe('\u2013');
    });

    it('les quinze rétroactions les plus posées au plus', () => {
        expect(win.PortraitTrimestre.MAX_RETROACTIONS).toBe(15);
        const beaucoup = F.lecture('cumulative');
        const mots = {};
        const stickers = Array.from({ length: 20 }, (_, i) => { mots['T' + i] = { nom: 'Tampon ' + i, phrase: '' }; return { id: 'S' + i, autocollantId: 'T' + i }; });
        beaucoup.donnees[F.T + '_annotationsTravaux'] = [{ id: 'A', etudiantDA: '2031001', productionId: 'P1', pages: { 0: { stickers } } }];
        const session = win.CodexDataAnonyme.construire([beaucoup], { pseudonyme: 'Harfang du Nord', annotations: { tampons: () => mots, code: () => null } });
        const c = win.PortraitTrimestre.contenu({ document: session.document, trimestre: F.T, entete: F.ENTETE, regles: REGLES });
        expect(partie(c, 'retroactions').blocs.find((b) => b.type === 'tableau').lignes).toHaveLength(15);
    });

    it('RÈGLE 6 : l\'appréciation donne les nombres, les pourcentages et le « % en accord », jamais une moyenne', () => {
        const { contenu } = portrait(win);
        const texte = textePartie(win, contenu, 'appreciation');
        expect(texte).toContain('6 bulletins reçus.');
        expect(texte).toContain('Question | Total accord | Accord | Désaccord | Total désaccord | % en accord | Ne s\u2019applique pas');
        expect(texte).toContain('2.1  Les consignes des travaux sont claires | 2 (40 %) | 1 (20 %) | 1 (20 %) | 1 (20 %) | 60 % | 1');
        expect(texte).not.toMatch(/moyenne/i);
        expect(texte).toContain('Commentaires (3)');
        expect(texte).toContain(F.COMMENTAIRE_EMOJI);   // mot pour mot (SP2) ; c'est le PDF qui remplace l'emoji
    });

    it('la case des commentaires décochée : les tableaux restent, aucun commentaire ne paraît', () => {
        const { contenu } = portrait(win, { inclureCommentaires: false });
        const texte = textePartie(win, contenu, 'appreciation');
        expect(texte).toContain('% en accord');
        expect(texte).not.toContain('Commentaires');
        expect(texte).not.toContain('bien structuré');
    });

    it('CONTRE-ÉPREUVE de la case : si elle n\'était pas lue, les commentaires paraîtraient', () => {
        const mute = monter((s) => s.replace('var avecCommentaires = inclureCommentaires !== false && textes.length > 0;', 'var avecCommentaires = textes.length > 0;'));
        expect(textePartie(mute, portrait(mute, { inclureCommentaires: false }).contenu, 'appreciation')).toContain('bien structuré');
    });

    it('RÈGLE 7 : du bilan, les blocs actifs et les questions répondues seulement ; « Ce que je retiens » d\'abord', () => {
        const { contenu } = portrait(win);
        const texte = textePartie(win, contenu, 'bilan');
        expect(partie(contenu, 'bilan').blocs[0]).toEqual({ type: 'sousTitre', texte: 'Ce que je retiens de ce groupe' });
        expect(texte).toContain('Un groupe curieux, lent à démarrer.');
        expect(texte).toContain('Mes consignes étaient claires.');
        expect(texte).toContain('Avant les résultats : Tout à fait d\u2019accord');
        expect(texte).toContain('Après les résultats : Plutôt d\u2019accord');
        expect(texte).toContain('Cercle de lecture : Qu\u2019est-ce qui a bien fonctionné ?');
        expect(texte).not.toContain('Question laissée sans réponse');
        expect(texte).not.toContain('QUESTION_DESACTIVEE_TEMOIN');
        expect(texte).not.toContain('BLOC_DESACTIVE_TEMOIN');
        expect(texte).not.toContain('Atelier de révision');   // une activité sans réponse
    });
});

describe('Portrait, lot 2 — personne n\'y est nommé, rien ne vient d\'ailleurs', () => {
    const win = monter();
    const fuites = (texte) => {
        const trouves = [];
        F.DAS.forEach((da) => { if (texte.includes(da)) trouves.push(da); });
        F.NOMS.forEach((n) => { if (new RegExp('(^|[^\\p{L}])' + n + '(?![\\p{L}])', 'u').test(texte)) trouves.push(n); });
        return trouves;
    };

    it.each(F.VARIANTES)('pratique %s : aucun nom, aucun DA dans tout ce que le portrait écrit', (variante) => {
        const { texte, session } = portrait(win, { variante });
        expect(fuites(texte)).toEqual([]);
        expect(win.CodexDataAnonyme.controler(session).das).toBe(0);
        // Le nom écrit dans « Ce que je retiens » est remplacé, la phrase reste.
        expect(texte).toMatch(/a beaucoup progressé en structure après la mi-session\./);
    });

    it('CONTRE-ÉPREUVE : le banc des fuites voit un nom s\'il y en a un (le texte brut de « Ce que je retiens »)', () => {
        expect(fuites(F.RETENU)).toEqual(['Rose']);
    });

    it('rien du trimestre actif : ses clés, même présentes dans la lecture, ne sont pas lues', () => {
        const actives = F.clesEnBase('cumulative');
        const plus = {};
        Object.keys(actives).filter((k) => k.indexOf(F.ACTIF + '_') === 0).forEach((k) => { plus[k] = actives[k]; });
        expect(Object.keys(plus).length).toBeGreaterThan(5);
        const { texte } = portrait(win, { plus });
        expect(texte).not.toContain(F.TEMOIN_ACTIF);
        expect(texte).toContain('Groupe 00001 \u00b7 Automne 2031 \u00b7 6 élèves');
    });

    it('CONTRE-ÉPREUVE : lu sous le préfixe de l\'actif, le portrait montrerait ses données', () => {
        const actives = F.clesEnBase('cumulative');
        const lecture = F.lecture('cumulative');
        lecture.meta.trimestre = F.ACTIF;
        lecture.donnees = Object.fromEntries(Object.entries(actives).filter(([k]) => k.indexOf(F.ACTIF + '_') === 0 || k.indexOf('_') === -1));
        const session = win.CodexDataAnonyme.construire([lecture], { pseudonyme: 'Harfang du Nord', annotations: F.LECTEURS });
        const texte = win.PortraitTrimestre.enTexte(win.PortraitTrimestre.contenu({ document: session.document, trimestre: F.ACTIF, entete: F.ENTETE, regles: REGLES }));
        expect(texte).toContain(F.TEMOIN_ACTIF);
    });

    it('le fichier anonymisé garde l\'appréciation et « Ce que je retiens », sans le nom du fichier importé ni les choix de l\'import', () => {
        const { session } = portrait(win);
        const groupe = session.document.groupes[Object.keys(session.document.groupes)[0]];
        const cles = Object.keys(groupe);
        const appreciation = groupe[cles.find((k) => k.indexOf(F.T + '_appreciationEnseignement_gc_') === 0)];
        expect(appreciation.sections).toHaveLength(2);
        expect(appreciation.commentaires.textes).toHaveLength(3);
        expect(appreciation).not.toHaveProperty('source');
        expect(appreciation).not.toHaveProperty('forme');
        expect(JSON.stringify(session.document)).not.toContain('appreciation-fictive.csv');
        // Le groupe-cours n'y porte plus son identifiant d'origine.
        expect(cles.some((k) => k.indexOf(F.GC1) !== -1)).toBe(false);
        expect(appreciation.groupeCoursId).not.toBe(F.GC1);
        const retenu = groupe[cles.find((k) => k.indexOf(F.T + '_portraitGroupe_gc_') === 0)];
        expect(retenu.retenu).toContain('a beaucoup progressé');
        expect(retenu.retenu).not.toContain('Rose');
    });

    it('seuls les passages douteux que le portrait écrit se relisent avant de le produire', () => {
        const P = win.PortraitTrimestre;
        expect(P.passageLu({ chemin: 'portraitGroupe_gc_GC-1.retenu', dossier: 'd1' }, 'd1')).toBe(true);
        expect(P.passageLu({ chemin: 'autoreflexionBilan.blocA', dossier: 'd1' }, 'd1')).toBe(true);
        expect(P.passageLu({ chemin: 'evaluationsSauvegardees[0].retroactionFinale', dossier: 'd1' }, 'd1')).toBe(false);
        expect(P.passageLu({ chemin: 'portraitGroupe_gc_GC-1.retenu', dossier: 'd2' }, 'd1')).toBe(false);
    });

    it('le nom du fichier (SP8)', () => {
        expect(win.PortraitTrimestre.nomDuFichier(F.ENTETE, F.T, '2031-12-20')).toBe('portrait-601-101-mq-gr-00001-a2031-2031-12-20.pdf');
    });
});

describe('Portrait, lot 2 — ce que la police du PDF ne sait pas écrire (SP7)', () => {
    const win = {};
    new Function('window', SOURCE_PDF)(win);
    const pourPDF = win.PortraitTrimestrePDF.pourPDF;
    it('un emoji devient « [emoji] », une suite d\'emoji aussi ; les accents restent', () => {
        expect(pourPDF(F.COMMENTAIRE_EMOJI)).toBe('Merci pour le cours [emoji] c\u2019était clair.');
        expect(pourPDF('Éloïse, ça va ? Œuvre « à revoir » \u2013 déjà…')).toBe('Éloïse, ça va ? Œuvre « à revoir » \u2013 déjà…');
        expect(pourPDF('\u{1F468}\u200D\u{1F469}\u200D\u{1F467} famille')).toBe('[emoji] famille');
    });
    it('un caractère inconnu ne casse rien : son équivalent, sa lettre de base, sinon « ? »', () => {
        expect(pourPDF('a\u00a0b\u202fc')).toBe('a b c');
        expect(pourPDF('Dvo\u0159\u00e1k')).toBe('Dvorák');
        expect(pourPDF('\u4e2d')).toBe('?');
        expect(pourPDF(null)).toBe('');
    });
});

describe('Portrait, lot 2 — « Ce que je retiens de ce groupe » (le rangement)', () => {
    function monterProduction(clos) {
        const base = new Map();
        const annonces = [];
        const win = {
            db: {
                getSync: (k, d) => (base.has(k) ? JSON.parse(JSON.stringify(base.get(k))) : d),
                setSync: (k, v) => { base.set(k, JSON.parse(JSON.stringify(v))); return true; },
                removeSync: (k) => { base.delete(k); }
            },
            refuserSiTrimestreClos: () => !!clos,
            annoncerEcritureUsager: (k, o) => annonces.push([k, o.geste])
        };
        new Function('window', SOURCE_PRODUCTION)(win);
        return { P: win.PortraitTrimestreProduction, base, annonces };
    }
    const CLE = 'a2031_portraitGroupe_gc_GC_A1';

    it('la clé porte le trimestre NOMMÉ et le groupe-cours ; l\'écriture passe par le témoin ; un texte vidé retire la clé', () => {
        const { P, base, annonces } = monterProduction(false);
        expect(P.cleDuRetenu('a2031', 'GC_A1')).toBe(CLE);
        expect(P.ecrireRetenu('a2031', 'GC_A1', '  Un groupe curieux.\r\nÀ suivre.  ')).toBe(true);
        expect(base.get(CLE)).toMatchObject({ version: 1, retenu: 'Un groupe curieux.\nÀ suivre.' });
        expect(Object.keys(base.get(CLE)).sort()).toEqual(['dateModification', 'retenu', 'version']);
        expect(P.lireRetenu('a2031', 'GC_A1')).toBe('Un groupe curieux.\nÀ suivre.');
        expect(P.lireRetenu('h2032', 'GC_A1')).toBe('');
        expect(annonces).toEqual([[CLE, 'Ce que je retiens de ce groupe']]);
        // Inchangé : rien n'est réécrit, rien n'est annoncé.
        expect(P.ecrireRetenu('a2031', 'GC_A1', 'Un groupe curieux.\nÀ suivre.')).toBe(true);
        expect(annonces).toHaveLength(1);
        expect(P.ecrireRetenu('a2031', 'GC_A1', '   ')).toBe(true);
        expect(base.has(CLE)).toBe(false);
    });

    it('trimestre clos : le refus commun répond, rien n\'est écrit', () => {
        const { P, base, annonces } = monterProduction(true);
        expect(P.ecrireRetenu('a2031', 'GC_A1', 'Un texte')).toBe(null);
        expect(base.size).toBe(0);
        expect(annonces).toEqual([]);
    });
});

// =====================================================================
// NOMS DE TIERS (25 déc. 2026, PR 296) — une suite « Prénom Nom » inconnue se relit AVANT le portrait
// =====================================================================
// Décision de Grégoire (25 déc. 2026, 12 h 23) : dans les commentaires d'élèves et « Ce que je retiens », le nom
// d'une personne que Luciole ne connaît pas est proposé à la relecture, laissé par défaut. Le portrait garde les
// commentaires mot pour mot (SP2) : seul le passage que la personne fait retirer l'est. Noms inventés.
describe('Portrait — les noms de tiers se relisent, et le portrait suit le choix', () => {
    const TIERS = 'Zacharie Ouellet';
    const COMMENTAIRE = 'Merci à ' + TIERS + ' du centre d\u2019aide. ' + TIERS + ' m\u2019a aidée deux fois.';

    function monterTiers(win) {
        const lecture = F.lecture('cumulative');
        const cleAppr = Object.keys(lecture.donnees).find((k) => k.includes('appreciationEnseignement_gc_'));
        const cleRetenu = Object.keys(lecture.donnees).find((k) => k.includes('portraitGroupe_gc_'));
        const appr = F.appreciation(F.GC1);
        appr.commentaires.textes = appr.commentaires.textes.concat([COMMENTAIRE]);
        lecture.donnees[cleAppr] = JSON.parse(JSON.stringify(appr));
        lecture.donnees[cleRetenu] = Object.assign({}, lecture.donnees[cleRetenu], { retenu: 'Bravo à ' + TIERS + ' pour l\u2019atelier.' });
        const session = win.CodexDataAnonyme.construire([lecture], { pseudonyme: '[enseignant\u00b7e]', annotations: F.LECTEURS });
        const dossier = Object.keys(session.document.groupes)[0];
        const tiers = session.rapport.passages.filter((p) => p.motif === 'tiers-possible');
        return { session, dossier, appr, tiers };
    }
    function contenuDe(win, m, inclure) {
        const c = win.PortraitTrimestre.contenu({
            document: m.session.document, trimestre: F.T, entete: F.ENTETE, inclureCommentaires: inclure, regles: REGLES,
            appreciation: win.PortraitTrimestre.commentairesRelus(m.appr, m.session.rapport.passages, m.dossier)
        });
        return win.PortraitTrimestre.enTexte(sansInsecable(c));
    }

    it('le filtre du portrait garde les trois passages (deux dans le commentaire, un dans « Ce que je retiens »)', () => {
        const win = monter();
        const m = monterTiers(win);
        expect(m.tiers.map((p) => p.chemin.split('_gc_')[0])).toEqual(['appreciationEnseignement', 'appreciationEnseignement', 'portraitGroupe']);
        expect(m.tiers.every((p) => p.choix === 'original' && p.mot === TIERS)).toBe(true);
        expect(m.tiers.every((p) => win.PortraitTrimestre.passageLu(p, m.dossier))).toBe(true);
        // Sans les commentaires, leurs passages ne se relisent pas ; celui du bilan, toujours.
        expect(m.tiers.map((p) => win.PortraitTrimestre.passageLu(p, m.dossier, { inclureCommentaires: false }))).toEqual([false, false, true]);
        // Le passage d'un autre groupe n'est pas le sien.
        expect(win.PortraitTrimestre.passageLu(m.tiers[0], 'un-autre-dossier')).toBe(false);
        // Un autre motif dans un commentaire ne se relit pas avant le portrait : les commentaires y restent mot pour mot (SP2).
        expect(win.PortraitTrimestre.passageLu(Object.assign({}, m.tiers[0], { motif: 'mot-courant' }), m.dossier)).toBe(false);
    });

    it('laissé (le défaut) : le nom paraît tel quel, dans le commentaire et dans le bilan', () => {
        const win = monter();
        const m = monterTiers(win);
        win.CodexDataAnonyme.appliquerRelecture(m.session, {});
        const texte = contenuDe(win, m, true);
        expect(texte).toContain(COMMENTAIRE);
        expect(texte).toContain('Bravo à ' + TIERS + ' pour l\u2019atelier.');
    });

    it('retiré : chaque passage suit SON choix, et l\'enregistrement de l\'appréciation n\'est pas touché', () => {
        const win = monter();
        const m = monterTiers(win);
        // Le second du commentaire et celui du bilan sont retirés ; le premier est laissé.
        win.CodexDataAnonyme.appliquerRelecture(m.session, { [m.tiers[1].id]: 'masque', [m.tiers[2].id]: 'masque' });
        const texte = contenuDe(win, m, true);
        expect(texte).toContain('Merci à ' + TIERS + ' du centre d\u2019aide. [retiré] m\u2019a aidée deux fois.');
        expect(texte).toContain('Bravo à [retiré] pour l\u2019atelier.');
        expect(m.appr.commentaires.textes[m.appr.commentaires.textes.length - 1]).toBe(COMMENTAIRE);
        // Les autres commentaires restent mot pour mot.
        expect(texte).toContain('Le cours était bien structuré.');

        // Les deux retirés : plus une trace du nom dans la partie de l'appréciation.
        const m2 = monterTiers(win);
        win.CodexDataAnonyme.appliquerRelecture(m2.session, { [m2.tiers[0].id]: 'masque', [m2.tiers[1].id]: 'masque' });
        const texte2 = contenuDe(win, m2, true);
        expect(texte2).toContain('Merci à [retiré] du centre d\u2019aide. [retiré] m\u2019a aidée deux fois.');
        expect(texte2).toContain('Bravo à ' + TIERS);
    });

    it('Contre-épreuve — sans l\'application du choix, le nom retiré à la relecture resterait dans le portrait', () => {
        const win = monter((code) => code.replace("if (aRetirer.length === 0) return appreciation;", "return appreciation;"));
        const m = monterTiers(win);
        win.CodexDataAnonyme.appliquerRelecture(m.session, { [m.tiers[0].id]: 'masque', [m.tiers[1].id]: 'masque' });
        expect(contenuDe(win, m, true)).toContain(COMMENTAIRE);
    });

    it('Contre-épreuve — l\'ancien filtre ne montrait pas les passages des commentaires', () => {
        const win = monter((code) => code.replace("if (_tiersDeCommentaire(passage, dossier)) return !(options && options.inclureCommentaires === false);", ''));
        const m = monterTiers(win);
        expect(m.tiers.map((p) => win.PortraitTrimestre.passageLu(p, m.dossier))).toEqual([false, false, true]);
    });

    it('la production passe la case au filtre et le choix au contenu (lu dans la source)', () => {
        expect(SOURCE_PRODUCTION).toMatch(/passageLu\(p, dossier, \{ inclureCommentaires: o\.inclureCommentaires \}\)/);
        expect(SOURCE_PRODUCTION).toMatch(/commentairesRelus\(\s*window\.AppreciationEnseignement[^;]*p\.session\.rapport\.passages, p\.dossier\)/);
    });
});
