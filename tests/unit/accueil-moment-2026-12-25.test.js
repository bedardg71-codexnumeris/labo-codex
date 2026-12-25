import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// LE MOMENT DU TRIMESTRE (25 déc. 2026, lot A des cartes de l'accueil, visé pour la 1.304).
// `AccueilMoment` (js/accueil-moment.js) est pur : il reçoit la date, le cadre, le calendrier et les trimestres.
// Ici : chaque moment, ses bornes (premier et dernier jours), la fin de semaine, les dates absentes, un trimestre
// suivant présent ou absent, l'hiver activé avec l'automne non clos. Données fictives.

const AM = chargerScript('js/accueil-moment.js', {}).AccueilMoment;

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const jour = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 10, 0); };

// Un automne fictif : du lundi 24 août au vendredi 11 décembre 2026 ; planification du 12 au 16 octobre ;
// examens du 14 au 22 décembre ; remise des notes le 29 décembre ; cours le lundi et le mercredi.
const CADRE = {
    dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22', remiseNotes: '2026-12-29',
    semainePlanificationDebut: '2026-10-12', semainePlanificationFin: '2026-10-16',
    semaineExamensDebut: '2026-12-14', semaineExamensFin: '2026-12-22'
};
const CONGES = { '2026-11-09': 'Journée pédagogique', '2026-11-19': '' };   // après la planification : les semaines 7 et 8 l'encadrent
const REPRISES = { '2026-09-11': 'Lundi' };   // un vendredi à l'horaire du lundi

/** Le calendrier complet, à la façon de `genererCalendrierComplet` (statuts seulement ; semaine = paquet de 5 jours effectifs). */
function calendrier(cadre = CADRE) {
    const jours = {};
    let rang = 0;
    for (let d = jour(cadre.dateDebut); iso(d) <= cadre.finTrimestre; d.setDate(d.getDate() + 1)) {
        const s = iso(d);
        const fds = d.getDay() === 0 || d.getDay() === 6;
        const dans = (a, b) => a && b && s >= a && s <= b;
        const effectif = !fds && s <= cadre.finCours && !dans(cadre.semainePlanificationDebut, cadre.semainePlanificationFin)
            && !dans(cadre.semaineExamensDebut, cadre.semaineExamensFin) && !(s in CONGES);
        if (effectif) rang++;
        const numeroSemaine = effectif ? Math.ceil(rang / 5) : undefined;
        let info;
        if (fds) info = { statut: 'weekend' };
        else if (dans(cadre.semainePlanificationDebut, cadre.semainePlanificationFin)) info = { statut: 'semaine-planification' };
        else if (dans(cadre.semaineExamensDebut, cadre.semaineExamensFin)) info = { statut: 'semaine-examens' };
        else if (s in CONGES) info = { statut: 'conge', motif: CONGES[s] };
        else if (s in REPRISES) info = { statut: 'reprise', jourRemplace: REPRISES[s], numeroSemaine };
        else if (s <= cadre.finCours && (d.getDay() === 1 || d.getDay() === 3)) info = { statut: 'cours', numeroSemaine };
        else if (s <= cadre.finCours) info = { statut: 'jour-ouvrable', numeroSemaine };
        else info = { statut: 'hors-cours' };
        jours[s] = info;
    }
    return jours;
}
const JOURS = calendrier();
const AUTOMNE = { id: 'a2026', nom: 'Automne 2026', actif: true, archive: false, cadre: CADRE };
const CADRE_HIVER = { dateDebut: '2027-01-20', finCours: '2027-05-14', finTrimestre: '2027-05-25', remiseNotes: '2027-05-31' };
const HIVER = { id: 'h2027', nom: 'Hiver 2027', actif: false, archive: false, cadre: CADRE_HIVER };

const moment = (date, plus = {}) => AM.calculer(Object.assign({ aujourdhui: jour(date), cadre: CADRE, jours: JOURS, trimestres: [AUTOMNE] }, plus));

