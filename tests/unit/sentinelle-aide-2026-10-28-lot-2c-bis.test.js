import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { titresDesPagesDansLOrdre, auxLibellesCourts } from './_helpers/titres-longs.js';
import { JSDOM } from 'jsdom';
import { tranche } from './_helpers/tranche.js';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerPredicatsCopie } from './_helpers/predicats-copie.js';

// SENTINELLE — #1152, lot 2c bis de la refonte de l'Aide (28 oct. 2026) : le Suivi dit vrai, en moins de mots.
// Audit : plans de travail/audit-aide-2026-10-24/AUDIT-AIDE-2026-10-24.md (D3, D4, D13 ; verdicts finals) ; remesure du
// 27 oct. (REMESURE-2026-10-27.md, section Suivi, geste neuf n° 9) ; consigne CONSIGNE-LOT-2026-10-28-aide-lot-2c-bis-suivi.md
// (§2, §4).
//
// Ce que le banc confronte, calculé des deux côtés :
//   · les entrées du Suivi ⟷ la décision, dans l'ordre ; `guide-profil` et `rai-absences`, absorbées, absentes ;
//   · le texte visible du Suivi ⟷ les mots de l'ancien écran (la colonne du profil, ses trois sections, « Voir formules »,
//     l'onglet « Aperçu ») et le vocabulaire du risque ;
//   · D13 mot pour mot ; les bornes du niveau RàI (D3), celles du badge et du rappel « Mobilisation » (D4), le seuil de défi,
//     les filtres de « Détails », la durée d'une intervention ⟷ le code, LUS, jamais recopiés ici ;
//   · chaque libellé cité entre « » dans le profil, les interventions et l'Animation ⟷ l'écran, lu dans index.html (hors de
//     l'Aide, attributs compris) et dans js/.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
const html = lire('index.html');
const doc = new JSDOM(html).window.document;

const net = (s) => String(s).replace(/[’‘]/g, '\'').replace(/\s+/g, ' ').trim();
const aide = doc.getElementById('section-aide');
const suivi = doc.getElementById('aide-suivi');
const entree = (id) => doc.getElementById(`accordeon-aide-${id}`);
const texteDe = (id) => net(entree(id).textContent);

// Côté écran : la page sans la section Aide (texte rendu ET source, pour les libellés posés en attribut, comme
// « Gérer les questions ») et le code de js/ (apostrophes échappées, entités et échappements \uXXXX ramenés).
const { pageHorsAide, sourceHorsAide } = (() => {
    const d = new JSDOM(html).window.document;
    d.getElementById('section-aide').remove();
    return { pageHorsAide: net(d.body.textContent), sourceHorsAide: net(d.body.innerHTML.replace(/&nbsp;/g, ' ')) };
})();
const fichiersJs = (d) => readdirSync(path.join(racine, d)).flatMap((n) => {
    const r = path.join(d, n);
    return statSync(path.join(racine, r)).isDirectory() ? fichiersJs(r) : (r.endsWith('.js') ? [r] : []);
});
const codeJs = net(fichiersJs('js').map((f) => lire(f)).join('\n')
    .replace(/\\'/g, '\'')
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16))));

// La décision (consigne §1 et §2, demande de relecture du lot) : l'ordre des sous-onglets de js/config.js, chaque entrée qui
// explique un calcul à côté de l'écran qui l'affiche. Suivi du groupe : `tableau-bord`, puis A-C-P, le suivi des fondamentaux
// (« Structure des apprentissages fondamentaux (SOLO) », filtre « Suivi ») et les captures (« Développement du groupe ») ;
// Saisie des présences ; Profils individuels, puis les mots de A et C, la RàI et les patterns (cartes d'Accompagnement) ;
// Interventions ; Animation. « Rencontres » n'a pas d'entrée (un des sept trous, lot 4).
// ↻ #1152, lot 4 (29 oct. 2026) : `rencontres`, neuve, entre `planifier-rai` et `tirage-sort` (consigne CONSIGNE-LOT-2026-10-28-aide-lot-4-les-trous.md, §1, trou 5).
// ↻ 1.288, lot D (23 déc. 2026) : `rai-solo` et `grille-depistage`, venues de l'Aide du Labo avec leur page (« Dépistage », dernier sous-onglet de Suivi).
const SUIVI = ['tableau-bord', 'acp', 'suivi-apprentissage', 'snapshots', 'saisie-presences', 'profil-etudiant', 'diagnostics', 'rai', 'patterns', 'planifier-rai', 'rencontres', 'rai-solo', 'grille-depistage', 'cheminement'];   // ↻ 1er janv. 2027 : `cheminement`, venue du Labo avec sa page
// ↻ 23 déc. 2026 (#1237) : `tirage-sort` a suivi la page Animation dans l'Aide du Labo (entre `grille-depistage` et `pan`) ; les mesures
// de cette entrée, plus bas, la lisent toujours par son identifiant, où qu'elle soit dans l'Aide.

