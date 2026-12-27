import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// SENTINELLE — #342 (prévention) — l'identité CC ne doit JAMAIS être devinée.
// Avant : obtenirProfilAuteurActifSync retombait silencieusement sur
// enseignantsReels[0] (premier de la liste) faute de désignation explicite,
// et le défaut applicatif était « Grégoire Bédard ». Résultat terrain : une
// pratique de littérature de Grégoire stampée « par Bruno Voisard » (1ʳᵉ entrée
// du registre = lignée de test chimie).
// Décision Grégoire (19 juin) : retirer le nom personnel par défaut ; sans
// identité résolue, l'auteur est « Inconnu ».
// ↻ #1079 (2.115), décision de Grégoire (11 déc. 2026) : le mot du « sans profil » devient « Utilisateur·rice de Luciole »
// (point unique AUTEUR_SANS_PROFIL) ; toujours aucun nom deviné, aucune coordonnée. « Inconnu » reste le mot d'un
// matériel REÇU sans auteur, et reste reconnu comme « pas d'auteur » dans les fichiers déjà partagés (stock).
//
// On charge l'IIFE dans le sandbox (chargerScript) en injectant un faux `db` :
// document.getElementById renvoie null (pas de dropdown) → on exerce les replis
// `actif` et « aucune désignation ». obtenirIdentiteCCUtilisateur est l'API
// exportée qui enveloppe obtenirProfilAuteurActifSync.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const src = readFileSync(path.resolve(__dirname, '..', '..', 'js/cc-license.js'), 'utf8');

function charger(enseignants) {
    const db = { getSync: (cle, defaut) => (cle === 'enseignants' ? enseignants : defaut) };
    return chargerScript('js/cc-license.js', { db });
}

describe('#342 — attribution CC : pas de nom deviné, défaut « Utilisateur·rice de Luciole »', () => {
    it('aucun enseignant réel → « Utilisateur·rice de Luciole »', () => {
        const win = charger([{ id: 'd1', prenom: 'Primo', nom: 'Primavera', isDemo: true }]);
        expect(win.obtenirIdentiteCCUtilisateur()).toBe('Utilisateur·rice de Luciole');
    });

    it('plusieurs enseignants réels mais AUCUN désigné → « Utilisateur·rice de Luciole » (plus de repli [0])', () => {
        const win = charger([
            { id: 'e1', prenom: 'Bruno', nom: 'Voisard' },   // 1ʳᵉ entrée — l'ancien fautif
            { id: 'e2', prenom: 'Grégoire', nom: 'Bédard' }
        ]);
        const identite = win.obtenirIdentiteCCUtilisateur();
        expect(identite).toBe('Utilisateur·rice de Luciole');
        expect(identite).not.toBe('Bruno Voisard');   // cœur de la régression #342
    });

    it('un enseignant marqué actif → son nom (chemin nominal préservé)', () => {
        const win = charger([
            { id: 'e1', prenom: 'Bruno', nom: 'Voisard' },
            { id: 'e2', prenom: 'Grégoire', nom: 'Bédard', actif: true }
        ]);
        expect(win.obtenirIdentiteCCUtilisateur()).toBe('Grégoire Bédard');
    });

    it('le défaut applicatif ne grave plus un nom personnel', () => {
        // Verrou statique : auteur_original par défaut = « Inconnu », pas un nom.
        expect(src).toContain("const AUTEUR_SANS_PROFIL = 'Utilisateur·rice de Luciole';");
        expect(src).toContain('auteur_original: AUTEUR_SANS_PROFIL,');
        expect(src).not.toContain('auteur_original: "Grégoire Bédard"');
    });

    // #1079 (2.115) — break-test : 'Inconnu' retiré d'AUTEURS_NON_ATTRIBUES → rouge (un fichier d'avant afficherait « Inconnu » en auteur).
    it('#1079 (2.115) : un seul mot, écrit à un seul endroit ; l\'ancien et le nouveau restent reconnus comme « pas d\'auteur »', () => {
        const win = charger([]);
        expect(win.AUTEUR_SANS_PROFIL).toBe('Utilisateur·rice de Luciole');
        for (const v of ['', 'Inconnu', 'Utilisateur·rice de Luciole', 'Utilisateur de Luciole']) expect(win.AUTEURS_NON_ATTRIBUES, v).toContain(v);
        const racine = path.resolve(__dirname, '..', '..', 'js');
        const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
        // Aucun autre fichier n'écrit le mot (ni son ancêtre) : ils lisent le point unique.
        // 1.305, lot E (27 déc. 2026) : `grilles.js` sort de la liste. Son seul site était l'ancienne `dupliquerGrille`,
        // retirée sans appelant ; les duplications vivantes prennent l'auteur par `BibliothequeUI.obtenirAuteurActif`.
        expect(lire('grilles.js'), 'grilles.js').not.toMatch(/Utilisateur(·rice)? de Luciole'|'Inconnu'/);
        for (const f of ['partage-format.js', 'codex-data.js', 'bibliotheque-ui.js', 'partage-section.js',
            'cartouches-bibliotheque.js', 'echelles-bibliotheque.js', 'grilles-bibliotheque.js', 'pratiques-bibliotheque.js', 'productions-bibliotheque.js']) {
            expect(lire(f), f).not.toMatch(/Utilisateur(·rice)? de Luciole'/);
            expect(lire(f), f).toContain("typeof AUTEUR_SANS_PROFIL === 'string' ? AUTEUR_SANS_PROFIL : 'Inconnu'");
        }
        // Le matériel REÇU sans auteur garde « Inconnu » (décision du 11 déc., 8 h 44).
        expect(lire('bibliotheque-ui.js')).toContain("|| itemSource.auteurOriginal\n            || 'Inconnu';");
    });

    it('plus de repli silencieux sur enseignantsReels[0]', () => {
        expect(src).not.toContain('enseignant = enseignantsReels[0]');
    });

    it('identité inconnue → métadonnées SANS courriel ni site personnels', () => {
        const win = charger([]);   // aucun enseignant → profil null
        const meta = win.ajouterMetadonnéesCC({}, 'grille', 'Ma grille').metadata;
        expect(meta.auteur_original).toBe('Utilisateur·rice de Luciole');
        expect(meta.email_auteur).toBe('');
        expect(meta.site_auteur).toBe('');
    });

    it('le défaut applicatif ne grave plus mes coordonnées', () => {
        // Verrou statique : courriel/site par défaut vidés (#342).
        expect(src).not.toContain('email_auteur: "labo@codexnumeris.org"');
        expect(src).not.toContain('site_auteur: "https://codexnumeris.org"');
    });

    it('enseignant réel résolu → ses propres coordonnées sont utilisées', () => {
        const win = charger([
            { id: 'e1', prenom: 'Grégoire', nom: 'Bédard', actif: true,
              courriel: 'greg@exemple.org', siteWeb: 'https://exemple.org' }
        ]);
        const meta = win.ajouterMetadonnéesCC({}, 'grille', 'Ma grille').metadata;
        expect(meta.auteur_original).toBe('Grégoire Bédard');
        expect(meta.email_auteur).toBe('greg@exemple.org');
        expect(meta.site_auteur).toBe('https://exemple.org');
    });
});
