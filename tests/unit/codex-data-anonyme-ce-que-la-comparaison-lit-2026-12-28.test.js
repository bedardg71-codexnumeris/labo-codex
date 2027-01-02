import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// =====================================================================
// LE FICHIER ANONYMISÉ GARDE CE QUE LA COMPARAISON LIT (28 déc. 2026)
// =====================================================================
// Consigne : plans de travail/CONSIGNE-2026-12-28-fichier-anonymise-trois-ajouts.md (décisions de Grégoire, 11 h 41 à
// 11 h 43). La relecture d'une cohorte (js/pratiques/relecture-cohorte.js) nommait ce que le fichier laissait et que
// le calcul lit ; ce banc juge que cela part maintenant, et sous quelles protections :
//   A. les réglages de la pratique que le moteur lit, leurs textes nettoyés comme tout texte ;
//   B. les points bruts d'un critère analytique et les témoins de calcul d'une évaluation ; une production non
//      recevable part toujours sans ses niveaux, donc sans ses points ;
//   C. la carte d'alignement, sans sa fiche de licence (auteur, courriel, site), ses textes nettoyés ;
//   D. l'ensemble « criteres:<groupe-cours> » d'une inscription suit l'identifiant neutre du groupe-cours.
// Trimestre FICTIF a2031 ; tous les noms sont inventés. Chaque garde a sa contre-épreuve par mutation de la source.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SOURCE = readFileSync(path.join(racine, 'js/codex-data-anonyme.js'), 'utf8');

const T = 'a2031';
const ROSE = '2031001';
const ELOISE = '2031002';
const PSEUDO = 'Harfang du Nord';
const PERSONNES = [{ prenom: 'Camille', nom: 'Bergeron', role: 'enseignant' }];

const REGLAGES = {
    config: { type: 'sommative', note: 'Réglé par Camille Bergeron' },
    reglesSpeciales: { verrou: true },
    structure_evaluations: { obligatoires: 4 },
    systeme_reprises: { actif: true, max: 2 },
    gestion_criteres: { mode: 'tous' },
    seuils: { reussite: 60 },
    portfolio: { nombre: 3 },
    objectifs: [{ id: 'O1', nom: 'Lire' }],
    variante: 'verrou',
    nbEvaluationsPrevues: 6
};
const TEMOINS = { pointsAnalytiques: { CR1: 7.5 }, ponderationCouverte: 0, travailEnCours: true, verrouAReprendre: true, reconcilieParDoublon: true, sansGrille: true, acceptable: true, sortCopieNonRecevable: 'ecarter' };   // ↻ 1er janv. 2027 : `acceptable`, le jugement d'un résultat sans grille

