/**
 * LE GRAPHIQUE POLAIRE DU PROFIL (29 déc. 2026) — js/profil-graphique-polaire.js, js/pratiques/objet-suivi.js (`avecPlaces`),
 * js/graphique-polaire.js et js/profil-forces-defis.js, les modules RÉELS. Données fictives seulement.
 * Consigne : plans de travail/CONSIGNE-2026-12-29-graphique-polaire-profil.md (§ 5, critères 1 à 7, 8 et 10).
 * CONTRE-ÉPREUVES : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';

const { document } = new JSDOM('').window;
const page = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d; };
const echapperHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cleCritere = (nom) => String(nom).trim().toLowerCase();

function monter() {
    const { ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau } = fonctionsDeLEchelle();
    const win = { cleCritere, ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau, echapperHtml };
    const globaux = { ordonnerNiveauxParPlage, valeurNumeriqueDuNiveau, cleCritere, echapperHtml, document };
    ['js/pratiques/inscriptions-cibles.js', 'js/pratiques/objectifs-des-criteres.js', 'js/pratiques/note-cibles.js', 'js/pratiques/objet-suivi.js',
        'js/graphique-polaire.js', 'js/profil-graphique-polaire.js', 'js/profil-forces-defis.js'].forEach((f) => chargerScript(f, globaux, win));
    return win;
}

const DA = '2300001';
const echelle = (id, codes, seuilSuffisance, seuilMaitrise) => ({ id, seuilSuffisance, seuilMaitrise,
    niveaux: codes.split('').map((code, i) => ({ code, nom: 'Niveau ' + code, min: i * 10, max: i * 10 + 9 })) });
const CINQ = echelle('E5', 'ABCDE', 'C', 'D');
const QUATRE = echelle('E4', 'IRMF', 'R', 'M');
/** Un critère par entrée : [nom, code (null : non noté), échelle]. Une copie par critère. */
function lireCriteres(win, entrees, plus = {}) {
    const echelles = new Map(entrees.map((e) => [e[2] ? e[2].id : '', e[2]]));
    return win.ObjetSuivi.lire(Object.assign({
        da: DA, avecPlaces: true, echelleDe: (id) => echelles.get(id) || null,
        criteres: entrees.map(([nom]) => ({ id: cleCritere(nom), etiquette: nom })),
        evaluations: entrees.filter((e) => e[1] !== undefined).map(([critereNom, niveauSelectionne, e], i) => ({ id: 'C' + i, productionId: 'P' + i, echelleId: e ? e.id : 'absente',
            dateEvaluation: '2026-10-0' + (i % 9 + 1), criteres: [{ critereNom, niveauSelectionne }] }))
    }, plus));
}
const distances = (win, lecture) => lecture.objets.map((o) => { const d = win.ProfilGraphiquePolaire.distance(o); return d === null ? null : Math.round(d * 1000) / 1000; });
const plusieurs = (n, code = 'C') => Array.from({ length: n }, (_, i) => ['Critère ' + i, code, CINQ]);
const sousLesNoms = (d) => Array.from(d.querySelectorAll('.gp-sous')).map((t) => t.textContent).join(' ');

