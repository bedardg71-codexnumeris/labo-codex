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
        classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, focus() {}, scrollIntoView() {}, querySelector: () => null, querySelectorAll: () => [] });
    const saisie = { methode: 'tous' };
    const document = {
        readyState: 'loading', addEventListener() {}, body: noeud('body'),
        getElementById: noeud,
        querySelector: (s) => (s === 'input[name="vs-hybride-selection"]:checked' ? { value: saisie.methode } : null),
        querySelectorAll: () => []
    };
    let n = 0;
    const globaux = {
        db, cle, document, echapperHtml,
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
    Object.assign(win, { modifierEtAnnoncer: globaux.modifierEtAnnoncer, genererIdUnique: globaux.genererIdUnique, PratiqueManager: globaux.PratiqueManager, scrollTo() {} });
    chargerScript('js/pratiques/pratique-registre.js', globaux, win);
    const modeles = chargerScript('js/pratiques-bibliotheque.js', globaux, win).MODELES_PRATIQUES_PREDEFINIS;
    chargerScript('js/vue-simple-donnees.js', globaux, win);
    chargerScript('js/vue-simple.js', Object.assign({ MODELES_PRATIQUES_PREDEFINIS: modeles }, globaux), win);
    const VS = win.VueSimple;
    const ecran = () => noeud('simple-pratique-contenu').innerHTML;
    /** Ce que la personne coche à l'écran de l'hybride. */
    const cocher = ({ reprise, methode, nombre }) => { noeud('vs-hybride-reprise').checked = !!reprise; saisie.methode = methode; noeud('vs-hybride-nombre').value = String(nombre == null ? 7 : nombre); };
    const pratiqueDuGroupe = () => magasin.pratiquesConfigurables.find((p) => p.id === magasin.groupesCours[0].pratiqueId) || null;
    const liberer = () => { magasin.groupesCours = magasin.groupesCours.map((g) => Object.assign({}, g, { pratiqueId: null })); };
    return { win, VS, D: win.VueSimpleDonnees, magasin, ecritures, ecran, cocher, pratiqueDuGroupe, liberer, famille: (p) => win.familleDeduiteDeLaPratique(p), modeles };
}

let b;
beforeEach(() => { b = monter(); });

async function creerHybride(choix) {
    await b.VS.choisirFamille('hybride');
    b.cocher(choix);
    b.VS.hybrideChange();
    await b.VS.creerHybride();
    return b.pratiqueDuGroupe();
}

