/**
 * #668, lot 6 (24 déc. 2026) — L'ENCADRÉ DE L'ÉPREUVE UNIFORME DANS LE PDF DE L'ÉLÈVE.
 *
 * Voie (b), décidée par Grégoire le 15 oct. 2026 (10 h 57) : le commentaire du critère garde le verdict ;
 * un encadré, bâti depuis les NOMBRES (`projectionAlgo.encadre`), porte la mesure, la rangée des paliers,
 * la phrase de cadrage et le service. Mots acceptés le 15 oct. (15 h 31), `TEXTES-A-RELIRE-2026-10-15.md` § 4,
 * avec deux choix : le service seulement aux paliers qui recommandent (« Risqué », « Échec ») ; la
 * projection à une décimale.
 *
 *   cd tests && npx vitest run unit/encadre-epreuve-uniforme-668-lot6.test.js
 *
 * Données fictives seulement. Break-tests (24 déc. 2026), chacun rejoué puis défait :
 *   · `encadre` lit `facteurNormalisation` à la place de `motsReference`  → A.f rouge ;
 *   · la garde d'arrondi retirée de `_projectionAuDixieme`                 → A.c rouge ;
 *   · le service rendu à tous les paliers                                   → A.d rouge ;
 *   · la garde `estNeuf` retirée                                            → A.h rouge ;
 *   · `encadreDeLaProjection` sans anonymisation                           → B.c rouge ;
 *   · `renderCritere` sans l'encadré                                        → C.a, C.b, C.d rouges ;
 *   · `sansNiveauxDesCriteres` qui garde `projection`                       → B.d rouge.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const P = require(path.join(racine, 'js/evaluation-projection.js'));

/** Un critère d'avant #668 : aucun champ de projection, il lit la norme de l'épreuve (30 sur 900). */
const STOCK = { id: 'CR', nom: 'Français écrit', type: 'algorithmique', ponderation: 20, facteurNormalisation: 600 };
const avec = (params, paliers) => Object.assign({}, STOCK, { modeleProjection: 'norme_externe', paramsProjection: params },
    paliers ? { paliersProjection: paliers } : {});
const courant = (e) => e.paliers.find((p) => p.courant).libelle;

