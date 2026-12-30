/**
 * SENTINELLE — #1085, neuf écarts de la partie 8 (Labo), lot C de la 1.301 (24 déc. 2026).
 *
 * La page « Labo › Outils d'observation » de la fiche est devenue Suivi › Dépistage (1.288) et le Rythme est passé
 * à Évaluation (1.287) : chaque entrée a été remesurée sur main avant d'être codée. Ce que le banc tient :
 *   8.2  les champs chiffrés de Suivi › Dépistage vont deux par rangée (plus de grille à 3 ni à 4 colonnes) ;
 *   8.3  chaque champ chiffré porte SES étiquettes « où ça agit », plus aucune au titre du bloc ;
 *   8.5  ↻ #1424 : l'introduction n'annonce plus une collecte, et la case ACP dit ce qu'elle fait (montrer un onglet) ;
 *   8.8  chaque champ chiffré dit sa plage en mots, et la plage dite est celle du champ (min, max) ;
 *   8.24 l'aide et l'infobulle d'« Indicateurs visuels des seuils » nomment les deux mêmes écrans (ceux du code) ;
 *   8.30 le repère « note différée » mène à son réglage ; il reste inerte dans les pastilles déjà cliquables ;
 *   8.36 en mode anonymisé, l'écran du registre dit que le R vient de « registre » ;
 *   8.53 une maquette reste hors du menu de pratique d'un groupe-cours ; celle déjà choisie n'est pas perdue ;
 *   8.65 une production sans durée mesurée paraît dans l'estimation de la charge, sans temps inventé.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { chargerScript } from './_helpers/charger-script.js';
import { predicatsTableauNotation } from './_helpers/predicats-copie.js';
import { monter, storeBase } from './_helpers/bac-suivi.js';
import { tranche } from './_helpers/tranche.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');

/* ---------- La page Suivi › Dépistage (8.2, 8.3, 8.5, 8.8, 8.24) ---------- */

function pageDepistage() {
    const page = tranche(lire('index.html'), '<div id="suivi-depistage"', 'FIN sous-section suivi-depistage', { longueurMin: 5000 });
    return new JSDOM('<body>' + page + '--></body>').window.document;
}

// ↻ #1424 (30 déc. 2026) : la fenêtre d'analyse est passée dans une phrase à trous des constats (page-depistage-2026-12-30).
const CHAMPS_CHIFFRES = ['v2-seuil-risque', 'v2-seuil-fragile', 'v2-seuil-acceptable', 'v2-seuil-bon'];

describe('#1085 · Suivi › Dépistage, les champs chiffrés', () => {
    const doc = pageDepistage();

    it('8.2 — deux réglages par rangée : aucune grille à trois ni à quatre colonnes', () => {
        expect(doc.querySelector('.grille-3col-form, .grille-4col-form')).toBeNull();
        CHAMPS_CHIFFRES.forEach((id) => {
            const grille = doc.getElementById(id).closest('.groupe-form').parentElement;
            expect(grille.classList.contains('grille-2col'), id).toBe(true);
        });
    });

    it('8.3 — chaque champ chiffré porte ses étiquettes, et le titre de son bloc n\'en porte plus', () => {
        CHAMPS_CHIFFRES.forEach((id) => {
            const etiquettes = doc.getElementById(id).closest('.groupe-form').querySelectorAll('.etiquettes-effet .etiquette-effet');
            expect(etiquettes.length, id).toBeGreaterThan(0);
        });
        ['Seuils d\'interprétation'].forEach((titre) => {
            const h4 = Array.from(doc.querySelectorAll('.sous-titre-bloc h4')).find((h) => h.textContent.trim() === titre);
            expect(h4, titre).toBeTruthy();
            expect(h4.parentElement.querySelector('.etiquettes-effet'), titre).toBeNull();
        });
    });

    it('8.8 — chaque champ chiffré dit sa plage en mots, et c\'est la plage du champ', () => {
        CHAMPS_CHIFFRES.forEach((id) => {
            const champ = doc.getElementById(id);
            const aide = champ.closest('.groupe-form').querySelector('small');
            expect(aide, id).toBeTruthy();
            const lu = aide.textContent.match(/De (\d+) \([^)]+\) à (\d+) \([^)]+\)\./);
            expect(lu, id + ' : « ' + (aide && aide.textContent.trim()) + ' »').toBeTruthy();
            expect(lu[1], id).toBe(champ.getAttribute('min'));
            expect(lu[2], id).toBe(champ.getAttribute('max'));
        });
    });

    it('8.5 — ↻ #1424 : ni l\'introduction ni la case ACP ne parlent d\'une collecte que la case ne coupe pas', () => {
        const intro = doc.querySelector('#suivi-depistage > p.text-muted');
        expect(intro.textContent).toContain('Elle constate ; tu juges de la suite.');
        expect(doc.getElementById('v2-pref-depistage-acp').closest('label').textContent.trim()).toBe('Montrer l\'onglet Engagement ACP');
        expect(lire('index.html')).not.toMatch(/cueillette/i);
    });

    it('8.24 — l\'aide et l\'infobulle nomment les deux écrans où le code dessine les seuils', () => {
        const aide = doc.getElementById('v2-pref-seuils-visuels').closest('.bloc-option').querySelector('.bloc-option-aide').textContent;
        const infobulle = tranche(lire('js/accompagnement-contenu-hover.js'), "'depist-seuils-visuels'", '// --- Données ---');
        ['graphique par critère du profil individuel', 'trajectoires du Suivi du groupe, en mode Habiletés'].forEach((ecran) => {
            expect(aide).toContain(ecran);
            expect(infobulle).toContain(ecran);
        });
        // Le code : deux lectures de la préférence, et pas une de plus (une troisième demanderait un troisième écran dit).
        const lectures = lire('js/graphiques-progression.js').match(/obtenirPreference\('afficherSeuilsVisuels'\)/g) || [];
        expect(lectures).toHaveLength(2);
    });
});

