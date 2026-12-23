/**
 * #1084, entrée 7.92 (lot C de la 1.287, 23 déc. 2026) — LES RENCONTRES D'UN SERVICE AU CALENDRIER DU TRIMESTRE.
 * Consigne du 22 déc. 2026 (« repérer et accompagner », lot C). Rapport : plans de travail/RAPPORT-2026-12-23-rencontres-au-calendrier.md.
 *
 * Modules RÉELS : modes.js (`contexteActifEstService`, `titreInterventionAffiche`), interventions.js
 * (`rencontresDuServiceParDate`) et calendrier-vue.js, montés par le bac de Suivi.
 *
 * VERROUILLÉ ICI :
 *   1. sur un service, un badge les jours où une rencontre du contexte actif existe ; le nombre à partir de deux ;
 *   2. ni les brouillons jamais enregistrés, ni les rencontres nées dans un autre contexte ;
 *   3. toucher le jour (la cellule entière) mène à Suivi › Rencontres ;
 *   4. la légende dit « Rencontre » ;
 *   5. en mode anonymisé, le titre écrit ne paraît pas : le titre générique daté le remplace ;
 *   6. un titre est échappé ;
 *   7. DANS UN COURS, le calendrier est le même qu'avant, à l'octet près, avec ou sans interventions.
 *
 * BREAK-TESTS (23 déc. 2026) : `_surService` rendu toujours vrai dans `rencontresDuServiceParDate` → l'essai 7 rougit ;
 * le filtre `_interventionsLisibles` retiré → l'essai 2 rougit ; `titreInterventionAffiche` remplacé par `i.titre` →
 * l'essai 5 rougit ; `echapperHtml` retiré de l'infobulle → l'essai 6 rougit.
 * NON COUVERT : le rendu (place et couleur du badge), le toucher sur iPad : banc Playwright du même nom.
 */
import { describe, it, expect } from 'vitest';
import { monter, storeBase } from './_helpers/bac-suivi.js';

const rencontre = (extra) => Object.assign({ id: 'R', titre: 'Suivi de Zoé Fictive', date: '2026-09-15', heure: '10:00', duree: 1, type: 'individuel',
    niveauRai: 3, contexte: 'hors-classe', description: '', etudiants: ['2000001'], statut: 'planifiee', jamaisSauvegardee: false, groupeCoursId: 'GC1' }, extra);

const RENCONTRES = () => [
    rencontre({ id: 'R1' }),
    rencontre({ id: 'R2', titre: 'Deuxième du 22', date: '2026-09-22', heure: '13:00' }),
    rencontre({ id: 'R3', titre: 'Première du 22', date: '2026-09-22', heure: '09:00' }),
    rencontre({ id: 'R_BROUILLON', titre: 'Jamais enregistrée', date: '2026-09-23', jamaisSauvegardee: true }),
    rencontre({ id: 'R_AILLEURS', titre: 'Née ailleurs', date: '2026-09-24', groupeCoursId: 'GC2' }),
    rencontre({ id: 'R_SANS_DATE', titre: 'Sans date', date: '' })
];

function banc({ nature, interventions, anonymise }) {
    const store = storeBase();
    store.cours = [{ id: 'GC1', nomCours: 'Contexte du banc', nature }];
    store.test_cadreCalendrier = { dateDebut: '2026-08-24' };
    store.test_journeesSansCours = [];
    store.test_interventions = interventions;
    if (anonymise) store.modeApplication = 'anonymisation';
    let html = null;
    const conteneur = { set innerHTML(v) { html = v; }, get innerHTML() { return html; }, addEventListener() {} };
    const section = { querySelector: (s) => (s === '#conteneur-calendrier' ? conteneur : null) };
    let b = null;
    b = monter(store, {
        elements: { 'calendrier-vue': section, 'conteneur-calendrier': conteneur },
        modules: ['js/interventions.js', 'js/calendrier-vue.js'],
        globaux: {
            titreInterventionAffiche: (...a) => b.winModes.titreInterventionAffiche(...a),
            calculerStatistiquesCalendrier: () => ({ semaines: 15, joursCours: 30 }),
            sessionDepuisMois: () => 'A'
        }
    });
    b.winModes.dateEnLettres = (d, o) => d.toLocaleDateString('fr-CA', o);
    b.win.afficherCalendrierScolaire();
    b.restaurerHorloge();
    expect(html, 'le calendrier est rendu').toBeTruthy();
    return html;
}
const cellule = (html, date) => (html.match(new RegExp('<td [^>]*data-date="' + date + '"[^>]*>.*?</td>')) || [''])[0];