describe('#668 lot 6 · A — le registre : les nombres de l’encadré', () => {
    it('A.a une production de 584 mots, 15 erreurs : la mesure, la projection au dixième, le palier', () => {
        const e = P.encadre(STOCK, { erreurs: 15, mots: 584 });
        expect([e.erreurs, e.pluriel, e.mots, e.longueur, e.seuil, e.projection]).toEqual(['15', true, '584', '900', '30', '23,1']);
        expect(courant(e)).toBe('Risqué');
        expect(e.sansErreur).toBe(false);
    });

    it('A.b la rangée : les six paliers de la grille, avec leurs bornes en erreurs sur 900 mots', () => {
        const e = P.encadre(STOCK, { erreurs: 15, mots: 584 });
        expect(e.paliers.map((p) => [p.libelle, p.borne])).toEqual([
            ['Sans erreur', ''], ['Excellent', '9 ou moins'], ['Très bien', '12 ou moins'], ['Bien', '15 ou moins'],
            ['Risqué', '30 ou moins'], ['Échec', 'plus de 30']
        ]);
        expect(e.paliers.filter((p) => p.courant).length).toBe(1);
    });

    it('A.c la projection affichée ne contredit jamais le palier (choix du 15 oct.)', () => {
        // 9,04 erreurs projetées : « Très bien » (plus de 9). L'arrondi seul dirait « 9 », sous « 9 ou moins ».
        const e = P.encadre(STOCK, { erreurs: 113, mots: 11250 });
        expect(courant(e)).toBe('Très bien');
        expect(e.projection).toBe('9,1');
        // 9,4 : le cas nommé par Grégoire.
        expect(P.encadre(STOCK, { erreurs: 47, mots: 4500 }).projection).toBe('9,4');
        // Exactement au seuil : 30, « Risqué ».
        const seuil = P.encadre(STOCK, { erreurs: 30, mots: 900 });
        expect([seuil.projection, courant(seuil)]).toEqual(['30', 'Risqué']);
        // Juste au-dessus : jamais « 30 » sous « Échec ».
        const audessus = P.encadre(STOCK, { erreurs: 3001, mots: 90000 });
        expect([audessus.projection, courant(audessus)]).toEqual(['30,1', 'Échec']);
    });

    it('A.d le service ne paraît qu’au palier qui recommande ; le lien seulement s’il existe', () => {
        const c = avec({ nomServiceAide: 'Centre d’aide fictif', lienServiceAide: 'https://exemple.test/aide' });
        expect(P.encadre(c, { erreurs: 4, mots: 600 }).service).toBe('');            // Excellent
        expect(P.encadre(c, { erreurs: 9, mots: 600 }).service).toBe('');            // Bien
        const risque = P.encadre(c, { erreurs: 15, mots: 584 });
        expect([risque.service, risque.lien]).toEqual(['Centre d’aide fictif', 'https://exemple.test/aide']);
        const echec = P.encadre(c, { erreurs: 33, mots: 905 });
        expect([courant(echec), echec.service]).toEqual(['Échec', 'Centre d’aide fictif']);
        // Lien vide : le cas normal.
        expect(P.encadre(avec({ nomServiceAide: 'Centre d’aide fictif' }), { erreurs: 15, mots: 584 }).lien).toBe('');
    });

    it('A.e service vide : aucune recommandation, et aucun lien orphelin', () => {
        const e = P.encadre(avec({ nomServiceAide: '', lienServiceAide: 'https://exemple.test/aide' }), { erreurs: 33, mots: 905 });
        expect([e.service, e.lien]).toEqual(['', '']);
    });

    it('A.f une norme réglée autrement que 30 sur 900, et jamais la norme de notation du cours', () => {
        const c = avec({ motsReference: 500, erreursTolerees: 20, nomServiceAide: '' });
        const e = P.encadre(c, { erreurs: 10, mots: 400 });
        expect([e.longueur, e.seuil, e.projection]).toEqual(['500', '20', '12,5']);
        expect(e.paliers.map((p) => p.borne)).toEqual(['', '6 ou moins', '8 ou moins', '10 ou moins', '20 ou moins', 'plus de 20']);
        expect(courant(e)).toBe('Risqué');
        // `facteurNormalisation` (600 sur le critère) ne change rien : 300, 900, 5000 rendent le même encadré.
        [300, 900, 5000].forEach((f) => {
            expect(P.encadre(Object.assign({}, c, { facteurNormalisation: f }), { erreurs: 10, mots: 400 })).toEqual(e);
        });
    });

    it('A.g zéro erreur : le palier « Sans erreur », aucune projection ; sans mots : aucun encadré', () => {
        const e = P.encadre(STOCK, { erreurs: 0, mots: 512 });
        expect([e.sansErreur, e.projection, e.mots, courant(e), e.service]).toEqual([true, '', '512', 'Sans erreur', '']);
        expect(P.encadre(STOCK, { erreurs: 0, mots: 0 })).toBeNull();
        expect(P.encadre(STOCK, { erreurs: 5, mots: 0 })).toBeNull();
    });

    it('A.h projection éteinte, ou critère neuf (aucune discipline) : aucun encadré', () => {
        expect(P.encadre(Object.assign({}, STOCK, { modeleProjection: 'aucune' }), { erreurs: 5, mots: 500 })).toBeNull();
        const neuf = { id: 'N', nom: 'Unités et chiffres significatifs', type: 'algorithmique', nomsAttendus: true };
        P.fixerLimite(neuf);
        neuf.paramsProjection = { motsReference: 100, erreursTolerees: 5 };
        expect(P.calculer(neuf, { erreurs: 2, mots: 100 }).applicable).toBe(true);   // témoin : il projette bien
        expect(P.encadre(neuf, { erreurs: 2, mots: 100 })).toBeNull();
    });

    it('A.i les paliers renommés par l’enseignant·e paraissent sous leur nom ; le singulier se dit', () => {
        const paliers = P.paliersMigration();
        paliers[4].libelle = 'À surveiller';
        const e = P.encadre(avec({}, paliers), { erreurs: 1, mots: 40 });
        expect([e.erreurs, e.pluriel, courant(e)]).toEqual(['1', false, 'À surveiller']);
    });
});

