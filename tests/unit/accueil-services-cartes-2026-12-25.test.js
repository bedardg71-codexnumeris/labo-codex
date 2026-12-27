/**
 * BANC (25 déc. 2026) — LES CARTES DE L'ACCUEIL DES SERVICES SUIVENT LE MOMENT DU TRIMESTRE (lot C, visé pour la 1.304).
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-25-cartes-de-l-accueil.md (§ 3, § 4 lot C). Sur les modules RÉELS
 * (`dossiers-service.js`, les modules de cibles, `bilan-centre-aide.js`, `accueil-moment.js`, `accueil-ortho-faits.js`,
 * `accueil-ortho.js`). Les dossiers sont inscrits par les vrais gestes, puis leurs dates sont posées dans le stock (geste
 * de banc) pour que « aujourd'hui » soit une date choisie.
 *
 *   A  services adaptés : une semaine de cours, un congé et une semaine sans cours, la fin du trimestre ;
 *   C  centre d'aide : les mêmes moments, dans ses mots ; les chiffres viennent du bilan collectif, jamais recomptés ;
 *   R  les règles : lecture seule, aucun bouton qui écrit, « Noter ce que tu retiens » absent, les mots de chaque service,
 *      les noms et les textes par le chemin de l'anonymisation, les cartes d'avant quand le moment n'a pas les siennes.
 *
 * Élèves, processus, besoins et interventions FICTIFS.
 */
import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';
import { tranche } from './_helpers/tranche.js';

