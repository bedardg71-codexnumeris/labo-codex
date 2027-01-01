// =======================================================================
// LE PARCOURS « VISER LE NIVEAU SUIVANT » (1.324) — 1er JANVIER 2027 : LES MOTS, DANS LES DEUX SENS, ET SES RÈGLES
// =======================================================================
// plans de travail/CONSIGNE-2027-01-01-parcours-niveau-suivant.md porte les 34 textes validés par Grégoire, un par
// ligne, « [n] texte ». Ce banc lit la consigne et le VRAI js/parcours-niveau-suivant.js, chargé dans un bac à sable, et
// exige les mêmes 34 textes, dans le même ordre, et les mêmes titres de bulles : un mot changé d'un côté rougit.
// Il garde aussi les règles du cadrage : aucun mot de niveau SOLO, ni « pas » ni « palier », dans ce que la personne lit ;
// le modèle n'écrit dans aucune donnée ; le critère suggéré est celui au niveau le plus bas.
//
// BREAK-TESTS (1er janv. 2027), chacun rouge puis remis à l'identique :
//   BT1. un mot du texte 21 changé dans le code (« saut » → « pas ») → « les 34 textes » ET « vocabulaire » rouges.
//   BT2. la question 3 retirée de QUESTIONS → « les 34 textes » rouge.
//   BT3. `critereLePlusBas` rend le premier de la grille → « le critère au niveau le plus bas » rouge.
//   BT4. 'niveau-suivant' retiré de PARCOURS_OUVERTS → « ouvert » rouge.
//   BT5. `db.setSync(...)` ajouté à `poserLaRetroaction` → « le modèle n'écrit rien » rouge.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const CONSIGNE = lire('plans de travail/CONSIGNE-2027-01-01-parcours-niveau-suivant.md');
const SOURCE = lire('js/parcours-niveau-suivant.js');

function charger() {
    const enregistres = [];
    const win = { addEventListener() {}, removeEventListener() {}, Assistance: { enregistrer: (d) => enregistres.push(d) } };
    chargerScript('js/parcours-niveau-suivant.js', { db: { getSync: (k, d) => d } }, win);
    return { P: win.ParcoursNiveauSuivant, def: enregistres[0] };
}
const { P, def } = charger();

/** Les textes numérotés de la consigne, dans l'ordre : [[1, '…'], …]. */
const numerotes = CONSIGNE.split('\n').map((l) => /^\[(\d+)\] (.+)$/.exec(l)).filter(Boolean).map((m) => [Number(m[1]), m[2]]);
/** Les titres des bulles de la consigne : { M: [...], P: [...] }. */
const titres = { M: [], P: [] };
CONSIGNE.split('\n').forEach((l) => { const m = /^Bulle ([MP])\d+ « (.+) »$/.exec(l); if (m) titres[m[1]].push(m[2]); });

const textesDe = (bulle) => bulle.lignes.filter((l) => l[0] !== 'q' && l[1] !== P.leSuivant).map((l) => l[1]);
/** Les mêmes 34 textes, lus dans le code, dans l'ordre de la consigne. */
function duCode() {
    const M = P.textesModele, T = P.textes;
    return [P.titre, P.ligne, P.objectif, P.objectifAtteint]
        .concat(textesDe(M[0]))
        .concat(P.questions, [P.leSuivant])
        .concat(textesDe(M[2]), textesDe(M[3]), textesDe(M[4]), textesDe(M[5]), [P.retroactionModele], textesDe(M[6]))
        .concat(textesDe(T[0]), [P.refusTexte], [T[1].propose('[nom du critère]')], textesDe(T[1]), textesDe(T[2]), textesDe(T[3]), textesDe(T[4]));
}

