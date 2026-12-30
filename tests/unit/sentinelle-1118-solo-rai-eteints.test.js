/**
 * #1118 (1.288, LOT A) — SOLO ET RàI ÉTEINTS AU DÉPART
 *
 * Décision de Grégoire (19 oct. 2026) : les deux outils sont éteints dans une NOUVELLE installation seulement.
 * Qui avait déjà un trimestre réel garde ce qu'il voyait : l'application écrit `true`, une fois, pour chaque
 * clé absente ; même règle à l'ouverture d'un codex d'avant la 1.288. Une clé présente n'est jamais touchée.
 * Deux invitations mènent AU réglage (mots validés le 22 déc. 2026, 21 h 47) ; l'onglet Accompagnement du
 * profil reste quand RàI est éteint (QF1, 22 déc., 21 h 46).
 *
 * Bancs COMPORTEMENTAUX : la vraie migration sur un magasin de laboratoire, la vraie sauvegarde du panneau,
 * les vraies fonctions du codex. Break-tests joués le 23 déc. 2026 : journal en fin de fichier.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';
import { chargerCodex } from './_helpers/charger-codex.js';
import { tranche } from './_helpers/tranche.js';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const clone = (x) => JSON.parse(JSON.stringify(x));

const DRAPEAU = 'migrationPrefs_1118_defauts_eteints';
const TRIMESTRE_REEL = { id: 'h2027', nom: 'Hiver 2027', dateCreation: '2026-12-01' };
const TRIMESTRE_DEMO = { id: 'demo', nom: 'Démo', isDemo: true };

/** Le magasin de laboratoire et le vrai preferences.js. `refuser(cle)` : l'écriture de cette clé rend false. */
function laboratoire(store = {}, { refuser = () => false, enDemo = false } = {}) {
    const db = {
        getSync: (k, d) => (k in store ? clone(store[k]) : d),
        setSync: (k, v) => { if (refuser(k)) return false; store[k] = clone(v); return true; },
        removeSync: (k) => { delete store[k]; },
        get: async (k, d) => (k in store ? clone(store[k]) : d),
        set: async () => {}
    };
    const win = chargerScript('js/preferences.js', { db }, { estEnModeDemo: () => enDemo });
    return { win, store };
}

describe('#1118 · A1 — les défauts : éteints', () => {
    it('une installation vierge lit RàI et SOLO éteints, et rien n\'est écrit', () => {
        const { win, store } = laboratoire();
        expect(win.obtenirPreference('activerRai')).toBe(false);
        expect(win.obtenirPreference('afficherDescriptionsSOLO')).toBe(false);
        expect(win.obtenirDefautsPreferences()).toMatchObject({ activerRai: false, afficherDescriptionsSOLO: false, invitationRaiMasquee: false, invitationSoloMasquee: false });
        expect(store.preferencesUtilisateur).toBeUndefined();
    });
});