const COURS = 'COURS_service_fictif';
const A26 = { trimestreId: 'a2026', finDe: () => '' };
const jour = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 10, 0); };
const cours = (n) => ({ statut: 'cours', numeroSemaine: n });
const plan = { statut: 'semaine-planification' };
const CALENDRIER = {
    type: 'service',
    cadre: { dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22', remiseNotes: '2026-12-29' },
    jours: {
        '2026-10-07': cours(7), '2026-10-12': { statut: 'conge', motif: 'Action de grâce' }, '2026-10-13': plan, '2026-10-14': plan, '2026-10-15': plan, '2026-10-16': plan,
        '2026-10-19': cours(8), '2026-10-26': cours(9), '2026-10-28': cours(9),
        '2026-11-09': { statut: 'conge', motif: 'Journée pédagogique' }, '2026-11-11': cours(11),
        '2026-12-14': { statut: 'semaine-examens' }, '2026-12-16': { statut: 'semaine-examens' }
    },
    trimestres: [{ id: 'a2026', nom: 'Automne 2026', actif: true, cadre: null }]
};

function monter() {
    const store = {};
    const win = { estEnModeDemo: () => false };
    const globaux = { db: dbBanc(store, []), cle: (k) => (k === 'dossiersService' ? k : 'a2026_' + k), ...fonctionsDeLEchelle() };
    for (const f of ['js/pratiques/ensembles-cibles.js', 'js/pratiques/inscriptions-cibles.js', 'js/pratiques/note-cibles.js', 'js/orthopedagogie/dossiers-service.js',
        'js/orthopedagogie/bilan-centre-aide.js', 'js/accueil-moment.js', 'js/orthopedagogie/accueil-ortho-faits.js', 'js/orthopedagogie/accueil-ortho.js']) chargerScript(f, globaux, win);
    return { win, DS: win.DossiersService, store };
}
const range = (m) => m.DS.lireService(COURS);
const stock = (m) => m.store.dossiersService.services[COURS];

/** Un dossier, ses séances datées et ses observations ; l'épisode commence à `debut` (posé dans le stock). */
async function dossier(m, eleve, debut, calage) {
    const d = (await m.DS.ouvrirDossier(COURS, eleve, calage)).dossier;
    stock(m).dossiers.find((x) => x.id === d.id).episodes[0].debut = debut;
    return d;
}
const seance = async (m, d, date, description, interventionId, calage) => (await m.DS.inscrireSeance(COURS, d.id, { date, description, interventionId }, calage)).seance;
async function observer(m, d, p, date, niveau, s, calage) {
    const r = await m.DS.inscrireObservation(COURS, { dossierId: d.id, cibleId: p.id, niveau, noteBreve: '', reponses: {}, date, seanceId: s ? s.id : null }, calage);
    expect(r.ok, r.motif).toBe(true);
}

const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function accueil(m, date, plus = {}) {
    const html = m.win.AccueilOrtho.construire({}, range(m), Object.assign({ esc, nom: (d) => `${d.prenom} ${d.nom}`, aujourdhui: jour(date), calendrier: CALENDRIER }, plus));
    const blocs = tranche(html, '<section class="auj-blocs"', '<h2 class="auj-section-titre">');
    const cartes = blocs.split('<section class="auj-bloc"').slice(1);
    return { html, blocs, cartes, texte: (i) => cartes[i].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() };
}

/* ================================================================ Services adaptés */

/**
 * Hibou : épisode du 16 sept., une intervention, trois séances (30 sept., 14 oct., 28 oct.), « Comprendre » monte, « Réviser » ne bouge pas.
 * Renard : épisode du 21 sept., sans intervention, séances des 19 et 26 oct. et une inscrite d'avance (3 nov.), « Réviser » baisse.
 * Libellule : épisode du 1er sept., une séance le 1er oct., une intervention sans séance.
 * Castor : épisode fermé (plus suivi).
 */
async function serviceAdapte() {
    const m = monter();
    const { DS } = m;
    const comprendre = (await DS.enregistrerProcessus(COURS, { etiquette: 'Comprendre la consigne', criteres: '' })).processus;
    const reviser = (await DS.enregistrerProcessus(COURS, { etiquette: 'Réviser', criteres: '' })).processus;
    const n = DS.echelleDuService(range(m)).niveaux.map((x) => x.code);

    const hibou = await dossier(m, { da: '9000001', nom: 'Sage', prenom: 'Hibou' }, '2026-09-16');
    const i = (await DS.ajouterIntervention(COURS, hibou.id, { nom: 'Reformuler la consigne', besoin: 'Lire la consigne en entier.', debut: '2026-09-16', fin: '' })).intervention;
    const h1 = await seance(m, hibou, '2026-09-30', 'Première lecture (fictif).', i.id);
    const h2 = await seance(m, hibou, '2026-10-14', 'Lecture à voix haute d’une consigne, puis reformulation.', i.id);
    await seance(m, hibou, '2026-10-28', 'Séance du jour (fictif).', i.id);
    await observer(m, hibou, comprendre, '2026-09-30', n[0], h1);
    await observer(m, hibou, comprendre, '2026-10-14', n[2], h2);
    await observer(m, hibou, reviser, '2026-09-30', n[1], h1);
    await observer(m, hibou, reviser, '2026-10-14', n[1], h2);

    const renard = await dossier(m, { da: '9000002', nom: 'Agile', prenom: 'Renard' }, '2026-09-21');
    const r1 = await seance(m, renard, '2026-10-19', 'Plan de révision (fictif).');
    const r2 = await seance(m, renard, '2026-10-26', 'Relecture (fictif).');
    await seance(m, renard, '2026-11-03', 'À venir (fictif).');
    await observer(m, renard, reviser, '2026-10-19', n[2], r1);
    await observer(m, renard, reviser, '2026-10-26', n[1], r2);

    const libellule = await dossier(m, { da: '9000003', nom: 'Curieuse', prenom: 'Libellule' }, '2026-09-01');
    await seance(m, libellule, '2026-10-01', 'Rencontre de départ (fictif).');
    await DS.ajouterIntervention(COURS, libellule.id, { nom: 'Se relire avec une liste', besoin: 'Relire seule.', debut: '2026-09-28', fin: '' });

    const castor = await dossier(m, { da: '9000004', nom: 'Patient', prenom: 'Castor' }, '2026-09-01');
    stock(m).dossiers.find((x) => x.id === castor.id).episodes[0].fin = '2026-09-20';
    return { m, n, hibou, renard, libellule, comprendre, reviser };
}

describe('A · services adaptés', () => {
    it('une semaine de cours : la séance du jour et la séance d’avant, les interventions en cours, à relancer', async () => {
        const s = await serviceAdapte();
        const a = accueil(s.m, '2026-10-28');
        expect(a.texte(0)).toContain('Hibou Sage 3e séance de l’épisode Voir le dossier À la dernière séance, le 14 octobre : Lecture à voix haute d’une consigne, puis reformulation.');
        expect(a.texte(0)).toContain('Inscrire une séance');
        expect(a.texte(1)).toMatch(/^[^>]*> ?Interventions en cours Reformuler la consigne Hibou Sage · 3 séances depuis le 16 septembre Voir Se relire avec une liste Libellule Curieuse · en cours depuis le 28 septembre Voir$/);
        // Un·e élève = une ligne ; le fait le plus récent d'abord. Libellule : dernière séance le 1er octobre, il y a plus de 21 jours.
        expect(a.texte(2)).toMatch(/À relancer cette semaine Renard Agile Processus « Réviser » : niveau en baisse Ouvrir Libellule Curieuse Aucune séance depuis le 1er octobre Ouvrir$/);
        expect(a.texte(2)).not.toContain('Hibou');
        expect(a.texte(2)).not.toContain('Castor');
    });

    it('une baisse ne se dit que sur un même processus, à sa dernière observation ; une observation annulée ne compte pas', async () => {
        const s = await serviceAdapte();
        // Renard remonte ensuite : plus de baisse à la dernière observation.
        await observer(s.m, s.renard, s.reviser, '2026-10-27', s.n[3], null);
        expect(accueil(s.m, '2026-10-28').texte(2)).not.toContain('Renard');
        // On annule cette remontée : la baisse du 26 octobre redevient la dernière observation.
        const remontee = stock(s.m).observations.find((o) => o.type === 'inscription' && o.date === '2026-10-27');
        expect((await s.m.DS.annulerObservation(COURS, remontee.id)).ok).toBe(true);
        expect(accueil(s.m, '2026-10-28').texte(2)).toContain('Renard Agile Processus « Réviser » : niveau en baisse');
    });

    it('sans séance aujourd’hui : la dernière séance, « Inscrire une séance » et « Voir le dossier »', async () => {
        const s = await serviceAdapte();
        const a = accueil(s.m, '2026-10-27');
        expect(a.texte(0)).toContain('Aucune séance inscrite aujourd’hui. Dernière séance : Renard Agile, lundi 26 octobre. Inscrire une séance Voir le dossier');
    });

    it('un congé : nommé, avec le retour des cours et la prochaine séance inscrite ; dossiers à compléter ; pour le retour', async () => {
        const s = await serviceAdapte();
        const a = accueil(s.m, '2026-10-12');
        expect(a.texte(0)).toContain('Congé : Action de grâce. Les cours reprennent lundi 19 octobre . Prochaine séance inscrite : Hibou Sage, mercredi 14 octobre .');
        expect(a.texte(1)).toMatch(/Dossiers à compléter 1 dossier sans intervention Renard Agile Voir 1 intervention sans séance Libellule Curieuse Voir$/);
        expect(a.cartes[1]).toContain(`data-action="VueOrthopedagogie.relire" data-param="${s.renard.id}"`);   // un seul dossier : on l'ouvre
        expect(a.texte(2)).toMatch(/Pour le retour Hibou Sage Séance inscrite mercredi 14 octobre Voir Renard Agile Séance inscrite lundi 19 octobre Voir Renard Agile Séance inscrite lundi 26 octobre Voir Et 2 autres\.$/);
    });

    it('une semaine sans cours, sans séance inscrite d’avance : « Pour le retour » montre les dossiers à relancer', async () => {
        const s = await serviceAdapte();
        const a = accueil(s.m, '2026-11-09');
        expect(a.texte(0)).toContain('Congé : Journée pédagogique. Les cours reprennent mercredi 11 novembre .');
        expect(a.texte(0)).not.toContain('Prochaine séance');
        expect(a.texte(2)).toContain('Pour le retour');
        expect(a.texte(2)).toContain('Libellule Curieuse Aucune séance depuis le 1er octobre');
    });

    it('la fin du trimestre : les jours restants, les épisodes ouverts, le chemin parcouru', async () => {
        const s = await serviceAdapte();
        const a = accueil(s.m, '2026-12-16');
        expect(a.texte(0)).toContain('Les cours sont terminés. Il reste 6 jours avant la fin du trimestre, le mardi 22 décembre.');
        expect(a.texte(1)).toMatch(/Épisodes à fermer ou à poursuivre Libellule Curieuse Ouvert le 1er septembre · 1 séance Décider Hibou Sage Ouvert le 16 septembre · 3 séances Décider Renard Agile Ouvert le 21 septembre · 3 séances Décider$/);
        expect(a.texte(2)).toContain(`Le chemin parcouru Hibou Sage « Comprendre la consigne » : de ${s.n[0]} à ${s.n[2]} ; « Réviser » : sans changement Voir`);
        expect(a.texte(2)).toContain(`Renard Agile « Réviser » : de ${s.n[2]} à ${s.n[1]} Voir`);
        expect(a.texte(2)).not.toContain('Libellule');
        expect(accueil(s.m, '2026-12-22').texte(0)).toContain('Le trimestre finit aujourd’hui.');
        expect(accueil(s.m, '2026-12-21').texte(0)).toContain('Il reste 1 jour avant');
    });

    it('ses mots : ni « besoin », ni « étudiant », ni bilan collectif, ni note', async () => {
        const s = await serviceAdapte();
        for (const date of ['2026-10-28', '2026-10-12', '2026-12-16']) {
            const t = accueil(s.m, date).blocs.replace(/<[^>]+>/g, ' ');
            expect(t).not.toMatch(/besoin|étudiant|bilan|note\b|difficulté/i);
        }
    });
});

/* ================================================================ Centre d'aide */

/**
 * Martin : cours « 101 », une intervention rattachée au besoin « Comprendre la consigne », séances des 21 et 28 oct.
 * Tamia : sans cours, une intervention SANS besoin rattaché, séances des 28 sept., 5 et 7 oct., même niveau trois fois.
 */
async function centreDAide() {
    const m = monter();
    const { DS } = m;
    const besoin = (await DS.enregistrerProcessus(COURS, { etiquette: 'Comprendre la consigne', criteres: '' })).processus;
    const n = DS.echelleDuService(range(m)).niveaux.map((x) => x.code);
    const c101 = (await DS.enregistrerCoursEleve(COURS, { nom: '101' })).cours;

    const martin = await dossier(m, { da: '9000011', nom: 'Pêcheur', prenom: 'Martin' }, '2026-09-08', A26);
    await DS.poserCoursEleve(COURS, martin.id, c101.id, A26);
    const i = (await DS.ajouterIntervention(COURS, martin.id, { nom: 'Annoter un texte avant d’écrire', besoin: '', besoinsIds: [besoin.id], debut: '2026-10-05', fin: '' }, A26)).intervention;
    await seance(m, martin, '2026-10-21', 'Annotation (fictif).', i.id, A26);
    await seance(m, martin, '2026-10-28', 'Suite (fictif).', i.id, A26);

    const tamia = await dossier(m, { da: '9000012', nom: 'Rayé', prenom: 'Tamia' }, '2026-09-08', A26);
    await DS.ajouterIntervention(COURS, tamia.id, { nom: 'Bâtir un plan', besoin: 'Ordonner ses idées.', debut: '2026-09-28', fin: '' }, A26);
    const t1 = await seance(m, tamia, '2026-09-28', 'Un (fictif).', '', A26);
    const t2 = await seance(m, tamia, '2026-10-05', 'Deux (fictif).', '', A26);
    const t3 = await seance(m, tamia, '2026-10-07', 'Trois (fictif).', '', A26);
    for (const [s, date] of [[t1, '2026-09-28'], [t2, '2026-10-05'], [t3, '2026-10-07']]) await observer(m, tamia, besoin, date, n[1], s, A26);
    return { m, n, martin, tamia, besoin };
}
const centre = (m, date, plus = {}) => accueil(m, date, Object.assign({ centreAide: true, trimestreId: 'a2026' }, plus));

describe('C · centre d’aide', () => {
    it('une semaine de cours : le cours, le rang de la séance et le besoin ; même niveau aux trois dernières observations', async () => {
        const s = await centreDAide();
        const a = centre(s.m, '2026-10-28');
        expect(a.texte(0)).toContain('Martin Pêcheur 101 · 2e séance du trimestre · Besoin : Comprendre la consigne Voir le dossier À la dernière séance, le 21 octobre : Annotation (fictif).');
        expect(a.texte(1)).toContain('Annoter un texte avant d’écrire Martin Pêcheur · 2 séances depuis le 5 octobre');
        // Tamia : dernière séance le 7 octobre, il y a 21 jours exactement : pas encore « aucune séance depuis ».
        expect(a.texte(2)).toMatch(/À relancer cette semaine Tamia Rayé Même niveau aux trois dernières observations Ouvrir$/);
        // Le lendemain, les deux faits tiennent sur UNE ligne.
        expect(centre(s.m, '2026-10-29').texte(2)).toMatch(/Tamia Rayé Aucune séance depuis le 7 octobre · Même niveau aux trois dernières observations Ouvrir$/);
    });

    it('trois observations, pas deux', async () => {
        const s = await centreDAide();
        const derniere = stock(s.m).observations.filter((o) => o.type === 'inscription').find((o) => o.date === '2026-10-07');
        await s.m.DS.annulerObservation(COURS, derniere.id);
        expect(centre(s.m, '2026-10-28').texte(2)).toContain('Rien de particulier pour l’instant.');
    });

    it('une semaine sans cours : dossiers sans cours, interventions sans besoin', async () => {
        const s = await centreDAide();
        const a = centre(s.m, '2026-10-13');
        expect(a.texte(1)).toMatch(/Dossiers à compléter 1 dossier sans cours Tamia Rayé Voir 1 intervention sans besoin Tamia Rayé Voir$/);
        expect(a.texte(2)).toContain('Martin Pêcheur Séance inscrite mercredi 21 octobre');
    });

    it('la fin du trimestre : ce qui manque au bilan et ses chiffres, LUS dans le bilan collectif', async () => {
        const s = await centreDAide();
        const bilan = s.m.win.BilanCentreAide.calculer(range(s.m), 'a2026');
        expect([bilan.eleves, bilan.seances, bilan.sansBesoin, bilan.besoins[0].eleves]).toEqual([2, 5, 1, 1]);
        const a = centre(s.m, '2026-12-16');
        expect(a.texte(1)).toMatch(/Avant de faire ton bilan 1 étudiant·e sans cours À préciser pour la répartition par cours Voir 1 intervention sans besoin À rattacher pour le tableau des besoins Voir 2 interventions sans fin Terminées, ou à reprendre \? Voir$/);
        expect(a.texte(2)).toMatch(/Ton trimestre en chiffres 2 étudiant·es différent·es 5 séances Besoin le plus fréquent Comprendre la consigne, 1 étudiant·e Voir le bilan collectif$/);
        expect(a.cartes[2]).toContain('data-action="VueOrthopedagogie.aller" data-param="bilan"');

        // Jamais recomptés : si le bilan dit autre chose, la carte le répète.
        const vrai = s.m.win.BilanCentreAide;
        s.m.win.BilanCentreAide = { calculer: () => ({ eleves: 52, sansNom: 9, seances: 147, parCours: [{ nom: '', eleves: 3 }], besoins: [{ nom: 'Bâtir un plan (fictif)', eleves: 21, interventions: 30 }], sansBesoin: 0 }) };
        const b = centre(s.m, '2026-12-16');
        s.m.win.BilanCentreAide = vrai;
        expect(b.texte(1)).toContain('3 étudiant·es sans cours');
        expect(b.texte(1)).not.toContain('sans besoin');
        expect(b.texte(2)).toContain('52 étudiant·es différent·es 147 séances, dont 9 rencontres sans nom Besoin le plus fréquent Bâtir un plan (fictif), 21 étudiant·es');
    });

    it('ses mots : « besoin » et « étudiant·e », jamais « processus » ni « épisode »', async () => {
        const s = await centreDAide();
        for (const date of ['2026-10-28', '2026-10-13', '2026-12-16']) {
            expect(centre(s.m, date).blocs.replace(/<[^>]+>/g, ' ')).not.toMatch(/processus|épisode|difficulté/i);
        }
    });
});

/* ================================================================ Les règles */

describe('R · les règles', () => {
    it('lecture seule : dessiner chaque moment n’écrit rien dans le stock', async () => {
        const s = await serviceAdapte();
        const c = await centreDAide();
        const avant = [JSON.stringify(s.m.store), JSON.stringify(c.m.store)];
        for (const date of ['2026-10-28', '2026-10-12', '2026-10-24', '2026-12-16', '2027-01-05']) { accueil(s.m, date); centre(c.m, date); }
        expect([JSON.stringify(s.m.store), JSON.stringify(c.m.store)]).toEqual(avant);
    });

    it('aucun bouton n’écrit : chacun ouvre un dossier ou un écran ; « Noter ce que tu retiens » n’existe pas', async () => {
        const s = await serviceAdapte();
        const c = await centreDAide();
        for (const date of ['2026-10-28', '2026-10-12', '2026-12-16']) {
            for (const a of [accueil(s.m, date), centre(c.m, date)]) {
                const gestes = Array.from(a.blocs.matchAll(/data-action="([^"]+)" data-param="([^"]*)"/g)).map((x) => x[1] + ':' + x[2].replace(/^DOS_.*/, 'dossier'));
                expect(gestes.length).toBeGreaterThan(0);
                expect(new Set(gestes)).toEqual(new Set(gestes.filter((g) => ['VueOrthopedagogie.relire:dossier', 'VueOrthopedagogie.aller:dossiers', 'VueOrthopedagogie.aller:bilan'].includes(g))));
                expect(a.html).not.toContain('retiens');
            }
        }
    });

    it('les noms passent par `nom`, les textes libres par `texte` et par `esc`', async () => {
        const s = await serviceAdapte();
        const a = accueil(s.m, '2026-10-28', { nom: () => 'Castor <b>', texte: () => 'texte caché' });
        expect(a.blocs).not.toContain('Hibou');
        expect(a.blocs).not.toContain('Lecture à voix haute');
        expect(a.blocs).not.toContain('Reformuler la consigne');
        expect(a.blocs).toContain('Castor &lt;b&gt;');
        expect(a.blocs).toContain('À la dernière séance, le 14 octobre : texte caché');
    });

    it('un long texte de séance est abrégé', async () => {
        const s = await serviceAdapte();
        const a = accueil(s.m, '2026-10-28', { texte: () => 'mot '.repeat(100) });
        expect(a.texte(0)).toMatch(/mot mot…/);
        expect(a.texte(0).length).toBeLessThan(400);
    });

    it('la salutation de la vue paraît au-dessus de « Aujourd’hui », à chaque moment ; absente, rien', async () => {
        const s = await serviceAdapte();
        for (const date of ['2026-10-28', '2026-10-12', '2026-12-16', '2027-01-05']) {
            expect(accueil(s.m, date, { salutation: 'Bon matin Luciole brillante !' }).cartes[0]).toContain('<p class="auj-salutation">Bon matin Luciole brillante !</p><h3 class="auj-bloc-titre" id="ortho-auj-b1">Aujourd’hui</h3>');
            expect(accueil(s.m, date).cartes[0]).not.toContain('auj-salutation');
        }
    });

    it('entre deux trimestres sans trimestre terminé au registre, sans dates ou sans calendrier : les cartes d’avant restent (lot D : `entre` a ses cartes)', async () => {
        const s = await serviceAdapte();
        const sansDates = Object.assign({}, CALENDRIER, { cadre: {} });
        const sansRegistre = Object.assign({}, CALENDRIER, { trimestres: [] });
        for (const a of [accueil(s.m, '2027-01-05', { calendrier: sansRegistre }), accueil(s.m, '2026-10-28', { calendrier: sansDates }), accueil(s.m, '2026-10-28', { calendrier: null })]) {
            expect(a.texte(1)).toContain('En attente');
            expect(a.texte(2)).toContain('Ce qui ressort cette semaine');
        }
    });

    it('samedi et dimanche d’une semaine de cours : les cartes d’une semaine de cours', async () => {
        const s = await serviceAdapte();
        expect(accueil(s.m, '2026-10-24').texte(2)).toContain('À relancer cette semaine');
    });

    it('une carte vide le dit en une phrase', async () => {
        const m = monter();
        await dossier(m, { da: '9000021', nom: 'Seul', prenom: 'Lièvre' }, '2026-10-20');
        await seance(m, { id: stock(m).dossiers[0].id }, '2026-10-27', 'Une séance (fictif).');
        expect(accueil(m, '2026-10-28').texte(1)).toContain('Aucune intervention en cours.');
        expect(accueil(m, '2026-10-28').texte(2)).toContain('Rien de particulier pour l’instant.');
        expect(accueil(m, '2026-12-16').texte(2)).toContain('Pas encore deux observations d’un même processus.');
        expect(centre(m, '2026-12-16').texte(1)).toContain('Rien ne manque à ton bilan.');
        expect(centre(m, '2026-12-16').texte(2)).toContain('Aucune séance inscrite ce trimestre.');
    });
});
