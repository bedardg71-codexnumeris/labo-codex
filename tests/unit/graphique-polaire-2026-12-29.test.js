/**
 * LE GRAPHIQUE POLAIRE ET CE QUE LA COMPARAISON Y MET (29 déc. 2026) — js/graphique-polaire.js et
 * js/comparateur-graphique.js, les modules RÉELS. Données fictives seulement.
 * Consigne : plans de travail/CONSIGNE-2026-12-29-graphique-polaire-comparaison.md (§ 1 et § 2).
 * CONTRE-ÉPREUVES : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';

const { document } = new JSDOM('').window;

const echapper = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fenetreG = chargerScript('js/graphique-polaire.js');
fenetreG.echapperHtml = echapper;
const G = fenetreG.GraphiquePolaire;
const fenetreC = chargerScript('js/comparateur-graphique.js');
Object.assign(fenetreC, { echapperHtml: echapper, GraphiquePolaire: G });
const C = fenetreC.ComparaisonGraphique;

const page = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const axes = (n) => Array.from({ length: n }, (_, i) => ({ nom: 'Axe ' + i }));
const dessin = (o) => page(G.dessiner(Object.assign({ resume: 'Résumé' }, o)));
/** La distance (0 à 1) et l'angle (en tours, 0 en haut) du point rond d'un axe. */
function lirePoint(d, axe) {
    const grille = d.querySelector('circle.gp-grille');
    const [cx, cy, R] = ['cx', 'cy', 'r'].map((a) => Number(grille.getAttribute(a)));
    const p = d.querySelector('[data-gp-axe="' + axe + '"] circle');
    if (!p) return null;
    const x = Number(p.getAttribute('cx')) - cx, y = Number(p.getAttribute('cy')) - cy;
    return { distance: Math.hypot(x, y) / R, tour: (Math.atan2(x, -y) / (2 * Math.PI) + 1) % 1 };
}
const bord = [{ distance: 1 }];