/** Une valeur numérique de SEUILS_PAR_DEFAUT (interpretation-config.js). */
const CONFIG = lire('js', 'interpretation-config.js');
const pct = (bloc, cle) => {
    const zone = bloc ? tranche(CONFIG, `${bloc}: {`) : CONFIG;
    const m = zone.match(new RegExp(`\\b${cle}:\\s*([0-9.]+)`));
    expect(m, `${bloc ? bloc + '.' : ''}${cle} introuvable`).toBeTruthy();
    return Math.round(parseFloat(m[1]) * 100);
};

describe('#1152 lot 2c bis · le Suivi', () => {
    it('le Suivi a les entrées de la décision, dans cet ordre ; `guide-profil` et `rai-absences` n\'existent plus nulle part', () => {
        expect([...suivi.querySelectorAll(':scope > .carte.accordeon')].map((c) => c.id.replace('accordeon-aide-', ''))).toEqual(SUIVI);
        expect(html).not.toContain('accordeon-aide-guide-profil');
        expect(html).not.toContain('accordeon-aide-rai-absences');
    });

    it('les entrées qui nomment un sous-onglet (« Navigation : Suivi → … ») suivent l\'ordre des sous-onglets de config.js', () => {
        // ↻ « L'en-tête épuré » (7 nov. 2026) : les onglets sont courts ; l'Aide nomme les pages par leur titre long, dans l'ordre des onglets.
        // ↻ Lot 3 « Les pages sans doublons » (7 nov. 2026) : l'Aide nomme les onglets par leur libellé court.
        const onglets = titresDesPagesDansLOrdre(lire('js', 'config.js'), 'suivi').map(auxLibellesCourts);
        expect(onglets).toContain('Profils');
        // Note (#1152, lot 2d, 28 oct. 2026) : cet essai lit l'ordre de la constante SUIVI, pas celui de la page ; l'essai
        // précédent, qui lit la page, couvre l'ordre. Sans conséquence aujourd'hui.
        const rangs = SUIVI.map((id) => texteDe(id).match(/Navigation : Suivi › (.+?)(?:,|$| [A-ZÀ-Ý«])/))
            .filter(Boolean)
            .map((m) => onglets.findIndex((o) => m[1].startsWith(net(o))));   // ↻ 10 déc. 2026 : « Services d’aide » porte une apostrophe, que `net` ramène comme dans le texte de l'Aide
        expect(rangs.length).toBeGreaterThanOrEqual(6);
        expect(rangs).not.toContain(-1);
        expect(rangs).toEqual([...rangs].sort((x, y) => x - y));
    });

    it('aucune entrée du Suivi ne parle de l\'ancien écran, de l\'onglet « Aperçu » ni du risque', () => {
        // Retouche du 28 oct. (verdict de Cowork) : « seul endroit » était faux (la Liste se trie par colonnes, etudiants.js) ;
        // « urgence » est le nom d'une fonction, le vocabulaire qui jugeait l'élève (#821).
        const interdits = /sidebar|barre latérale|3 sections|voir formules|navigation : aperçu|risque|seul endroit|urgence|Préc\.|Suiv\./i;
        const fautives = SUIVI.map((id) => [id, texteDe(id)])
            .filter(([, t]) => interdits.test(t))
            .map(([id, t]) => `${id} : ${t.match(interdits)[0]}`);
        expect(fautives).toEqual([]);
    });

    it('chaque libellé cité entre « » (profil, interventions, Animation) existe à l\'écran, hors de l\'Aide', () => {
        // Un renvoi à une autre entrée de l'Aide n'est pas un libellé d'écran : les titres sont lus dans la page. Une
        // valeur coupée s'écrit « … » : chaque morceau fixe est cherché.
        const titresAide = new Set([...aide.querySelectorAll('.carte.accordeon h3')].map((h) => net(h.textContent).replace(/^▼ /, '')));
        const absents = [];
        let cites = 0;
        for (const id of ['profil-etudiant', 'planifier-rai', 'tirage-sort']) {
            for (const m of texteDe(id).matchAll(/« ([^»]+?) »/g)) {
                if (titresAide.has(m[1])) continue;
                for (const libelle of m[1].split('…').map((x) => x.trim()).filter(Boolean)) {
                    cites++;
                    if (!pageHorsAide.includes(libelle) && !sourceHorsAide.includes(libelle) && !codeJs.includes(libelle)) absents.push(`${id} : ${libelle}`);
                }
            }
        }
        expect(cites).toBeGreaterThan(45);
        expect(absents).toEqual([]);
    });

    it('chaque renvoi du Suivi à une autre entrée (« voir « … » ») nomme un titre de l\'Aide, et la FAQ suit le titre neuf', () => {
        const titresAide = new Set([...aide.querySelectorAll('.carte.accordeon h3')].map((h) => net(h.textContent).replace(/^▼ /, '')));
        const renvois = SUIVI.flatMap((id) => [...texteDe(id).matchAll(/voir « ([^»]+?) »/g)].map((m) => m[1]));
        expect(renvois.length).toBeGreaterThanOrEqual(5); // 5 depuis la carte RàI du 30 oct. : le plancher garde le test de la vacuité
        expect(renvois.filter((r) => !titresAide.has(r))).toEqual([]);
        expect(net(entree('diagnostics').querySelector('h3').textContent).replace(/^▼ /, '')).toBe('Les mots qui décrivent A et C');
        expect(net(aide.textContent)).not.toContain('Comprendre les diagnostics automatiques');
    });
});