/* ---------- 8.30 : le repère « note différée » ---------- */

describe('#1085 · 8.30, le repère « note différée » mène à son réglage', () => {
    const store = { preferencesUtilisateur: {} };
    const win = chargerScript('js/preferences.js', {
        db: { getSync: (c, d) => (c in store ? store[c] : d), setSync: (c, v) => { store[c] = v; }, get: async (c, d) => (c in store ? store[c] : d), set: async () => {} }
    });

    it('le repère est un bouton vers Suivi › Dépistage, sur la case elle-même', () => {
        const doc = new JSDOM('<body>' + win.badgeNoteDifferee() + '</body>').window.document;
        const bouton = doc.querySelector('button.badge-note-differee');
        expect(bouton).toBeTruthy();
        expect(bouton.getAttribute('type')).toBe('button');
        expect(bouton.dataset.action).toBe('ouvrirOutilsObservation');
        expect(bouton.dataset.param).toBe('v2-pref-note-differee');
        expect(bouton.textContent).toBe('note différée');
        // La cible existe, et l'action aussi.
        expect(lire('index.html')).toContain('id="v2-pref-note-differee"');
        expect(lire('js/tableau-bord-apercu.js')).toContain('window.ouvrirOutilsObservation = ouvrirOutilsObservation');
    });

    it('`repereSeul` rend un <span> inerte, et les deux pastilles cliquables du profil le demandent', () => {
        const doc = new JSDOM('<body>' + win.badgeNoteDifferee({ repereSeul: true }) + '</body>').window.document;
        expect(doc.querySelector('button')).toBeNull();
        expect(doc.querySelector('span.badge-note-differee').hasAttribute('data-action')).toBe(false);

        // Un bouton dans un élément qui porte déjà `data-action="evaluerProduction"` volerait son clic.
        const src = lire('js/profil-etudiant-sections-affichage.js');
        const blocs = src.split('data-action="evaluerProduction"').slice(1).map((b) => b.slice(0, 1400));
        const avecRepere = blocs.filter((b) => b.includes('badgeNoteDifferee('));
        expect(avecRepere.length).toBe(2);
        avecRepere.forEach((b) => {
            expect(b).toContain('badgeNoteDifferee({ repereSeul: true })');
            expect(b).not.toContain('badgeNoteDifferee()');
        });
    });
});

/* ---------- 8.36 : le R des pseudonymes ---------- */

