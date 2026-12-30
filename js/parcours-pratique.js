/* =================================================================
   LE DIXIÈME PARCOURS, « CHOISIR TA PRATIQUE DE NOTATION » (30 déc. 2026 ; titre provisoire)
   La moitié « approche » du parcours « Évaluer une première production », dont Grégoire a accepté la coupe le 30 déc.
   2026. Le parcours actuel reste en place, entier : celui-ci s'ajoute, rien n'est retiré.

   SON CRITÈRE (accepté par Grégoire, 30 déc. 2026) : un parcours montre comment des approches servent, dans Luciole, à
   évaluer ou à dépister. Ici, les trois familles de pratiques : ce que chacune change pour l'étudiant·e et pour sa note.

   ⚠ TEXTES PROPOSÉS par Claude Code (30 déc. 2026), À VALIDER par Grégoire. Ils ne vivent que dans `TEXTES` et `NOUS`.
   Les réponses des trois familles (« Ce qui compte », « Reprise », « La note ») ne sont pas recopiées : la bulle 4 de
   « Nous faisons » lit celles que Grégoire a validées le 29 nov. 2026 (`VueSimple.MOTS.familles`).

   « JE REGARDE », sept bulles, dans la démo, sur les trois groupes à comparer (js/pack-demo-trois-groupes.js, #1425) :
   mêmes étudiant·es, mêmes travaux, seule la pratique change. Les groupes sont ajoutés s'ils manquent, par le geste du
   bandeau de la démo ; ils y restent ensuite, avec leur bouton pour les retirer. Rien d'autre ne s'écrit. Les chiffres
   que les bulles nomment sont vérifiés à l'écran par tests/integration/parcours-pratique-2026-12-30.spec.js.

   « NOUS FAISONS », cinq bulles, sur les vraies données : la voie (l'assistant), les réponses, l'application au cours
   actif (ou « Continuer sans l'appliquer »), ce que la pratique veut dire pour la classe, la fin. Les gestes et la
   lecture des données sont ceux du parcours « Évaluer » (`ParcoursEvaluer.gestesDePratique`) : une seule écriture. Une
   pratique qui existe déjà fait les deux premières bulles ; appliquée, la troisième (règle de #1273).
   ================================================================= */