describe('« Viser le niveau suivant » : les mots validés, dans les deux sens', () => {
    it('la consigne porte 34 textes, numérotés de 1 à 34', () => {
        expect(numerotes.map((x) => x[0])).toEqual(Array.from({ length: 34 }, (_, k) => k + 1));
    });

    it('les 34 textes : mêmes mots, même ordre, dans le code et dans la consigne', () => {
        expect(duCode()).toEqual(numerotes.map((x) => x[1]));
    });

    it('les titres des bulles : sept pour « Je regarde », cinq pour « Nous faisons »', () => {
        expect(P.etapesModele.map((e) => e.titre)).toEqual(titres.M);
        expect(P.etapes.map((e) => e.titre)).toEqual(titres.P);
        expect([titres.M.length, titres.P.length]).toEqual([7, 5]);
        expect([def.totalModele, def.total]).toEqual([7, 5]);
    });

    it('les quatre questions reviennent à la bulle 2 du modèle et à la bulle 3 de la pratique, suivies de la même phrase', () => {
        const questions = (b) => b.lignes.filter((l) => l[0] === 'q').map((l) => l[1]);
        expect(questions(P.textesModele[1])).toEqual(P.questions);
        expect(questions(P.textes[2])).toEqual(P.questions);
        expect(P.textesModele[1].lignes.at(-1)).toEqual(['n', P.leSuivant]);
        expect(P.textes[2].lignes.at(-1)).toEqual(['n', P.leSuivant]);
    });

    it('la définition : titre, ligne, objectif et objectif atteint aux deux temps', () => {
        expect([def.id, def.titre, def.ligne]).toEqual(['niveau-suivant', numerotes[0][1], numerotes[1][1]]);
        for (const d of [P.definition, P.definitionModele]) expect([d.objectif, d.objectifAtteint]).toEqual([numerotes[2][1], numerotes[3][1]]);
        expect(typeof def.lancer).toBe('function');
        expect(typeof def.lancerModele).toBe('function');
    });
});