/* ================================================================ A. CE QUE CHAQUE BOUTON INSTALLE */
describe('A · ce que chaque bouton installe, et la famille déduite ensuite', () => {
    it('« Choisir la cumulative » : le modèle par niveaux, toutes les productions, jetons refusés, comme avant ; famille déduite « Cumulative »', async () => {
        await b.VS.choisirFamille('cumulative');
        const p = b.pratiqueDuGroupe();
        expect(p.nom).toBe('Cumulative par niveaux');
        expect(p.inspireDe).toEqual({ sourceId: 'STD-n-meilleurs', nom: 'N meilleures évaluations' });
        expect(p.type).toBe('standards');
        expect(p.configuration.portfolio).toMatchObject({ methodeSelection: 'tous', nombreARetenir: 7, minimumCompletion: 7 });
        expect(p.jetons).toEqual({ actif: false });
        expect(p.configuration.jetons).toBeUndefined();
        expect(b.famille(p)).toMatchObject({ cle: 'sommative', nom: 'Cumulative', motif: 'tout-compte' });
        // La pratique écrite est, à l'identifiant et aux dates près, celle que ce modèle installait avant le lot.
        const avant = b.D.pratiqueDepuisModele(b.modeles['STD-n-meilleurs'], { nom: 'Cumulative par niveaux', id: p.id, echelleId: p.configuration.echelleId, maintenant: p.dateAjout });
        expect(p).toEqual(avant);
    });

    const CAS = [
        { titre: 'une reprise, tous les résultats', choix: { reprise: true, methode: 'tous' }, motif: 'reprise', portfolio: { methodeSelection: 'tous', nombreARetenir: 7 }, reprise: true },
        { titre: 'les plus récents, sans reprise', choix: { reprise: false, methode: 'recents', nombre: 3 }, motif: 'retenu', portfolio: { methodeSelection: 'recents', nombreARetenir: 3, minimumCompletion: 3 }, reprise: false },
        { titre: 'les meilleurs, sans reprise', choix: { reprise: false, methode: 'meilleurs', nombre: 5 }, motif: 'retenu', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 5, minimumCompletion: 5 }, reprise: false },
        { titre: 'les meilleurs et une reprise', choix: { reprise: true, methode: 'meilleurs', nombre: 4 }, motif: 'retenu-et-reprise', portfolio: { methodeSelection: 'meilleurs', nombreARetenir: 4 }, reprise: true },
        { titre: 'les plus récents et une reprise', choix: { reprise: true, methode: 'recents', nombre: 2 }, motif: 'retenu-et-reprise', portfolio: { methodeSelection: 'recents', nombreARetenir: 2 }, reprise: true }
    ];
    for (const cas of CAS) {
        it(`« Choisir l'hybride », ${cas.titre} : le même modèle, nommé « Hybride par niveaux » ; famille déduite « Hybride » (${cas.motif})`, async () => {
            const p = await creerHybride(cas.choix);
            expect(p.nom).toBe('Hybride par niveaux');
            expect(p.inspireDe).toEqual({ sourceId: 'STD-n-meilleurs', nom: 'N meilleures évaluations' });
            expect(p.type).toBe('standards');
            expect(p.configuration.portfolio).toMatchObject(cas.portfolio);
            if (cas.reprise) {
                expect(p.configuration.jetons).toEqual({ actif: true, delai: { nombre: 0 }, reprise: { nombre: 1, maxParProduction: 1, archiverOriginale: true }, repriseCiblee: { actif: false } });
                expect(p.jetons).toBeUndefined();
            } else {
                expect(p.configuration.jetons).toBeUndefined();
                expect(p.jetons).toEqual({ actif: false });
            }
            // LE BREAK-TEST DE LA CONSIGNE : rouge si « Choisir l'hybride » installe une pratique que la règle lit « Cumulative ».
            expect(b.famille(p)).toMatchObject({ cle: 'standards', nom: 'Hybride', motif: cas.motif, hybrideParReprises: cas.reprise });
        });
    }

    it('la reprise déclarée, lue par le moteur : jetons actifs, UN jeton de reprise, aucun jeton de délai, aucune reprise ciblée', async () => {
        const p = await creerHybride({ reprise: true, methode: 'tous' });
        const lu = b.win.configJetonsResolueDeLaPratique(p);
        expect(lu.actif).toBe(true);
        expect(lu.reprise.nombre).toBe(1);
        expect(lu.delai.nombre).toBe(0);
        expect(lu.repriseCiblee.actif).toBe(false);
    });

    it('« Choisir l\'alternative » n\'écrit rien et offre les deux pratiques ; « Choisir les spécifications » installe ce qu\'il installait', async () => {
        await b.VS.choisirFamille('alternative');
        expect(b.ecritures).toEqual([]);
        const html = b.ecran();
        expect(html).toContain('Quelle pratique alternative veux-tu ?');
        expect((html.match(/data-action="VueSimple\.choisirModele"/g) || []).length).toBe(2);
        expect(html).toContain('data-param="SPE-simple"');
        expect(html).toContain('data-param="par-standards"');
        await b.VS.choisirModele('SPE-simple');
        const p = b.pratiqueDuGroupe();
        expect(p.nom).toBe('Par spécifications');
        expect(p.type).toBe('specifications');
        expect(p).toEqual(b.D.pratiqueDepuisModele(b.modeles['SPE-simple'], { nom: 'Par spécifications', id: p.id, echelleId: null, maintenant: p.dateAjout }));
    });
});

/* ================================================================ B. LE GARDE-FOU DU TEXTE 36 */
describe('B · sans reprise et sans sélection, la pratique serait cumulative', () => {
    it('à l\'arrivée : la phrase est montrée et le bouton de création est inactif', async () => {
        await b.VS.choisirFamille('hybride');
        const html = b.ecran();
        expect(html).toContain('<p class="vs-note" id="vs-hybride-cumulative" role="status">Sans reprise et sans sélection, ta pratique est cumulative.</p>');
        expect(html).toMatch(/id="vs-hybride-creer" data-action="VueSimple\.creerHybride" disabled>/);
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
            const p = b.D.pratiqueHybride(b.D.pratiqueDepuisModele(b.modeles['STD-n-meilleurs'], { id: 'x', nom: 'x', echelleId: null, maintenant: '' }), choix);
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
        await b.VS.choisirFamille('cumulative');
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
        await b.VS.choisirFamille('cumulative');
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
        await b.VS.choisirFamille('cumulative');
        const cumulative = copie(b.pratiqueDuGroupe());
        b.liberer();
        await b.VS.choisirFamille('cumulative');
        expect(b.magasin.pratiquesConfigurables).toEqual([cumulative]);
    });
});

