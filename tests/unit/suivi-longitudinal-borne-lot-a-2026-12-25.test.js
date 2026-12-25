/**
 * LE SUIVI LONGITUDINAL EST BORNÉ — LOT A (25 déc. 2026).
 *
 * Décisions de Grégoire (24 déc. 8 h 32 ; 25 déc. 13 h 50 à 13 h 54) : un suivi garde un dossier sous un nom, c'est une
 * exception qui a une fin. La règle se dit UNE FOIS par cours d'origine (cours visés, trimestres d'attente) ; chaque
 * inscrit·e en hérite et peut porter la sienne. Un suivi devient « à fermer » quand toutes les notes des cours visés sont
 * là, OU quand le délai est passé. Luciole PROPOSE, elle ne ferme rien : dans ce lot, aucun geste ne détruit.
 * Cadrage : plans de travail/CADRAGE-2026-12-25-suivi-longitudinal-borne-et-anonymise.md.
 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { monter, storeBase, RACINE } from './_helpers/bac-suivi.js';

const NOM_CLE = 'registreLongitudinal';
const DA = '2000001';   // Alice Assidu : a2024 ET h2026
const DA2 = '2000002';  // Boréal Absent : a2024 seulement
const DA3 = '2000003';  // Chloé Cadre : a2024

function stock({ avecCadre = false } = {}) {
    const s = storeBase();
    Object.keys(s).filter((k) => k.startsWith('test_')).forEach((k) => delete s[k]);
    Object.assign(s, {
        trimestres: [
            { id: 'a2024', nom: 'Automne 2024', session: 'A', annee: 2024, actif: true, archive: true },
            { id: 'h2026', nom: 'Hiver 2026', session: 'H', annee: 2026, actif: false, archive: false }
        ],
        cours: [{ id: 'C101', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }],
        a2024_groupeEtudiants: [
            { da: DA, nom: 'Assidu', prenom: 'Alice', groupe: '00001', coursId: 'C101' },
            { da: DA2, nom: 'Absent', prenom: 'Boréal', groupe: '00001', coursId: 'C101' },
            { da: DA3, nom: 'Cadre', prenom: 'Chloé', groupe: '00001', coursId: 'C101' }
        ],
        h2026_groupeEtudiants: [{ da: DA, nom: 'Assidu', prenom: 'Alice', groupe: '00002', coursId: 'C101' }],
        a2024_evaluationsSauvegardees: [
            { id: 'E1', etudiantDA: DA, coursId: 'C101', grilleId: 'G1', echelleId: 'ECH1', criteres: [] },
            { id: 'E2', etudiantDA: DA2, coursId: 'C101', grilleId: 'G1', echelleId: 'ECH1', criteres: [] },
            { id: 'E3', etudiantDA: DA2, coursId: 'C101', grilleId: 'G2', criteres: [] }
        ],
        a2024_grillesTemplates: [{ id: 'G1', nom: 'Grille partagée', criteres: [] }, { id: 'G2', nom: 'Grille de Boréal', criteres: [] }],
        a2024_echellesTemplates: [{ id: 'ECH1', nom: 'IDME', niveaux: [] }],
        a2024_presences: [{ date: '2024-08-26', da: DA, coursId: 'C101', statut: 'present', heures: 2 }]
    });
    if (avecCadre) {
        s.a2024_resultatsUlterieurs = {
            [DA]: [{ cours: '601-102-MQ', trimestre: 'H2025', note: 78.5, intrus: 'ne voyage pas' }],
            [DA3]: [{ cours: '601-102-MQ', trimestre: 'H2025', note: 61 }]
        };
        // Le même résultat saisi aussi dans l'autre trimestre, plus un second : l'union ne double rien.
        s.h2026_resultatsUlterieurs = { [DA]: [{ cours: '601-102-MQ', trimestre: 'H2025', note: 78.5 }, { cours: '601-103-MQ', trimestre: 'A2025', note: 70 }] };
    }
    return s;
}

function banc(store) {
    store = store || stock();
    const b = monter(store, {
        modules: ['js/registre-longitudinal.js'],
        objetsExportes: ['registreLongitudinal'],
        globaux: {
            cle: (k) => 'a2024_' + k,
            cleSource: (k, t) => t + '_' + k,
            obtenirTrimestres: () => JSON.parse(JSON.stringify(store.trimestres))
        }
    });
    return Object.assign(b, { api: b.win.registreLongitudinal, mots: b.win.MOTS_REGISTRE_LONGITUDINAL });
}

const horsRegistre = (store) => JSON.stringify(Object.keys(store).filter((k) => k !== NOM_CLE).sort().map((k) => [k, store[k]]));
/** Tout le texte d'un sous-arbre du faux DOM (qui ne vide pas `children` : on lit le DERNIER rendu). */
const texteDe = (el) => [el.textContent].concat((el.children || []).map(texteDe)).filter(Boolean).join(' | ');
const dernier = (zone, classe) => zone.children.filter((c) => c.className === classe).pop();
const tous = (el, test, trouves = []) => { if (test(el)) trouves.push(el); (el.children || []).forEach((c) => tous(c, test, trouves)); return trouves; };