// ---------------------------------------------------------------------
// B — le module de données du PDF
// ---------------------------------------------------------------------
function dbDepuisStore(store) {
    return {
        get: async (c) => (c in store ? store[c] : null),
        getSync: (c, d) => (c in store ? store[c] : (d !== undefined ? d : null)),
        set: async (c, v) => { store[c] = v; }, setSync: (c, v) => { store[c] = v; }
    };
}

function critereDuPdf(critereGrille, donnees, globaux) {
    const grille = { id: 'G1', nom: 'Grille fictive', criteres: [critereGrille] };
    const ev = {
        id: 'ev-1', etudiantDA: 'A001', grilleId: 'G1', echelleId: '', cartoucheId: '', noteFinale: 50, niveauFinal: 'I',
        criteres: [{ critereId: critereGrille.id, critereNom: critereGrille.nom, niveauSelectionne: 'I', ponderation: 20,
            retroaction: 'Un texte personnalisé, sans la phrase de l’épreuve.' }],
        donneesAlgorithmiques: { [critereGrille.id]: donnees }
    };
    const store = { grillesTemplates: [grille], evaluationsSauvegardees: [ev] };
    const win = { projectionAlgo: P };
    chargerScript('js/synthese-retroaction-data.js',
        Object.assign({ db: dbDepuisStore(store), cle: (k) => k, obtenirTrimestreActif: () => ({}) }, globaux || {}), win);
    return win.syntheseRetroactionData.construireFeedback(ev, null, null).criteria[0];
}

describe('#668 lot 6 · B — le PDF reçoit l’encadré depuis les nombres, pas depuis le commentaire', () => {
    it('B.a un texte personnalisé évince la phrase du commentaire : l’encadré est là quand même', () => {
        const c = critereDuPdf(STOCK, { erreurs: 15, mots: 584, noteCalculee: 7.16, pourcentage: 35.8 });
        expect(c.comment).toBe('Un texte personnalisé, sans la phrase de l’épreuve.');
        expect(c.projection.projection).toBe('23,1');
    });

    it('B.b le mode Catégories (`totalErreurs`) et la production sans erreur le reçoivent aussi', () => {
        expect(critereDuPdf(STOCK, { totalErreurs: 33, mots: 905 }).projection.paliers.find((p) => p.courant).libelle).toBe('Échec');
        expect(critereDuPdf(STOCK, { totalErreurs: 0, mots: 500 }).projection.sansErreur).toBe(true);
    });

    it('B.c en mode anonymisé, un prénom tapé dans un palier ou le service ne sort pas', () => {
        const paliers = P.paliersMigration();
        paliers[4].libelle = 'Risqué, Alice';
        const c = critereDuPdf(avec({ nomServiceAide: 'Le local d’Alice' }, paliers), { erreurs: 15, mots: 584 },
            { anonymiserTexteRetroaction: (t) => String(t).replace(/Alice/g, 'Élève 1') });
        expect(c.projection.paliers[4].libelle).toBe('Risqué, Élève 1');
        expect(c.projection.service).toBe('Le local d’Élève 1');
        expect(c.projection.ligneService).toBe('Pour t’aider à réduire tes erreurs : Le local d’Élève 1.');
    });

    it('B.d sans mots : ni ligne, ni encadré ; non recevable : aucun encadré', () => {
        expect(critereDuPdf(STOCK, { erreurs: 4 }).projection).toBeNull();
        const c = critereDuPdf(STOCK, { erreurs: 15, mots: 584 }, { libelleCopieNonRecevable: () => 'Non recevable (Plagiat)' });
        expect([c.algo, c.projection]).toEqual([null, null]);
    });
});

// ---------------------------------------------------------------------
// C — le rendu : les mots que l'élève lit
// ---------------------------------------------------------------------
const echapper = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function htmlDuPdf(projection) {
    const win = {};
    chargerScript('js/synthese-retroaction-rendu.js', { echapperHtml: echapper }, win);
    return win.syntheseRetroactionRendu.rendreSyntheseHTML({
        course: {}, artefact: { title: 'Production fictive', corrected: '2026-12-24' }, student: { da: '1' },
        scale: [{ code: 'M', label: 'Maîtrisé', color: '#1565c0' }], overall: { code: 'M', label: 'Maîtrisé', color: '#1565c0' },
        trajectory: [], errors: [], tokens: [], objectives: [],
        criteria: [{ name: 'Français écrit', code: 'M', weight: 20, comment: 'Le commentaire garde le verdict.', projection: projection }]
    });
}
const texte = (html) => {
    const m = html.match(/<div data-encadre-projection[\s\S]*$/);
    return m ? m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
};

