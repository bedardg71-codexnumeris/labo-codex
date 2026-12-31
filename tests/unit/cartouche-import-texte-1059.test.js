import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// =====================================================================
// #1059 — « IMPORTER DEPUIS UN FICHIER TEXTE » ÉCRIT EN BASE (22 déc. 2026)
// =====================================================================
// L'import dans une cartouche ouverte ne remplissait que la mémoire, puis annonçait un succès : pour une
// cartouche déjà créée, rien n'était gardé. Second défaut : après un niveau laissé vide, la ligne du niveau
// suivant se collait au niveau vide. Le fichier lu ici a la forme exacte que remet le skill
// « construire-cartouche-de-retroaction » (titre « # », un bloc « ## » par critère, « --- » entre eux).
// Contenu fictif.

const CRITERES = [{ id: 'CR_1', nom: '1.1 Pertinence des thèmes' }, { id: 'CR_2', nom: 'Français écrit (langue)' }];
const NIVEAUX = [{ code: '0' }, { code: 'I' }, { code: 'D' }, { code: 'M' }, { code: 'E' }];
const CLE = 'a2026_cartouches_GR_1';

/** Le texte du skill : une ligne par niveau, y compris un niveau laissé vide (rien après les deux-points). */
const DU_SKILL = [
    '# Cartouche A1',
    '',
    '## 1.1 Pertinence des thèmes',
    '',
    '**1.1 Pertinence des thèmes (0)** : Données insuffisantes.',
    '**1.1 Pertinence des thèmes (I)** :',
    '**1.1 Pertinence des thèmes (D)** : Les thèmes relevés tiennent au texte.',
    '**1.1 Pertinence des thèmes (M)** : Chaque thème est appuyé par un passage.',
    '**1.1 Pertinence des thèmes (E)** : ',
    '',
    '---',
    '',
    '## Français écrit (langue)',
    '',
    '**Français écrit (langue) (0)** : Données insuffisantes.',
    '**Français écrit (langue) (M)** : La langue est juste.'
].join('\n');

const elementFictif = () => ({ innerHTML: '', textContent: '', value: '', style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    querySelector: () => null, querySelectorAll: () => [], appendChild() {}, addEventListener() {}, setAttribute() {}, removeAttribute() {} });

/**
 * Importe `texte` dans une cartouche ouverte. `enBase` : la cartouche a sa place en stockage.
 * Rend la mémoire, le stock, les annonces et les questions posées.
 */
async function importer(texte, { enBase = true, dejaEcrits = {}, accord = true } = {}) {
    const ouverte = { id: 'CART_1', grilleId: 'GR_1', criteres: CRITERES, niveaux: NIVEAUX, commentaires: { ...dejaEcrits } };
    const stock = { [CLE]: enBase ? [{ id: 'CART_1', grilleId: 'GR_1', commentaires: { ...dejaEcrits } }, { id: 'CART_2', commentaires: { CR_1_M: 'Autre.' } }] : [] };
    const annonces = [];
    const questions = [];
    let fini;
    const termine = new Promise((r) => { fini = r; });
    const dire = (genre) => (titre, details) => { annonces.push(genre + ' : ' + titre + (details ? ' | ' + details : '')); };
    const win = chargerScript('js/cartouches.js', {
        db: { get: async (k) => stock[k] || null, getSync: (k, d) => (k in stock ? stock[k] : (d !== undefined ? d : null)), set: async () => {}, setSync: () => {} },
        // Le même contrat que modes.js : le mutateur rend la valeur à écrire, ou `undefined` pour ne rien écrire.
        modifierEtAnnoncer: async (k, mutateur) => {
            const rendu = mutateur(JSON.parse(JSON.stringify(stock[k] || [])));
            if (rendu !== undefined) stock[k] = rendu;
            return rendu;
        },
        cle: (k) => 'a2026_' + k,
        echapperHtml: (t) => String(t == null ? '' : t),
        alert: (m) => { annonces.push('alerte : ' + m); fini(); },
        notifications: { succes: dire('succès'), warning: dire('avis'), erreur: dire('erreur'), info: () => {} },
        uiDialogues: { confirmerAction: async (o) => { questions.push(o); return accord; } },
        cartoucheActuel: ouverte,
        calculerPourcentageComplete: async () => {},
        FileReader: function () { this.readAsText = (f) => { Promise.resolve(this.onload({ target: { result: f.contenu } })).then(fini); }; },
        document: { getElementById: () => elementFictif(), querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
                    createElement: () => elementFictif() }
    });
    const champ = { files: [{ contenu: texte }], value: 'c:/fichier.md' };
    win.importerCartoucheDepuisTxt({ target: champ });
    await termine;
    return { memoire: ouverte.commentaires, stock: stock[CLE], annonces, questions, champ };
}

