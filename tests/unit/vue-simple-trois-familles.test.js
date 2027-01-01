/**
 * VUE SIMPLE — LES TROIS FAMILLES DE PRATIQUES (29 nov. 2026).
 *
 * Consigne de Cowork du 29 nov. (8 h 58), amendements de 9 h 16 et de 9 h 22, réponses de Grégoire de 9 h 58.
 * Rapport : `plans de travail/RAPPORT-2026-11-29-vue-simple-trois-familles.md`.
 *
 * L'écran « Pratique de notation » fait choisir une FAMILLE (cumulative, hybride, alternative), puis le modèle ou le
 * réglage. Ce banc monte le VRAI écran (`js/vue-simple.js`), ses fonctions pures, le vrai registre (la règle de déduction
 * du 28 nov.) et le vrai lecteur des jetons, sur un magasin en mémoire qui compte chaque écriture.
 *
 * VERROUILLÉ ICI :
 *   A. Ce que chaque bouton installe : le modèle, le nom, la sélection, le bloc de jetons ; la famille DÉDUITE ensuite.
 *   B. Le garde-fou du texte 36 : sans reprise et sans sélection, rien ne se crée, et l'écran le dit.
 *   C. Revenir en arrière sans créer n'écrit rien.
 *   D. Deux boutons pour un modèle : aucun ne reprend une pratique libre de l'autre famille ; rien n'y est écrit.
 *   E. La ligne « Modèle » et l'état de la carte 2 disent la famille déduite ; une pratique déjà installée garde son nom.
 *   F. Les 37 textes acceptés, mot pour mot ; aucun texte de l'écran des familles ne dit « niveau » ; « 60 » hors des cartes.
 *   G. AMENDEMENT 4 (29 nov., après l'essai de Grégoire sur l'iPad) : les noms « Cumulative » et « Hybride » ; la reprise
 *      écrite sous la forme de la fiche de la vue étendue ; le nombre vide au départ ; « La reprise » au réglage ; l'accueil
 *      qui montre l'avancement.
 * BREAK-TESTS : journal en fin de fichier.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

const echapperHtml = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const copie = (x) => JSON.parse(JSON.stringify(x));

const ECHELLE_DE_DEPART = { id: 'ECHELLE_IDME_DEPART', nom: 'IDME', niveaux: [
    { code: 'I', nom: 'Insuffisant', valeurCalcul: 40 }, { code: 'D', nom: 'En développement', valeurCalcul: 65 },
    { code: 'M', nom: 'Maîtrisé', valeurCalcul: 75 }, { code: 'E', nom: 'Étendu', valeurCalcul: 100 }] };

/** Le vrai écran, sur un magasin en mémoire : un trimestre, un cours, un groupe SANS pratique. */
function monter() {
    const magasin = {
        trimestres: [{ id: 'a2026', actif: true }],
        cours: [{ id: 'C1', nomCours: 'Cours fictif' }],
        groupesCours: [{ id: 'GC1', coursId: 'C1', groupeNum: '1', pratiqueId: null }],
        groupeCoursActif: { id: 'GC1' },
        pratiquesConfigurables: [],
        echellesTemplates: [copie(ECHELLE_DE_DEPART)],
        productions: []
    };
    const ecritures = [];
    const db = { getSync: (k, d) => (Object.prototype.hasOwnProperty.call(magasin, k) ? magasin[k] : (d !== undefined ? d : null)), setSync(k, v) { magasin[k] = v; ecritures.push(k); } };
    const cle = (k) => k;
    // Le faux document : chaque identifiant rend toujours le même nœud ; le banc y pose ce que la personne a coché.
    const noeuds = {};
    const noeud = (id) => (noeuds[id] = noeuds[id] || { id, innerHTML: '', value: '', checked: false, disabled: false,
        classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, focus() {}, scrollIntoView() {}, querySelector: () => null, querySelectorAll: () => [], setAttribute() {}, prepend() {}, append() {}, after() {} });
    let crees = 0;   // la chaîne et le passage qui entourent l'écran : créés, jamais lus ici (accueil-demarches.spec.js les juge)
    const saisie = { methode: 'tous', q: {} };   // `q` : les réponses aux questions communes (31 déc. 2026)
    const absents = new Set();   // les identifiants que l'écran n'a pas encore dessinés (le vrai DOM rendrait null)
    const document = {
        readyState: 'loading', addEventListener() {}, body: noeud('body'), createElement: () => noeud('cree-' + (++crees)),
        getElementById: (id) => {
            if (absents.has(id)) return null;
            if (!id.startsWith('vs-q-') || id === 'vs-q-manque') return noeud(id);
            return saisie.q[id.slice(5)] === undefined ? null : { value: saisie.q[id.slice(5)], focus() {} };
        },
        querySelector: (s) => (/^input\[name="vs-q-/.test(s) ? ((v) => (v === undefined ? null : { value: v }))(saisie.q[s.slice(17, s.indexOf('"]'))]) : s === 'input[name="vs-hybride-selection"]:checked' ? { value: saisie.methode }
            : ((s === 'input[name="vs-regle"]:checked' && saisie.regle) ? { value: saisie.regle }
                : (s === 'input[name="vs-reprise-compte"]:checked') ? { value: saisie.compte || 'meilleur' } : ((s === 'input[name="vs-inscription"]:checked' && saisie.inscription) ? { value: saisie.inscription } : null))),
        querySelectorAll: () => []
    };
    let n = 0;
    const etudiants = [];   // la classe du groupe actif : vide au départ, le banc y pousse des personnes fictives
    const globaux = {
        db, cle, document, echapperHtml, obtenirEtudiantsCoursActif: () => etudiants,
        modifierEtAnnoncer: async (k, mutateur) => {
            const r = mutateur(db.getSync(k, []));
            if (r === undefined) return false;
            magasin[k] = r; ecritures.push(k);
            return true;
        },
        genererIdUnique: (prefixe) => `${prefixe}${++n}`,
        PratiqueManager: { changerPratiqueActive: async (id) => { magasin.groupesCours = magasin.groupesCours.map((g) => (g.id === 'GC1' ? Object.assign({}, g, { pratiqueId: id }) : g)); ecritures.push('assignation'); } },
        scrollTo() {}, localStorage: { getItem: () => null, setItem() {} }
    };
    const win = chargerScript('js/evaluation-jetons.js', globaux);
    // L'écran appelle ces chemins par `window.` : ils sont posés sur le faux window, pas seulement en globaux.
    Object.assign(win, { localStorage: globaux.localStorage, modifierEtAnnoncer: globaux.modifierEtAnnoncer, genererIdUnique: globaux.genererIdUnique, PratiqueManager: globaux.PratiqueManager, scrollTo() {} });
    chargerScript('js/pratiques/pratique-registre.js', globaux, win);
    const modeles = chargerScript('js/pratiques-bibliotheque.js', globaux, win).MODELES_PRATIQUES_PREDEFINIS;
    chargerScript('js/vue-simple-donnees.js', globaux, win);
    chargerScript('js/questions-pratique.js', globaux, win);
    chargerScript('js/questions-pratique-ecran.js', globaux, win);
    chargerScript('js/vue-simple.js', Object.assign({ MODELES_PRATIQUES_PREDEFINIS: modeles }, globaux), win);
    const VS = win.VueSimple;
    const ecran = () => noeud('simple-pratique-contenu').innerHTML;
    /** Ce que la personne coche à l'écran de l'hybride. */
    const cocher = ({ reprise, methode, nombre }) => { noeud('vs-hybride-reprise').checked = !!reprise; saisie.methode = methode; noeud('vs-hybride-nombre').value = String(nombre == null ? 7 : nombre); };
    const pratiqueDuGroupe = () => magasin.pratiquesConfigurables.find((p) => p.id === magasin.groupesCours[0].pratiqueId) || null;
    const liberer = () => { magasin.groupesCours = magasin.groupesCours.map((g) => Object.assign({}, g, { pratiqueId: null })); };
    win.document = document;
    /** L'accueil : la démarche « Construire une note », dessinée par le vrai module de l'accueil (accueil unique, 30 déc. 2026). */
    const demarche = () => {
        if (!win.AccueilDemarches) chargerScript('js/accueil-demarches.js', globaux, win);
        magasin.demarchesAccueil = { version: 1, cartes: ['construire-une-note'] };
        return win.AccueilDemarches.generer(true).html;
    };
    return { win, VS, demarche, etudiants, absents, saisie, D: win.VueSimpleDonnees, magasin, ecritures, ecran, cocher, pratiqueDuGroupe, liberer, famille: (p) => win.familleDeduiteDeLaPratique(p), modeles };
}

