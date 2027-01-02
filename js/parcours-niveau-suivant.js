/* =================================================================
   LE PARCOURS « VISER LE NIVEAU SUIVANT » (1.324, 1er janv. 2027)
   plans de travail/CONSIGNE-2027-01-01-parcours-niveau-suivant.md (cadrage et textes validés par Grégoire le 1er janv. 2027).

   Il développe une approche : LIRE, dans une production, où en est la compréhension sur un critère, puis écrire une
   rétroaction qui mène vers le niveau suivant. Le repère est la taxonomie SOLO (Biggs et Collis, 1982), qui reste la
   LUNETTE DE L'ENSEIGNANT·E : aucun mot de niveau SOLO n'est écrit pour l'étudiant·e, et l'application n'affiche aucun
   niveau SOLO dans ce parcours (décision de Grégoire, 1er janv. 2027 : « Aucun, la personne lit »). Il ne dépend donc ni
   du réglage SOLO ni des niveaux SOLO de l'échelle.

   ⚠ LES TEXTES (`TEXTES`, plus bas, et rien ailleurs) sont ceux que Grégoire a validés le 1er janv. 2027, mot pour mot :
   tests/unit/sentinelle-parcours-niveau-suivant-2027-01-01.test.js les confronte à la consigne. Vocabulaire imposé :
   « niveau suivant », « passer », « saut » ; jamais « pas » ni « palier ».

   DEUX TEMPS.
   · « JE REGARDE », dans la démo : sept bulles. Les trois productions fictives sur « Deux-Rives » (Tapir Doux, Loutre
     Enjouée, Antilope Vaillante ; js/materiel-copies-deux-rives.js, chargé à la demande) sont montrées dans une LISEUSE
     propre au parcours, posée par-dessus la page. CHOIX TECHNIQUE (dit à Grégoire) : ces trois productions ne sont dans la
     démo, reçues et évaluées, qu'après trois autres exemples ; la liseuse les montre sans dépendre de cette chaîne. Le
     modèle N'ÉCRIT RIEN, ni dans la démo ni ailleurs : « Remplir » pose la rétroaction modèle dans la liseuse seulement.
   · « NOUS FAISONS », avec la classe : cinq bulles, sur l'écran d'évaluation d'une production déjà évaluée. Le parcours
     ne touche à aucun champ : c'est la personne qui écrit, dans le champ de rétroaction de l'évaluation. Il suggère le
     critère au niveau le plus bas (lu dans l'évaluation ouverte et son échelle), sans rien enregistrer. Le champ désigné
     est « Un mot pour ton étudiant·e » : lui seul, écrit à la main, s'imprime sur le PDF.
   ================================================================= */