describe('#668 lot 6 · C — le rendu : les mots acceptés le 15 oct., au mot près', () => {
    it('C.a la mesure, la rangée, le cadrage et le service', () => {
        const html = htmlDuPdf(P.encadre(avec({ nomServiceAide: 'Centre d’aide fictif', lienServiceAide: 'https://exemple.test/aide' }), { erreurs: 15, mots: 584 }));
        const t = texte(html);
        expect(t).toContain('Ta production et l’épreuve uniforme de français');
        expect(t).toContain('Sur tes 584 mots, 15 erreurs ont été comptées. À ce rythme, un texte de 900 mots en compterait environ 23,1. L’épreuve en tolère 30.');
        expect(t).toContain('Sans erreur Excellent 9 ou moins Très bien 12 ou moins Bien 15 ou moins Risqué 30 ou moins Échec plus de 30');
        expect(t).toContain('Ce repère te situe face à l’épreuve uniforme, une condition pour obtenir ton diplôme. Il ne change pas ta note dans ce cours : ta note se calcule autrement.');
        expect(t).toContain('Pour t’aider à réduire tes erreurs : Centre d’aide fictif. https://exemple.test/aide');
        // Le palier de l'élève, et lui seul, est encadré d'encre.
        expect((html.match(/border: 1px solid #141414; font-weight: 800;/g) || []).length).toBe(1);
        expect(html).toMatch(/border: 1px solid #141414; font-weight: 800;"><div>Risqué<\/div>/);
    });

    it('C.b zéro erreur : la phrase du palier remplace la mesure, sans projection ni service', () => {
        const t = texte(htmlDuPdf(P.encadre(STOCK, { erreurs: 0, mots: 512 })));
        expect(t).toContain('Aucune erreur n’a été comptée sur tes 512 mots.');
        expect(t).not.toContain('À ce rythme');
        expect(t).not.toContain('Pour t’aider');
    });

    it('C.c une erreur : le singulier ; un palier sans service : aucune ligne de service', () => {
        const t = texte(htmlDuPdf(P.encadre(STOCK, { erreurs: 1, mots: 400 })));
        expect(t).toContain('Sur tes 400 mots, 1 erreur a été comptée.');
        expect(t).not.toContain('Pour t’aider');
    });

    it('C.d sans projection, aucun encadré ; ce que l’enseignant·e a tapé est échappé', () => {
        expect(htmlDuPdf(null)).not.toContain('data-encadre-projection');
        const paliers = P.paliersMigration();
        paliers[4].libelle = '<b>Risqué</b>';
        const html = htmlDuPdf(P.encadre(avec({ nomServiceAide: '<img src=x>' }, paliers), { erreurs: 15, mots: 584 }));
        expect(html).toContain('&lt;b&gt;Risqué&lt;/b&gt;');
        expect(html).toContain('&lt;img src=x&gt;');
        expect(html).not.toContain('<img src=x>');
    });

    it('C.f le rendu du PDF ne porte pas les mots de l’encadré : ils viennent du registre (sentinelle #581)', () => {
        const rendu = readFileSync(path.join(racine, 'js/synthese-retroaction-rendu.js'), 'utf8');
        expect(rendu).not.toContain('épreuve uniforme de');
        expect(P.encadre(STOCK, { erreurs: 15, mots: 584 }).titre).toBe('Ta production et l’épreuve uniforme de français');
    });

    it('C.e la sentinelle des deux normes : `encadre` ne lit pas `facteurNormalisation`', () => {
        const source = readFileSync(path.join(racine, 'js/evaluation-projection.js'), 'utf8');
        const corps = tranche(source, 'function _projectionAuDixieme', '// Libellés pour le gabarit');
        expect(corps.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')).not.toContain('facteurNormalisation');
    });
});