let b;
beforeEach(() => { b = monter(); });

/** Des réponses à toutes les questions communes : celles qui font ce que la pratique faisait sans être demandée. */
const REPONSES = { seuilReussiteSpe: '60', seuilExcellenceSpe: '80', inscription: 'points', sortCopieNonRecevable: 'zero', sortNonRemis: 'zero', evaluationAReussir: 'non', repriseCompte: 'meilleur', seuilAcceptabilite: '75' };
/** Chaque réponse peut faire paraître la question suivante : deux passages suffisent. */
const repondre = (q) => { b.saisie.q = Object.assign({}, REPONSES, q); for (let i = 0; i < 3; i++) b.win.QuestionsPratiqueEcran.changer(null); };

async function creerCumulative(q) {
    await b.VS.choisirFamille('cumulative');
    repondre(q);
    await b.VS.creerAvecLesReponses();
    return b.pratiqueDuGroupe();
}

async function creerSpecifications(q) {
    await b.VS.choisirModele('SPE-simple');
    repondre(q);
    await b.VS.creerAvecLesReponses();
    return b.pratiqueDuGroupe();
}

async function creerHybride(choix, q) {
    await b.VS.choisirFamille('hybride');
    b.cocher(choix);
    b.VS.hybrideChange();
    repondre(q);
    await b.VS.creerHybride();
    return b.pratiqueDuGroupe();
}

/* ================================================================ A. CE QUE CHAQUE BOUTON INSTALLE */
describe('A · ce que chaque bouton installe, et la famille déduite ensuite', () => {
    // ↻ lot « points » (29 nov. 2026) : la cumulative naît EN POINTS, du modèle cumulatif fourni ; le moteur cumulatif la calcule.
    it('« Choisir la cumulative » : une pratique cumulative EN POINTS, tout compte, jetons refusés ; famille déduite « Cumulative »', async () => {
        await creerCumulative();
        const p = b.pratiqueDuGroupe();
        expect(p.nom).toBe('Cumulative');
        expect(p.inspireDe).toEqual({ sourceId: 'SOM-litterature', nom: 'Modèle cumulatif' });
        expect(p).toMatchObject({ type: 'sommative', pratiques: ['SOM'], jetons: { actif: false } });
        expect(p.configuration).toMatchObject({ type: 'sommative', inscription: 'points', notesFinales: false, portfolio: { methodeSelection: 'tous' } });
        expect(p.configuration.jetons).toBeUndefined();
        expect(p.configuration.echelleId).toBeUndefined();   // le moteur cumulatif ne lit aucune échelle : aucune n'est née
        expect(b.ecritures).toEqual(['pratiquesConfigurables', 'assignation']);
        expect(b.famille(p)).toMatchObject({ cle: 'sommative', nom: 'Cumulative', motif: 'tout-compte' });
        // ↻ 31 déc. 2026 : le modèle, plus les réponses de la personne ; rien d'autre.
        const attendue = b.D.pratiqueEnPoints(b.modeles['SOM-litterature'], { nom: 'Cumulative', id: p.id, maintenant: p.dateAjout });
        Object.assign(attendue.configuration, { sortCopieNonRecevable: 'zero', sortNonRemis: 'zero' });
        expect(p).toEqual(Object.assign(attendue, { reglesSpeciales: ['aucune'] }));
    });

    const CAS = [
        { titre: 'une reprise, tous les résultats', choix: { reprise: true, methode: 'tous' }, motif: 'reprise', portfolio: { methodeSelection: 'tous' }, reprise: true },
        { titre: 'les plus récents, sans reprise', choix: { reprise: false, methode: 'recents', nombre: 3 }, motif: 'retenu', portfolio: { methodeSelection: 'recents', nombreARetenir: 3, minimumCompletion: 3 }, reprise: false },
        { titre: 'les meilleurs, sans reprise', choix: { reprise: false, methode: 'meilleurs', nombre: 5 }, motif: 'retenu', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 5, minimumCompletion: 5 }, reprise: false },
        { titre: 'les meilleurs et une reprise', choix: { reprise: true, methode: 'meilleurs', nombre: 4 }, motif: 'retenu-et-reprise', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4 }, reprise: true },
        { titre: 'les plus récents et une reprise', choix: { reprise: true, methode: 'recents', nombre: 2 }, motif: 'retenu-et-reprise', portfolio: { methodeSelection: 'recents', nombreARetenir: 2 }, reprise: true }
    ];
    for (const cas of CAS) {
        it(`« Choisir l'hybride », ${cas.titre} : le même modèle, nommé « Hybride » ; famille déduite « Hybride » (${cas.motif})`, async () => {
            const p = await creerHybride(cas.choix);
            expect(p.nom).toBe('Hybride');
            // ↻ lot « points » : l'hybride naît EN POINTS, du modèle cumulatif. Son TYPE suit sa règle : le moteur cumulatif quand
            // tout compte (chaque production pèse ses points), le moteur par niveaux quand elle retient (à parts égales).
            expect(p.inspireDe).toEqual({ sourceId: 'SOM-litterature', nom: 'Modèle cumulatif' });
            expect(p.type).toBe(cas.choix.methode === 'tous' ? 'sommative' : 'standards');
            expect(p.pratiques).toEqual([cas.choix.methode === 'tous' ? 'SOM' : 'STD']);
            expect(p.configuration.inscription).toBe('points');
            expect(!!p.configuration.echelleId).toBe(cas.choix.methode !== 'tous');   // une échelle naît pour le seul moteur par niveaux
            expect(p.configuration.portfolio).toMatchObject(cas.portfolio);
            if (cas.reprise) {
                // ↻ amendement 4 (E) : le bloc PLAT que la fiche de la vue étendue écrit elle-même avec 1 jeton ; rien dans `configuration.jetons`.
                expect(p.jetons).toEqual({ actif: true, nombreDelai: 0, nombreReprise: null, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' });
                expect(p.configuration.jetons).toBeUndefined();
            } else {
                expect(p.configuration.jetons).toBeUndefined();
                expect(p.jetons).toEqual({ actif: false });
            }
            // LE BREAK-TEST DE LA CONSIGNE : rouge si « Choisir l'hybride » installe une pratique que la règle lit « Cumulative ».
            expect(b.famille(p)).toMatchObject({ cle: 'standards', nom: 'Hybride', motif: cas.motif, hybrideParReprises: cas.reprise });
        });
    }

    // ↻ JETONS SÉPARÉS (décision de Grégoire, 4 déc. 2026, 19 h 05 ; lot du 7 déc.) : la vue simple n'offre QUE des reprises,
    // sans compter ; plus de jeton de délai (avant : UN nombre pour les deux, donc 1 délai de 2 jours offert sans être demandé).
    it('la reprise déclarée, lue par le moteur : jetons actifs, des reprises SANS MAXIMUM, AUCUN jeton de délai, la reprise ciblée (↻ jetons séparés)', async () => {
        const p = await creerHybride({ reprise: true, methode: 'tous' });
        const lu = b.win.configJetonsResolueDeLaPratique(p);
        expect(lu.actif).toBe(true);
        expect(lu.reprise).toMatchObject({ nombre: Infinity, sansMaximum: true, archiverOriginale: true });
        expect(lu.delai).toMatchObject({ nombre: 0, dureeJours: 2 });   // BREAK-TEST : rouge si la vue simple offre encore un délai
        expect(lu.repriseCiblee.actif).toBe(true);
    });

    it('« Choisir l\'alternative » n\'écrit rien et offre les deux pratiques ; « Choisir les spécifications » installe ce qu\'il installait', async () => {
        await b.VS.choisirFamille('alternative');
        expect(b.ecritures).toEqual([]);
        const html = b.ecran();
        expect(html).toContain('Quelle pratique alternative veux-tu ?');
        expect((html.match(/data-action="VueSimple\.choisirModele"/g) || []).length).toBe(2);
        expect(html).toContain('data-param="SPE-simple"');
        expect(html).toContain('data-param="par-standards"');
        await creerSpecifications();
        const p = b.pratiqueDuGroupe();
        expect(p.nom).toBe('Par spécifications');
        expect(p.type).toBe('specifications');
        const attendue = b.D.pratiqueDepuisModele(b.modeles['SPE-simple'], { nom: 'Par spécifications', id: p.id, echelleId: null, maintenant: p.dateAjout });
        Object.assign(attendue.configuration, { seuilAcceptable: 75, sortCopieNonRecevable: 'zero', seuilReussite: 60, seuilExcellence: 80 });
        expect(p).toEqual(attendue);
    });
});

