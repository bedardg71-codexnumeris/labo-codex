import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// #1335 (décision de Grégoire, 10 déc. 2026, 7 h 36) : LA DÉMO AFFICHE LES NOTES QUE LE MOTEUR CALCULE.
// Les 101 évaluations de `js/pack-demo-10.js` portaient des notes écrites en A2025, avant que les grilles du pack soient
// modifiées (janvier 2026) : le moteur en rendait une autre pour 54 d'entre elles. Le 14 déc., chaque note du pack est
// remplacée par celle du moteur, arrondie au dixième par `arrondirNoteAuDixieme` (#1076), et son niveau par celui du moteur ; la paire 50/60 de
// Vigogne Fière (Artefacts 1 et 3) passe à 48,8 l'une et l'autre. Source : TABLEAU-1335-notes-de-la-demo.md (session 9
// de la nuit du 9 déc.), recalculé à l'identique avant l'écriture.
//
// Le banc refait le calcul de la session 9 avec les VRAIS modules : `porteeDepuisEvaluation` et `niveauDuPourcentage`
// (js/evaluation-calcul.js), `valeurNumeriqueDuNiveau` (js/echelles.js), sur les grilles et les échelles du pack.
// Une seule évaluation ne se calcule pas (Castor Jovial, Artefact 9 : aucun critère compté) : elle garde 0 et « -- ».

const PACK = chargerScript('js/pack-demo-10.js').PACK_DEMARRAGE;
const { valeurNumeriqueDuNiveau } = chargerScript('js/echelles.js');
const { arrondirNoteAuDixieme } = chargerScript('js/note-pourcentage.js');
const moteur = chargerScript('js/evaluation-calcul.js', { valeurNumeriqueDuNiveau, db: { getSync: (k, d) => d }, cle: (k) => k });

function noteDuMoteur(e) {
    const grille = PACK.grillesTemplates.find((g) => g.id === e.grilleId);
    const echelle = PACK.echellesTemplates.find((x) => x.id === e.echelleId);
    if (!grille || !echelle) return { motif: 'grille ou échelle introuvable' };
    const p = moteur.porteeDepuisEvaluation(e, grille, echelle.niveaux);
    let total = 0, poids = 0;
    p.criteresComptes.forEach(({ critere, valeur }) => { const w = (Number(critere.ponderation) || 0) / 100; total += valeur * w; poids += w; });
    if (poids <= 0) return { motif: 'aucun critère compté' };
    let note = total / poids;
    if (e.plafondNoteCiblee) { const np = echelle.niveaux.find((n) => n.code === e.plafondNoteCiblee); if (np && note > np.max) note = np.max; }
    return { note, niveau: moteur.niveauDuPourcentage(note, echelle.niveaux) || null };
}

describe('#1335 · la démo affiche les notes que le moteur calcule', () => {
    const evaluations = PACK.evaluationsSauvegardees;

    it('le pack compte toujours 101 évaluations', () => {
        expect(evaluations.length).toBe(101);
    });

    it('chaque note et chaque niveau enregistrés sont ceux du moteur (note arrondie au dixième)', () => {
        const ecarts = [];
        const nonCalculables = [];
        evaluations.forEach((e) => {
            const r = noteDuMoteur(e);
            if (r.motif) { nonCalculables.push(e.etudiantNom + ' · ' + e.productionNom + ' : ' + r.motif); return; }
            const attendue = arrondirNoteAuDixieme(r.note);
            if (e.noteFinale !== attendue || e.niveauFinal !== r.niveau) {
                ecarts.push(e.etudiantNom + ' · ' + e.productionNom + ' : ' + e.noteFinale + ' ' + e.niveauFinal + ' ≠ ' + attendue + ' ' + r.niveau);
            }
        });
        expect(ecarts).toEqual([]);
        expect(nonCalculables).toEqual(['Castor Jovial · Artefact 9 : aucun critère compté']);
    });

    it('la paire de Vigogne Fière (Artefacts 1 et 3, mêmes niveaux) porte la même note, 48,8', () => {
        const paire = evaluations.filter((e) => e.etudiantNom === 'Vigogne Fière' && ['Artefact 1', 'Artefact 3'].includes(e.productionNom));
        expect(paire.map((e) => e.noteFinale)).toEqual([48.8, 48.8]);
    });

    it('le texte de rétroaction qui nomme le niveau global nomme celui du moteur', () => {
        const desaccords = evaluations.filter((e) => {
            const m = String(e.retroactionFinale || '').match(/(?:Niveau global : |niveau global de cette production est : )([A-Z0-9-]+)\.?\s*$/);
            return m && m[1] !== e.niveauFinal;
        }).map((e) => e.etudiantNom + ' · ' + e.productionNom);
        expect(desaccords).toEqual([]);
    });
});