// Le vrai `determinerNiveauRaiPedagogique` sur un groupe de deux, même banc que `sentinelle-731` : `evaluations` du groupe,
// `A` de l'élève témoin, deux travaux dus.
const DA_BANC = '2000003', DA_AUTRE = '2000001';
const COPIE_DE_L_AUTRE = { id: 'E1', etudiantDA: DA_AUTRE, productionId: 'P1', noteFinale: 80, niveauFinal: 'M', echelleId: 'E0', ponderationCouverte: 100, verrouillee: true,
    dateEvaluation: '2026-02-02T12:00:00.000Z', retroactionFinale: 'R.', criteres: [{ critereId: 'c1', critereNom: 'Structure', niveauSelectionne: 'M' }, { critereId: 'c2', critereNom: 'Nuance', niveauSelectionne: 'M' }] };
function niveauRaiDuBanc({ evaluations, A }) {
    const clone = (x) => JSON.parse(JSON.stringify(x));
    const store = {
        test_evaluationsSauvegardees: clone(evaluations),
        test_productions: [{ id: 'P1', titre: 'Analyse 1', type: 'travail', ponderation: 50, dateEcheance: '2026-02-01' }, { id: 'P2', titre: 'Analyse 2', type: 'travail', ponderation: 50, dateEcheance: '2026-02-01' }],
        test_echellesTemplates: [{ id: 'E0', nom: 'IDME0', niveaux: [{ code: 'I', min: 0, max: 64, valeurCalcul: 40 }, { code: 'D', min: 65, max: 74, valeurCalcul: 65 }, { code: 'M', min: 75, max: 84, valeurCalcul: 75 }, { code: 'E', min: 85, max: 100, valeurCalcul: 100 }] }],
        test_grillesTemplates: [{ id: 'G1', nom: 'Dépistage', criteres: [{ id: 'c1', nom: 'Structure', ponderation: 50, niveauSOLO: 'multistructurel' }, { id: 'c2', nom: 'Nuance', ponderation: 50, niveauSOLO: 'relationnel' }] }],
        test_groupeEtudiants: [{ da: DA_BANC, nom: 'Témoin', prenom: 'Fictif', groupe: '01' }, { da: DA_AUTRE, nom: 'Autre', prenom: 'Fictif', groupe: '01' }],
        infoCours: { id: 'GC1', groupe: '01', _groupeCoursId: 'GC1' }
    };
    const MODULES = ['js/interpretation-config.js', 'js/contexte-qualification.js', 'js/profil-etudiant-calculs.js', 'js/profil-etudiant-helpers.js'];
    const db = { getSync: (k, d) => (k in store ? clone(store[k]) : (d !== undefined ? d : null)), setSync: (k, v) => { store[k] = clone(v); }, get: async () => null, set: async () => {} };
    const win = { addEventListener() {}, removeEventListener() {}, obtenirTrimestreId: () => 'test', dateLocaleYMD: () => '2026-02-10' };
    const classes = { add() {}, remove() {}, contains() { return false; } };
    const globaux = {
        document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ style: {}, classList: classes }), addEventListener() {}, body: { classList: classes }, documentElement: {}, readyState: 'complete' },
        db,
        cle: (k) => (String(k).startsWith('test_') ? k : 'test_' + k),
        obtenirDonneesSelonMode: (k) => { const n = 'test_' + String(k).replace(/^test_/, ''); return n in store ? clone(store[n]) : []; },
        obtenirPreference: (n) => (n === 'grilleReferenceDepistage' ? 'G1' : null),
        definirPreference() {},
        echapperHtml: (s) => String(s == null ? '' : s),
        obtenirTypePratiqueActive: () => 'sommative',
        estEtudiantExclu: () => false,
        filtrerEtudiantsParMode: (a) => a,
        estModeeLectureSeule: () => false,
        obtenirEtudiantsCoursActif: () => clone(store.test_groupeEtudiants),
        calculerTousLesIndices: (da) => (da === DA_BANC ? { A, C: 0, P: 0, M: A / 2, noteConstructible: false } : { A: 100, C: 100, P: 80, M: 100, noteConstructible: true }),
        obtenirEcheanceEffective: (p) => ({ date: p.dateEcheance || null, assignee: true }),
        resoudreModeleParId: (type, id) => clone(store['test_' + (type === 'echelle' ? 'echellesTemplates' : 'grillesTemplates')].find((m) => m.id === id) || null),
        accordTermeProduction: (m) => m,
        obtenirTermeProduction: () => 'travail',
        anonymiserNom: undefined
    };
    for (const f of MODULES) {
        for (const m of lire(f).matchAll(/^\s*window\.([A-Za-z_$][\w$]*)\s*=/gm)) {
            if (!(m[1] in globaux) && !/^[A-Z]/.test(m[1]) && m[1] !== 'SEUILS_PAR_DEFAUT') globaux[m[1]] = (...a) => win[m[1]](...a);
        }
    }
    chargerPredicatsCopie(win);
    MODULES.forEach((f) => chargerScript(f, globaux, win));
    return win.determinerNiveauRaiPedagogique(DA_BANC);
}

