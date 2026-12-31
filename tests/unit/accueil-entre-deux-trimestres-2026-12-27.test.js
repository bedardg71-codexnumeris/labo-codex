/**
 * BANC (27 déc. 2026) — ENTRE DEUX TRIMESTRES, LES CARTES DE L'ACCUEIL (lot D des cartes de l'accueil, visé pour la 1.304).
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-25-cartes-de-l-accueil.md (§ 1 points 1 et 2, § 4 lot D, D2).
 *
 *   M  le moment : `termine` nomme le trimestre que l'on vient de finir (l'actif fini, sinon le dernier fini, clos ou non) ;
 *   E  l'enseignement : « Pour terminer l'automne » (bilan, appréciation, clore) et « Pour préparer l'hiver » ; un geste
 *      fait se marque « Fait » quand une donnée le prouve ; « Clore » attend qu'un autre trimestre soit actif ;
 *   S  les services : centre d'aide et services adaptés, dans leurs mots ; « Noter ce que tu retiens » absent (D2) ;
 *   R  lecture seule : aucun bouton ne clôt, ne crée ni ne copie ; chacun ouvre un écran.
 *
 * Trimestres, élèves, besoins et interventions FICTIFS.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { dbBanc } from './_helpers/bac-suivi.js';
import { fonctionsDeLEchelle } from './_helpers/moteur-cibles.js';
import { tranche } from './_helpers/tranche.js';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceAccueil = readFileSync(path.join(racine, 'js', 'accueil-aujourdhui.js'), 'utf8');
const echapperHtml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const AM = chargerScript('js/accueil-moment.js', {}).AccueilMoment;
const Cartes = chargerScript('js/accueil-cartes-enseignement.js', { echapperHtml, formaterNotePourcentage: (n) => String(n) }, { AccueilMoment: AM }).AccueilCartesEnseignement;

const jour = (s) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j, 10, 0); };
const texte = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const gestes = (html) => Array.from(html.matchAll(/data-action="([^"]+)" data-param="([^"]*)"/g)).map((x) => x[1] + ':' + x[2]);

const CADRE_AUTOMNE = { dateDebut: '2026-08-24', finCours: '2026-12-11', finTrimestre: '2026-12-22', remiseNotes: '2026-12-22' };
const CADRE_HIVER = { dateDebut: '2027-01-20', finCours: '2027-05-14', finTrimestre: '2027-05-25', remiseNotes: '2027-05-25' };
const AUTOMNE = { id: 'a2026', nom: 'Automne 2026', actif: true, archive: false, cadre: CADRE_AUTOMNE };
const HIVER = { id: 'h2027', nom: 'Hiver 2027', actif: false, archive: false, cadre: CADRE_HIVER };
const autre = (t, plus) => Object.assign({}, t, plus);

/* ================================================================ M · le moment */
describe('M · le trimestre que l’on vient de finir', () => {
    const calculer = (quand, trimestres, plus = {}) => AM.calculer(Object.assign({ aujourdhui: jour(quand), cadre: (trimestres.find((t) => t.actif) || {}).cadre, jours: {}, trimestres }, plus));

    it('après la remise des notes, l’automne encore actif : c’est lui', () => {
        const m = calculer('2026-12-25', [AUTOMNE]);
        expect(m.moment).toBe('entre');
        expect(m.termine).toMatchObject({ id: 'a2026', saison: 'l’automne', actif: true, archive: false });
    });

    it('les notes livrées déjà rangées, avant la date de remise : l’automne actif est déjà le trimestre terminé', () => {
        const m = calculer('2026-12-16', [AUTOMNE, HIVER], { notesLivrees: true });
        expect(m.moment).toBe('entre');
        expect(m.termine).toMatchObject({ id: 'a2026', actif: true });
    });

    it('l’hiver activé : l’accueil lit l’hiver, et l’automne reste le trimestre terminé, clos ou non', () => {
        const m = calculer('2027-01-05', [autre(AUTOMNE, { actif: false }), autre(HIVER, { actif: true })]);
        expect(m.moment).toBe('entre');
        expect(m.termine).toMatchObject({ id: 'a2026', actif: false, archive: false });
        const clos = calculer('2027-01-05', [autre(AUTOMNE, { actif: false, archive: true }), autre(HIVER, { actif: true })]);
        expect(clos.termine).toMatchObject({ id: 'a2026', archive: true });
        expect(clos.aTerminer).toBeNull();                          // clos, il n'est plus « à terminer »
    });

    it('avant le tout premier trimestre : rien n’est terminé', () => {
        expect(calculer('2026-08-10', [AUTOMNE]).termine).toBeNull();
    });

    it('hors du moment « entre » : null', () => {
        expect(calculer('2026-12-16', [AUTOMNE]).termine).toBeNull();     // la fin
    });
});