describe('#1118 · A1 — la migration : ce qui était allumé le reste', () => {
    it('installation vierge (aucun trimestre) : rien d\'écrit, drapeau posé', () => {
        const { win, store } = laboratoire();
        const r = win.migrerDefautsEteints1118();
        expect(r).toMatchObject({ effectuee: true, clesPosees: [] });
        expect(store.preferencesUtilisateur).toBeUndefined();
        expect(store[DRAPEAU]).toBe(true);
    });

    it('⭐ un trimestre réel et les clés absentes : `true` pour les deux, les autres préférences intactes', () => {
        const { win, store } = laboratoire({ trimestres: [TRIMESTRE_REEL], preferencesUtilisateur: { modeClair: false } });
        const r = win.migrerDefautsEteints1118();
        expect(r.clesPosees).toEqual(['activerRai', 'afficherDescriptionsSOLO']);
        expect(store.preferencesUtilisateur).toEqual({ modeClair: false, activerRai: true, afficherDescriptionsSOLO: true });
        expect(win.obtenirPreference('activerRai')).toBe(true);
        expect(store[DRAPEAU]).toBe(true);
    });

    it('⭐ un `false` choisi n\'est jamais touché ; la clé absente à côté est posée', () => {
        const { win, store } = laboratoire({ trimestres: [TRIMESTRE_REEL], preferencesUtilisateur: { activerRai: false } });
        win.migrerDefautsEteints1118();
        expect(store.preferencesUtilisateur).toEqual({ activerRai: false, afficherDescriptionsSOLO: true });
    });

    it('la démo seule ne compte pas pour un trimestre : rien d\'écrit', () => {
        const { win, store } = laboratoire({ trimestres: [TRIMESTRE_DEMO] });
        win.migrerDefautsEteints1118();
        expect(store.preferencesUtilisateur).toBeUndefined();
        expect(store[DRAPEAU]).toBe(true);
        expect(win.aUnTrimestreReel([TRIMESTRE_DEMO, TRIMESTRE_REEL])).toBe(true);
        expect(win.aUnTrimestreReel(null)).toBe(false);
    });

    it('⭐ deux démarrages de suite : le premier trimestre créé APRÈS n\'allume rien', () => {
        const { win, store } = laboratoire();
        win.migrerDefautsEteints1118();
        store.trimestres = [TRIMESTRE_REEL];
        const r = win.migrerDefautsEteints1118();
        expect(r.effectuee).toBe(false);
        expect(store.preferencesUtilisateur).toBeUndefined();
        expect(win.obtenirPreference('activerRai')).toBe(false);
    });

    it('une écriture refusée laisse le drapeau non posé ; le démarrage suivant réussit', () => {
        let refus = true;
        const { win, store } = laboratoire({ trimestres: [TRIMESTRE_REEL] }, { refuser: (k) => refus && k === 'preferencesUtilisateur' });
        expect(win.migrerDefautsEteints1118()).toMatchObject({ effectuee: false, erreurs: ['écriture refusée'] });
        expect(store[DRAPEAU]).toBeUndefined();
        refus = false;
        expect(win.migrerDefautsEteints1118().effectuee).toBe(true);
        expect(store.preferencesUtilisateur).toEqual({ activerRai: true, afficherDescriptionsSOLO: true });
    });

    it('⭐ une ancienne copie de secours (assemblage de la 1.288) : drapeau déjà posé, un trimestre réel du fichier garde les deux allumées ; la démo, ou un choix, non', () => {
        const { win, store } = laboratoire({ [DRAPEAU]: true });
        expect(win.garderAllumePourUnTrimestreDAvant([TRIMESTRE_DEMO])).toEqual([]);
        expect(win.garderAllumePourUnTrimestreDAvant(undefined)).toEqual([]);
        expect(store.preferencesUtilisateur).toBeUndefined();
        expect(win.garderAllumePourUnTrimestreDAvant([TRIMESTRE_REEL])).toEqual(['activerRai', 'afficherDescriptionsSOLO']);
        expect(store.preferencesUtilisateur).toEqual({ activerRai: true, afficherDescriptionsSOLO: true });
        const choisi = laboratoire({ preferencesUtilisateur: { activerRai: false, afficherDescriptionsSOLO: false } });
        choisi.win.garderAllumePourUnTrimestreDAvant([TRIMESTRE_REEL]);
        expect(choisi.store.preferencesUtilisateur).toEqual({ activerRai: false, afficherDescriptionsSOLO: false });
        // L'ouverture de l'ancien fichier l'appelle, dans le bloc qui écrit ses trimestres.
        const bloc = tranche(lire('js/import-export.js'), "if (isChecked('configuration')) {", "details.push('Configuration du cours')");
        expect(bloc).toContain('window.garderAllumePourUnTrimestreDAvant?.(parseValeur(donnees.trimestres))');
    });

    it('au démarrage, elle passe APRÈS la migration V3 et l\'enrichissement', () => {
        const lancement = tranche(lire('js/preferences.js'), 'function lancerMigrationAuDemarrage()', 'if (document.readyState');
        const ordre = ['migrerPreferencesV3();', 'enrichirPrefsV3DepuisTrimestres();', 'migrerDefautsEteints1118();'].map((m) => lancement.indexOf(m));
        expect(ordre.every((i) => i > 0)).toBe(true);
        expect(ordre).toEqual(ordre.slice().sort((a, b) => a - b));
    });
});

