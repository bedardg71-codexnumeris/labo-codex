import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';
import { tranche } from './_helpers/tranche.js';

// #1381 — LABO › OBSERVATION PASSE À LA FIN DE SUIVI, SOUS LE NOM « DÉPISTAGE » (1.288, lot D).
// Décision de Grégoire, 23 déc. 2026, 8 h 36 et 8 h 37 (Toronto) ; `js/config.js` et `js/navigation.js` ouverts par lui pour
// ce seul déplacement. Consigne : plans de travail/CONSIGNE-2026-12-22-premiers-pas.md, lot D.
//
// VERROUILLÉ ICI, lu dans les fichiers (le geste, dans la vraie page : tests/integration/depistage-dans-suivi-1381.spec.js) :
//   1. config.js : `depistage`, « Dépistage », DERNIÈRE entrée de Suivi ; Labo n'a plus `accompagnement` et s'ouvre
//      sur « Animation » ;
//   2. navigation.js : l'infobulle et l'initialisation suivent, sous `suivi-depistage` ; plus rien sous l'ancien identifiant ;
//   3. index.html : la page est dans la section Suivi, la dernière, et son titre masqué dit « Dépistage » ;
//   4. ce qui y mène : le chemin commun `ouvrirOutilsObservation`, le lien de l'accueil, le parcours « Lire ta classe »,
//      le compteur de pages ;
//   5. les deux textes validés par Grégoire le 23 déc. à 8 h 42, mot pour mot ;
//   6. plus aucune mention de l'ancien chemin dans `js/` ni dans `index.html`, hors Nouvelles publiées et commentaires ;
//   7. l'Aide : les deux cartes de la page ferment l'Aide du Suivi ; l'Aide du Labo compte cinq sous-onglets.
//
// BREAK-TESTS (23 déc. 2026) — journal en fin de fichier.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (...p) => readFileSync(path.join(RACINE, ...p), 'utf8');
const config = lire('js', 'config.js');
const nav = lire('js', 'navigation.js');
const html = lire('index.html');

const entrees = (section) => {
    const bloc = config.match(new RegExp(`'${section}':\\s*\\[([\\s\\S]*?)\\]`))[1];
    return [...bloc.matchAll(/\{ id: '([^']+)', label: (["'])(.*?)\2 \}/g)].map((m) => `${m[1]}:${m[3]}`);
};

/** Le code d'un fichier JS sans ses commentaires (repérés par l'analyseur, pas par une expression). */
function sansCommentairesJs(source) {
    const commentaires = [];
    acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, onComment: (bloc, texte, debut, fin) => commentaires.push([debut, fin]) });
    let out = '', k = 0;
    for (const [debut, fin] of commentaires) { out += source.slice(k, debut); k = fin; }
    return out + source.slice(k);
}
const sansCommentairesHtml = (source) => source.replace(/<!--[\s\S]*?-->/g, '');