describe('la distance : la place du niveau devant les deux seuils de sa propre échelle', () => {
    it('critère 1 : cinq niveaux, chacun à sa distance, jamais au centre', () => {
        const win = monter();
        expect(distances(win, lireCriteres(win, 'ABCDE'.split('').map((c) => ['N' + c, c, CINQ])))).toEqual([0.167, 0.333, 0.5, 0.75, 1]);
    });
    it('critère 2 : deux échelles, deux points au même seuil sont sur le même cercle', () => {
        const win = monter();
        expect(distances(win, lireCriteres(win, [['a', 'C', CINQ], ['b', 'R', QUATRE], ['c', 'D', CINQ], ['d', 'M', QUATRE], ['e', 'E', CINQ], ['f', 'F', QUATRE]])))
            .toEqual([0.5, 0.5, 0.75, 0.75, 1, 1]);
    });
    it('critère 3 : seuils confondus, maîtrise au dernier niveau, réussite au premier : un nombre à chaque fois', () => {
        const win = monter();
        const de = (e) => distances(win, lireCriteres(win, 'ABCDE'.split('').map((c) => ['N' + c, c, e])));
        expect(de(echelle('x', 'ABCDE', 'C', 'C'))).toEqual([0.167, 0.333, 0.75, 0.875, 1]);
        expect(de(echelle('x', 'ABCDE', 'C', 'E'))).toEqual([0.167, 0.333, 0.5, 0.625, 0.75]);
        expect(de(echelle('x', 'ABCDE', 'A', 'D'))).toEqual([0.5, 0.583, 0.667, 0.75, 1]);
        expect(de(echelle('x', 'ABCDE', 'A', 'A'))).toEqual([0.75, 0.813, 0.875, 0.938, 1]);
    });
    it('la distance tombe toujours dans la zone de l’état, pour toute position des deux seuils', () => {
        const win = monter();
        const zones = { defi: (d) => d > 0 && d < 0.5, progression: (d) => d >= 0.5 && d < 0.75, force: (d) => d >= 0.75 && d <= 1 };
        let n = 0;
        'ABCDE'.split('').forEach((s) => 'ABCDE'.split('').forEach((m) => {
            lireCriteres(win, 'ABCDE'.split('').map((c) => ['N' + c, c, echelle('x', 'ABCDE', s, m)])).objets.forEach((o) => {
                n++;
                expect(zones[o.etat](win.ProfilGraphiquePolaire.distance(o)), s + m + o.nom).toBe(true);
            });
        }));
        expect(n).toBe(125);
    });
    it('critère 4 : pas évalué, sans seuils, un seul seuil (même en force), code étranger, échelle absente : axe interrompu, raison dite', () => {
        const win = monter();
        const lecture = lireCriteres(win, [['Non noté', undefined, null], ['Sans seuils', 'E', echelle('n', 'ABCDE')], ['Maîtrise seule', 'E', echelle('m', 'ABCDE', null, 'D')],
            ['Réussite seule', 'A', echelle('r', 'ABCDE', 'C')], ['Étranger', 'Z', CINQ], ['Perdue', 'A', null], ['a', 'C', CINQ], ['b', 'D', CINQ], ['c', 'E', CINQ]]);
        expect(lecture.objets.map((o) => o.etat).slice(2, 4)).toEqual(['force', 'defi']);
        expect(distances(win, lecture)).toEqual([null, null, null, null, null, null, 0.5, 0.75, 1]);
        const d = page(win.ProfilGraphiquePolaire.html(lecture));
        expect(d.querySelectorAll('[data-gp-axe]').length).toBe(3);
        expect(sousLesNoms(d)).toBe('Pas encore évalué Échelle sans ses deux seuils Échelle sans ses deux seuils Échelle sans ses deux seuils Niveau absent de l’échelle Échelle introuvable Niveau C Niveau D Niveau E');
        expect(d.textContent).toContain('ce n’est pas un zéro');
    });
});

describe('les places : demandées, sinon la lecture est celle d’avant', () => {
    it('sans `avecPlaces`, aucun objet n’en porte ; avec, rien d’autre ne change', () => {
        const win = monter();
        const entrees = plusieurs(3).concat([['Vide', undefined, null]]);
        const sans = lireCriteres(win, entrees, { avecPlaces: false });
        const avec = lireCriteres(win, entrees);
        expect(sans.objets.some((o) => 'places' in o)).toBe(false);
        expect(avec.objets.map((o) => !!o.places)).toEqual([true, true, true, false]);
        avec.objets.forEach((o) => { delete o.places; });
        expect(avec).toEqual(sans);
    });
    it('critère 6 : un objectif prend la place du plus bas de ses critères ; une cible, celle de l’échelle de la pratique', () => {
        const win = monter();
        const correspondance = { aDesLiens: true, suivis: () => [{ cle: 'OBJ', objectif: true }] };
        const o = win.ObjetSuivi.lire({ da: DA, avecPlaces: true, correspondance, echelleDe: () => CINQ, criteres: [{ id: 'OBJ', etiquette: 'Un objectif', objectif: { id: 1 }, sources: [{ cle: 'a' }, { cle: 'b' }] }],
            evaluations: [{ id: 'C', echelleId: 'E5', dateEvaluation: '2026-10-01', criteres: [{ critereNom: 'a', niveauSelectionne: 'E' }, { critereNom: 'b', niveauSelectionne: 'B' }] }] }).objets[0];
        expect(o.places).toEqual({ rang: 2, reussite: 3, maitrise: 4, dernier: 5 });
        expect(win.ProfilGraphiquePolaire.distance(o)).toBeCloseTo(1 / 3, 5);

        const cibles = ['cb1', 'cb2'].map((id) => ({ id, etiquette: id }));
        const liste = [{ type: 'inscription', id: 'i1', da: DA, ensembleId: 'S', cibleId: 'cb1', niveau: 'M', date: '2026-10-01', origine: 'observation' }];
        const retenue = win.NoteCibles.retenirParCible({ liste, da: DA, ensembleId: 'S', cibles, echelle: QUATRE, codeSansDonnee: '', regle: 'meilleur' });
        const c = win.ObjetSuivi.lire({ mode: 'cibles', avecPlaces: true, lectureCibles: { retenue, echelle: QUATRE } }).objets;
        expect(c[0].places).toEqual({ rang: 3, reussite: 2, maitrise: 3, dernier: 4 });
        expect('places' in c[1]).toBe(false);
    });
});