/* ================================================================ B. LE GARDE-FOU DU TEXTE 36 */
describe('B · sans reprise et sans sélection, la pratique serait cumulative', () => {
    it('à l\'arrivée : la phrase est montrée et le bouton de création est inactif', async () => {
        await b.VS.choisirFamille('hybride');
        const html = b.ecran();
        expect(html).toContain('<p class="vs-note" id="vs-hybride-cumulative" role="status">Sans reprise et sans sélection, ta pratique est cumulative.</p>');
        expect(html).toMatch(/id="vs-hybride-creer" data-action="VueSimple\.creerHybride" disabled>/);
        // ↻ amendement 4 : le champ du nombre ne paraît que sous un choix qui retient ; aucun n'est choisi au départ.
        expect(html).not.toContain('vs-hybride-nombre');
    });

    it('« Créer », appelé quand même dans cet état, n\'écrit rien et n\'assigne rien', async () => {
        const p = await creerHybride({ reprise: false, methode: 'tous' });
        expect(p).toBeNull();
        expect(b.ecritures).toEqual([]);
        expect(b.magasin.pratiquesConfigurables).toEqual([]);
    });

    it('une reprise OU une sélection suffit : la pratique que « Créer » écrirait est lue « Hybride »', async () => {
        for (const choix of [{ reprise: true, methode: 'tous' }, { reprise: false, methode: 'recents', nombre: 3 }]) {
            b = monter();
            await b.VS.choisirFamille('hybride');
            b.cocher(choix);
            b.VS.hybrideChange();
            const p = b.D.pratiqueHybride(b.D.pratiqueEnPoints(b.modeles['SOM-litterature'], { id: 'x', nom: 'x', maintenant: '' }), choix);
            expect(b.famille(p).cle).toBe('standards');
        }
    });
});

/* ================================================================ C. REVENIR SANS CRÉER */
describe('C · revenir en arrière sans créer n\'écrit rien', () => {
    for (const famille of ['hybride', 'alternative']) {
        it(`« ${famille} », des choix faits, puis le retour aux familles : aucune écriture, le magasin est identique`, async () => {
            const avant = JSON.stringify(b.magasin);
            await b.VS.choisirFamille(famille);
            if (famille === 'hybride') { b.cocher({ reprise: true, methode: 'meilleurs', nombre: 4 }); b.VS.hybrideChange(); }
            b.VS.retourFamilles();
            expect(b.ecritures).toEqual([]);
            expect(JSON.stringify(b.magasin)).toBe(avant);
            expect(b.ecran()).toContain('Comment veux-tu construire la note de ton cours ?');
            expect((b.ecran().match(/data-action="VueSimple\.choisirFamille"/g) || []).length).toBe(3);
        });
    }

    it('revenu de l\'hybride, « Créer » n\'a plus d\'effet (le brouillon est parti avec l\'écran)', async () => {
        await b.VS.choisirFamille('hybride');
        b.cocher({ reprise: true, methode: 'meilleurs', nombre: 4 });
        b.VS.retourFamilles();
        await b.VS.creerHybride();
        expect(b.ecritures).toEqual([]);
    });
});

/* ================================================================ D. DEUX BOUTONS POUR UN MODÈLE */
describe('D · une pratique libre n\'est reprise que par le bouton de SA famille, et rien n\'y est écrit', () => {
    it('« Choisir l\'hybride » ne reprend pas une pratique libre que la règle lit « Cumulative »', async () => {
        await creerCumulative();
        const cumulative = copie(b.pratiqueDuGroupe());
        b.liberer();
        const p = await creerHybride({ reprise: true, methode: 'tous' });
        expect(p.id).not.toBe(cumulative.id);
        expect(b.magasin.pratiquesConfigurables.length).toBe(2);
        expect(b.magasin.pratiquesConfigurables.find((x) => x.id === cumulative.id)).toEqual(cumulative);
    });

    it('« Choisir la cumulative » ne reprend pas une pratique libre que la règle lit « Hybride »', async () => {
        const hybride = copie(await creerHybride({ reprise: false, methode: 'meilleurs', nombre: 5 }));
        b.liberer();
        await creerCumulative();
        const p = b.pratiqueDuGroupe();
        expect(p.id).not.toBe(hybride.id);
        expect(b.famille(p).cle).toBe('sommative');
        expect(b.magasin.pratiquesConfigurables.find((x) => x.id === hybride.id)).toEqual(hybride);
    });

    it('chaque bouton reprend la pratique libre de sa famille quand elle porte les mêmes réglages : aucune pratique de plus', async () => {
        const hybride = copie(await creerHybride({ reprise: true, methode: 'recents', nombre: 3 }));
        b.liberer();
        b.ecritures.length = 0;
        expect((await creerHybride({ reprise: true, methode: 'recents', nombre: 3 })).id).toBe(hybride.id);
        expect(b.ecritures).toEqual(['assignation']);
        expect(b.magasin.pratiquesConfigurables).toEqual([hybride]);
        // D'autres réglages : une pratique neuve, l'ancienne intacte.
        b.liberer();
        expect((await creerHybride({ reprise: false, methode: 'recents', nombre: 3 })).id).not.toBe(hybride.id);
        expect(b.magasin.pratiquesConfigurables[0]).toEqual(hybride);
        // La cumulative libre, elle, est reprise par « Choisir la cumulative ».
        b = monter();
        await creerCumulative();
        const cumulative = copie(b.pratiqueDuGroupe());
        b.liberer();
        await creerCumulative();
        expect(b.magasin.pratiquesConfigurables).toEqual([cumulative]);
    });
});

