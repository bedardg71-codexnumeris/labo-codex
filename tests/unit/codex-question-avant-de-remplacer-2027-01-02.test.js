import { describe, it, expect } from 'vitest';
import { chargerCodex } from './_helpers/charger-codex.js';

// Audit des fichiers reçus (1er janv. 2027), constat 1 — UN CODEX NE REMPLACE PLUS LE TRAVAIL D'ICI SANS LE DEMANDER.
//
// Ce que ce banc verrouille, par le vrai js/codex.js : QUAND la question se pose (et quand elle ne se pose pas : rouvrir
// son propre codex à jour reste sans fenêtre), et les MOTS de la fenêtre. Le geste entier (la case « Ouvrir une
// configuration partagée », « Annuler » qui n'écrit rien) est jugé dans le navigateur :
// tests/integration/codex-question-avant-de-remplacer-2027-01-02.spec.js.
// Break-test (2 janv. 2027) : `_ceQueLOuvertureFeraitPerdre` ramenée à `return null` → les trois premiers cas rougissent.
// Données fictives.

const Codex = chargerCodex().Codex;
const perte = Codex._ceQueLOuvertureFeraitPerdre;
const ICI = [{ id: 'h2031', nom: 'Hiver 2031', actif: true }, { id: 'a2030', nom: 'Automne 2030', actif: false }];
const A_JOUR = { actif: true, nom: 'Codex d\'ici', modificationsDepuis: null };
const PAS_A_JOUR = { actif: true, nom: 'Codex d\'ici', modificationsDepuis: '2031-01-12T10:00:00.000Z' };
const SANS_CODEX = { actif: false, nom: '', modificationsDepuis: null };
const MEME = { trimestres: [{ id: 'h2031' }, { id: 'a2030' }], h2031_interventions: [] };

describe('quand la question se pose', () => {
    it('un trimestre d\'ici que le fichier ne porte pas', () => {
        expect(perte({ trimestres: [{ id: 'h2033' }], h2033_interventions: [] }, A_JOUR, ICI))
            .toEqual({ absents: ['h2031', 'a2030'], nonEnregistre: false, sansCodex: false, nomCodex: 'Codex d\'ici' });
        expect(perte({ trimestres: [{ id: 'h2031' }] }, A_JOUR, ICI).absents).toEqual(['a2030']);
    });
    it('des changements qui ne sont pas encore dans le codex d\'ici, même si le fichier porte les mêmes trimestres', () => {
        expect(perte(MEME, PAS_A_JOUR, ICI)).toEqual({ absents: [], nonEnregistre: true, sansCodex: false, nomCodex: 'Codex d\'ici' });
    });
    it('un espace qui n\'est dans aucun codex', () => {
        expect(perte(MEME, SANS_CODEX, ICI)).toEqual({ absents: [], nonEnregistre: false, sansCodex: true, nomCodex: '' });
    });
    it('un trimestre que le fichier ne porte que par ses clés compte comme porté', () => {
        expect(perte({ h2031_interventions: [], a2030_presences: {} }, A_JOUR, ICI)).toBeNull();
    });
});

describe('quand elle ne se pose pas', () => {
    it('rouvrir son propre codex à jour', () => {
        expect(perte(MEME, A_JOUR, ICI)).toBeNull();
    });
    it('un espace sans trimestre réel : vide, ou la démo seule (le travail d\'avant tout trimestre a sa propre fenêtre)', () => {
        expect(perte(MEME, SANS_CODEX, [])).toBeNull();
        expect(perte(MEME, SANS_CODEX, null)).toBeNull();
        expect(perte(MEME, PAS_A_JOUR, [{ id: 'demo', isDemo: true }])).toBeNull();
    });
});

describe('les mots de la fenêtre', () => {
    const fenetre = Codex._fenetreAvantDeRemplacer;
    const noms = { cours: {}, trimestres: { h2031: 'Hiver 2031' } };
    it('nomme les trimestres qui partent, au pluriel et au singulier', () => {
        const f = fenetre({ absents: ['h2031', 'a2030'], nonEnregistre: false, sansCodex: false, nomCodex: 'Codex d\'ici' }, 'recu.zip', noms);
        expect(f.titre).toBe('Ouvrir ce codex');
        expect(f.texteConfirmer).toBe('Remplacer');
        expect(f.message).toContain('Fichier : « recu.zip ».');
        expect(f.message).toContain('Ouvrir ce codex met son contenu à la place de tout ce qui est ici.');
        expect(f.message).toContain('Hiver 2031 et Automne 2030 sont ici, mais pas dans ce codex : ils disparaîtront.');
        expect(f.message).toContain('« Fusionner avec un codex » réunit les deux au lieu de remplacer.');
        expect(f.message).toContain('« Annuler » ne touche à rien.');
        expect(fenetre({ absents: ['h2031'], nonEnregistre: false, sansCodex: false, nomCodex: '' }, '', noms).message)
            .toContain('Hiver 2031 est ici, mais pas dans ce codex : il disparaîtra.');
    });
    it('dit les changements pas encore enregistrés, avec le nom du codex d\'ici', () => {
        const m = fenetre({ absents: [], nonEnregistre: true, sansCodex: false, nomCodex: 'Codex d\'ici' }, 'recu.zip', noms).message;
        expect(m).toContain('Tes derniers changements ne sont pas encore dans ton codex « Codex d\'ici » : ils disparaîtront.');
        expect(m).not.toContain('mais pas dans ce codex');
    });
    it('dit l\'espace qui n\'est dans aucun codex', () => {
        expect(fenetre({ absents: [], nonEnregistre: false, sansCodex: true, nomCodex: '' }, 'recu.zip', noms).message)
            .toContain('Ce qui est ici n\'est enregistré dans aucun codex : rien ne permettra de le retrouver.');
    });
    it('un trimestre sans nom lisible est compté, jamais montré par son identifiant', () => {
        const m = fenetre({ absents: ['h2031', 'zz9'], nonEnregistre: false, sansCodex: false, nomCodex: '' }, '', noms).message;
        expect(m).toContain('Hiver 2031 et un autre trimestre sont ici');
        expect(m).not.toContain('zz9');
    });
});