const SOURCE = readFileSync(path.resolve(import.meta.dirname, '..', '..', 'js', 'registre-longitudinal.js'), 'utf8');
/** Le même banc, sur une source MUTÉE : le témoin qui dit qu'un banc regarde bien ce qu'il annonce. */
function bancMute(muter, store) {
    const mutee = muter(SOURCE);
    if (mutee === SOURCE) throw new Error('Témoin inerte : la mutation n\'a rien remplacé');
    const fichier = path.join(mkdtempSync(path.join(tmpdir(), 'rl-mute-')), 'registre-longitudinal.js');
    writeFileSync(fichier, mutee);
    store = store || stock();
    const b = monter(store, {
        modules: [path.relative(RACINE, fichier)],
        objetsExportes: ['registreLongitudinal'],
        globaux: { cle: (k) => 'a2024_' + k, cleSource: (k, t) => t + '_' + k, obtenirTrimestres: () => JSON.parse(JSON.stringify(store.trimestres)) }
    });
    return Object.assign(b, { api: b.win.registreLongitudinal, mots: b.win.MOTS_REGISTRE_LONGITUDINAL });
}

const REGLE = { coursVises: '601-102-MQ, 601-103-MQ', trimestresDAttente: '4' };
/** La zone telle que rendue en dernier : celle du geste (prise par getElementById) si un geste a eu lieu, sinon celle de l'ouverture. */
const zoneDe = (b, id) => b.elements[id] || b.elements['registre-longitudinal-conteneur'].children.filter((c) => c.id === id).pop();
const zoneRegles = (b) => zoneDe(b, 'rl-zone-regles');
const etatsALEcran = (b) => tous(zoneDe(b, 'rl-zone-inscrits'), (el) => /(^| )rl-etat( |$)/.test(el.className || '')).map((el) => el.textContent);

describe('lot A — la règle d\'un cours d\'origine', () => {
    it('se range sous le code du cours, dans le registre seul ; les trimestres ne sont pas touchés', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        b.journal.length = 0;
        const avant = horsRegistre(b.store);
        expect(b.api.coursDOrigine()).toEqual(['601-101-MQ']);
        expect(await b.api.fixerRegle('601-101-mq', REGLE)).toEqual({ ok: true });
        expect(b.store[NOM_CLE].regles).toEqual({ '601-101-MQ': { coursVises: ['601-102-MQ', '601-103-MQ'], trimestresDAttente: 4 } });
        expect(b.journal.map((j) => j.k)).toEqual([NOM_CLE]);
        expect(horsRegistre(b.store)).toBe(avant);
    });

    it('un cours qui n\'est l\'origine d\'aucun·e inscrit·e est refusé, sans écriture', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        b.journal.length = 0;
        expect((await b.api.fixerRegle('420-ABC-XY', REGLE)).ok).toBe(false);
        expect(b.journal).toEqual([]);
    });

    it.each([
        [{ coursVises: '', trimestresDAttente: '4' }, 'refusCoursVises'],
        [{ coursVises: ' , ; ', trimestresDAttente: '4' }, 'refusCoursVises'],
        [{ coursVises: 'A,B,C,D,E,F,G', trimestresDAttente: '4' }, 'refusCoursVises'],
        [{ coursVises: '601-102-MQ', trimestresDAttente: '' }, 'refusDuree'],
        [{ coursVises: '601-102-MQ', trimestresDAttente: '0' }, 'refusDuree'],
        [{ coursVises: '601-102-MQ', trimestresDAttente: '13' }, 'refusDuree'],
        [{ coursVises: '601-102-MQ', trimestresDAttente: '2,5' }, 'refusDuree']
    ])('la saisie %j est refusée (%s)', (saisie, motif) => {
        const b = banc();
        expect(b.api.lireRegle(saisie)).toEqual({ ok: false, refus: b.mots[motif] });
    });

    it('les cours visés : sans doublon (casse et espaces ignorés), bornés à 40 caractères', () => {
        const b = banc();
        expect(b.api.lireRegle({ coursVises: '601-102-MQ; 601-102-mq ,601-103-MQ', trimestresDAttente: 2 }).regle)
            .toEqual({ coursVises: ['601-102-MQ', '601-103-MQ'], trimestresDAttente: 2 });
        expect(b.api.lireRegle({ coursVises: 'x'.repeat(60), trimestresDAttente: 1 }).regle.coursVises[0]).toHaveLength(40);
    });
});