/* ================================================================ E. LA LIGNE « MODÈLE » ET L'ÉTAT DE LA CARTE 2 */
describe('E · la ligne « Famille » dit la famille déduite, puis le nom de la pratique s\'il en diffère', () => {
    const ligne = () => (b.ecran().match(/<p class="vs-intro"><span class="vs-libelle">Famille<\/span> ([^<]*)<\/p>/) || [])[1];
    const semer = (p) => { b.magasin.pratiquesConfigurables = [p]; b.magasin.groupesCours[0].pratiqueId = p.id; b.VS.aller('pratique'); };

    it('une pratique née de chaque bouton', async () => {
        await creerCumulative();
        // ↻ amendement 4 : le nom répète la famille mot pour mot, elle ne s'affiche qu'une fois.
        expect(ligne()).toBe('Cumulative');
        b = monter();
        await creerHybride({ reprise: true, methode: 'tous' });
        expect(ligne()).toBe('Hybride');
    });

    it('une pratique DÉJÀ installée : rien n\'est renommé ni écrit ; ses réglages disent sa famille', () => {
        const base = (nom, methode) => Object.assign(b.D.pratiqueDepuisModele(b.modeles['STD-n-meilleurs'], { nom, id: 'PRAT_ANCIENNE', echelleId: 'ECHELLE_IDME_DEPART', maintenant: '2026-11-20T00:00:00.000Z' }),
            {}, { configuration: Object.assign({ type: 'standards', echelleId: 'ECHELLE_IDME_DEPART', notesFinales: false }, { portfolio: { actif: true, utiliser: true, methodeSelection: methode, nombreARetenir: 7, minimumCompletion: 7 } }) });
        const table = [
            ['Cumulative', 'tous', 'Cumulative'],
            ['Cumulative par niveaux', 'tous', 'Cumulative · Cumulative par niveaux'],
            ['Cumulative par niveaux', 'meilleurs', 'Hybride · Cumulative par niveaux'],
            ['Par sélection de productions', 'tous', 'Cumulative · Par sélection de productions'],
            ['Par sélection de productions', 'recents', 'Hybride · Par sélection de productions'],
            ['Par standards', 'meilleurs', 'Hybride · Par standards']
        ];
        for (const [nom, methode, attendu] of table) {
            b = monter();
            const p = base(nom, methode);
            const avant = JSON.stringify(p);
            semer(p);
            expect(ligne(), `${nom} / ${methode}`).toBe(attendu);
            expect(b.ecritures).toEqual([]);
            expect(JSON.stringify(b.magasin.pratiquesConfigurables[0])).toBe(avant);
        }
    });

    it('« Par spécifications » : la ligne montre ce qu\'elle montrait', async () => {
        await b.VS.choisirFamille('alternative');
        await creerSpecifications();
        expect(ligne()).toBe('Par spécifications');   // « Famille Par spécifications » : le libellé a changé, pas ce qui le suit
    });
});

/* ================================================================ F. LES TEXTES */
describe('F · les textes acceptés, mot pour mot', () => {
    const M = () => b.VS.MOTS;
    const tous = (o) => (typeof o === 'string' ? [o] : (o && typeof o === 'object' ? Object.values(o).flatMap(tous) : []));

    it('A. la barre et la carte 2 de l\'accueil (textes 1 à 4)', () => {
        expect(M().nav.pratique).toBe('Pratique de notation');
        // ↻ amendement 4 : la dernière phrase (texte 12 de l'amendement), et le mot du bouton une fois la pratique choisie.
        expect(M().cartes[1]).toEqual({ ecran: 'pratique', titre: 'Ta pratique de notation',
            texte: 'Choisis comment ta note se construit : par cumul, par objectifs et seuils, ou entre les deux. Tu règles ensuite la pratique que tu as choisie.', lien: 'Choisir ma pratique', lienFait: 'Régler ma pratique' });
        // ↻ 30 déc. 2026 (accueil unique) : « La notation alternative, simplifiée » était le titre de l'accueil de la vue simple, retiré avec elle.
    });

    it('B. l\'écran des familles (textes 5 à 25, 6 bis, 11 amendé)', () => {
        const F = M().familles;
        expect(F.titre).toBe('Comment veux-tu construire la note de ton cours ?');
        expect(F.intro).toBe('Il existe trois familles de pratiques, donc trois façons de construire une note. Choisis la famille qui dit ce que ta note doit certifier.');
        expect(F.seuil).toBe('Dans les trois familles, la note finale est chiffrée, et le cours est réussi à partir de 60 %.');
        expect(F.intitules).toEqual(['Ce qui compte', 'Reprise', 'La note']);
        expect(F.cartes).toEqual([
            { cle: 'cumulative', etiquette: 'Cumulative', titre: 'Tu cumules tous les résultats',
                accroche: 'C’est la notation habituelle. Chaque production donne des points, et tous ces points s’additionnent.',
                lignes: ['Tous les résultats du trimestre, du premier au dernier, chacun selon sa pondération.',
                    'Aucune. Une fois inscrit, le résultat d’une production est définitif.',
                    'Elle s’obtient par cumul de tous les résultats.'],
                lien: 'Choisir la cumulative' },
            { cle: 'hybride', etiquette: 'Hybride', titre: 'Tu cumules, mais un résultat peut être repris',
                accroche: 'Entre les deux. Tu cumules encore des points, mais le résultat d’une production n’est pas définitif.',
                lignes: ['Tous les résultats, ou seulement ceux que ta règle retient : les plus récents, ou les meilleurs.',
                    'Au moins une possibilité. Après ta rétroaction, l’étudiant·e peut reprendre un travail et améliorer son résultat.',
                    'Elle s’obtient encore par cumul. Ta règle est la même pour tout le groupe, mais elle ne retient pas les mêmes résultats pour chacun.'],
                lien: 'Choisir l’hybride' },
            { cle: 'alternative', etiquette: 'Alternative', titre: 'Tu fixes des objectifs et des seuils',
                accroche: 'C’est l’inverse du cumul. Tu ne comptes plus des points : tu observes ce que l’étudiant·e démontre pour chaque objectif.',
                lignes: ['Ce qui est démontré pour chaque objectif, peu importe le moment du trimestre où cela arrive.',
                    'Plusieurs possibilités. L’étudiant·e peut reprendre jusqu’à ce que le seuil soit atteint.',
                    'Elle ne s’obtient pas par cumul. Elle se construit d’après les seuils que l’étudiant·e a atteints.'],
                lien: 'Choisir l’alternative' }
        ]);
        expect(F.production).toBe('Dans l’application, une production est tout ce que l’étudiant·e fait pour apprendre et que tu évalues : une rédaction, un calcul, une mesure sur le terrain, une manipulation en laboratoire ou une œuvre.');
    });

    it('C. après « Choisir l\'alternative » (textes 26 à 29, le 29 amendé) ; les boutons gardent leurs mots', () => {
        expect(M().alternative).toEqual({ titre: 'Quelle pratique alternative veux-tu ?',
            intro: 'La famille alternative offre ici deux pratiques. Les deux pratiques fixent des seuils, mais elles n’observent pas la même chose.',
            denotation: 'Une troisième pratique, la dénotation, se crée dans le parcours « Choisir ta pratique de notation » : tu y poses toi-même la note.' });
        expect(M().modeles.map((m) => [m.titre, m.texte, m.lien])).toEqual([
            ['Par spécifications', 'Tu décris des tâches et les exigences de chaque tâche. Une tâche est acceptable quand elle respecte toutes ses exigences. Sinon, la tâche n’est pas encore acceptable. La note dépend du nombre de tâches acceptables, et l’étudiant·e peut choisir ses tâches d’après la note visée.', 'Choisir les spécifications'],
            ['Par standards', 'Tu écris les cibles d’apprentissage de ton cours. Pour chaque cible, tu situes l’étudiant·e sur une échelle de niveaux, de part et d’autre du seuil minimal de réussite. La note se construit d’après les niveaux que l’étudiant·e a démontrés pour chaque cible.', 'Choisir les standards']   // ↻ amendement 4
        ]);
    });

    it('D. après « Choisir l\'hybride » (textes 30 à 36) ; le nombre retenu se demande avec le mot qui existe', () => {
        const H = M().hybride;
        expect(H.titre).toBe('Comment un résultat peut-il être révisé ?');
        expect(H.intro).toBe('Dans une pratique hybride, la note s’obtient encore par cumul, mais le résultat d’une production n’est pas définitif. Indique ce que tu offres à tes étudiant·es.');
        expect(H.reprise).toBe('J’offre une possibilité de reprise');
        expect(H.repriseAide).toBe('Après ta rétroaction, l’étudiant·e peut reprendre une production et améliorer son résultat.');
        expect(H.selections).toEqual([
            { methode: 'tous', mot: 'Tous les résultats comptent' },
            { methode: 'recents', mot: 'Je retiens les résultats les plus récents', aide: 'Les premières productions servent à apprendre. Seules les dernières productions comptent dans la note.' },
            { methode: 'meilleurs', mot: 'Je retiens les meilleurs résultats', aide: 'Pour chaque étudiant·e, seuls ses meilleurs résultats comptent dans la note.' }
        ]);
        expect(H.cumulative).toBe('Sans reprise et sans sélection, ta pratique est cumulative.');
        expect(M().regleNombre).toBe('Nombre de productions retenues');
    });

    it('SENTINELLE : aucun texte de l\'écran des familles ne contient « niveau », y compris la carte 2 de l\'accueil et l\'onglet', async () => {
        const textes = tous(M().familles).concat(tous(M().cartes[1]), [M().nav.pratique]);
        expect(textes.length).toBeGreaterThan(25);
        for (const t of textes) expect(/niveau/i.test(t), t).toBe(false);
        // Et à l'écran rendu (un seul groupe : pas de sélecteur de groupe, donc aucun autre texte que ceux des familles).
        b.VS.aller('pratique');
        expect(/niveau/i.test(b.ecran())).toBe(false);
    });

    it('« 60 » ne paraît dans aucune des trois cartes (amendement de 9 h 16) ; il paraît une fois, sur sa ligne, au-dessus d\'elles', () => {
        for (const t of tous(M().familles.cartes)) expect(/60/.test(t), t).toBe(false);
        expect(tous(M().familles).filter((t) => /60/.test(t))).toEqual([M().familles.seuil]);
    });

    it('les noms des pratiques neuves (amendement 4 : plus de « par niveaux »)', () => {
        expect(M().nomsQuiCumulent).toEqual({ cumulative: 'Cumulative', hybride: 'Hybride' });
    });
});