/* ================================================================ E · l'enseignement */
describe('E · l’enseignement, entre deux trimestres', () => {
    const lu = (quand, trimestres, entre) => {
        const moment = AM.calculer({ aujourdhui: jour(quand), cadre: (trimestres.find((t) => t.actif) || {}).cadre, jours: {}, trimestres });
        return { moment, isoAuj: quand, entre: Object.assign({ bilanFait: false, appreciation: { faites: 0, groupes: 1 } }, entre) };
    };
    const cartes = (...a) => Cartes.construire(lu(...a));

    it('le module couvre « entre » ; sans trimestre terminé ou sans faits lus, il ne rend rien', () => {
        expect(Cartes.couvre('entre')).toBe(true);
        expect(Cartes.construire(lu('2026-08-10', [AUTOMNE]))).toBeNull();
        expect(Cartes.construire({ moment: { moment: 'entre', termine: { id: 'a2026' } } })).toBeNull();
    });

    it('l’automne fini, aucun hiver : le trimestre est terminé, pas de compte de jours ; « Clore » dit ce qu’elle attend, sans bouton', () => {
        const [a, b, c] = cartes('2026-12-25', [AUTOMNE]);
        expect(texte(a)).toBe('Ton trimestre d’automne est terminé.');
        expect(texte(b)).toBe('Pour terminer l’automne Faire ton bilan Ce qui a bien été, ce qui a moins bien été Ouvrir '
            + 'Ajouter l’appréciation Les réponses de tes élèves sur ton enseignement Importer '
            + 'Clore le trimestre Possible une fois le prochain trimestre créé et activé');
        expect(gestes(b)).toEqual(['naviguerAccueilCarte:labo|labo-bilan', 'naviguerAccueilCarte:labo|labo-bilan']);
        expect(texte(c)).toBe('Pour préparer le prochain trimestre Créer le trimestre Dates, congés, horaire et groupes Créer '
            + 'Revoir tes productions Celles à garder, à changer ou à retirer Voir Revoir ta pratique La façon dont la note se construit Voir');
        expect(gestes(c)).toEqual(['naviguerAccueilCarte:calendrier|calendrier-trimestre', 'naviguerAccueilCarte:conception|conception-productions', 'naviguerAccueilCarte:conception|conception-pratiques-notation']);
    });

    it('l’hiver créé : il commence dans 26 jours ; « Créer le trimestre » est fait ; « Clore » nomme l’hiver', () => {
        const [a, b, c] = cartes('2026-12-25', [AUTOMNE, HIVER]).map(texte);
        expect(a).toBe('Ton trimestre d’automne est terminé. L’hiver commence dans 26 jours , le mercredi 20 janvier.');
        expect(b).toContain('Clore le trimestre Possible une fois l’hiver créé et activé');
        expect(c).toContain('Pour préparer l’hiver Créer le trimestre Dates, congés, horaire et groupes Fait Revoir tes productions');
    });

    it('un geste fait se marque « Fait » quand une donnée le prouve, et perd son bouton', () => {
        const [, b] = cartes('2026-12-25', [AUTOMNE], { bilanFait: true, appreciation: { faites: 2, groupes: 2 } });
        expect(texte(b)).toContain('Faire ton bilan Ce qui a bien été, ce qui a moins bien été Fait Ajouter l’appréciation Les réponses de tes élèves sur ton enseignement Fait Clore');
        expect(gestes(b)).toEqual([]);
        expect(b.match(/class="auj-fait"/g)).toHaveLength(2);
    });

    it('une appréciation rangée pour un groupe sur deux : pas « Fait », la ligne le dit', () => {
        const [, b] = cartes('2026-12-25', [AUTOMNE], { appreciation: { faites: 1, groupes: 2 } });
        expect(texte(b)).toContain('Ajouter l’appréciation Faite pour 1 groupe sur 2 Importer');
    });

    it('l’hiver activé, l’automne non clos : « Clore » a son bouton, qui ouvre Cadre › Trimestre ; bilan et appréciation disent où ils se font', () => {
        const [a, b] = cartes('2027-01-05', [autre(AUTOMNE, { actif: false }), autre(HIVER, { actif: true })]);
        expect(texte(a)).toBe('Ton trimestre d’automne est terminé. L’hiver commence dans 15 jours , le mercredi 20 janvier.');
        expect(texte(b)).toBe('Pour terminer l’automne Faire ton bilan Se fait dans ce trimestre, à rouvrir dans Cadre › Trimestre Voir '
            + 'Ajouter l’appréciation Se fait dans ce trimestre, à rouvrir dans Cadre › Trimestre Voir Clore le trimestre À faire en dernier Clore');
        expect(new Set(gestes(b))).toEqual(new Set(['naviguerAccueilCarte:calendrier|calendrier-trimestre']));
    });

    it('l’automne clos : « Clore le trimestre » est fait, et la carte reste', () => {
        const [, b] = cartes('2027-01-05', [autre(AUTOMNE, { actif: false, archive: true }), autre(HIVER, { actif: true })], { bilanFait: true, appreciation: { faites: 1, groupes: 1 } });
        expect(texte(b)).toBe('Pour terminer l’automne Faire ton bilan Ce qui a bien été, ce qui a moins bien été Fait '
            + 'Ajouter l’appréciation Les réponses de tes élèves sur ton enseignement Fait Clore le trimestre À faire en dernier Fait');
        expect(gestes(b)).toEqual([]);
    });

    it('un trimestre dont le nom ne dit pas la saison : des mots sans saison ; un nom hostile est échappé', () => {
        const [a, b, c] = cartes('2026-12-25', [autre(AUTOMNE, { nom: '<b>Session 1' }), autre(HIVER, { nom: 'Session 2' })]);
        expect(texte(a)).toBe('Ton trimestre est terminé. Le prochain trimestre commence dans 26 jours , le mercredi 20 janvier.');
        expect(texte(b)).toContain('Pour terminer le trimestre');
        expect(texte(c)).toContain('Pour préparer le prochain trimestre');
        expect(a + b + c).not.toContain('<b>Session');
    });

    it('aucun bouton ne clôt, ne crée ni n’écrit : tous passent par `naviguerAccueilCarte`', () => {
        for (const t of [[AUTOMNE], [AUTOMNE, HIVER], [autre(AUTOMNE, { actif: false }), autre(HIVER, { actif: true })]]) {
            const html = cartes(t.length > 1 && t[1].actif ? '2027-01-05' : '2026-12-25', t).join('');
            expect(html.match(/data-action="([^"]+)"/g).every((g) => g === 'data-action="naviguerAccueilCarte"')).toBe(true);
            expect(html).not.toMatch(/retiens|difficult/i);
        }
    });
});