describe('lot A — où en est un suivi (etatDuSuivi lit, ne décide rien)', () => {
    const ELEVE = (plus) => Object.assign({ da: DA, inscritLe: '2026-01-15', dossiers: [{ coursCode: '601-101-MQ' }], resultatsUlterieurs: [], reprise913: true }, plus);
    const REGLES = { '601-101-MQ': { coursVises: ['601-102-MQ', '601-103-MQ'], trimestresDAttente: 4 } };

    it('sans règle : le suivi est dit sans fin, et rien n\'est « à fermer »', () => {
        expect(banc().api.etatDuSuivi(ELEVE(), {}, '2031-01-01')).toEqual({ etat: 'sans-regle', coursVises: [], manquants: [], echeance: '' });
    });

    it('en attente : nomme les cours manquants et l\'échéance (quatre trimestres = deux ans après l\'inscription)', () => {
        const e = ELEVE({ resultatsUlterieurs: [{ cours: '601-102-mq', trimestre: 'A2026', note: 70 }] });
        expect(banc().api.etatDuSuivi(e, REGLES, '2027-06-01')).toEqual({
            etat: 'en-attente', coursVises: ['601-102-MQ', '601-103-MQ'], manquants: ['601-103-MQ'], echeance: '2028-01-15' });
    });

    it('⭐ complet : toutes les notes des cours visés sont là, même avant l\'échéance', () => {
        const e = ELEVE({ resultatsUlterieurs: [{ cours: '601-102-MQ', trimestre: 'A2026', note: 70 }, { cours: '601-103-MQ', trimestre: 'H2027', note: 65 }] });
        const etat = banc().api.etatDuSuivi(e, REGLES, '2027-06-01');
        expect([etat.etat, etat.motif, etat.manquants]).toEqual(['a-fermer', 'complet', []]);
    });

    it('⭐ délai passé : à fermer avec ce qu\'il contient ; le jour même de l\'échéance, il attend encore', () => {
        const api = banc().api;
        expect(api.etatDuSuivi(ELEVE(), REGLES, '2028-01-15').etat).toBe('en-attente');
        const etat = api.etatDuSuivi(ELEVE(), REGLES, '2028-01-16');
        expect([etat.etat, etat.motif, etat.manquants]).toEqual(['a-fermer', 'delai', ['601-102-MQ', '601-103-MQ']]);
    });

    it('le cas habituel de Grégoire : 102 échoué ou sauté, repris plus tard — une absence ne ferme rien avant l\'échéance', () => {
        // Aucune note de 102 après trois trimestres : le suivi attend toujours. (« Le cas que tu nommes est habituel », 25 déc., 13 h 52.)
        expect(banc().api.etatDuSuivi(ELEVE(), REGLES, '2027-08-01').etat).toBe('en-attente');
    });

    it('la règle propre d\'un·e élève remplace celle de son cours', () => {
        const e = ELEVE({ regle: { coursVises: ['601-102-MQ'], trimestresDAttente: 1 }, resultatsUlterieurs: [{ cours: '601-102-MQ', trimestre: 'A2026', note: 70 }] });
        expect(banc().api.etatDuSuivi(e, REGLES, '2026-03-01').motif).toBe('complet');
    });

    it('deux cours d\'origine, deux règles : les cours visés s\'ajoutent, et l\'attente est la plus longue', () => {
        const e = ELEVE({ dossiers: [{ coursCode: '601-101-MQ' }, { coursCode: '601-102-MQ' }] });
        const regles = Object.assign({ '601-102-MQ': { coursVises: ['601-103-MQ', '601-NYA-MQ'], trimestresDAttente: 6 } }, REGLES);
        const etat = banc().api.etatDuSuivi(e, regles, '2026-02-01');
        expect(etat.coursVises).toEqual(['601-102-MQ', '601-103-MQ', '601-NYA-MQ']);
        expect(etat.echeance).toBe('2029-01-15');
    });

    it('une date d\'inscription illisible ne ferme rien', () => {
        expect(banc().api.etatDuSuivi(ELEVE({ inscritLe: '' }), REGLES, '2099-01-01').etat).toBe('en-attente');
    });

    it.each([['2026-08-31', 1, '2027-02-28'], ['2026-01-15', 4, '2028-01-15'], ['2027-08-30', 1, '2028-02-29'], ['2026-11-05', 3, '2028-05-05']])(
        'échéance : inscrit·e le %s, %s trimestre(s) d\'attente → %s', (inscritLe, n, attendu) => {
            expect(banc().api.echeanceDe(inscritLe, n)).toBe(attendu);
        });

    it('TÉMOIN — si le délai ne comptait pas, un suivi sans note ne deviendrait jamais « à fermer »', () => {
        const mute = bancMute((src) => src.replace("if (echeance && String(aujourdhui || '') > echeance) return", "if (false) return"));
        expect(mute.api.etatDuSuivi(ELEVE(), REGLES, '2099-01-01').etat).toBe('en-attente');
    });

    it('TÉMOIN — si la casse comptait, « 601-102-mq » ne vaudrait pas « 601-102-MQ »', () => {
        const mute = bancMute((src) => src.replace("return String(texte == null ? '' : texte).replace(/\\s+/g, '').toUpperCase();", "return String(texte == null ? '' : texte);"));
        const e = ELEVE({ resultatsUlterieurs: [{ cours: '601-102-mq', trimestre: 'A2026', note: 70 }] });
        expect(mute.api.etatDuSuivi(e, REGLES, '2027-06-01').manquants).toEqual(['601-102-MQ', '601-103-MQ']);
    });
});

