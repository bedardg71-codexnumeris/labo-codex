// =====================================================================
// LE JEU DE TAMPONS FOURNI, REPRIS DE L'EXPORT DE GRÉGOIRE (16 déc. 2026, 1.278)
// =====================================================================
// Demande de Grégoire (16 déc. 2026, 8 h 38) : « mettre à jour les tampons qui sont fournis par défaut […]. Non seulement
// les icônes ont été revues en format svg mais aussi leur description. » Carte du même jour : « Oui, tout l'export ».
// 35 tampons en 4 catégories : Opérations (8), Analyse (15), Signalement (5), Révision (7). Puis, 9 h 21 : « 1,2
// partout et un espacement minimal entre le cercle et son contenu ».
//
// LA CONTRAINTE, la même que le 25 nov. : rien n'est écrit ni effacé chez un utilisateur. Un identifiant déjà fourni ne
// change pas (la copie tamponnée retrouve son tampon) ; un tampon qui sort du jeu fourni (les quatre de
// « Compréhension ») reste lisible sur la copie où il est posé.
//
// Le jeu « Opérations » et ses cas (a) à (g) : sentinelle-jeu-fourni-operations-2026-11-25.test.js.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { RACINE } from './_helpers/bac-suivi.js';

const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

// [identifiant, nom, catégorie, fichier, phrase] : l'export, mot pour mot.
const JEU = [
    ["action-reperage", "Identification", "action", "operations/identification.svg", "Tu identifies un élément, le nommes correctement et le présente avec exactitude."],
    ["action-liaison", "Relation", "action", "operations/relation.svg", "Tu relies des éléments entre eux (causalité, complémentarité, chronologie, etc.)"],
    ["action-ouverture", "Déduction", "action", "operations/deduction.svg", "Tu appliques une idée générale à un cas particulier du texte."],
    ["action-interpretation", "Interprétation", "action", "operations/interpretation.svg", "Tu qualifies l'effet ou le sens que produit un élément."],
    ["action-comparaison", "Comparaison", "action", "operations/comparaison.svg", "Tu rapproches deux éléments pour en dégager les ressemblances et les différences."],
    ["action-induction", "Induction", "action", "operations/induction.svg", "Tu tires une idée générale de plusieurs exemples."],
    ["action-inference", "Inférence", "action", "operations/inference.svg", "Tu déduis une information implicite à partir d’indices observables et de connaissances antérieures."],
    ["action-integration", "Intégration", "action", "operations/integration.svg", "Tu rapproches deux idées en exploitant leur complémentarité."],
    ["obs-approfondir", "Approfondir", "observations", "analyse/approfondir.svg", "L'idée a un potentiel à développer davantage (tu paraphrases l’extrait ou tu résumes un passage de l’œuvre)."],
    ["obs-attention", "Attention", "observations", "analyse/attention.svg", "L'idée est une généralisation abusive, un jugement de valeur ou un biais."],
    ["obs-confusion", "Confusion", "observations", "analyse/confusion.svg", "Plusieurs idées sont entremêlées dans une même explication sans relations explicites."],
    ["obs-hoc", "HOC", "observations", "analyse/hoc.svg", "L'hypothèse d'objectif de communication (l’intention d’écriture) n'est pas adéquatement identifiée."],
    ["obs-integration", "Intégration", "observations", "analyse/integration.svg", "La preuve n'est pas syntaxiquement ou grammaticalement intégrée dans l'explication."],
    ["obs-mecanisme", "Mécanisme", "observations", "analyse/mecanisme.svg", "Le mécanisme (la stratégie d’écriture) n'est pas adéquatement identifié ou expliqué."],
    ["obs-procede", "Procédé", "observations", "analyse/procede.svg", "Le procédé littéraire (le moyen appliqué) n'est pas adéquatement identifié ou expliqué."],
    ["obs-relation", "Transition", "observations", "analyse/transition.svg", "Le lien logique entre les deux idées est explicite."],
    ["obs-repetition", "Répétition", "observations", "analyse/repetition.svg", "L'idée est exprimée à plusieurs reprises sans approfondissement."],
    ["obs-rupture", "Rupture", "observations", "analyse/rupture.svg", "Des idées distinctes sont juxtaposées sans lien logique explicite entre elles."],
    ["obs-sans-preuve", "Sans preuve", "observations", "analyse/sans-preuve.svg", "L'idée n'est pas soutenue par une preuve ou cette preuve a peu de lien avec l’explication."],
    ["obs-longueur", "Détour", "observations", "analyse/detour.svg", "La formulation nécessite de la synthèse et de la concision."],
    ["action-incertain", "Incertain", "observations", "analyse/incertain.svg", "L'explication ou le raisonnement est ambigu."],
    ["action-incomplet", "Incomplet", "observations", "analyse/incomplet.svg", "L'explication ou le raisonnement est inachevé. L’idée est nommée, mais n’est pas expliquée."],
    ["action-inexact", "Inexact", "observations", "analyse/inexact.svg", "L'explication ou le raisonnement comporte une erreur factuelle."],
    ["sig-cible", "Cible", "signalement", "signalement/cible.svg", "Porter une attention particulière à ce point."],
    ["sig-a-reviser", "À réviser", "signalement", "signalement/a-reviser.svg", "Erreur de français à réviser mais non comptabilisée."],
    ["obs-soupcon", "Soupçon IA", "signalement", "signalement/soupcon-ia.svg", "Il y a un soupçon d'utilisation non permise de l'intelligence artificielle."],
    ["sig-manquant", "Manquant", "signalement", "signalement/manquant.svg", "Cette partie du travail est absente."],
    ["sig-photo", "Photo", "signalement", "signalement/photo.svg", "Mets ton appareil bien parallèle au-dessus de ta feuille quand tu prends une photo stp. Ça facilite ma lecture."],
    ["rev-revise", "Révisé", "revision", "revision/revise.svg", "La révision linguistique est correcte et adéquatement justifiée."],
    ["rev-non-revise", "Non révisé", "revision", "revision/non-revise.svg", "La révision linguistique est incorrecte, incomplète et/ou inadéquatement justifiée."],
    ["rev-objectif", "Objectif", "revision", "revision/objectif.svg", "L’objectif de révision est clairement formulé et atteignable."],
    ["rev-refus", "Refus", "revision", "revision/refus.svg", "L’objectif de révision n’est pas clairement formulé ou atteignable."],
    ["rev-correction", "Correction", "revision", "revision/correction.svg", "La correction est faite."],
    ["rev-modification", "Modification", "revision", "revision/modification.svg", "La modification apportée est une amélioration significative."],
    ["rev-amelioration", "Amélioration", "revision", "revision/amelioration.svg", "L’amélioration apportée est créative et originale."]
];
const ENTETE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round">';

