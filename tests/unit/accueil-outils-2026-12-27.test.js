import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// « TES OUTILS », À COMPOSER SOI-MÊME (27 déc. 2026, visé pour la 1.307)
// plans de travail/CONSIGNE-2026-12-27-tes-outils-a-composer.md
//  1. La banque se LIT dans `configurationsOnglets` ; chaque sous-onglet a sa description et son dessin.
//  2. Ce qui est rangé : clé absente, abîmée, écran disparu, doublons, liste vide.
//  3. Les récentes : deux au plus, jamais une carte déjà choisie ; cinq secondes ; jamais dans la démo.
//  4. Déplacer, retirer, ajouter.
//  5. La clé est globale ; à la fusion de deux codex, celle de l'appareil reste.
// Aucune donnée d'élève : des identifiants d'écrans seulement.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lireSource = (f) => readFileSync(path.join(racine, f), 'utf8');

/** `configurationsOnglets`, évaluée depuis le vrai config.js (protégé : lu, jamais recopié ici). */
function configurationsReelles() {
    const source = lireSource('js/config.js');
    const debut = source.indexOf('const configurationsOnglets = {');
    const fin = source.indexOf('\n};', debut);
    return new Function(source.slice(debut, fin + 3) + '\nreturn configurationsOnglets;')();
}
const CONFIG = configurationsReelles();

function charger({ store = {}, local = {}, refuser = false } = {}) {
    const ecritures = [];
    const db = { getSync: (k, d) => (k in store ? store[k] : d) };
    const localStorage = {
        getItem: (k) => (k in local ? local[k] : null),
        setItem: (k, v) => { local[k] = String(v); }
    };
    const window = {
        localStorage,
        sauvegarderDonneesSelonMode: (k, v) => { ecritures.push([k, v]); if (refuser) return false; store[k] = v; return true; }
    };
    chargerScript('js/accueil-outils.js', { db, configurationsOnglets: CONFIG, COMPARATEUR_VISIBLE: true }, window);
    return { A: window.AccueilOutils, store, local, ecritures };
}

const { A } = charger();
const P = A.pur;
const BANQUE = P.banque(CONFIG, {});
const PAR_ID = P.index(BANQUE);

afterEach(() => { vi.useRealTimers(); });

/* ------------------------------------------------------------------ 1. La banque */
describe('la banque se lit dans la configuration des onglets', () => {
    it('une carte par sous-onglet de Cadre, Conception, Animation, Évaluation, Suivi et Labo ; ni l’Aide ni les Réglages', () => {
        // ↻ 27 déc. 2026 (onglet Animation) : « Animation » est un onglet principal, à sa place dans la barre, entre Conception et Évaluation.
        expect(BANQUE.map((g) => g.onglet)).toEqual(['calendrier', 'conception', 'animation', 'evaluations', 'suivi', 'labo']);
        const attendues = ['calendrier', 'conception', 'animation', 'evaluations', 'suivi', 'labo'].flatMap((o) => CONFIG[o].map((i) => `${o}-${i.id}`));
        expect([...PAR_ID.keys()]).toEqual(attendues);
        expect([...PAR_ID.keys()].some((id) => /^(aide|reglages|accueil)-/.test(id))).toBe(false);
    });

    it('le titre d’une carte est celui de son onglet : un onglet renommé renomme sa carte', () => {
        expect(PAR_ID.get('conception-carte').titre).toBe(CONFIG.conception.find((i) => i.id === 'carte').label);
        const renommee = P.index(P.banque({ suivi: [{ id: 'saisie', label: 'Assiduité' }] }, {}));
        expect(renommee.get('suivi-saisie').titre).toBe('Assiduité');
    });

    it('TABLE COMPLÈTE : chaque sous-onglet a sa description et son dessin, et le dessin existe dans icons/luciole/', () => {
        const incompletes = [...PAR_ID.values()].filter((c) => !c.complete).map((c) => c.id);
        expect(incompletes, 'ajouter ces écrans à FICHES (js/accueil-outils.js)').toEqual([]);
        const css = lireSource('css/accueil-aujourdhui.css') + lireSource('index.html');
        [...PAR_ID.values()].forEach((c) => {
            expect(c.desc.length, c.id).toBeGreaterThan(5);
            expect(existsSync(path.join(racine, 'icons', 'luciole', c.icone + '.svg')), c.id + ' : ' + c.icone).toBe(true);
            expect(css.includes(`.ico-acc-${c.icone} `), `le masque .ico-acc-${c.icone} manque`).toBe(true);
        });
    });

    it('aucune fiche orpheline : chaque fiche nomme un écran qui existe', () => {
        expect(Object.keys(A.FICHES).filter((id) => !PAR_ID.has(id))).toEqual([]);
    });

    it('un sous-onglet sans fiche paraît quand même : titre seul, dessin « document », marqué incomplet', () => {
        const c = P.index(P.banque({ labo: [{ id: 'neuf', label: 'Écran neuf' }] }, {})).get('labo-neuf');
        expect(c).toMatchObject({ titre: 'Écran neuf', icone: 'document', desc: '', complete: false });
    });

    it('« Exploration » suit COMPARATEUR_VISIBLE ; les quatre outils de l’Animation ont chacun leur carte', () => {
        expect(PAR_ID.has('labo-comparateur')).toBe(true);
        expect(P.index(P.banque(CONFIG, { comparateurVisible: false })).has('labo-comparateur')).toBe(false);
        // ↻ 27 déc. 2026 (onglet Animation) : le tableau blanc, qui n'était qu'un outil de la page Labo › Animation, a son écran et sa carte.
        expect([...PAR_ID.keys()].filter((id) => id.startsWith('animation-'))).toEqual(['animation-tableau-blanc', 'animation-questions', 'animation-tirage', 'animation-equipes']);
        expect(PAR_ID.has('labo-animation')).toBe(false);
        expect(['animation-tableau-blanc', 'animation-questions', 'animation-tirage', 'animation-equipes'].map((id) => PAR_ID.get(id).desc))
            .toEqual(['Montrer et annoter un document', 'Une question tirée de ta banque', 'Un nom au hasard', 'Des équipes de 2, 3 ou 4']);
    });

    it('les huit cartes de départ sont les huit outils d’avant, dans leur ordre, et existent toutes', () => {
        expect(A.DEPART).toEqual(['conception-carte', 'calendrier-trimestre', 'conception-pratiques-notation', 'evaluations-importer',
            'evaluations-annoter', 'suivi-groupe', 'suivi-profil', 'evaluations-tableau']);
        expect(A.DEPART.every((id) => PAR_ID.has(id))).toBe(true);
    });
});

