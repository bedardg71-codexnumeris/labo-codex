import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// Sentinelle #531 (26 août 2026) — LE MODÈLE SE RELIT, ET LES CODES VIENNENT DE
// L'ÉCHELLE.
//
// Demande de Grégoire : télécharger un squelette de cartouche construit depuis la
// grille et l'échelle choisies, le faire remplir par une IA, le réimporter.
//
// ⚠⚠ CE QUI BLOQUAIT. Trois fonctions d'import lisaient le code de niveau avec
// une classe EN DUR, et pas la même :
//     importerCartoucheDepuisTxt  →  ([IDME0])   le zéro passe
//     importerCommentaires        →  ([IDME])    le zéro est REJETÉ
//     parserMarkdownCartouche     →  ([IDME])    le zéro est REJETÉ   (retirée depuis : #469, 1.305)
// L'échelle de Grégoire est « 0-IDME (5 niv.) » : selon le bouton emprunté, ses
// commentaires de niveau 0 revenaient ou disparaissaient en silence. Un modèle
// livré sans corriger cela aurait été un fichier que l'application ne sait pas
// relire complètement.
//
// ⮕ CE QUE CE BANC TIENT : l'ALLER-RETOUR. Un modèle rempli doit se relire
// entièrement, sur une échelle quelconque — pas seulement sur IDME.

function monter() {
    const globaux = {
        db: { get: async () => null, getSync: (k, d) => (d !== undefined ? d : null),
              set: async () => {}, setSync: () => {} },
        cle: (k) => 'a2026_' + k,
        echapperHtml: (t) => String(t == null ? '' : t),
        alert: () => {}, confirm: () => true,
        notifications: { succes: () => {}, erreur: () => {}, info: () => {}, avertissement: () => {} },
        cartoucheActuel: null,
        calculerPourcentageComplete: async () => {},
        document: { getElementById: () => null, querySelector: () => null,
                    querySelectorAll: () => [], addEventListener() {},
                    createElement: () => ({ style: {}, classList: { add() {}, remove() {} } }) }
    };
    return chargerScript('js/cartouches.js', globaux);
}

const CRITERES = [
    { id: 'CR_1', nom: 'Structure' },
    { id: 'CR_2', nom: 'Rigueur' }
];

// ↻ #469 (1.305, 27 déc. 2026) : `lireLigneCommentaire` et `parserMarkdownCartouche`, sans appelant dans
// l'application, sont retirées. La règle que ce banc tient (les codes viennent de l'échelle, un modèle rempli
// se relit en entier) passe désormais par le CHEMIN VIVANT : `lireCommentairesTexte`, la lecture unique des
// deux imports de texte (dans une cartouche ouverte et depuis la bibliothèque). Elle range par id de critère.
function lireUneLigne(win, ligne, niveaux) {
    const lu = win.lireCommentairesTexte(ligne, CRITERES, niveaux);
    const cles = Object.keys(lu.commentaires);
    if (cles.length !== 1) return null;
    const critere = CRITERES.find(c => cles[0].startsWith(c.id + '_'));
    return { critere: critere.nom, niveau: cles[0].slice(critere.id.length + 1), commentaire: lu.commentaires[cles[0]] };
}

/* --------------------------------- A — les codes viennent de l'échelle */