describe('GraphiquePolaire.dessiner', () => {
    it('chaque point est à sa distance et sur son axe, le premier en haut', () => {
        const valeurs = [1, 0.5, 0.25, 0.8];
        const d = dessin({ axes: axes(4), cercles: bord, series: [{ teinte: 1, valeurs }] });
        valeurs.forEach((v, i) => {
            expect(lirePoint(d, i).distance).toBeCloseTo(v, 2);
            expect(lirePoint(d, i).tour).toBeCloseTo(i / 4, 2);
        });
    });
    it('une valeur absente n’a ni point ni trait vers ses voisins ; un vrai zéro a son point au centre', () => {
        const traits = (valeurs) => (dessin({ axes: axes(5), cercles: bord, series: [{ teinte: 1, valeurs }] }).querySelector('.gp-serie .gp-contour')?.getAttribute('d').match(/M/g) || []).length;
        expect(traits([1, 1, 1, 1, 1])).toBe(5);
        expect(traits([1, 0, 1, 1, 1])).toBe(5);
        [null, undefined, NaN, '0.5'].forEach((absente) => expect(traits([1, absente, 1, 1, 1])).toBe(3));
        const d = dessin({ axes: axes(5), cercles: bord, series: [{ teinte: 1, valeurs: [1, null, 0, 1, 1] }] });
        expect(lirePoint(d, 1)).toBeNull();
        expect(lirePoint(d, 2).distance).toBe(0);
        expect(traits([1, null, 1, null, 1])).toBe(1);
    });
    it('moins de trois axes : rien', () => {
        expect(G.dessiner({ axes: axes(2), series: [{ teinte: 1, valeurs: [1, 1] }] })).toBe('');
        expect(G.dessiner()).toBe('');
    });
    it('la forme et le trait viennent de la teinte, pas du rang', () => {
        const formes = (series) => Array.from(dessin({ axes: axes(3), series: series.map((teinte) => ({ teinte, valeurs: [1, 1, 1] })) }).querySelectorAll('[data-gp-serie]')).map((g) => g.getAttribute('class'));
        expect(formes([1, 2, 3])).toEqual(['gp-serie gp-serie--1', 'gp-serie gp-serie--2', 'gp-serie gp-serie--3']);
        expect(formes([2, 3])).toEqual(['gp-serie gp-serie--2', 'gp-serie gp-serie--3']);
        const signes = [1, 2, 3, 4].map((t) => page(G.signe(t)));
        expect(new Set(signes.map((s) => s.querySelector('.gp-contour').getAttribute('stroke-dasharray'))).size).toBe(4);
        expect(new Set(signes.map((s) => s.querySelector('.gp-point').outerHTML)).size).toBe(4);
    });
    it('un nom long se partage au plus égal, puis se coupe ; le second texte suit', () => {
        const textes = (axe) => Array.from(dessin({ axes: [axe].concat(axes(2)), series: [] }).querySelectorAll('text')).slice(0, 4).map((t) => [t.getAttribute('class'), t.textContent]).filter((t) => !/^Axe/.test(t[1]));
        expect(textes({ nom: 'Structure' })).toEqual([['gp-nom', 'Structure']]);
        expect(textes({ nom: 'La citation et ses sources' }).map((t) => t[1])).toEqual(['La citation', 'et ses sources']);
        expect(textes({ nom: 'Interdisciplinarité anticonstitutionnelle' }).map((t) => t[1])).toEqual(['Interdisciplinar…', 'anticonstitution…']);
        expect(textes({ nom: 'Structure', sous: 'Maîtrisé' })).toEqual([['gp-nom', 'Structure'], ['gp-sous', 'Maîtrisé']]);
    });
    it('les noms et le résumé sont échappés', () => {
        const mechant = '<img src=x onerror="alert(1)">';
        const d = dessin({ axes: [{ nom: mechant, sous: mechant }].concat(axes(2)), cercles: [{ distance: 1, nom: mechant }], series: [], resume: mechant });
        expect(d.querySelector('img')).toBeNull();
        expect(d.querySelector('svg').getAttribute('aria-label')).toBe(mechant);
    });
    it('les cercles repères portent leur trace', () => {
        const d = dessin({ axes: axes(3), series: [], cercles: [{ distance: 0.5, trace: 'seuil-tirets' }, { distance: 0.75, trace: 'seuil' }, { distance: 1 }] });
        expect(Array.from(d.querySelectorAll('circle')).map((c) => c.getAttribute('class'))).toEqual(['gp-seuil gp-seuil--tirets', 'gp-seuil', 'gp-grille']);
    });
});

const objet = (defi, progression, force, sansRepere, raisons) => ({ genre: 'critere', comptes: { defi, progression, force, sansRepere }, raisons: raisons || (sansRepere ? { 'aucun-niveau': sansRepere } : {}) });
const colonne = (eleves) => ({ titre: 'Groupe', teinte: 1, resume: { eleves } });
const lignes = (...cellules) => cellules.map((c, i) => ({ nom: 'Critère ' + i, cellules: c }));