(function () {
    'use strict';

    var ID = 'pratique';
    // Le dernier du panneau : les textes validés des neuf autres nomment des parcours par leur numéro.
    var RANG = 10;
    var TITRE = 'Choisir ta pratique de notation';
    var LIGNE = 'Trois familles de pratiques : ce que chacune change pour l\'étudiant·e et pour sa note.';
    var SUITE = 'evaluer';

    var M = function () { return window.ParcoursMoteur; };
    var K = function () { return window.ParcoursClasse; };
    var G = function () { return window.ParcoursEvaluer.gestesDePratique; };

    var REFUS_SANS_CLASSE = "Commence par « Mettre ta classe en place » : il faut une classe pour lui appliquer une pratique.";

    // Le matériel : des identités du pack des trois groupes.
    var GROUPES = Object.freeze({ cumulative: 'TROIS_GC_CUM', hybride: 'TROIS_GC_HYB', standards: 'TROIS_GC_STD' });
    var LYNX = Object.freeze({ cumulative: '9810004', hybride: '9820004', standards: '9830004' });
    var HERON = '9830002';
    var BLAIREAU = '9830003';

    // =================================================================
    // « JE REGARDE » : LES TEXTES. ['n', explication], ['c', le geste]. Espace insécable (\u00a0) devant « % ».
    // =================================================================

    var OBJECTIF = "À la fin de ce parcours, tu seras en mesure de comparer les trois familles de pratiques de notation : ce que chacune change pour l'étudiant·e et ce que sa note veut dire.";
    var OBJECTIF_ATTEINT = "Objectif atteint : tu es en mesure de comparer les trois familles de pratiques de notation : ce que chacune change pour l'étudiant·e et ce que sa note veut dire.";

    var TEXTES = [
        {
            titre: 'La même classe, trois fois',
            lieu: "Tu es dans « Suivi », à l'onglet « Étudiant·es ».",
            lignes: [
                ['n', "Dans la démo, une même classe fictive existe en trois groupes. Les huit travaux y sont les mêmes ; seule la pratique de notation change. Rien ne touche à tes données."],
                ['n', "Tu vas suivre Lynx Attentif, qui progresse lentement. Dans ce groupe, la pratique est cumulative : sa note est de 50,4\u00a0%."],
                ['c', "Touche « Suivant »"]
            ]
        },
        {
            titre: 'La cumulative',
            confirme: "C'est fait : tu as trouvé Lynx Attentif dans le premier groupe.",
            lignes: [
                ['n', "Voici le calcul de sa note, dans son profil. Ses résultats vont de 42,4\u00a0% au premier travail à 60\u00a0% au dernier. Les huit comptent, à poids égal : sa note est de 50,4\u00a0%."],
                ['n', "Pour l'étudiant·e, chaque production compte dès la première et son résultat est définitif."],
                ['n', "La note résume tout le trimestre, les débuts comme la fin."],
                ['c', "Touche « Voir sa note en hybride »"]
            ]
        },
        {
            titre: "L'hybride",
            confirme: "C'est fait : tu es dans le deuxième groupe, dont la pratique est hybride.",
            lignes: [
                ['n', "Ici, les travaux de Lynx sont évalués par niveaux et la règle retient les huit meilleurs. Comme il y en a huit, tous comptent : sa note est de 51,9\u00a0%, presque la même."],
                ['n', "Pour l'étudiant·e, un résultat n'est pas définitif : un travail peut être repris après ta rétroaction, ou laissé de côté si ta règle en retient moins. Personne n'a repris de travail dans cet exemple."],
                ['n', "La note reste un cumul, mais seulement de ce que ta règle retient."],
                ['c', "Touche « Voir sa note par standards »"]
            ]
        },
        {
            titre: "L'alternative : par standards",
            confirme: "C'est fait : tu es dans le troisième groupe, dont la pratique est alternative.",
            lignes: [
                ['n', "Ici, la note ne cumule plus les travaux : elle part de quatre cibles d'apprentissage. Pour chaque cible, la règle de cet exemple retient le meilleur niveau démontré, peu importe quand. La note de Lynx est de 61,3\u00a0%."],
                ['n', "Pour l'étudiant·e, un début difficile ne pèse plus une fois l'apprentissage démontré. Le détail de sa note montre aussi ce qui manque : « Appuyer par des preuves » est encore « Incomplet ou insuffisant »."],
                ['n', "La note dit où en est l'étudiant·e, cible par cible. « Par spécifications » est une autre pratique de la même famille."],
                ['c', "Touche « Suivant »"]
            ]
        },
        {
            titre: 'Ce que la note ne dit pas',
            confirme: "C'est fait : tu as vu la note de Lynx dans les trois groupes.",
            lieu: "Tu es revenu·e à la liste du groupe « Par standards ».",
            lignes: [
                ['n', "Blaireau Généreux a 80\u00a0% ici et 77,3\u00a0% en cumulative. Son dernier travail est pourtant en forte baisse : le meilleur niveau est retenu, alors la note ne le montre pas. La colonne « Constats », elle, le signale."],
                ['n', "Héron Tranquille a 72,5\u00a0% ici et 68,3\u00a0% en cumulative. Sa difficulté à appuyer ses idées par des preuves revient à chaque travail : la cumulative la fond dans la moyenne, les cibles la font voir."],
                ['n', "Aucune des trois familles ne dit tout. La note certifie, les constats servent au dépistage."],
                ['c', "Touche « Suivant »"]
            ]
        },
        {
            titre: "D'où viennent ces approches",
            confirme: "C'est fait : tu as vu ce que la note laisse de côté.",
            lignes: [
                ['n', "Ces familles viennent de la recherche et de la pratique enseignante, pas de Luciole. Luciole te permet de les appliquer à ton cours et de les combiner avec le dépistage."],
                ['n', "Le Conseil supérieur de l'éducation donne une raison de cumuler : il est « prudent de fonder le jugement évaluatif sur plusieurs traces d'apprentissage »."],
                ['n', "Il en décrit aussi une limite : « en cumulant les étapes au bulletin […], on garde aussi la trace des premières erreurs dans le résultat final »."],
                ['n', "Source : Évaluer pour que ça compte vraiment, 2018, p. 10."],
                ['c', "Touche « Suivant »"]
            ]
        },
        {
            titre: 'À quelle question ta note répond-elle ?',
            confirme: "C'est fait : tu sais d'où viennent ces approches.",
            lignes: [
                ['n', "Cumulative : qu'est-ce que l'étudiant·e a obtenu, en tout, pendant le trimestre ?"],
                ['n', "Hybride : qu'est-ce que l'étudiant·e a obtenu, une fois appliquée ta règle de reprise ou de sélection ?"],
                ['n', "Alternative : qu'est-ce que l'étudiant·e a démontré, objectif par objectif ?"],
                ['n', "La famille à choisir est celle dont la question est la tienne."]
            ]
        }
    ];
    var MOT_SUIVANT = 'Suivant';
    var MOTS_VERS = Object.freeze({ hybride: 'Voir sa note en hybride', standards: 'Voir sa note par standards' });

    // ---------- La démo et ses trois groupes ----------

    function enDemo() { return typeof estEnModeDemo === 'function' && estEnModeDemo(); }
    function $(sel) { return document.querySelector(sel); }
    function vis(el) { return el && M().visible(el) ? el : null; }

    function attendre(condition, delai) {
        var restants = Math.ceil((delai || 3000) / 50);
        return new Promise(function (ok) {
            (function tour() {
                var v = false;
                try { v = !!condition(); } catch (e) { v = false; }
                if (v || restants-- <= 0) { ok(v); return; }
                setTimeout(tour, 50);
            })();
        });
    }

    function groupeActifId() {
        var g = typeof db !== 'undefined' ? db.getSync('groupeCoursActif', null) : null;
        return g && g.id ? g.id : null;
    }
    /** Le groupe actif ET le cours que les pages lisent se suivent (la même lecture que js/parcours-cibles.js). */
    function sur(groupe) {
        var info = typeof db !== 'undefined' ? db.getSync('infoCours', null) : null;
        return groupeActifId() === groupe && !!info && info._groupeCoursId === groupe;
    }

    async function assurerLeGroupe(groupe) {
        if (!enDemo()) return false;
        if (!sur(groupe) && typeof window.changerGroupeCoursActifV2 === 'function') {
            await window.changerGroupeCoursActifV2(groupe);
            await attendre(function () { return sur(groupe); });
        }
        return sur(groupe);
    }

    /** Les trois groupes, ajoutés s'ils manquent (le geste du bandeau de la démo). */
    async function assurerLesTroisGroupes() {
        if (!window.lesTroisGroupesSontLa()) await window.actionLesTroisGroupes();
        return window.lesTroisGroupesSontLa();
    }

    // ---------- Les écrans ----------

    function rangeeDe(da) {
        return [].slice.call(document.querySelectorAll('#tableEtudiantsListe tbody tr')).filter(function (r) {
            return vis(r) && String(r.textContent || '').indexOf(da) !== -1;
        })[0] || null;
    }
    // Les cases d'une rangée : js/etudiants.js garde chaque cellule, même masquée ; la bulle ne les couvre pas.
    var COLONNES = Object.freeze({ nom: 4, prenom: 5, note: 9, constats: 12 });
    function cases(da, noms) {
        var r = rangeeDe(da);
        return r ? noms.map(function (n) { return vis(r.querySelector('td:nth-child(' + COLONNES[n] + ')')); }).filter(Boolean) : [];
    }
    async function ouvrirLaListe(groupe, da) {
        await assurerLeGroupe(groupe);
        if (!rangeeDe(da) && typeof naviguerVers === 'function') naviguerVers('suivi', 'liste');
        await attendre(function () { return rangeeDe(da); });
    }

    function carteDeLaNote() { return vis($('#contenuProfilEtudiant .pc-note')) || vis($('#contenuProfilEtudiant .note-finale-section')); }
    function ongletDuProfil(section) { return $('#contenuProfilEtudiant [data-action="changerSectionProfil"][data-param="' + section + '"]'); }
    async function ouvrirLaNoteDeLynx(famille) {
        var da = LYNX[famille], section = famille === 'standards' ? 'cibles' : 'productions';
        await assurerLeGroupe(GROUPES[famille]);
        if (typeof sectionActive === 'undefined' || sectionActive !== 'suivi') naviguerVers('suivi', 'groupe');
        if (typeof afficherProfilComplet === 'function') afficherProfilComplet(da);
        await attendre(function () { return String(window.profilActuelDA || '') === da && !!ongletDuProfil(section); });
        if (typeof changerSectionProfil === 'function') changerSectionProfil(section);
        await attendre(carteDeLaNote);
    }

    // ---------- Les bulles de « Je regarde » ----------

    function lignesDe(defs) {
        return defs.map(function (d) { return d[0] === 'c' ? { texte: d[1], geste: true } : { texte: d[1], note: true }; });
    }
    var debutDuModele = 0;
    function suivante() { var i = M().etapeCourante(); if (i !== null) M().allerA(i + 1); }
    var SUIVANT = [{ libelle: MOT_SUIVANT, primaire: true, action: suivante }];

    function etape(k, o) {
        var t = TEXTES[k];
        var e = { titre: t.titre, entiere: true, lignes: function () { return lignesDe(t.lignes); } };
        if (t.confirme) e.confirme = function () { return k > debutDuModele ? t.confirme : ''; };
        if (t.lieu) { e.lieu = true; e.lieuDit = t.lieu; e.amener = true; }
        return Object.assign(e, o);
    }

    /** La note de Lynx dans une famille, puis (`vers`) le passage au même travail dans la famille suivante. */
    function etapeDeLynx(k, famille, vers) {
        return etape(k, {
            avant: function () { return ouvrirLaNoteDeLynx(famille); },
            // La page défile jusqu'au calcul, au bas du profil.
            section: carteDeLaNote,
            zones: function () { return [carteDeLaNote()].filter(Boolean); },
            contour: function () { return null; },
            boutons: vers ? [{ libelle: vers, primaire: true, action: suivante }] : SUIVANT
        });
    }

    function suites() { return K().suitesDuModele(ID, terminerModele); }

    var ETAPES_MODELE = [
        etape(0, {
            avant: function () { return ouvrirLaListe(GROUPES.cumulative, LYNX.cumulative); },
            zones: function () { return cases(LYNX.cumulative, ['nom', 'prenom', 'note']); },
            fleches: function () { return cases(LYNX.cumulative, ['note']); },
            contour: function () { return null; },
            boutons: SUIVANT
        }),
        etapeDeLynx(1, 'cumulative', MOTS_VERS.hybride),
        etapeDeLynx(2, 'hybride', MOTS_VERS.standards),
        etapeDeLynx(3, 'standards', null),
        etape(4, {
            avant: function () { return ouvrirLaListe(GROUPES.standards, BLAIREAU); },
            zones: function () { return cases(BLAIREAU, ['nom', 'prenom', 'constats']).concat(cases(HERON, ['nom', 'prenom', 'constats'])); },
            fleches: function () { return cases(BLAIREAU, ['constats']).concat(cases(HERON, ['constats'])); },
            contour: function () { return null; },
            boutons: SUIVANT
        }),
        etape(5, { centre: true, boutons: SUIVANT }),
        (function () {
            var e = etape(6, { centre: true, sansSortie: true, lignesVivantes: true });
            e.lignes = function () { return lignesDe(TEXTES[6].lignes).concat([{ texte: K().consigneDesSuites(suites()), geste: true }]); };
            Object.defineProperty(e, 'boutons', { get: suites });
            return e;
        })()
    ];

    var DEF_MODELE = { id: ID + '-modele', etapes: ETAPES_MODELE, lienSortie: 'Plus tard', objectif: OBJECTIF, objectifAtteint: OBJECTIF_ATTEINT };

    /** « Je regarde » n'écrit rien dans les groupes : « Refaire » n'a rien à défaire. */
    async function defaireModele() {
        if (!enDemo() && typeof activerModeDemo === 'function') await activerModeDemo();
        return enDemo();
    }

    async function lancerModele() {
        if (!enDemo() && typeof activerModeDemo === 'function') await activerModeDemo();
        if (!enDemo() || !(await assurerLesTroisGroupes())) return;
        var e = window.Assistance.etatModeleDe(ID);
        var depuis = e && e.etat === 'en-cours' ? Math.max(0, Math.min(e.etape || 0, ETAPES_MODELE.length - 1)) : 0;
        debutDuModele = depuis;
        window.Assistance.definirEtatModele(ID, 'en-cours', depuis);
        return M().lancer(DEF_MODELE, {
            depuis: depuis,
            surEtape: function (n) { window.Assistance.definirEtatModele(ID, 'en-cours', n); },
            surEchap: function () { if (M().etapeCourante() === ETAPES_MODELE.length - 1) terminerModele(); },
            verifier: enDemo
        });
    }

    function terminerModele() {
        window.Assistance.definirEtatModele(ID, 'fait', 0);
        M().fermer();
    }

    // =================================================================
    // « NOUS FAISONS » : ta pratique, dans tes vraies données
    // =================================================================

    var NOUS = {
        objectif: "À la fin de ce parcours, tu seras en mesure de choisir la pratique de notation de ton cours et d'expliquer à ta classe comment sa note se construit.",
        objectifAtteint: "Objectif atteint : tu es en mesure de choisir la pratique de notation de ton cours et d'expliquer à ta classe comment sa note se construit.",
        voie: {
            titre: 'La question de ta note',
            page: ["Cette fois, il s'agit de ton propre cours : la pratique que tu crées ici reste dans ton application.",
                "Demande-toi d'abord ce que ta note doit dire : tout ce que l'étudiant·e a obtenu, ce que ta règle retient, ou ce que l'étudiant·e a démontré ?"],
            pageGeste: 'Touche « + Nouvelle pratique »',
            assistant: ["Tu hésites encore ? « Décrire ma pratique » : tes réponses mènent à la famille qui te correspond.",
                "Ton choix est fait ? « Je sais ce que je veux » : tu vas droit à ta famille."],
            assistantGeste: 'Choisis la voie qui te convient, puis touche « Suivant → »'
        },
        reponses: {
            titre: 'Tes réponses',
            confirme: "C'est fait : tu as choisi ta voie.",
            lignes: ["Réponds d'après ce que tu fais dans ton cours, ou d'après ce que tu veux y essayer. Tu pourras modifier ta pratique ensuite."],
            ecrans: 'Réponds à chaque écran, puis touche « Suivant → » ou le bouton de ton choix',
            geste: 'Au récapitulatif, touche « Créer la pratique »'
        },
        appliquer: {
            titre: "L'appliquer à ton cours",
            confirme: "C'est fait : ta pratique est créée.",
            lignes: ["Une pratique créée ne change encore aucune note. Elle s'applique au cours actif, celui de l'en-tête.",
                "Attention : si ce cours a déjà des productions évaluées, ses notes seront recalculées selon cette pratique. Pour y penser encore, touche « Continuer sans l'appliquer »."],
            choisir: "Choisis ta pratique dans le menu en haut de la page, puis fais défiler jusqu'au bas de sa fiche",
            geste: 'Touche « Appliquer au cours actif »',
            passer: "Continuer sans l'appliquer"
        },
        annoncer: {
            titre: 'Ce que tu diras à ta classe',
            confirme: "C'est fait : ta pratique s'applique à ton cours.",
            famille: function (nom) { return 'Ta pratique est de la famille « ' + nom + ' ».'; },
            conseil: "Explique ces trois points à ta classe avant la première production évaluée et vérifie que ton plan de cours dit la même chose.",
            bouton: 'Continuer'
        },
        fin: {
            titre: 'Ta pratique est choisie',
            lignes: ["Tu peux la revoir ou la modifier quand tu veux, dans « Conception », à l'onglet « Pratiques »."]
        }
    };

    function note(t) { return { texte: t, note: true }; }
    function geste(t) { return { texte: t, geste: true }; }

    /** La carte de la famille de MA pratique, telle que Grégoire l'a validée ; null si la famille ne se lit pas. */
    function carteDeMaFamille() {
        var p = G().maPratique();
        var f = p && typeof familleDeduiteDeLaPratique === 'function' ? familleDeduiteDeLaPratique(p) : null;
        var laFamille = f && ({ Cumulative: 'cumulative', Hybride: 'hybride', PAN: 'alternative' })[f.famille];
        var mots = window.VueSimple && window.VueSimple.MOTS && window.VueSimple.MOTS.familles;
        return laFamille && mots ? { intitules: mots.intitules, carte: mots.cartes.filter(function (c) { return c.cle === laFamille; })[0] } : null;
    }
    function lignesDeLAnnonce() {
        var c = carteDeMaFamille();
        var dites = c && c.carte ? [note(NOUS.annoncer.famille(c.carte.etiquette))].concat(c.carte.lignes.map(function (l, i) {
            return note(c.intitules[i] + ' : ' + l);
        })) : [];
        return dites.concat([note(NOUS.annoncer.conseil), geste('Touche « ' + NOUS.annoncer.bouton + ' »')]);
    }

    var faitesAuDepart = null;
    function etapeFaite(k) {
        var g = G();
        return [function () { return g.pratiqueExiste() || g.voiePrise(); }, g.pratiqueExiste, g.maPratiqueEstAppliquee][k]();
    }
    /** « C'est fait : … » seulement si l'étape d'avant s'est faite pendant ce passage. */
    function confirmation(k, texte) {
        return function () { return faitesAuDepart && !faitesAuDepart[k] && etapeFaite(k) ? texte : ''; };
    }

    var ETAPES = [
        {
            titre: NOUS.voie.titre,
            lieu: function () { return !G().wizardOuvert(); },
            secondeForme: function () { return G().wizardOuvert(); },
            lignesVivantes: true,
            lignes: function () {
                var dans = G().wizardOuvert();
                return (dans ? NOUS.voie.assistant : NOUS.voie.page).map(note).concat([geste(dans ? NOUS.voie.assistantGeste : NOUS.voie.pageGeste)]);
            },
            avant: async function () { G().surModale(false); await G().allerAuxPratiques(); },
            zones: function () { return G().zonesDeLAssistant(); },
            aussiEviter: function () { return G().aussiEviter(); },
            contour: function () { return G().wizardOuvert() ? G().ouToucher() : G().boutonNouvelle(); },
            nommeLeContour: true,
            atteint: function () { return G().voiePrise() || G().pratiqueExiste(); }
        },
        {
            titre: NOUS.reponses.titre,
            confirme: confirmation(0, NOUS.reponses.confirme),
            lignesVivantes: true,
            lignes: function () {
                return NOUS.reponses.lignes.map(note).concat([{ texte: NOUS.reponses.ecrans, fait: function () { return G().auBout(); } }, geste(NOUS.reponses.geste)]);
            },
            zones: function () { return G().zonesDeLAssistant(); },
            aussiEviter: function () { return G().aussiEviter(); },
            contour: function () { return G().ouToucher(); },
            nommeLeContour: true,
            atteint: function () {
                if (G().pratiqueExiste()) { G().surModale(false); return true; }
                if (G().assistantQuitte()) M().allerA(0);
                return false;
            }
        },
        {
            titre: NOUS.appliquer.titre,
            confirme: confirmation(1, NOUS.appliquer.confirme),
            lignes: function () {
                return NOUS.appliquer.lignes.map(note).concat([{ texte: NOUS.appliquer.choisir, fait: function () { return G().maPratiqueEstChoisie(); } }, geste(NOUS.appliquer.geste)]);
            },
            avant: async function () { G().surModale(false); await G().allerAuxPratiques(); window.scrollTo(0, 0); },
            zones: function () { return G().maPratiqueEstChoisie() ? [G().boutonAppliquer()] : []; },
            contour: function () { return G().maPratiqueEstChoisie() ? G().boutonAppliquer() : document.getElementById('menuPratiques'); },
            nommeLeContour: true,
            boutons: [{ libelle: NOUS.appliquer.passer, action: function () { M().allerA(3); } }],
            atteint: function () { return G().maPratiqueEstAppliquee(); }
        },
        {
            titre: NOUS.annoncer.titre,
            confirme: confirmation(2, NOUS.annoncer.confirme),
            lignes: lignesDeLAnnonce,
            centre: true,
            boutons: [{ libelle: NOUS.annoncer.bouton, primaire: true, action: suivante }]
        },
        {
            titre: NOUS.fin.titre,
            lignes: function () { return NOUS.fin.lignes.map(note).concat([geste('Touche « ' + K().mots.terminer + ' »')]); },
            centre: true,
            sansSortie: true,
            get boutons() { return [{ libelle: K().mots.terminer, primaire: true, action: terminer }]; }
        }
    ];

    var DEF = { id: ID, etapes: ETAPES, lienSortie: 'Plus tard',
                objectif: function () { return G().wizardOuvert() ? '' : NOUS.objectif; },
                objectifAtteint: NOUS.objectifAtteint };

    function refus() { return G().classeEnPlace() ? null : REFUS_SANS_CLASSE; }

    async function lancer() {
        // Les vraies données : la démo ouverte se referme d'abord ; un import en cours l'en empêche, rien ne part.
        if (enDemo() && typeof desactiverModeDemo === 'function') await desactiverModeDemo();
        if (enDemo()) return;
        if (!G().classeEnPlace()) { window.Assistance.ouvrirPanneau({ sur: ID }); return; }
        var etat = window.Assistance.etatDe(ID);
        var depuis = [0, 1, 2].filter(function (k) { return !etapeFaite(k); })[0];
        if (depuis === undefined) depuis = 3;
        // La pratique laissée sans être appliquée (« Continuer sans l'appliquer ») : on reprend où l'on était.
        if (depuis === 2 && etat.etat === 'en-cours' && etat.etape > 2) depuis = 3;
        // L'assistant ne se rouvre pas de lui-même : une reprise passe par la première bulle.
        if (depuis === 1) depuis = 0;
        faitesAuDepart = [0, 1, 2].map(etapeFaite);
        G().surModale(false);
        window.Assistance.definirEtat(ID, 'en-cours', depuis);
        return M().lancer(DEF, {
            depuis: depuis,
            acquis: depuis,
            surEtape: function (i) { if (i > 1) G().surModale(false); window.Assistance.definirEtat(ID, 'en-cours', i); },
            surQuitter: function () { G().surModale(false); },
            surEchap: function () { terminer(); },
            verifier: function () { return !enDemo(); }
        });
    }

    function terminer() {
        G().surModale(false);
        window.Assistance.definirEtat(ID, 'fait', 0);
        M().fermer();
    }

    window.Assistance.enregistrer({
        id: ID,
        rang: RANG,
        titre: TITRE,
        ligne: LIGNE,
        suite: SUITE,
        total: ETAPES.length,
        refus: refus,
        prealable: 'classe',
        lancer: lancer,
        totalModele: ETAPES_MODELE.length,
        lancerModele: lancerModele,
        defaireModele: defaireModele,
        // Pas sur téléphone : la liste du groupe, le profil et l'assistant demandent la largeur.
        grandEcranSeulement: true
    });

    // Pour la sentinelle des textes et les bancs.
    window.ParcoursPratique = { titre: TITRE, rang: RANG, ligne: LIGNE, suite: SUITE, objectif: OBJECTIF, objectifAtteint: OBJECTIF_ATTEINT,
        textes: TEXTES, nous: NOUS, etapes: ETAPES, etapesModele: ETAPES_MODELE, definition: DEF, definitionModele: DEF_MODELE,
        refus: refus, refusSansClasse: REFUS_SANS_CLASSE };
})();