function lectures() {
    return [{
        dossier: T + '-601-101-gr1',
        meta: { uuid: 'uuid-1', trimestre: T, cours: '601-101', groupe: '1', date_archive: '2031-12-20T10:00:00.000Z' },
        donnees: {
            [T + '_groupeEtudiants']: [
                { da: ROSE, prenom: 'Rose', nom: 'Latulipe-Gagnon', groupe: '00001', coursId: 'C1' },
                { da: ELOISE, prenom: 'Éloïse', nom: 'Tremblay', groupe: '00001', coursId: 'C1' }
            ],
            [T + '_groupesCours']: [{ id: 'GC_ORIGINE_1', coursId: 'C1', groupeNum: '00001', pratiqueId: 'PR1' }],
            [T + '_productions']: [{ id: 'P1', titre: 'Analyse', ponderation: 20 }],
            [T + '_pratiquesConfigurables']: [Object.assign({ id: 'PR1', nom: 'Pratique fictive', configuration: { type: 'sommative' }, champSecret: 'CHAMP_INCONNU_TEMOIN' }, REGLAGES)],
            [T + '_evaluationsSauvegardees']: [
                Object.assign({ id: 'EV1', etudiantDA: ELOISE, productionId: 'P1', noteFinale: 82, criteres: [{ critereId: 'CR1', niveauSelectionne: 'M' }] }, TEMOINS),
                Object.assign({ id: 'EV2', etudiantDA: ROSE, productionId: 'P1', noteFinale: 55, statutIntegrite: 'plagiat', criteres: [{ critereId: 'CR1', niveauSelectionne: 'I' }] }, TEMOINS)
            ],
            [T + '_inscriptionsCibles']: [
                { id: 'INS1', type: 'inscription', da: ELOISE, ensembleId: 'criteres:GC_ORIGINE_1', cibleId: 'CR1', niveau: 'M' },
                { id: 'INS2', type: 'inscription', da: ROSE, ensembleId: 'ENS_CIBLES_1', cibleId: 'CIB1', niveau: 'D' }
            ],
            [T + '_planification_mindmap']: {
                metadata_cc: { auteur_original: 'Camille Bergeron', email_auteur: 'camille.bergeron@exemple.test', site_auteur: 'https://exemple.test/camille' },
                index: { active: 'carte_1', cartes: [{ id: 'carte_1', nom: 'Carte du cours' }] },
                cartes: { carte_1: { noeuds: [
                    { id: 'n1', type: 'lecon', titre: 'Séance 1', description: 'Revoir avec Éloïse Tremblay', metadata: { objectifs: [{ id: 'o1', texte: 'Analyser un conte' }], objectifsServis: ['o1'] } }
                ], liens: {} } }
            }
        }
    }];
}

function monter(muter) {
    const code = muter ? muter(SOURCE) : SOURCE;
    if (muter && code === SOURCE) throw new Error('Témoin inerte : la mutation n\'a rien remplacé');
    const win = {
        VERSION_MAJEURE: 'banc',
        evaluationNonRecevable: (e) => !!e && (e.statutIntegrite === 'plagiat' || e.statutIntegrite === 'ia'),
        ProductionDiagnostique: { estDiagnostique: (p) => !!(p && p.diagnostique) }
    };
    new Function('window', code)(win);
    return win.CodexDataAnonyme;
}
const construire = (api) => api.construire(lectures(), { pseudonyme: PSEUDO, personnes: PERSONNES });
const groupe = (s) => Object.values(s.document.groupes)[0];
const api = monter();