describe('le moment du trimestre : les cinq moments et leurs bornes', () => {
    it('une semaine de cours, du premier au dernier jour de cours', () => {
        expect(moment('2026-08-24').moment).toBe('cours');      // le premier jour
        expect(moment('2026-10-28').moment).toBe('cours');      // un mercredi où l'on enseigne
        expect(moment('2026-10-29').moment).toBe('cours');      // un jeudi sans cours, dans une semaine de cours
        expect(moment('2026-12-11').moment).toBe('cours');      // le dernier jour de cours
    });

    it('la veille du premier jour : entre deux trimestres ; le lendemain du dernier : la fin', () => {
        expect(moment('2026-08-23').moment).toBe('entre');
        expect(moment('2026-12-12').moment).toBe('fin');
    });

    it('un jour de congé est « sans cours », même dans une semaine où il y a des cours', () => {
        const m = moment('2026-11-09');
        expect(m.moment).toBe('sans-cours');
        expect(m.conge).toEqual({ motif: 'Journée pédagogique' });
        expect(m.semaine.nature).toBe('cours');                 // le mercredi 11, il y a cours
        expect(m.retour).toBe('2026-11-11');
        expect(moment('2026-11-10').moment).toBe('cours');      // le lendemain, on y revient
    });

    it('une semaine sans aucun jour de cours est « sans cours », et dit entre quelles semaines elle tombe', () => {
        const m = moment('2026-10-14');
        expect(m.moment).toBe('sans-cours');
        expect(m.conge).toBeNull();
        expect(m.semaine.nature).toBe('sans-cours');
        expect(m.semaine.semaineAvant).toBe(7);
        expect(m.semaine.semaineApres).toBe(8);
        expect(m.retour).toBe('2026-10-19');
    });

    it('la fin : de la fin des cours (exclue) à la remise des notes, jours restants comptés', () => {
        const m = moment('2026-12-16');
        expect(m.moment).toBe('fin');
        expect(m.limite).toBe('2026-12-29');
        expect(m.natureLimite).toBe('remise');
        expect(m.joursRestants).toBe(13);
        expect(moment('2026-12-29').moment).toBe('fin');        // le jour de la remise
        expect(moment('2026-12-29').joursRestants).toBe(0);
        expect(moment('2026-12-30').moment).toBe('entre');      // le lendemain
    });

    it('dans les services, la fin va jusqu’à la fin du trimestre, pas jusqu’à la remise des notes', () => {
        expect(moment('2026-12-22', { type: 'service' }).moment).toBe('fin');
        expect(moment('2026-12-22', { type: 'service' }).natureLimite).toBe('fin');
        expect(moment('2026-12-23', { type: 'service' }).moment).toBe('entre');
        expect(moment('2026-12-23').moment).toBe('fin');        // en enseignement, il reste la remise
    });

    it('les notes livrées déjà rangées : « entre » sans attendre la date (enseignement seulement, après les cours)', () => {
        expect(moment('2026-12-16', { notesLivrees: true }).moment).toBe('entre');
        expect(moment('2026-12-16', { notesLivrees: true, type: 'service' }).moment).toBe('fin');
        expect(moment('2026-10-28', { notesLivrees: true }).moment).toBe('cours');
    });
});

describe('le moment du trimestre : les dates absentes, rien n’est deviné', () => {
    it('aucune date saisie : « inconnu »', () => {
        const m = AM.calculer({ aujourdhui: jour('2026-10-28'), cadre: {}, jours: {}, trimestres: [] });
        expect(m.moment).toBe('inconnu');
        expect(m.semaine.nature).toBe('inconnu');
        expect(m.suivant).toBeNull();
        expect(m.aTerminer).toBeNull();
    });

    it('sans cadre du tout, ou sans fin des cours : « inconnu »', () => {
        expect(AM.calculer({ aujourdhui: jour('2026-10-28') }).moment).toBe('inconnu');
        expect(AM.calculer({ aujourdhui: jour('2026-10-28'), cadre: { dateDebut: '2026-08-24' } }).moment).toBe('inconnu');
    });

    it('sans remise des notes : la fin du trimestre ; sans fin du trimestre : la fin des cours', () => {
        const sansRemise = Object.assign({}, CADRE, { remiseNotes: '' });
        expect(moment('2026-12-22', { cadre: sansRemise }).moment).toBe('fin');
        expect(moment('2026-12-22', { cadre: sansRemise }).natureLimite).toBe('fin');
        expect(moment('2026-12-23', { cadre: sansRemise }).moment).toBe('entre');
        const sansFin = Object.assign({}, sansRemise, { finTrimestre: '' });
        expect(moment('2026-12-11', { cadre: sansFin }).moment).toBe('cours');
        expect(moment('2026-12-12', { cadre: sansFin }).moment).toBe('entre');   // jamais de « fin » : rien ne la borne
    });
});

describe('le moment du trimestre : samedi et dimanche regardent la semaine qui vient', () => {
    it('le lundi regardé', () => {
        expect(AM.lundiRegarde('2026-10-28')).toBe('2026-10-26');   // mercredi
        expect(AM.lundiRegarde('2026-10-26')).toBe('2026-10-26');   // lundi
        expect(AM.lundiRegarde('2026-10-30')).toBe('2026-10-26');   // vendredi
        expect(AM.lundiRegarde('2026-10-31')).toBe('2026-11-02');   // samedi
        expect(AM.lundiRegarde('2026-11-01')).toBe('2026-11-02');   // dimanche
    });

    it('le samedi d’avant la semaine de planification est déjà « sans cours » ; celui d’après une semaine de cours', () => {
        const avant = moment('2026-10-10');
        expect(avant.finDeSemaine).toBe(true);
        expect(avant.lundi).toBe('2026-10-12');
        expect(avant.moment).toBe('sans-cours');
        const apres = moment('2026-10-18');
        expect(apres.lundi).toBe('2026-10-19');
        expect(apres.moment).toBe('cours');
    });

    it('la fin de semaine qui suit le dernier cours est déjà « la fin »', () => {
        expect(moment('2026-12-13').moment).toBe('fin');
    });
});