/** Douze cibles, posées telles que `lire` les rend : [niveau situé ou non, copies, observations, conversations]. */
const cibles = (...l) => ({ mode: 'cibles', objets: l.map(([situe, copies, observations, conversations], i) => Object.assign({
    id: 'c' + i, nom: 'Cible ' + i, etat: situe ? 'progression' : 'sansRepere', raison: situe ? null : 'aucun-niveau', retenu: situe ? { code: 'C', nom: 'En développement', rang: 3 } : null,
    traces: { copies, observations, conversations }, derniere: null, niveauSOLO: null, ponderation: 0, horsDepistage: false
}, situe ? { places: { rang: 3, reussite: 3, maitrise: 4, dernier: 5 } } : {})) });
const DOUZE = () => cibles([1, 1, 0, 0], [1, 2, 0, 0], [1, 1, 1, 0], [1, 0, 1, 1], [1, 1, 0, 0], [1, 3, 0, 0], [1, 1, 1, 1], [1, 2, 0, 0], [1, 1, 0, 1], [0, 0, 2, 1], [0, 0, 1, 0], [0, 0, 0, 0]);

describe('quand le graphique paraît, et quels rayons', () => {
    it('critère 5 : deux situés, treize situés, aucun objet : rien ; trois et douze : le graphique', () => {
        const win = monter();
        const html = (entrees) => win.ProfilGraphiquePolaire.html(lireCriteres(win, entrees));
        expect([html(plusieurs(2)), html(plusieurs(2).concat([['Vide', undefined, null]])), html(plusieurs(13)), html([])]).toEqual(['', '', '', '']);
        [3, 12].forEach((n) => expect(page(html(plusieurs(n))).querySelectorAll('[data-gp-axe]').length).toBe(n));
    });
    it('treize dont un sans niveau : le choix reste offert et une phrase dit pourquoi', () => {
        const win = monter();
        const d = page(win.ProfilGraphiquePolaire.html(lireCriteres(win, plusieurs(12).concat([['Vide', undefined, null]]))));
        expect(d.querySelector('.osg').dataset.vue).toBe('trop');
        expect(d.querySelector('.gp')).toBeNull();
        expect(d.textContent).toContain('Au-delà de douze critères');
        expect(d.querySelectorAll('.osg-bouton').length).toBe(3);
    });
    it('critère 10 : les trois choix, la cible à deux traces sans niveau, le compte des cachées', () => {
        const win = monter();
        const rendre = (choix) => { win.choisirRayonsDuProfil(choix); return page(win.ProfilGraphiquePolaire.html(DOUZE())); };
        const compte = (d) => [d.querySelectorAll('path.gp-grille').length, d.querySelectorAll('[data-gp-axe]').length, d.querySelector('.osg-caches').textContent];
        let d = rendre('tous');
        expect(compte(d)).toEqual([12, 9, '']);
        expect(d.querySelector('[data-param="tous"]').textContent).toBe('Toutes');
        expect(sousLesNoms(d)).toContain('Sans niveau, 3 traces Sans niveau, 1 trace Pas encore évaluée');
        d = rendre('niveau');
        expect(compte(d)).toEqual([9, 9, '9 cibles affichées sur 12. 3 sont cachées par ton choix.']);
        expect(d.querySelector('[data-param="niveau"]').getAttribute('aria-pressed')).toBe('true');
        d = rendre('traces');
        expect(compte(d)).toEqual([8, 7, '8 cibles affichées sur 12. 4 sont cachées par ton choix.']);
        expect(sousLesNoms(d)).toContain('Sans niveau, 3 traces');
    });
    it('un choix qui laisse moins de trois points : pas de dessin, une phrase, le choix reste offert', () => {
        const win = monter();
        const d = () => page(win.ProfilGraphiquePolaire.html(cibles([1, 1, 0, 0], [1, 1, 0, 0], [1, 2, 0, 0], [1, 1, 0, 0])));
        win.choisirRayonsDuProfil('traces');
        expect(d().querySelector('.gp')).toBeNull();
        expect(d().textContent).toContain('1 cible retenue sur 4. 3 sont cachées par ton choix.');
        expect(d().textContent).toContain('Il faut au moins trois cibles avec un niveau');
        expect(d().querySelectorAll('.osg-bouton').length).toBe(3);
        win.choisirRayonsDuProfil('inconnu');   // sans effet
        expect(d().querySelector('[data-param="traces"]').getAttribute('aria-pressed')).toBe('true');
    });
    it('une trace annulée ne compte pas', () => {
        const win = monter();
        const liste = ['i1', 'i2'].map((id) => ({ type: 'inscription', id, da: DA, ensembleId: 'S', cibleId: 'cb', niveau: '', date: '2026-10-01', origine: 'observation' }));
        const lire = (l) => {
            const retenue = win.NoteCibles.retenirParCible({ liste: l, da: DA, ensembleId: 'S', cibles: [{ id: 'cb', etiquette: 'cb' }], echelle: CINQ, codeSansDonnee: '', regle: 'meilleur' });
            return win.ProfilGraphiquePolaire.lire(win.ObjetSuivi.lire({ mode: 'cibles', lectureCibles: { retenue, echelle: CINQ } }).objets, 'traces').rayons.length;
        };
        expect(lire(liste)).toBe(1);
        expect(lire(liste.concat([{ type: 'annulation', id: 'a1', da: DA, inscriptionId: 'i2', date: '2026-10-02' }]))).toBe(0);
    });
});

