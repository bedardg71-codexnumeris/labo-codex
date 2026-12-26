import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// #1079 (2.92), 24 déc. 2026 — LIRE UNE LISTE D'ÉLÈVES SANS ERREUR.
//
// Avant : la SA se lisait dans la sixième colonne OU, si elle était vide, dans la septième. Le « Oui »
// d'une colonne « Mesure d'aide » devenait une SA : un renseignement sensible, faux.
//
// VERROUILLÉ ICI (données fictives) :
//   A. une ligne de titres reconnue décide du sens de chaque colonne, « CAF » et « Mesure d'aide » compris ;
//   B. sans titres : six colonnes, la SA est la sixième ; sept colonnes, la septième SEULEMENT ;
//   C. la largeur se juge sur la liste entière (une ligne rognée par le tableur ne fait pas glisser la SA) ;
//   D. notre propre export se relit tel quel ;
//   E. Rencontres lit avec la même règle, et la ligne de titres n'y est ni un élève ni un refus.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (rel) => readFileSync(path.join(RACINE, rel), 'utf8');

function normaliserNumeroGroupeReel() {
    const m = lire('js/modes.js').match(/function normaliserNumeroGroupe\(g\) \{[\s\S]*?\n\}/);
    if (!m) throw new Error('normaliserNumeroGroupe introuvable dans js/modes.js');
    // eslint-disable-next-line no-new-func
    return new Function(m[0] + '\nreturn normaliserNumeroGroupe;')();
}

function monter() {
    const faux = () => ({ value: '', classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, style: {} });
    const globaux = {
        document: { getElementById: faux, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], readyState: 'complete' },
        db: { getSync: (k, d) => d, setSync() {} }, cle: (k) => 'test_' + k,
        normaliserNumeroGroupe: normaliserNumeroGroupeReel(),
        notifications: { succes() {}, erreur() {}, info() {}, warning() {} },
    };
    const win = { addEventListener() {} };
    chargerScript('js/trimestre-v2-etudiants.js', globaux, win);
    return win;
}

const win = monter();
const analyser = (texte) => win.analyserListeEtudiantsCollee(texte);

describe('#1079 (2.92) A — une ligne de titres décide du sens des colonnes', () => {
    it('« Mesure d\'aide » en sixième colonne n\'est plus lue comme une SA', () => {
        const fiches = analyser('DA\tGroupe\tNom\tPrénom\tProgramme\tMesure d\'aide\tSA\n'
            + '2000001\t00001\tCastor\tJovial\t300.A0\tOui\t\n'
            + '2000002\t00001\tLoutre\tVive\t200.B1\t\tOui');
        expect(fiches).toHaveLength(2);
        expect(fiches[0]).toMatchObject({ da: '2000001', nom: 'Castor', sa: '', caf: 'Oui' });
        expect(fiches[1]).toMatchObject({ da: '2000002', nom: 'Loutre', sa: 'Oui', caf: '' });
    });

    it('l\'ancien titre « CAF » se lit comme la mesure d\'aide, jamais comme la SA', () => {
        const fiches = analyser('DA;Groupe;Nom;Prénom;Programme;CAF\n2000001;00001;Castor;Jovial;300.A0;X');
        expect(fiches[0]).toMatchObject({ sa: '', caf: 'Oui' });
    });

    it('les colonnes peuvent venir dans un autre ordre, avec des titres en majuscules ou sans accent', () => {
        const fiches = analyser('PRENOM,NOM,Services adaptés,No DA,Gr\nJovial,Castor,oui,2000001,3');
        expect(fiches[0]).toMatchObject({ da: '2000001', nom: 'Castor', prenom: 'Jovial', sa: 'Oui', caf: '', programme: '' });
        expect(fiches[0].groupe).toBe(normaliserNumeroGroupeReel()('3'));
    });

    it('une colonne sans titre connu n\'est pas lue : un « Oui » sous « Boursier » ne devient rien', () => {
        const fiches = analyser('DA,Groupe,Nom,Prénom,Programme,Boursier\n2000001,00001,Castor,Jovial,300.A0,Oui');
        expect(fiches[0]).toMatchObject({ sa: '', caf: '' });
    });

    it('un seul titre connu ne fait pas une ligne de titres ; la ligne « DA,… » reste écartée (#872)', () => {
        expect(win.lireEnteteListeEtudiants(['Nom', 'Castor', 'Jovial', 'x'])).toBeNull();
        expect(analyser('DA,Group,Name,First\n2000001,00001,Castor,Jovial')).toHaveLength(1);
    });
});