describe('#1084 (7.92) — les rencontres d\'un service au calendrier', () => {
    it('1. sur un service : un badge le jour d\'une rencontre, le nombre à partir de deux', () => {
        const html = banc({ nature: 'service', interventions: RENCONTRES() });
        const le15 = cellule(html, '2026-09-15');
        expect(le15).toContain('<span class="cal-rencontre-badge"></span>');
        expect(le15).toContain('title="Rencontre : Suivi de Zoé Fictive"');
        const le22 = cellule(html, '2026-09-22');
        expect(le22).toContain('<span class="cal-rencontre-badge" data-count="2">2</span>');
        expect(le22).toContain('title="2 rencontres · Première du 22 · Deuxième du 22"');   // dans l'ordre des heures
        expect(cellule(html, '2026-09-16')).not.toContain('cal-rencontre-badge');
    });

    it('2. ni brouillon jamais enregistré, ni rencontre d\'un autre contexte, ni rencontre sans date', () => {
        const html = banc({ nature: 'service', interventions: RENCONTRES() });
        expect(cellule(html, '2026-09-23')).not.toContain('cal-rencontre-badge');
        expect(cellule(html, '2026-09-24')).not.toContain('cal-rencontre-badge');
        expect(html).not.toContain('Jamais enregistrée');
        expect(html).not.toContain('Née ailleurs');
        expect(html).not.toContain('Sans date');
        expect((html.match(/class="cal-rencontre-badge"/g) || []).length).toBe(2);
    });

    it('3. toucher le jour mène à Suivi › Rencontres ; un jour sans rencontre ne mène nulle part', () => {
        const html = banc({ nature: 'service', interventions: RENCONTRES() });
        const le15 = cellule(html, '2026-09-15');
        expect(le15).toMatch(/^<td class="[^"]*calendrier-jour-rencontre[^"]*"/);
        expect(le15).toContain('data-action="naviguerVers" data-param="suivi" data-param2="rencontres"');
        expect(cellule(html, '2026-09-16')).not.toContain('data-action');
    });

    it('4. la légende dit « Rencontre », sur un service seulement', () => {
        const html = banc({ nature: 'service', interventions: [] });
        expect(html).toMatch(/data-legende="rencontre">.*?<span class="calendrier-legende-label">Rencontre<\/span>/);
    });

    it('5. en mode anonymisé, le titre écrit ne paraît pas', () => {
        const html = banc({ nature: 'service', interventions: RENCONTRES(), anonymise: true });
        expect(html).not.toContain('Zoé');
        expect(html).not.toContain('du 22"');
        expect(cellule(html, '2026-09-15')).toContain('title="Rencontre : Rencontre du 15 septembre"');
    });

    it('6. un titre est échappé', () => {
        const html = banc({ nature: 'service', interventions: [rencontre({ titre: '"><img src=x> & co' })] });
        expect(html).not.toContain('<img');
        expect(cellule(html, '2026-09-15')).toContain('title="Rencontre : &quot;&gt;&lt;img src=x&gt; &amp; co"');
    });

    it('7. dans un cours, le calendrier ne change pas, avec ou sans interventions', () => {
        const sans = banc({ nature: 'cours', interventions: [] });
        const avec = banc({ nature: 'cours', interventions: RENCONTRES() });
        expect(avec).toBe(sans);
        expect(avec).not.toContain('cal-rencontre-badge');
        expect(avec).not.toContain('data-legende="rencontre"');
        expect(avec).not.toContain('naviguerVers');
    });
});
