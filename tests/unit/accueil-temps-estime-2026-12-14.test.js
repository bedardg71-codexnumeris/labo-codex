import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { predicatsTableauNotation } from './_helpers/predicats-copie.js';

// LE TEMPS ESTIMÉ D'« EN ATTENTE » (Grégoire, 14 déc. 2026) : chaque ligne d'« En attente » de l'accueil
// porte le temps de la colonne « Temps estimé » de « Rythme de travail » (Labo), et un total suit.
// « Les données affichées devaient être en lecture puisqu'elles sont déjà calculées » : l'accueil LIT
// `Rythme.estimationsDeLaCharge`, le trajet même de l'écran du Labo, sans rien recalculer.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceAccueil = readFileSync(path.join(racine, 'js', 'accueil-aujourdhui.js'), 'utf8');

const GC_A = 'GC_fictif_A';
const GC_B = 'GC_fictif_B';
const da = (i) => '90000' + String(i).padStart(2, '0');
const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));

function monterRythme(store) {
    const db = { getSync: (k, d) => (k in store ? store[k] : d), setSync: (k, v) => { store[k] = v; }, removeSync: (k) => { delete store[k]; } };
    return chargerScript('js/rythme.js', {
        db,
        cle: (k) => `a2026_${k}`,
        obtenirDonneesSelonMode: (k) => store[`a2026_${k}`] || [],
        echapperHtml: (t) => String(t ?? ''),
        MutationObserver: class { observe() {} disconnect() {} },
        document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {}, body: {} }
    }, predicatsTableauNotation()).Rythme;
}

// Le cas de la capture : 9 évaluées et 15 restantes ; 4:48 et 10:42 de moyenne ; marge par défaut 1,25.
function storeCapture() {
    const prod = (id, titre, activite) => ({ id, titre, activiteApprentissage: activite, echeancesParGroupe: { [GC_A]: { date: '2026-12-08' } } });
    const ev = (p, i, s) => ({ id: `EV_${p}_${i}`, etudiantDA: da(i), productionId: p, groupeCoursId: GC_A,
        criteres: [{ critereId: 'CR1', niveauSelectionne: 'M' }], dureeEvaluation: s, dateCreation: '2026-12-10T13:00:00.000Z' });
    const f = (p, i) => ({ id: `F_${p}_${i}`, etudiantDA: da(i), productionId: p, groupeCoursId: GC_A });
    return {
        a2026_groupesCours: [{ id: GC_A, groupeNum: '00007' }],
        a2026_productions: [prod('P9', 'Artefact 9', 'Plan fictif'), prod('P10', 'Artefact 10', 'Rédaction fictive')],
        a2026_fichiersTravaux: [...serie(24, (i) => f('P9', i)), ...serie(24, (i) => f('P10', i))],
        a2026_evaluationsSauvegardees: [...serie(9, (i) => ev('P9', i, 288)), ...serie(9, (i) => ev('P10', i, 642))]
    };
}

function chargerAccueil(Rythme) {
    const window = { Rythme };
    new Function('window', 'db', 'document', sourceAccueil)(window, { getSync: (k, d) => d }, { getElementById: () => null });
    return window.AccueilAujourdhui;
}

const lignes = (paires) => ({
    lignes: paires.flatMap(([p, n]) => serie(n, (i) => ({ productionId: p, _workflow: 'importe', i }))),
    productions: [{ id: 'P9', titre: 'Artefact 9' }, { id: 'P10', titre: 'Artefact 10' }, { id: 'P11', titre: 'Artefact 11' }, { id: 'P12', titre: 'Artefact 12' }],
    etudiants: []
});

describe('Rythme.estimationsDeLaCharge : la colonne « Temps estimé » du Labo, telle quelle', () => {
    it('rend les mêmes lots que le trajet de l’écran (durées → moyennes des originaux → charge)', () => {
        const R = monterRythme(storeCapture());
        const statsMap = {};
        R.calculerStatsParActivite(R.collecterDurees()).forEach((s) => { if (!s.reprise) statsMap[s.activite] = s; });
        expect(R.estimationsDeLaCharge()).toEqual(R.estimerCharge(statsMap));
    });

    it('le cas de la capture : 1h30 et 3h21', () => {
        const R = monterRythme(storeCapture());
        const parProd = Object.fromEntries(R.estimationsDeLaCharge().map((e) => [e.productionId, R.formaterDureeTexte(e.tempsEstimeMs)]));
        expect(parProd).toEqual({ P9: '1h30', P10: '3h21' });
    });
});

describe('« En attente » lit le temps estimé', () => {
    it('chaque ligne porte son temps, et le total suit', () => {
        const A = chargerAccueil(monterRythme(storeCapture()));
        const html = A._genererEnAttente(lignes([['P9', 15], ['P10', 15]]), { id: GC_A });
        expect(html).toContain('Reçus, pas encore évalués · environ 1h30');
        expect(html).toContain('Reçus, pas encore évalués · environ 3h21');
        expect(html).toContain('Environ 4h51 en tout, d’après ton rythme de travail');
    });

    it('seuls les lots du groupe-cours actif comptent ; le total couvre aussi les lignes au-delà des trois affichées', () => {
        const lots = [
            { productionId: 'P9', gcId: GC_A, copiesRestantes: 3, tempsEstimeMs: 60 * 60000 },
            { productionId: 'P9', gcId: GC_B, copiesRestantes: 3, tempsEstimeMs: 600 * 60000 },
            { productionId: 'P10', gcId: GC_A, copiesRestantes: 2, tempsEstimeMs: 30 * 60000 },
            { productionId: 'P11', gcId: '', copiesRestantes: 1, tempsEstimeMs: 15 * 60000 },
            { productionId: 'P12', gcId: GC_A, copiesRestantes: 1, tempsEstimeMs: 10 * 60000 }
        ];
        const R = monterRythme({});
        const A = chargerAccueil({ estimationsDeLaCharge: () => lots, formaterDureeTexte: R.formaterDureeTexte });
        const html = A._genererEnAttente(lignes([['P9', 4], ['P10', 3], ['P11', 2], ['P12', 1]]), { id: GC_A });
        expect(html).toContain('environ 1h<');   // P9 : le lot de l'autre groupe est écarté
        expect(html).not.toContain('Artefact 12');   // la quatrième ligne n'est pas affichée…
        expect(html).toContain('Environ 1h55 en tout');   // …mais son temps entre au total : 60 + 30 + 15 + 10
    });

    it('sans temps connu (activité jamais chronométrée, Labo absent) : la ligne d’avant, sans total', () => {
        const sans = chargerAccueil(undefined)._genererEnAttente(lignes([['P9', 2]]), { id: GC_A });
        const vide = chargerAccueil(monterRythme({}))._genererEnAttente(lignes([['P9', 2]]), { id: GC_A });
        for (const html of [sans, vide]) {
            expect(html).toContain('<div class="auj-attenue">Reçus, pas encore évalués</div>');
            expect(html).not.toContain('en tout');
        }
    });
});