describe('E · l’accueil lit ce qui prouve un geste, sans rien écrire', () => {
    function accueil(store, globaux = {}) {
        const window = Object.assign({ AccueilMoment: AM, AccueilCartesEnseignement: Cartes, obtenirSeancesCompletesDuGroupe: () => ({}) }, globaux);
        // Aucun `setSync` sur ce faux `db` : une écriture de l'accueil jetterait.
        const db = { getSync: (k, d) => (k in store ? store[k] : d) };
        new Function('window', 'db', 'document', 'cle', 'echapperHtml', sourceAccueil)(window, db, { getElementById: () => null }, (k) => 'ACTIF_' + k, echapperHtml);
        return window.AccueilAujourdhui;
    }
    const reflexion = (plus) => Object.assign({ blocA: { questions: [{ reponses: { avant: null, apres: null }, commentaire: '' }] }, blocB: { reponses: {} }, blocC: { questions: [{ reponses: { avant: '', apres: '' } }] } }, plus);
    const APPRECIATION = { version: 1 };
    const lireAppreciation = (store) => ({ lire: (gcId, trimestreId) => store[(trimestreId || 'ACTIF') + '_appreciationEnseignement_gc_' + gcId] || null });

    it('`_reflexionRemplie` : une auto-réflexion neuve est vide ; une réponse, un commentaire ou une synthèse la remplit', () => {
        const R = accueil({})._reflexionRemplie;
        expect([null, {}, reflexion()].map(R)).toEqual([false, false, false]);
        expect(R(reflexion({ blocA: { questions: [{ reponses: { avant: 3, apres: null }, commentaire: '' }] } }))).toBe(true);
        expect(R(reflexion({ blocA: { questions: [{ reponses: { avant: null, apres: null }, commentaire: ' vu ' }] } }))).toBe(true);
        expect(R(reflexion({ blocB: { reponses: { q1: { avant: 2 } } } }))).toBe(true);
        expect(R(reflexion({ blocC: { questions: [{ reponses: { avant: '', apres: 'Ce qui a bien été (fictif).' } }] } }))).toBe(true);
        expect(R(reflexion({ blocC: { questions: [{ reponses: { avant: '   ', apres: '' } }] } }))).toBe(false);
    });

    it('l’automne actif et fini, sans groupe ni horaire : les cartes d’entre deux trimestres, les faits lus au trimestre actif', () => {
        const store = {
            trimestres: [{ id: 'a2026', nom: 'Automne 2026', actif: true }],
            ACTIF_cadreCalendrier: CADRE_AUTOMNE, ACTIF_groupesCours: [{ id: 'GC1' }, { id: 'GC2' }],
            ACTIF_autoreflexionBilan: reflexion({ blocC: { questions: [{ reponses: { avant: 'Fictif.', apres: '' } }] } }),
            ACTIF_appreciationEnseignement_gc_GC1: APPRECIATION
        };
        const cartes = accueil(store, { AppreciationEnseignement: lireAppreciation(store) })._cartesDuMoment(null, {}, null, jour('2026-12-25'));
        expect(texte(cartes[0])).toContain('Aujourd’hui Vendredi 25 décembre Ton trimestre d’automne est terminé.');
        expect(texte(cartes[1])).toContain('Faire ton bilan Ce qui a bien été, ce qui a moins bien été Fait Ajouter l’appréciation Faite pour 1 groupe sur 2 Importer');
    });

    it('l’hiver activé : les faits de l’automne se lisent à SES clés (`a2026_…`), pas à celles du trimestre actif', () => {
        const store = {
            trimestres: [{ id: 'a2026', nom: 'Automne 2026', actif: false }, { id: 'h2027', nom: 'Hiver 2027', actif: true }],
            ACTIF_cadreCalendrier: CADRE_HIVER, a2026_cadreCalendrier: CADRE_AUTOMNE,
            a2026_groupesCours: [{ id: 'GC1' }], a2026_appreciationEnseignement_gc_GC1: APPRECIATION,
            ACTIF_autoreflexionBilan: reflexion({ blocC: { questions: [{ reponses: { avant: 'Celle de l’hiver (fictif).', apres: '' } }] } })
        };
        const cartes = accueil(store, { AppreciationEnseignement: lireAppreciation(store) })._cartesDuMoment(null, {}, null, jour('2027-01-05'));
        const b = texte(cartes[1]);
        expect(b).toContain('Faire ton bilan Se fait dans ce trimestre, à rouvrir dans Cadre › Trimestre Voir');   // la réflexion de l'hiver ne compte pas
        expect(b).toContain('Ajouter l’appréciation Les réponses de tes élèves sur ton enseignement Fait');
    });

    it('avant le tout premier trimestre : null, les cartes d’avant restent', () => {
        const store = { trimestres: [{ id: 'a2026', nom: 'Automne 2026', actif: true }], ACTIF_cadreCalendrier: CADRE_AUTOMNE };
        expect(accueil(store)._cartesDuMoment(null, {}, null, jour('2026-08-10'))).toBeNull();
    });
});