describe('#1059 — l\'import d\'un fichier texte dans une cartouche déjà créée', () => {
    it('LE CAS VÉCU : les commentaires sont ÉCRITS EN BASE, et l\'annonce le dit', async () => {
        const { stock, memoire, annonces, questions, champ } = await importer(DU_SKILL);
        const enBase = stock.find(c => c.id === 'CART_1').commentaires;
        expect(enBase).toEqual({
            CR_1_0: 'Données insuffisantes.',
            CR_1_D: 'Les thèmes relevés tiennent au texte.',
            CR_1_M: 'Chaque thème est appuyé par un passage.',
            CR_2_0: 'Données insuffisantes.',
            CR_2_M: 'La langue est juste.'
        });
        expect(memoire).toEqual(enBase);
        expect(annonces).toEqual(['succès : 5 commentaires importés et enregistrés']);
        expect(questions).toEqual([]);                 // rien n'était écrit : aucune question
        expect(champ.value).toBe('');                  // le même fichier peut être choisi de nouveau
        // La cartouche voisine de la même grille n'est pas touchée.
        expect(stock.find(c => c.id === 'CART_2').commentaires).toEqual({ CR_1_M: 'Autre.' });
    });

    it('un niveau laissé vide reste vide : la ligne suivante garde SON niveau', async () => {
        const { stock } = await importer(DU_SKILL);
        const enBase = stock.find(c => c.id === 'CART_1').commentaires;
        expect(enBase).not.toHaveProperty('CR_1_I');
        expect(enBase).not.toHaveProperty('CR_1_E');
        expect(enBase.CR_1_D).toBe('Les thèmes relevés tiennent au texte.');
        expect(JSON.stringify(enBase)).not.toContain('**');
    });

    it('un niveau laissé vide dans le fichier n\'efface pas le commentaire déjà écrit', async () => {
        const { stock, questions } = await importer(DU_SKILL, { dejaEcrits: { CR_1_I: 'Déjà là.' } });
        expect(stock.find(c => c.id === 'CART_1').commentaires.CR_1_I).toBe('Déjà là.');
        expect(questions).toEqual([]);
    });

    it('avant de remplacer un commentaire déjà écrit, l\'import demande ; un refus n\'écrit rien', async () => {
        const dejaEcrits = { CR_1_D: 'Ancien texte.', CR_2_M: 'La langue est juste.' };   // le second est identique : il ne compte pas
        const refus = await importer(DU_SKILL, { dejaEcrits, accord: false });
        expect(refus.questions).toHaveLength(1);
        expect(refus.questions[0].message).toBe('Ce fichier remplace 1 commentaire déjà écrit dans cette cartouche. Les commentaires que le fichier laisse vides ne changent pas.');
        expect(refus.stock.find(c => c.id === 'CART_1').commentaires).toEqual(dejaEcrits);
        expect(refus.memoire).toEqual(dejaEcrits);
        expect(refus.annonces).toEqual([]);

        const oui = await importer(DU_SKILL, { dejaEcrits, accord: true });
        expect(oui.stock.find(c => c.id === 'CART_1').commentaires.CR_1_D).toBe('Les thèmes relevés tiennent au texte.');
    });

    it('une cartouche pas encore créée : rien en base, et l\'annonce n\'est PAS un succès', async () => {
        const { stock, memoire, annonces } = await importer(DU_SKILL, { enBase: false });
        expect(stock).toEqual([]);
        expect(Object.keys(memoire)).toHaveLength(5);
        expect(annonces).toEqual(['avis : 5 commentaires importés, pas encore enregistrés | Touche « Créer la cartouche » pour les garder.']);
    });

    it('un critère ou un niveau que la cartouche n\'a pas est NOMMÉ, et son texte ne se colle nulle part', async () => {
        const texte = DU_SKILL + '\n**Français écrit (langue) (NA)** : Hors échelle.\n\n---\n\n## Originalité\n\n**Originalité (M)** : Inconnu.';
        const { stock, annonces } = await importer(texte);
        expect(stock.find(c => c.id === 'CART_1').commentaires.CR_2_M).toBe('La langue est juste.');
        expect(annonces).toEqual([
            'succès : 5 commentaires importés et enregistrés',
            'avis : Des lignes du fichier n\'ont pas été importées | Critères du fichier absents de la grille : « Originalité ». Niveaux du fichier absents de l\'échelle : « NA ».'
        ]);
    });
});

// 30 déc. 2026 (1.318) : la réponse d'une IA copiée de la conversation perd ses astérisques, ou garde puces, titres et bloc de code.
describe('une réponse d\'IA recopiée dans un fichier texte', () => {
    const { lireCommentairesTexte: lire } = chargerScript('js/cartouches.js', { document: { addEventListener() {}, getElementById: () => null } });
    const deux = { CR_1_I: 'Un.', CR_2_M: 'Deux.' };
    it.each([
        ['sans astérisques', '1.1 Pertinence des thèmes (I) : Un.\n\nFrançais écrit (langue) (M) : Deux.'],
        ['en puces', '- **1.1 Pertinence des thèmes (I)** : Un.\n• Français écrit (langue) (M) : Deux.'],
        ['en titres', '### 1.1 Pertinence des thèmes (I)\n\nUn.\n\n### Français écrit (langue) (M)\n\nDeux.'],
        ['dans un bloc de code', '```markdown\n**1.1 Pertinence des thèmes (I)** : Un.\n**Français écrit (langue) (M)** : Deux.\n```'],
        ['avec un tiret à la place des deux-points', '**1.1 Pertinence des thèmes (I)** – Un.\n**Français écrit (langue) (M)** — Deux.']
    ])('%s : les deux commentaires, sans signe de plus', (_, texte) => expect(lire(texte, CRITERES, NIVEAUX).commentaires).toEqual(deux));
    it('une phrase qui ressemble à une étiquette reste du texte', () =>
        expect(lire('**1.1 Pertinence des thèmes (I)** : Un.\nVois la règle (M) : elle suffit.', CRITERES, NIVEAUX).commentaires).toEqual({ CR_1_I: 'Un. Vois la règle (M) : elle suffit.' }));
});