// L'ancien chemin sous toutes ses formes : l'identifiant, l'adresse du compteur, la clé de l'infobulle, et le nom de
// la page à côté de « Labo » (les trois flèches relevées par la consigne, une balise ou une entité entre les deux).
const ANCIEN = [
    /labo-accompagnement/,
    /labo\/observation/,
    /naviguerVers\(\s*['"]labo['"]\s*,\s*['"]accompagnement['"]/,
    /Labo(?:\s|&nbsp;|\\u00a0|<[^>]+>)*(?:›|→|>|&rsaquo;|&rarr;|&gt;)(?:\s|&nbsp;|\\u00a0|<[^>]+>)*(?:Outils d(?:\\)?['’]observation|Observation)/,
    /Régler les outils d/,
    /Outils d(?:\\)?['’]observation/
];

describe('#1381 · 1. config.js : « Dépistage » est dans Suivi, Labo s\'ouvre sur « Comparaison »', () => {
    it('Suivi : huit entrées, `depistage` juste avant `longitudinal`, libellé « Dépistage »', () => {
        const suivi = entrees('suivi');
        expect(suivi).toHaveLength(8);   // ↻ 1er janv. 2027 (Grégoire, 8 h 46) : « Cheminement » passe de Labo à la fin de Suivi.
        expect(suivi.slice(6)).toEqual(['depistage:Dépistage', 'longitudinal:Cheminement']);
        expect(suivi.slice(0, 6)).toEqual(['groupe:Groupe', 'liste:Étudiant·es', 'saisie:Présences', 'profil:Profils', 'interventions:Interventions', 'rencontres:Services d’aide']);
    });
    // ↻ 27 déc. 2026 (onglet Animation) : « Animation » a quitté Labo pour devenir un onglet principal ; Labo s'ouvre sur « Exploration », quatre entrées.
    it('Labo : plus d\'« Observation » ; la première page, celle qui s\'ouvre avec l\'onglet, est « Comparaison »', () => {
        const labo = entrees('labo');
        expect(labo.map((e) => e.split(':')[0])).not.toContain('accompagnement');
        expect(labo.map((e) => e.split(':')[1])).not.toContain('Observation');
        expect(labo[0]).toBe('comparateur:Comparaison');   // ↻ 28 déc. 2026 : « Exploration » renommée « Comparaison » (choix de Grégoire)
        expect(labo).toHaveLength(3);   // ↻ 1er janv. 2027 (Grégoire, 8 h 46) : « Cheminement » passe de Labo à la fin de Suivi.
    });
    it('aucune autre section ne porte une entrée `depistage` ou `accompagnement`', () => {
        const toutes = [...tranche(config, 'const configurationsOnglets').matchAll(/\{ id: '([^']+)', label:/g)].map((m) => m[1]);
        expect(toutes.filter((id) => id === 'depistage')).toHaveLength(1);
        expect(toutes).not.toContain('accompagnement');
    });
});

describe('#1381 · 2. navigation.js : l\'infobulle et l\'initialisation suivent', () => {
    it('la table des infobulles nomme `suivi-depistage`, et lui seul', () => {
        expect(nav).toMatch(/'suivi-depistage':\s*'nav-suivi-depistage'/);
        expect(nav).not.toContain('nav-labo-accompagnement');
    });
    it('`suivi-depistage` initialise les réglages (initialiserPreferencesV2), comme la page le faisait dans Labo', () => {
        expect(tranche(nav, "'suivi-depistage': function", '},')).toContain('setTimeout(initialiserPreferencesV2, 100)');
        expect(nav).not.toContain("'labo-accompagnement'");
    });
    it('le filtre masque « Interventions » sur un service, « Services d’aide » ailleurs : « Dépistage » reste (supposition S4 de la consigne)', () => {
        const filtre = tranche(nav, 'function _configurationVisible', 'function _contexteEstService');
        expect(filtre.match(/filter\(/g)).toHaveLength(2);   // le comparateur dans Labo, un seul onglet à la fois dans Suivi : rien d'autre
        expect(filtre).toContain("? 'interventions' : 'rencontres'");
        expect(filtre).not.toContain('depistage');
    });
});

describe('#1381 · 3. index.html : la page est dans Suivi, après les rencontres, sous son nouveau titre', () => {
    const suivi = tranche(html, '<section id="section-suivi"', 'fin section-suivi', { longueurMin: 5000 });
    it('`#suivi-depistage` existe une fois, dans la section Suivi, juste avant « Cheminement »', () => {
        expect(html.match(/id="suivi-depistage"/g)).toHaveLength(1);
        expect(suivi).toContain('<div id="suivi-depistage" class="sous-section">');
        const pages = [...suivi.matchAll(/<div id="(suivi-[a-z-]+)" class="sous-section/g)].map((m) => m[1]);
        expect(pages).toEqual(['suivi-groupe', 'suivi-liste', 'suivi-saisie', 'suivi-profil', 'suivi-interventions', 'suivi-rencontres', 'suivi-depistage', 'suivi-longitudinal']);
    });
    it('l\'ancien identifiant est parti (aucun alias) et Labo n\'a plus la page', () => {
        expect(html).not.toContain('id="labo-accompagnement"');
        const labo = tranche(html, '<section id="section-labo"', 'fin section-labo', { longueurMin: 5000 });
        expect(labo).not.toContain('v2-pref-grille-reference');
        expect([...labo.matchAll(/<div id="(labo-[a-z-]+)" class="sous-section/g)].map((m) => m[1])[0]).toBe('labo-comparateur');   // ↻ 27 déc. 2026 : « Animation » a sa section à elle
    });
    it('le titre masqué de la page dit « Dépistage » ; le contenu a suivi (la grille, les seuils, SOLO, RàI)', () => {
        const page = tranche(suivi, '<div id="suivi-depistage"', undefined, { longueurMin: 5000 });
        expect(page).toContain('<h2 class="u-mb-0 titre-page-masque">Dépistage</h2>');
        for (const id of ['v2-pref-solo', 'v2-pref-grille-reference', 'v2-seuil-risque', 'v2-seuil-fragile', 'v2-seuil-acceptable', 'v2-seuil-bon', 'v2-pref-reponse-groupe', 'v2-pref-rai']) {
            expect(page, id).toContain(`id="${id}"`);
        }
        // ↻ #1424 : quatre cartes, rangées selon ce qu'on cherche à savoir.
        for (const ancre of ['depistage-constats', 'depistage-forces-defis', 'depistage-intervention', 'depistage-affichage']) expect(page, ancre).toContain(`href="#${ancre}"`);
    });
});

describe('#1381 · 4. ce qui mène à la page', () => {
    it('le chemin commun `ouvrirOutilsObservation` ouvre Suivi › Dépistage, et vise la page par son identifiant', () => {
        const apercu = lire('js', 'tableau-bord-apercu.js');
        const f = tranche(apercu, 'function ouvrirOutilsObservation(', 'EXPORTS GLOBAUX');
        expect(f).toContain("naviguerVers('suivi', 'depistage')");
        expect(f).toContain("document.getElementById('suivi-depistage')");
        // Le lien de la grille de dépistage passe par ce même chemin : un seul endroit à tenir.
        expect(apercu).toMatch(/function ouvrirReferenceSoloAccompagnement\(\) \{\s*ouvrirOutilsObservation\('v2-pref-grille-reference'\);/);
    });
    it('le lien « Guides pédagogiques » de l\'accueil ouvre Suivi, puis la page', () => {
        expect(lire('js', 'accueil.js')).toContain('data-action="naviguerAccueilCarte" data-param="suivi|suivi-depistage">Guides pédagogiques</button>');
    });
    it('le parcours « Lire ta classe » reconnaît la page par son nouvel identifiant, aux deux endroits', () => {
        expect(lire('js', 'parcours-lire-ta-classe.js').match(/sousSectionVisible\('suivi-depistage'\)/g)).toHaveLength(2);
    });
    it('le compteur de pages : une adresse sous /etendue/suivi/, plus rien sous l\'ancienne', () => {
        const mesure = lire('js', 'mesure-usage.js');
        expect(mesure).toContain("'etendue|suivi|suivi-depistage': '/etendue/suivi/depistage'");
        expect(sansCommentairesJs(mesure)).not.toContain('/etendue/labo/observation');
    });
});

describe('#1381 · 5. les deux textes validés par Grégoire le 23 déc. 2026 à 8 h 42, mot pour mot', () => {
    it('l\'infobulle de la page (↻ #1424 : les quatre cartes ; mots à relire par Grégoire)', () => {
        const hover = lire('js', 'accompagnement-contenu-hover.js');
        expect(hover).toMatch(/'nav-suivi-depistage':\s*'Les réglages du dépistage : les constats, les forces et les défis, l\\'intervention et l\\'affichage\.'/);
    });
    it('le lien : « Régler le dépistage », aux trois endroits qui le posent ; le parcours le cite sous ce nom', () => {
        const liens = (source) => [...source.matchAll(/data-action="ouvrirOutilsObservation"[^>]*>([^<]+)<\/button>/g)].map((m) => m[1]);
        expect(liens(html)).toEqual(['Régler le dépistage']);
        expect(liens(lire('js', 'profil-etudiant-sections-affichage.js'))).toEqual(['Régler le dépistage', 'Régler le dépistage']);
        expect(lire('js', 'parcours-lire-ta-classe.js')).toContain('"Touche « Régler le dépistage »"');
    });
});

describe('#1381 · 5 bis. les points validés par Grégoire le 23 déc. 2026 à 17 h 06', () => {
    const INFOBULLE = 'title="Ouvrir Suivi › Dépistage, où se règlent la grille suivie et les seuils"';
    const combien = (source) => source.split(INFOBULLE).length - 1;

    it('l\'infobulle des trois liens « Régler le dépistage » ne répète plus « dépistage »', () => {
        expect(combien(html)).toBe(1);
        expect(combien(lire('js', 'profil-etudiant-sections-affichage.js'))).toBe(2);
        expect(html).not.toContain('où se règlent le dépistage et ses seuils');
    });

    it('le guide ACP ne promet plus un réglage de l\'unité d\'affichage, qui n\'existe pas', () => {
        expect(lire('js', 'guides-pedagogiques.js')).not.toMatch(/unité d'affichage peut être configurée/);
    });
});

describe('#1381 · 6. plus aucune mention de l\'ancien chemin, hors Nouvelles publiées et commentaires', () => {
    const fichiers = readdirSync(path.join(RACINE, 'js'), { recursive: true })
        .map(String).filter((f) => f.endsWith('.js') && path.basename(f) !== 'changelog-data.js');
    it('le balayage porte sur tout `js/` (plus de 250 fichiers) et sur index.html', () => {
        expect(fichiers.length).toBeGreaterThan(250);
    });
    it('dans `js/`', () => {
        const restes = [];
        for (const f of fichiers) {
            const code = sansCommentairesJs(lire('js', f));
            for (const re of ANCIEN) { const m = code.match(re); if (m) restes.push(`${f} : « ${m[0]} »`); }
        }
        expect(restes).toEqual([]);
    });
    it('dans index.html', () => {
        const page = sansCommentairesHtml(html);
        const restes = ANCIEN.map((re) => page.match(re)).filter(Boolean).map((m) => m[0]);
        expect(restes).toEqual([]);
    });
    it('les Nouvelles déjà publiées ne sont pas réécrites : elles nomment encore la page comme elle s\'appelait', () => {
        expect(lire('js', 'changelog-data.js')).toMatch(/Outils d['’]observation|Labo (?:›|→) Observation/);
    });
    it('le nouveau chemin s\'écrit d\'une seule façon : « Suivi › Dépistage »', () => {
        const page = sansCommentairesHtml(html);
        expect(page.match(/Suivi › Dépistage/g).length).toBeGreaterThanOrEqual(14);
        expect(page).not.toMatch(/Suivi\s*(?:→|>|&rarr;|&gt;)\s*Dépistage/);
        for (const f of fichiers) expect(sansCommentairesJs(lire('js', f)), f).not.toMatch(/Suivi\s*(?:→|>)\s*Dépistage/);
    });
});

describe('#1381 · 7. l\'Aide suit la page', () => {
    const cartes = (id) => {
        const bloc = tranche(tranche(html, `<div id="${id}" class="sous-section">`), '<h2', 'class="sous-section">', { longueurMin: 2000 });
        return [...bloc.matchAll(/id="accordeon-aide-([a-z0-9-]+)"/g)].map((m) => m[1]);
    };
    it('« Options configurables : RàI et SOLO » et « Configurer la grille de critères pour le dépistage », puis le cheminement, ferment l\'Aide du Suivi', () => {
        expect(cartes('aide-suivi').slice(-4)).toEqual(['rencontres', 'rai-solo', 'grille-depistage', 'cheminement']);
        expect(cartes('aide-labo')).toEqual(['labo', 'tirage-sort', 'pan', 'bilan-reflexif']);
    });
    // ↻ 27 déc. 2026 (onglet Animation) : quatre sous-onglets, « Animation » étant devenue un onglet principal.
    // ↻ 1er janv. 2027 : trois, « Cheminement » étant passé dans Suivi.
    it('la vue d\'ensemble du Labo compte trois sous-onglets et ne nomme plus « Observation »', () => {
        const carte = sansCommentairesHtml(tranche(html, 'id="accordeon-aide-labo"', 'id="accordeon-aide-tirage-sort"', { longueurMin: 500 }));
        expect(carte).toContain('<p>Le Labo a trois sous-onglets.</p>');
        expect(carte.match(/<li><strong>/g)).toHaveLength(3);
        expect(carte).not.toContain('Observation');
    });
});

// JOURNAL DES BREAK-TESTS (23 déc. 2026) — chaque mutation posée, lancée, remise (`git diff` vide ensuite).
//   a. config.js : `depistage` remontée avant `rencontres`                         → 1 rouge (§ 1, « la dernière »)
//   b. navigation.js : l'initialisation de `suivi-depistage` retirée               → 1 rouge (§ 2)
//   c. tableau-bord-apercu.js : `naviguerVers('labo', 'accompagnement')` remis     → 2 rouges (§ 4 et § 6)
//   d. grilles.js : « Labo › Outils d’observation » remis dans l'infobulle du badge → 1 rouge (§ 6, dans `js/`)
//   e. index.html : un « Labo → Observation » remis dans la FAQ                     → 2 rouges (§ 6, dans index.html, et le compte de « Suivi › Dépistage »)
