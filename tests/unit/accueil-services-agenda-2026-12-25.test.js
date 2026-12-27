import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

// L'AGENDA DES SERVICES LIT LE CALENDRIER (25 déc. 2026, lot A des cartes de l'accueil, visé pour la 1.304).
// `AccueilOrtho.construire` reçoit `calendrier` (le cadre, les jours et les trimestres lus par la vue) : la semaine
// nomme les congés, dit « Semaine sans cours », et, samedi et dimanche, montre la semaine qui vient. Sans
// `calendrier`, la semaine d'avant, mot pour mot. Données fictives.

function monter() {
    const win = chargerScript('js/accueil-moment.js', {});
    win.DossiersService = {
        seancesActives: (d) => (d.seances || []).map((seance) => ({ seance })),
        episodeOuvert: (d) => d.ouvert || null,
        episodeCourant: () => null,
        interventionsDuDossier: () => []
    };
    return chargerScript('js/orthopedagogie/accueil-ortho.js', {}, win).AccueilOrtho;
}

const jour = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 10, 0); };
const cours = (n) => ({ statut: 'cours', numeroSemaine: n });
const plan = { statut: 'semaine-planification' };
const CALENDRIER = {
    type: 'service',
    cadre: { dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22', remiseNotes: '2026-12-29' },
    jours: {
        '2026-10-07': cours(7), '2026-10-12': plan, '2026-10-13': plan, '2026-10-14': plan, '2026-10-15': plan, '2026-10-16': plan,
        '2026-10-19': cours(8), '2026-10-26': cours(9),
        '2026-11-09': { statut: 'conge', motif: 'Journée pédagogique' }, '2026-11-11': cours(11),
        '2026-12-21': { statut: 'semaine-examens' }, '2026-12-22': { statut: 'semaine-examens' }
    },
    trimestres: [{ id: 'a2026', nom: 'Automne 2026', actif: true, cadre: null }]
};
const RANGE = { dossiers: [
    { id: 'D1', nom: 'Loutre Studieuse', ouvert: {}, seances: [{ date: '2026-10-13' }, { date: '2026-10-26' }] },
    { id: 'D2', nom: 'Castor Patient', ouvert: {}, seances: [{ date: '2026-11-10' }] }
] };
const agenda = (date, plus = {}) => {
    const html = monter().construire({}, RANGE, Object.assign({ nom: (d) => d.nom, aujourdhui: jour(date), calendrier: CALENDRIER }, plus));
    return tranche(html, '<section class="auj-agenda"', '<section class="auj-blocs"');
};

describe('l’agenda des services lit le calendrier', () => {
    it('une semaine sans cours le dit ; un jour sans séance dit « Sans séance », un jour avec séance montre la séance', () => {
        const html = agenda('2026-10-14');
        expect(html).toContain('<strong>Semaine sans cours</strong>, entre les semaines 7 et 8 <span class="auj-attenue">· 2 élèves suivi·es</span>');
        expect(html.match(/auj-pill--note">Sans séance</g)).toHaveLength(4);
        expect(html).toContain('Loutre Studieuse');
        expect(html).not.toContain('Sans cours<');
    });

    it('un congé est nommé ; la séance du lendemain reste', () => {
        const html = agenda('2026-11-10');
        expect(html).toContain('<div class="auj-pill auj-pill--note">Journée pédagogique</div>');
        expect(html).toContain('Castor Patient');
        expect(html).toContain('<strong>Semaine 11</strong> <span class="auj-attenue">· 2 élèves suivi·es</span>');   // la semaine du calendrier
    });

    it('la fin du trimestre se dit le jour même ; la remise des notes, jamais dans un service', () => {
        const html = agenda('2026-12-21');
        expect(html).toContain('<strong>Semaine d’examens</strong>');
        expect(html).toContain('<div class="auj-pill auj-pill--note">Fin du trimestre</div>');
        expect(agenda('2026-12-29')).not.toContain('Remise des notes');
    });

    it('samedi et dimanche : la semaine qui vient, sans « aujourd’hui »', () => {
        for (const fds of ['2026-10-24', '2026-10-25']) {
            const html = agenda(fds);
            expect(html).toContain('Lun. 26');
            expect(html).not.toContain('aujourd’hui');
        }
    });

    it('sans dates de trimestre : la ligne qui invite à les poser', () => {
        const html = agenda('2026-10-28', { calendrier: { type: 'service', cadre: {}, jours: {}, trimestres: [] } });
        expect(html).toContain('<strong>Semaine du 26 octobre</strong>');
        expect(html).toContain('Pose les dates de ton trimestre pour que ces cartes suivent le calendrier.');
    });

    it('sans `calendrier` : la semaine d’avant, sans note ni invitation', () => {
        const html = agenda('2026-10-14', { calendrier: null });
        expect(html).toContain('<strong>Semaine du 12 octobre</strong>');
        expect(html).not.toContain('auj-pill--note');
        expect(html).not.toContain('Pose les dates');
    });
});