describe('#1118 · A1, point 3 — l\'enrichissement #429 garde les défauts de sa naissance', () => {
    it('⭐ un `false` choisi n\'est pas pris pour un défaut : le `true` d\'un vieux trimestre ne l\'écrase pas', () => {
        const { win, store } = laboratoire({
            trimestres: [TRIMESTRE_REEL],
            preferencesUtilisateur: { activerRai: false },
            h2027_modalitesEvaluation: { activerRai: true }
        });
        win.enrichirPrefsV3DepuisTrimestres();
        expect(store.preferencesUtilisateur.activerRai).toBe(false);
    });

    it('un `false` légué par un vieux trimestre est toujours recueilli, et la migration #1118 le respecte', () => {
        const { win, store } = laboratoire({ trimestres: [TRIMESTRE_REEL], h2027_modalitesEvaluation: { activerRai: false } });
        win.enrichirPrefsV3DepuisTrimestres();
        win.migrerDefautsEteints1118();
        expect(store.preferencesUtilisateur).toEqual({ activerRai: false, afficherDescriptionsSOLO: true });
    });
});

describe('#1118 · A4 (S1) — dans la démo, une clé absente se lit allumée, sans rien écrire', () => {
    it('lue allumée dans la démo, éteinte dehors ; le magasin ne change pas', () => {
        const demo = laboratoire({}, { enDemo: true });
        expect(demo.win.obtenirPreference('activerRai')).toBe(true);
        expect(demo.win.obtenirPreference('afficherDescriptionsSOLO')).toBe(true);
        expect(demo.win.obtenirToutesPreferences()).toMatchObject({ activerRai: true, afficherDescriptionsSOLO: true });
        expect(demo.store).toEqual({});
        expect(laboratoire().win.obtenirPreference('activerRai')).toBe(false);
    });

    it('un choix fait dans la démo l\'emporte ; les autres préférences ne s\'allument pas', () => {
        const { win } = laboratoire({ preferencesUtilisateur: { activerRai: false } }, { enDemo: true });
        expect(win.obtenirPreference('activerRai')).toBe(false);
        expect(win.obtenirPreference('noteDifferee')).toBe(false);
    });
});