function monter(stockInitial = {}) {
    const stock = structuredClone(stockInitial);
    const ecritures = [];
    const win = { addEventListener() {}, removeEventListener() {} };
    class ImageStub { constructor() { this.src = ''; } addEventListener() {} removeEventListener() {} }
    const db = { ready: false, getSync: (k, d) => (k in stock ? stock[k] : d), setSync: (k, v) => { ecritures.push(k); stock[k] = v; } };
    chargerScript('js/travaux-outils.js', { db, Image: ImageStub }, win);
    win.travauxOutils.rechargerTamponsPersonnalises();
    return { o: win.travauxOutils, stock, ecritures };
}
const offerts = (o) => o.obtenirAutocollants().filter((a) => !a.custom && !a.legacy && a.categorie !== 'jeton');

describe('Le jeu fourni : 35 tampons en 4 catégories, ceux de l\'export', () => {
    const { o, stock, ecritures } = monter();
    it('les 35 tampons, dans l\'ordre, avec leur nom, leur catégorie, leur fichier et leur phrase', () => {
        expect(JEU).toHaveLength(35);
        const phrases = o.obtenirRetroactionsObservations();
        expect(offerts(o).map((a) => [a.id, a.nom, a.categorie, a.fichier, phrases[a.id]])).toEqual(JEU);
    });
    it('quatre catégories, dans cet ordre, sous ces noms ; Signalement en rouge, Révision en vert', () => {
        expect(o.obtenirOrdreCategories()).toEqual(['action', 'observations', 'signalement', 'revision']);
        const noms = o.obtenirNomsCategories();
        expect(['action', 'observations', 'signalement', 'revision'].map((c) => noms[c])).toEqual(['Opérations', 'Analyse', 'Signalement', 'Révision']);
        expect(o.obtenirCouleursCategories()).toEqual({ signalement: '#ff0000', revision: '#22c55e' });
    });
    it('chaque dessin existe, au format maison : grille de 24, trait 1,2, couleur du texte, un titre, rien d\'autre', () => {
        for (const [id, nom, , fichier] of JEU) {
            expect(existsSync(path.join(RACINE, 'autocollants', fichier)), fichier).toBe(true);
            const dessin = lire('autocollants/' + fichier).trim();
            expect(dessin.startsWith(ENTETE + '<title>' + nom + '</title>'), fichier).toBe(true);
            expect(dessin.split('\n'), fichier).toHaveLength(1);
            expect(dessin, fichier).not.toMatch(/#[0-9a-fA-F]{3,6}|<metadata|<style|<defs|class=|<!--|<\?xml|stroke-width="(1\.5|2|3)"/);
            expect(o.imageDuTampon(id)).toEqual({ src: 'autocollants/' + fichier, emoji: false });
        }
        expect(new Set(JEU.map((t) => t[3])).size, 'un fichier par tampon').toBe(35);
    });
    // ↻ 24 déc. 2026 (lot E de la 1.301, Grégoire : « Oui, on retire ») : les fichiers `icons8-*` sont sortis du dépôt, LICENSE.md ne les nomme plus.
    it('aucun dessin fourni ne s\'appelle `icons8-*`, et le dépôt n\'en garde aucun', () => {
        expect(JEU.filter((t) => /icons8/.test(t[3]))).toEqual([]);
        expect(lire('LICENSE.md')).not.toContain('sous la licence d\'Icons8');
        for (const d of ['autocollants', 'icons', 'icons/inutilisees']) {
            expect(readdirSync(path.join(RACINE, d)).filter((n) => /icons8/i.test(n)), d).toEqual([]);
        }
    });
    it('rien n\'est écrit : le jeu fourni se lit, il ne se range chez personne', () => {
        expect(ecritures).toEqual([]);
        expect(stock).toEqual({});
    });
});

describe('Ce qui était déjà posé sur une copie reste lu', () => {
    it('« Soupçon IA » garde son identifiant ; l\'étudiant·e le lit sous « Signalement », avec la même phrase', () => {
        const { o } = monter();
        expect(o.observationsDesTampons({ 'obs-soupcon': 1 })).toEqual([{ id: 'signalement', nom: 'Signalement',
            tampons: [{ id: 'obs-soupcon', nom: 'Soupçon IA', texte: "Il y a un soupçon d'utilisation non permise de l'intelligence artificielle.", nombre: 1 }] }]);
    });
    it('les quatre tampons de « Compréhension » sortent de la palette, pas des copies : nom, image et phrase d\'avant', () => {
        const { o } = monter();
        expect(offerts(o).filter((a) => a.categorie === 'comprehension')).toEqual([]);
        const lus = o.observationsDesTampons({ 'comp-uni': 1, 'comp-etendu': 2, 'obs-hoc': 1 });
        expect(lus.map((c) => [c.id, c.nom])).toEqual([['observations', 'Analyse'], ['comprehension', 'Compréhension']]);
        expect(lus[1].tampons).toEqual([
            { id: 'comp-uni', nom: 'Unistructurel', texte: 'Quelques concepts sont identifiés isolément.', nombre: 1 },
            { id: 'comp-etendu', nom: 'Étendu', texte: "Les concepts sont intégrés et étendus à d'autres contextes.", nombre: 2 }]);
        for (const n of ['uni', 'multi', 'relationnel', 'etendu']) {
            expect(o.imageDuTampon('comp-' + n).src).toBe('autocollants/solo/comprehension-' + n + '.svg');
            expect(existsSync(path.join(RACINE, 'autocollants', 'solo', 'comprehension-' + n + '.svg'))).toBe(true);
        }
    });
    it('les douze anciens tampons (Qualité, Diagnostic) restent connus, comme avant', () => {
        const { o } = monter();
        expect(o.obtenirAutocollants().filter((a) => a.legacy && a.categorie !== 'comprehension').map((a) => a.id)).toEqual(['bien', 'tres-bien', 'brillant',
            'bon-lien', 'manque-lien', 'confusion', 'repetitif', 'preuve-absente', 'citation', 'approfondir', 'procedes', 'attention']);
    });
});

describe('Un espace qui avait déjà enregistré la fenêtre des tampons garde ses mots', () => {
    const ANCIEN = {
        nomsCategoriesTampons: { action: 'Opérations', comprehension: 'Compréhension', observations: 'Observations' },
        personnalisationObservations: { 'obs-hoc': { nom: 'Id. directrice' } },
        retroactionsObservations: { 'obs-hoc': "L'idée directrice n'est pas adéquatement identifiée." },
        couleursCategories: { observations: '#123456', signalement: '#000001' }
    };
    const { o, stock, ecritures } = monter(ANCIEN);
    it('« Observations » et « Id. directrice » restent, avec sa phrase ; rien n\'est réécrit', () => {
        expect(o.observationsDesTampons({ 'obs-hoc': 1 })).toEqual([{ id: 'observations', nom: 'Observations',
            tampons: [{ id: 'obs-hoc', nom: 'Id. directrice', texte: ANCIEN.retroactionsObservations['obs-hoc'], nombre: 1 }] }]);
        expect(ecritures).toEqual([]);
        expect(stock).toEqual(ANCIEN);
    });
    it('les deux catégories neuves ont un nom, pas leur identifiant ; sa couleur à lui prime', () => {
        const noms = o.obtenirNomsCategories();
        expect([noms.signalement, noms.revision]).toEqual(['Signalement', 'Révision']);
        expect(o.obtenirCouleursCategories()).toEqual({ observations: '#123456', signalement: '#000001', revision: '#22c55e' });
    });
    it('il reçoit les tampons neufs, à la suite, avec leur phrase', () => {
        expect(o.observationsDesTampons({ 'rev-revise': 1 })[0].tampons[0]).toEqual({ id: 'rev-revise', nom: 'Révisé',
            texte: 'La révision linguistique est correcte et adéquatement justifiée.', nombre: 1 });
    });
});

describe('Ce que l\'application dit de « Compréhension » suit le retrait', () => {
    it('la palette ne lit plus la préférence SOLO et n\'offre plus le bouton du guide', () => {
        const source = lire('js/travaux-outils.js');
        expect(source.length).toBeGreaterThan(100000);
        expect(source).not.toContain("catId === 'comprehension'");
        expect(source).toContain("var CATEGORIES_BUILTIN = ['action', 'observations', 'signalement', 'revision'];");
    });
    it('ni la case des préférences, ni l\'aide, ni le guide SOLO ne promettent ces tampons', () => {
        const page = lire('index.html');
        expect(page).toContain('Activer l\'observation de la structure des résultats d\'apprentissage');
        expect(page).not.toMatch(/catégorie «(&nbsp;| )Compréhension(&nbsp;| )»/);
        expect(lire('js/guides-pedagogiques.js')).not.toMatch(/tampons SOLO|catégorie « ?Compréhension|Avec les tampons de la palette/);
    });
    it('le PDF de synthèse colore les deux catégories neuves', () => {
        expect(lire('js/synthese-retroaction-data.js')).toMatch(/signalement:\s+'#ff0000',\s+revision:\s+'#22c55e'/);
    });
});