describe('le moment du trimestre : le trimestre suivant et le trimestre à terminer', () => {
    it('sans trimestre suivant : pas de compte de jours', () => {
        const m = moment('2026-12-30');
        expect(m.moment).toBe('entre');
        expect(m.suivant).toBeNull();
        expect(m.aTerminer).toMatchObject({ id: 'a2026', saison: 'l’automne', actif: true });
    });

    it('avec un hiver créé : il commence dans tant de jours', () => {
        const m = moment('2026-12-25', { trimestres: [AUTOMNE, HIVER], notesLivrees: true });
        expect(m.moment).toBe('entre');
        expect(m.suivant).toMatchObject({ id: 'h2027', saison: 'l’hiver', dateDebut: '2027-01-20', dansJours: 26 });
    });

    it('l’hiver activé, l’automne non clos : l’accueil lit l’hiver, et l’automne reste à terminer', () => {
        const automne = Object.assign({}, AUTOMNE, { actif: false });
        const hiver = Object.assign({}, HIVER, { actif: true });
        const m = AM.calculer({ aujourdhui: jour('2027-01-05'), cadre: CADRE_HIVER, jours: {}, trimestres: [automne, hiver] });
        expect(m.moment).toBe('entre');                             // avant le premier jour de l'hiver
        expect(m.suivant).toMatchObject({ id: 'h2027', actif: true, dansJours: 15 });
        expect(m.aTerminer).toMatchObject({ id: 'a2026', actif: false });
    });

    it('l’automne clos n’est plus à terminer', () => {
        const automne = Object.assign({}, AUTOMNE, { actif: false, archive: true });
        const hiver = Object.assign({}, HIVER, { actif: true });
        const m = AM.calculer({ aujourdhui: jour('2027-01-05'), cadre: CADRE_HIVER, jours: {}, trimestres: [automne, hiver] });
        expect(m.aTerminer).toBeNull();
    });

    it('de deux trimestres finis et non clos, sans actif fini : le plus récent', () => {
        const vieux = { id: 'h2026', nom: 'Hiver 2026', actif: false, archive: false, cadre: { dateDebut: '2026-01-20', finCours: '2026-05-15', remiseNotes: '2026-05-29' } };
        const automne = Object.assign({}, AUTOMNE, { actif: false });
        const hiver = Object.assign({}, HIVER, { actif: true });
        const m = AM.calculer({ aujourdhui: jour('2027-01-05'), cadre: CADRE_HIVER, jours: {}, trimestres: [vieux, automne, hiver] });
        expect(m.aTerminer.id).toBe('a2026');
    });

    it('un nom de trimestre sans saison reconnue ne donne aucune saison', () => {
        expect(AM.nomDeSaison({ nom: 'Pack démo A2025' })).toBe('');
        expect(AM.nomDeSaison({ nom: 'Été 2027' })).toBe('l’été');
        expect(AM.nomDeSaison(null)).toBe('');
    });
});