(function () {
    'use strict';

    var ID = 'niveau-suivant';
    var TITRE = 'Viser le niveau suivant';
    var LIGNE = "De la lecture d'une production à une rétroaction qui dit quoi faire ensuite.";

    var M = function () { return window.ParcoursMoteur; };
    var K = function () { return window.ParcoursClasse; };

    var EN_MESURE = "de lire où en est la compréhension d'un critère dans une production, puis d'écrire une rétroaction qui mène vers le niveau suivant";
    var OBJECTIF = 'À la fin de ce parcours, tu seras en mesure ' + EN_MESURE + '.';
    var OBJECTIF_ATTEINT = 'Objectif atteint : tu es en mesure ' + EN_MESURE + '.';
    var MOT_SUIVANT = 'Suivant';

    // Les trois productions de l'exemple, par DA (js/materiel-copies-deux-rives.js).
    var PRODUCTIONS = Object.freeze({
        tapir: Object.freeze({ da: '9900005', nom: 'Tapir Doux' }),
        loutre: Object.freeze({ da: '9900002', nom: 'Loutre Enjouée' }),
        antilope: Object.freeze({ da: '9900006', nom: 'Antilope Vaillante' })
    });

    // =================================================================
    // LES TEXTES — VALIDÉS PAR GRÉGOIRE LE 1er JANV. 2027, MOT POUR MOT (numéros de la consigne entre crochets)
    // Une ligne : ['n', explication], ['c', le geste], ['q', une des quatre questions].
    // =================================================================

    var QUESTIONS = [
        'La réponse est-elle pertinente ?',                                                   // [9]
        "Combien d'éléments justes sont reconnus : un seul, ou plusieurs ?",                  // [10]
        'Ces éléments sont-ils reliés : comparés, regroupés, pesés ?',                        // [11]
        'La réflexion dépasse-t-elle ce qui est donné ?'                                      // [12]
    ];
    var LE_SUIVANT = 'La première question à laquelle la production ne répond pas encore montre le niveau suivant à viser.';   // [13]

    // [24] La rétroaction modèle, critère « Nuance », pour Loutre Enjouée.
    var RETROACTION_MODELE = "Tu as relevé beaucoup d'éléments justes et tu les nommes bien : le motif de novembre, les bottes, les paires. Pour l'instant, ils sont placés l'un après l'autre. Dans ta prochaine analyse, choisis-en deux et écris ce que leur rapprochement fait voir.";

    var TEXTES_MODELE = [
        {
            titre: 'Une lunette pour toi',
            lignes: [
                ['n', 'Dans la démo, tu relis trois productions de ton deuxième groupe. Rien ne touche à tes données.'],                                                   // [5]
                ['n', "Quand tu évalues, tu sais dire si un critère est réussi. Ici, tu t'exerces à dire où en est la compréhension, pour savoir quoi demander ensuite."],   // [6]
                ['n', "Ton repère est la taxonomie SOLO (Biggs et Collis, 1982). C'est une lunette pour toi : l'étudiant·e n'a pas à la connaître, et aucun de ses mots n'ira dans ta rétroaction."],   // [7]
                ['n', "L'exemple est en littérature. La même lecture se fait dans une autre discipline."]                                                                    // [8]
            ]
        },
        {
            titre: "Quatre questions, dans l'ordre",
            lignes: QUESTIONS.map(function (q) { return ['q', q]; }).concat([['n', LE_SUIVANT]])
        },
        {
            titre: 'Tapir Doux : quelques éléments',
            production: 'tapir',
            lignes: [
                ['n', "Sept notes : « elle est vieille », « contraste ? ». Elles sont justes, mais peu nombreuses. D'autres éléments comparables ne sont pas vus."],   // [14]
                ['n', "La production s'arrête à la deuxième question. Pour passer au niveau suivant : en relever d'autres."]                                            // [15]
            ]
        },
        {
            titre: 'Loutre Enjouée : des éléments côte à côte',
            production: 'loutre',
            lignes: [
                ['n', "Une vingtaine d'éléments, bien nommés : « motif : novembre x6 », « durée : 12 ans »."],                              // [16]
                ['n', "Ils sont énumérés l'un après l'autre. Les pièces du puzzle sont là, sans l'image d'ensemble."],                      // [17]
                ['n', 'La production répond à la deuxième question, pas à la troisième. Pour passer au niveau suivant : les relier.']      // [18]
            ]
        },
        {
            titre: 'Antilope Vaillante : des éléments reliés',
            production: 'antilope',
            lignes: [
                ['n', "Ici, deux éléments rapprochés donnent une idée : « 2011 + 12 ans : le calendrier s'est arrêté au départ de Bébert »."],                                    // [19]
                ['n', "Une note va plus loin : « Elle ment mais c'est aussi vrai. Elle arrange un peu la vie pour vivre avec la mort. » Elle ne parle plus seulement du texte."],   // [20]
                ['n', "Ce dernier saut est rare au collégial. Ne l'attends pas : reconnais-le quand il paraît."]                                                                   // [21]
            ]
        },
        {
            titre: 'La rétroaction de Loutre Enjouée',
            production: 'loutre',
            lignes: [
                ['n', "Trois phrases : où elle en est, ce qui est attendu de plus, un geste pour la prochaine production. Elles s'écrivent dans les mots du critère."],   // [22]
                ['c', "Regarde l'exemple se remplir : touche « Remplir »"]                                                                                                   // [23]
            ]
        },
        {
            titre: 'Quand tout y est',
            lignes: [
                ['n', 'Quand la production répond aux quatre questions, ta rétroaction nomme ce qui est réussi, sans rien imposer de plus.'],                                                       // [25]
                ['n', "Tu peux y ajouter une question qui invite à aller plus loin. Par exemple : « On dirait que le personnage a mis sa vie en scène, tu ne trouves pas ? Pourquoi faire ? »"]   // [26]
            ]
        }
    ];

    // [28] Sans aucune évaluation faite, « Nous faisons » ne part pas.
    var REFUS = "Évalue d'abord une production : ce parcours part d'une évaluation faite.";

    var TEXTES = [
        { titre: 'Une production évaluée', lignes: [['c', "Ouvre l'évaluation d'une production que tu as déjà évaluée."]] },                                                  // [27]
        {
            titre: 'Le critère à travailler',
            propose: function (nom) { return "L'application te propose le critère au niveau le plus bas : " + nom + '.'; },                                                  // [29]
            lignes: [['n', "C'est une suggestion. Garde-le, ou prends celui qui aidera le plus cet·te étudiant·e."]]                                                           // [30]
        },
        {
            titre: 'Lis la production',
            lignes: [['n', "La production sous les yeux, réponds pour toi aux quatre questions, dans l'ordre."]]                                                               // [31]
                .concat(QUESTIONS.map(function (q) { return ['q', q]; })).concat([['n', LE_SUIVANT]])
        },
        {
            titre: 'Écris ta rétroaction',
            lignes: [
                ['n', 'Dans « Un mot pour ton étudiant·e », écris trois phrases : où elle ou il en est, ce qui est attendu de plus, un geste concret pour la prochaine production.'],   // [32]
                ['n', 'Écris dans les mots de ton critère et de ta discipline, sans nommer de niveau SOLO.']                                                                      // [33]
            ]
        },
        {
            titre: TITRE,
            lignes: [['n', "Ta rétroaction partira avec le PDF. Tu peux la retoucher tant que l'évaluation n'est pas verrouillée."]]                                           // [34]
        }
    ];

    // ---------- Les lignes d'une bulle ----------

    function lignesDe(defs) {
        return defs.map(function (d) {
            if (d[0] === 'c') return { texte: d[1], geste: true };
            if (d[0] === 'q') return { texte: d[1], note: true, classe: 'pns-question' };
            return { texte: d[1], note: true };
        });
    }

    function enDemo() { return typeof estEnModeDemo === 'function' && estEnModeDemo(); }
    function $(sel, dans) { return (dans || document).querySelector(sel); }
    function vis(el) { return el && M().visible(el) ? el : null; }
    function suivante() { var i = M().etapeCourante(); if (i !== null) M().allerA(i + 1); }
    function SUIVANT() { return [{ libelle: MOT_SUIVANT, primaire: true, action: suivante }]; }

    // =================================================================
    // LA LISEUSE : les trois pages fictives, par-dessus la page, en lecture seule
    // =================================================================

    var JETON_DU_MATERIEL = '20270101s';   // écrit en dur : le fichier du matériel change, ce jeton change (#825, #547)
    var adresses = {};                       // da → adresse (blob:) de l'image de la page

    function chargerLesCopies() {
        return new Promise(function (ok) {
            if (window.MaterielCopiesDeuxRives) { ok(window.MaterielCopiesDeuxRives); return; }
            var s = document.createElement('script');
            s.src = 'js/materiel-copies-deux-rives.js?v=' + JETON_DU_MATERIEL;
            s.onload = function () { ok(window.MaterielCopiesDeuxRives || null); };
            s.onerror = function () { ok(null); };
            document.head.appendChild(s);
        });
    }

    function octetsDe(base64) {
        var brut = atob(base64), t = new Uint8Array(brut.length);
        for (var k = 0; k < brut.length; k++) t[k] = brut.charCodeAt(k);
        return t;
    }

    /**
     * L'image d'une page. Une photo est servie telle quelle. Le PDF numérisé (une page, une image JPEG : la fabrique du
     * matériel) livre son image : du premier marqueur de début (FF D8) au dernier marqueur de fin (FF D9). Pure.
     */
    function imageDe(octets, type) {
        if (type !== 'application/pdf') return octets;
        var debut = -1, fin = -1;
        for (var i = 0; i < octets.length - 1 && debut === -1; i++) if (octets[i] === 0xFF && octets[i + 1] === 0xD8) debut = i;
        for (var j = octets.length - 2; j > debut && fin === -1; j--) if (octets[j] === 0xFF && octets[j + 1] === 0xD9) fin = j + 2;
        return debut === -1 || fin === -1 ? null : octets.subarray(debut, fin);
    }

    function adresseDe(cleProduction) {
        var p = PRODUCTIONS[cleProduction];
        if (adresses[p.da]) return adresses[p.da];
        var copie = (window.MaterielCopiesDeuxRives || []).find(function (c) { return c.nom.indexOf('_' + p.da + '_') !== -1; });
        var image = copie ? imageDe(octetsDe(copie.base64), copie.type) : null;
        if (!image) return '';
        adresses[p.da] = URL.createObjectURL(new Blob([image], { type: 'image/jpeg' }));
        return adresses[p.da];
    }

    var MOTS_LISEUSE = {
        titre: function (nom) { return nom + ' · production sur « Deux-Rives »'; },
        alt: function (nom) { return 'La production annotée de ' + nom; },
        retroaction: 'Rétroaction · critère « Nuance »',
        vide: 'La rétroaction s’écrira ici.',
        absent: 'La page de cette production n’a pas pu être chargée.'
    };

    function liseuse() { return document.getElementById('pns-liseuse'); }

    /** Pose (ou met à jour) la liseuse sur une production ; `avecRetroaction` ajoute la zone de la rétroaction modèle. */
    function montrer(cleProduction, avecRetroaction) {
        var p = PRODUCTIONS[cleProduction], l = liseuse();
        if (!l) {
            l = document.createElement('section');
            l.id = 'pns-liseuse';
            l.className = 'pns-liseuse';
            l.setAttribute('aria-label', 'Production de l’exemple');
            var titre = document.createElement('h2'); titre.className = 'pns-liseuse-titre';
            var page = document.createElement('div'); page.className = 'pns-liseuse-page';
            var img = document.createElement('img'); img.className = 'pns-liseuse-image';
            var manque = document.createElement('p'); manque.className = 'pns-liseuse-manque'; manque.hidden = true; manque.textContent = MOTS_LISEUSE.absent;
            page.appendChild(img); page.appendChild(manque);
            var retro = document.createElement('div'); retro.className = 'pns-liseuse-retro'; retro.hidden = true;
            var etiquette = document.createElement('p'); etiquette.className = 'pns-liseuse-retro-titre'; etiquette.textContent = MOTS_LISEUSE.retroaction;
            var texte = document.createElement('p'); texte.className = 'pns-liseuse-retro-texte'; texte.id = 'pns-liseuse-retro-texte';
            retro.appendChild(etiquette); retro.appendChild(texte);
            l.appendChild(titre); l.appendChild(retro); l.appendChild(page);
            document.body.appendChild(l);
        }
        $('.pns-liseuse-titre', l).textContent = MOTS_LISEUSE.titre(p.nom);
        var adresse = adresseDe(cleProduction), image = $('.pns-liseuse-image', l);
        if (l.dataset.production !== cleProduction) { $('.pns-liseuse-page', l).scrollTop = 0; l.dataset.production = cleProduction; }
        image.hidden = !adresse;
        if (adresse && image.getAttribute('src') !== adresse) image.setAttribute('src', adresse);
        image.alt = MOTS_LISEUSE.alt(p.nom);
        $('.pns-liseuse-manque', l).hidden = !!adresse;
        var retro = $('.pns-liseuse-retro', l);
        retro.hidden = !avecRetroaction;
        if (avecRetroaction && !retroactionPosee()) {
            var t = $('.pns-liseuse-retro-texte', l); t.textContent = MOTS_LISEUSE.vide; t.classList.add('pns-liseuse-retro-texte--vide');
        }
        return l;
    }

    function cacher() {
        var l = liseuse();
        if (l) l.remove();
    }

    function retroactionPosee() {
        var t = document.getElementById('pns-liseuse-retro-texte');
        return !!t && t.textContent === RETROACTION_MODELE;
    }

    /** « Remplir » : la rétroaction modèle paraît dans la liseuse. Rien n'est écrit dans les données. */
    function poserLaRetroaction() {
        var t = document.getElementById('pns-liseuse-retro-texte');
        if (!t) return;
        t.textContent = RETROACTION_MODELE;
        t.classList.remove('pns-liseuse-retro-texte--vide');
    }

    // =================================================================
    // « JE REGARDE » : SEPT BULLES
    // =================================================================

    function etapeDuModele(k, o) {
        var t = TEXTES_MODELE[k];
        var e = {
            titre: t.titre,
            lignesVivantes: true,
            avant: async function () { if (t.production) montrer(t.production, k === 5); else cacher(); },
            lignes: function () { return lignesDe(t.lignes); },
            zones: function () { var l = liseuse(); return l ? [$('.pns-liseuse-page', l)] : []; },
            fleches: function () { return []; },
            contour: function () { return null; }
        };
        if (!t.production) e.centre = true;
        Object.keys(o || {}).forEach(function (c) { Object.defineProperty(e, c, Object.getOwnPropertyDescriptor(o, c)); });
        if (!Object.getOwnPropertyDescriptor(e, 'boutons')) Object.defineProperty(e, 'boutons', { get: SUIVANT, enumerable: true });
        return e;
    }

    function suitesDuModele() { return K().suitesDuModele(ID, terminerModele); }

    var ETAPES_MODELE = [
        etapeDuModele(0),
        etapeDuModele(1),
        etapeDuModele(2),
        etapeDuModele(3),
        etapeDuModele(4),
        // 6 · La rétroaction modèle : « Remplir », puis « Suivant ».
        etapeDuModele(5, {
            secondeForme: retroactionPosee,
            zones: function () { var l = liseuse(); return l ? [$('.pns-liseuse-retro', l)] : []; },
            lignes: function () { return lignesDe(retroactionPosee() ? [TEXTES_MODELE[5].lignes[0]] : TEXTES_MODELE[5].lignes); },
            get boutons() {
                return retroactionPosee() ? SUIVANT() : [{ libelle: K().mots.remplir, primaire: true, action: function () { K().remplir(poserLaRetroaction); } }];
            }
        }),
        // 7 · La fin : « Objectif atteint », la suite et ses boutons sont posés par le moteur et le panneau.
        etapeDuModele(6, {
            lignes: function () { return lignesDe(TEXTES_MODELE[6].lignes).concat([{ texte: K().consigneDesSuites(suitesDuModele()), geste: true }]); },
            sansSortie: true,
            get boutons() { return suitesDuModele(); }
        })
    ];

    var DEF_MODELE = { id: ID + '-modele', etapes: ETAPES_MODELE, lienSortie: 'Plus tard', objectif: OBJECTIF, objectifAtteint: OBJECTIF_ATTEINT };

    async function lancerModele() {
        if (!enDemo() && typeof activerModeDemo === 'function') await activerModeDemo();
        if (!enDemo()) return;
        await chargerLesCopies();
        var e = window.Assistance.etatModeleDe(ID);
        var depuis = e.etat === 'en-cours' ? Math.min(e.etape || 0, ETAPES_MODELE.length - 1) : 0;
        window.Assistance.definirEtatModele(ID, 'en-cours', depuis);
        return M().lancer(DEF_MODELE, {
            depuis: depuis,
            surEtape: function (n) { window.Assistance.definirEtatModele(ID, 'en-cours', n); },
            surQuitter: cacher,
            surEchap: cacher,
            verifier: enDemo
        });
    }

    function terminerModele() {
        cacher();
        window.Assistance.definirEtatModele(ID, 'fait', 0);
        M().fermer();
    }

    /** « Refaire » : le modèle n'a rien écrit ; il suffit de refermer sa liseuse. */
    async function defaireModele() { cacher(); return true; }

    // =================================================================
    // « NOUS FAISONS » : CINQ BULLES, SUR L'ÉCRAN D'ÉVALUATION
    // =================================================================

    function evaluationsFaites() {
        if (typeof db === 'undefined' || typeof cle !== 'function') return [];
        var v = db.getSync(cle('evaluationsSauvegardees'), []);
        return Array.isArray(v) ? v : [];
    }
    function refus() { return evaluationsFaites().length ? null : REFUS; }

    // LE CHAMP OÙ LA PERSONNE ÉCRIT : « Un mot pour ton étudiant·e » (`#motPourEtudiant1`), le seul champ écrit à la main qui
    // s'imprime sur le PDF. La rétroaction générée (`#retroactionFinale1`) suit les niveaux : réécrite, elle ne va PAS sur
    // le PDF (l'application le dit elle-même, `#avisRetroactionReecrite`). Mesuré le 1er janv. 2027 en codant ; le cadrage
    // nommait l'autre champ par erreur, et voulait « le champ qui part avec le PDF ».
    function champDuMot() { return vis(document.getElementById('motPourEtudiant1')); }
    /** Une évaluation est ouverte à l'écran (son champ de rétroaction, ou celui du mot, se voit). */
    function champRetroaction() { return champDuMot() || vis(document.getElementById('retroactionFinale1')); }
    function etatDeLEvaluation() { return typeof window.etatVivantEvaluationEnCours === 'function' ? window.etatVivantEvaluationEnCours() : null; }

    /**
     * Le critère au niveau le plus bas : parmi `criteres` ({ id: code du niveau }), celui dont le niveau est le plus bas
     * dans `niveaux` (les niveaux de l'échelle : rangés par leur borne `min` quand tous en portent une, sinon dans l'ordre
     * de l'échelle, du plus bas au plus haut) ; à égalité, le premier de la grille (`ordre`). Un niveau inconnu de
     * l'échelle ne compte pas. Pure. Rend l'id du critère, ou null.
     */
    function critereLePlusBas(criteres, niveaux, ordre) {
        var rangs = {}, liste = (niveaux || []).filter(function (n) { return n && n.code !== undefined; });
        var parBorne = liste.length > 0 && liste.every(function (n) { return typeof n.min === 'number' && isFinite(n.min); });
        liste.forEach(function (n, k) { rangs[String(n.code)] = parBorne ? n.min : k; });
        var ids = (ordre && ordre.length ? ordre : Object.keys(criteres || {})).filter(function (id) { return criteres && criteres[id] !== undefined; });
        var choisi = null, bas = Infinity;
        ids.forEach(function (id) {
            var r = rangs[String(criteres[id])];
            if (r !== undefined && r < bas) { bas = r; choisi = id; }
        });
        return choisi;
    }

    function grilleDe(id) {
        var liste = typeof db !== 'undefined' && typeof cle === 'function' ? db.getSync(cle('grillesTemplates'), []) : [];
        return (Array.isArray(liste) ? liste : []).find(function (g) { return g && String(g.id) === String(id); }) || null;
    }

    /** Le nom du critère suggéré pour l'évaluation ouverte ; '' si rien ne permet de le dire. */
    function critereSuggere() {
        var e = etatDeLEvaluation();
        if (!e || !e.criteres) return '';
        var echelle = typeof window.obtenirEchelleResolue === 'function' ? window.obtenirEchelleResolue(e.echelleId || null) : null;
        var grille = grilleDe(e.grilleId);
        var criteresDeLaGrille = grille && Array.isArray(grille.criteres) ? grille.criteres : [];
        var id = critereLePlusBas(e.criteres, echelle && echelle.niveaux, criteresDeLaGrille.map(function (c) { return String(c.id); }));
        var c = criteresDeLaGrille.find(function (x) { return String(x.id) === String(id); });
        return c && c.nom ? String(c.nom) : '';
    }

    /** Les bulles 2 à 4 supposent l'évaluation ouverte : refermée, le parcours revient à la première. */
    function tenirLEvaluation(k) {
        return async function () { if (!champRetroaction() && M().etapeCourante() === k) M().allerA(0); };
    }

    function etape(k, o) {
        var t = TEXTES[k];
        var e = { titre: t.titre, lignesVivantes: true, lignes: function () { return lignesDe(t.lignes); } };
        Object.keys(o || {}).forEach(function (c) { Object.defineProperty(e, c, Object.getOwnPropertyDescriptor(o, c)); });
        return e;
    }

    var ETAPES = [
        // 1 · Une production évaluée : la personne ouvre elle-même une évaluation.
        etape(0, {
            lieu: function () { return !champRetroaction(); },
            avant: async function () { if (!champRetroaction() && typeof naviguerVers === 'function') naviguerVers('evaluations', 'liste'); },
            atteint: function () { return !!champRetroaction(); }
        }),
        // 2 · Le critère à travailler : une suggestion, lue dans l'évaluation ouverte.
        etape(1, {
            avant: tenirLEvaluation(1),
            lignes: function () {
                var nom = critereSuggere();
                return lignesDe((nom ? [['n', TEXTES[1].propose(nom)]] : []).concat(TEXTES[1].lignes));
            },
            get boutons() { return SUIVANT(); }
        }),
        // 3 · Lis la production : les quatre questions.
        etape(2, { avant: tenirLEvaluation(2), get boutons() { return SUIVANT(); } }),
        // 4 · Écris ta rétroaction : le champ de l'évaluation, que la personne remplit elle-même.
        etape(3, {
            avant: tenirLEvaluation(3),
            zones: function () { return [champDuMot()].filter(Boolean); },
            get boutons() { return SUIVANT(); }
        }),
        // 5 · La fin.
        etape(4, {
            centre: true,
            lignes: function () { return lignesDe(TEXTES[4].lignes).concat([{ texte: 'Touche « Terminer »', geste: true }]); },
            boutons: [{ libelle: 'Terminer', primaire: true, action: function () { terminer(); } }]
        })
    ];

    var DEF = { id: ID, etapes: ETAPES, lienSortie: 'Plus tard', objectif: OBJECTIF, objectifAtteint: OBJECTIF_ATTEINT };

    function lancer(depuis) {
        if (refus()) return;
        cacher();
        var i = champRetroaction() ? Math.max(0, Math.min(Number(depuis) || 0, ETAPES.length - 1)) : 0;
        window.Assistance.definirEtat(ID, 'en-cours', i);
        return M().lancer(DEF, {
            depuis: i,
            surEtape: function (n) { window.Assistance.definirEtat(ID, 'en-cours', n); },
            surQuitter: function () {},
            surEchap: function () { terminer(); },
            verifier: function () { return !enDemo(); }
        });
    }

    function terminer() {
        window.Assistance.definirEtat(ID, 'fait', 0);
        M().fermer();
    }

    window.Assistance.enregistrer({
        id: ID,
        titre: TITRE,
        ligne: LIGNE,
        // La page d'une production et la bulle côte à côte demandent la largeur.
        grandEcranSeulement: true,
        total: ETAPES.length,
        refus: refus,
        lancer: lancer,
        totalModele: ETAPES_MODELE.length,
        lancerModele: lancerModele,
        defaireModele: defaireModele
    });

    // Pour la sentinelle des textes et les bancs.
    window.ParcoursNiveauSuivant = {
        id: ID, titre: TITRE, ligne: LIGNE, objectif: OBJECTIF, objectifAtteint: OBJECTIF_ATTEINT,
        questions: QUESTIONS, leSuivant: LE_SUIVANT, retroactionModele: RETROACTION_MODELE, refusTexte: REFUS,
        textes: TEXTES, textesModele: TEXTES_MODELE, etapes: ETAPES, etapesModele: ETAPES_MODELE,
        definition: DEF, definitionModele: DEF_MODELE, productions: PRODUCTIONS, motsLiseuse: MOTS_LISEUSE,
        critereLePlusBas: critereLePlusBas, imageDe: imageDe, refus: refus, terminer: terminer
    };
})();