describe('#1079 (2.92) B et C — sans ligne de titres', () => {
    it('six colonnes : la SA est la sixième', () => {
        expect(analyser('2000001,00001,Castor,Jovial,300.A0,Oui')[0].sa).toBe('Oui');
    });

    it('sept colonnes : la septième seulement ; un « Oui » en sixième n\'est pas une SA', () => {
        const fiches = analyser('2000001\t00001\tCastor\tJovial\t300.A0\tOui\t\n2000002\t00001\tLoutre\tVive\t200.B1\t\tOui');
        expect(fiches.map(f => f.sa)).toEqual(['', 'Oui']);
        expect(fiches.every(f => f.caf === '')).toBe(true);
    });

    it('la largeur est celle de la liste : une ligne rognée à six colonnes ne fait pas glisser la SA', () => {
        const fiches = analyser('2000001\t00001\tCastor\tJovial\t300.A0\tOui\n2000002\t00001\tLoutre\tVive\t200.B1\t\tOui');
        expect(fiches.map(f => f.sa)).toEqual(['', 'Oui']);
    });

    it('liste Omnivox à sept colonnes (sixième vide) : comme avant', () => {
        const fiches = analyser('2000001\t00001\tCastor\tJovial\t300.A0\t\tOui\n2000002\t00001\tLoutre\tVive\t200.B1\t\t');
        expect(fiches.map(f => f.sa)).toEqual(['Oui', '']);
    });
});

describe('#1079 (2.92) D — notre propre export se relit', () => {
    it('« DA,Groupe,Nom,Prénom,Programme,SA » : SA en sixième, aucune fiche pour la ligne de titres', () => {
        const fiches = analyser('DA,Groupe,Nom,Prénom,Programme,SA\n2000001,00001,Castor,Jovial,300.A0,Oui\n2000002,00001,Loutre,Vive,200.B1,\n');
        expect(fiches.map(f => [f.da, f.sa])).toEqual([['2000001', 'Oui'], ['2000002', '']]);
    });
});

describe('#1079 (2.92) E — Rencontres suit la même règle', () => {
    function monterRencontres() {
        const globaux = {
            document: { getElementById: () => null, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], readyState: 'complete' },
            db: { getSync: (k, d) => d, setSync() {} }, cle: (k) => 'test_' + k,
            decouperLigneCollee: win.decouperLigneCollee, analyserListeEtudiantsCollee: win.analyserListeEtudiantsCollee,
            lireFormatListeEtudiants: win.lireFormatListeEtudiants, lireEnteteListeEtudiants: win.lireEnteteListeEtudiants,
            notifications: { succes() {}, erreur() {}, info() {}, warning() {} },
        };
        const w = { addEventListener() {} };
        chargerScript('js/rencontres.js', globaux, w);
        return w;
    }

    it('la ligne de titres n\'est ni un élève ni une ligne refusée ; « Mesure d\'aide » n\'est pas une SA', () => {
        const w = monterRencontres();
        const lecture = w.analyserListeEleves('DA\tGroupe\tNom\tPrénom\tProgramme\tMesure d\'aide\tSA\n'
            + '2000001\t00001\tCastor\tJovial\t300.A0\tOui\t\n2000002\t00001\tLoutre\tVive\t200.B1\t\tOui');
        expect(lecture.refusees).toEqual([]);
        expect(lecture.fiches.map(f => [f.da, f.sa])).toEqual([['2000001', ''], ['2000002', 'Oui']]);
    });

    it('sans titres, sept colonnes : la largeur de la liste vaut pour chaque ligne', () => {
        const w = monterRencontres();
        const lecture = w.analyserListeEleves('2000001\t00001\tCastor\tJovial\t300.A0\tOui\n2000002\t00001\tLoutre\tVive\t200.B1\t\tOui');
        expect(lecture.fiches.map(f => f.sa)).toEqual(['', 'Oui']);
    });
});

describe('#1079 (2.92) — l\'aperçu et l\'aide', () => {
    it('l\'aperçu montre la SA lue, et « Mesure d\'aide » quand la ligne de titres en porte une', () => {
        const source = lire('js/trimestre-v2-etudiants.js');
        expect(source).toContain("<td>${echapperHtml(e.sa)}</td>${avecCaf ? '<td>' + echapperHtml(e.caf) + '</td>' : ''}");
    });

    it('l\'aide de l\'import n\'annonce plus « (vide), SA » et dit le rôle de la ligne de titres', () => {
        const page = lire('index.html');
        expect(page).not.toContain('Programme, (vide), SA');
        expect(page).toContain('Si ta liste a une ligne de titres, Luciole s\'en sert pour reconnaître les colonnes.');
    });
});