describe('ComparaisonGraphique.lire', () => {
    const cellule = (o, eleves, mesure) => C.lire([colonne(eleves)], lignes([o]), mesure || 'reussite').rayons[0].cellules[0];

    it('la part se compte sur les élèves situés, selon la mesure', () => {
        expect(cellule(objet(5, 10, 5, 5), 25).part).toBe(0.75);
        expect(cellule(objet(5, 10, 5, 5), 25, 'force').part).toBe(0.25);
        expect(cellule(objet(20, 0, 0, 0), 20).part).toBe(0);
    });
    it('l’axe s’interrompt, avec sa raison', () => {
        const raison = (o, n) => { const c = cellule(o, n); return [c.part, c.raison]; };
        expect(raison(objet(0, 0, 0, 25), 25)).toEqual([null, 'personne']);
        expect(raison(objet(2, 5, 5, 13), 25)).toEqual([null, 'trop-peu']);
        expect(raison(objet(2, 5, 5, 12), 24)).toEqual([10 / 12, null]);   // la moitié juste suffit
        // Un seul des deux seuils : seuls les forts sont classés ; 100 % serait faux.
        expect(raison(objet(0, 0, 20, 5, { 'echelle-sans-reperes': 5 }), 25)).toEqual([null, 'sans-seuils']);
    });
    it('une ligne présente dans une seule colonne est nommée, sans rayon ; seule colonne prête, elle a le sien', () => {
        const o = objet(1, 1, 1, 0);
        const lu = C.lire([colonne(3), colonne(3), colonne(3)], lignes([o, o, null], [null, o, null], [null, null, null]), 'reussite');
        expect(lu.rayons.map((r) => r.nom)).toEqual(['Critère 0']);
        expect(lu.rayons[0].cellules[2].raison).toBe('sans-vis-a-vis');
        expect(lu.seuls.map((s) => [s.nom, s.colonne])).toEqual([['Critère 1', 1]]);
        expect(C.lire([colonne(3)], lignes([o]), 'reussite').rayons.length).toBe(1);
    });
    it('moins de trois rayons avec un point, ou plus de douze : des barres ; aucun point : aucune vue', () => {
        const o = objet(1, 1, 1, 0), vide = objet(0, 0, 0, 3);
        const vue = (n, vides) => C.lire([colonne(3)], lignes(...Array.from({ length: n + (vides || 0) }, (_, i) => [i < n ? o : vide])), 'reussite').vue;
        expect([vue(2), vue(2, 3), vue(3), vue(12), vue(13), vue(0, 4)]).toEqual(['barres', 'barres', 'polaire', 'polaire', 'barres', 'aucune']);
    });
});

describe('ce qu’on sait d’un objet : avec un niveau, avec au moins deux traces', () => {
    const R = chargerScript('js/pratiques/resume-cohorte.js').ResumeCohorte;
    const eleve = (retenu, copies, observations, conversations) => ({ objetsSuivis: { mode: 'cibles', objets: [{ id: 'c', nom: 'Cible', etat: retenu ? 'force' : 'sansRepere', retenu: retenu ? { code: 'M' } : null, traces: { copies, observations, conversations } }] } });

    it('une observation sans niveau est une trace ; un·e élève sans l’objet n’a rien', () => {
        const o = R.resumer([{ eleves: [eleve(true, 1, 0, 0), eleve(false, 0, 1, 1), eleve(true, 1, 1, 0), eleve(false, 0, 0, 1), { objetsSuivis: { mode: 'cibles', objets: [] } }] }]).objets[0];
        expect([o.avecNiveau, o.deuxTraces]).toEqual([2, 2]);
    });
    it('un rayon caché l’est pour toutes les colonnes, et se compte', () => {
        const su = (avecNiveau, deuxTraces) => Object.assign(objet(1, 1, 1, 0), { avecNiveau, deuxTraces });
        const l = lignes([su(3, 3), su(3, 1)], [su(1, 3), su(3, 3)], [su(3, 3), su(2, 2)]);
        const lu = (choix) => { const x = C.lire([colonne(3), colonne(3)], l, 'reussite', choix); return [x.rayons.map((r) => r.nom.slice(-1)).join(''), x.caches]; };
        expect([lu('tous'), lu('niveau'), lu('traces'), lu()]).toEqual([['012', 0], ['02', 1], ['12', 1], ['012', 0]]);
    });
});

/* CONTRE-ÉPREUVES (29 déc. 2026), chacune vue rouge sur une copie du dépôt :
   ici : valeur absente lue comme zéro · axes dans l'autre sens · résumé puis nom non échappés · nom coupé au premier mot ·
     teinte prise au rang · part comptée sur la cohorte · moitié juste refusée · « En force » qui compte la progression ·
     critère sans vis-à-vis gardé en rayon · onze rayons au lieu de douze · choix satisfait par une seule colonne ·
     trois traces au lieu de deux · observations oubliées · niveau compté sans niveau lu ;
   au navigateur (comparaison-graphique-polaire-2026-12-29.spec.js) : dessin trop étroit pour ses étiquettes · étiquettes
     toutes centrées · échelle à un seul seuil acceptée · rayons cachés sans le dire · couleur prise au rang de la colonne ·
     écart inversé · barres raccourcies · nom hostile non échappé · mesure sans nouveau dessin · « critère » pour des
     cibles · mesure écrite dans le stockage. */