describe('#1118 · A1, point 4 — un codex d\'avant la 1.288', () => {
    let Codex, win;
    const monter = () => {
        const prefs = laboratoire().win;
        win = chargerCodex();
        win.aUnTrimestreReel = prefs.aUnTrimestreReel;
        win.garderAllumeCeQuiLEtait = prefs.garderAllumeCeQuiLEtait;
        Codex = win.Codex;
        // `versionPlusRecente` vit dans js/init-inline.js (global de l'application) : la même règle, posée pour le banc.
        globalThis.versionPlusRecente = (a, b) => {
            const pa = String(a).split('.').map(Number), pb = String(b).split('.').map(Number);
            for (let i = 0; i < Math.max(pa.length, pb.length); i++) { if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0); }
            return false;
        };
    };
    afterEach(() => { delete globalThis.versionPlusRecente; });

    it('⭐ codex 1.287 sans les clés, avec un trimestre réel : `true` pour les deux, dans ce que l\'ouverture écrit', () => {
        monter();
        const donnees = { trimestres: [TRIMESTRE_REEL], preferencesUtilisateur: { modeClair: false } };
        expect(Codex._garderRaiEtSoloDUnCodexDAvant(donnees, { appVersion: '1.287.0' }, null)).toEqual(['activerRai', 'afficherDescriptionsSOLO']);
        expect(donnees.preferencesUtilisateur).toEqual({ modeClair: false, activerRai: true, afficherDescriptionsSOLO: true });
    });

    it('version illisible ou absente : traité comme un codex ancien', () => {
        monter();
        for (const manifeste of [{ appVersion: 'inconnue' }, {}, null]) {
            const donnees = { trimestres: [TRIMESTRE_REEL], preferencesUtilisateur: {} };
            Codex._garderRaiEtSoloDUnCodexDAvant(donnees, manifeste, null);
            expect(donnees.preferencesUtilisateur).toEqual({ activerRai: true, afficherDescriptionsSOLO: true });
        }
    });

    it('⭐ codex 1.288 sans les clés : rien (une nouvelle installation qui n\'a rien choisi)', () => {
        monter();
        for (const version of ['1.288.0', '1.288.1', '1.300.0']) {
            const donnees = { trimestres: [TRIMESTRE_REEL], preferencesUtilisateur: { modeClair: false } };
            expect(Codex._garderRaiEtSoloDUnCodexDAvant(donnees, { appVersion: version }, null)).toEqual([]);
            expect(donnees.preferencesUtilisateur).toEqual({ modeClair: false });
        }
    });

    it('un `false` du fichier n\'est jamais touché ; le drapeau porté par le fichier n\'empêche rien', () => {
        monter();
        const donnees = { trimestres: [TRIMESTRE_REEL], preferencesUtilisateur: { afficherDescriptionsSOLO: false }, [DRAPEAU]: true };
        Codex._garderRaiEtSoloDUnCodexDAvant(donnees, { appVersion: '1.280.0' }, null);
        expect(donnees.preferencesUtilisateur).toEqual({ afficherDescriptionsSOLO: false, activerRai: true });
    });

    it('codex ancien sans trimestre réel : rien', () => {
        monter();
        const donnees = { trimestres: [TRIMESTRE_DEMO], preferencesUtilisateur: {} };
        expect(Codex._garderRaiEtSoloDUnCodexDAvant(donnees, { appVersion: '1.287.0' }, null)).toEqual([]);
        expect(donnees.preferencesUtilisateur).toEqual({});
    });

    it('fichier sans préférences du tout : celles d\'ici sont complétées (un choix d\'ici reste), sans toucher l\'objet lu', () => {
        monter();
        const dIci = { activerRai: false, modeClair: true };
        const donnees = { trimestres: [TRIMESTRE_REEL] };
        Codex._garderRaiEtSoloDUnCodexDAvant(donnees, { appVersion: '1.270.0' }, dIci);
        expect(donnees.preferencesUtilisateur).toEqual({ activerRai: false, modeClair: true, afficherDescriptionsSOLO: true });
        expect(dIci).toEqual({ activerRai: false, modeClair: true });
    });

    it('l\'ouverture appelle la règle AVANT d\'écrire les clés du fichier', () => {
        const ouverture = tranche(lire('js/codex.js'), 'async function chargerCodex(fichierZip)', '// 3. Synchroniser le cache localStorage');
        const regle = ouverture.indexOf('_garderRaiEtSoloDUnCodexDAvant(donnees, manifeste');
        expect(regle).toBeGreaterThan(0);
        expect(regle).toBeLessThan(ouverture.indexOf('var entreesData = Object.entries(donnees)'));
    });

    it('⭐ à la fusion, RàI et SOLO restent ceux d\'ici, même quand les préférences de l\'autre sont prises', () => {
        monter();
        const autre = { activerRai: true, afficherDescriptionsSOLO: false, modeClair: false };
        expect(Codex._raiEtSoloRestentCeuxDIci(autre, { activerRai: false, modeClair: true }))
            .toEqual({ activerRai: false, modeClair: false });   // SOLO absent ici : il le reste
        expect(Codex._raiEtSoloRestentCeuxDIci(autre, null)).toEqual({ modeClair: false });
        expect(Codex._raiEtSoloRestentCeuxDIci(undefined, { activerRai: true })).toBeUndefined();
        expect(autre).toEqual({ activerRai: true, afficherDescriptionsSOLO: false, modeClair: false });
        const fusion = tranche(lire('js/codex.js'), 'function _valeurApresFusion(nomCle', 'function _valeurApresFusionDeLaCle(');
        expect(fusion).toContain("nomCle === 'preferencesUtilisateur' ? _raiEtSoloRestentCeuxDIci(valeur, lue) : valeur");
    });
});

