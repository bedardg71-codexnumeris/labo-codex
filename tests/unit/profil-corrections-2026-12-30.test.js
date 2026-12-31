/**
 * BANC (30 déc. 2026, #1419) — SEPT CORRECTIONS DU PROFIL : L'APPLICATION AFFIRMAIT DES CHOSES FAUSSES.
 *
 * Rapport : plans de travail/RAPPORT-2026-12-30-corrections-du-profil.md.
 *
 * Sur les modules RÉELS (`_helpers/banc-profil-familles.js`) : le registre, les trois moteurs, les indices, le profil, l'Aperçu.
 *   P1  « Non-participation » : pas quand un niveau est inscrit aux cibles ; les cas voisins qui, eux, y restent ;
 *   P2  une production jugée par ses cibles dit « Niveau inscrit », pas « Non remis » ;
 *   P3  la fiche Performance et la carte RàI montrent la note des cibles ;
 *   P4  le rapport : ni « 0 % (0 / 0) », et une ligne par cible ;
 *   P5  « Calculée sur les N … » vient du calcul ;
 *   P6  un compte par sorte de jeton ;
 *   P7  poids et diviseur arrondis, à la virgule.
 *
 * Données fictives. BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect } from 'vitest';
import { ALICE, BOREAL, CHLOE, PRATIQUES, prod, copie, I, annuler, banc, texte } from './_helpers/banc-profil-familles.js';

const NON_PARTICIPATION = { niveau: 3, label: 'Non-participation' };
// ↻ #1421 (dépistage lot 3) : la RàI lit les cibles ; le texte C1 (« ne les lit pas encore ») a laissé la place au compte.
const EN_ATTENTE = 'La RàI lit la note à partir de deux cibles évaluées : 1 sur 2.';
const C3 = 'Moyenne pondérée des niveaux retenus aux cibles';

describe('P1 · « Non-participation » : un niveau inscrit aux cibles l\'écarte, et lui seul', () => {
    const attend = (b, da) => {
        expect(b.win.determinerNiveauRaiPedagogique(da)).toMatchObject({ niveau: 0, label: 'En attente', description: EN_ATTENTE });
        expect(b.win.determinerCibleIntervention(da)).toMatchObject({ niveau: 0, cible: 'En attente' });
        expect(b.alerte(da)).toBe(0);
    };
    const nonParticipe = (b, da) => {
        expect(b.win.determinerNiveauRaiPedagogique(da)).toMatchObject(NON_PARTICIPATION);
        expect(b.win.determinerCibleIntervention(da)).toMatchObject({ niveau: 3, cible: 'Non-participation' });
        expect(b.alerte(da)).toBe(1);
    };
    it('un niveau inscrit par une production : « En attente » et le compte des cibles, sur la carte, la cible et l\'alerte', () => {
        attend(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3')] }), BOREAL);
    });
    it('S1 : un niveau inscrit par une observation ou une conversation, sans production, l\'écarte aussi', () => {
        for (const origine of ['observation', 'conversation']) attend(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '1', { productionId: null, origine })] }), BOREAL);
    });
    it('un niveau inscrit par une production diagnostique : une trace, l\'élève n\'est pas en « Non-participation »', () => {
        const productions = [prod(1), prod(2), prod(3, { type: 'diagnostique', diagnostique: true })];
        attend(banc('cibles', { productions, inscriptions: [I(BOREAL, 'cib-a', '2', { productionId: 'P3' })] }), BOREAL);
    });
    it('aucune inscription : inchangé, « Non-participation »', () => {
        nonParticipe(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3')] }), CHLOE);
    });
    it('la seule inscription est annulée ; une autre, non annulée, suffit', () => {
        const annulee = I(BOREAL, 'cib-a', '3');
        nonParticipe(banc('cibles', { inscriptions: [annulee, annuler(annulee)] }), BOREAL);
        attend(banc('cibles', { inscriptions: [annulee, annuler(annulee), I(BOREAL, 'cib-b', '2')] }), BOREAL);
    });
    it('une inscription dans un autre ensemble de cibles : « Non-participation »', () => {
        nonParticipe(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3', { ensembleId: 'AUTRE' })] }), BOREAL);
    });
    it('une remarque sans niveau, ou le niveau « sans donnée » de la pratique : il n\'y a rien à lire, « Non-participation »', () => {
        nonParticipe(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', null)] }), BOREAL);
        nonParticipe(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '0')] }), BOREAL);
    });
    it('hors « Par standards », une inscription qui traîne ne change rien au classement', () => {
        for (const type of ['standards', 'sommative']) nonParticipe(banc(type, { inscriptions: [I(BOREAL, 'cib-a', '3')] }), BOREAL);
    });
});

describe('P2 · une production jugée par ses cibles', () => {
    const lignes = (b, da) => texte(b.interne.genererSectionProductions(da));
    it('« Niveau inscrit » pour P1, « Non remis » pour P2 qui n\'a rien ; le niveau n\'est pas répété (S2)', () => {
        const t = lignes(banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3'), I(BOREAL, 'cib-b', '2', { productionId: null })] }), BOREAL);
        expect(t).toMatch(/Travail 1 Travail 1 Niveau inscrit 2026/);
        expect(t).toMatch(/Travail 2 Travail 2 Non remis 2026/);
    });
    it('l\'inscription annulée, l\'inscription d\'une autre personne, une pratique hybride : « Non remis »', () => {
        const i = I(BOREAL, 'cib-a', '3');
        expect(lignes(banc('cibles', { inscriptions: [i, annuler(i)] }), BOREAL)).not.toContain('Niveau inscrit');
        expect(lignes(banc('cibles', { inscriptions: [i] }), CHLOE)).not.toContain('Niveau inscrit');
        expect(lignes(banc('standards', { inscriptions: [i] }), BOREAL)).not.toContain('Niveau inscrit');
    });
});

describe('P3 · la performance est la note des cibles', () => {
    const inscriptions = () => [I(BOREAL, 'cib-a', '3'), I(BOREAL, 'cib-b', '4')];
    it('« Engagement ACP » et « Accompagnement » : 87,5 % et la méthode ; aucune « meilleure production »', () => {
        const b = banc('cibles', { inscriptions: inscriptions() });
        const acp = texte(b.interne.genererSectionMobilisationEngagement(BOREAL));
        expect(acp).toContain(`Performance 87,5 % • ${C3}`);
        expect(acp).toContain(`Indice P = 87,5 % — ${C3}`);
        expect(acp).not.toMatch(/meilleur|portfolio/i);
        expect(texte(b.interne.genererSectionAccompagnement(BOREAL))).toContain(`Performance globale (P) : 87,5 % ${C3}`);
    });
    it('une cible en attente : aucun chiffre', () => {
        const b = banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '3')] });
        expect(texte(b.interne.genererSectionMobilisationEngagement(BOREAL))).toContain(`Performance — • ${C3}`);
        expect(texte(b.interne.genererSectionAccompagnement(BOREAL))).toMatch(/Performance globale \(P\) : —/);
    });
    it('↻ #1421 : la note des cibles est la note affichée, et le classement RàI la lit', () => {
        const b = banc('cibles', { inscriptions: [I(BOREAL, 'cib-a', '1'), I(BOREAL, 'cib-b', '1')] });
        expect(b.indices(BOREAL).P).toBe(25);
        expect(b.win.noteDuCoursAffichee(BOREAL, b.indices(BOREAL))).toBe(25);
        expect(b.win.determinerNiveauRaiPedagogique(BOREAL).niveau).toBe(2);
    });
    it('le second seuil plafonne : la méthode le dit', () => {
        const b = banc('cibles', { inscriptions: inscriptions() });
        const lire = b.win.NoteCibles.lireEleve;
        b.win.NoteCibles = Object.assign({}, b.win.NoteCibles, { lireEleve: (...a) => { const e = lire(...a); return Object.assign({}, e, { note: Object.assign({}, e.note, { plafonnement: { applique: true } }) }); } });
        expect(b.win.ProfilCibles.noteDuCours(BOREAL)).toEqual({ texte: '87,5\u00A0%', provisoire: '', methode: `${C3}, plafonnée par le second seuil` });
    });
});

describe('P4 · le rapport de bilan', () => {
    const lignes = (b, da) => b.win.genererRapportAPI(da).split('\n');
    it('une ligne par cible, « en attente » sans niveau (S3) ; aucune production comptée : « Complétion : — »', () => {
        const l = lignes(banc('cibles', { copies: [], inscriptions: [I(BOREAL, 'cib-a', '3', { productionId: null })] }), BOREAL);
        expect(l).toContain('Complétion : —');
        expect(l).toContain('La lecture analytique : 3 · Acquis');
        expect(l).toContain('La structure : en attente');
    });
    it('hors « Par standards » : aucune ligne de cible, et la fraction reste écrite quand il y a des productions', () => {
        const l = lignes(banc('standards', { inscriptions: [I(ALICE, 'cib-a', '3')] }), ALICE);
        expect(l.join('\n')).not.toContain('La lecture analytique');
        expect(l.find(x => x.startsWith('Complétion'))).toMatch(/^Complétion : 100\u00A0% \(1 remises \/ 1 productions\)$/);
    });
});

describe('P5 · « Calculée sur les N … » vient du calcul de la note', () => {
    const productions = Array.from({ length: 8 }, (_, i) => prod(i + 1, { type: 'artefact-portfolio' }));
    const phrase = (nb, portfolio) => {
        const b = banc('standards', { productions, copies: productions.slice(0, nb).map((p, i) => copie(ALICE, i + 1, 70 + i)),
            configuration: { portfolio: Object.assign({}, PRATIQUES.standards.portfolio, portfolio || {}) } });
        b.store.test_modalitesEvaluation = { nombreARetenir: 3, methodeSelectionArtefacts: 'recents' };   // l'ancien réglage du trimestre : plus lu
        return (texte(b.interne.genererSectionAccompagnement(ALICE)).match(/Calculée sur [^(]*?artefacts?/) || [null])[0];
    };
    it('la pratique en retient 6 : « les 6 meilleurs », et jamais plus que ce qui est évalué', () => {
        expect(phrase(8)).toBe('Calculée sur les 6 meilleurs artefacts');
        expect(phrase(4)).toBe('Calculée sur les 4 meilleurs artefacts');
        expect(phrase(1)).toMatch(/^Calculée sur l[ea] meilleur artefact$/);
    });
    it('la méthode est celle de la pratique', () => {
        expect(phrase(8, { methodeSelection: 'recents', nombreARetenir: 2 })).toBe('Calculée sur les 2 plus récents artefacts');
        expect(phrase(8, { methodeSelection: 'tous' })).toBe('Calculée sur tous les artefacts');
    });
});

describe('P6 · un compte par sorte de jeton', () => {
    const J = (nom, utilises, total) => ({ nom, utilises, total, restants: Math.max(0, total - utilises) });
    const comptes = (statut, declares) => banc('standards', { globaux: { jetonsDeclares: () => (declares ? { actif: true } : null) } }).interne._comptesDesJetons(statut);
    const insecable = (...l) => l.map(t => t.replace(/ /g, '\u00A0'));   // un compte ne se coupe pas d'une ligne à l'autre
    it('chaque sorte a son nombre et son maximum ; rien n\'est additionné', () => {
        expect(comptes({ d: J('Jeton de délai', 1, 2), r: J('Jeton de reprise', 0, 3), c: J('Jeton de reprise ciblée', 2, 2) }, true))
            .toEqual(insecable('Délai : 1 / 2', 'Reprise : 0 / 3', 'Reprise ciblée : 2 / 2'));
    });
    it('une sorte non offerte ne paraît pas, sauf si un jeton en est déjà appliqué ; sans maximum, le nombre seul', () => {
        expect(comptes({ d: J('Jeton de délai', 0, 2), r: J('Jeton de reprise', 0, 0) }, true)).toEqual(insecable('Délai : 0 / 2'));
        expect(comptes({ d: J('Jeton de délai', 1, 2), r: J('Jeton de reprise', 0, 2) }, false)).toEqual(insecable('Délai : 1'));
        expect(comptes({ d: J('Jeton de délai', 3, Infinity) }, true)).toEqual(insecable('Délai : 3'));
    });
    it('l\'encadré : les comptes séparés, ni barre ni « utilisés » ; absent quand il n\'y a rien à dire', () => {
        const b = banc('standards', { globaux: { jetonsDeclares: () => ({ actif: true }) } });
        const html = b.interne._genererBlocGestionJetons({ d: J('Jeton de délai', 0, 2), r: J('Jeton de reprise', 0, 2) }, [], [], ALICE);
        expect(texte(html)).toContain('Délai : 0 / 2 · Reprise : 0 / 2');
        expect(html).not.toContain('jetons-progression');
        expect(texte(html)).not.toContain('utilisés');
        expect(b.interne._genererBlocGestionJetons({}, [], [], ALICE)).toBe('');
    });
});

describe('P7 · la ligne du calcul en cumulative', () => {
    it('poids et diviseur arrondis, avec la virgule', () => {
        const poids = [6.67, 6.67, 6.67, 6.67, 6.67, 6.67, 6.67, 6.67, 40];
        expect(String(poids.reduce((t, p) => t + p, 0)).length).toBeGreaterThan(8);   // la somme flottante du constat
        const productions = poids.map((p, i) => prod(i + 1, { ponderation: p }));
        const b = banc('sommative', { productions, copies: productions.map((p, i) => copie(ALICE, i + 1, 80)) });
        const t = texte(b.interne._genererNoteSessionSommative(ALICE));
        expect(t).toMatch(/80(,0)? × 6,67 \+/);
        expect(t).toMatch(/÷ 93,36 =/);
        expect(t).not.toMatch(/\d\.\d/);
    });
});

describe('une production notée sans grille n\'a pas de niveau : sa note seule, sans « ? »', () => {
    const sansGrille = { niveauFinal: '', echelleId: null, sansGrille: true, pointsInscrits: 8, pointsSur: 10 };
    it('en cumulative ; avec un niveau, il reste devant la note', () => {
        const b = banc('sommative', { copies: [copie(ALICE, 1, 80, sansGrille), copie(ALICE, 2, 80)] });
        const t = texte(b.interne._genererNoteSessionSommative(ALICE));
        expect(t).toMatch(/Travail 1 · poids [^(]*\(80(,0)?\s%\)/);
        expect(t).toMatch(/\(3 80(,0)?\s%\)/);
        expect(t).not.toContain('?');
    });
});

/*
 * JOURNAL DE BREAK-TEST (30 déc. 2026) — dix-huit mutations du code, une à la fois, chacune rougit au moins un essai :
 *   P1 la garde de la carte (5), de la cible (4), le filtre de l'alerte (4), les annulées (2), l'ensemble (1), la remarque
 *   sans niveau (1), le « sans donnée » (1) · P2 la cellule (1) · P3 la fiche (2), la carte (1), le second seuil (1) ·
 *   P4 le tiret (1), les cibles (1) · P5 le nombre remis à 3 (2) · P6 le maximum fixe (1), la sorte non offerte (1) ·
 *   P7 le poids (1), le diviseur (1).
 */
