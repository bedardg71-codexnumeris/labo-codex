/**
 * BANC (4 déc. 2026) — FICHES DE LA NOTATION, POINT 1 (#1057) : UNE PRATIQUE QU'UN GROUPE-COURS EMPLOIE NE SE SUPPRIME PAS.
 * Rapport : plans de travail/RAPPORT-2026-12-04-fiches-notation.md.
 * Ici, le lecteur et le message (registre) ; l'écran et les quatre chemins : tests/integration/fiches-notation-pratique-employee-2026-12-04.spec.js.
 * Données fictives. BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

function registre(groupes) {
    const magasin = { groupesCours: groupes };
    return chargerScript('js/pratiques/pratique-registre.js', { db: { getSync: (k, d) => (k in magasin ? magasin[k] : (d !== undefined ? d : null)), setSync() {} }, cle: (k) => k, obtenirDonneesSelonMode: () => [] });
}

describe('le lecteur : les groupes-cours du trimestre qui désignent la pratique', () => {
    const groupes = [
        { id: 'gc1', nom: 'Groupe du matin', pratiqueId: 'pratique_a' },
        { id: 'gc2', nom: 'Groupe du soir', pratiqueId: 'pratique_b' },
        { id: 'gc3', nom: 'Groupe sans pratique', pratiqueId: null },
        null
    ];
    it('rend ceux qui la désignent, et aucun pour une pratique que personne ne désigne', () => {
        const win = registre(groupes);
        expect(win.groupesCoursEmployantLaPratique('pratique_a').map(g => g.id)).toEqual(['gc1']);
        expect(win.groupesCoursEmployantLaPratique('pratique_z')).toEqual([]);
        expect(win.groupesCoursEmployantLaPratique(null)).toEqual([]);   // un groupe sans pratique n'emploie pas « rien »
        expect(win.groupesCoursEmployantLaPratique(undefined)).toEqual([]);
    });
    it('compare les ids normalisés, comme `getCoursUtilisantPratique`', () => {
        const win = registre([{ id: 'gc1', nom: 'Groupe du matin', pratiqueId: 'pan-maitrise' }]);
        const canonique = win.normaliserIdPratique('pan-maitrise');
        expect(canonique).not.toBe('pan-maitrise');   // la table de normalisation agit : le cas a un sens
        expect(win.groupesCoursEmployantLaPratique(canonique).map(g => g.id)).toEqual(['gc1']);
    });
    it('une liste de groupes illisible ne casse rien', () => {
        expect(registre('pas une liste').groupesCoursEmployantLaPratique('pratique_a')).toEqual([]);
    });
});

describe('le message du refus (mot proposé)', () => {
    const win = registre([]);
    it('un groupe : il nomme la pratique et le groupe-cours, et dit quoi faire', () => {
        expect(win.messageRefusSuppressionPratiqueEmployee('Ma pratique', ['Groupe du matin'])).toBe(
            'Impossible de supprimer la pratique « Ma pratique ».\n\n'
            + 'Le groupe-cours « Groupe du matin » emploie la pratique « Ma pratique ».\n\n'
            + 'Choisis d\'abord une autre pratique pour ce groupe-cours, dans Cadre › Trimestre. '
            + 'Ensuite, la pratique « Ma pratique » pourra être supprimée.');
    });
    it('trois groupes : au pluriel, sans virgule devant « et »', () => {
        const m = win.messageRefusSuppressionPratiqueEmployee('Ma pratique', ['A', 'B', 'C']);
        expect(m).toContain('Les groupes-cours « A », « B » et « C » emploient la pratique « Ma pratique ».');
        expect(m).toContain('pour ces groupes-cours, dans Cadre › Trimestre.');
    });
    it('aucun groupe : aucun refus', () => {
        expect(win.messageRefusSuppressionPratiqueEmployee('Ma pratique', [])).toBeNull();
        expect(registre([{ id: 'gc1', pratiqueId: 'autre' }]).refusSuppressionPratiqueEmployee({ id: 'pratique_a', nom: 'Ma pratique' })).toBeNull();
    });
    it('le refus d\'une pratique employée nomme le groupe par son nom enregistré quand rien ne le recalcule', () => {
        const m = registre([{ id: 'gc1', nom: 'Groupe du matin', pratiqueId: 'pratique_a' }]).refusSuppressionPratiqueEmployee({ id: 'pratique_a', nom: 'Ma pratique' });
        expect(m).toContain('Le groupe-cours « Groupe du matin » emploie');
    });
});

describe('les chemins : le refus passe avant le codex et avant la question', () => {
    const gestion = lire('js/pratiques-gestion.js');
    const corps = (nom) => { const d = gestion.indexOf(`async function ${nom}(`); return gestion.slice(d, gestion.indexOf('\n}\n', d)); };
    for (const nom of ['supprimerPratiqueMateriel', 'supprimerPratiqueDefinitivement']) {
        it(`${nom} : refus, puis codex, puis question`, () => {
            const c = corps(nom);
            const refus = c.indexOf('refuserSuppressionSiEmployeeMat(');
            expect(refus).toBeGreaterThan(-1);
            expect(refus).toBeLessThan(c.indexOf('Codex.proposerAvantSuppression'));
            expect(refus).toBeLessThan(c.indexOf('confirm('));
        });
    }
    it('le gestionnaire et l\'onglet Données lisent la même règle', () => {
        expect(lire('js/pratiques/pratique-manager.js')).toContain('window.refusSuppressionPratiqueEmployee(pratiques[index])');
        expect(lire('js/donnees-v2.js')).toContain('norme(gc.pratiqueId) === norme(pratiqueId)');
    });
});

/* BREAK-TESTS : voir le journal du banc Chromium (les mêmes mutations rougissent ici les ancres de source). */