describe('#1118 · A1 — le panneau n\'allume rien sans geste', () => {
    function panneau(prefsEcrites) {
        const elems = { 'v2-pref-rai': { id: 'v2-pref-rai', checked: true }, 'v2-pref-solo': { id: 'v2-pref-solo', checked: true }, 'v2-pref-seuils-visuels': { id: 'v2-pref-seuils-visuels', checked: false } };
        const doc = {
            readyState: 'complete', addEventListener() {}, removeEventListener() {},
            getElementById: (id) => elems[id] || null, querySelector: () => null, querySelectorAll: () => [],
            body: { classList: { add() {}, remove() {}, contains() { return false; } } }, documentElement: {}
        };
        const win = { addEventListener() {}, removeEventListener() {}, dbReady: false, auDbPret() {} };
        chargerScript('js/preferences-v2.js', {
            document: doc, db: { getSync: (k, d) => d, setSync() {} }, cle: (k) => k,
            obtenirPreference: () => null,
            definirPreference: (n, v) => { prefsEcrites[n] = v; return true; },
            ecrireEtAnnoncer: async (k, ecrire) => ecrire(),
            lireGrilleDepistageDuTrimestre: () => ({ id: '' }), ecrireGrilleDepistageDuTrimestre: () => true
        }, win);
        return { win, elems };
    }

    it('⭐ une case voisine touchée, deux cases cochées à l\'écran : ni RàI ni SOLO ne sont écrits', async () => {
        const ecrites = {};
        const { win, elems } = panneau(ecrites);
        await win.sauvegarderPreferencesV2(elems['v2-pref-seuils-visuels']);
        expect(ecrites.afficherSeuilsVisuels).toBe(false);
        expect('activerRai' in ecrites).toBe(false);
        expect('afficherDescriptionsSOLO' in ecrites).toBe(false);
        await win.sauvegarderPreferencesV2();   // sans geste nommé : pareil
        expect('activerRai' in ecrites).toBe(false);
    });

    it('chaque case écrit la sienne, et elle seule', async () => {
        const ecrites = {};
        const { win, elems } = panneau(ecrites);
        await win.sauvegarderPreferencesV2(elems['v2-pref-rai']);
        expect(ecrites.activerRai).toBe(true);
        expect('afficherDescriptionsSOLO' in ecrites).toBe(false);
        elems['v2-pref-solo'].checked = false;
        await win.sauvegarderPreferencesV2(elems['v2-pref-solo']);
        expect(ecrites.afficherDescriptionsSOLO).toBe(false);
    });

    it('les deux cases ne sont plus cochées dans la page ; le chargement les règle sur la préférence', () => {
        const html = lire('index.html');
        for (const id of ['v2-pref-rai', 'v2-pref-solo']) {
            const balise = /<input[^>]*>/.exec(tranche(html, '<input type="checkbox" id="' + id + '"', '</label>'))[0];
            expect(balise).not.toMatch(/\schecked\b/);
            expect(balise).toContain('data-on-change="sauvegarderPreferencesV2"');
        }
        const chargement = tranche(lire('js/preferences-v2.js'), 'function chargerPreferencesDepuisStorage()', 'const seuilsVisuels');
        expect(chargement).toContain("rai.checked = obtenirPreference('activerRai') !== false;");
        expect(chargement).toContain("solo.checked = obtenirPreference('afficherDescriptionsSOLO') !== false;");
    });
});

