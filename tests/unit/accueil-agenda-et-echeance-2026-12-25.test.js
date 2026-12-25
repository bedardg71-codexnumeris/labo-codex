import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// L'ACCUEIL LIT LE CALENDRIER (25 déc. 2026, lot A des cartes de l'accueil, visé pour la 1.304).
//  1. L'échéance posée PAR GROUPE : « Ce qui ressort » rendait l'entrée du groupe ({ date, assignee }) au lieu de sa
//     date ; un travail non remis n'était alors jamais signalé. Même date commune ou par groupe : même résultat.
//  2. L'agenda : congés et journées particulières nommés, « Semaine sans cours », échéances de la semaine,
//     samedi et dimanche tournés vers la semaine qui vient. Données fictives.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceAccueil = readFileSync(path.join(racine, 'js', 'accueil-aujourdhui.js'), 'utf8');
const AccueilMoment = chargerScript('js/accueil-moment.js', {}).AccueilMoment;

const GC = { id: 'GC_fictif_A', groupeNum: '00042', coursId: 'C1' };
const jour = (s, h = 10) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, h, 0); };

function chargerAccueil(store = {}) {
    const window = { AccueilMoment, obtenirSeancesCompletesDuGroupe: () => store.seances || {} };
    const db = { getSync: (k, d) => (k in store ? store[k] : d) };
    const echapperHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    new Function('window', 'db', 'document', 'cle', 'echapperHtml', sourceAccueil)(window, db, { getElementById: () => null }, (k) => 'a2026_' + k, echapperHtml);
    return window.AccueilAujourdhui;
}

const ELEVE = { da: '9000001', prenom: 'Suricate', nom: 'Lefictif' };
const nonRemis = (production) => ({
    lignes: [{ productionId: production.id, da: ELEVE.da, _workflow: 'non-recu' }],
    productions: [production],
    etudiants: [ELEVE]
});

describe('« Ce qui ressort » : le travail non remis, que l’échéance soit commune ou posée par groupe', () => {
    const A = chargerAccueil();
    const AUJ = jour('2026-10-28');
    const commune = { id: 'P4', titre: 'Artefact 4', dateEcheance: '2026-10-26' };
    const parGroupe = { id: 'P4', titre: 'Artefact 4', echeancesParGroupe: { [GC.id]: { date: '2026-10-26', assignee: true } } };

    it('la date commune passée : le travail est signalé', () => {
        expect(A._genererCeQuiRessort(GC, nonRemis(commune), AUJ)).toContain('Non remis : Artefact 4');
    });

    it('la même date posée par groupe : le même signalement (rouge avant le 25 déc. 2026)', () => {
        const html = A._genererCeQuiRessort(GC, nonRemis(parGroupe), AUJ);
        expect(html).toContain('Non remis : Artefact 4');
        expect(html).toBe(A._genererCeQuiRessort(GC, nonRemis(commune), AUJ));
    });

    it('une échéance à venir, des consignes non transmises, ou la date d’un AUTRE groupe : rien n’est signalé', () => {
        const aVenir = { id: 'P4', titre: 'Artefact 4', echeancesParGroupe: { [GC.id]: { date: '2026-10-30' } } };
        const nonTransmis = { id: 'P4', titre: 'Artefact 4', echeancesParGroupe: { [GC.id]: { date: '2026-10-26', assignee: false } } };
        const autreGroupe = { id: 'P4', titre: 'Artefact 4', dateEcheance: '2026-10-26', echeancesParGroupe: { GC_fictif_B: { date: '2026-10-26' } } };
        for (const p of [aVenir, nonTransmis, autreGroupe]) {
            expect(A._genererCeQuiRessort(GC, nonRemis(p), AUJ)).toContain('Rien de particulier pour l’instant.');
        }
    });
});