/* ================================================================ S · les services */
const COURS = 'COURS_service_fictif';
const A26 = { trimestreId: 'a2026', finDe: () => '' };
const calendrier = (trimestres) => ({ type: 'service', cadre: (trimestres.find((t) => t.actif) || {}).cadre, jours: {}, trimestres });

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
async function dossier(m, eleve, debut, calage) {
    const d = (await m.DS.ouvrirDossier(COURS, eleve, calage)).dossier;
    stock(m).dossiers.find((x) => x.id === d.id).episodes[0].debut = debut;
    return d;
}
function vue(m, date, trimestres, plus = {}) {
    const html = m.win.AccueilOrtho.construire({}, range(m), Object.assign({ esc: echapperHtml, nom: (d) => `${d.prenom} ${d.nom}`, aujourdhui: jour(date), calendrier: calendrier(trimestres) }, plus));
    const blocs = tranche(html, '<section class="auj-blocs"', '<h2 class="auj-section-titre">');
    const cartes = blocs.split('<section class="auj-bloc"').slice(1);
    return { blocs, cartes, texte: (i) => texte('<' + cartes[i]).replace(/^aria-labelledby="[^"]*"> /, '') };
}

describe('S · les services adaptés, entre deux trimestres', () => {
    /** Hibou : épisode ouvert. Renard : épisode ouvert. Castor : épisode fermé le 4 déc. Loutre : épisode fermé en juin, avant l'automne. */
    async function service() {
        const m = monter();
        await dossier(m, { da: '9000001', nom: 'Grand-Duc', prenom: 'Hibou' }, '2026-09-16');
        await dossier(m, { da: '9000002', nom: 'Roux', prenom: 'Renard' }, '2026-09-21');
        for (const [da, prenom, fin] of [['9000003', 'Castor', '2026-12-04'], ['9000004', 'Loutre', '2026-06-10']]) {
            const d = await dossier(m, { da, nom: 'Fictif', prenom }, '2026-03-01');
            stock(m).dossiers.find((x) => x.id === d.id).episodes[0].fin = fin;
        }
        return m;
    }

    it('le trimestre est terminé, l’hiver commence ; un bilan d’épisode par épisode fermé CE trimestre ; les épisodes qui se poursuivent', async () => {
        const a = vue(await service(), '2026-12-25', [AUTOMNE, HIVER]);
        expect(a.texte(0)).toBe('Aujourd’hui Vendredi 25 décembre Le trimestre d’automne est terminé. L’hiver commence dans 26 jours , le mercredi 20 janvier.');
        expect(a.texte(1)).toBe('Pour terminer l’automne Copier les bilans d’épisode 1 épisode fermé ce trimestre Voir');
        expect(a.texte(2)).toBe('Pour préparer l’hiver 2 épisodes se poursuivent À reprendre dès janvier Voir '
            + 'Revoir tes processus Ceux que tu observes et leurs critères Voir Revoir tes codes Tes codes d’erreurs et de processus Voir');
        expect(gestes(a.blocs)).toEqual(['VueOrthopedagogie.aller:dossiers', 'VueOrthopedagogie.aller:dossiers', 'VueOrthopedagogie.aller:processus', 'VueOrthopedagogie.aller:codes']);
    });

    it('sans hiver, sans épisode : des phrases sans date, et une ligne sans bouton', async () => {
        const a = vue(monter(), '2026-12-25', [AUTOMNE]);
        expect(a.texte(0)).toBe('Aujourd’hui Vendredi 25 décembre Le trimestre d’automne est terminé.');
        expect(a.texte(1)).toContain('Aucun épisode fermé ce trimestre');
        expect(a.texte(2)).toContain('Pour préparer le prochain trimestre Aucun épisode ne se poursuit Revoir tes processus');
    });

    it('ni note, ni bilan collectif, ni « Noter ce que tu retiens » ; avant le tout premier trimestre, les cartes d’avant', async () => {
        const m = await service();
        expect(vue(m, '2026-12-25', [AUTOMNE, HIVER]).blocs).not.toMatch(/retiens|bilan collectif|note |étudiant/i);
        expect(vue(m, '2026-08-10', [AUTOMNE]).texte(1)).toContain('En attente');
    });
});

describe('S · le centre d’aide, entre deux trimestres', () => {
    /** Martin : une intervention sans fin, cet automne. Tamia : une intervention terminée. */
    async function centre() {
        const m = monter();
        const martin = await dossier(m, { da: '9000011', nom: 'Pêcheur', prenom: 'Martin' }, '2026-09-08', A26);
        await m.DS.ajouterIntervention(COURS, martin.id, { nom: 'Annoter un texte avant d’écrire', besoin: 'Fictif.', debut: '2026-10-05', fin: '' }, A26);
        const tamia = await dossier(m, { da: '9000012', nom: 'Rayé', prenom: 'Tamia' }, '2026-09-08', A26);
        await m.DS.ajouterIntervention(COURS, tamia.id, { nom: 'Bâtir un plan', besoin: 'Fictif.', debut: '2026-09-28', fin: '2026-11-30' }, A26);
        return { m, martin };
    }
    const O = { centreAide: true, trimestreId: 'a2026' };

    it('l’automne encore actif : le bilan collectif s’ouvre ; le trimestre à créer dit où ; les interventions à reprendre', async () => {
        const { m, martin } = await centre();
        const a = vue(m, '2026-12-25', [AUTOMNE, HIVER], O);
        expect(a.texte(0)).toBe('Aujourd’hui Vendredi 25 décembre Le trimestre d’automne est terminé. L’hiver commence dans 26 jours , le mercredi 20 janvier.');
        expect(a.texte(1)).toBe('Pour terminer l’automne Copier le bilan collectif Pour ton département ou ta direction Copier '
            + 'Copier les bilans individuels Pour les étudiant·es qui le demandent Voir');
        expect(a.texte(2)).toBe('Pour préparer l’hiver Créer le trimestre Dates et congés, dans l’espace enseignement, sous Cadre Fait '
            + 'Revoir les cours et les besoins Les listes de ton centre d’aide Voir Étudiant·es à revoir 1 intervention à reprendre en janvier Voir');
        expect(gestes(a.blocs)).toEqual(['VueOrthopedagogie.aller:bilan', 'VueOrthopedagogie.aller:dossiers', 'VueOrthopedagogie.aller:cours', 'VueOrthopedagogie.relire:' + martin.id]);
    });

    it('sans hiver : « Créer le trimestre » n’a ni marque ni bouton (la vue des services n’y mène pas)', async () => {
        const { m } = await centre();
        const a = vue(m, '2026-12-25', [AUTOMNE], O);
        expect(a.texte(2)).toContain('Pour préparer le prochain trimestre Créer le trimestre Dates et congés, dans l’espace enseignement, sous Cadre Revoir les cours');
        expect(a.texte(2)).toContain('1 intervention à reprendre Voir');
    });

    it('l’hiver activé : les interventions à reprendre sont celles de l’AUTOMNE ; le bilan collectif dit où il se copie, sans bouton', async () => {
        const { m } = await centre();
        const a = vue(m, '2027-01-05', [autre(AUTOMNE, { actif: false }), autre(HIVER, { actif: true })], { centreAide: true, trimestreId: 'h2027' });
        expect(a.texte(1)).toContain('Copier le bilan collectif Se copie dans ce trimestre, à rouvrir dans l’espace enseignement, sous Cadre Copier les bilans individuels');
        expect(a.texte(2)).toContain('1 intervention à reprendre en janvier');
        expect(gestes(a.blocs)).not.toContain('VueOrthopedagogie.aller:bilan');
    });

    it('les mots du centre d’aide : ni « processus », ni « épisode », ni « retiens »', async () => {
        const { m } = await centre();
        expect(vue(m, '2026-12-25', [AUTOMNE, HIVER], O).blocs.replace(/<[^>]+>/g, ' ')).not.toMatch(/processus|épisode|retiens|difficult/i);
    });
});

describe('R · lecture seule', () => {
    it('dessiner l’accueil d’un service entre deux trimestres n’écrit rien dans le stock', async () => {
        const m = monter();
        const d = await dossier(m, { da: '9000001', nom: 'Grand-Duc', prenom: 'Hibou' }, '2026-09-16', A26);
        await m.DS.ajouterIntervention(COURS, d.id, { nom: 'Fictive', besoin: '', debut: '2026-10-05', fin: '' }, A26);
        const avant = JSON.stringify(m.store);
        vue(m, '2026-12-25', [AUTOMNE, HIVER]);
        vue(m, '2026-12-25', [AUTOMNE, HIVER], { centreAide: true, trimestreId: 'a2026' });
        expect(JSON.stringify(m.store)).toBe(avant);
    });
});
