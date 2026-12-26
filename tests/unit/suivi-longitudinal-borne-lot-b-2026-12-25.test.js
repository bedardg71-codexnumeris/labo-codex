/**
 * LE SUIVI LONGITUDINAL SE FERME ET S'ANONYMISE — LOT B (25 déc. 2026).
 *
 * Décisions de Grégoire (24 déc. 8 h 32 ; 25 déc. 13 h 50 à 13 h 54 ; feu vert du lot : 25 déc. 14 h 24) : quand un suivi
 * est « à fermer » (notes toutes là, ou délai passé), Luciole PROPOSE ; l'enseignant·e confirme. Le geste offre un fichier
 * anonymisé (UN par geste, tous les suivis à fermer), puis efface ces élèves du registre et laisse une trace sans nom.
 *
 *   E · le moteur (`CodexDataAnonyme.construireSuivis`) : rien de nominatif, un code par personne sur plusieurs
 *       trimestres, les notes sous chaque cours visé, les textes de sous-groupe laissés, le sceau qui regarde les suivis ;
 *   R · le registre : ce qui est à fermer, la fermeture (trace sans nom, modèles orphelins), ce qu'elle refuse ;
 *   G · le geste : le fichier AVANT la destruction, la destruction seulement après « fermer », rien sans le moteur.
 * Personnes fictives. Les TÉMOINS rejouent un banc sur une source mutée : ils disent que le banc regarde ce qu'il annonce.
 */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import { monter, storeBase, RACINE } from './_helpers/bac-suivi.js';
import { chargerScript } from './_helpers/charger-script.js';

const NOM_CLE = 'registreLongitudinal';
const DA = '2000001';   // Alice Assidu : a2024 ET h2026 ; son suivi sera complet
const DA2 = '2000002';  // Boréal Absent : a2024 ; son délai sera passé
const DA3 = '2000003';  // Chloé Cadre : a2024 ; son suivi attend encore
const DA4 = '2000004';  // Damien Dehors : a2024, jamais inscrit au registre
const PSEUDO = 'Harfang du Nord';
const PROFIL = { prenom: 'Camille', nom: 'Bergeron-Fictif', courriel: 'camille@exemple.test', institution: 'Cégep des Érables-Fictif' };
const REGLES_EXPORT = { evaluationNonRecevable: (ev) => ev.statutIntegrite === 'plagiat', estDiagnostique: () => false };