describe('l’agenda de l’enseignement lit le calendrier', () => {
    const cadre = { dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22', remiseNotes: '2026-12-29',
        semainePlanificationDebut: '2026-10-12', semainePlanificationFin: '2026-10-16' };
    const cours = (n) => ({ statut: 'cours', numeroSemaine: n });
    const store = {
        a2026_cadreCalendrier: cadre,
        a2026_calendrierComplet: {
            '2026-10-07': cours(7),
            '2026-10-12': { statut: 'semaine-planification' }, '2026-10-13': { statut: 'semaine-planification' }, '2026-10-14': { statut: 'semaine-planification' },
            '2026-10-15': { statut: 'semaine-planification' }, '2026-10-16': { statut: 'semaine-planification' },
            '2026-10-19': cours(8),
            '2026-10-26': cours(9), '2026-10-28': cours(9),
            '2026-11-09': { statut: 'conge', motif: 'Journée <b>pédagogique</b>' }, '2026-11-11': cours(11)
        },
        a2026_productions: [
            { id: 'P5', titre: 'Artefact 5', echeancesParGroupe: { [GC.id]: { date: '2026-10-30', assignee: true } } },
            { id: 'P6', titre: 'Artefact 6', echeancesParGroupe: { [GC.id]: { date: '2026-10-29', assignee: false } } }
        ],
        trimestres: [{ id: 'a2026', nom: 'Automne 2026', actif: true }],
        seances: {
            '2026-10-26': [{ debut: '13:00', fin: '15:00', nom: 'A', numeroSemaine: 9 }],
            '2026-10-28': [{ debut: '13:00', fin: '15:00', nom: 'B', numeroSemaine: 9 }],
            '2026-11-11': [{ debut: '13:00', fin: '15:00', nom: 'B', numeroSemaine: 11 }]
        }
    };
    const agenda = (date) => chargerAccueil(store)._genererAgenda(GC, store.seances, jour(date));

    it('une semaine de cours : son numéro, et l’échéance transmise du vendredi (pas celle qui ne l’est pas)', () => {
        const html = agenda('2026-10-28');
        expect(html).toContain('<strong>Semaine 9</strong>');
        expect(html).toContain('<div class="auj-pill auj-pill--echeance">À remettre : Artefact 5</div>');
        expect(html).not.toContain('Artefact 6');
        expect(html).toContain('Mer. 28 · aujourd’hui');
    });

    it('la semaine de planification : « Semaine sans cours, entre les semaines 7 et 8 », chaque jour « Sans cours »', () => {
        const html = agenda('2026-10-14');
        expect(html).toContain('<strong>Semaine sans cours</strong>, entre les semaines 7 et 8');
        expect(html.match(/auj-pill--note">Sans cours</g)).toHaveLength(5);
    });

    it('un congé est nommé par son motif saisi, échappé comme tout texte de l’utilisateur', () => {
        const html = agenda('2026-11-10');
        expect(html).toContain('<div class="auj-pill auj-pill--note">Journée &lt;b&gt;pédagogique&lt;/b&gt;</div>');
        expect(html).toContain('<strong>Semaine 11</strong>');
    });

    it('samedi et dimanche : la semaine qui vient, sans « aujourd’hui »', () => {
        for (const fds of ['2026-10-24', '2026-10-25']) {
            const html = agenda(fds);
            expect(html).toContain('<strong>Semaine 9</strong>');
            expect(html).toContain('Lun. 26');
            expect(html).not.toContain('aujourd’hui');
        }
    });

    it('après la remise des notes, sans trimestre suivant : « Semaine du… », rien d’inventé', () => {
        expect(agenda('2027-01-06')).toContain('<strong>Semaine du 4 janvier</strong>');
    });

    it('sans dates de trimestre : l’agenda d’avant, et la ligne qui invite à les poser', () => {
        const sans = Object.assign({}, store, { a2026_cadreCalendrier: {}, a2026_calendrierComplet: {} });
        const html = chargerAccueil(sans)._genererAgenda(GC, {}, jour('2026-10-28'));
        expect(html).toContain('<strong>Semaine du 26 octobre</strong>');
        expect(html).toContain('Pose les dates de ton trimestre pour que ces cartes suivent le calendrier.');
        expect(agenda('2026-10-28')).not.toContain('Pose les dates');
    });
});
