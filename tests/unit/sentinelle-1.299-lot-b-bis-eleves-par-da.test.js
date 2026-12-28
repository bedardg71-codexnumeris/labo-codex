import { describe, it, expect } from 'vitest';
import { chargerCodex } from './_helpers/charger-codex.js';

// 1.299, lot B bis (25 déc. 2026) — « FUSIONNER » : LES LISTES D'ÉLÈVES SE RÉUNISSENT PAR DA.
//
// Décision de Grégoire (25 déc. 2026, carte « Mélanger par DA, comme le reste ») : un élève présent d'un seul côté entre
// sans question ; un élève retiré sur un appareil revient s'il est dans l'autre codex.
// Avant (mesuré le 25 déc. sur `_analyserFusion`) : deux listes d'élèves différentes du même trimestre étaient UNE rangée
// « groupeEtudiants », à prendre en bloc d'un côté ou de l'autre ; aucun choix ne réunissait les deux.
// Les fiches du formulaire et de l'import n'ont pas d'`id` ; celles nées de la démo en portent un en plus du DA.
// Break-test (25 déc. 2026) : la branche `_estListeDEleves` de `_analyserFusion` retirée → les quatre premiers cas
// rougissent ; `idDe` de `_valeurApresFusionDeLaCle` ramené à `e.id` → les cas d'écriture rougissent.
// Données fictives.

const Codex = chargerCodex().Codex;
const TR = [{ id: 'h2031', nom: 'Hiver 2031', actif: true }];
const K = 'h2031_groupeEtudiants';
const e = (da, plus) => Object.assign({ da, nom: 'Fictif', prenom: 'Élève ' + da, groupe: '00001', programme: '' }, plus || {});
const ICI = { trimestres: TR, [K]: [e('9000001'), e('9000002', { programme: '300.A0' })] };
const AUTRE = { trimestres: TR, [K]: [e('9000001'), e('9000002', { programme: '500.A1', sa: 'oui' }), e('9000003')] };
const ecrire = (ici, autre, choix) => {
    const analyse = Codex._analyserFusion(ici, autre);
    const v = Codex._valeurApresFusion(K, ici[K], autre, analyse, choix || {}, {});
    return v === undefined ? ici[K] : v;
};

describe('1.299 B bis — deux listes d\'élèves se comparent élève par élève', () => {
    it('un élève seulement dans l\'autre codex vient ; la liste n\'est plus une rangée en bloc', () => {
        const a = Codex._analyserFusion(ICI, AUTRE);
        expect(a.ajouts[K].map((x) => x.da)).toEqual(['9000003']);
        expect(a.conflits.filter((c) => c.cle === K && c.id === undefined), 'plus de rangée pour la liste entière').toEqual([]);
    });
    it('un même DA dont la fiche diffère est la rangée de cet élève, et de lui seul', () => {
        const a = Codex._analyserFusion(ICI, AUTRE);
        expect(a.conflits.filter((c) => c.cle === K)).toEqual([{ cle: K, id: '9000002' }]);
    });
    it('la rangée nomme l\'élève et dit par quoi les fiches diffèrent, en mots d\'utilisateur', () => {
        const d = Codex._decrireLeConflit({ cle: K, id: '9000002' }, ICI, AUTRE);
        expect(d.titre).toBe('Élève : Élève 9000002 Fictif');
        expect(d.ici).toEqual({ texte: 'La fiche d\'ici', detail: 'Diffère par : programme, services adaptés' });
        expect(d.autre.texte).toBe('La fiche de l\'autre codex');
        expect(d.titre + d.ici.texte + d.autre.texte).not.toContain('groupeEtudiants');
    });
    it('fiches à `id` d\'un côté (nées de la démo), sans `id` de l\'autre : le DA reste l\'identité', () => {
        const autre = { trimestres: TR, [K]: [e('9000001', { id: 'E1' }), e('9000003', { id: 'E3' })] };
        const a = Codex._analyserFusion(ICI, autre);
        expect(a.ajouts[K].map((x) => x.da)).toEqual(['9000003']);
        expect(a.conflits.filter((c) => c.cle === K)).toEqual([{ cle: K, id: '9000001' }]);
    });
    it('un DA en nombre d\'un côté et en texte de l\'autre est le même élève', () => {
        const autre = { trimestres: TR, [K]: [Object.assign(e('9000001'), { da: 9000001 })] };
        expect(Codex._analyserFusion(ICI, autre).ajouts[K]).toBeUndefined();
    });
    // #1395 (28 déc. 2026) : les présences ne sont plus une rangée en bloc ; elles ont leur règle (date et groupe-cours),
    // pas celle des élèves : deux dates du même DA sont deux présences.
    it('deux listes identiques : rien à dire ; les présences (un DA aussi, plusieurs fois) ne suivent pas la règle des élèves', () => {
        const a = Codex._analyserFusion(ICI, ICI);
        expect(a.conflits).toEqual([]);
        const p = Codex._analyserFusion({ trimestres: TR, h2031_presences: [{ da: '9000001', date: '2031-01-10', statut: 'P' }] },
            { trimestres: TR, h2031_presences: [{ da: '9000001', date: '2031-01-12', statut: 'A' }] });
        expect(p.conflits).toEqual([]);
        expect(p.ajouts.h2031_presences.length).toBe(1);
    });
});

describe('1.299 B bis — ce que la fusion écrit', () => {
    it('sans choix pour l\'autre codex : les élèves d\'ici restent tels quels, celui de l\'autre codex s\'ajoute', () => {
        const liste = ecrire(ICI, AUTRE, {});
        expect(liste.map((x) => x.da)).toEqual(['9000001', '9000002', '9000003']);
        expect(liste[1].programme, 'la fiche d\'ici est gardée').toBe('300.A0');
    });
    it('« Garder celle-ci » du côté de l\'autre codex : la fiche de cet élève est remplacée, pas les autres', () => {
        const liste = ecrire(ICI, AUTRE, { [K + '\n9000002']: 'externe' });
        expect(liste.map((x) => x.da)).toEqual(['9000001', '9000002', '9000003']);
        expect(liste[1]).toEqual(AUTRE[K][1]);
        expect(liste[0]).toEqual(ICI[K][0]);
    });
    it('un élève seulement ici est gardé (rien n\'est effacé)', () => {
        const ici = { trimestres: TR, [K]: [e('9000009'), e('9000001')] };
        expect(ecrire(ici, AUTRE, {}).map((x) => x.da)).toEqual(['9000009', '9000001', '9000002', '9000003']);
    });
    it('le bilan compte en élèves, pas en « groupeEtudiants »', () => {
        const analyse = Codex._analyserFusion(ICI, AUTRE);
        const fort = Codex._phrasesDeLaFusion(analyse, AUTRE).fort;
        expect(fort).toContain('1 élève');
        expect(fort).not.toContain('groupeEtudiants');
    });
});
