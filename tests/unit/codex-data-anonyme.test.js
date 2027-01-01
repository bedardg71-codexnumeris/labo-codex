import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// =====================================================================
// 1.293, lot C — LE CODEX DATA ANONYMISÉ (23 déc. 2026)
// =====================================================================
//
// `js/codex-data-anonyme.js` fabrique un codex data dont personne ne peut être retrouvé. Ce banc
// juge ses huit règles (l'en-tête du module les numérote) sur un trimestre FICTIF, a2031 : deux
// groupes, trois élèves, une élève supprimée, une enseignante, un collègue. Tous les noms sont
// inventés ; ils sont choisis pour leurs pièges : « Rose » est aussi un mot, « Éloïse » porte des
// accents qu'on oublie, « Marc-Antoine » et « Latulipe-Gagnon » sont composés.
//
// TÉMOINS : chaque garde a sa contre-épreuve, par mutation de la source EN MÉMOIRE ; une mutation
// qui ne remplace rien est refusée (« Témoin inerte »).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE = readFileSync(path.join(racine, 'js/codex-data-anonyme.js'), 'utf8');

const T = 'a2031';
const ROSE = '2031001';
const ELOISE = '2031002';
const MARC = '2031003';
const SUPPRIMEE = '2031099';
const PSEUDO = 'Harfang du Nord';