describe('#1085 · 8.36, l\'écran du registre dit d\'où vient le R', () => {
    function rendu(anonyme) {
        const store = storeBase();
        Object.keys(store).filter((k) => k.startsWith('test_')).forEach((k) => delete store[k]);
        Object.assign(store, {
            trimestres: [{ id: 'h2026', nom: 'Hiver 2026', session: 'H', annee: 2026, actif: true }],
            h2026_groupeEtudiants: [{ da: '2000001', nom: 'Vernis', prenom: 'Fictbruna', groupe: '00001' }]
        });
        const b = monter(store, {
            modules: ['js/registre-longitudinal.js'],
            objetsExportes: ['registreLongitudinal'],
            globaux: {
                cle: (k) => 'h2026_' + k,
                cleSource: (k, t) => t + '_' + k,
                obtenirTrimestres: () => JSON.parse(JSON.stringify(store.trimestres)),
                estModeAnonymisation: () => anonyme,
                calculerEtStockerIndicesCP: () => {},
                calculerTousLesIndices: () => ({})
            }
        });
        b.win.estModeAnonymisation = () => anonyme;
        b.win.initialiserRegistreLongitudinal();
        // Les paragraphes posés en tête du conteneur (le faux DOM ne sert pas getElementById pour eux).
        return (b.elements['registre-longitudinal-conteneur'].children || []).map((el) => el.textContent || '');
    }

    it('en mode anonymisé, une ligne d\'aide le dit', () => {
        const aide = rendu(true).filter((t) => t.includes('le R vient de « registre »'));
        expect(aide).toHaveLength(1);
        expect(aide[0]).toContain('Élève R1');
    });

    it('hors du mode anonymisé, aucun pseudonyme ne paraît : la ligne non plus', () => {
        const textes = rendu(false);
        expect(textes.length).toBeGreaterThan(1);   // l'écran est bien rendu
        expect(textes.some((t) => t.includes('registre »') || t.includes('Élève R'))).toBe(false);
    });
});

/* ---------- 8.53 : la maquette hors du menu de pratique d'un groupe-cours ---------- */

describe('#1085 · 8.53, une maquette reste hors du menu de pratique d\'un groupe-cours', () => {
    // La fonction vraie, extraite du source et jouée sur un menu réel.
    function peuplerMenu(pratiques, enDemo) {
        const corps = tranche(lire('js/trimestre-v2.js'), "const selectPratique = document.getElementById('v2-gc-pratique');", 'selectPratique.innerHTML = html;')
            + 'selectPratique.innerHTML = html; }'; // security-ok: texte du source rejoué dans jsdom, données fictives
        const dom = new JSDOM('<body><select id="v2-gc-pratique"></select></body>');
        // eslint-disable-next-line no-new-func
        new Function('document', 'db', 'cle', 'enDemoLegacy', 'echapperHtml', corps)(
            dom.window.document,
            { getSync: () => pratiques },
            (k) => 'h2027_' + k,
            enDemo,
            (t) => String(t)
        );
        return Array.from(dom.window.document.querySelectorAll('#v2-gc-pratique option')).map((o) => o.value);
    }

    const PRATIQUES = [
        { id: 'pratique-a', nom: 'Sommative fictive', dansBibliotheque: true },
        { id: 'maquette-1', nom: 'Sommative fictive (maquette 1)', dansBibliotheque: true, estMaquette: true },
        { id: 'adoptee', nom: 'Maquette adoptée', dansBibliotheque: true, estMaquette: false },
        { id: 'hors-biblio', nom: 'Hors bibliothèque', dansBibliotheque: false },
        { id: 'demo', nom: 'Pratique de la démo', dansBibliotheque: true, isDemo: true }
    ];

    it('ni la maquette ni la pratique hors bibliothèque ; la maquette adoptée, oui', () => {
        expect(peuplerMenu(PRATIQUES, false)).toEqual(['', 'pratique-a', 'adoptee']);
    });

    it('en démo, même règle pour la maquette', () => {
        expect(peuplerMenu(PRATIQUES, true)).toEqual(['', 'pratique-a', 'adoptee', 'demo']);
    });

    it('le stock : un groupe-cours qui porte déjà une maquette la garde à l\'ouverture de sa fiche', () => {
        const bloc = tranche(lire('js/trimestre-v2-groupes-cours.js'), "selectPratique.value = gc.pratiqueId || '';", 900);
        expect(bloc).toContain('selectPratique.value !== gc.pratiqueId');
        expect(bloc).toContain('selectPratique.appendChild(option)');
        // Par textContent : le nom d'une pratique est un texte d'utilisateur.
        expect(bloc).toContain('option.textContent = enBase.nom || enBase.id');
    });
});

/* ---------- 8.65 : une production sans durée mesurée ---------- */