describe('28 déc. 2026 : le fichier anonymisé garde ce que la comparaison lit', () => {
    it('A · les dix réglages de la pratique partent ; un nom connu dans un de leurs textes est remplacé ; un champ inconnu reste dehors', () => {
        const s = construire(api);
        const p = s.document.bibliotheques.pratiques[0];
        Object.keys(REGLAGES).filter((k) => k !== 'config').forEach((k) => expect(p[k], k).toEqual(REGLAGES[k]));
        expect(p.config.type).toBe('sommative');
        expect(JSON.stringify(p)).not.toContain('Bergeron');
        expect(p.champSecret).toBeUndefined();
        const ecartes = s.document.metadata.anonymisation.champs_ecartes;
        expect(ecartes).toContain('bibliotheques.pratiques.champSecret');
        Object.keys(REGLAGES).forEach((k) => expect(ecartes).not.toContain('bibliotheques.pratiques.' + k));
    });

    it('B · les points bruts et les témoins de calcul d\'une évaluation partent ; une non recevable part sans ses points', () => {
        const s = construire(api);
        const evals = groupe(s)[T + '_evaluationsSauvegardees'];
        const recevable = evals.find((e) => e.id === 'EV1');
        Object.keys(TEMOINS).forEach((k) => expect(recevable[k], k).toEqual(TEMOINS[k]));
        const plagiat = evals.find((e) => e.id === 'EV2');
        expect(plagiat.non_recevable).toBe('plagiat');
        expect(plagiat.noteFinale).toBeNull();
        expect(plagiat.criteres).toEqual([]);
        expect(plagiat.pointsAnalytiques).toBeUndefined();
        expect(plagiat.acceptable).toBeUndefined();   // 1er janv. 2027 : le jugement sans grille est un niveau, il ne part pas non plus
        // La règle que la copie porte pour elle-même part : c'est elle qui dit « 0 » ou « écartée » à la relecture.
        expect(plagiat.sortCopieNonRecevable).toBe('ecarter');
        expect(s.document.metadata.anonymisation.champs_ecartes.filter((c) => /evaluationsSauvegardees/.test(c))).toEqual([]);
    });

    it('C · la carte d\'alignement part sans sa fiche de licence, ses textes nettoyés', () => {
        const s = construire(api);
        const carte = groupe(s)[T + '_planification_mindmap'];
        expect(Object.keys(carte).sort()).toEqual(['cartes', 'index']);
        const noeud = carte.cartes.carte_1.noeuds[0];
        expect(noeud.metadata.objectifs[0].texte).toBe('Analyser un conte');
        expect(noeud.metadata.objectifsServis).toEqual(['o1']);
        const json = JSON.stringify(s.document);
        ['Bergeron', 'camille.bergeron@exemple.test', 'exemple.test/camille', 'Tremblay', 'Éloïse'].forEach((t) => expect(json, t).not.toContain(t));
        expect(s.document.metadata.anonymisation.cles_ecartees).not.toContain('planification_mindmap');
        expect(s.document.metadata.anonymisation.version).toBe('1.3');
    });

    it('D · « criteres:<groupe-cours> » suit l\'identifiant neutre du groupe-cours ; un autre ensemble ne bouge pas', () => {
        const s = construire(api);
        const g = groupe(s);
        const neutre = g[T + '_groupesCours'][0].id;
        expect(neutre).toMatch(/^GC-\d+$/);
        const ins = g[T + '_inscriptionsCibles'];
        expect(ins.find((i) => i.id === 'INS1').ensembleId).toBe('criteres:' + neutre);
        expect(ins.find((i) => i.id === 'INS2').ensembleId).toBe('ENS_CIBLES_1');
        expect(JSON.stringify(s.document)).not.toContain('GC_ORIGINE_1');
    });

    describe('contre-épreuves', () => {
        it('sans la règle de l\'ensemble, l\'identifiant d\'origine du groupe-cours reste dans le fichier', () => {
            const mute = monter((src) => src.replace('ensembleId: ENSEMBLE,', 'ensembleId: V,'));
            expect(JSON.stringify(construire(mute).document)).toContain('GC_ORIGINE_1');
        });
        it('la carte prise en bloc laisserait partir sa fiche de licence', () => {
            const mute = monter((src) => src.replace("{ nom: 'planification_mindmap', schema: OBJET({ index: V, cartes: V }) }", "{ nom: 'planification_mindmap', schema: V }"));
            expect(Object.keys(groupe(construire(mute))[T + '_planification_mindmap'])).toContain('metadata_cc');
        });
        it('sans le retrait, une non recevable garderait ses points bruts', () => {
            const mute = monter((src) => src.replace('            delete copie.pointsAnalytiques;', ''));
            expect(groupe(construire(mute))[T + '_evaluationsSauvegardees'].find((e) => e.id === 'EV2').pointsAnalytiques).toEqual({ CR1: 7.5 });
        });
        it('sans le retrait, une non recevable garderait son jugement sans grille (1er janv. 2027)', () => {
            const mute = monter((src) => src.replace('            delete copie.acceptable;', ''));
            expect(groupe(construire(mute))[T + '_evaluationsSauvegardees'].find((e) => e.id === 'EV2').acceptable).toBe(true);
        });
        it('sans `acceptable` dans la liste blanche, le jugement sans grille est écarté et le fichier le dit (1er janv. 2027)', () => {
            const mute = monter((src) => src.replace('    acceptable: V\n});', '});'));
            const s = construire(mute);
            expect(groupe(s)[T + '_evaluationsSauvegardees'].find((e) => e.id === 'EV1').acceptable).toBeUndefined();
            expect(s.document.metadata.anonymisation.champs_ecartes).toContain('evaluationsSauvegardees.acceptable');
        });
    });
});