/* ------------------------------------------------------------------ 2. Ce qui est rangé */
describe('ce qui est rangé', () => {
    it('clé absente : les huit de départ', () => {
        expect(P.choisies(null, PAR_ID)).toEqual(A.DEPART);
        expect(P.choisies(undefined, PAR_ID)).toEqual(A.DEPART);
    });

    it('clé abîmée (texte, nombre, liste nue, `cartes` qui n’est pas une liste) : les huit de départ', () => {
        ['abc', 12, ['suivi-saisie'], { version: 1 }, { cartes: 'suivi-saisie' }, { cartes: null }].forEach((v) => {
            expect(P.nettoyer(v), JSON.stringify(v)).toBe(null);
            expect(P.choisies(v, PAR_ID), JSON.stringify(v)).toEqual(A.DEPART);
        });
    });

    it('liste vide : aucune carte (ce n’est pas « absente »)', () => {
        expect(P.choisies({ version: 1, cartes: [] }, PAR_ID)).toEqual([]);
    });

    it('doublons et valeurs qui ne sont pas du texte : écartés, l’ordre gardé', () => {
        expect(P.choisies({ version: 1, cartes: ['suivi-saisie', 3, null, 'suivi-profil', 'suivi-saisie', ''] }, PAR_ID)).toEqual(['suivi-saisie', 'suivi-profil']);
    });

    it('écran disparu : ignoré à l’affichage, GARDÉ au rangement', () => {
        const range = { version: 1, cartes: ['suivi-saisie', 'labo-ecran-retire', 'suivi-profil'] };
        const visibles = P.choisies(range, PAR_ID);
        expect(visibles).toEqual(['suivi-saisie', 'suivi-profil']);
        expect(P.ranger(P.retirer(visibles, 'suivi-saisie'), range, PAR_ID)).toEqual({ version: 1, cartes: ['suivi-profil', 'labo-ecran-retire'] });
    });

    it('ranger sans rien de rangé avant : la liste montrée, version 1', () => {
        expect(P.ranger(['suivi-saisie'], null, PAR_ID)).toEqual({ version: 1, cartes: ['suivi-saisie'] });
    });
});