describe('l’agenda : le titre de la semaine et ce que chaque jour dit', () => {
    const contexte = { cadre: CADRE, jours: JOURS };
    const semaine = (lundi, c = contexte) => AM.decrireSemaine(lundi, c);

    it('une semaine de cours garde son titre (null) et porte son numéro', () => {
        const s = semaine('2026-10-26');
        expect(s.nature).toBe('cours');
        expect(s.numeroSemaine).toBe(9);
        expect(AM.titreDeSemaine(s, null)).toBeNull();
    });

    it('« Semaine sans cours, entre les semaines 7 et 8 »', () => {
        expect(AM.titreDeSemaine(semaine('2026-10-12'), null)).toEqual({ fort: 'Semaine sans cours', suite: ', entre les semaines 7 et 8' });
    });

    it('« Semaine d’examens »', () => {
        expect(AM.titreDeSemaine(semaine('2026-12-14'), null)).toEqual({ fort: 'Semaine d’examens', suite: '' });
    });

    it('« Entre l’automne et l’hiver, semaine du 4 janvier » quand les deux trimestres sont connus', () => {
        const m = moment('2026-12-30', { trimestres: [AUTOMNE, HIVER] });
        const s = semaine('2027-01-04');
        expect(s.nature).toBe('entre');
        expect(AM.titreDeSemaine(s, m)).toEqual({ fort: 'Entre l’automne et l’hiver', suite: ', semaine du 4 janvier' });
    });

    it('sans trimestre suivant, ou sans dates : « Semaine du… », rien d’inventé', () => {
        const m = moment('2026-12-30');
        expect(AM.titreDeSemaine(semaine('2027-01-04'), m)).toEqual({ fort: 'Semaine du 4 janvier', suite: '' });
        expect(AM.titreDeSemaine(semaine('2027-01-04', {}), null)).toEqual({ fort: 'Semaine du 4 janvier', suite: '' });
    });

    it('un congé est nommé par son motif saisi ; sans motif, « Congé » ; aucun férié n’est inscrit dans le code', () => {
        const s = semaine('2026-11-09');
        expect(AM.notesDuJour(s.jours[0], contexte)).toEqual(['Journée pédagogique']);
        expect(AM.notesDuJour(s.jours[1], contexte)).toEqual([]);
        expect(AM.notesDuJour(semaine('2026-11-16').jours[3], contexte)).toEqual(['Congé']);
        // Noël n'est pas saisi (le calendrier s'arrête à la fin du trimestre) : le 25 décembre ne dit rien.
        expect(AM.notesDuJour(semaine('2026-12-21').jours[4], contexte)).toEqual([]);
    });

    it('une reprise dit quel horaire elle suit ; la planification, « Sans cours » ; les examens, « Examens »', () => {
        expect(AM.notesDuJour(semaine('2026-09-07').jours[4], contexte)).toEqual(['Horaire du lundi']);
        expect(AM.notesDuJour(semaine('2026-10-12').jours[1], contexte)).toEqual(['Sans cours']);
        expect(AM.notesDuJour(semaine('2026-10-12').jours[1], Object.assign({ type: 'service' }, contexte))).toEqual(['Sans séance']);
        expect(AM.notesDuJour(semaine('2026-12-14').jours[0], contexte)).toEqual(['Examens']);
    });

    it('la remise des notes se dit en enseignement ; la fin du trimestre, dans les services', () => {
        const service = Object.assign({ type: 'service' }, contexte);
        expect(AM.notesDuJour(semaine('2026-12-28').jours[1], contexte)).toEqual(['Remise des notes']);
        expect(AM.notesDuJour(semaine('2026-12-28').jours[1], service)).toEqual([]);
        expect(AM.notesDuJour(semaine('2026-12-21').jours[1], service)).toEqual(['Examens', 'Fin du trimestre']);
        expect(AM.notesDuJour(semaine('2026-12-21').jours[1], contexte)).toEqual(['Examens']);
    });
});

describe('l’échéance d’un groupe, en lecture stricte', () => {
    it('la date commune, quand aucune date par groupe n’existe', () => {
        expect(AM.echeanceStricte({ dateEcheance: '2026-10-30' }, 'GC_A')).toBe('2026-10-30');
        expect(AM.echeanceStricte({ dateEcheance: '2026-10-30T12:00:00' }, null)).toBe('2026-10-30');
    });

    it('la date du groupe, pas l’objet qui la porte', () => {
        expect(AM.echeanceStricte({ dateEcheance: '2026-10-01', echeancesParGroupe: { GC_A: { date: '2026-10-30', assignee: true } } }, 'GC_A')).toBe('2026-10-30');
        expect(AM.echeanceStricte({ echeancesParGroupe: { GC_A: { date: '2026-10-30' } } }, 'GC_A')).toBe('2026-10-30');   // entrée muette : assignée
    });

    it('pas de repli sur la date commune quand des dates par groupe existent sans entrée pour ce groupe', () => {
        expect(AM.echeanceStricte({ dateEcheance: '2026-10-01', echeancesParGroupe: { GC_B: { date: '2026-10-30' } } }, 'GC_A')).toBeNull();
        expect(AM.echeanceStricte({ dateEcheance: '2026-10-01', echeancesParGroupe: { GC_B: { date: '2026-10-30' } } }, null)).toBeNull();
    });

    it('des consignes non transmises, ou aucune date : rien n’est dû', () => {
        expect(AM.echeanceStricte({ echeancesParGroupe: { GC_A: { date: '2026-10-30', assignee: false } } }, 'GC_A')).toBeNull();
        expect(AM.echeanceStricte({ echeancesParGroupe: { GC_A: { date: '' } } }, 'GC_A')).toBeNull();
        expect(AM.echeanceStricte({}, 'GC_A')).toBeNull();
        expect(AM.echeanceStricte(null, 'GC_A')).toBeNull();
    });
});
