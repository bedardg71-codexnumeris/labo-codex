import { describe, it, expect, beforeAll } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// =====================================================================
// IMPORTER UNE CARTOUCHE .md / .txt DEPUIS LA BIBLIOTHÈQUE (22 déc. 2026)
// =====================================================================
// Le bilan de lecture : ce que Luciole a reconnu, et chaque écart nommé. La fenêtre et l'écriture sont
// éprouvées dans le vrai index.html par integration/cartouche-import-texte-bibliotheque.spec.js.
// Contenu fictif.

const GRILLE = { id: 'GR_1', nom: 'Grille fictive', criteres: [{ id: 'CR_1', nom: '1.1 Pertinence des thèmes' }, { id: 'CR_2', nom: 'Précision de l\'HOC' }] };
const ECHELLE = { id: 'ECH_1', nom: 'Échelle fictive', niveaux: [{ code: '0' }, { code: 'I' }, { code: 'M' }] };

const fichier = (criteres, codes) => '# Ma cartouche\n\n' + criteres.map(c =>
    '## ' + c + '\n\n' + codes.map(n => `**${c} (${n})** : Texte ${n} de ${c}.`).join('\n')).join('\n\n---\n\n');
const COMPLET = fichier(['1.1 Pertinence des thèmes', 'Précision de l\'HOC'], ['0', 'I', 'M']);

let win, api;
beforeAll(() => {
    win = chargerScript('js/cartouches.js', {
        db: { get: async () => null, getSync: (k, d) => d, set: async () => {}, setSync: () => {} },
        cle: (k) => 'a2026_' + k,
        echapperHtml: (t) => String(t),
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} }
    });
    win = chargerScript('js/cartouches-import-texte.js', {}, win);
    api = win.cartoucheImportTexte;
});

describe('le bilan de lecture', () => {
    it('un fichier qui concorde : tout est reconnu, aucun écart', () => {
        const b = api.analyser(COMPLET, GRILLE, ECHELLE);
        expect(b.resume).toBe('6 commentaires reconnus sur 6.');
        expect(b.ecarts).toEqual([]);
        expect(b.lu.commentaires.CR_2_0).toBe('Texte 0 de Précision de l\'HOC.');
    });

    it('un critère absent de la grille est nommé, comme celui que le fichier laisse vide', () => {
        const b = api.analyser(fichier(['1.1 Pertinence des thèmes', 'Orthographe'], ['0', 'I', 'M']), GRILLE, ECHELLE);
        expect(b.resume).toBe('3 commentaires reconnus sur 6.');
        expect(b.ecarts).toEqual([
            'Critères du fichier absents de la grille : « Orthographe ».',
            'Critères de la grille sans aucun commentaire : « Précision de l\'HOC ».'
        ]);
    });

    it('un niveau absent de l\'échelle est nommé, et son texte ne se colle pas au commentaire précédent', () => {
        const b = api.analyser(fichier(['1.1 Pertinence des thèmes', 'Précision de l\'HOC'], ['0', 'I', 'M', 'E']), GRILLE, ECHELLE);
        expect(b.resume).toBe('6 commentaires reconnus sur 8.');
        expect(b.ecarts).toEqual(['Niveaux du fichier absents de l\'échelle : « E ».']);
        expect(b.lu.commentaires.CR_1_M).toBe('Texte M de 1.1 Pertinence des thèmes.');
    });

    it('un rapprochement de noms et un commentaire écrit deux fois se disent', () => {
        const b = api.analyser(COMPLET.replaceAll('1.1 Pertinence des thèmes', 'Pertinence') + '\n**Précision de l\'HOC (M)** : Bis.', GRILLE, ECHELLE);
        expect(b.ecarts).toEqual([
            '« Pertinence » sera rangé sous le critère « 1.1 Pertinence des thèmes ».',
            'Écrits plus d\'une fois (le dernier est gardé) : « Précision de l\'HOC (M) ».'
        ]);
        expect(b.lu.commentaires.CR_2_M).toBe('Bis.');
    });

    it('un commentaire vide reste vide : il ne reçoit pas la ligne du niveau suivant', () => {
        const b = api.analyser(COMPLET.replace('Texte I de 1.1 Pertinence des thèmes.', ''), GRILLE, ECHELLE);
        expect(b.lu.commentaires).not.toHaveProperty('CR_1_I');
        expect(b.lu.commentaires.CR_1_M).toBe('Texte M de 1.1 Pertinence des thèmes.');
        expect(b.ecarts).toEqual(['Commentaires absents du fichier : « 1.1 Pertinence des thèmes (I) ».']);
    });

    it('un fichier sans commentaire le dit', () => {
        const b = api.analyser('# Des notes\n\nRien à lire ici.', GRILLE, ECHELLE);
        expect(b.lu.nbReconnus).toBe(0);
        expect(b.resume).toBe('Aucun commentaire lu dans ce fichier.');
    });
});

describe('le nom et le type du fichier', () => {
    it('le titre du fichier, sinon le nom du fichier', () => {
        expect(api.nomPropose(COMPLET, 'x.md')).toBe('Ma cartouche');
        expect(api.nomPropose('## Critère\n', 'cartouche-a1.md')).toBe('cartouche-a1');
    });
    it('.md, .txt et .text ; ni .json ni .lcz', () => {
        expect(['a.md', 'A.TXT', 'a.text', 'a.json', 'a.lcz'].map(name => api.estFichierTexte({ name }))).toEqual([true, true, true, false, false]);
    });
});

it('#1059 — dans une cartouche ouverte aussi, une ligne d\'un niveau inconnu ne se colle pas au commentaire précédent', () => {
    const lu = win.lireCommentairesTexte('**Structure (M)** : Clair.\n**Note (A24)** : à revoir.', [{ id: 'C', nom: 'Structure' }], ECHELLE.niveaux);
    expect(lu.commentaires.C_M).toBe('Clair.');
    expect(lu.niveauxInconnus).toEqual(['A24']);
});