describe('les règles du cadrage', () => {
    const tout = () => duCode().concat(titres.M, titres.P, Object.values(P.motsLiseuse).map((v) => (typeof v === 'function' ? v('X') : v)));

    it('vocabulaire : ni « palier », ni « pas » au sens d\'étape, dans ce que la personne lit', () => {
        for (const t of tout()) {
            expect(t, t).not.toMatch(/palier/i);
            // « pas » n'est permis que dans une négation (« ne … pas », « n'… pas », « pas à la troisième »).
            expect(t.replace(/\b(ne|n['’])\s*[^.:;]*?\bpas\b/gi, '').replace(/, pas à la troisième/, ''), t).not.toMatch(/\bpas\b/i);
        }
    });

    it('aucun nom de niveau SOLO dans ce que la personne lit : SOLO reste la lunette de l\'enseignant·e', () => {
        for (const t of tout()) expect(t, t).not.toMatch(/pr[ée]structurel|unistructurel|multistructurel|relationnel|abstrait étendu/i);
        // « SOLO » n'est nommé que deux fois : le repère (texte 7) et la consigne de ne pas nommer de niveau (texte 33).
        expect(duCode().filter((t) => /SOLO/.test(t))).toEqual([numerotes[6][1], numerotes[32][1]]);
    });

    it('le parcours ne lit ni le réglage SOLO ni les niveaux SOLO d\'une échelle ou d\'un critère', () => {
        expect(SOURCE).not.toMatch(/niveauSOLO|afficherSOLO|activerSolo/i);
    });

    it('le modèle n\'écrit rien : aucune écriture en base dans le module', () => {
        expect(SOURCE).not.toMatch(/setSync|db\.set\(|db\.modifier|modifierEtAnnoncer|localStorage\.setItem|sauvegarderDonneesSelonMode/);
        expect(SOURCE).not.toMatch(/\.value\s*=[^=]/);   // aucun champ de la page n'est rempli par le parcours
        expect(SOURCE).not.toContain('console.log');
        expect(SOURCE).not.toMatch(/innerHTML/);
    });

    it('le critère au niveau le plus bas : par la borne de l\'échelle, puis par l\'ordre de la grille', () => {
        const IDME = [{ code: 'I', min: 0 }, { code: 'D', min: 55 }, { code: 'M', min: 75 }, { code: 'E', min: 90 }];
        const f = P.critereLePlusBas;
        expect(f({ a: 'M', b: 'E', c: 'D' }, IDME, ['a', 'b', 'c'])).toBe('c');
        expect(f({ a: 'D', b: 'E', c: 'D' }, IDME, ['a', 'b', 'c']), 'à égalité, le premier de la grille').toBe('a');
        expect(f({ a: 'D', b: 'I' }, IDME.slice().reverse(), ['a', 'b']), 'une échelle rangée du haut vers le bas').toBe('b');
        expect(f({ a: 'M', b: 'D' }, [{ code: 'D' }, { code: 'M' }], ['a', 'b']), 'sans borne : l\'ordre de l\'échelle').toBe('b');
        expect(f({ a: 'Z', b: 'M' }, IDME, ['a', 'b']), 'un niveau inconnu ne compte pas').toBe('b');
        expect(f({ a: 'Z' }, IDME, ['a'])).toBeNull();
        expect(f({}, IDME, [])).toBeNull();
        expect(f({ a: 'M' }, null, null)).toBeNull();
    });

    it('l\'image d\'une page : la photo telle quelle ; du PDF numérisé, son image JPEG', () => {
        const photo = new Uint8Array([0xFF, 0xD8, 1, 2, 0xFF, 0xD9]);
        expect(P.imageDe(photo, 'image/jpeg')).toBe(photo);
        const pdf = new Uint8Array([37, 80, 68, 70, 0xFF, 0xD8, 9, 8, 7, 0xFF, 0xD9, 10, 37, 37]);
        expect(Array.from(P.imageDe(pdf, 'application/pdf'))).toEqual([0xFF, 0xD8, 9, 8, 7, 0xFF, 0xD9]);
        expect(P.imageDe(new Uint8Array([1, 2, 3]), 'application/pdf')).toBeNull();
    });

    it('la page d\'Antilope Vaillante porte la note de Grégoire, mot pour mot, et le parcours la cite telle quelle', () => {
        const fabrique = lire('plans de travail/materiel-2026-11-17-copies-deux-rives/fabrique/fabrique_hd.py');
        const NOTE = "Elle ment mais c'est aussi vrai. Elle arrange un peu la vie pour vivre avec la mort.";
        expect(fabrique).toContain(`"${NOTE}"`);
        expect(numerotes[19][1]).toContain(`« ${NOTE} »`);
    });
});

describe('au panneau', () => {
    it('ouvert : quatrième de PARCOURS_OUVERTS, après « Lire ta classe et intervenir » ; compté par la mesure d\'usage', () => {
        const liste = /var PARCOURS_OUVERTS = \[([^\]]*)\];/.exec(lire('js/assistance.js'))[1];
        expect(liste.split(',').map((x) => x.trim().replace(/'/g, ''))).toEqual(['decouvrir', 'monter', 'lire-ta-classe', 'niveau-suivant', 'cibles', 'pratique']);
        expect(lire('js/mesure-usage.js')).toMatch(/const PARCOURS = Object\.freeze\(\[[^\]]*'niveau-suivant'/);
    });

    it('chargé après « Lire ta classe et intervenir » ; le matériel des pages porte le même jeton aux deux endroits', () => {
        const html = lire('index.html');
        const a = html.indexOf('js/parcours-lire-ta-classe.js?v='), b = html.indexOf('js/parcours-niveau-suivant.js?v='), c = html.indexOf('js/parcours-commentaires.js?v=');
        expect(a).toBeGreaterThan(0);
        expect(b).toBeGreaterThan(a);
        expect(c).toBeGreaterThan(b);
        const jeton = /JETON_DU_MATERIEL = '(\w+)'/.exec(SOURCE)[1];
        expect(lire('js/parcours-recevoir-modele.js')).toContain(`js/materiel-copies-deux-rives.js?v=${jeton}`);
    });
});