describe('#1152 lot 2c bis · ce que les entrées affirment, lu dans le code', () => {
    it('rai : D13 mot pour mot', () => {
        expect(texteDe('rai')).toContain('Elle dépiste des difficultés et classe des niveaux de besoin, pour éclairer et soutenir tes décisions d\'intervention et d\'accompagnement.');
    });

    it('rai et patterns : les bornes du niveau sont les repères de l\'échelle que lit `determinerNiveauRaiPedagogique` (décision du 30 oct. 2026)', () => {
        const calculs = lire('js', 'profil-etudiant-calculs.js');
        const niveau = tranche(calculs, 'function determinerNiveauRaiPedagogique(', '\nfunction ');
        // Lot 3 des seuils (30 oct. 2026) : le niveau lit la ligne, tirée de l'échelle ; les bornes de l'échelle sont aussi celles du pattern.
        expect(niveau).toContain('classerNiveauAuCritere(');
        expect(niveau).toContain('window.ligneDeReussite()');
        expect(tranche(calculs, 'function identifierPatternActuel(', '\nfunction ')).toContain('window.bornesDepistage()');
        expect(niveau).not.toContain('idme.');
        // Aucun champ de l'écran ni des préférences n'écrit de seuil de performance : les repères se posent sur l'échelle.
        expect(html + lire('js', 'preferences-v2.js')).not.toMatch(/idme\.(insuffisant|developpement)|seuil-idme/);
        // Lot 3 des seuils : les textes validés le 30 oct. ; la garde du modèle lui-même vit dans sentinelle-niveau-au-critere-2026-10-30.test.js.
        expect(texteDe('rai')).toContain('Ce seuil est le « Seuil minimal de réussite » de l\'échelle de tes productions');   // ↻ 19 nov. 2026 : noms des seuils (décision de Grégoire)
        expect(texteDe('rai')).not.toMatch(/\b(64|75) %/);
        // Retouche 2 du lot 2 (constat 1) : la moitié « texte » de cette sentinelle gardait la règle retirée.
        expect(texteDe('patterns')).toContain('Les autres nomment le besoin sans fixer le niveau (voir la carte juste au-dessus).');
        expect(texteDe('patterns')).not.toContain('groupe-cours');
        expect(texteDe('patterns')).not.toMatch(/Le niveau suit une seule règle|donnent le niveau [123]/);
    });

    // Consigne du 30 oct. 2026 (`CONSIGNE-LOT-2026-10-30-nouvelles-1227-et-aide.md`, § 2) : plus aucun texte d'aide ne disait
    // ce niveau 3. Le texte est lié à ce que rend le code, pas seulement à sa présence.
    // Lot 3 des seuils (30 oct. 2026) : la phrase « Seule Non-participation… » est périmée par le modèle au critère ; le texte validé
    // la remplace, et il reste lié à ce que rend le code.
    // Décision de Grégoire du 9 nov. 2026 (13 h 44, #731) : une assiduité CONNUE sans copie le donne, 0 % compris (l'absent·e
    // à toutes les séances passées) ; sans séance passée (inconnue), « En attente ».
    it('patterns : « Non-participation » donne le niveau 3, et c\'est une assiduité connue sans copie qui le donne', () => {
        const present = niveauRaiDuBanc({ evaluations: [COPIE_DE_L_AUTRE], A: 100 });
        expect(present).toMatchObject({ niveau: 3, pattern: 'Non-participation' });
        expect(niveauRaiDuBanc({ evaluations: [COPIE_DE_L_AUTRE], A: 0 })).toMatchObject({ niveau: 3, pattern: 'Non-participation' });
        expect(niveauRaiDuBanc({ evaluations: [COPIE_DE_L_AUTRE], A: null })).toMatchObject({ niveau: 0, label: 'En attente' });
        expect(texteDe('patterns')).toContain('« Non-participation » le niveau 3.');
    });

    it('patterns : chaque ligne est la condition de `identifierPatternActuel`', () => {
        const calculs = lire('js', 'profil-etudiant-calculs.js');
        const fn = tranche(calculs, 'function identifierPatternActuel(', '\nfunction ');
        expect(fn).toMatch(/performancePAN3 < bornes\.bas\) \{\s*return 'Difficulté persistante';/);
        expect(fn).toMatch(/bornes\.maitrise !== null && performancePAN3 < bornes\.maitrise && aUnDefi\) \{\s*return 'Difficulté émergente';/);
        expect(fn).toMatch(/if \(aUnDefi\) \{\s*return 'Défi spécifique';/);
        const t = texteDe('patterns');
        expect(t).toContain('Difficulté persistante : une performance sous le seuil minimal de réussite (sans ce seuil, sous la note de passage)');   // ↻ 19 nov. 2026 : noms des seuils (décision de Grégoire)
        expect(t).toContain('Difficulté émergente : sous le seuil de maîtrise, avec au moins un défi');   // ↻ 19 nov. 2026 : noms des seuils (décision de Grégoire)
        expect(t).toContain('Défi spécifique : au seuil de maîtrise ou au-dessus, avec au moins un défi');   // ↻ 19 nov. 2026 : noms des seuils (décision de Grégoire)
        expect(t).toContain('Stable : aucun défi, et une performance au seuil minimal de réussite ou au-dessus');   // ↻ 19 nov. 2026 : noms des seuils (décision de Grégoire)
        expect(t).not.toMatch(/Action :|RàI et mobilisation/);
    });

    it('le seuil de défi, la fenêtre et la progression sont les défauts du code et de l\'écran', () => {
        const defi = pct(null, 'defiSpecifique');
        // ↻ 27 nov. 2026 (fiche 7 du lot « Suivi ») : le seuil de défi part du seuil de maîtrise de l'échelle.
        // ↻ 1.278 (lot C des traces, C-A3 et C-A4 validés par Grégoire le 16 déc. 2026) : seul l'IPB (suivi-apprentissage)
        // nomme encore ce réglage ; le profil et les patterns disent la règle du dernier niveau.
        // puis (voie 2, même jour) le réglage est retiré : l'IPB compare au seuil de maîtrise de l'échelle.
        // ↻ 1.279 (IPB par critère, règle C choisie par Grégoire le 16 déc. 2026 ; texte PROPOSÉ, à valider) : l'IPB suit un
        // critère à la fois et compare son NIVEAU au seuil de maîtrise ; le réglage « Progression des artefacts » est retiré.
        expect(texteDe('suivi-apprentissage')).toContain('où un même critère reste sous le seuil de maîtrise de ton échelle');
        expect(texteDe('profil-etudiant')).toContain('classe chaque critère du cours par son dernier niveau');
        expect(texteDe('patterns')).toContain('un critère est un défi quand son dernier niveau est sous le seuil minimal de réussite de l\'échelle');
        for (const id of ['profil-etudiant', 'patterns', 'suivi-apprentissage']) {
            expect(texteDe(id), id).not.toContain(`(${defi} % par défaut`);
        }
        for (const id of ['profil-etudiant', 'patterns', 'suivi-apprentissage']) expect(texteDe(id), id).not.toContain('Seuil de défi spécifique');
        // 30 oct. 2026 : les champs n'ont plus de `value` en dur ; `preferences-v2.js` les remplit depuis la source.
        const fenetre = pct(null, 'nombreProductionsAnalyse') / 100;
        expect(doc.getElementById('v2-pref-fenetre-patterns').getAttribute('value')).toBeNull();
        expect(doc.getElementById('v2-seuil-progression'), 'réglage retiré à la 1.279').toBeNull();
        const t = texteDe('suivi-apprentissage');
        expect(t).toContain(`derniers résultats regardés (${fenetre} par défaut ; Suivi › Dépistage, carte « Les constats »)`);
        expect(t).not.toContain('Progression des artefacts');
        expect(t).toContain('La direction compare les deux derniers niveaux de ce critère');
    });

    it('suivi-apprentissage : la carte suit le réglage SOLO de `criteresSuiviFondations`', () => {
        const helpers = lire('js', 'profil-etudiant-helpers.js');
        expect(helpers).toMatch(/function criteresSuiviFondations\(grille\) \{\s*const surveilles = criteresSurveillesParDepistage\(grille\);\s*if \(!etiquettesSOLOLuesParDepistage\(\)\) return surveilles;\s*return surveilles\.filter\(c => \(c\.niveauSOLO \|\| 'multistructurel'\) === 'multistructurel'\);/);
        const t = texteDe('suivi-apprentissage');
        expect(t).toContain('il ne lit que les critères multistructurels de cette grille (un critère sans étiquette compte comme tel, « Aucun » l\'écarte) ; décochée, il lit tous les critères.');
        // ↻ 27 nov. 2026 (fiche 7 du lot « Suivi », texte de Grégoire) : la parenthèse du seuil de défi nomme le seuil de
        // maîtrise de l'échelle, son point de départ ; elle seule est admise, l'ancien sens reste refusé.
        // ↻ 1.278 (16 déc. 2026) : réglage retiré ; la seule mention admise devient « sous le seuil de maîtrise de ton échelle ».
        // ↻ 1.280, lot 3 (17 déc. 2026) : la phrase M3, validée mot pour mot par Grégoire, dit aussi « sous le seuil de
        // maîtrise » (le même seuil, sans le redire « de ton échelle ») ; elle seule s'ajoute à ce qui est admis.
        const M3 = 'Quand un même critère reste sous le seuil de maîtrise plusieurs productions de suite, la cible nomme ce critère.';
        expect(t.split(M3).length - 1, 'la phrase M3 est dans l\'entrée, une fois').toBe(1);
        expect(t.split(M3).join('').split('sous le seuil de maîtrise de ton échelle').join('')).not.toMatch(/organiser, être rigoureux|seuil de maîtrise|prof de chimie/);
    });

    it('profil : les paliers du badge et le rappel « Mobilisation » lisent les trois champs (décision du 30 oct. 2026)', () => {
        const qualif = lire('js', 'contexte-qualification.js');
        for (const borne of ['excellent', 'bon', 'acceptable']) expect(qualif).toContain(`A >= s.${borne} && C >= s.${borne}`);
        const affichage = lire('js', 'profil-etudiant-sections-affichage.js');
        expect(affichage).toMatch(/window\.sousLePalierRares\(aVal\)\) alertes\.push\('Assiduité '/);
        expect(affichage).not.toMatch(/aVal < \d+/);
        const t = texteDe('profil-etudiant');
        expect(t).toContain('suit les trois bornes réglées dans Suivi › Dépistage, que A et C doivent atteindre ensemble');   // ↻ Lot 3 « Les pages sans doublons » (7 nov. 2026) : l'Aide nomme les onglets par leur libellé court.
        expect(t).toContain('paraît dès que A ou C passe sous « Absences rares »');
    });

    it('profil : la bande à deux lignes et les neuf sections, lues dans `SECTIONS_PROFIL` (« Cibles » : lots 3 et 4 « Par standards », 21 nov. 2026)', () => {
        const affichage = lire('js', 'profil-etudiant-sections-affichage.js');
        const table = tranche(affichage, 'const SECTIONS_PROFIL = [', '];');
        const libelles = [...table.matchAll(/libelle: '([^']+)'/g)].map((m) => m[1]);
        expect(libelles).toHaveLength(9);   // ↻ #1423 : « Progression temporelle ACP » n'est plus un onglet · ↻ lot A de la 1.275 (14 déc. 2026) : « Traces d’apprentissage »
        const t = texteDe('profil-etudiant');
        expect(t).toContain('jusqu\'à neuf sections en boutons');
        // Les sections, dans l'ordre de la rangée.
        const dites = [...entree('profil-etudiant').querySelectorAll('li > strong')].map((s) => net(s.textContent).replace(/^« | »$/g, ''));
        expect(dites).toEqual(libelles.map(net));   // ↻ lot A de la 1.275 : « Traces d’apprentissage » porte une apostrophe
        // Les icônes « i » : les sections dont `aide` n'est pas nul.
        const avecAide = [...table.matchAll(/libelle: '([^']+)'[^\n]*aide: '[a-z]+'/g)].map((m) => m[1]);
        // ↻ 8 déc. 2026 (décision de Grégoire) : l'« i » de l'Accompagnement part, doublon de l'infobulle `profil-accompagnement`.
        expect(avecAide).toEqual(['Engagement ACP', 'Développement des habiletés']);
        expect(t).toContain('L\'icône « i » d\'« Engagement ACP », de « Développement des habiletés » et d\'« Accompagnement » explique leurs calculs.');
        // #803 : l'astuce de l'étoile survit à la fusion.
        expect(t).toContain('la modalité réglée dans ta pratique');
        expect(t).toMatch(/L'étoile[^.]*jeton de reprise ou de délai/);
    });

    it('tableau-bord : les filtres de « Détails » sont ceux de `tableau-bord-apercu.js`', () => {
        const tdb = lire('js', 'tableau-bord-apercu.js');
        expect(tdb).toContain('{ id: \'P\', label: \'P < \' + formaterPourcentage(window.borneBassePerformance(reperesP)) }');
        expect(tdb).toContain('{ id: \'rai\', label: \'RàI 2-3\' }');
        expect(tdb).toContain('{ id: \'suivi\', label: \'Suivi\' }');
        expect(tdb).toContain('label: \'A ou C < \' + formaterPourcentage(window.borneBasseAssiduiteCompletion())');
        const t = texteDe('tableau-bord');
        expect(t).toContain('Les filtres sur P, sur A ou C, « Suivi » et « RàI 2-3 » se combinent');
        expect(t).toContain('Le filtre sur P part du « Seuil minimal de réussite » de ton échelle, ou de la note de passage sans ce seuil ; celui sur A ou C, du palier le plus bas réglé dans Suivi › Dépistage.');   // ↻ Lot 3 « Les pages sans doublons » (7 nov. 2026) : l'Aide nomme les onglets par leur libellé court.
        expect(t).toContain('Navigation : Suivi › Groupe');
        // Les mots de Grégoire (28 oct., 12 h 07) ⟷ le tri de `appliquerFiltres` : sans filtre, l'ordre alphabétique ; avec
        // filtres, un score qui s'ADDITIONNE d'un filtre à l'autre (« cumulent ») et range le plus grand en tête.
        const filtrer = tranche(tdb, 'function appliquerFiltres(', '\nfunction ');
        const sansFiltre = tranche(filtrer, 'if (_filtresActifs.length === 0)', 'return;');
        expect(sansFiltre).toMatch(/localeCompare/);
        expect(filtrer).toMatch(/for \(var i = 0; i < _filtresActifs\.length; i\+\+\)/);
        expect((filtrer.match(/score \+= /g) || []).length).toBe(4);
        expect(filtrer).toMatch(/var diff = urgence\(b\) - urgence\(a\);/);
        expect(t).toContain('se combinent : ils ne gardent que les étudiant·es qui répondent à tous, et mettent en tête ceux qui cumulent les plus grands écarts ; sans filtre, l\'ordre est alphabétique.');
    });

    it('les quatre titres neufs sont ceux que Grégoire a validés (28 oct. 2026, 12 h 07, « on garde »)', () => {
        const titre = (id) => net(entree(id).querySelector('h3').textContent).replace(/^▼ /, '');
        // ↻ 23 déc. 2026 (#1237) : le quatrième titre validé, « Questions flash, tirage au sort et équipes », nomme maintenant
        // le quatrième outil : « … équipes et modélisation », validé par Grégoire le 23 déc. 2026, 14 h 16.
        // ↻ 27 déc. 2026 (tableau blanc, lot A) : l'outil s'appelle « Tableau blanc » ; le titre le suit (mots soumis à Grégoire).
        expect(['tableau-bord', 'profil-etudiant', 'diagnostics', 'tirage-sort'].map(titre)).toEqual([
            'Consulter le suivi du groupe', 'Lire le profil d\'un·e étudiant·e', 'Les mots qui décrivent A et C',
            // ↻ 27 déc. 2026 (onglet Animation) : le titre prend l'ordre des sous-onglets de l'onglet Animation, le tableau blanc en tête (texte A5, soumis à Grégoire).
            'Tableau blanc, questions flash, tirage au sort et équipes',
        ]);
        for (const id of ['tableau-bord', 'profil-etudiant', 'diagnostics', 'tirage-sort']) {
            const avant = html.slice(0, html.indexOf(`id="accordeon-aide-${id}"`));
            expect(avant.slice(avant.lastIndexOf('<!--')), id).toContain('validé par Grégoire le 28 oct. 2026 à 12 h 07');
        }
    });

    // ↻ 23 nov. 2026 (décision de Grégoire, 22 nov., 20 h 51) : la case « Reporter les présences… » est retirée de
    // l'écran (js/interventions.js, #1304) ; le paragraphe de l'Aide qui la décrivait part avec elle.
    it('planifier-rai : la durée par défaut est celle du champ ; l\'Aide ne décrit plus la case de report, retirée de l\'écran', () => {
        const interv = lire('js', 'interventions.js');
        const duree = interv.match(/id="interventionDuree"[^>]*value="\$\{intervention\.duree \|\| (\d+)\}"/)[1];
        const t = texteDe('planifier-rai');
        expect(t).toContain(`« Durée (périodes) », ${duree} par défaut`);
        expect(interv).not.toContain('caseReport');
        expect(t).not.toMatch(/Reporter les présences|pose une question|Le report se fait une seule fois|reçoivent une absence motivée/);
        expect(t).not.toMatch(/2 heures|transfère automatiquement|se propagent/);
    });

    it('snapshots : une correction refait les captures concernées ; « Recalculer les captures » les refait toutes (#1175, puis 8 nov. 2026)', () => {
        expect(lire('js', 'snapshots.js')).toContain('une capture déjà écrite garde son C jusqu\'à « Recalculer les captures »');
        expect(pageHorsAide).toContain('Recalculer les captures');
        const t = texteDe('snapshots');
        // 8 nov. 2026 (mots validés par Grégoire) : « garde ses valeurs » ne tenait plus depuis que les corrections refont les captures.
        expect(t).not.toContain('Une capture déjà prise garde ses valeurs.');
        expect(t).toContain('les captures concernées sont refaites d\'elles-mêmes');
        expect(t).not.toMatch(/ponctuel|24h|heures/);
    });
});
