/**
 * #1091 (1.296, lot C ; consigne du 23 déc. 2026) — une grille dont un critère porte des descripteurs pour plus de
 * 20 niveaux, ou une échelle de plus de 10 niveaux, ne passe pas la validation du fichier de partage. L'export
 * s'arrêtait à l'auto-contrôle, avec un message qui renvoyait à la console. Il le dit maintenant AVANT la fenêtre
 * de partage, en nommant le critère ou l'échelle. La saisie n'est pas bridée. Textes PROPOSÉS, à valider.
 *
 *   cd tests && npx vitest run unit/partage-trop-de-niveaux-1091.test.js
 *
 * Sur les modules RÉELS : schémas, format, validation, export. Break-tests : journal en fin de fichier.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const parNiveau = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['N' + i, 'Texte fictif ' + i]));
const critere = (id, nom, nb) => ({ id, nom, type: 'holistique', ponderation: 50, descripteurs: { parNiveau: parNiveau(nb) } });
const niveaux = (n) => Array.from({ length: n }, (_, i) => ({ code: 'N' + i, nom: 'Niveau ' + i, min: i, max: i + 1, couleur: '#000000' }));

const G_OK = { id: 'g-ok', nom: 'Grille fictive', criteres: [critere('c1', 'Structure fictive', 20), critere('c2', 'Style fictif', 3)] };
const G_UN = { id: 'g-un', nom: 'Grille trop décrite', criteres: [critere('c1', 'Structure fictive', 21), critere('c2', 'Style fictif', 3)] };
const G_DEUX = { id: 'g-deux', nom: 'Grille très décrite', criteres: [critere('c1', 'Structure fictive', 21), critere('c2', 'Style fictif', 25)] };
const E_OK = { id: 'e-ok', nom: 'Échelle fictive', niveaux: niveaux(10) };
const E_TROP = { id: 'e-trop', nom: 'Échelle à onze niveaux', niveaux: niveaux(11) };

let w; let alertes; let appels; let grilles; let echelles;
beforeEach(() => {
    alertes = []; appels = [];
    grilles = [G_OK, G_UN, G_DEUX]; echelles = [E_OK, E_TROP];
    const db = { getSync: (k, d) => (d !== undefined ? d : null), setSync() {} };
    w = chargerScript('js/partage-schemas.js', { db });
    chargerScript('js/partage-format.js', { db }, w);
    chargerScript('js/partage-validation.js', { db }, w);
    chargerScript('js/partage-export.js', { db, alert: (m) => alertes.push(m) }, w);
    w.alert = (m) => alertes.push(m);
    w.partageFormat.LECTEURS_UTILISATEUR.grilleParId = (id) => grilles.find((g) => g.id === id) || null;
    w.partageFormat.LECTEURS_UTILISATEUR.echelleParId = (id) => echelles.find((e) => e.id === id) || null;
    w.partageFormat.LECTEURS_UTILISATEUR.cartouchesDeGrille = () => [];
    const reel = w.partageFormat.rassemblerDependances;
    w.partageFormat.rassemblerDependances = (...a) => { appels.push('rassembler'); return reel(...a); };
});
const message = (e, t, l) => w.partageExport.messageTropDeNiveaux(e, t, l);

describe('#1091 · LE CONSTAT : sans la garde, le fichier serait refusé par notre propre validation', () => {
    it('un critère à 21 descripteurs : le paquet construit ne passe pas l\'auto-contrôle ; à 20, il passe', () => {
        const construire = (g) => w.partageValidation.validerPackage(
            w.partageFormat.construirePackage(g, { type: 'grille', identiteAuteur: 'Émettrice fictive' }));
        expect(construire(G_UN).valide).toBe(false);
        expect(construire(G_OK).valide).toBe(true);
    });

    it('une échelle de 11 niveaux : refusée ; de 10, acceptée', () => {
        const construire = (e) => w.partageValidation.validerPackage(
            w.partageFormat.construirePackage(e, { type: 'echelle', identiteAuteur: 'Émettrice fictive' }));
        expect(construire(E_TROP).valide).toBe(false);
        expect(construire(E_OK).valide).toBe(true);
    });
});

describe('#1091 · le message nomme ce qui dépasse', () => {
    it('(a) grille, un critère : la phrase proposée (T10), mot pour mot', () => {
        expect(message(G_UN, 'grille')).toBe(
            'Le critère « Structure fictive » a des descripteurs pour plus de 20 niveaux. Retire ceux qui ne servent plus avant de partager.');
    });

    it('(b) grille, deux critères : le pluriel', () => {
        expect(message(G_DEUX, 'grille')).toBe(
            'Les critères « Structure fictive » et « Style fictif » ont des descripteurs pour plus de 20 niveaux. Retire ceux qui ne servent plus avant de partager.');
    });

    it('(c) cartouche ou production : la grille emportée est nommée', () => {
        const attendu = 'Dans la grille « Grille trop décrite », le critère « Structure fictive » a des descripteurs pour plus de 20 niveaux. '
            + 'Retire ceux qui ne servent plus avant de partager.';
        expect(message({ id: 'ct', grilleId: 'g-un' }, 'cartouche')).toBe(attendu);
        expect(message({ id: 'p', grilleId: 'g-un' }, 'production')).toBe(attendu);
    });

    it('(d) échelle seule, et échelle emportée par une pratique', () => {
        const attendu = 'L\'échelle « Échelle à onze niveaux » a plus de 10 niveaux. Retire ceux qui ne servent plus avant de partager.';
        expect(message(E_TROP, 'echelle')).toBe(attendu);
        expect(message({ id: 'pr', nom: 'Pratique fictive', configuration: { echelleId: 'e-trop' } }, 'pratique')).toBe(attendu);
    });

    it('(e) à la borne exacte, sans descripteurs, sans grille ou sans échelle : aucun refus', () => {
        expect(message(G_OK, 'grille')).toBe('');
        expect(message({ id: 'g', nom: 'Nue', criteres: [{ id: 'c', nom: 'Seul' }] }, 'grille')).toBe('');
        expect(message({ id: 'ct', grilleId: 'absente' }, 'cartouche')).toBe('');
        expect(message({ id: 'p' }, 'production')).toBe('');
        expect(message(E_OK, 'echelle')).toBe('');
        expect(message({ id: 'pr', configuration: {} }, 'pratique')).toBe('');
        expect(message({ id: 'pr', configuration: { echelleId: 'e-ok' } }, 'pratique')).toBe('');
        expect(message(null, 'grille')).toBe('');
    });

    it('(f) le compte est celui du fichier : une clé interne `_…` ou une valeur sans texte ne compte pas', () => {
        const par = parNiveau(20); par._brouillon = 'interne'; par.N99 = 42;
        expect(message({ id: 'g', nom: 'Limite', criteres: [{ id: 'c', nom: 'Seul', descripteurs: { parNiveau: par } }] }, 'grille')).toBe('');
    });

    it('(g) les lecteurs de l\'export servent (ré-export de « Partagés »)', () => {
        const lecteurs = { grilleParId: () => G_UN, cartouchesDeGrille: () => [], echelleParId: () => E_TROP };
        expect(message({ id: 'ct', grilleId: 'ailleurs' }, 'cartouche', lecteurs)).toMatch(/^Dans la grille « Grille trop décrite »/);
        expect(message({ id: 'pr', configuration: { echelleId: 'ailleurs' } }, 'pratique', lecteurs)).toMatch(/^L'échelle « Échelle à onze niveaux »/);
    });

    it('(h) les bornes viennent du schéma, pas d\'une copie', () => {
        w.partageSchemas.SCHEMA_ENTITE.grille.champs.criteres.schema.descripteurs.schema.parNiveau.maxCles = 2;
        expect(message(G_OK, 'grille')).toMatch(/pour plus de 2 niveaux/);
        w.partageSchemas.SCHEMA_ENTITE.echelle.champs.niveaux.max = 4;
        expect(message(E_OK, 'echelle')).toMatch(/a plus de 4 niveaux/);
    });
});

describe('#1091 · l\'export refuse AVANT la fenêtre de partage', () => {
    it('(i) grille : une alerte qui nomme le critère, rien de rassemblé, aucune fenêtre', async () => {
        await expect(w.partageExport.exporterEntite(G_UN, 'grille')).resolves.toBe(false);
        expect(alertes).toEqual([message(G_UN, 'grille')]);
        expect(alertes[0]).not.toMatch(/console/);
        expect(appels).toEqual([]);
    });

    it('(j) échelle et pratique : de même', async () => {
        await expect(w.partageExport.exporterEntite(E_TROP, 'echelle')).resolves.toBe(false);
        await expect(w.partageExport.exporterEntite({ id: 'pr', nom: 'Pratique fictive', configuration: { echelleId: 'e-trop' } }, 'pratique')).resolves.toBe(false);
        expect(alertes).toHaveLength(2);
        expect(appels).toEqual([]);
    });

    it('(k) LA GRILLE DONT L\'ÉCHELLE EST TROP LONGUE PART QUAND MÊME, sans cette échelle (#1090 tenu)', () => {
        const g = { id: 'g-ech', nom: 'Grille liée', criteres: [{ id: 'c1', nom: 'Structure fictive', ponderation: 100,
            descripteurs: { echelleId: 'e-trop', parNiveau: parNiveau(3) } }] };
        expect(message(g, 'grille')).toBe('');
        const pkg = w.partageFormat.construirePackage(g, { type: 'grille', identiteAuteur: 'Émettrice fictive' });
        expect(pkg.entites.echelles).toEqual([]);
        expect(w.partageValidation.validerPackage(pkg).valide).toBe(true);
    });
});

// BREAK-TESTS VÉRIFIÉS le 24 déc. 2026 (plans de travail/RAPPORT-2026-12-24-fichier-partage-lot-C.md) :
//   · la garde éteinte dans `exporterEntite` (`if (false && tropDeNiveaux)`) : (i) et (j) rouges ;
//   · le compte qui prend toutes les clés de `parNiveau` : (f) rouge.