function stock() {
    const s = storeBase();
    Object.keys(s).filter((k) => k.startsWith('test_')).forEach((k) => delete s[k]);
    return Object.assign(s, {
        profilEnseignant: PROFIL,
        trimestres: [
            { id: 'a2024', nom: 'Automne 2024', session: 'A', annee: 2024, actif: true, archive: true },
            { id: 'h2026', nom: 'Hiver 2026', session: 'H', annee: 2026, actif: false, archive: false }
        ],
        cours: [{ id: 'C101', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature' }],
        a2024_groupeEtudiants: [
            { da: DA, nom: 'Assidu', prenom: 'Alice', groupe: '00001', coursId: 'C101', programme: '300.A0' },
            { da: DA2, nom: 'Absent', prenom: 'Boréal', groupe: '00001', coursId: 'C101' },
            { da: DA3, nom: 'Cadre', prenom: 'Chloé', groupe: '00001', coursId: 'C101' },
            { da: DA4, nom: 'Dehors', prenom: 'Damien', groupe: '00001', coursId: 'C101' }
        ],
        h2026_groupeEtudiants: [{ da: DA, nom: 'Assidu', prenom: 'Alice', groupe: '00002', coursId: 'C101' }],
        a2024_evaluationsSauvegardees: [
            { id: 'E1', etudiantDA: DA, etudiantNom: 'Alice Assidu', coursId: 'C101', grilleId: 'G1', echelleId: 'ECH1', criteres: [], noteFinale: 72,
                retroactionFinale: 'Alice Assidu progresse. Elle a relu avec Damien Dehors (DA ' + DA4 + ') et avec Camille.' },
            { id: 'E2', etudiantDA: DA2, coursId: 'C101', grilleId: 'G2', criteres: [], noteFinale: 55, retroactionFinale: 'Texte remis en retard.' },
            { id: 'E3', etudiantDA: DA3, coursId: 'C101', grilleId: 'G1', echelleId: 'ECH1', criteres: [] }
        ],
        h2026_evaluationsSauvegardees: [{ id: 'E9', etudiantDA: DA, coursId: 'C101', grilleId: 'G9', criteres: [], noteFinale: 80 }],
        a2024_grillesTemplates: [{ id: 'G1', nom: 'Grille partagée', criteres: [] }, { id: 'G2', nom: 'Grille de Boréal', criteres: [] }],
        h2026_grillesTemplates: [{ id: 'G9', nom: 'Grille d\'hiver', criteres: [] }],
        a2024_echellesTemplates: [{ id: 'ECH1', nom: 'IDME', niveaux: [] }],
        a2024_presences: [{ date: '2024-08-26', da: DA, coursId: 'C101', statut: 'present', heures: 2 }],
        a2024_interventions: [{
            id: 'INT1', date: '2024-10-02', type: 'sous-groupe', niveauRai: 2, titre: 'Atelier de relecture', etudiants: [DA, DA4],
            description: 'Sous-groupe avec Fictive Inconnue et Damien.', analyse: { nbEtudiants: 2, niveauxRai: { 2: 2 } },
            observations: 'Le groupe avance. Zacharie Perdu mène la discussion avec Maude.',
            notesIndividuelles: { [DA]: 'Alice relit mieux.', [DA4]: 'Note de Damien.' }
        }]
    });
}

function banc(store, modules) {
    store = store || stock();
    const b = monter(store, {
        modules: modules || ['js/registre-longitudinal.js', 'js/codex-data-anonyme.js', 'js/orthopedagogie/dossier-anonyme.js'],
        objetsExportes: ['registreLongitudinal'],
        globaux: { cle: (k) => 'a2024_' + k, cleSource: (k, t) => t + '_' + k, obtenirTrimestres: () => JSON.parse(JSON.stringify(store.trimestres)) }
    });
    b.win.evaluationNonRecevable = REGLES_EXPORT.evaluationNonRecevable;
    b.win.ProductionDiagnostique = { estDiagnostique: REGLES_EXPORT.estDiagnostique };
    b.win.VERSION_MAJEURE = 'banc';
    return Object.assign(b, { api: b.win.registreLongitudinal, mots: b.win.MOTS_REGISTRE_LONGITUDINAL });
}

/** Trois inscrit·es : Alice (complet), Boréal (délai passé), Chloé (en attente). */
async function preparer(b) {
    await b.api.inscrire(DA);
    await b.api.inscrire(DA2);
    await b.api.inscrire(DA3);
    await b.api.fixerRegle('601-101-MQ', { coursVises: '601-102-MQ, 601-103-MQ', trimestresDAttente: '2' });
    await b.api.ajouterResultat(DA, { cours: '601-102-mq', trimestre: 'H2025', note: '78' });
    await b.api.ajouterResultat(DA, { cours: '601-103-MQ', trimestre: 'A2025', note: '81,5' });
    await b.api.ajouterResultat(DA, { cours: '109-101-MQ', trimestre: 'A2025', note: '90' });
    b.store[NOM_CLE].eleves[DA2].inscritLe = '2020-01-15';   // son délai est passé depuis longtemps
    b.journal.length = 0;
    return b;
}

/** Des dialogues scriptés : l'offre, le pseudonyme, la relecture (tout retirer), la confirmation. Le journal garde l'ordre. */
function dialogues(b, { offre, confirmation }) {
    const vus = [];
    const telecharges = [];
    b.win.uiDialogues = {
        demanderChoix: async (o) => {
            if (o.titre === b.mots.offreTitre) { vus.push('offre'); return offre; }
            vus.push('relecture'); return 'masque';
        },
        demanderSaisie: async (o) => {
            if (String(o.titre).startsWith('Fermer')) {
                vus.push('confirmation');
                // La fenêtre réelle ne rend la saisie que si `valider` l'accepte.
                return (confirmation !== null && o.valider(confirmation) === '') ? confirmation : null;
            }
            vus.push('pseudonyme'); return PSEUDO;
        },
        informer: async () => { vus.push('informer'); }
    };
    b.win.FichierSortant = { telecharger: (blob, nom) => { vus.push('fichier'); telecharges.push({ blob, nom }); } };
    return { vus, telecharges };
}

const horsRegistre = (store) => JSON.stringify(Object.keys(store).filter((k) => k !== NOM_CLE).sort().map((k) => [k, store[k]]));
const texteDe = (el) => [el.textContent].concat((el.children || []).map(texteDe)).filter(Boolean).join(' | ');
const zoneFermeture = (b) => b.elements['rl-zone-fermeture'] || b.elements['registre-longitudinal-conteneur'].children.filter((c) => c.id === 'rl-zone-fermeture').pop();

function sourceMutee(fichier, muter) {
    const source = readFileSync(path.join(RACINE, fichier), 'utf8');
    const mutee = muter(source);
    if (mutee === source) throw new Error('Témoin inerte : la mutation n\'a rien remplacé');
    const copie = path.join(mkdtempSync(path.join(tmpdir(), 'rl-b-mute-')), path.basename(fichier));
    writeFileSync(copie, mutee);
    return path.relative(RACINE, copie);
}

/* ============================ E · le moteur ============================ */

function moteur(fichier) {
    const win = { VERSION_MAJEURE: 'banc' };
    chargerScript(fichier || 'js/codex-data-anonyme.js', {}, win);
    return win.CodexDataAnonyme;
}

/** L'entrée que le registre donne au moteur, prise au vrai registre du banc. */
async function entree() {
    const b = await preparer(banc());
    const x = b.api.entreeDuFichierDesSuivis(b.api.suivisAFermer());
    return { b, x, options: { pseudonyme: PSEUDO, autresEleves: x.autresEleves, profilEnseignant: PROFIL, regles: REGLES_EXPORT } };
}

describe('E · le fichier anonymisé des suivis', () => {
    it('E1 · ni nom, ni prénom, ni DA, ni programme, ni courriel ; le surnom dans les textes, « [élève] » pour quelqu\'un d\'autre', async () => {
        const { x, options } = await entree();
        const session = moteur().construireSuivis(x.entree, options);
        const brut = JSON.stringify(session.document);
        for (const interdit of [DA, DA2, DA4, 'Assidu', 'Alice', 'Absent', 'Boréal', 'Dehors', 'Damien', 'Camille', 'Bergeron', 'Érables', 'exemple.test', '300.A0', '2020-01-15'])
            expect(brut, interdit).not.toContain(interdit);
        expect(session.document.format).toBe('suivis-longitudinaux-anonymes');
        expect(session.document.metadata.anonymise).toBe(true);
        const alice = session.document.suivis.find((s) => s.ferme === 'complet');
        const retro = alice.dossiers[0].evaluations[0].retroactionFinale;
        expect(retro).toContain(alice.surnom);
        expect(retro).toContain('[élève]');          // Damien Dehors : connu de Luciole, absent du fichier
        expect(retro).toContain('[numéro retiré]');  // son DA
        expect(retro).toContain(PSEUDO);             // l'enseignant·e
        expect(alice.dossiers[0].evaluations[0].etudiantNom).toBe(alice.surnom);
    });

    it('E2 · une personne, un code, plusieurs trimestres ; les notes sous chaque cours visé ; un cours resté vide porte une liste vide', async () => {
        const { x, options } = await entree();
        const doc = moteur().construireSuivis(x.entree, options).document;
        expect(doc.suivis).toHaveLength(2);
        const alice = doc.suivis.find((s) => s.ferme === 'complet');
        const boreal = doc.suivis.find((s) => s.ferme === 'delai');
        expect(alice.id).toMatch(/^E-[A-Z]{8}$/);
        expect(alice.id).not.toBe(boreal.id);
        expect(alice.dossiers.map((d) => d.trimestre)).toEqual(['a2024', 'h2026']);
        expect(alice.dossiers.every((d) => d.evaluations.every((ev) => ev.etudiantDA === alice.id))).toBe(true);
        expect(alice.cours_vises).toEqual([
            { resultats: [{ note: 78, trimestre: 'H2025' }], cours: '601-102-MQ' },
            { resultats: [{ note: 81.5, trimestre: 'A2025' }], cours: '601-103-MQ' }
        ]);
        expect(alice.autres_resultats).toEqual([{ note: 90, trimestre: 'A2025', cours: '109-101-MQ' }]);
        expect(boreal.cours_vises.map((c) => c.resultats)).toEqual([[], []]);
    });

    // 26 déc. 2026 — point 19 du lot, refusé par Grégoire tel quel (« il faut trouver une solution à la perte de données ») :
    // les textes écrits pour le sous-groupe PARTENT, noms connus remplacés, et passent d'office à la relecture.
    it('E3 · d\'une intervention : la note de l\'élève part, celle d\'un·e autre non ; les textes du sous-groupe partent, noms connus remplacés', async () => {
        const { x, options } = await entree();
        const session = moteur().construireSuivis(x.entree, options);
        const alice = session.document.suivis.find((s) => s.ferme === 'complet');
        const intervention = alice.dossiers[0].interventions[0];
        expect(Object.keys(intervention).sort()).toEqual(['analyse', 'date', 'description', 'niveauRai', 'notesIndividuelles', 'observations', 'titre', 'type']);
        expect(intervention.notesIndividuelles).toEqual({ [alice.id]: alice.surnom + ' relit mieux.' });
        expect(intervention.description).toBe('Sous-groupe avec Fictive Inconnue et [élève].');   // Damien : connu de Luciole
        expect(intervention.observations).toBe('Le groupe avance. Zacharie Perdu mène la discussion avec Maude.');
        expect(intervention.analyse).toEqual({ nbEtudiants: 2, niveauxRai: { 2: 2 } });
        expect(JSON.stringify(session.document.suivis)).not.toContain('Note de');
        expect(session.document.metadata.anonymisation.limites.join(' ')).toContain('sous-groupe');
        expect(session.document.metadata.anonymisation.ne_part_pas.join(' ')).not.toContain('sous-groupe');
    });

    it('E3b · chaque texte de sous-groupe passe D\'OFFICE à la relecture, en entier ; un mot à majuscule en cours de phrase est proposé', async () => {
        const { x, options } = await entree();
        const session = moteur().construireSuivis(x.entree, options);
        const entiers = session.rapport.passages.filter((p) => p.motif === 'texte-de-groupe');
        expect(entiers.map((p) => p.mot).sort()).toEqual([
            'Le groupe avance. Zacharie Perdu mène la discussion avec Maude.',
            'Sous-groupe avec Fictive Inconnue et [élève].'
        ]);
        entiers.forEach((p) => { expect(p.entier).toBe(true); expect(p.choix).toBe('original'); });
        const duTexte = (p) => session.rapport.passages.filter((q) => q._texte === p._texte && !q.entier).map((q) => q.mot);
        const observations = entiers.find((p) => p.mot.startsWith('Le groupe'));
        const description = entiers.find((p) => p.mot.startsWith('Sous-groupe'));
        expect(duTexte(observations)).toEqual(['Perdu', 'Maude']);     // « Zacharie » ouvre la phrase : c'est la relecture entière qui le voit
        expect(duTexte(description)).toEqual(['Fictive', 'Inconnue']);
        // Le texte entier vient AVANT ses mots : qui le retire n'a plus à répondre pour eux.
        expect(session.rapport.passages.indexOf(observations)).toBeLessThan(session.rapport.passages.findIndex((q) => q.mot === 'Perdu'));
    });

    it('E3c · la relecture : retirer un mot, ou retirer le texte en entier ; le sceau passe', async () => {
        const { x, options } = await entree();
        const M = moteur();
        const session = M.construireSuivis(x.entree, options);
        const P = session.rapport.passages;
        const choix = {};
        P.forEach((p) => { if (p.motif !== 'texte-de-groupe' && p.motif !== 'nom-possible') choix[p.id] = 'masque'; });
        choix[P.find((p) => p.mot === 'Perdu').id] = 'masque';
        choix[P.find((p) => p.entier && p.mot.startsWith('Sous-groupe')).id] = 'masque';
        M.appliquerRelecture(session, choix);
        const intervention = session.document.suivis.find((s) => s.ferme === 'complet').dossiers[0].interventions[0];
        expect(intervention.observations).toBe('Le groupe avance. Zacharie [retiré] mène la discussion avec Maude.');
        expect(intervention.description).toBe('[retiré]');
        const scelle = await M.sceller(session);
        expect(JSON.stringify(scelle)).not.toContain('Fictive');
    });

    it('E3d · TÉMOIN : sans la marque « groupe », un texte de sous-groupe partirait sans passer devant personne', async () => {
        const { x, options } = await entree();
        const M = moteur(sourceMutee('js/codex-data-anonyme.js', (s) => s.replace("original: texte, groupe: true });", 'original: texte });')));
        const session = M.construireSuivis(x.entree, options);
        expect(session.rapport.passages.filter((p) => p.motif === 'texte-de-groupe')).toEqual([]);
    });

    it('E4 · les modèles : ceux que ces suivis nomment, une fois, avec leur trimestre ; pas celui d\'une élève qui reste', async () => {
        const { b, x, options } = await entree();
        // Une grille que seule Chloé (qui reste) nomme.
        b.store[NOM_CLE].modeles.grilles['a2024:G7'] = { id: 'G7', nom: 'Grille de Chloé', criteres: [] };
        const doc = moteur().construireSuivis({ suivis: x.entree.suivis, modeles: b.store[NOM_CLE].modeles }, options).document;
        expect(doc.modeles.grilles.map((g) => g.trimestre + ':' + g.id).sort()).toEqual(['a2024:G1', 'a2024:G2', 'h2026:G9']);
        expect(doc.modeles.echelles.map((e) => e.trimestre + ':' + e.id)).toEqual(['a2024:ECH1']);
    });

    it('E5 · le sceau regarde les suivis : un nom resté dans un suivi est refusé (code « fuite »)', async () => {
        const { x, options } = await entree();
        const M = moteur();
        const session = M.construireSuivis(x.entree, options);
        await expect(M.sceller(session)).resolves.toMatchObject({ format: 'suivis-longitudinaux-anonymes' });
        const fuyante = M.construireSuivis(x.entree, options);
        fuyante.document.suivis[0].note_en_trop = 'Vu avec Alice Assidu.';
        await expect(M.sceller(fuyante)).rejects.toMatchObject({ code: 'fuite' });
    });

    it('E5 · TÉMOIN : sans les suivis dans ce que le sceau relit, le même nom passerait', async () => {
        const { x, options } = await entree();
        const M = moteur(sourceMutee('js/codex-data-anonyme.js', (s) => s.replace('        suivis: doc.suivis, modeles: doc.modeles,', '        ')));
        const fuyante = M.construireSuivis(x.entree, options);
        fuyante.document.suivis[0].note_en_trop = 'Vu avec Alice Assidu.';
        await expect(M.sceller(fuyante)).resolves.toBeTruthy();
    });

    it('E6 · un nom écrit en minuscules devient un passage à relire ; aucun suivi : le moteur refuse', async () => {
        const { x, options } = await entree();
        x.entree.suivis[0].eleve.dossiers[0].evaluations[0].retroactionFinale = 'Note sur assidu, à revoir.';
        const session = moteur().construireSuivis(x.entree, options);
        expect(session.rapport.passages.map((p) => p.mot)).toContain('assidu');
        expect(() => moteur().construireSuivis({ suivis: [] }, options)).toThrow('Aucun suivi');
    });
});

/* ============================ R · le registre ============================ */

describe('R · ce qui est à fermer, et la fermeture', () => {
    it('R1 · à fermer : le suivi complet et celui dont le délai est passé ; pas celui qui attend', async () => {
        const b = await preparer(banc());
        expect(b.api.suivisAFermer().map((s) => [s.eleve.da, s.etat.motif])).toEqual([[DA2, 'delai'], [DA, 'complet']]);
        expect(b.journal).toEqual([]);   // lire ne coûte aucune écriture
    });

    it('R2 · fermer efface ces fiches, garde les autres, purge les modèles orphelins, laisse une trace SANS NOM ; les trimestres ne sont pas touchés', async () => {
        const b = await preparer(banc());
        const avant = horsRegistre(b.store);
        expect(await b.api.fermerSuivis([DA, DA2], true)).toEqual({ ok: true, nombre: 2 });
        const registre = b.store[NOM_CLE];
        expect(Object.keys(registre.eleves)).toEqual([DA3]);
        expect(Object.keys(registre.modeles.grilles)).toEqual(['a2024:G1']);   // celle que Chloé nomme encore
        expect(registre.suivisFermes).toHaveLength(1);
        expect(registre.suivisFermes[0]).toMatchObject({ nombre: 2, fichier: true });
        expect(registre.suivisFermes[0].le).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(Object.keys(registre.suivisFermes[0]).sort()).toEqual(['fichier', 'le', 'nombre']);
        expect(registre.regles['601-101-MQ']).toBeTruthy();   // la règle du cours reste pour les prochain·es
        const brut = JSON.stringify(registre);
        for (const interdit of [DA, DA2, 'Assidu', 'Alice', 'Absent', 'Boréal']) expect(brut, interdit).not.toContain(interdit);
        expect(b.journal.map((j) => j.k)).toEqual([NOM_CLE]);
        expect(horsRegistre(b.store)).toBe(avant);
    });

    it('R3 · un suivi qui attend encore ne se ferme pas par ce geste, même nommé', async () => {
        const b = await preparer(banc());
        expect(await b.api.fermerSuivis([DA3], false)).toEqual({ ok: false, refus: '' });
        expect(await b.api.fermerSuivis([DA3, DA], false)).toEqual({ ok: true, nombre: 1 });
        expect(Object.keys(b.store[NOM_CLE].eleves).sort()).toEqual([DA2, DA3]);
    });

    it('R3 · TÉMOIN : sans la garde « à fermer », le suivi qui attend serait effacé', async () => {
        const b = await preparer(banc(null, [sourceMutee('js/registre-longitudinal.js', (s) => s.replace(" && etatDuSuivi(registre.eleves[da], registre.regles, jour).etat === 'a-fermer');", ');')), 'js/codex-data-anonyme.js', 'js/orthopedagogie/dossier-anonyme.js']));
        expect(await b.api.fermerSuivis([DA3], false)).toEqual({ ok: true, nombre: 1 });
    });

    it('R4 · l\'écran : rien tant que rien n\'est à fermer ; le nombre et le geste ensuite ; la trace après', async () => {
        const vide = banc();
        vide.win.afficherRegistreLongitudinal();
        expect(texteDe(zoneFermeture(vide))).toBe('');
        const b = await preparer(banc());
        b.win.afficherRegistreLongitudinal();
        const texte = texteDe(zoneFermeture(b));
        expect(texte).toContain(b.mots.fermetureTitre);
        expect(texte).toContain('2 suivis sont à fermer.');
        expect(texte).toContain(b.mots.fermerPlusieurs);
        await b.api.fermerSuivis([DA], false);
        b.win.afficherRegistreLongitudinal();
        const apres = texteDe(zoneFermeture(b));
        expect(apres).toContain('1 suivi est à fermer.');
        expect(apres).toContain(b.mots.fermerUn);
        expect(apres).toContain(b.mots.traceTitre);
        expect(apres).toContain('1 suivi fermé, sans fichier.');
    });
});

/* ============================ G · le geste ============================ */

describe('G · « Fermer ces suivis »', () => {
    it('G1 · fichier : l\'offre, le pseudonyme, le fichier scellé, PUIS la confirmation, PUIS la fermeture', async () => {
        const b = await preparer(banc());
        const d = dialogues(b, { offre: 'fichier', confirmation: 'Fermer' });
        expect(await b.win.fermerSuivisLongitudinal()).toEqual({ ok: true, nombre: 2 });
        expect(d.vus.filter((v) => v !== 'relecture')).toEqual(['offre', 'pseudonyme', 'fichier', 'confirmation']);
        expect(d.telecharges).toHaveLength(1);
        expect(d.telecharges[0].nom).toMatch(/^suivis-anonymes-\d{4}-\d{2}-\d{2}\.json$/);
        const texte = await d.telecharges[0].blob.text();
        const doc = JSON.parse(texte);
        expect(doc.suivis).toHaveLength(2);
        expect(doc.integrite.contenu_sha256).toMatch(/^[0-9a-f]{64}$/);
        for (const interdit of [DA, DA2, DA4, 'Assidu', 'Alice', 'Absent', 'Boréal', 'Dehors', 'Damien', 'Bergeron']) expect(texte, interdit).not.toContain(interdit);
        expect(Object.keys(b.store[NOM_CLE].eleves)).toEqual([DA3]);
        expect(b.store[NOM_CLE].suivisFermes[0]).toMatchObject({ nombre: 2, fichier: true });
        expect(b.store.pseudonymeCodexData).toBeUndefined();   // le pseudonyme n'est pas écrit d'ici
    });

    it('G1b · la relecture à l\'écran : un texte de sous-groupe se montre en entier ; gardé, ses mots sont demandés ; retiré, ils ne le sont plus', async () => {
        const jouer = async (reponseAuTexte) => {
            const b = await preparer(banc());
            const d = dialogues(b, { offre: 'fichier', confirmation: 'fermer' });
            const demandes = [];
            const base = b.win.uiDialogues.demanderChoix;
            b.win.uiDialogues.demanderChoix = async (o) => {
                if (o.titre === b.mots.offreTitre) return base(o);
                demandes.push({ message: o.message, choix: o.choix.map((c) => c.valeur) });
                return /sous-groupe/.test(o.message) ? reponseAuTexte : 'original';
            };
            expect(await b.win.fermerSuivisLongitudinal()).toEqual({ ok: true, nombre: 2 });
            return { demandes, texte: await d.telecharges[0].blob.text() };
        };
        const garde = await jouer('original');
        const entiers = garde.demandes.filter((q) => /écrit pour tout un sous-groupe/.test(q.message));
        expect(entiers).toHaveLength(2);
        entiers.forEach((q) => expect(q.choix).toEqual(['original', 'masque']));
        expect(entiers.some((q) => q.message.includes('Zacharie Perdu mène la discussion avec Maude.'))).toBe(true);
        expect(garde.demandes.some((q) => q.message.includes('[Perdu]'))).toBe(true);
        expect(garde.texte).toContain('Zacharie Perdu');

        const retire = await jouer('masque');
        expect(retire.demandes.some((q) => q.message.includes('[Perdu]'))).toBe(false);
        expect(retire.texte).not.toContain('Zacharie');
        expect(retire.texte).not.toContain('Fictive');
    });

    it('G2 · sans fichier : refus exprès, confirmation, fermeture ; la trace le dit', async () => {
        const b = await preparer(banc());
        const d = dialogues(b, { offre: 'sans', confirmation: 'fermer' });
        expect(await b.win.fermerSuivisLongitudinal()).toEqual({ ok: true, nombre: 2 });
        expect(d.vus).toEqual(['offre', 'confirmation']);
        expect(d.telecharges).toHaveLength(0);
        expect(b.store[NOM_CLE].suivisFermes[0]).toMatchObject({ nombre: 2, fichier: false });
    });

    it.each([
        ['on quitte l\'offre', { offre: null, confirmation: 'fermer' }],
        ['on quitte la confirmation, fichier déjà enregistré', { offre: 'fichier', confirmation: null }],
        ['on écrit autre chose que « fermer »', { offre: 'sans', confirmation: 'oui' }]
    ])('G3 · rien n\'est fermé quand %s', async (_, reponses) => {
        const b = await preparer(banc());
        dialogues(b, reponses);
        const avant = JSON.stringify(b.store[NOM_CLE]);
        expect((await b.win.fermerSuivisLongitudinal()).ok).toBe(false);
        expect(JSON.stringify(b.store[NOM_CLE])).toBe(avant);
        expect(b.journal).toEqual([]);
    });

    it('G3 · TÉMOIN : sans l\'arrêt sur une confirmation quittée, les suivis seraient fermés', async () => {
        const b = await preparer(banc(null, [sourceMutee('js/registre-longitudinal.js', (s) => s.replace("        if (!(await confirmerLaFermeture(D, liste))) return { ok: false, refus: '' };", '        await confirmerLaFermeture(D, liste);')), 'js/codex-data-anonyme.js', 'js/orthopedagogie/dossier-anonyme.js']));
        dialogues(b, { offre: 'sans', confirmation: null });
        expect((await b.win.fermerSuivisLongitudinal()).ok).toBe(true);
    });

    it('G4 · sans le moteur d\'anonymisation, le geste s\'arrête : rien n\'est détruit sans l\'offre', async () => {
        const b = await preparer(banc(null, ['js/registre-longitudinal.js']));
        const d = dialogues(b, { offre: 'sans', confirmation: 'fermer' });
        const avant = JSON.stringify(b.store[NOM_CLE]);
        expect(await b.win.fermerSuivisLongitudinal()).toEqual({ ok: false, refus: b.mots.fermetureEchec });
        expect(d.vus).toEqual([]);
        expect(JSON.stringify(b.store[NOM_CLE])).toBe(avant);
        expect(texteDe(zoneFermeture(b))).toContain(b.mots.fermetureEchec);
    });

    it.each([
        ['le sceau refuse (un nom resté)', Object.assign(new Error('fuite'), { code: 'fuite' }), 'fermetureFuite'],
        ['le moteur échoue', new Error('panne'), 'fermetureEchec']
    ])('G5 · quand %s : le refus est dit, aucun fichier, aucun suivi fermé', async (_, erreur, mot) => {
        const b = await preparer(banc());
        const d = dialogues(b, { offre: 'fichier', confirmation: 'fermer' });
        b.win.CodexDataAnonyme.sceller = async () => { throw erreur; };
        const avant = JSON.stringify(b.store[NOM_CLE]);
        const silence = console.error; console.error = () => {};
        let issue;
        try { issue = await b.win.fermerSuivisLongitudinal(); } finally { console.error = silence; }
        expect(issue).toEqual({ ok: false, refus: b.mots[mot] });
        expect(d.telecharges).toHaveLength(0);
        expect(d.vus).not.toContain('confirmation');
        expect(JSON.stringify(b.store[NOM_CLE])).toBe(avant);
    });

    it('G6 · un seul suivi : la confirmation s\'accorde au singulier', async () => {
        const b = await preparer(banc());
        await b.api.fermerSuivis([DA2], false);
        let vue = null;
        dialogues(b, { offre: 'sans', confirmation: null });
        const saisir = b.win.uiDialogues.demanderSaisie;
        b.win.uiDialogues.demanderSaisie = async (o) => { vue = o; return saisir(o); };
        await b.win.fermerSuivisLongitudinal();
        expect(vue.titre).toBe('Fermer 1 suivi ?');
        expect(vue.message).toContain('Suivi fermé : Assidu, Alice.');
        expect(vue.message).toContain(b.mots.confirmerCompte[0]);
        expect(vue.message).toContain(b.mots.confirmerVieuxCodex[0]);
        expect(vue.texteConfirmer).toBe(b.mots.fermerUn);
    });

    it('G6 · la confirmation nomme les suivis fermés, dit que le geste ne se défait pas, et demande le mot', async () => {
        const b = await preparer(banc());
        let vue = null;
        dialogues(b, { offre: 'sans', confirmation: null });
        const saisir = b.win.uiDialogues.demanderSaisie;
        b.win.uiDialogues.demanderSaisie = async (o) => { vue = o; return saisir(o); };
        await b.win.fermerSuivisLongitudinal();
        expect(vue.titre).toBe('Fermer 2 suivis ?');
        expect(vue.message).toContain('Suivis fermés : Absent, Boréal ; Assidu, Alice.');
        expect(vue.message).not.toContain('Chloé');
        expect(vue.message).toContain(b.mots.confirmerCompte[1]);
        expect(vue.message).toContain(b.mots.confirmerVieuxCodex[1]);
        expect(vue.message).toContain(b.mots.confirmerSaisie);
        expect(vue.variante).toBe('danger');
        expect(vue.valider('non')).toBe(b.mots.confirmerRefus);
        expect(vue.valider(' FERMER ')).toBe('');
    });
});