describe('#531 · A — la lecture s\'adapte à l\'échelle, quelle qu\'elle soit', () => {

    it('A.a LE CAS DE GRÉGOIRE : le niveau « 0 » de son échelle 0-IDME est lu', () => {
        const win = monter();
        const niveaux = [{ code: '0' }, { code: 'I' }, { code: 'D' }, { code: 'M' }, { code: 'E' }];
        const lu = lireUneLigne(win, '**Structure (0)** : Rien de déposé.', niveaux);
        expect(lu, 'avant #531, la classe [IDME] rejetait le zéro').toBeTruthy();
        expect(lu.niveau).toBe('0');
        expect(lu.commentaire).toBe('Rien de déposé.');
    });

    it('A.b une échelle A/B/C/D est lue aussi — aucun chemin ne la lisait avant', () => {
        const win = monter();
        const niveaux = [{ code: 'A' }, { code: 'B' }, { code: 'C' }, { code: 'D' }];
        const lu = lireUneLigne(win, '**Rigueur (B)** : Bien, avec des écarts.', niveaux);
        expect(lu).toBeTruthy();
        expect(lu.niveau).toBe('B');
    });

    it('A.c LE PIÈGE DES CODES LONGS : « M+ » n\'est pas lu comme « M »', () => {
        // Un code peut faire trois caractères (maxlength="3"). Une classe [...]
        // aurait tronqué ; l'alternance est triée par longueur décroissante.
        const win = monter();
        const niveaux = [{ code: 'M' }, { code: 'M+' }];
        const lu = lireUneLigne(win, '**Structure (M+)** : Au-delà de la maîtrise.', niveaux);
        expect(lu.niveau).toBe('M+');
    });

    it('A.d un code contenant un caractère de regex est échappé', () => {
        const win = monter();
        expect(lireUneLigne(win, '**Structure (A.1)** : ok', [{ code: 'A.1' }]).niveau).toBe('A.1');
        // et « A.1 » ne doit pas se faire passer pour « AX1 »
        expect(lireUneLigne(win, '**Structure (AX1)** : ok', [{ code: 'A.1' }])).toBeNull();
        expect(win.lireCommentairesTexte('**Structure (AX1)** : ok', CRITERES, [{ code: 'A.1' }]).niveauxInconnus).toEqual(['AX1']);
    });

    it('A.e sans niveaux, `codesNiveauxPourLecture` ne devine pas : elle rend null, et l\'appelant décide', () => {
        const win = monter();
        // ↻ #469 : l'ancien lecteur d'une ligne rendait null sans niveaux. Le lecteur vivant, lui, décide de se
        // replier sur les codes du français (« IDME0 », #1059) : c'est écrit chez lui, pas dans cette fonction.
        expect(win.codesNiveauxPourLecture([])).toBeNull();
    });
});

/* ------------------------------- B — l'aller-retour, qui est tout l'enjeu */

describe('#531 · B — un modèle rempli se relit ENTIÈREMENT', () => {

    it('B.a LE CAS QUI PORTE LE SENS : écrire puis relire ne perd aucune case', () => {
        const win = monter();
        const niveaux = [{ code: '0' }, { code: 'I' }, { code: 'M' }];
        const commentaires = {
            'CR_1_0': 'Rien de déposé.',
            'CR_1_I': 'Le plan manque.',
            'CR_1_M': 'Structure claire.',
            'CR_2_0': 'Sans objet.',
            'CR_2_I': 'Des imprécisions.',
            'CR_2_M': 'Méthode respectée.'
        };
        // On écrit la matrice avec la MÊME fonction que le modèle et l'export.
        const texte = win.lignesMatriceCartouche(CRITERES, niveaux, commentaires).join('\n');
        const relu = win.lireCommentairesTexte(texte, CRITERES, niveaux).commentaires;

        // Le lecteur vivant range par id de critère : ce qui revient est la matrice de départ, case pour case.
        expect(relu).toEqual(commentaires);
        expect(relu['CR_2_0'], 'le niveau 0 revient').toBe('Sans objet.');
        expect(Object.keys(relu), 'les six cases').toHaveLength(6);
    });

    it('B.b un modèle VIDE ne produit aucun commentaire fantôme', () => {
        const win = monter();
        const niveaux = [{ code: 'I' }, { code: 'M' }];
        const texte = win.lignesMatriceCartouche(CRITERES, niveaux, {}).join('\n');
        expect(texte, 'les lignes existent, prêtes à remplir').toContain('**Structure (I)** : ');
        expect(Object.keys(win.lireCommentairesTexte(texte, CRITERES, niveaux).commentaires),
               'mais rien n\'est importé').toEqual([]);
    });

    it('B.c la structure est écrite UNE fois, partagée par le modèle et l\'export', () => {
        // Deux copies divergeraient, et un modèle qui ne se relit pas ne sert à
        // rien. C'est la couture que ce cas surveille.
        const win = monter();
        expect(typeof win.lignesMatriceCartouche).toBe('function');
        const lignes = win.lignesMatriceCartouche(CRITERES, [{ code: 'I' }], {});
        expect(lignes[0]).toBe('## Structure');
        expect(lignes.some(l => l === '---'), 'séparateur entre critères').toBe(true);
    });
});