describe('lot A — la règle propre d\'un·e élève', () => {
    it('se pose, survit à « Refaire la copie », et se retire', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        expect(await b.api.fixerRegleEleve(DA, { coursVises: '601-102-MQ', trimestresDAttente: '2' })).toEqual({ ok: true });
        await b.api.inscrire(DA);   // « Refaire la copie »
        expect(b.store[NOM_CLE].eleves[DA].regle).toEqual({ coursVises: ['601-102-MQ'], trimestresDAttente: 2 });
        expect(await b.api.fixerRegleEleve(DA, null)).toEqual({ ok: true });
        expect(b.store[NOM_CLE].eleves[DA].regle).toBeUndefined();
    });

    it('un·e élève qui n\'est pas au registre est refusé·e, sans écriture', async () => {
        const b = banc();
        expect(await b.api.fixerRegleEleve(DA, REGLE)).toEqual({ ok: false, refus: b.mots.refusEleve });
        expect(b.journal).toEqual([]);
    });

    it('TÉMOIN — sans la ligne qui la garde, « Refaire la copie » perdrait la règle propre', async () => {
        const b = bancMute((src) => src.replace("if (existant && existant.regle) registre.eleves[da].regle = existant.regle;", ""));
        await b.api.inscrire(DA);
        await b.api.fixerRegleEleve(DA, REGLE);
        await b.api.inscrire(DA);
        expect(b.store[NOM_CLE].eleves[DA].regle).toBeUndefined();
    });
});