/* ------------------------------------------------------------------ 2 bis. L'ancienne page Labo › Animation */
// 27 déc. 2026 (onglet Animation) : la 1.307 a pu ranger la carte `labo-animation`. La page n'existe plus : la carte est
// LUE comme le tableau blanc, premier outil de l'onglet. Sans cette traduction, elle disparaîtrait sans bruit.
describe('une carte rangée sous l’ancien nom `labo-animation`', () => {
    it('devient « Tableau blanc », à la même place', () => {
        expect(A.ANCIENS).toEqual({ 'labo-animation': 'animation-tableau-blanc', 'labo-longitudinal': 'suivi-longitudinal' });
        const visibles = P.choisies({ version: 1, cartes: ['suivi-saisie', 'labo-animation', 'suivi-profil'] }, PAR_ID);
        expect(visibles).toEqual(['suivi-saisie', 'animation-tableau-blanc', 'suivi-profil']);
        expect(PAR_ID.get('animation-tableau-blanc').titre).toBe('Tableau blanc');
    });

    // 1er janv. 2027 : « Cheminement » est passé de Labo à Suivi ; un raccourci déjà rangé mène à la page, à la même place.
    it('`labo-longitudinal` devient `suivi-longitudinal`, à la même place', () => {
        expect(P.choisies({ version: 1, cartes: ['suivi-saisie', 'labo-longitudinal', 'suivi-profil'] }, PAR_ID)).toEqual(['suivi-saisie', 'suivi-longitudinal', 'suivi-profil']);
        expect(PAR_ID.get('suivi-longitudinal').titre).toBe('Cheminement');
    });

    it('sans doublon quand le tableau blanc est déjà choisi, avant ou après', () => {
        expect(P.choisies({ version: 1, cartes: ['labo-animation', 'animation-tableau-blanc', 'suivi-profil'] }, PAR_ID)).toEqual(['animation-tableau-blanc', 'suivi-profil']);
        expect(P.choisies({ version: 1, cartes: ['animation-tableau-blanc', 'suivi-profil', 'labo-animation'] }, PAR_ID)).toEqual(['animation-tableau-blanc', 'suivi-profil']);
    });

    it('dans les récentes aussi : traduite, sans doublon, jamais en double d’une carte choisie', () => {
        expect(P.recentesAffichees(['labo-animation', 'animation-tableau-blanc', 'labo-bilan'], [], PAR_ID)).toEqual(['animation-tableau-blanc', 'labo-bilan']);
        expect(P.recentesAffichees(['labo-animation', 'labo-bilan'], ['animation-tableau-blanc'], PAR_ID)).toEqual(['labo-bilan']);
        expect(P.noterRecent(['labo-animation', 'suivi-liste'], 'animation-tableau-blanc')).toEqual(['animation-tableau-blanc', 'suivi-liste']);
    });

    it('RIEN ne s’écrit à la seule ouverture ; le nouveau nom se range au prochain geste', () => {
        const range = { version: 1, cartes: ['suivi-saisie', 'labo-animation'] };
        const m = charger({ store: { outilsAccueil: range }, local: { 'laboCodex.outilsRecents': JSON.stringify(['labo-animation']) } });
        const html = m.A.generer();
        expect(html).toContain('data-id="animation-tableau-blanc"');
        expect(html).not.toContain('data-id="labo-animation"');
        expect(m.ecritures).toEqual([]);
        expect(m.store.outilsAccueil).toBe(range);
        expect(m.local['laboCodex.outilsRecents']).toBe(JSON.stringify(['labo-animation']));
        // Au prochain rangement, la liste part sous le nouveau nom, et l'ancien ne revient pas.
        expect(P.ranger(P.choisies(range, PAR_ID), range, PAR_ID)).toEqual({ version: 1, cartes: ['suivi-saisie', 'animation-tableau-blanc'] });
    });
});