describe('#1085 · 8.65, une production sans durée mesurée paraît dans la charge', () => {
    const GC = 'GC_fictif_A';
    const MESUREE = 'Activité mesurée (texte fictif)';
    const NEUVE = 'Activité jamais mesurée (texte fictif)';
    const da = (i) => '90000' + String(i).padStart(2, '0');
    const fichier = (prod, i) => ({ id: 'F_' + prod + '_' + i, etudiantDA: da(i), productionId: prod, groupeCoursId: GC });
    const evaluation = (prod, i, duree) => ({
        id: 'EVAL_' + prod + '_' + i, etudiantDA: da(i), productionId: prod, groupeCoursId: GC,
        criteres: [{ critereId: 'CR1', niveauSelectionne: 'M' }],
        ...(duree ? { dureeEvaluation: duree } : {}),
        dateCreation: '2026-09-30T13:00:00.000Z'
    });
    const serie = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1));

    function monterRythme(store) {
        const win = chargerScript('js/rythme.js', {
            db: { getSync: (k, d) => (k in store ? store[k] : d), setSync: (k, v) => { store[k] = v; }, removeSync: (k) => { delete store[k]; } },
            cle: (k) => `a2026_${k}`,
            obtenirDonneesSelonMode: (k) => store[`a2026_${k}`] || [],
            echapperHtml: (t) => String(t ?? ''),
            MutationObserver: class { observe() {} disconnect() {} },
            document: { getElementById: () => null, querySelectorAll: () => [], addEventListener: () => {}, body: {} }
        }, predicatsTableauNotation());
        return win.Rythme;
    }

    function store() {
        return {
            a2026_groupesCours: [{ id: GC, groupeNum: '00007' }],
            a2026_productions: [
                { id: 'PROD_1', titre: 'Artefact 1', activiteApprentissage: MESUREE, echeancesParGroupe: { [GC]: { assignee: true, date: '2026-09-15' } } },
                { id: 'PROD_2', titre: 'Artefact 2', activiteApprentissage: NEUVE, echeancesParGroupe: { [GC]: { assignee: true, date: '2026-10-01' } } },
                { id: 'PROD_3', titre: 'Artefact 3', activiteApprentissage: NEUVE, echeancesParGroupe: { [GC]: { assignee: true, date: '2026-10-20' } } }
            ],
            a2026_fichiersTravaux: [...serie(10, (i) => fichier('PROD_1', i)), ...serie(8, (i) => fichier('PROD_2', i))],
            a2026_evaluationsSauvegardees: serie(4, (i) => evaluation('PROD_1', i, 300))
        };
    }

    it('le lot sans durée existe, compte ses copies, et ne porte ni moyenne ni temps', () => {
        const estimations = monterRythme(store()).estimationsDeLaCharge();
        expect(estimations.map((e) => e.productionId)).toEqual(['PROD_1', 'PROD_2']);   // PROD_3 : ni copie ni évaluation
        const neuf = estimations[1];
        expect(neuf.sansMesure).toBe(true);
        expect(neuf.totalCopies).toBe(8);
        expect(neuf.copiesRestantes).toBe(8);
        expect(neuf.moyenneMs).toBeNull();
        expect(neuf.tempsEstimeMs).toBe(0);
        expect(neuf.dateRemise).toBe('2026-10-01');
    });

    it('le lot mesuré ne change pas : 6 copies × 5:00 × marge 1,25', () => {
        const mesure = monterRythme(store()).estimationsDeLaCharge()[0];
        expect(mesure.sansMesure).toBe(false);
        expect(mesure.copiesRestantes).toBe(6);
        expect(mesure.tempsEstimeMs).toBe(6 * 300 * 1000 * 1.25);
    });

    it('sans AUCUNE durée dans le trimestre, les copies en main se comptent quand même', () => {
        const s = store();
        s.a2026_evaluationsSauvegardees = serie(4, (i) => evaluation('PROD_1', i, 0));
        const estimations = monterRythme(s).estimationsDeLaCharge();
        expect(estimations.map((e) => [e.productionId, e.copiesRestantes, e.sansMesure])).toEqual([['PROD_1', 6, true], ['PROD_2', 8, true]]);
    });

    it('un lot TERMINÉ dont l\'activité n\'a aucune durée reste absent : seules les copies en main le font paraître', () => {
        const s = store();
        s.a2026_evaluationsSauvegardees = [...serie(4, (i) => evaluation('PROD_1', i, 300)), ...serie(8, (i) => evaluation('PROD_2', i, 0))];
        expect(monterRythme(s).estimationsDeLaCharge().map((e) => e.productionId)).toEqual(['PROD_1']);
    });

    it('l\'affichage écrit « — » plutôt que « NaN:NaN », et le planning ne reçoit aucun lot sans temps', () => {
        const src = lire('js/rythme.js');
        expect(src).toContain("(est.sansMesure ? '—' : formaterDuree(est.moyenneMs))");
        expect(src).toContain("((estComplet || est.sansMesure) ? '—' : formaterDureeTexte(est.tempsEstimeMs))");
        expect(src).toContain('return e.copiesRestantes > 0 && !e.sansMesure;');
        // L'accueil n'additionne que des temps positifs : un lot sans mesure n'y ajoute rien.
        expect(lire('js/accueil-aujourdhui.js')).toContain('!(est.tempsEstimeMs > 0)');
    });
});