/* ================================================================ G. AMENDEMENT 4 (29 nov. 2026) */
describe('G · amendement 4 : le nombre vide, la reprise au réglage, l\'accueil', () => {
    const reprise = () => (b.ecran().match(/id="vs-bloc-reprise">.*?<p class="vs-valeur">([^<]*)<\/p>/s) || [])[1];
    const ligne = () => (b.ecran().match(/<span class="vs-libelle">Famille<\/span> ([^<]*)<\/p>/) || [])[1];
    it('B2 · une sélection sans nombre : le champ arrive vide, le bouton reste inactif, « Créer » n\'écrit rien ; un entier d\'au moins 1 suffit', async () => {
        for (const nombre of ['', '0', '2,5', '-1', 'abc']) {
            b = monter();
            expect(await creerHybride({ reprise: true, methode: 'meilleurs', nombre }), `« ${nombre} »`).toBeNull();
            expect(b.ecritures, `« ${nombre} »`).toEqual([]);
            expect(b.ecran()).toMatch(/id="vs-hybride-creer" data-action="VueSimple\.creerHybride" disabled>/);
            // La phrase « ta pratique est cumulative » ne paraît pas : la pratique serait hybride, il ne manque que le nombre.
            expect(b.ecran()).toContain('<p class="vs-note u-hide" id="vs-hybride-cumulative"');
        }
        // Le DÉPART : le premier choix qui retient dessine le champ, que l'écran n'avait pas encore ; il arrive vide.
        b = monter();
        await b.VS.choisirFamille('hybride');
        b.absents.add('vs-hybride-nombre');
        b.saisie.methode = 'recents';
        b.VS.hybrideChange();
        expect(b.ecran()).toMatch(/id="vs-hybride-nombre" [^>]*value="">/);
        b.absents.clear();
        expect((await creerHybride({ reprise: false, methode: 'recents', nombre: '1' })).configuration.portfolio.nombreARetenir).toBe(1);
        for (const [v, ok] of [['1', true], ['99', true], [' 7 ', true], ['', false], ['0', false], ['100', false], ['3.0', false], [null, false]]) expect(b.D.nombreRetenuValide(v), String(v)).toBe(ok);
    });

    it('B3 · le champ du nombre paraît juste sous le choix sélectionné ; un filet sépare la case des trois choix', async () => {
        await b.VS.choisirFamille('hybride');
        b.cocher({ reprise: false, methode: 'recents', nombre: '' });
        b.VS.hybrideChange();
        const html = b.ecran();
        const ordre = ['vs-hybride-reprise', '<hr class="vs-filet">', 'value="recents"', 'Seules les dernières productions comptent dans la note.', 'id="vs-hybride-nombre-bloc"', 'value="meilleurs"'].map((x) => html.indexOf(x));
        expect(ordre.every((i) => i >= 0)).toBe(true);
        expect(ordre).toEqual(ordre.slice().sort((x, y) => x - y));
        expect(html).toContain('<button type="button" class="btn btn-neutre" data-action="VueSimple.retourFamilles">Revenir aux trois familles de pratiques</button>');
    });

    it('E · la reprise est écrite dans le bloc plat de la fiche de la vue étendue (↻ jetons séparés, 7 déc. 2026 : les deux nombres) ; la fiche la lit modifiable', async () => {
        const p = await creerHybride({ reprise: true, methode: 'tous' });
        expect(p.jetons).toEqual({ actif: true, nombreDelai: 0, nombreReprise: null, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' });
        expect(b.D.jetonsReglesAilleurs(p)).toBe(false);          // ni `configuration.jetons`, ni `config.jetons` : la fiche reste modifiable
        expect(b.win.configJetonsResolueDeLaPratique(p).delai.nombre).toBe(0);   // jetons séparés : aucun délai
        expect(b.win.repriseSansMaximum(b.win.configJetonsResolueDeLaPratique(p))).toBe(true);   // la fiche laisse son champ vide
    });

    it('D9 · « La reprise » au réglage : lue par la règle de déduction ; « Régler » l\'offre ou la retire, et la famille suit', async () => {
        await creerCumulative();
        const html = b.ecran();
        expect(html.indexOf('id="vs-bloc-regle"')).toBeLessThan(html.indexOf('id="vs-bloc-reprise"'));
        // ↻ lot « points » : une cumulative en points ne montre pas « Tes niveaux » (↻ 31 déc. 2026 : l'inscription se montre et se change).
        expect(html).not.toContain('id="vs-bloc-niveaux"');
        expect(reprise()).toBe('Aucun jeton.');
        expect(ligne()).toBe('Cumulative');
        // Offrir : la cumulative devient hybride, son nom ne change pas.
        const avant = JSON.parse(JSON.stringify(b.pratiqueDuGroupe()));
        b.VS.regler('reprise');
        b.win.document.getElementById('vs-reprise-offerte').checked = true;
        await b.VS.enregistrerReglage();
        let p = b.pratiqueDuGroupe();
        expect(p.jetons).toEqual({ actif: true, nombreDelai: 0, nombreReprise: null, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' });
        // ↻ amendement 5 : le nom posé par l'application suit la famille ; rien d'autre n'a bougé dans la pratique.
        expect(p.nom).toBe('Hybride');
        expect(Object.assign({}, p, { jetons: avant.jetons, nom: avant.nom })).toEqual(avant);
        expect(reprise()).toBe('Reprises permises, sans les compter.');
        expect(ligne()).toBe('Hybride');
        expect(b.famille(p).motif).toBe('reprise');
        // Retirer : le bloc est éteint, ses valeurs gardées ; la pratique redevient cumulative.
        b.VS.regler('reprise');
        b.win.document.getElementById('vs-reprise-offerte').checked = false;
        await b.VS.enregistrerReglage();
        p = b.pratiqueDuGroupe();
        expect(p.jetons).toEqual(Object.assign({ actif: true, nombreDelai: 0, nombreReprise: null, delaiDuree: 2, delaiSurReprise: false, repriseOriginale: 'archiver', cibleeActif: true, cibleePlafond: '' }, { actif: false }));
        expect(reprise()).toBe('Aucun jeton.');
        expect(p.nom).toBe('Cumulative');
        expect(ligne()).toBe('Cumulative');
    });

    it('D9 · offrir de nouveau rallume un bloc déjà réglé en vue étendue, sans toucher à ses valeurs ; retirer n\'efface aucun résultat', () => {
        const regle = { actif: false, nombre: 3, delaiDuree: 5, delaiSurReprise: true, repriseOriginale: 'supprimer', cibleeActif: false, cibleePlafond: '70' };
        const p = { id: 'P', type: 'standards', jetons: regle, configuration: { type: 'standards', portfolio: { methodeSelection: 'tous' } } };
        expect(b.D.poserReprise(p, true).jetons).toEqual(Object.assign({}, regle, { actif: true }));
        expect(b.D.poserReprise(b.D.poserReprise(p, true), false).jetons).toEqual(regle);
        expect(p.jetons).toBe(regle);   // pure : la pratique reçue n'est pas mutée
        // Une pratique sans aucun bloc : retirer écrit un refus, comme le modèle.
        expect(b.D.poserReprise({ id: 'Q', configuration: {} }, false).jetons).toEqual({ actif: false });
    });

    it('D9 · des jetons réglés ailleurs (`configuration.jetons` : l\'assistant, une pratique née de l\'aperçu du 29 nov.) : la reprise se lit, elle ne se règle pas ici, rien n\'est réécrit', () => {
        const p = Object.assign(b.D.pratiqueDepuisModele(b.modeles['STD-n-meilleurs'], { nom: 'Hybride par niveaux', id: 'PRAT_APERCU', echelleId: 'ECHELLE_IDME_DEPART', maintenant: '2026-11-29T16:00:00.000Z' }));
        delete p.jetons;
        p.configuration.jetons = { actif: true, delai: { nombre: 0 }, reprise: { nombre: 1, maxParProduction: 1, archiverOriginale: true }, repriseCiblee: { actif: false } };
        const avant = JSON.stringify(p);
        b.magasin.pratiquesConfigurables = [p]; b.magasin.groupesCours[0].pratiqueId = p.id;
        b.VS.aller('pratique');
        expect(reprise()).toBe('1 jeton de reprise par étudiant·e.');
        expect(b.ecran()).not.toMatch(/data-action="VueSimple\.regler" data-param="reprise"/);
        b.VS.regler('reprise');
        expect(b.ecritures).toEqual([]);
        expect(JSON.stringify(b.magasin.pratiquesConfigurables[0])).toBe(avant);
        expect(ligne()).toBe('Hybride · Hybride par niveaux');
    });

    it('D5, D7, D10 · le titre du réglage, « Changer de famille », la phrase sous « Tes niveaux »', async () => {
        await creerCumulative();
        const html = b.ecran();
        expect(html).toContain('<h2 class="vs-titre">Ta pratique de notation</h2>');
        expect(html).toContain('data-action="VueSimple.changerModele">Changer de famille</button>');
        // ↻ lot « points » : « Tes niveaux » et sa phrase ne paraissent que pour une pratique qui inscrit en niveaux.
        expect(html).not.toContain('Tes niveaux');
        b = monter();
        await creerHybride({ reprise: true, methode: 'tous' });
        b.VS.regler('inscription'); b.saisie.inscription = 'niveaux'; await b.VS.enregistrerReglage();
        expect(b.ecran()).toMatch(/id="vs-bloc-niveaux">.*?<h3 class="vs-sous-titre">Tes niveaux<\/h3>.*?<p class="vs-note">Dans cette pratique, tu inscris le résultat d’une production en choisissant un niveau\. Chaque niveau vaut un nombre de points, et ce sont ces points qui se cumulent\.<\/p>/s);
    });

    it('F13, F14 · l\'accueil montre l\'avancement : une coche par étape faite, UN bouton plein (la première étape à faire), le mot du bouton suit l\'état', async () => {
        // ↻ 30 déc. 2026 (accueil unique) : l'accueil de la vue simple est devenu la démarche ; sa coche et son bouton y sont lus.
        const cartes = () => {
            const html = b.demarche();
            // Repliée une fois la liste et la pratique réglées : ce banc la lit dépliée.
            if (!html.includes('<ol class="aud-etapes">')) { b.win.redessinerAccueilSiVisible = () => {}; b.win.AccueilDemarches.plier('construire-une-note'); }
            return b.demarche().split('<li class="aud-etape').slice(1).map((li) => ({
                faite: /^[^"]* aud-etape--faite/.test(li),
                plein: /class="btn btn-principal aud-bouton"/.test(li),
                mot: (li.match(/aud-bouton"[^>]*>([^<]*)<\/button>/) || [])[1]
            }));
        };
        const lire = (c) => c.map((x) => `${x.faite ? '✓' : '·'}${x.plein ? '■' : '□'} ${x.mot}`);
        // Une classe sans étudiant·e (le magasin du banc) : rien n'est fait, le premier bouton est plein.
        expect(lire(cartes())).toEqual(['·■ Coller ma liste', '·□ Choisir ma pratique', '·□ Ouvrir le tableau', '·□ Voir les notes']);
        // La classe a un·e étudiant·e.
        b.etudiants.push({ da: '9990001', nom: 'Albatros', prenom: 'Ada' });
        expect(lire(cartes())).toEqual(['✓□ Voir mes listes', '·■ Choisir ma pratique', '·□ Ouvrir le tableau', '·□ Voir les notes']);
        // Une pratique choisie.
        await creerCumulative();
        expect(lire(cartes())).toEqual(['✓□ Voir mes listes', '✓□ Régler ma pratique', '·■ Ouvrir le tableau', '·□ Voir les notes']);
        // Un résultat inscrit pour cette personne : « Ta note finale » devient l'étape à faire ; elle n'est jamais cochée.
        b.magasin.evaluationsSauvegardees = [{ id: 'E1', etudiantDA: '9990001', productionId: 'PROD_1', sansGrille: true, niveauFinal: 'M', noteFinale: 75 }];
        expect(lire(cartes())).toEqual(['✓□ Voir mes listes', '✓□ Régler ma pratique', '✓□ Ouvrir le tableau', '·■ Voir les notes']);
        // Aucun bouton n'est grisé, à aucune étape.
        expect(b.demarche()).not.toMatch(/ disabled/);
        expect(b.ecritures.filter((k) => k === 'evaluationsSauvegardees')).toEqual([]);
    });
});

/* ================================================================ H. AMENDEMENT 5 (29 nov. 2026) */
describe('H · amendement 5 : le nom suit la famille quand c\'est l\'application qui l\'a posé', () => {
    const ligne = () => (b.ecran().match(/<span class="vs-libelle">Famille<\/span> ([^<]*)<\/p>/) || [])[1];
    const message = () => (b.ecran().match(/<p class="vs-succes" role="status">([^<]*)<\/p>/) || [])[1];
    const reglerReprise = async (offerte) => { b.VS.regler('reprise'); b.win.document.getElementById('vs-reprise-offerte').checked = offerte; await b.VS.enregistrerReglage(); };
    const reglerRegle = async (methode, nombre) => { b.VS.regler('regle'); b.saisie.regle = methode; b.win.document.getElementById('vs-regle-nombre').value = String(nombre); await b.VS.enregistrerReglage(); };
    const semer = (nom, methode) => {
        const p = b.D.poserRegleStd(b.D.pratiqueDepuisModele(b.modeles['STD-n-meilleurs'], { nom, id: 'PRAT_SEMEE', echelleId: 'ECHELLE_IDME_DEPART', maintenant: '2026-11-20T00:00:00.000Z' }), { methode, nombre: 3 });
        b.magasin.pratiquesConfigurables = [p]; b.magasin.groupesCours[0].pratiqueId = p.id; b.VS.aller('pratique');
    };

    it('la reprise offerte à une « Cumulative » : elle s\'appelle « Hybride », la ligne ne montre qu\'un nom, le message le dit ; retirée, l\'inverse', async () => {
        await creerCumulative();
        await reglerReprise(true);
        expect(b.pratiqueDuGroupe().nom).toBe('Hybride');
        expect(ligne()).toBe('Hybride');
        expect(message()).toBe('Jetons enregistrés. Ta pratique est maintenant hybride.');
        await reglerReprise(false);
        expect(b.pratiqueDuGroupe().nom).toBe('Cumulative');
        expect(ligne()).toBe('Cumulative');
        expect(message()).toBe('Jetons enregistrés. Ta pratique est maintenant cumulative.');
    });

    it('la règle qui change la famille : le même nom qui suit, la même seconde phrase après « Règle enregistrée. »', async () => {
        await creerCumulative();
        await reglerRegle('meilleurs', 3);
        expect(b.pratiqueDuGroupe().nom).toBe('Hybride');
        expect(message()).toBe('Règle enregistrée. Ta pratique est maintenant hybride.');
        await reglerRegle('tous', 3);
        expect(b.pratiqueDuGroupe().nom).toBe('Cumulative');
        expect(message()).toBe('Règle enregistrée. Ta pratique est maintenant cumulative.');
    });

    it('la famille ne change pas : le message d\'avant, le nom d\'avant', async () => {
        await creerHybride({ reprise: true, methode: 'meilleurs', nombre: '3' });
        await reglerReprise(false);   // elle retient encore les meilleurs : toujours hybride
        expect(message()).toBe('Jetons enregistrés.');
        expect(b.pratiqueDuGroupe().nom).toBe('Hybride');
        await reglerRegle('recents', 2);
        expect(message()).toBe('Règle enregistrée.');
        expect(b.pratiqueDuGroupe().nom).toBe('Hybride');
    });

    it('tout autre nom reste intouché : un nom écrit par la personne, les anciens noms « par niveaux » ; le message dit quand même la famille', async () => {
        for (const nom of ['Ma pratique du cours fictif', 'Cumulative par niveaux', 'Hybride par niveaux', 'cumulative', 'Cumulative ']) {
            b = monter();
            semer(nom, 'tous');
            await reglerReprise(true);
            expect(b.pratiqueDuGroupe().nom, nom).toBe(nom);
            expect(ligne(), nom).toBe(`Hybride · ${nom}`);
            expect(message(), nom).toBe('Jetons enregistrés. Ta pratique est maintenant hybride.');
        }
    });

    it('un nom posé par l\'application avant ce lot (« Hybride », le titre du 27 nov.) suit aussi : c\'est l\'application qui l\'avait posé', async () => {
        semer('Hybride', 'meilleurs');
        await reglerRegle('tous', 3);
        expect(b.pratiqueDuGroupe().nom).toBe('Cumulative');
    });

    it('l\'application ne renomme rien hors de ce geste : ouvrir l\'écran, régler les colonnes ou les niveaux n\'écrit aucun nom', () => {
        semer('Cumulative', 'meilleurs');   // un nom qui ne dit pas la famille, déjà là
        expect(ligne()).toBe('Hybride · Cumulative');
        b.VS.aller('note'); b.VS.aller('pratique');
        expect(b.ecritures).toEqual([]);
        expect(b.magasin.pratiquesConfigurables[0].nom).toBe('Cumulative');
    });
});

describe('H · amendement 5 : les quatre phrases, et les boutons neutres', () => {
    it('C · les quatre phrases acceptées par Grégoire, mot pour mot', () => {
        const M = b.VS.MOTS;
        expect(M.groupeAucunNouveau('Créer un groupe d’essai')).toBe('Toutes ces personnes sont déjà inscrites ce trimestre : le groupe n’a pas été créé. Pour essayer une pratique de notation, utilise « Créer un groupe d’essai ».');
        expect(M.groupeEssaiAide).toBe('Pour essayer une pratique de notation sans toucher à tes groupes : un groupe de quatre personnes fictives, rien à coller.');
        expect(M.pratiqueFigee).toBe('Ce groupe a déjà des productions ou des résultats : sa pratique de notation ne change plus de famille. Pour essayer une autre famille, crée un groupe d’essai.');
        expect(M.tableau.aucunePratique).toBe('Ce groupe n’a pas encore de pratique de notation. Choisis d’abord ta pratique : le tableau suivra sa règle.');
    });

    it('D · le bouton neutre : les trois boutons secondaires de l\'accueil, le retour aux familles (deux écrans), « Changer de famille », « Annuler » d\'un réglage, « Régler »', async () => {
        const accueil = b.demarche();
        expect((accueil.match(/class="btn btn-neutre aud-bouton"/g) || []).length).toBe(3);
        expect((accueil.match(/class="btn btn-principal aud-bouton"/g) || []).length).toBe(1);
        expect(accueil).not.toContain('btn-secondaire');
        for (const famille of ['alternative', 'hybride']) {
            await b.VS.choisirFamille(famille);
            expect(b.ecran(), famille).toContain('<button type="button" class="btn btn-neutre" data-action="VueSimple.retourFamilles">');
            b.VS.retourFamilles();
        }
        await creerCumulative();
        expect(b.ecran()).toContain('<button type="button" class="btn btn-neutre" data-action="VueSimple.changerModele">');
        expect(b.ecran()).toContain('<button type="button" class="btn btn-neutre vs-regler" data-action="VueSimple.regler"');
        b.VS.regler('reprise');
        expect(b.ecran()).toContain('<button type="button" class="btn btn-neutre" data-action="VueSimple.annulerReglage">');
    });
});

/* ================================================================ I. LOT « POINTS » (29 nov. 2026) */
describe('I · lot « points » : le réglage d\'une pratique en points', () => {
    const blocs = () => (b.ecran().match(/id="vs-bloc-[a-z]+"/g) || []).map((x) => x.slice('id="vs-bloc-'.length, -1));
    const valeur = (bloc) => (b.ecran().match(new RegExp(`id="vs-bloc-${bloc}">.*?<p class="vs-valeur">([^<]*)<\\/p>`, 's')) || [])[1];
    const regler = async (quoi, pose) => { b.VS.regler(quoi); pose(); await b.VS.enregistrerReglage(); };

    it('C7 · la cumulative : « La règle qui construit la note » et « La reprise » ; ↻ 31 déc. 2026 : les règles communes et l\'inscription ; pas « Tes niveaux »', async () => {
        await creerCumulative();
        expect(blocs()).toEqual(['regle', 'reprise', 'regles', 'inscription']);
    });

    it('C8 · « Choisir la cumulative » ne reprend jamais une ancienne cumulative par niveaux laissée libre ; elle reprend une cumulative en points', async () => {
        const ancienne = b.D.pratiqueDepuisModele(b.modeles['STD-n-meilleurs'], { nom: 'Cumulative par niveaux', id: 'PRAT_ANCIENNE', echelleId: 'ECHELLE_IDME_DEPART', maintenant: '2026-11-29T08:00:00.000Z' });
        expect(b.famille(ancienne).motif).toBe('tout-compte');   // lue « Cumulative », née du modèle par niveaux, libre
        b.magasin.pratiquesConfigurables = [ancienne];
        const avant = JSON.stringify(ancienne);
        await creerCumulative();
        const p = b.pratiqueDuGroupe();
        expect(p.id).not.toBe('PRAT_ANCIENNE');
        expect(b.D.enPoints(p)).toBe(true);
        expect(JSON.stringify(b.magasin.pratiquesConfigurables[0])).toBe(avant);
        // Laissée libre à son tour, la cumulative en points est reprise : aucune pratique de plus.
        b.liberer();
        await creerCumulative();
        expect(b.pratiqueDuGroupe().id).toBe(p.id);
        expect(b.magasin.pratiquesConfigurables).toHaveLength(2);
    });

    it('D10 · l\'hybride naît en points, avec « L\'inscription des résultats » ; « En niveaux » fait paraître « Tes niveaux » et ramène le moteur par niveaux', async () => {
        await creerHybride({ reprise: true, methode: 'tous' });
        expect(blocs()).toEqual(['regle', 'reprise', 'regles', 'inscription']);
        expect(valeur('inscription')).toBe('En points');
        const avant = JSON.parse(JSON.stringify(b.pratiqueDuGroupe()));
        await regler('inscription', () => { b.saisie.inscription = 'niveaux'; });
        let p = b.pratiqueDuGroupe();
        expect(blocs()).toEqual(['regle', 'reprise', 'regles', 'inscription', 'niveaux']);
        expect(valeur('inscription')).toBe('En niveaux');
        expect(p).toMatchObject({ type: 'standards', pratiques: ['STD'], nom: 'Hybride', id: avant.id, jetons: avant.jetons });
        expect(p.configuration.inscription).toBeUndefined();
        expect(!!p.configuration.echelleId).toBe(true);
        // Et retour « En points » : le moteur cumulatif (tout compte), l'échelle née reste où elle est.
        await regler('inscription', () => { b.saisie.inscription = 'points'; });
        p = b.pratiqueDuGroupe();
        expect(p).toMatchObject({ type: 'sommative', pratiques: ['SOM'] });
        expect(p.configuration.inscription).toBe('points');
        expect(blocs()).toEqual(['regle', 'reprise', 'regles', 'inscription']);
    });

    it('D11 · un résultat inscrit dans le groupe : la façon d\'inscrire ne change plus, l\'écran le dit, « Régler » n\'est plus offert, rien ne s\'écrit', async () => {
        await creerHybride({ reprise: true, methode: 'tous' });
        b.magasin.evaluationsSauvegardees = [{ id: 'E1', etudiantDA: '9990001', groupeCoursId: 'GC1', productionId: 'PROD_1', sansGrille: true, noteFinale: 75 }];
        b.ecritures.length = 0;
        b.VS.aller('pratique');
        expect(b.ecran()).toContain('<p class="vs-note">Ce groupe a déjà des résultats : la façon d’inscrire un résultat ne change plus.</p>');
        expect(b.ecran()).not.toMatch(/data-action="VueSimple\.regler" data-param="inscription"/);
        b.VS.regler('inscription');
        await b.VS.enregistrerReglage();
        expect(b.ecritures).toEqual([]);
        expect(b.D.enPoints(b.pratiqueDuGroupe())).toBe(true);
    });

    it('D12 · en points, le type que le calcul suit dépend de la règle : cumulatif quand tout compte, par niveaux quand elle retient', async () => {
        await creerHybride({ reprise: true, methode: 'tous' });
        expect(b.pratiqueDuGroupe().type).toBe('sommative');
        await regler('regle', () => { b.saisie.regle = 'meilleurs'; b.win.document.getElementById('vs-regle-nombre').value = '2'; });
        let p = b.pratiqueDuGroupe();
        expect(p).toMatchObject({ type: 'standards', pratiques: ['STD'] });
        expect(p.configuration).toMatchObject({ type: 'standards', inscription: 'points', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 2 } });
        expect(!!p.configuration.echelleId).toBe(true);
        await regler('regle', () => { b.saisie.regle = 'tous'; });
        p = b.pratiqueDuGroupe();
        expect(p).toMatchObject({ type: 'sommative', pratiques: ['SOM'] });
        expect(b.famille(p).motif).toBe('reprise');   // toujours hybride : elle offre la reprise
    });

    it('D13 · l\'écran de l\'hybride dit la règle des résultats retenus (selon leurs points, 7 déc. 2026), sous les choix de sélection', async () => {
        await b.VS.choisirFamille('hybride');
        const html = b.ecran();
        const phrase = 'Quand tu retiens des résultats, chaque résultat retenu compte selon les points de sa production.';   // ↻ 7 déc. 2026 (validé par Grégoire)
        expect(html).toContain(`<p class="vs-note">${phrase}</p>`);
        expect(html.indexOf('value="meilleurs"')).toBeLessThan(html.indexOf(phrase));
    });

    it('E17 · « La reprise », quand elle est offerte, lit et règle « Quel résultat compte après une reprise ? » ; au départ, le meilleur des deux', async () => {
        await creerHybride({ reprise: true, methode: 'tous' });
        expect(b.ecran()).toContain('<span class="vs-libelle">Quel résultat compte après une reprise ?</span> Le meilleur des deux résultats</p>');
        expect(b.D.repriseCompte(b.pratiqueDuGroupe())).toBe('meilleur');
        b.VS.regler('reprise');
        expect(b.ecran()).toMatch(/name="vs-reprise-compte" value="meilleur" checked> Le meilleur des deux résultats<\/label>.*name="vs-reprise-compte" value="reprise"> Le résultat de la reprise<\/label>/s);
        b.VS.annulerReglage();
        // Sans reprise offerte, le second réglage ne se lit pas.
        b = monter();
        await creerCumulative();
        expect(b.ecran()).not.toContain('Quel résultat compte après une reprise ?');
    });

    it('G21 · la carte 3 de l\'accueil', () => {
        expect(b.VS.MOTS.cartes[2].texte).toBe('Inscris le résultat de chaque production dans un tableau : tes étudiant·es en lignes, tes productions ou tes cibles en colonnes.');
    });

    it('G22 · les boutons secondaires des écrans allégés sont neutres, « Régler » compris (accueil unique, 29 déc. 2026)', async () => {
        await creerCumulative();
        b.VS.regler('regle');
        const html = b.ecran();
        expect(html).not.toContain('btn-secondaire');
        expect(html).toContain('class="btn btn-neutre"');
        expect(html).toContain('class="btn btn-neutre vs-regler"');
    });
});

/*
 * JOURNAL DES BREAK-TESTS (29 nov. 2026, session cloud, Vitest). Chaque sabotage est défait ensuite, les deux fichiers
 * comparés à leur copie d'avant ; le tableau est au rapport, § 8.
 *   S1. `pratiqueHybride` ne pose ni sélection ni reprise (« Choisir l'hybride » installe une pratique lue « Cumulative ») : 11 rouges (A, B, D, E).
 *   S2. Le garde-fou du texte 36 ne lit plus la règle de déduction : 2 rouges (B).
 *   S3. « Créer ma pratique hybride » ne filtre plus la pratique libre : 2 rouges (D).
 *   S4. « Choisir la cumulative » ne filtre plus la pratique libre : 1 rouge (D).
 *   S5. Le mot « niveau » dans une carte de famille : 2 rouges (F).
 *   S6. Le choix d'une famille écrit avant « Créer » : 6 rouges (A, B, C, D).
 *   S7. La ligne « Modèle » relit le titre par type : 2 rouges (E).
 *   S8. L'ancien texte 11 (« 60 % » dans la carte « Cumulative ») : 2 rouges (F).
 *   S9. La reprise déclarée offre aussi un jeton de délai : 4 rouges (A). ↻ Amendement 4 : ce sabotage n'a plus d'objet, la
 *       forme de la fiche donne un jeton de délai (dit au rapport, A4-4).
 * AMENDEMENT 4 (29 nov. 2026, même méthode ; tableau au rapport, A4-7) :
 *   T1. La reprise n'a plus la forme de la fiche (2 jetons au lieu de 1) : 6 rouges.
 *   T2. « Créer » n'attend plus le nombre de la sélection : 1 rouge.
 *   T3. Retirer la reprise efface les valeurs du bloc : 2 rouges.
 *   T4. La reprise se règle même quand les jetons sont réglés ailleurs : 1 rouge.
 *   T5. Le bouton plein de l'accueil ne suit plus l'avancement : 1 rouge.
 *   T6. « La reprise » ne lit plus la règle de déduction : 1 rouge.
 *   T7. Le champ du nombre arrive rempli : 0 rouge d'abord (le banc écrivait dans le champ avant de le lire) ; banc
 *       corrigé (`absents`), rejoué : 1 rouge.
 * AMENDEMENT 5 (29 nov. 2026 ; tableau au rapport, A5-F) :
 *   U1. Le nom posé par l'application ne suit plus la famille : 4 rouges.
 *   U2. Tout nom est renommé, même celui écrit par la personne : 1 rouge.
 *   U3. Le message ne dit plus la nouvelle famille : 3 rouges.
 *   U6. Un bouton secondaire de l'accueil redevient bleu : 1 rouge.   U7. Une des quatre phrases redit « modèle » : 1 rouge.
 *   (U4 et U5, la mention « À l'essai » : sentinelle-par-standards-sans-mention-essai.test.js.)
 */