/* ------------------------------------------------------------------ 3. Les récentes */
describe('les deux cartes récentes', () => {
    it('deux au plus, la plus récente d’abord', () => {
        expect(P.recentesAffichees(['labo-bilan', 'suivi-saisie', 'suivi-liste'], [], PAR_ID)).toEqual(['labo-bilan', 'suivi-saisie']);
    });

    it('une carte déjà choisie n’y paraît pas une seconde fois ; la suivante prend sa place', () => {
        expect(P.recentesAffichees(['suivi-groupe', 'labo-bilan', 'suivi-saisie'], A.DEPART, PAR_ID)).toEqual(['labo-bilan', 'suivi-saisie']);
    });

    it('sans récente, rien ne les remplace ; un écran disparu ou une liste illisible ne donnent rien', () => {
        expect(P.recentesAffichees([], A.DEPART, PAR_ID)).toEqual([]);
        expect(P.recentesAffichees(['labo-ecran-retire'], [], PAR_ID)).toEqual([]);
        expect(P.recentesAffichees('abc', [], PAR_ID)).toEqual([]);
    });

    it('noter un écran : en tête, sans doublon, douze au plus', () => {
        expect(P.noterRecent(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c']);
        const treize = Array.from({ length: 13 }, (_, i) => 'e' + i);
        expect(P.noterRecent(treize, 'neuf')).toHaveLength(12);
        expect(P.noterRecent(treize, 'neuf')[0]).toBe('neuf');
    });

    it('l’écran nommé par l’observateur : seul un sous-onglet de la vue étendue compte', () => {
        expect(P.idDeLEcran('vue étendue › conception › conception-carte')).toBe('conception-carte');
        expect(P.idDeLEcran('vue étendue › accueil')).toBe(null);
        expect(P.idDeLEcran('vue simple › classe')).toBe(null);
        expect(P.idDeLEcran('orthopédagogie › dossiers')).toBe(null);
        expect(P.idDeLEcran('')).toBe(null);
        expect(P.estLAccueil('vue étendue › accueil')).toBe(true);
        expect(P.estLAccueil('vue simple › accueil')).toBe(false);
    });

    it('CINQ SECONDES : un écran quitté avant n’est pas récent ; resté affiché, il l’est', () => {
        vi.useFakeTimers();
        const m = charger();
        m.A.ecranOuvert('vue étendue › conception › conception-materiel');   // le premier sous-onglet, affiché d'office
        vi.advanceTimersByTime(4900);
        m.A.ecranOuvert('vue étendue › conception › conception-productions');
        vi.advanceTimersByTime(4999);
        expect(m.local[m.A.CLE_RECENTS]).toBeUndefined();
        vi.advanceTimersByTime(2);
        expect(JSON.parse(m.local[m.A.CLE_RECENTS])).toEqual(['conception-productions']);
        expect(m.ecritures, 'les récentes ne touchent pas au codex').toEqual([]);
    });

    it('la démo, la vue simple, les services et un écran hors de la banque n’inscrivent rien', () => {
        vi.useFakeTimers();
        const demo = charger({ store: { 'demo-actif': 'true' } });
        demo.A.ecranOuvert('vue étendue › suivi › suivi-saisie');
        const hors = charger();
        hors.A.ecranOuvert('vue simple › classe');
        hors.A.ecranOuvert('orthopédagogie › dossiers');
        hors.A.ecranOuvert('vue étendue › aide › aide-commencer');
        hors.A.ecranOuvert('vue étendue › accueil');
        vi.advanceTimersByTime(20000);
        expect(demo.local[demo.A.CLE_RECENTS]).toBeUndefined();
        expect(hors.local[hors.A.CLE_RECENTS]).toBeUndefined();
    });

    it('un localStorage qui refuse (mode privé) ne casse rien', () => {
        vi.useFakeTimers();
        const m = charger();
        m.A.ecranOuvert('vue étendue › suivi › suivi-saisie');
        const win = { localStorage: { getItem: () => { throw new Error('refus'); }, setItem: () => { throw new Error('refus'); } } };
        chargerScript('js/accueil-outils.js', { db: { getSync: (k, d) => d }, configurationsOnglets: CONFIG }, win);
        win.AccueilOutils.ecranOuvert('vue étendue › suivi › suivi-saisie');
        expect(() => vi.advanceTimersByTime(6000)).not.toThrow();
    });
});

/* ------------------------------------------------------------------ 4. Les gestes */
describe('déplacer, retirer, ajouter', () => {
    const L = ['a', 'b', 'c', 'd'];
    it('déplacer : vers l’avant, vers l’arrière, borné ; la liste d’origine n’est pas touchée', () => {
        expect(P.deplacer(L, 'd', 0)).toEqual(['d', 'a', 'b', 'c']);
        expect(P.deplacer(L, 'a', 2)).toEqual(['b', 'c', 'a', 'd']);
        expect(P.deplacer(L, 'b', 99)).toEqual(['a', 'c', 'd', 'b']);
        expect(P.deplacer(L, 'b', -3)).toEqual(['b', 'a', 'c', 'd']);
        expect(L).toEqual(['a', 'b', 'c', 'd']);
    });
    it('déplacer une carte absente l’insère (une carte glissée depuis la banque)', () => {
        expect(P.deplacer(L, 'z', 1)).toEqual(['a', 'z', 'b', 'c', 'd']);
    });
    it('retirer ; ajouter à la fin, jamais deux fois', () => {
        expect(P.retirer(L, 'b')).toEqual(['a', 'c', 'd']);
        expect(P.retirer(L, 'z')).toEqual(L);
        expect(P.ajouter(L, 'z')).toEqual(['a', 'b', 'c', 'd', 'z']);
        expect(P.ajouter(L, 'a')).toBe(L);
    });
});

/* ------------------------------------------------------------------ 5. Le dessin (sans page) */
describe('la section dessinée', () => {
    const texte = (html) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

    it('au premier lancement : les huit cartes seules, aucune récente, aucune carte vide ; rien n’est écrit', () => {
        const m = charger();
        const html = m.A.generer();
        expect((html.match(/class="auj-to-case/g) || []).length).toBe(8);
        expect(html).not.toContain('auj-to-case--recente');
        expect(m.ecritures).toEqual([]);
        expect(html).toContain('title="Personnaliser"');
        expect(html).toContain('aria-label="Personnaliser"');
    });

    it('deux récentes en tête, marquées « Récent », avec « Garder » ; toute la carte est le bouton, sans bouton dedans', () => {
        const m = charger({ local: { 'laboCodex.outilsRecents': JSON.stringify(['labo-bilan', 'suivi-groupe', 'suivi-saisie', 'suivi-liste']) } });
        const html = m.A.generer();
        const cles = [...html.matchAll(/data-cle="([^"]+)"/g)].map((x) => x[1]);
        expect(cles.slice(0, 3)).toEqual(['r:labo-bilan', 'r:suivi-saisie', 'c:conception-carte']);
        expect(cles).toHaveLength(10);
        expect(texte(html)).toContain('Récent');
        expect(html).toContain('aria-label="Garder Bilan"');
        expect(html).toContain('aria-label="Retirer Alignement"');
        expect(html).not.toMatch(/auj-outil-bouton|ouvrirWizardPratique/);
    });

    it('aucune carte choisie : la phrase le dit', () => {
        const m = charger({ store: { outilsAccueil: { version: 1, cartes: [] } } });
        expect(texte(m.A.generer())).toContain('Aucun raccourci choisi. Touche l’icône de réglage pour en ajouter.');
    });

    it('aucun gestionnaire en ligne, aucun emoji', () => {
        const html = charger().A.generer();
        expect(html).not.toMatch(/\son[a-z]+=/);
        expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
    });
});

/* ------------------------------------------------------------------ 6. Le rangement dans le codex */
describe('où la clé vit', () => {
    const liste = (source, nom) => {
        const debut = source.indexOf(nom + ' = [');
        return source.slice(debut, source.indexOf('];', debut));
    };
    it('`outilsAccueil` est globale (CLES_GLOBALES) : elle ne change pas d’un trimestre à l’autre', () => {
        expect(liste(lireSource('js/trimestres.js'), 'const CLES_GLOBALES')).toContain("'outilsAccueil'");
    });
    it('à la fusion de deux codex, celle de l’appareil reste (REGLAGES_DE_L_APPAREIL)', () => {
        expect(liste(lireSource('js/codex.js'), 'var REGLAGES_DE_L_APPAREIL')).toContain("'outilsAccueil'");
    });
    it('un seul écrivain : seul accueil-outils.js nomme la clé pour l’écrire ; le registre la porte', () => {
        expect(lireSource('docs/DATA-OWNERSHIP.md')).toContain('`outilsAccueil`');
        expect(lireSource('js/accueil-outils.js')).toContain("sauvegarderDonneesSelonMode(CLE, ");
        ['js/accueil-aujourdhui.js', 'js/accueil.js', 'js/rapport-bug.js', 'js/orthopedagogie/accueil-ortho.js'].forEach((f) => {
            expect(lireSource(f).includes('outilsAccueil'), f).toBe(false);
        });
    });
    it('l’observateur d’écran prévient le module ; l’accueil lui laisse finir un glissement', () => {
        expect(lireSource('js/rapport-bug.js')).toContain('window.AccueilOutils?.ecranOuvert(ecran)');
        expect(lireSource('js/accueil.js')).toContain('window.AccueilOutils.remettreLeRedessin(afficherAccueil)');
        expect(A.remettreLeRedessin(() => {})).toBe(false);
    });
});
