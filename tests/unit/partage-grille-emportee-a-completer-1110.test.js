/**
 * #1110 (décision de Grégoire du 8 déc. 2026, 12 h 01) — le partage d'une cartouche ou d'une production qui emporte
 * une grille « à compléter » (`ponderationACompleter`) est refusé AVANT de rassembler le paquet, comme la grille
 * seule (`messageGrilleACompleter`, 18 oct.). Mots acceptés tels quels par Grégoire.
 *
 *   cd tests && npx vitest run unit/partage-grille-emportee-a-completer-1110.test.js
 *
 * Break-test (8 déc. 2026) : `exporterEntite` qui ne regarde que `type === 'grille'` rend (c) rouge ; la marque
 * ignorée par `_grilleACompleter` rend (a), (b), (c) rouges et les essais P de materiel-dissection-10 aussi.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

let grilleEntierementEnPoints;
beforeAll(() => {
    ({ grilleEntierementEnPoints } = chargerScript('js/gabarits-utils.js', {}));
});
const critere = (id, nom, type, ponderation, aCompleter) => Object.assign({ id, nom, type, ponderation },
    aCompleter ? { ponderationACompleter: true } : {});

function charger(grilles, alertes, appels) {
    const w = chargerScript('js/partage-export.js', { db: { getSync: (k, d) => (d !== undefined ? d : null) }, alert: (m) => alertes.push(m) });
    w.grilleEntierementEnPoints = grilleEntierementEnPoints;
    w.alert = (m) => alertes.push(m);
    w.partageFormat = {
        LECTEURS_UTILISATEUR: { grilleParId: (id) => grilles.find((g) => g.id === id) || null },
        rassemblerDependances: () => { appels.push('rassembler'); return { entites: {}, references: [] }; }
    };
    return w;
}

const G_POINTS = { id: 'g1', nom: 'Grille fictive', criteres: [critere('C1', 'Idées fictives', 'analytique', 24),
    critere('C2', 'A fictif', 'analytique', null, true), critere('C3', 'B fictif', 'analytique', null, true)] };
const G_POURCENT = { id: 'g2', nom: 'Autre grille fictive', criteres: [critere('C1', 'Idées fictives', 'holistique', 60),
    critere('C2', 'A fictif', 'holistique', null, true)] };

describe('#1110 · une cartouche ou une production qui emporte une grille à compléter ne part pas', () => {
    it('(a) cartouche, grille en points, pluriel : la phrase acceptée, mot pour mot', () => {
        const w = charger([G_POINTS], [], []);
        expect(w.partageExport.messageGrilleEmporteeACompleter({ id: 'ct', grilleId: 'g1' }, 'cartouche')).toBe(
            'Cette cartouche ne peut pas encore être partagée : sa grille, « Grille fictive », a 2 critères qui n\'ont pas leurs points '
            + '(A fictif, B fictif). Donne-leur leurs points dans « Grilles de critères », puis partage la cartouche.');
    });

    it('(b) production, grille en pourcentages, singulier', () => {
        const w = charger([G_POURCENT], [], []);
        expect(w.partageExport.messageGrilleEmporteeACompleter({ id: 'p', grilleId: 'g2' }, 'production')).toBe(
            'Cette production ne peut pas encore être partagée : sa grille, « Autre grille fictive », a 1 critère qui n\'a pas sa pondération '
            + '(A fictif). Donne-lui sa pondération dans « Grilles de critères », puis partage la production.');
    });

    it('(c) l’export refuse AVANT de rassembler le paquet, et le dit', async () => {
        const alertes = []; const appels = [];
        const w = charger([G_POURCENT], alertes, appels);
        await expect(w.partageExport.exporterEntite({ id: 'p', titre: 'Production fictive', grilleId: 'g2' }, 'production')).resolves.toBe(false);
        expect(alertes.length).toBe(1);
        expect(alertes[0]).toMatch(/^Cette production ne peut pas encore être partagée/);
        expect(appels).toEqual([]);
    });

    it('(d) grille complète, sans grille ou grille introuvable : aucun refus', () => {
        const complete = { id: 'g3', nom: 'Complète', criteres: [critere('C1', 'A', 'holistique', 100)] };
        const w = charger([complete], [], []);
        expect(w.partageExport.messageGrilleEmporteeACompleter({ grilleId: 'g3' }, 'cartouche')).toBe('');
        expect(w.partageExport.messageGrilleEmporteeACompleter({}, 'production')).toBe('');
        expect(w.partageExport.messageGrilleEmporteeACompleter({ grilleId: 'absente' }, 'production')).toBe('');
    });
});