describe('l’onglet', () => {
    const PIEGE = '<img src=x onerror=alert(1)>';
    it('critères 7 et 8 : les listes sont celles d’avant, le graphique au-dessus ; un nom piégé s’affiche tel quel', () => {
        const win = monter();
        const lecture = lireCriteres(win, plusieurs(4).concat([[PIEGE, 'D', CINQ]]));
        const avec = page(win.ProfilForcesDefis.htmlDeLaLecture(lecture));
        expect(avec.querySelector('img')).toBeNull();
        expect(avec.querySelector('.osg').textContent).toContain('<img src=x');
        expect(avec.querySelector('.osg').nextElementSibling.className).toContain('os-liste--force');
        avec.querySelector('.osg').remove();
        delete win.ProfilGraphiquePolaire;
        expect(avec.innerHTML).toBe(page(win.ProfilForcesDefis.htmlDeLaLecture(lireCriteres(win, plusieurs(4).concat([[PIEGE, 'D', CINQ]]), { avecPlaces: false }))).innerHTML);
    });
    it('critère 11 : l’étiquette du graphique le résume, sans nom ni DA', () => {
        const win = monter();
        const l = page(win.ProfilGraphiquePolaire.html(lireCriteres(win, [['a', 'A', CINQ], ['b', 'C', CINQ], ['c', 'D', CINQ], ['d', 'E', CINQ], ['e', undefined, null]])));
        expect(l.querySelector('.gp').getAttribute('aria-label').replace(/\u00a0/g, ' ')).toBe('Forces et défis, 5 critères : 2 en force, 1 en progression, 1 en défi, 1 sans point. Les niveaux sont dans les listes qui suivent.');
        expect(l.innerHTML).not.toContain(DA);
    });
});

/*
 * JOURNAL DES CONTRE-ÉPREUVES (29 déc. 2026) : chaque mutation posée, le banc rejoué rouge, puis retirée.
 *   js/profil-graphique-polaire.js : un seul seuil suffit ; le plus bas niveau au centre ; la division par zéro quand la maîtrise
 *   est au dernier niveau ; les observations hors du compte des traces ; « deux traces » dès une ; « avec un niveau » qui garde
 *   tout ; treize rayons permis ; les cachées jamais comptées ; la raison d'un seul seuil tue.
 *   js/pratiques/objet-suivi.js : les places sans la demande ; celles d'un objectif perdues ; le dernier rang remplacé par la maîtrise.
 *   js/profil-forces-defis.js : le graphique absent de l'onglet.
 */