/* ================================================================ E. LA LIGNE « MODÈLE » ET L'ÉTAT DE LA CARTE 2 */
describe('E · la ligne « Modèle » dit la famille déduite, puis le nom de la pratique s\'il en diffère', () => {
    const ligne = () => (b.ecran().match(/<p class="vs-intro"><span class="vs-libelle">Modèle<\/span> ([^<]*)<\/p>/) || [])[1];
    const semer = (p) => { b.magasin.pratiquesConfigurables = [p]; b.magasin.groupesCours[0].pratiqueId = p.id; b.VS.aller('pratique'); };

    it('une pratique née de chaque bouton', async () => {
        await b.VS.choisirFamille('cumulative');
        expect(ligne()).toBe('Cumulative · Cumulative par niveaux');
        b = monter();
        await creerHybride({ reprise: true, methode: 'tous' });
        expect(ligne()).toBe('Hybride · Hybride par niveaux');
    });

    it('une pratique DÉJÀ installée : rien n\'est renommé ni écrit ; ses réglages disent sa famille', () => {
        const base = (nom, methode) => Object.assign(b.D.pratiqueDepuisModele(b.modeles['STD-n-meilleurs'], { nom, id: 'PRAT_ANCIENNE', echelleId: 'ECHELLE_IDME_DEPART', maintenant: '2026-11-20T00:00:00.000Z' }),
            {}, { configuration: Object.assign({ type: 'standards', echelleId: 'ECHELLE_IDME_DEPART', notesFinales: false }, { portfolio: { actif: true, utiliser: true, methodeSelection: methode, nombreARetenir: 7, minimumCompletion: 7 } }) });
        const table = [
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
        await b.VS.choisirModele('SPE-simple');
        expect(ligne()).toBe('Par spécifications');
    });
});

/* ================================================================ F. LES TEXTES */
describe('F · les textes acceptés, mot pour mot', () => {
    const M = () => b.VS.MOTS;
    const tous = (o) => (typeof o === 'string' ? [o] : (o && typeof o === 'object' ? Object.values(o).flatMap(tous) : []));

    it('A. la barre et la carte 2 de l\'accueil (textes 1 à 4)', () => {
        expect(M().nav.pratique).toBe('Pratique de notation');
        expect(M().cartes[1]).toEqual({ ecran: 'pratique', titre: 'Ta pratique de notation',
            texte: 'Choisis comment ta note se construit : par cumul, par objectifs et seuils, ou entre les deux. Tu règles ensuite le modèle retenu.', lien: 'Choisir ma pratique' });
        expect(M().titreAccueil).toBe('La notation alternative, simplifiée');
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
            intro: 'La famille alternative offre ici deux pratiques. Les deux pratiques fixent des seuils, mais elles n’observent pas la même chose.' });
        expect(M().modeles.map((m) => [m.titre, m.texte, m.lien])).toEqual([
            ['Par spécifications', 'Tu décris des tâches et les exigences de chaque tâche. Une tâche est acceptable quand elle respecte toutes ses exigences. Sinon, la tâche n’est pas encore acceptable. La note dépend du nombre de tâches acceptables, et l’étudiant·e peut choisir ses tâches d’après la note visée.', 'Choisir les spécifications'],
            ['Par standards', 'Tu écris les cibles d’apprentissage de ton cours. Pour chaque cible, tu situes l’étudiant·e sur une échelle de niveaux, de part et d’autre du seuil minimal de réussite. La note se construit d’après les niveaux que l’étudiant·e a démontrés pour chaque cible.', 'Choisir ce modèle']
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

    it('les noms rangés en bibliothèque (décisions de Grégoire, 28 nov. 8 h 40 et 29 nov. 9 h 58)', () => {
        expect(M().nomsParNiveaux).toEqual({ cumulative: 'Cumulative par niveaux', hybride: 'Hybride par niveaux' });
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
 *   S9. La reprise déclarée offre aussi un jeton de délai : 4 rouges (A).
 */