describe('lot A — l\'écran', () => {
    const soumettreRegle = (b, dataset, valeurs) => b.win.enregistrerRegleLongitudinal({ closest: () => ({ dataset,
        elements: { coursVises: { value: valeurs.coursVises }, trimestresDAttente: { value: valeurs.trimestresDAttente } } }) });

    it('ouvrir l\'écran n\'écrit rien, même sur un registre d\'avant la borne (le stock)', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        delete b.store[NOM_CLE].regles;   // un registre écrit avant ce lot
        b.journal.length = 0;
        b.win.initialiserRegistreLongitudinal();
        expect(b.journal).toEqual([]);
        // Le stock : rien n'est fermé d'office, l'écran dit que le suivi est sans fin et demande la règle du cours.
        expect(texteDe(zoneRegles(b))).toContain('601-101-MQ');
        expect(texteDe(zoneRegles(b))).toContain(b.mots.regleAbsente);
        expect(etatsALEcran(b).pop()).toBe(b.mots.etatSansRegle);
    });

    it('aucun·e inscrit·e : la zone des règles dit d\'inscrire d\'abord', () => {
        const b = banc();
        b.win.initialiserRegistreLongitudinal();
        const zone = b.elements['registre-longitudinal-conteneur'].children.find((c) => c.id === 'rl-zone-regles');
        expect(texteDe(zone)).toContain(b.mots.reglesSansInscrit);
    });

    it('enregistrer la règle du cours par le dispatcher : chaque inscrit·e de ce cours en hérite, et l\'écran le dit', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        await b.api.inscrire(DA2);
        b.win.initialiserRegistreLongitudinal();
        expect(await soumettreRegle(b, { cours: '601-101-MQ' }, REGLE)).toEqual({ ok: true });
        const etats = etatsALEcran(b).slice(-2);
        etats.forEach((t) => expect(t).toMatch(/^En attente de 601-102-MQ, 601-103-MQ, jusqu'au \d{4}-\d{2}-\d{2}\.$/));
    });

    it('un refus reste sous le formulaire qui l\'a causé, et rien n\'est écrit', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        b.win.initialiserRegistreLongitudinal();
        b.journal.length = 0;
        const issue = await soumettreRegle(b, { cours: '601-101-MQ' }, { coursVises: '', trimestresDAttente: '4' });
        expect(issue).toEqual({ ok: false, refus: b.mots.refusCoursVises });
        expect(b.journal).toEqual([]);
        expect(texteDe(zoneRegles(b))).toContain(b.mots.refusCoursVises);
    });

    it('toutes les notes saisies : l\'écran dit « Suivi complet » et que le suivi pourra être fermé ; AUCUN geste ne ferme encore', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        await b.api.fixerRegle('601-101-MQ', REGLE);
        await b.api.ajouterResultat(DA, { cours: '601-102-MQ', trimestre: 'H2027', note: '70' });
        await b.api.ajouterResultat(DA, { cours: '601-103-MQ', trimestre: 'A2027', note: '66' });
        b.win.initialiserRegistreLongitudinal();
        expect(etatsALEcran(b).pop()).toBe(b.mots.etatComplet + ' ' + b.mots.etatAFermer);
        // Lot A : rien ne détruit. Le seul geste qui retire un·e élève reste « Retirer du registre ».
        const actions = tous(zoneDe(b, 'rl-zone-inscrits'), (el) => el.getAttribute && el.getAttribute('data-action')).map((el) => el.getAttribute('data-action'));
        expect(Array.from(new Set(actions)).sort()).toEqual(['enregistrerRegleLongitudinal', 'retirerEleveLongitudinal', 'retirerResultatLongitudinal']);
        expect(b.store[NOM_CLE].eleves[DA]).toBeDefined();
    });

    it('la règle propre par le dispatcher, puis « Revenir à la règle du cours »', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        await b.api.fixerRegle('601-101-MQ', REGLE);
        b.win.initialiserRegistreLongitudinal();
        expect(await soumettreRegle(b, { da: DA }, { coursVises: '601-102-MQ', trimestresDAttente: '1' })).toEqual({ ok: true });
        expect(etatsALEcran(b).pop()).toMatch(/^En attente de 601-102-MQ, jusqu'au /);
        expect(await b.win.retirerRegleEleveLongitudinal({ dataset: { da: DA } })).toEqual({ ok: true });
        expect(etatsALEcran(b).pop()).toMatch(/^En attente de 601-102-MQ, 601-103-MQ, jusqu'au /);
    });

    it('l\'état du suivi ne nomme que des cours et une date, jamais l\'élève (rien à masquer en mode anonymisation)', async () => {
        const b = banc();
        await b.api.inscrire(DA);
        await b.api.fixerRegle('601-101-MQ', REGLE);
        b.win.initialiserRegistreLongitudinal();
        expect(etatsALEcran(b).length).toBeGreaterThan(0);
        etatsALEcran(b).forEach((t) => expect(t).not.toMatch(/Assidu|Alice/));
    });
});