describe('#1118 · A3 — les deux invitations (mots validés le 22 déc. 2026, 21 h 47)', () => {
    const TEXTE_RAI = 'Luciole peut repérer les étudiant·es qui auraient besoin d\'aide, d\'après leur note du cours à ce jour et leurs critères en difficulté. Ce dépistage adapte le modèle de la Réponse à l\'intervention (RàI). L\'activer ne change aucune note.';
    const TEXTE_SOLO = 'Luciole peut décrire comment l\'étudiant·e relie ses idées dans ses productions, d\'après la taxonomie SOLO. L\'activer ajoute un menu à chaque critère de tes grilles. Les critères créés avant portent « Aucun » : le dépistage ne les surveillera plus tant que tu n\'auras pas choisi leur niveau.';
    const echapper = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

    function monter(prefs, surService = false) {
        const retires = [];
        const invitation = (sorte, dansUneCarte) => ({
            closest: (sel) => (dansUneCarte && sel === '.profil-carte-invitation' ? { remove: () => retires.push('carte-' + sorte) } : null),
            remove: () => retires.push('invitation-' + sorte)
        });
        const doc = { querySelectorAll: (sel) => (sel.indexOf('"solo"') !== -1 ? [invitation('solo', true)] : [invitation('rai', false)]) };
        const win = chargerScript('js/profil-etudiant-helpers.js', {
            document: doc, echapperHtml: echapper, contexteActifEstService: () => surService,
            obtenirPreference: (n) => (n in prefs ? prefs[n] : false),
            definirPreference: (n, v) => { if (prefs.__refus) return false; prefs[n] = v; return true; }
        });
        return { win, retires };
    }

    it('⭐ RàI éteint : le texte validé, « Voir le réglage » vers la case RàI, « Ne plus proposer »', () => {
        const { win } = monter({});
        const html = win.invitationOutilHTML('rai');
        expect(html).toContain('<p class="invitation-outil-texte">' + echapper(TEXTE_RAI) + '</p>');
        expect(html).toContain('data-action="ouvrirOutilsObservation" data-param="v2-pref-rai">Voir le réglage</button>');
        expect(html).toContain('data-action="nePlusProposerOutil" data-param="rai">Ne plus proposer</button>');
        expect(html).not.toContain('Voir mes grilles');
    });

    it('⭐ SOLO éteint : le texte validé, « Voir le réglage » vers la case SOLO, « Voir mes grilles »', () => {
        const { win } = monter({});
        const html = win.invitationOutilHTML('solo');
        expect(html).toContain('<p class="invitation-outil-texte">' + echapper(TEXTE_SOLO) + '</p>');
        expect(html).toContain('data-action="ouvrirOutilsObservation" data-param="v2-pref-solo">Voir le réglage</button>');
        expect(html).toContain('data-action="naviguerVers" data-param="conception" data-param2="grille-criteres">Voir mes grilles</button>');
        expect(html).toContain('data-action="nePlusProposerOutil" data-param="solo">Ne plus proposer</button>');
    });

    it('une porte, jamais un second réglage : aucune case, aucune écriture de la préférence de l\'outil', () => {
        const { win } = monter({});
        const html = win.invitationOutilHTML('rai') + win.invitationOutilHTML('solo');
        expect(html).not.toMatch(/<input|data-on-change|definirPreference/);
        const module = tranche(lire('js/profil-etudiant-helpers.js'), 'const INVITATIONS_OUTILS = {', 'window.nePlusProposerOutil = nePlusProposerOutil;');
        expect(module).not.toMatch(/definirPreference\(def\.preference/);
    });

    it('outil allumé, ou « Ne plus proposer » déjà touché : aucune invitation', () => {
        expect(monter({ activerRai: true }).win.invitationOutilHTML('rai')).toBe('');
        expect(monter({ invitationRaiMasquee: true }).win.invitationOutilHTML('rai')).toBe('');
        expect(monter({ invitationRaiMasquee: true }).win.invitationOutilHTML('solo')).not.toBe('');   // une préférence PAR invitation
        expect(monter({}).win.invitationOutilHTML('autre')).toBe('');
        expect(monter({}, true).win.invitationOutilHTML('rai') + monter({}, true).win.invitationOutilHTML('solo'), 'sur un service : aucune').toBe('');
    });

    it('« Ne plus proposer » écrit SA préférence et retire l\'invitation (avec sa carte, dans le profil)', () => {
        const prefs = {};
        const { win, retires } = monter(prefs);
        expect(win.nePlusProposerOutil('solo')).toBe(true);
        expect(prefs).toEqual({ invitationSoloMasquee: true });
        expect(win.nePlusProposerOutil('rai')).toBe(true);
        expect(prefs).toEqual({ invitationSoloMasquee: true, invitationRaiMasquee: true });
        expect(retires).toEqual(['carte-solo', 'invitation-rai']);
    });

    it('une écriture refusée laisse l\'invitation en place', () => {
        const { win, retires } = monter({ __refus: true });
        expect(win.nePlusProposerOutil('rai')).toBe(false);
        expect(retires).toEqual([]);
    });
});

describe('#1118 · A2 et A5 — l\'onglet Accompagnement reste ; les mots sans SOLO', () => {
    it('la section Accompagnement ne dépend plus d\'aucune préférence', () => {
        const table = tranche(lire('js/profil-etudiant-sections-affichage.js'), 'const SECTIONS_PROFIL = [', '];');
        const ligne = table.split('\n').find((l) => l.indexOf("id: 'accompagnement'") !== -1);
        expect(ligne).toMatch(/pref: null,/);
        expect(tranche(lire('js/profil-etudiant-sections-affichage.js'), 'function _lirePrefsProfil()', 'function _sectionsProfilVisibles')).not.toContain('activerRai');
    });

    it('RàI éteint, la carte RàI disparaît dans les deux états de l\'écran ; plus aucun `surService ? \'\'` ne la garde', () => {
        const section = tranche(lire('js/profil-etudiant-sections-affichage.js'), 'function genererSectionAccompagnement(da)', 'function _historiqueInterventionsHTML');
        expect(section.split("${sansCarteRai ? '' : `<!-- Carte").length - 1).toBe(2);
        expect(section).not.toContain("${surService ? '' : `<!-- Carte");
        const regle = tranche(lire('js/profil-etudiant-sections-affichage.js'), 'function _dispositionAccompagnement(surService)', 'function genererSectionAccompagnement(da)');
        expect(regle).toContain("const sansCarteRai = surService || obtenirPreference('activerRai') === false;");
    });

    it('A5 : SOLO éteint, le titre perd « (SOLO) » et l\'aide validée prend la place', () => {
        const titres = tranche(lire('js/tableau-bord-apercu.js'), 'function titreBarrePatterns()', '/**');
        const titreBarrePatterns = new Function('etiquettesSOLOLuesParDepistage', titres + '\nreturn titreBarrePatterns;');
        expect(titreBarrePatterns(() => false)()).toEqual({ titre: 'Structure des apprentissages fondamentaux', aide: 'tdb-patterns-sans-solo' });
        expect(titreBarrePatterns(() => true)()).toEqual({ titre: 'Structure des apprentissages fondamentaux (SOLO)', aide: 'tdb-patterns' });
        const hover = lire('js/accompagnement-contenu-hover.js');
        expect(tranche(hover, "'tdb-patterns-sans-solo':", "'tdb-rai':")).toContain("'Progression sur tous les critères de ta grille de dépistage.'");
        expect(lire('js/tableau-bord-apercu.js').split('data-tooltip="${aidePatterns}">${titrePatterns}</h4>').length - 1).toBe(2);
    });

    it('l\'Aide ne dit plus « cochée au départ »', () => {
        const html = lire('index.html');
        expect(html).not.toMatch(/coch[ée]+s? au départ/);
    });
});

/*
 * JOURNAL DES BREAK-TESTS (23 déc. 2026) : onze sabotages, chacun vu ROUGE puis retiré.
 *  1. `DEFAUTS.activerRai` remis à true.
 *  2. La garde « clé déjà présente » retirée de `garderAllumeCeQuiLEtait`.
 *  3. Le drapeau `migrationPrefs_1118_defauts_eteints` ignoré.
 *  4. `enrichirPrefsV3DepuisTrimestres` remis sur `DEFAUTS` : les DEUX comparaisons ensemble
 *     (une seule remise ne rougit rien, l'autre couvre le cas).
 *  5. La lecture « allumée dans la démo » retirée.
 *  6. `VERSION_DES_DEFAUTS_ETEINTS` reculée : un codex ancien n'est plus reconnu.
 *  7. `_raiEtSoloRestentCeuxDIci` court-circuitée à la fusion.
 *  8. `sauvegarderPreferencesV2` qui réécrit RàI et SOLO quel que soit le champ touché.
 *  9. « Ne plus proposer » qui n'écrit plus la préférence.
 * 10. Un mot changé dans le texte validé d'une invitation.
 * 11. La règle « aucune invitation sur un service » retirée.
 * Rapport du lot : plans de travail/RAPPORT-2026-12-23-solo-rai-eteints-lot-A.md.
 */