const ELEVES = [
    { id: 1, da: ROSE, prenom: 'Rose', nom: 'Latulipe-Gagnon', groupe: '00001', programme: '300.A0', sa: 'Oui', caf: 'Non', coursId: 'C1', dateArrivee: '2031-09-15' },
    { id: 2, da: ELOISE, prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', programme: '500.A1', sa: 'Non', caf: 'Oui', coursId: 'C1' },
    { id: 3, da: MARC, prenom: 'Marc-Antoine', nom: 'Roy', groupe: '00002', programme: '200.B0', sa: 'Non', caf: 'Non', coursId: 'C1' }
];
// Tout ce qui ne doit JAMAIS sortir avec une majuscule (les noms et leurs parties).
const NOMS = ['Rose', 'Latulipe', 'Gagnon', 'Éloïse', 'Eloise', 'Tremblay', 'Marc', 'Antoine', 'Roy', 'Camille', 'Bergeron', 'Dominique', 'Lavoie', 'Érables'];

const GLOBALES = {
    profilEnseignant: { prenom: 'Camille', nom: 'Bergeron', courriel: 'camille.bergeron@exemple.test', institution: 'Cégep des Érables' },
    enseignants: [{ id: 'ENS2', prenom: 'Dominique', nom: 'Lavoie' }],
    listeCours: [{ id: 'C1', sigle: '601-101', enseignant: 'Camille Bergeron' }],
    dossiersService: { services: { S1: { dossiers: [{ da: ROSE, motif: 'SECRET_SERVICE' }] } } }
};

function lecture(numero, eleves, extra) {
    const gc = 'GC_' + numero;
    return {
        dossier: T + '-601-101-gr' + numero,
        meta: { uuid: 'uuid-nominatif-' + numero, trimestre: T, cours: '601-101', groupe: String(numero), date_archive: '2031-12-20T10:00:00.000Z' },
        donnees: Object.assign({}, GLOBALES, {
            [T + '_groupeEtudiants']: eleves,
            [T + '_groupesCours']: [{ id: gc, coursId: 'C1', groupeNum: '0000' + numero, nom: 'A2031-601-101-MQ-0000' + numero, enseignantId: 'ENS1', horaireId: 'H1', pratiqueId: 'PR1' }],
            [T + '_productions']: [
                { id: 'P1', titre: 'Analyse de « Rose Latulipe »', description: 'Conte lu en classe.', type: 'sommative', ponderation: 20 },
                { id: 'PDIAG', titre: 'Texte de départ', diagnostique: true }
            ],
            [T + '_grillesTemplates']: [{ id: 'G1', nom: 'Grille de Camille Bergeron', criteres: [{ id: 'CR1', nom: 'Structure' }], metadata_cc: { auteur: 'Camille Bergeron', courriel: 'camille.bergeron@exemple.test' } }],
            [T + '_echellesTemplates']: [{ id: 'E1', nom: 'IDME', niveaux: [{ code: 'M', min: 75, max: 84 }], seuilSuffisance: 'D', seuilMaitrise: 'M' }],
            [T + '_pratiquesConfigurables']: [{ id: 'PR1', nom: 'Pratique fictive', auteur: 'Camille Bergeron', configuration: { type: 'sommative' } }],
            ['cartouches_G1']: [{ id: 'CART1', grilleId: 'G1', nom: 'Cartouche', commentaires: { CR1_M: 'Bravo, structure claire.' } }],
            [T + '_fichiersTravaux']: eleves.map((e) => ({ id: 'F_' + e.da, etudiantDA: e.da, nomFichier: e.nom + '_' + e.prenom + '_' + e.da + '.pdf', groupeCoursId: gc })),
            [T + '_confidentielEtudiants']: { [eleves[0].da]: { texte: 'CONFIDENTIEL_TEMOIN' } },
            [T + '_elevesDesinscrits']: [{ da: SUPPRIMEE, date: '2031-09-03' }],
            [T + '_cleInconnue']: { secret: 'CLE_INCONNUE_TEMOIN' },
            [T + '_horaireHebdo']: [{ jour: 'lundi', local: 'LOCAL_TEMOIN' }],
            [T + '_snapshots_' + gc]: { hebdomadaires: [{ id: 'SEANCE-2031-09-01', dateSeance: '2031-09-01', etudiants: eleves.map((e) => ({ da: e.da, nom: e.prenom + ' ' + e.nom, A: 90, C: 80, P: 70 })) }], interventions: [], metadata: { version: '1.0.0' } }
        }, extra || {})
    };
}

function lectures() {
    const g1 = lecture(1, ELEVES.slice(0, 2), {
        [T + '_evaluationsSauvegardees']: [
            {
                id: 'EVAL_' + ELOISE + '_P1', etudiantDA: ELOISE, etudiantNom: 'Éloïse Tremblay', groupe: '00001', productionId: 'P1', noteFinale: 82, niveauFinal: 'M',
                criteres: [{ critereId: 'CR1', niveauSelectionne: 'M', retroaction: 'Eloise, ta structure est solide.' }],
                retroactionFinale: 'Bonjour Éloïse, beau travail sur la rose de Ronsard. Écris à camille.bergeron@exemple.test ou à Dominique Lavoie. Ton DA ' + ELOISE + ' est noté, comme le 5551234. Bonjour Max aussi.',
                champSecret: 'CHAMP_INCONNU_TEMOIN'
            },
            { id: 'EV2', etudiantDA: ROSE, etudiantNom: 'Rose Latulipe-Gagnon', groupe: '00001', productionId: 'P1', noteFinale: 55, niveauFinal: 'I', statutIntegrite: 'plagiat', criteres: [{ critereId: 'CR1', niveauSelectionne: 'I' }], retroactionFinale: 'Rose, viens me voir (Camille Bergeron, Cégep des Érables).' },
            { id: 'EV3', etudiantDA: ROSE, etudiantNom: 'Rose Latulipe-Gagnon', groupe: '00001', productionId: 'PDIAG', noteFinale: 60, niveauFinal: 'D', criteres: [] },
            { id: 'EV4', etudiantDA: ROSE, productionId: 'P_DISPARUE', noteFinale: 70, criteres: [] },
            { id: 'EV_ORPHELINE', etudiantDA: SUPPRIMEE, etudiantNom: 'Personne Supprimée', productionId: 'P1', noteFinale: 40, retroactionFinale: 'ORPHELINE_TEMOIN' }
        ],
        [T + '_presences']: [
            { date: '2031-09-01', da: ROSE, statut: 'absent', heures: 0, notes: 'Rose a prévenu.' },
            { date: '2031-09-01', da: ELOISE, statut: 'present', heures: 3 }
        ],
        [T + '_interventions']: [{
            id: 'I1', date: '2031-10-01', type: 'groupe', titre: 'Rencontre', etudiants: [ROSE, ELOISE, SUPPRIMEE], groupeCoursId: 'GC_1',
            notesIndividuelles: { [ROSE]: 'Rose progresse.', [SUPPRIMEE]: 'ORPHELINE_TEMOIN' }, analyse: { eleves: [Number(ROSE)] }
        }],
        [T + '_notesRapport']: { [ELOISE]: 'Tremblay : à revoir en janvier.' },
        [T + '_notesRetenues']: { [ROSE]: { note: 60, calculeeAuMoment: 58.4, date: '2031-12-19', parQui: 'Camille' } },
        [T + '_indicesCP']: { [ROSE]: { actuel: { C: 80, P: 60 } }, [ELOISE]: { actuel: { C: 100, P: 82 } }, dateCalcul: '2031-12-19' },
        [T + '_indicesAssiduite']: { sommatif: { [ROSE]: { taux: 0.8 }, [ELOISE]: { taux: 1 } }, dateCalcul: '2031-12-19' },
        [T + '_annotationsTravaux']: [{
            id: 'ANN_1', fichierId: 'F_' + ELOISE, etudiantDA: ELOISE, productionId: 'P1',
            pages: { 0: { strokes: [{ points: [[0.1, 0.2]] }], shapes: [], textAnnotations: [{ id: 'TXT_1', x: 0.1, y: 0.2, text: 'Bien vu, Éloïse !' }], stickers: [{ id: 'STK_1', autocollantId: 'TAMPON_OK', x: 0.5, y: 0.5 }] } }
        }]
    });
    const g2 = lecture(2, ELEVES.slice(2), {
        [T + '_evaluationsSauvegardees']: [
            { id: 'EV5', etudiantDA: MARC, etudiantNom: 'Marc-Antoine Roy', groupe: '00002', productionId: 'P1', noteFinale: 90, niveauFinal: 'E', criteres: [], retroactionFinale: 'Marc-Antoine, excellent. Relis Rose pour comparer.' }
        ]
    });
    return [g1, g2];
}

/** Un hasard reproductible (jamais dans l'application : seulement pour qu'un essai soit rejouable). */
function hasardFixe(graine) {
    let etat = graine >>> 0;
    return (n) => {
        etat = (Math.imul(etat, 1664525) + 1013904223) >>> 0;
        return etat % n;
    };
}

function monter(muter) {
    const code = muter ? muter(SOURCE) : SOURCE;
    if (muter && code === SOURCE) throw new Error('Témoin inerte : la mutation n\'a rien remplacé');
    const win = {
        VERSION_MAJEURE: '1.293.0-banc',
        evaluationNonRecevable: (e) => !!e && (e.statutIntegrite === 'plagiat' || e.statutIntegrite === 'ia'),
        ProductionDiagnostique: { estDiagnostique: (p) => !!(p && p.diagnostique) }
    };
    new Function('window', code)(win);
    return win.CodexDataAnonyme;
}

function construire(api, options) {
    return api.construire(lectures(), Object.assign({ pseudonyme: PSEUDO }, options || {}));
}

const texte = (session) => JSON.stringify(session.document);

/** Les fuites d'un document sérialisé : DA de la liste, noms de la liste écrits avec une majuscule. */
function fuites(json) {
    const trouves = [];
    [ROSE, ELOISE, MARC, SUPPRIMEE].forEach((da) => { if (json.includes(da)) trouves.push(da); });
    NOMS.forEach((n) => { if (new RegExp('(^|[^\\p{L}])' + n + '(?![\\p{L}])', 'u').test(json)) trouves.push(n); });
    return trouves;
}

describe('1.293 lot C : le codex data anonymisé', () => {
    const api = monter();

    describe('règle 3 et 4 : ni DA ni nom de la liste dans le fichier', () => {
        it('aucun DA de la liste, aucun nom ni prénom de la liste, dans tout le fichier sérialisé', () => {
            const json = texte(construire(api));
            expect(fuites(json)).toEqual([]);
            // Le mot courant écrit en minuscules reste (c'est une fleur, pas une élève) : il attend la relecture.
            expect(json).toContain('la rose de Ronsard');
        });

        it('le DA est remplacé dans un identifiant composé, une clé d\'objet, un nombre et un texte', () => {
            const s = construire(api);
            const g = s.document.groupes[Object.keys(s.document.groupes)[0]];
            const evals = Object.values(s.document.groupes).flatMap((x) => x[T + '_evaluationsSauvegardees'] || []);
            const composee = evals.find((e) => /^EVAL_E-[A-Z]{8}_P1$/.test(e.id));
            expect(composee).toBeTruthy();
            expect(composee.id).toBe('EVAL_' + composee.etudiantDA + '_P1');
            expect(composee.retroactionFinale).toContain('Ton DA ' + composee.etudiantDA + ' est noté');
            // Un nombre isolé de sept chiffres inconnu, un courriel : masqués.
            expect(composee.retroactionFinale).toContain('comme le [numéro retiré]');
            expect(composee.retroactionFinale).toContain('[courriel retiré]');
            const groupeUn = Object.values(s.document.groupes).find((x) => x[T + '_interventions']);
            const rencontre = groupeUn[T + '_interventions'][0];
            expect(Object.keys(rencontre.notesIndividuelles).every((k) => /^E-[A-Z]{8}$/.test(k))).toBe(true);
            expect(rencontre.analyse.eleves[0]).toMatch(/^E-[A-Z]{8}$/);
            expect(g).toBeTruthy();
        });

        it('les noms sont remplacés sans tenir compte des accents, les composés en entier', () => {
            const s = construire(api);
            const evals = Object.values(s.document.groupes).flatMap((x) => x[T + '_evaluationsSauvegardees'] || []);
            const deEloise = evals.find((e) => e.id.startsWith('EVAL_'));
            expect(deEloise.criteres[0].retroaction).toBe(deEloise.etudiantNom + ', ta structure est solide.');
            const deMarc = evals.find((e) => e.id === 'EV5');
            expect(deMarc.retroactionFinale.startsWith(deMarc.etudiantNom + ', excellent.')).toBe(true);
        });

        it('l\'enseignant·e devient son pseudonyme, le collègue et l\'établissement sont masqués', () => {
            const s = construire(api);
            expect(s.document.metadata.auteur).toBe(PSEUDO);
            expect(s.document.bibliotheques.pratiques[0].auteur).toBe(PSEUDO);
            expect(s.document.bibliotheques.grilles[0].nom).toBe('Grille de ' + PSEUDO);
            const json = texte(s);
            expect(json).toContain('ou à [collègue]');
            expect(json).toContain('(' + PSEUDO + ', [établissement])');
        });

        it('TÉMOIN : sans le remplacement des noms, le premier essai rougit', () => {
            const mute = monter((src) => src.replace('    _chercherNoms(texte, ctx, daDeLaFiche, trouvailles);\n', ''));
            expect(fuites(texte(construire(mute))).length).toBeGreaterThan(0);
        });

        it('TÉMOIN : sans le remplacement des DA dans les textes, le premier essai rougit', () => {
            const mute = monter((src) => src.replace('    _chercherDA(texte, ctx, trouvailles);\n    _chercherMasques', '    _chercherMasques'));
            expect(fuites(texte(construire(mute)))).toContain(ELOISE);
        });
    });

    describe('règle 1 : la liste blanche', () => {
        it('une clé inconnue ne part pas, et le rapport la nomme', () => {
            const s = construire(api);
            const json = texte(s);
            expect(json).not.toContain('CLE_INCONNUE_TEMOIN');
            expect(s.rapport.clesEcartees.find((c) => c.cle === 'cleInconnue').motif).toBe('clé inconnue de la liste blanche');
            expect(s.document.metadata.anonymisation.cles_ecartees).toContain('cleInconnue');
        });

        it('un champ inconnu d\'une fiche ne part pas, et le rapport le nomme', () => {
            const s = construire(api);
            expect(texte(s)).not.toContain('CHAMP_INCONNU_TEMOIN');
            expect(s.rapport.champsEcartes.map((c) => c.champ)).toContain('evaluationsSauvegardees.champSecret');
            expect(s.rapport.champsEcartes.map((c) => c.champ)).toContain('bibliotheques.grilles.metadata_cc');
        });

        it('ce qui ne part pas par décision : copies, confidentiel, programme, date d\'arrivée, horaires, dossiers des services, tracé', () => {
            const s = construire(api);
            const json = texte(s);
            ['CONFIDENTIEL_TEMOIN', 'LOCAL_TEMOIN', 'SECRET_SERVICE', '.pdf', '300.A0', '500.A1', '2031-09-15', 'strokes', 'fichierId', 'uuid-nominatif'].forEach((t) => {
                expect(json, t).not.toContain(t);
            });
            const dits = s.rapport.clesEcartees.map((c) => c.cle);
            ['fichiersTravaux', 'confidentielEtudiants', 'horaireHebdo', 'dossiersService', 'profilEnseignant'].forEach((k) => expect(dits, k).toContain(k));
            expect(s.rapport.champsEcartes.map((c) => c.champ)).toEqual(expect.arrayContaining(['groupeEtudiants.programme', 'groupeEtudiants.dateArrivee', 'groupeEtudiants.id']));
        });

        it('les services adaptés et la mesure d\'aide partent ; le texte des annotations et les tampons aussi', () => {
            const s = construire(api);
            const eleves = Object.values(s.document.groupes).flatMap((x) => x[T + '_groupeEtudiants']);
            expect(eleves.map((e) => e.sa).sort()).toEqual(['Non', 'Non', 'Oui']);
            expect(eleves.map((e) => e.caf).sort()).toEqual(['Non', 'Non', 'Oui']);
            const annotations = Object.values(s.document.groupes).flatMap((x) => x[T + '_annotationsTravaux'] || []);
            expect(annotations).toHaveLength(1);
            expect(annotations[0].pages['0'].tampons).toEqual([{ autocollantId: 'TAMPON_OK' }]);
            expect(annotations[0].pages['0'].textes[0]).toMatch(/^Bien vu, \p{L}+ \p{L}+ [1-9]\d !$/u);
        });

        it('TÉMOIN : si un champ inconnu passait, l\'essai du champ rougirait', () => {
            const mute = monter((src) => src.replace('if (!regle) { _noterChampEcarte(ctx, lieu.chemin + \'.\' + champ); return; }', 'if (!regle) { regle = V; }'));
            expect(texte(construire(mute))).toContain('CHAMP_INCONNU_TEMOIN');
        });

        it('TÉMOIN : si une clé inconnue passait, l\'essai de la clé rougirait', () => {
            const mute = monter((src) => src.replace('var regle = nomCourt !== null ? _regleDeLaCle(nomCourt) : null;', 'var regle = (nomCourt !== null ? _regleDeLaCle(nomCourt) : null) || { nom: nomCourt || cleComplete, schema: V };'));
            expect(texte(construire(mute))).toContain('CLE_INCONNUE_TEMOIN');
        });
    });

    describe('règle 2 : identifiant et surnom au hasard, aucune table', () => {
        it('deux fabrications ne donnent ni les mêmes identifiants ni les mêmes surnoms', () => {
            const ids = (s) => Object.values(s.document.groupes).flatMap((x) => x[T + '_groupeEtudiants']).map((e) => e.da + ' ' + e.surnom).sort().join('|');
            expect(ids(construire(api))).not.toBe(ids(construire(api)));
        });

        it('l\'identifiant ne dépend ni du DA ni du nom : même tirage, autres élèves, mêmes identifiants', () => {
            const a = api.construire(lectures(), { pseudonyme: PSEUDO, hasard: hasardFixe(7) });
            const autres = lectures();
            autres.forEach((l) => {
                l.donnees = JSON.parse(JSON.stringify(l.donnees).replaceAll(ROSE, '4031001').replaceAll(ELOISE, '4031002').replaceAll(MARC, '4031003').replaceAll('Tremblay', 'Ouellet'));
            });
            const b = api.construire(autres, { pseudonyme: PSEUDO, hasard: hasardFixe(7) });
            const ids = (s) => Object.values(s.document.groupes).flatMap((x) => x[T + '_groupeEtudiants']).map((e) => e.da + ' ' + e.surnom).join('|');
            expect(ids(a)).toBe(ids(b));
        });

        it('identifiants et surnoms sont uniques dans le fichier, et le surnom ne garde pas les initiales', () => {
            const s = construire(api);
            const eleves = Object.values(s.document.groupes).flatMap((x) => x[T + '_groupeEtudiants']);
            expect(new Set(eleves.map((e) => e.da)).size).toBe(3);
            expect(new Set(eleves.map((e) => e.surnom)).size).toBe(3);
            eleves.forEach((e) => {
                expect(e.da).toMatch(/^E-[A-Z]{8}$/);
                expect(e.surnom).toBe(e.prenom + ' ' + e.nom);
                // 24 déc. 2026 (décision de Grégoire) : un nombre de 10 à 99 suit le surnom, pour que « Loutre Patiente »
                // d'un fichier ne se confonde pas avec celle d'un autre. RUPTURE : sans le nombre, l'essai rougit.
                expect(e.surnom).toMatch(/^\p{L}+ \p{L}+ [1-9]\d$/u);
            });
            expect(s.document.metadata.anonymisation.version).toBe('1.2');   // ↻ 28 déc. 2026 : la carte d'alignement, les réglages de la pratique, les témoins de calcul
            const { animaux, qualites } = api.surnomsPossibles();
            expect(animaux.length * qualites.length).toBeGreaterThan(3000);
        });

        it('aucune table de correspondance : ni dans le document, ni dans le rapport, ni dans la session sérialisée', () => {
            const s = construire(api);
            const tout = JSON.stringify(s);
            expect(fuites(tout.replace(/"(avant|apres|mot)":"(?:[^"\\]|\\.)*"/g, ''))).toEqual([]);
            expect(Object.keys(s)).toEqual(['document', 'rapport']);
        });
    });

    describe('règle 5 : l\'ordre ne suit pas la liste de classe', () => {
        it('les fiches par élève sont rangées dans l\'ordre tiré, pas dans l\'ordre d\'origine', () => {
            // Cinquante élèves dans l'ordre alphabétique : la sortie ne doit pas garder cet ordre.
            const beaucoup = Array.from({ length: 50 }, (_, i) => ({ da: String(5000000 + i), prenom: 'Prénomfictif' + String.fromCharCode(65 + (i % 26)) + i, nom: 'Nomfictif' + i, groupe: '1' }));
            const l = lecture(1, beaucoup, { [T + '_evaluationsSauvegardees']: beaucoup.map((e, i) => ({ id: 'EV' + i, etudiantDA: e.da, productionId: 'P1', noteFinale: i, criteres: [] })) });
            const s = api.construire([l], { pseudonyme: PSEUDO });
            const g = Object.values(s.document.groupes)[0];
            const notes = g[T + '_evaluationsSauvegardees'].map((e) => e.noteFinale);
            expect(notes.slice().sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i));
            expect(notes).not.toEqual(Array.from({ length: 50 }, (_, i) => i));
            // Les listes d'un même groupe suivent le même ordre tiré.
            expect(g[T + '_evaluationsSauvegardees'].map((e) => e.etudiantDA)).toEqual(g[T + '_groupeEtudiants'].map((e) => e.da));
        });

        it('le numéro du groupe devient une lettre, l\'identifiant du groupe-cours un identifiant neutre', () => {
            const s = construire(api);
            const json = texte(s);
            expect(json).not.toContain('GC_1');
            expect(json).not.toContain('00001');
            expect(Object.keys(s.document.groupes).sort()).toEqual([T + '-601-101-grA', T + '-601-101-grB']);
            Object.values(s.document.groupes).forEach((g) => {
                expect(['A', 'B']).toContain(g.groupe);
                expect(g.uuid).toBeNull();
                expect(g[T + '_groupeEtudiants'].every((e) => e.groupe === g.groupe)).toBe(true);
                expect(g[T + '_groupesCours'][0].id).toMatch(/^GC-\d$/);
                expect(Object.keys(g).some((k) => /_snapshots_GC-\d$/.test(k))).toBe(true);
            });
        });
    });

    describe('règle 7 : les règles de l\'export recherche', () => {
        const evals = (s) => Object.values(s.document.groupes).flatMap((x) => x[T + '_evaluationsSauvegardees'] || []);

        it('une production non recevable part avec son statut et sans ses niveaux', () => {
            const ev = evals(construire(api)).find((e) => e.id === 'EV2');
            expect(ev.non_recevable).toBe('plagiat');
            expect(ev.criteres).toEqual([]);
            expect(ev.noteFinale).toBeNull();
            expect(ev.niveauFinal).toBeNull();
        });

        it('chaque évaluation dit si elle est diagnostique : true, false, ou null sans production', () => {
            const liste = evals(construire(api));
            expect(liste.find((e) => e.id === 'EV3').diagnostique).toBe(true);
            expect(liste.find((e) => e.id === 'EV5').diagnostique).toBe(false);
            expect(liste.find((e) => e.id === 'EV4').diagnostique).toBeNull();
        });

        it('ce qui porte le DA d\'une élève supprimée ne part pas', () => {
            const s = construire(api);
            expect(texte(s)).not.toContain('ORPHELINE_TEMOIN');
            expect(evals(s).map((e) => e.id)).not.toContain('EV_ORPHELINE');
            expect(s.rapport.comptes.fichesSansEleve).toBeGreaterThan(0);
        });

        it('les échelles gardent leurs deux seuils', () => {
            const e = construire(api).document.bibliotheques.echelles[0];
            expect([e.seuilSuffisance, e.seuilMaitrise]).toEqual(['D', 'M']);
        });
    });

    describe('règle 4 (suite) : la relecture des passages douteux', () => {
        it('dresse les trois sortes de passages, chacun avec son contexte', () => {
            const s = construire(api);
            const parMotif = (m) => s.rapport.passages.filter((p) => p.motif === m);
            expect(parMotif('minuscule').map((p) => p.mot)).toEqual(['rose']);
            expect(parMotif('minuscule')[0].choix).toBe('original');
            // « Rose » est aussi écrit en minuscules ailleurs : chaque remplacement de « Rose » est à relire.
            expect(parMotif('mot-courant').length).toBeGreaterThanOrEqual(3);
            expect(parMotif('mot-courant').every((p) => p.choix === 'remplace' && /rose/i.test(p.mot))).toBe(true);
            expect(parMotif('nom-possible').map((p) => p.mot)).toEqual(['Max']);
            const fleur = parMotif('minuscule')[0];
            expect(fleur.avant.endsWith('beau travail sur la ')).toBe(true);
            expect(fleur.apres.startsWith(' de Ronsard')).toBe(true);
        });

        it('appliquer la relecture refait les textes', () => {
            const s = construire(api);
            const titre = s.rapport.passages.find((p) => p.chemin === 'productions.titre');
            const max = s.rapport.passages.find((p) => p.motif === 'nom-possible');
            api.appliquerRelecture(s, { [titre.id]: 'original', [max.id]: 'masque' });
            // Le titre de la production (dans les deux groupes) : un seul remplacement pour « Rose Latulipe », puis le mot d'origine remis.
            expect(titre.mot).toBe('Rose Latulipe');
            const titres = Object.values(s.document.groupes).map((x) => x[T + '_productions'][0].titre);
            expect(titres.filter((x) => x === 'Analyse de « Rose Latulipe »')).toHaveLength(1);
            expect(titres.filter((x) => /^Analyse de « \p{L}+ \p{L}+ [1-9]\d »$/u.test(x) && !x.includes('Rose'))).toHaveLength(1);
            expect(texte(s)).toContain('Bonjour [retiré] aussi.');
            expect(() => api.appliquerRelecture(s, { inconnu: 'original' })).toThrow();
            expect(() => api.appliquerRelecture(s, { [max.id]: 'effacer' })).toThrow();
        });
    });

    describe('règle 8 : le sceau', () => {
        it('scelle un fichier propre, avec une empreinte que le lecteur des codex data vérifie', async () => {
            const s = construire(api);
            const doc = await api.sceller(s);
            expect(doc.metadata.anonymise).toBe(true);
            expect(doc.integrite.contenu_sha256).toMatch(/^[0-9a-f]{64}$/);
            // Le VRAI lecteur (js/codex-data.js) accepte le fichier et son empreinte.
            const win = { TailleFichier: { dire: () => '' } };
            new Function('window', 'document', readFileSync(path.join(racine, 'js/codex-data.js'), 'utf8'))(win, {});
            const json = JSON.stringify(doc, null, 2);
            const relu = await win.CodexData.chargerDepuisFichier({ size: json.length, text: async () => json });
            expect((await win.CodexData.verifierIntegrite(relu)).valide).toBe(true);
            expect(fuites(json.replace(/Rose Latulipe/g, ''))).toEqual([]);
        });

        it('un nom laissé EXPRÈS à la relecture ne bloque pas le sceau', async () => {
            const s = construire(api);
            const titre = s.rapport.passages.find((p) => p.chemin === 'productions.titre');
            api.appliquerRelecture(s, { [titre.id]: 'original' });
            expect(api.controler(s)).toEqual({ das: 0, noms: [] });
            await expect(api.sceller(s)).resolves.toBeTruthy();
        });

        it('refuse de sceller s\'il reste un DA', async () => {
            const s = construire(api);
            Object.values(s.document.groupes)[0].ajoutFautif = 'copie_' + MARC + '.pdf';
            await expect(api.sceller(s)).rejects.toMatchObject({ code: 'fuite' });
            expect(s.document.integrite).toBeUndefined();
        });

        it('refuse de sceller s\'il reste un nom que la relecture n\'a pas laissé', async () => {
            const s = construire(api);
            Object.values(s.document.groupes)[0].ajoutFautif = 'Vu avec Tremblay.';
            expect(api.controler(s).noms).toEqual([{ terme: 'tremblay', fois: 1 }]);
            await expect(api.sceller(s)).rejects.toMatchObject({ code: 'fuite' });
        });

        it('TÉMOIN : sans le contrôle, un fichier qui porte un DA serait scellé', async () => {
            const mute = monter((src) => src.replace('if (bilan.das > 0 || bilan.noms.length > 0) {', 'if (false) {'));
            const s = construire(mute);
            Object.values(s.document.groupes)[0].ajoutFautif = MARC;
            await expect(mute.sceller(s)).resolves.toBeTruthy();
        });
    });

    describe('le pseudonyme et les résultats', () => {
        it('refuse un pseudonyme absent, ou qui porte un nom connu', () => {
            expect(() => api.construire(lectures(), {})).toThrow();
            let erreur = null;
            try { api.construire(lectures(), { pseudonyme: 'Prof Bergeron' }); } catch (e) { erreur = e; }
            expect(erreur && erreur.code).toBe('pseudonyme-identifiant');
        });

        it('les résultats finals fournis par l\'appelant partent par identifiant', () => {
            const ls = lectures();
            const s = api.construire(ls, { pseudonyme: PSEUDO, resultats: { [ls[1].dossier]: { [MARC]: { note: 90.4, statut: 'finale' }, [SUPPRIMEE]: { note: 12 } } } });
            const g = Object.values(s.document.groupes).find((x) => x[T + '_resultatsFinaux']);
            const cles = Object.keys(g[T + '_resultatsFinaux']);
            expect(cles).toHaveLength(1);
            expect(g[T + '_resultatsFinaux'][cles[0]]).toEqual({ note: 90.4, statut: 'finale' });
            expect(cles[0]).toBe(g[T + '_groupeEtudiants'][0].da);
        });

        it('refuse de construire sans les règles de l\'export', () => {
            const win = {};
            new Function('window', SOURCE)(win);
            expect(() => win.CodexDataAnonyme.construire(lectures(), { pseudonyme: PSEUDO })).toThrow(/Règles de l'export absentes/);
        });
    });
});

// =====================================================================
// 24 déc. 2026 — LES MOTS DES TAMPONS ET DES CODES PARTENT AVEC LES ANNOTATIONS
// =====================================================================
// Décision de Grégoire (9 h 19) : « les annotations, les codes et les tampons marqués par l'enseignant. Pas
// nécessairement les dessins, mais au moins le texte qui y correspond. » Le moteur demande ces mots à deux
// lecteurs (ici des doubles ; dans l'application, `travauxOutils.figerTamponsDeLaCopie` et `codesAnnotation.code`).
describe('24 déc. 2026 : les annotations partent avec les mots de leurs tampons et de leurs codes', () => {
    const api = monter();
    const GRILLES = [
        { id: 'G1', nom: 'Grille A', criteres: [] },
        { id: 'G2', nom: 'Grille B', criteres: [] }
    ];

    /** Une copie d'Éloïse : un texte, un tampon à soi, un tampon de jeton, deux codes, un trait et une forme libre. */
    function lecturesAnnotees(extraFichier) {
        const ls = lectures();
        const d = ls[0].donnees;
        d[T + '_grillesTemplates'] = GRILLES;
        d[T + '_productions'][0].grilleId = 'G1';
        d[T + '_evaluationsSauvegardees'] = (d[T + '_evaluationsSauvegardees'] || []).concat([
            { id: 'EVANN', etudiantDA: ELOISE, etudiantNom: 'Éloïse Tremblay', productionId: 'P1', grilleId: 'G2', noteFinale: 80, criteres: [] }
        ]);
        d[T + '_fichiersTravaux'] = d[T + '_fichiersTravaux'].map((f) => (f.id === 'F_' + ELOISE ? Object.assign({}, f, extraFichier || {}) : f));
        d[T + '_annotationsTravaux'] = [{
            id: 'ANN_1', fichierId: 'F_' + ELOISE, etudiantDA: ELOISE, productionId: 'P1',
            pages: {
                0: {
                    strokes: [{ points: [[0.1, 0.2], [0.3, 0.4]] }],
                    shapes: [
                        { id: 'S1', type: 'errfr_3', x: 0.11, y: 0.22 },
                        { id: 'S2', type: 'rectangle', x: 0.5, y: 0.5, width: 0.1, height: 0.1 },
                        { id: 'S3', type: 'errfr_7', x: 0.33, y: 0.44 }
                    ],
                    textAnnotations: [{ id: 'TXT_1', x: 0.1, y: 0.2, text: 'Bien vu !' }],
                    stickers: [
                        { id: 'STK_1', autocollantId: 'TAMPON_OK', x: 0.5, y: 0.5, width: 0.04, height: 0.04, tint: '#00ff00' },
                        { id: 'STK_2', autocollantId: 'jeton-delai', texteTampon: 'Délai accordé', jetonType: 'delai' }
                    ]
                }
            }
        }];
        return ls;
    }

    /** Les deux lecteurs, en doubles : ils notent ce qu'on leur demande. */
    function lecteurs(journal) {
        return {
            tampons: (annotation, fige) => {
                journal.push(['tampons', annotation.id, fige ? 'fige' : 'moment']);
                if (fige) return fige.tampons;
                return { TAMPON_OK: { nom: 'Repérage', phrase: 'Tu repères bien les procédés, Éloïse.', categorie: 'analyse', nomCategorie: 'Analyse de Camille', image: 'data:image/png;base64,DESSIN_TEMOIN', teinte: '#00ff00' } };
            },
            code: (grille, id) => {
                journal.push(['code', grille ? grille.id : null, id]);
                return id === 'errfr_3'
                    ? { id, numero: '3', nom: 'Accord', retroaction: 'Revois l\'accord du participe, comme Tremblay l\'a fait.', couleur: '#ff0000', poids: 2 }
                    : { id, numero: '7', nom: 'Code 7', retroaction: '', inconnu: true };
            }
        };
    }

    function page(options, extraFichier) {
        const journal = [];
        const s = api.construire(lecturesAnnotees(extraFichier), Object.assign({ pseudonyme: PSEUDO, annotations: lecteurs(journal) }, options || {}));
        const annotations = Object.values(s.document.groupes).flatMap((x) => x[T + '_annotationsTravaux'] || []);
        return { s, journal, annotations, page: annotations[0].pages['0'] };
    }

    it('⭐ un tampon part avec son nom, sa phrase et le nom de sa catégorie ; ni dessin, ni teinte, ni position', () => {
        const { page: p } = page();
        expect(Object.keys(p.tampons[0]).sort()).toEqual(['autocollantId', 'categorie', 'nom', 'phrase']);
        expect(p.tampons[0]).toMatchObject({ autocollantId: 'TAMPON_OK', nom: 'Repérage' });
        expect(p.tampons[0].phrase).toMatch(/^Tu repères bien les procédés, \p{L}+ \p{L}+( \d\d)?\.$/u);   // le surnom, avec ou sans son nombre (PR 261)
        // Le tampon de jeton garde son texte, comme avant ; le lecteur n'a rien pour lui.
        expect(p.tampons[1]).toEqual({ autocollantId: 'jeton-delai', texteTampon: 'Délai accordé', jetonType: 'delai' });
    });

    it('⭐ un code posé part avec son numéro, son nom et sa rétroaction, dans l\'ordre de la copie ; une forme libre ne part pas', () => {
        const { page: p } = page();
        expect(p.codes.map((c) => c.id)).toEqual(['errfr_3', 'errfr_7']);
        expect(Object.keys(p.codes[0]).sort()).toEqual(['id', 'nom', 'numero', 'retroaction']);
        expect(p.codes[0]).toMatchObject({ numero: '3', nom: 'Accord' });
        // Une rétroaction vide ne part pas en champ vide.
        expect(p.codes[1]).toEqual({ id: 'errfr_7', numero: '7', nom: 'Code 7' });
        expect(JSON.stringify(p)).not.toContain('rectangle');
    });

    it('⭐ les mots de l\'enseignant·e passent par le nettoyage des noms : ni prénom ni nom d\'élève, ni nom de l\'enseignante', () => {
        const { s, page: p } = page();
        expect(fuites(texte(s))).toEqual([]);
        expect(p.codes[0].retroaction).not.toContain('Tremblay');
        expect(p.tampons[0].categorie).not.toContain('Camille');
        expect(p.tampons[0].categorie).toContain(PSEUDO);
    });

    it('rien du dessin ne part : ni tracé, ni image, ni couleur, ni coordonnée, ni identifiant du fichier', () => {
        const { annotations } = page();
        const json = JSON.stringify(annotations);
        ['DESSIN_TEMOIN', 'strokes', 'points', '#00ff00', '#ff0000', 'tint', 'poids', '0.11', 'F_', 'STK_', 'TXT_', 'fichierId'].forEach((m) => expect(json, m).not.toContain(m));
    });

    it('⭐ la grille du code est celle de l\'ÉVALUATION de cette copie (G2), pas celle de la production (G1)', () => {
        const { journal } = page();
        expect(journal.filter((j) => j[0] === 'code')).toEqual([['code', 'G2', 'errfr_3'], ['code', 'G2', 'errfr_7']]);
    });

    it('sans évaluation de cette copie, la grille de la production ; sans rien, `null` (le code se lit en repli)', () => {
        const journal = [];
        const ls = lecturesAnnotees();
        ls[0].donnees[T + '_evaluationsSauvegardees'] = ls[0].donnees[T + '_evaluationsSauvegardees'].filter((e) => e.id !== 'EVANN' && !(e.etudiantDA === ELOISE && e.productionId === 'P1'));
        api.construire(ls, { pseudonyme: PSEUDO, annotations: lecteurs(journal) });
        expect(journal.filter((j) => j[0] === 'code')[0]).toEqual(['code', 'G1', 'errfr_3']);

        const journal2 = [];
        const ls2 = lecturesAnnotees();
        ls2[0].donnees[T + '_evaluationsSauvegardees'] = [];
        ls2[0].donnees[T + '_productions'][0].grilleId = '';
        api.construire(ls2, { pseudonyme: PSEUDO, annotations: lecteurs(journal2) });
        expect(journal2.filter((j) => j[0] === 'code')[0]).toEqual(['code', null, 'errfr_3']);
    });

    it('⭐ une copie exportée : le FIGÉ de la copie est passé au lecteur, et ses mots partent (ce que l\'élève a reçu)', () => {
        const fige = { date: '2031-12-01', tampons: { TAMPON_OK: { nom: 'Repérage (figé)', phrase: 'Phrase reçue par l\'élève.', nomCategorie: 'Analyse', image: 'analyse/hoc.svg' } } };
        const { journal, page: p } = page(null, { tamponsFiges: fige });
        expect(journal.filter((j) => j[0] === 'tampons')).toEqual([['tampons', 'ANN_1', 'fige']]);
        expect(p.tampons[0]).toEqual({ autocollantId: 'TAMPON_OK', nom: 'Repérage (figé)', phrase: 'Phrase reçue par l\'élève.', categorie: 'Analyse' });
    });

    it('sans lecteur (ni passé, ni dans l\'application) : les identifiants partent seuls, rien ne casse', () => {
        const s = api.construire(lecturesAnnotees(), { pseudonyme: PSEUDO });
        const p = Object.values(s.document.groupes).flatMap((x) => x[T + '_annotationsTravaux'] || [])[0].pages['0'];
        expect(p.tampons[0]).toEqual({ autocollantId: 'TAMPON_OK' });
        expect(p.codes).toEqual([{ id: 'errfr_3' }, { id: 'errfr_7' }]);
    });

    it('dans l\'application, les lecteurs sont ceux de `travauxOutils` et de `codesAnnotation`', () => {
        const win = {
            evaluationNonRecevable: () => false,
            ProductionDiagnostique: { estDiagnostique: () => false },
            travauxOutils: { figerTamponsDeLaCopie: () => ({ date: 'x', tampons: { TAMPON_OK: { nom: 'Du vrai lecteur', phrase: '' } } }) },
            codesAnnotation: { code: (grille, id) => ({ numero: '3', nom: 'Du vrai lecteur de codes', retroaction: '' }) }
        };
        new Function('window', SOURCE)(win);
        const s = win.CodexDataAnonyme.construire(lecturesAnnotees(), { pseudonyme: PSEUDO });
        const p = Object.values(s.document.groupes).flatMap((x) => x[T + '_annotationsTravaux'] || [])[0].pages['0'];
        expect(p.tampons[0]).toEqual({ autocollantId: 'TAMPON_OK', nom: 'Du vrai lecteur' });
        expect(p.codes[0].nom).toBe('Du vrai lecteur de codes');
    });

    it('la garde finale relit aussi ces mots : un nom laissé dans une rétroaction de code empêche de sceller', async () => {
        const s = page().s;
        const g = Object.values(s.document.groupes).find((x) => x[T + '_annotationsTravaux']);
        g[T + '_annotationsTravaux'][0].pages['0'].codes[0].retroaction = 'Comme Tremblay.';
        await expect(api.sceller(s)).rejects.toMatchObject({ code: 'fuite' });
    });

    describe('contre-épreuves', () => {
        it('TÉMOIN — sans le nettoyage, le nom d\'une élève reste dans la rétroaction d\'un code', () => {
            const mute = monter((src) => src.replace("if (typeof texte === 'string' && texte.trim() !== '') objet[champ] = _nettoyerChaine(texte, ctx, ici, objet, champ);", "if (typeof texte === 'string' && texte.trim() !== '') objet[champ] = texte;"));
            const s = mute.construire(lecturesAnnotees(), { pseudonyme: PSEUDO, annotations: lecteurs([]) });
            expect(fuites(texte(s))).toContain('Tremblay');
        });

        it('TÉMOIN — si toute forme partait, la forme libre serait dans les codes', () => {
            const mute = monter((src) => src.replace("f.type.indexOf(PREFIXE_CODE) !== 0) return;", "false) return;"));
            const s = mute.construire(lecturesAnnotees(), { pseudonyme: PSEUDO, annotations: lecteurs([]) });
            expect(JSON.stringify(s.document)).toContain('rectangle');
        });

        it('TÉMOIN — si le figé n\'était pas passé, le lecteur lirait les réglages du moment', () => {
            const mute = monter((src) => src.replace('ctx.lecteurs.tampons(a, copie ? copie.tamponsFiges : null)', 'ctx.lecteurs.tampons(a, null)'));
            const journal = [];
            mute.construire(lecturesAnnotees({ tamponsFiges: { date: 'x', tampons: {} } }), { pseudonyme: PSEUDO, annotations: lecteurs(journal) });
            expect(journal.filter((j) => j[0] === 'tampons')).toEqual([['tampons', 'ANN_1', 'moment']]);
        });

        it('TÉMOIN — si la grille de la production primait, le code serait lu sous G1', () => {
            const mute = monter((src) => src.replace("if (!grilleId) grilleId = (_ficheParId(d[g.prefixe + 'productions'], a.productionId) || {}).grilleId || '';", "grilleId = (_ficheParId(d[g.prefixe + 'productions'], a.productionId) || {}).grilleId || '';"));
            const journal = [];
            mute.construire(lecturesAnnotees(), { pseudonyme: PSEUDO, annotations: lecteurs(journal) });
            expect(journal.filter((j) => j[0] === 'code')[0]).toEqual(['code', 'G1', 'errfr_3']);
        });
    });
});

// =====================================================================
// 24 déc. 2026 — LA MÉMOIRE DE LA PRATIQUE : fiche du cours, palette de tampons, liste des codes, seuils
// =====================================================================
// Principe confirmé par Grégoire (9 h 22) : on retire ce qui désigne une personne, on garde ce qui retrace la
// pratique, configurations et paramètres compris.
describe('24 déc. 2026 : la fiche du cours et les réglages communs partent dans les bibliothèques', () => {
    const api = monter();
    const COURS = [
        { id: 'C1', nature: 'cours', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature', discipline: 'Français', numeroCompetence: '4EF0',
            competence: 'Analyser des textes littéraires', elementsCompetence: 'Reconnaître le propos', heuresContact: 60, ponderation: '2-2-3',
            enseignant: 'Camille Bergeron', session: 'A', trimestreId: 'a2031', local: 'LOCAL_TEMOIN', pratiqueId: 'PR1' },
        { id: 'C9', codeCours: '601-103-MQ', nomCours: 'COURS_D_UN_AUTRE_TRIMESTRE' }
    ];
    const REGLAGES = {
        tampons: [
            { id: 'TAMPON_OK', nom: 'Repérage', phrase: 'Tu repères bien, Rose.', categorie: 'Analyse de Camille', image: 'DESSIN_TEMOIN', teinte: '#00ff00' },
            { id: 'TAMPON_JAMAIS_POSE', nom: 'Rupture', phrase: '', categorie: 'Analyse' }
        ],
        codes: [{ id: 'errfr_1', numero: '1', nom: 'Syntaxe', retroaction: 'Revois la phrase.', couleur: '#ff0000', poids: 1 }],
        seuilsInterpretation: { interpretation: { excellent: 0.85, bon: 0.8, acceptable: 0.7 }, note: 'Seuils de Camille Bergeron' }
    };

    function avecCours() {
        const ls = lectures();
        ls.forEach((l) => { l.donnees.cours = COURS; });
        return ls;
    }
    const biblio = (options) => api.construire(avecCours(), Object.assign({ pseudonyme: PSEUDO }, options || {}));

    it('⭐ la fiche du cours de ces groupes part avec ses champs ministériels ; ni enseignant·e, ni local, ni un cours d\'ailleurs', () => {
        const s = biblio();
        const cours = s.document.bibliotheques.cours;
        expect(cours).toHaveLength(1);
        expect(cours[0]).toEqual({ id: 'C1', nature: 'cours', codeCours: '601-101-MQ', nomCours: 'Écriture et littérature', discipline: 'Français',
            numeroCompetence: '4EF0', competence: 'Analyser des textes littéraires', elementsCompetence: 'Reconnaître le propos', heuresContact: 60, ponderation: '2-2-3' });
        const json = texte(s);
        ['LOCAL_TEMOIN', 'COURS_D_UN_AUTRE_TRIMESTRE'].forEach((m) => expect(json, m).not.toContain(m));
        expect(fuites(json)).toEqual([]);
    });

    it('⭐ la palette de tampons part au complet (un tampon jamais posé aussi), sans dessin ni teinte, les noms nettoyés', () => {
        const s = biblio({ reglages: REGLAGES });
        const tampons = s.document.bibliotheques.tampons;
        expect(tampons.map((t) => t.id)).toEqual(['TAMPON_OK', 'TAMPON_JAMAIS_POSE']);
        expect(Object.keys(tampons[0]).sort()).toEqual(['categorie', 'id', 'nom', 'phrase']);
        expect(tampons[0].phrase).not.toContain('Rose');
        expect(tampons[0].categorie).toContain(PSEUDO);
        const json = texte(s);
        ['DESSIN_TEMOIN', '#00ff00'].forEach((m) => expect(json, m).not.toContain(m));
        expect(fuites(json)).toEqual([]);
    });

    it('la liste des codes et les seuils d\'interprétation partent ; couleur et poids des codes non', () => {
        const b = biblio({ reglages: REGLAGES }).document.bibliotheques;
        expect(b.codes).toEqual([{ id: 'errfr_1', numero: '1', nom: 'Syntaxe', retroaction: 'Revois la phrase.' }]);
        expect(b.seuilsInterpretation.interpretation).toEqual({ excellent: 0.85, bon: 0.8, acceptable: 0.7 });
        expect(b.seuilsInterpretation.note).toBe('Seuils de ' + PSEUDO);
    });

    it('sans réglages passés : ni tampons, ni codes, ni seuils dans le fichier (rien d\'inventé)', () => {
        const b = biblio().document.bibliotheques;
        expect(b.tampons).toBeUndefined();
        expect(b.codes).toBeUndefined();
        expect(b.seuilsInterpretation).toBeUndefined();
    });

    it('la garde finale relit ces réglages : un nom remis dans la phrase d\'un tampon empêche de sceller', async () => {
        const s = biblio({ reglages: REGLAGES });
        s.document.bibliotheques.tampons[1].phrase = 'Comme Tremblay.';
        await expect(api.sceller(s)).rejects.toMatchObject({ code: 'fuite' });
    });

    it('TÉMOIN — si la fiche du cours partait entière, le nom de l\'enseignante et le local y seraient', () => {
        const mute = monter((src) => src.replace("biblio.cours = _appliquer(LISTE(FICHE_COURS),", "biblio.cours = _appliquer(V,"));
        expect(texte(mute.construire(avecCours(), { pseudonyme: PSEUDO }))).toContain('LOCAL_TEMOIN');
    });

    it('TÉMOIN — si toute la bibliothèque des cours partait, le cours d\'un autre trimestre y serait', () => {
        const mute = monter((src) => src.replace("return Object.keys(voulus).sort().filter(function(id) { return !!fiches[id]; })", "return Object.keys(fiches).sort()"));
        expect(texte(mute.construire(avecCours(), { pseudonyme: PSEUDO }))).toContain('COURS_D_UN_AUTRE_TRIMESTRE');
    });

    it('TÉMOIN — si un tampon partait entier, son dessin y serait', () => {
        const mute = monter((src) => src.replace("biblio.tampons = _appliquer(LISTE(FICHE_TAMPON),", "biblio.tampons = _appliquer(V,"));
        expect(texte(mute.construire(avecCours(), { pseudonyme: PSEUDO, reglages: REGLAGES }))).toContain('DESSIN_TEMOIN');
    });
});

// =====================================================================
// 25 déc. 2026 — LES NOMS DE TIERS (décision de Grégoire, 12 h 23)
// =====================================================================
// Mesuré le 25 déc. : « Mon ami Zacharie Ouellet » dans un commentaire d'élève partait tel quel, sans relecture.
// Zacharie n'est ni élève du trimestre ni enseignant : aucune liste ne le connaît.
describe('25 déc. 2026 : une suite « Prénom Nom » inconnue est proposée à la relecture, dans l\'appréciation et « Ce que je retiens »', () => {
    const api = monter();
    const CLE_APPRECIATION = T + '_appreciationEnseignement_gc_GC_1';
    const CLE_PORTRAIT = T + '_portraitGroupe_gc_GC_1';

    function avecTextes(commentaires, retenu) {
        const ls = lectures();
        ls[0].donnees[CLE_APPRECIATION] = {
            version: 1, groupeCoursId: 'GC_1', dateImport: '2031-12-19', nbBulletins: 20, nbBulletinsSansAvis: 0,
            echelle: [{ valeur: 4, libelle: 'Tout à fait d\'accord', sens: 'accord' }],
            sections: [{ id: 's1', titre: 'Le cours', questions: [{ numero: 1, texte: 'Les consignes sont claires.', comptes: { 4: 12 }, nbSansReponse: 1 }] }],
            commentaires: { question: 'Commentaires', textes: commentaires, nbRecus: commentaires.length, nbEcartes: 0 }
        };
        if (retenu) ls[0].donnees[CLE_PORTRAIT] = { version: 1, retenu, dateModification: '2031-12-20' };
        return ls;
    }
    const tiers = (session) => session.rapport.passages.filter((p) => p.motif === 'tiers-possible');
    const sortie = (session, famille) => {
        const g = Object.values(session.document.groupes).find((x) => Object.keys(x).some((k) => k.includes(famille)));
        return g[Object.keys(g).find((k) => k.includes(famille))];
    };

    it('⭐ « Mon ami Zacharie Ouellet » est proposé à la relecture, en entier, et laissé tel quel tant que rien n\'est choisi', () => {
        const s = api.construire(avecTextes(['Mon ami Zacharie Ouellet a aimé le cours.']), { pseudonyme: PSEUDO });
        const p = tiers(s);
        expect(p.map((x) => [x.mot, x.choix, x.propose, x.chemin])).toEqual([['Zacharie Ouellet', 'original', null, 'appreciationEnseignement_gc_….commentaires']]);
        expect(sortie(s, 'appreciationEnseignement').commentaires.textes[0]).toBe('Mon ami Zacharie Ouellet a aimé le cours.');
    });

    it('⭐ « Retirer le mot » à la relecture : le nom du tiers quitte le fichier', () => {
        const s = api.construire(avecTextes(['Mon ami Zacharie Ouellet a aimé le cours.']), { pseudonyme: PSEUDO });
        api.appliquerRelecture(s, { [tiers(s)[0].id]: 'masque' });
        const texteNet = sortie(s, 'appreciationEnseignement').commentaires.textes[0];
        expect(texteNet).not.toContain('Zacharie');
        expect(texteNet).not.toContain('Ouellet');
        expect(texteNet).toContain('a aimé le cours.');
    });

    it('« Ce que je retiens de ce groupe » : même règle', () => {
        const s = api.construire(avecTextes([], 'Groupe attachant. Zacharie Ouellet (auditeur libre) a porté les discussions.'), { pseudonyme: PSEUDO });
        expect(tiers(s).map((x) => [x.mot, x.chemin])).toEqual([['Zacharie Ouellet', 'portraitGroupe_gc_….retenu']]);
    });

    it('une salutation en tête n\'entre pas dans le nom ; un prénom seul après une salutation reste « nom-possible »', () => {
        const s = api.construire(avecTextes(['Merci Zacharie Ouellet pour l\'aide.', 'Bonjour Zacharie.']), { pseudonyme: PSEUDO });
        expect(tiers(s).map((x) => x.mot)).toEqual(['Zacharie Ouellet']);
        expect(s.rapport.passages.filter((p) => p.motif === 'nom-possible').map((p) => p.mot)).toContain('Zacharie');
    });

    it('un élève du trimestre ou l\'enseignante, déjà reconnus, ne sont pas proposés une deuxième fois', () => {
        const s = api.construire(avecTextes(['Éloïse Tremblay parlait trop.', 'Camille Bergeron explique bien.']), { pseudonyme: PSEUDO });
        expect(tiers(s)).toEqual([]);
        const textes = sortie(s, 'appreciationEnseignement').commentaires.textes;
        expect(textes.join(' ')).not.toMatch(/Tremblay|Bergeron/);
    });

    it('le coût dit à Grégoire : un auteur (« Gabrielle Roy ») est proposé lui aussi, et reste si on ne touche à rien', () => {
        const s = api.construire(avecTextes(['On a lu Gabrielle Ferron en classe.']), { pseudonyme: PSEUDO });
        expect(tiers(s).map((x) => x.mot)).toEqual(['Gabrielle Ferron']);
        expect(sortie(s, 'appreciationEnseignement').commentaires.textes[0]).toContain('Gabrielle Ferron');
    });

    it('ailleurs (une rétroaction), rien ne change : la règle ne vaut que pour ces deux textes', () => {
        const s = api.construire(lectures(), { pseudonyme: PSEUDO });
        expect(tiers(s)).toEqual([]);
    });

    it('TÉMOIN — sans la marque `tiers` sur l\'appréciation, « Zacharie Ouellet » part sans être relu', () => {
        const mute = monter((src) => src.replace("{ nom: 'appreciationEnseignement_gc_', prefixe: true, tiers: true,", "{ nom: 'appreciationEnseignement_gc_', prefixe: true,"));
        const s = mute.construire(avecTextes(['Mon ami Zacharie Ouellet a aimé le cours.']), { pseudonyme: PSEUDO });
        expect(s.rapport.passages.filter((p) => p.motif === 'tiers-possible')).toEqual([]);
        expect(JSON.stringify(s.document)).toContain('Zacharie Ouellet');
    });

    const ailleurs = (session) => session.rapport.passages.filter((p) => p.motif === 'tiers-possible' && !/appreciation|portraitGroupe/.test(p.chemin));

    it('TÉMOIN — si la marque valait pour toutes les règles, le reste du fichier serait relu aussi', () => {
        const mute = monter((src) => src.replace('ctx.tiers = regle.tiers === true;', 'ctx.tiers = true;'));
        expect(ailleurs(mute.construire(lectures(), { pseudonyme: PSEUDO })).length).toBeGreaterThan(0);
    });
});

// =====================================================================
// 28 déc. 2026 — TABLEAU BLANC, LOT B : RIEN D'UN TABLEAU NE PART
// =====================================================================
// Le nom d'un tableau est du texte libre ; son contenu, de l'écriture à la main qu'aucune machine ne relit. Ni l'un ni
// l'autre ne quitte l'appareil dans le fichier anonymisé, et le rapport dit pourquoi (CLES_LAISSEES, PREFIXES_LAISSES).
describe('28 déc. 2026 : les tableaux du tableau blanc ne partent pas dans le fichier anonymisé', () => {
    const api = monter();
    const LISTE = T + '_tableauxBlancs';
    const CONTENU = T + '_tableauBlanc_TB_TEMOIN';

    function avecUnTableau() {
        const ls = lectures();
        ls[0].donnees[LISTE] = [{ id: 'TB_TEMOIN', nom: 'NOM_DE_TABLEAU_TEMOIN Éloïse Tremblay', fond: 'ligne', groupeCoursId: 'GC_1', dateCreation: '2031-10-01T12:00:00Z', dateModification: '2031-10-01T12:00:00Z' }];
        ls[0].donnees[CONTENU] = { version: 1, objets: [{ id: 'OBJET_DE_TABLEAU_TEMOIN', k: 'trait', o: 'stylo', c: '#abc123', e: 2, p: [1, 2, 0, 3, 4, 0] }] };
        return ls;
    }

    it('⭐ ni le nom d\'un tableau, ni son contenu, ni son identifiant ne sont dans le fichier', () => {
        const s = api.construire(avecUnTableau(), { pseudonyme: PSEUDO });
        const json = texte(s);
        ['NOM_DE_TABLEAU_TEMOIN', 'OBJET_DE_TABLEAU_TEMOIN', 'TB_TEMOIN', '#abc123', 'groupeCoursId":"GC_1","dateCreation'].forEach((t) => expect(json, t).not.toContain(t));
    });

    it('le rapport nomme les deux clés laissées, avec leur motif (aucune n\'est « inconnue »)', () => {
        const s = api.construire(avecUnTableau(), { pseudonyme: PSEUDO });
        const dites = s.rapport.clesEcartees.filter((c) => /tableau/i.test(c.cle));
        // Le contenu est dit d'une ligne pour tous les tableaux, sans identifiant.
        expect(dites.map((c) => c.cle).sort()).toEqual(['tableauBlanc_\u2026', 'tableauxBlancs']);
        dites.forEach((c) => {
            expect(c.motif).not.toBe('clé inconnue de la liste blanche');
            expect(c.motif).toContain('ne part');
        });
    });
});

// Lot C2-a (28 déc. 2026) — la bibliothèque de tableaux modèles : trois clés GLOBALES, que le fichier anonymisé laisse
// sur l'appareil pour la même raison (un nom libre, de l'écriture à la main, des images).
describe('28 déc. 2026 : les tableaux modèles de la bibliothèque ne partent pas dans le fichier anonymisé', () => {
    const api = monter();

    function avecUnModele() {
        const ls = lectures();
        ls[0].donnees.bibliothequeTableaux = [{ id: 'TM_TEMOIN', nom: 'NOM_DE_MODELE_TEMOIN Éloïse Tremblay', fond: 'uni', images: ['TI_MODELE_TEMOIN'], vue: 'TV_MODELE_TEMOIN', source: 'personnel' }];
        ls[0].donnees.bibliothequeTableau_TM_TEMOIN = { version: 1, objets: [{ id: 'OBJET_DE_MODELE_TEMOIN', k: 'trait', o: 'stylo', c: '#abc124', e: 2, p: [1, 2, 0, 3, 4, 0] }] };
        ls[0].donnees.imagesTableauxBibliotheque = [{ id: 'TI_MODELE_TEMOIN', nomFichier: 'TI_MODELE_TEMOIN.jpg' }, { id: 'TV_MODELE_TEMOIN', nomFichier: 'TV_MODELE_TEMOIN.jpg' }];
        return ls;
    }

    it('⭐ ni le nom d\'un modèle, ni son contenu, ni ses images, ni sa petite vue ne sont dans le fichier', () => {
        const json = texte(api.construire(avecUnModele(), { pseudonyme: PSEUDO }));
        ['NOM_DE_MODELE_TEMOIN', 'OBJET_DE_MODELE_TEMOIN', 'TM_TEMOIN', 'TI_MODELE_TEMOIN', 'TV_MODELE_TEMOIN', '#abc124'].forEach((t) => expect(json, t).not.toContain(t));
    });

    it('le rapport nomme les trois clés laissées, avec leur motif (aucune n\'est « inconnue »)', () => {
        const s = api.construire(avecUnModele(), { pseudonyme: PSEUDO });
        const dites = s.rapport.clesEcartees.filter((c) => /ibliotheque/.test(c.cle) && /ableau/.test(c.cle));
        expect(dites.map((c) => c.cle).sort()).toEqual(['bibliothequeTableau_\u2026', 'bibliothequeTableaux', 'imagesTableauxBibliotheque']);
        dites.forEach((c) => {
            expect(c.motif).not.toBe('clé inconnue de la liste blanche');
            expect(c.motif).toContain('ne part');
        });
    });
});

// Lot E2-a (31 déc. 2026) — les signes de l'enseignant·e : trois clés GLOBALES que le fichier anonymisé laisse sur
// l'appareil (un nom libre, du texte, de l'écriture à la main).
describe('31 déc. 2026 : les signes du tableau blanc ne partent pas dans le fichier anonymisé', () => {
    const api = monter();

    function avecDesSignes() {
        const ls = lectures();
        const signe = { id: 'SG_TEMOIN', k: 'signe', nom: 'NOM_DE_SIGNE_TEMOIN', x: 0, y: 0, a: 0, s: 1, m: 1, pieces: [{ id: 'PIECE_TEMOIN', t: 'texte', txt: 'TEXTE_DE_SIGNE_TEMOIN Éloïse Tremblay', z: 16, c: '#abc125' }] };
        ls[0].donnees.signesTableauBlanc = [{ id: 'SG_TEMOIN', nom: 'NOM_DE_SIGNE_TEMOIN', categorie: 'CT_TEMOIN', signe, dateCreation: '2031-01-10T10:00:00Z' }];
        ls[0].donnees.signesReglages = { version: 1, collections: [{ id: 'CO_TEMOIN', nom: 'COLLECTION_TEMOIN' }], categories: [{ id: 'CT_TEMOIN', nom: 'CATEGORIE_TEMOIN', collection: 'CO_TEMOIN' }], cachees: [], retires: [] };
        ls[0].donnees.signesAtelier = { version: 1, objets: [Object.assign({}, signe, { id: 'OBJET_D_ATELIER_TEMOIN' })] };
        return ls;
    }

    it('⭐ ni un signe, ni une catégorie, ni la surface de l\'atelier ne sont dans le fichier', () => {
        const json = texte(api.construire(avecDesSignes(), { pseudonyme: PSEUDO }));
        ['NOM_DE_SIGNE_TEMOIN', 'TEXTE_DE_SIGNE_TEMOIN', 'PIECE_TEMOIN', 'SG_TEMOIN', 'COLLECTION_TEMOIN', 'CATEGORIE_TEMOIN', 'OBJET_D_ATELIER_TEMOIN', '#abc125'].forEach((t) => expect(json, t).not.toContain(t));
    });

    it('le rapport nomme les trois clés laissées, avec leur motif (aucune n\'est « inconnue »)', () => {
        const s = api.construire(avecDesSignes(), { pseudonyme: PSEUDO });
        const dites = s.rapport.clesEcartees.filter((c) => /^signes/.test(c.cle));
        expect(dites.map((c) => c.cle).sort()).toEqual(['signesAtelier', 'signesReglages', 'signesTableauBlanc']);
        dites.forEach((c) => {
            expect(c.motif).not.toBe('clé inconnue de la liste blanche');
            expect(c.motif).toContain('ne part');
        });
    });
});
