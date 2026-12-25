import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// #393, 24 déc. 2026 — RESTAURER SON PROPRE FICHIER.
//
//   A. le nom de l'auteur·e se compare sans majuscules, sans accents, sans espaces ;
//   B. un nom encore différent n'interdit plus la restauration : la confirmation la permet,
//      et sans confirmation les données des élèves restent fermées ;
//   C. la case « Enseignants » ajoute (identifiant, sinon courriel) ; rien n'est retiré ni réécrit ;
//   D. plus de date de repli de 2025 à l'affichage du calendrier.
// Le geste entier est jugé au navigateur : tests/integration/restauration-393-nom-different.spec.js.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (rel) => readFileSync(path.join(RACINE, rel), 'utf8');
const w = chargerScript('js/import-export.js', {});
const source = lire('js/import-export.js');

describe('#393 A — le nom de l\'auteur·e, pour la comparaison', () => {
    it('majuscules, accents et espaces ne font pas une autre personne', () => {
        expect(w.cleNomAuteurFichier('Élise  Côté')).toBe(w.cleNomAuteurFichier('elise cote'));
        expect(w.cleNomAuteurFichier(' ELISE COTE ')).toBe('elisecote');
    });

    it('deux noms différents restent différents', () => {
        expect(w.cleNomAuteurFichier('Élise Côté')).not.toBe(w.cleNomAuteurFichier('Élise Coté-Roy'));
    });

    it('la comparaison de la fenêtre passe par cette fonction', () => {
        expect(source).toMatch(/const estCollègue = !!\(auteurImport && utilisateurActuel\s*\n\s*&& cleNomAuteurFichier\(auteurImport\) !== cleNomAuteurFichier\(utilisateurActuel\)\);/);
    });
});

describe('#393 B — un nom différent : la confirmation, pas le refus', () => {
    it('la fenêtre offre la case de confirmation aussi pour un nom différent, avec sa phrase', () => {
        expect(source).toContain('${(estCollègue || (sourceInconnue && !restaurationNouvelAppareil)) ? `');
        expect(source).toContain('Ce fichier porte le nom de ${echapperHtml(nomAuteurAffiche)}. Si c\'est bien ta sauvegarde, confirme-le pour restaurer les données des élèves.');
        expect(source).not.toContain('Partage impossible');
    });

    it('à l\'écriture, les données des élèves restent fermées sans la confirmation', () => {
        expect(source).toMatch(/const bloquerDonneesPerso = analyseImportEnCours &&\s*\n\s*!analyseImportEnCours\.confirmeMaSauvegarde &&\s*\n\s*\(analyseImportEnCours\.estCollègue \|\|/);
    });
});

describe('#393 C — « Enseignants » ajoute, ne remplace pas', () => {
    const ESPACE = [
        { id: 'ENS_1', prenom: 'Élise', nom: 'Côté', courriel: 'elise.cote@exemple.test' },
        { id: 'ENS_2', prenom: 'Marc', nom: 'Fictif', courriel: 'marc.fictif@exemple.test' },
    ];

    it('un fichier qui n\'a qu\'un profil ne retire pas les autres', () => {
        const r = w.fusionnerEnseignantsImportes(ESPACE, [{ id: 'ENS_1', prenom: 'Elise', nom: 'Cote', courriel: '' }]);
        expect(r).toEqual({ valeur: ESPACE, ecrire: false, entrees: 0 });
    });

    it('même identifiant : le profil de l\'espace reste tel quel', () => {
        const r = w.fusionnerEnseignantsImportes(ESPACE, [{ id: 'ENS_2', prenom: 'Autre', nom: 'Nom', courriel: 'autre@exemple.test' }]);
        expect(r.ecrire).toBe(false);
        expect(r.valeur[1].prenom).toBe('Marc');
    });

    it('identifiant différent mais même courriel (casse et espaces ignorés) : déjà là', () => {
        const r = w.fusionnerEnseignantsImportes(ESPACE, [{ id: 'ENS_9', prenom: 'Élise', nom: 'Côté', courriel: ' Elise.Cote@EXEMPLE.test ' }]);
        expect(r.entrees).toBe(0);
    });

    it('un profil nouveau s\'ajoute à la fin ; deux fois le même dans le fichier, une seule entrée', () => {
        const neuf = { id: 'ENS_3', prenom: 'Lou', nom: 'Inventé', courriel: 'lou@exemple.test' };
        const r = w.fusionnerEnseignantsImportes(ESPACE, [neuf, { id: 'ENS_4', courriel: 'LOU@exemple.test' }, neuf]);
        expect(r.ecrire).toBe(true);
        expect(r.entrees).toBe(1);
        expect(r.valeur).toEqual(ESPACE.concat([neuf]));
    });

    it('un espace vide ou illisible reçoit les profils ; un fichier illisible n\'écrit rien', () => {
        expect(w.fusionnerEnseignantsImportes(null, [{ id: 'ENS_1' }]).valeur).toEqual([{ id: 'ENS_1' }]);
        expect(w.fusionnerEnseignantsImportes(ESPACE, { id: 'ENS_7' })).toEqual({ valeur: ESPACE, ecrire: false, entrees: 0 });
        expect(w.fusionnerEnseignantsImportes(ESPACE, [null, 'x', []]).entrees).toBe(0);
    });

    it('l\'import n\'écrit plus la liste du fichier telle quelle', () => {
        expect(source).not.toContain("await db.set('enseignants', enseignants)");
        expect(source).toContain('resultat = fusionnerEnseignantsImportes(lus, enseignantsFichier);');
        expect(source).toContain('await _importerEnseignants(parseValeur(donnees.enseignants))');
    });
});

describe('#393 D — plus de date de repli de 2025', () => {
    it('le calendrier ne se dessine pas à partir d\'une date inventée', () => {
        expect(lire('js/calendrier-vue.js')).not.toContain('2025-08-21');
    });
});
