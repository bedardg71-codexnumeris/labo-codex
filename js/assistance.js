/* =================================================================
   LE PANNEAU « PARCOURS ASSISTÉS » (« Assistance » jusqu'au 30 déc. 2026) — lot « Les deux parcours » (8 nov. 2026)
   plans de travail/CONSIGNE-LOT-2026-11-08-parcours-1-et-2.md ; esquisse 73, validée.

   Une entrée du menu, « Parcours assistés », remplace « Visite guidée ». Elle porte en petit le rang du parcours en cours ou à venir (« 2 sur 3 »),
   plus rien quand tout est fait, et ouvre ce panneau : la définition, les quatre temps, puis
   les parcours, reliés comme des étapes. « Aide dans les pages » et son interrupteur ont leur
   ligne dans le menu (Grégoire, 30 déc. 2026 ; js/accompagnement.js).

   Les parcours s'inscrivent eux-mêmes, dans l'ordre (Assistance.enregistrer) : la liste
   est construite pour qu'un troisième s'y ajoute avec son lot, sans toucher à ce fichier.
   Lot du neuvième parcours (8 nov. 2026, nuit) : deux champs facultatifs d'une définition,
   `rang` (sa place, même si ceux d'avant ne sont pas livrés) et `refus()` (le motif qui
   empêche de le lancer, dit dans le panneau).
   Leur état vit dans UNE préférence, `parcoursAssistance` :
     { <id>: { etat: 'a-faire' | 'en-cours' | 'fait', etape: <index de 0> } }
   Rien ne démarre de lui-même : un parcours se lance par « Commencer », « Reprendre »
   ou « Refaire ».

   LE REFUS MONTRE OÙ COMMENCER (Grégoire, 11 nov. 2026, sur l'iPad : le toucher semblait ne rien faire) : une
   définition déclare `prealable` (l'id du parcours qu'il faut avoir fait, ou une fonction du motif qui le rend) ;
   au refus, la pulsation des parcours va sur le bouton du premier parcours non fait de la chaîne des préalables.
   Le motif reste dessous, mot pour mot ; lui ne pulse pas, on ne le touche pas.

   LES DEUX TEMPS (décisions de Grégoire, 11, 12 et 14 nov. 2026) : un parcours se fait d'abord dans la démo, avec le
   matériel de la démo (la Modélisation), puis sur ses vraies données (la Pratique guidée). Une définition déclare
   `lancerModele()` et `totalModele` quand elle a sa Modélisation : sa carte porte alors ses DEUX TEMPS, côte à côte.
   LE VOCABULAIRE DES DEUX TEMPS (Grégoire, 16 nov. 2026, 8 h 47 à 9 h 46 ; il remplace celui du 15 nov.) : deux
   boutons, « Je regarde » et « Nous faisons » ; sous chacun, en petit, « Modélisation » et « Pratique guidée » ; sous
   cela, l'état : « À faire », « Étape 3 sur 8 » ou « Fait ». Le bouton garde son nom quel que soit l'état : en cours,
   il reprend ; fait, il refait (voir « REFAIRE »). Sans Modélisation, la carte est celle d'avant : un état, un
   bouton (« Commencer », « Reprendre », « Refaire »). Le choix unique « Modélisation / Pratique guidée » du 12 nov.
   est retiré (14 nov., 9 h 21 : deux états par parcours).
   L'état des Modélisations reste sur l'appareil (`localStorage`, clé `laboCodex.assistance`, HORS de `db`, comme
   `laboCodex.vue`) : ce qu'on fait dans la démo n'écrit rien dans les données.
   « REFAIRE » (15 nov. 2026) : celui d'une Pratique guidée rejoue le parcours EN VISITE (js/parcours-moteur.js : rien
   ne s'écrit). Celui d'une Modélisation rejoue ses gestes dans la démo (Grégoire, 14 nov., 10 h 56). Pour cela la démo
   revient à son état de départ : elle est REMISE À NEUF, après une confirmation qui le dit, et les modèles se rejouent
   depuis le premier (le modèle d'« Évaluer » se joue sur le groupe que monte celui de « Mettre ta classe en place » :
   défaire un modèle sans défaire ceux qui en dépendent laisserait la démo dans un état qu'aucun modèle n'a produit).
   « Remettre la démo à neuf » (Grégoire, 12 nov., 8 h 15) reste offert sous « Tes parcours ».

   Un parcours qui déclare `grandEcranSeulement: true` (lot « La bulle sur téléphone »,
   9 nov. 2026) n'est pas proposé sur téléphone (ParcoursMoteur.surTelephone, 500 px) : sous son
   titre, le texte validé par Grégoire, et son bouton ne lance rien.

   LE VERROU DES PARCOURS (`PARCOURS_OUVERTS`) : la liste des parcours OUVERTS dans l'application livrée, par leur
   identifiant. Fermés en entier le 15 nov. 2026 (1.248.1) ; « Découvrir » seul rouvert le 16 nov. ; OUVERTS POUR DE VRAI
   le 23 nov. 2026 (mandat de Grégoire du 22 nov., 20 h 36 ; plans de travail/CONSIGNE-2026-11-22-publication-parcours.md) :
   les parcours 2 à 8, puis le neuvième, « Suivre ton groupe par cibles » (js/parcours-cibles.js), qui n'a pour
   l'instant que son « Je regarde ». Un parcours fermé reste inscrit, mais il n'est offert nulle part et rien ne le lance :
   · le panneau ne liste que les parcours ouverts, puis dit « À venir » pour les autres, sans les nommer ;
   · `Assistance.parcours()` ne rend que les ouverts (la porte « Tu enseignes ? » de l'accueil, la fin de « Découvrir ») ;
   · `suivantDe` ne rend qu'un parcours ouvert (la suite suggérée à la fin d'un parcours, « Voir le parcours N ») ;
   · `lancerParcours` refuse un parcours fermé ; le rang du menu et la remise à neuf de la démo (qui sert les
     modèles) ne comptent que les ouverts.
   Les bancs jugent l'application telle qu'elle est livrée ; un banc qui a besoin d'un autre jeu de parcours le pose en
   mémoire (`ouvrirLesParcours`).
   ================================================================= */
(function () {
    'use strict';

    var CLE_PREF = 'parcoursAssistance';
    var PARCOURS_OUVERTS = ['decouvrir', 'monter', 'lire-ta-classe', 'niveau-suivant', 'cibles', 'pratique'];
    // LES EXEMPLES (1.320, tri de Grégoire du 31 déc. 2026 ; /plans de travail, rapport du lot). Cinq parcours ont quitté la
    // liste : leur « Je regarde » reste, comme EXEMPLE de la démarche (ou de la fiche d'aide) qui les remplace. Un exemple
    // reste inscrit au registre, ne paraît pas au panneau, ne porte ni rang ni suite, et ne part que par `voirExemple`.
    // Pour chacun : la démarche où mène « Le refaire avec ma classe », et son nom tel que les refus le disent.
    var EXEMPLES = {
        classe: { demarche: 'mettre-ta-classe-en-place', nom: 'Mettre ta classe en place' },
        evaluer: { demarche: 'preparer-une-production', nom: 'Préparer une production' },
        recevoir: { demarche: 'recevoir-les-productions', nom: 'Recevoir les productions' },
        commentaires: { demarche: 'automatiser-tes-commentaires', nom: 'Automatiser tes commentaires' },
        donnees: { demarche: null, nom: "Mettre tes données à l'abri" }
    };
    var exemples = Object.keys(EXEMPLES);
    // L'état en mémoire, que seuls les bancs changent (ouvrirLesParcours) : la liste des identifiants ouverts, ou `true`
    // (tous). Rien ne le garde d'un chargement à l'autre.
    var ouverts = PARCOURS_OUVERTS.slice();

    function estOuvert(id) {
        return ouverts === true || ouverts.indexOf(id) !== -1;
    }

    /** Les parcours offerts : ceux du registre que le verrou ouvre, dans l'ordre du panneau. */
    function offerts() {
        return registre.filter(function (p) { return estOuvert(p.id); });
    }

    /** Un exemple : hors du panneau, joué depuis une démarche. Un parcours ouvert (un banc les ouvre tous) n'en est pas un. */
    function estExemple(id) {
        return !estOuvert(id) && exemples.indexOf(id) !== -1;
    }

    /** Ce qui se joue dans la démo, dans l'ordre de l'histoire : les parcours offerts et les exemples. */
    function jouables() {
        return registre.filter(function (p) { return estOuvert(p.id) || estExemple(p.id); });
    }
    var TEXTE_A_VENIR = 'À venir';
    // Validé par Grégoire le 9 nov. 2026 (Cowork), mot pour mot.
    var TEXTE_GRAND_ECRAN = 'Ce parcours se fait sur un écran plus grand : une tablette ou un ordinateur.';

    function tropPetitPour(def) {
        return !!def.grandEcranSeulement && surTelephone();
    }
    var registre = [];
    var focusAvant = null;

    // ---------- L'état des Modélisations : sur l'appareil, hors des données ----------

    var CLE_APPAREIL = 'laboCodex.assistance';
    // Décidés par Grégoire (16 nov. 2026, 8 h 47 à 9 h 46), mot pour mot : le bouton, et dessous, en petit, le temps.
    var MOTS_TEMPS = {
        modele: { bouton: 'Je regarde', nom: 'Modélisation' },
        pratique: { bouton: 'Nous faisons', nom: 'Pratique guidée' }
    };
    var MOTS_NEUF = {
        bouton: 'Remettre la démo à neuf',
        question: 'Tout ce que tu as fait dans la démo s\'efface : ce que tu y as créé, modifié, évalué ou importé. '
            + 'La démo revient telle qu\'elle était au départ. Tes données, elles, ne bougent pas.',
        confirmer: 'Remettre à neuf',
        fait: 'La démo est remise à neuf.',
        rate: 'La démo n\'a pas pu être remise à neuf. Rien n\'a été effacé.'
    };
    // « Refaire » une Modélisation (15 nov. 2026) : textes PROPOSÉS, lus par l'enseignant·e.
    var MOTS_REFAIRE = {
        titre: 'Refaire ce modèle',
        seul: 'Pour refaire ce modèle, la démo est remise à neuf : tout ce que tu y as fait s\'efface. '
            + 'Tes données, elles, ne bougent pas.',
        depuis: function (titre) {
            return 'Pour refaire ce modèle, la démo est remise à neuf : tout ce que tu y as fait s\'efface, et les modèles '
                + 'se rejouent depuis le premier, « ' + titre + ' ». Tes données, elles, ne bougent pas.';
        },
        confirmer: 'Remettre à neuf et refaire'
    };

    var appareil = null; // relu une fois ; le repli quand le stockage refuse l'écriture

    function etatAppareil() {
        if (appareil) return appareil;
        try {
            var v = JSON.parse(localStorage.getItem(CLE_APPAREIL) || 'null');
            appareil = v && typeof v === 'object' ? v : {};
        } catch (e) { appareil = {}; }
        return appareil;
    }

    function ecrireAppareil(v) {
        appareil = v;
        try { localStorage.setItem(CLE_APPAREIL, JSON.stringify(v)); } catch (e) { /* stockage indisponible : le choix vaut pour la page */ }
    }

    function etatModeleDe(id) {
        var e = (etatAppareil().modeles || {})[id];
        if (!e || (e.etat !== 'en-cours' && e.etat !== 'fait')) return { etat: 'a-faire', etape: 0 };
        return { etat: e.etat, etape: typeof e.etape === 'number' ? e.etape : 0 };
    }

    /** 1.278, le compteur de pages : un parcours qui passe à « en cours » est lancé, à « fait » est terminé. Une étape de plus ne compte pas. */
    function compterParcours(avant, apres, id) {
        if (!window.MesureUsage || avant === apres) return;
        if (apres === 'en-cours') window.MesureUsage.mesurerParcours(id, 'lance');
        else if (apres === 'fait') window.MesureUsage.mesurerParcours(id, 'termine');
    }

    function definirEtatModele(id, etatParcours, etape) {
        compterParcours(etatModeleDe(id).etat, etatParcours, id);
        var modeles = Object.assign({}, etatAppareil().modeles || {});
        modeles[id] = { etat: etatParcours, etape: etape || 0 };
        ecrireAppareil(Object.assign({}, etatAppareil(), { modeles: modeles }));
        majMenu();   // le rang du menu suit aussi un parcours qui n'a que « Je regarde »
    }

    /** La démo remise à neuf : ses modélisations sont à refaire. */
    function oublierModeles() {
        ecrireAppareil(Object.assign({}, etatAppareil(), { modeles: {} }));
    }

    /** Le premier modèle de l'histoire de la démo, exemples compris : celui d'où les modèles se rejouent. */
    function premierModele() {
        return jouables().find(function (p) { return typeof p.lancerModele === 'function'; }) || null;
    }

    function lireTout() {
        var v = typeof obtenirPreference === 'function' ? obtenirPreference(CLE_PREF) : null;
        return v && typeof v === 'object' ? v : {};
    }

    function etatDe(id) {
        var e = lireTout()[id];
        if (!e || (e.etat !== 'en-cours' && e.etat !== 'fait')) return { etat: 'a-faire', etape: 0 };
        return { etat: e.etat, etape: typeof e.etape === 'number' ? e.etape : 0 };
    }

    /**
     * UN SEUL TEMPS, « JE REGARDE » (23 nov. 2026, le neuvième parcours ; décision de Grégoire, 22 nov., 20 h 32) : une
     * définition qui a sa Modélisation (`lancerModele`) et pas de Pratique guidée (`lancer`). Sa carte ne porte que
     * « Je regarde » ; son état (la pastille, le rang du menu) est celui de sa Modélisation ; rien n'y promet un second temps.
     */
    function seulementModele(def) {
        return !!def && typeof def.lancerModele === 'function' && typeof def.lancer !== 'function';
    }

    /** L'état d'un parcours pour sa carte et pour le rang du menu : celui de son seul temps quand il n'en a qu'un. */
    function etatDuParcours(def) {
        return seulementModele(def) ? etatModeleDe(def.id) : etatDe(def.id);
    }

    function definirEtat(id, etatParcours, etape) {
        compterParcours(etatDe(id).etat, etatParcours, id);
        var tout = Object.assign({}, lireTout());
        tout[id] = { etat: etatParcours, etape: etape || 0 };
        if (typeof definirPreference === 'function') definirPreference(CLE_PREF, tout);
        majMenu();
    }

    /**
     * L'ORDRE du registre : celui qu'un parcours déclare (`rang`), sinon son ordre d'inscription. LE RANG AFFICHÉ, lui,
     * est la place du parcours PARMI CEUX DU PANNEAU (1.320 : cinq parcours, numérotés de 1 à 5 ; avant, un parcours
     * gardait son numéro d'inscription, et la liste aurait compté 1, 5, 7, 9, 10). Un exemple n'a pas de rang.
     */
    var ordres = {};

    function rangDe(def) {
        var k = offerts().indexOf(def);
        return k === -1 ? null : k + 1;
    }

    function totalParcours() {
        return offerts().length;
    }

    function enregistrer(def) {
        if (registre.some(function (p) { return p.id === def.id; })) return;
        ordres[def.id] = typeof def.rang === 'number' ? def.rang : registre.length + 1;
        registre.push(def);
        registre.sort(function (a, b) { return ordres[a.id] - ordres[b.id]; });
        majMenu();
    }

    /** Le rang du parcours en cours (le premier), sinon du premier à faire ; rien si tout est fait. */
    function rangAAfficher() {
        var liste = offerts();
        var idx = liste.findIndex(function (p) { return etatDuParcours(p).etat === 'en-cours'; });
        if (idx === -1) idx = liste.findIndex(function (p) { return etatDuParcours(p).etat !== 'fait'; });
        return idx === -1 ? '' : rangDe(liste[idx]) + ' sur ' + totalParcours();
    }

    function majMenu() {
        var el = document.getElementById('assistance-menu-rang');
        if (el) el.textContent = rangAAfficher();
    }

    // ---------- Le panneau ----------

    function hautEntete() {
        var e = document.querySelector('header.entete');
        return e ? Math.max(0, e.getBoundingClientRect().bottom) : 0;
    }

    function libelleDuBouton(e) {
        return e.etat === 'fait' ? 'Refaire' : e.etat === 'en-cours' ? 'Reprendre' : 'Commencer';
    }

    function etatDit(e, total) {
        return e.etat === 'fait' ? 'Fait' : e.etat === 'en-cours' ? 'Étape ' + (e.etape + 1) + ' sur ' + total : 'À faire';
    }

    /**
     * Le bouton de la Pratique guidée (« Nous faisons ») et celui d'un parcours sans Modélisation (« Commencer »,
     * « Reprendre » ou « Refaire »). Le parcours fait se rejoue en visite : sa définition le décide (`lancer`).
     */
    function creerBoutonParcours(def, o) {
        var e = o.etat, refuse = o.refuse;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'assistance-parcours-bouton' + (e.etat === 'en-cours' ? ' assistance-parcours-bouton--plein' : '');
        btn.textContent = o.temps ? MOTS_TEMPS.pratique.bouton : libelleDuBouton(e);
        btn.setAttribute('aria-describedby', o.titre.id + (o.temps ? ' ' + o.temps.id : '') + (refuse ? ' assistance-parcours-grand-ecran-' + def.id : ''));
        // Sur téléphone, un parcours pour grand écran : le bouton reste lisible, il ne lance rien.
        if (refuse) btn.setAttribute('aria-disabled', 'true');
        btn.addEventListener('click', function () {
            if (tropPetitPour(def)) return;
            // La condition d'entrée d'un parcours (`refus`, lot du septième parcours, 9 nov. 2026) :
            // lue dans les données au toucher. Refusé, le parcours ne part pas : le panneau reste
            // ouvert et dit pourquoi, sous le bouton.
            var raison = typeof def.refus === 'function' ? def.refus() : null;
            if (raison) { direRefus(o.corps, raison, suiteDuRefus(def, raison, false)); appelerPrealable(def, raison); return; }
            var depuis = e.etat === 'en-cours' ? e.etape : 0;
            fermerPanneau({ sansRetourFocus: true });
            def.lancer(depuis);
        });
        return btn;
    }

    /**
     * Le bouton de la Modélisation (« Je regarde »). Elle se joue dans la démo : les conditions d'entrée (`refus`) lisent les vraies
     * données, elles ne la concernent pas. Elle a la sienne (`refusModele`, 13 nov. 2026) : le modèle d'« Évaluer » se
     * joue sur le groupe que monte celui de « Mettre ta classe en place ». Faite, le bouton rejoue ses gestes : la
     * démo est d'abord remise à neuf (`refaireModele`).
     */
    function creerBoutonModele(def, o) {
        var e = o.etat, refuse = o.refuse;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'assistance-modele-bouton' + (e.etat === 'en-cours' ? ' assistance-parcours-bouton--plein' : '');
        btn.textContent = MOTS_TEMPS.modele.bouton;
        btn.setAttribute('aria-describedby', o.titre.id + ' ' + o.temps.id + (refuse ? ' assistance-parcours-grand-ecran-' + def.id : ''));
        if (refuse) btn.setAttribute('aria-disabled', 'true');
        btn.addEventListener('click', function () {
            if (tropPetitPour(def)) return;
            if (e.etat === 'fait') { refaireModele(def); return; }
            var raison = typeof def.refusModele === 'function' ? def.refusModele() : null;
            if (raison) { direRefus(o.corps, raison, suiteDuRefus(def, raison, true)); appelerPrealable(def, raison, true); return; }
            fermerPanneau({ sansRetourFocus: true });
            def.lancerModele();
        });
        return btn;
    }

    /** Un temps d'une carte à deux temps, de haut en bas : son bouton, le nom du temps en petit, son état. */
    function creerTemps(def, quel, e, total, bouton) {
        var bloc = document.createElement('div');
        bloc.className = 'assistance-temps';
        bloc.dataset.temps = quel;
        bloc.dataset.etat = e.etat;
        var mots = document.createElement('p');
        mots.className = 'assistance-temps-mots';
        mots.id = 'assistance-temps-' + quel + '-' + def.id;
        mots.textContent = MOTS_TEMPS[quel].nom;
        var etatTxt = document.createElement('span');
        // L'état de la Pratique guidée garde la classe de l'état d'une carte à un temps : c'est le même état.
        etatTxt.className = quel === 'pratique' ? 'assistance-parcours-etat' : 'assistance-modele-etat';
        etatTxt.textContent = etatDit(e, total);
        bloc.appendChild(bouton(mots));
        bloc.appendChild(mots);
        bloc.appendChild(etatTxt);
        return bloc;
    }

    function creerParcoursItem(def) {
        var aModele = typeof def.lancerModele === 'function';
        var unSeul = seulementModele(def);
        var e = etatDuParcours(def);
        var li = document.createElement('li');
        li.className = 'assistance-parcours-item';
        // L'état de la carte est celui du parcours sur les vraies données (le rang du menu le lit aussi).
        li.dataset.etat = e.etat;
        li.dataset.parcours = def.id;

        var pastille = document.createElement('span');
        pastille.className = 'assistance-pastille';
        pastille.setAttribute('aria-hidden', 'true');
        if (e.etat === 'fait') {
            pastille.textContent = '✓';
        } else {
            pastille.textContent = String(rangDe(def));
        }
        li.appendChild(pastille);

        var corps = document.createElement('div');
        corps.className = 'assistance-parcours-corps';

        var l1 = document.createElement('div');
        l1.className = 'assistance-parcours-ligne1';
        var h = document.createElement('h3');
        h.className = 'assistance-parcours-titre';
        h.id = 'assistance-parcours-titre-' + def.id;
        h.textContent = def.titre;
        l1.appendChild(h);
        if (!aModele) {
            var etatTxt = document.createElement('span');
            etatTxt.className = 'assistance-parcours-etat';
            etatTxt.textContent = etatDit(e, def.total);
            l1.appendChild(etatTxt);
        }
        corps.appendChild(l1);

        // Lu à la construction pour l'affichage ; relu au toucher (la fenêtre a pu changer de largeur),
        // et la liste se redessine quand le seuil est franchi panneau ouvert (rafraichirListe).
        var refuse = tropPetitPour(def);
        if (refuse) {
            li.dataset.ecran = 'trop-petit';
            var avisEcran = document.createElement('p');
            avisEcran.className = 'assistance-parcours-grand-ecran';
            avisEcran.id = 'assistance-parcours-grand-ecran-' + def.id;
            avisEcran.textContent = TEXTE_GRAND_ECRAN;
            corps.appendChild(avisEcran);
        }

        // Parcours 3 : sa ligne n'est pas encore validée par Grégoire ; sans ligne, rien ne s'écrit.
        if (def.ligne) {
            var p = document.createElement('p');
            p.className = 'assistance-parcours-ligne';
            p.textContent = def.ligne;
            corps.appendChild(p);
        }

        if (!aModele) {
            corps.appendChild(creerBoutonParcours(def, { etat: e, refuse: refuse, titre: h, corps: corps }));
        } else {
            // Deux temps, côte à côte, chacun son bouton et son état (Grégoire, 14 nov. 2026, 9 h 21 ; 16 nov.).
            // Un seul temps (23 nov. 2026) : « Je regarde », à la même place ; aucun bouton « Nous faisons ».
            li.dataset.temps = unSeul ? 'un' : 'deux';
            var em = etatModeleDe(def.id);
            var deux = document.createElement('div');
            deux.className = 'assistance-deux-temps';
            deux.appendChild(creerTemps(def, 'modele', em, def.totalModele, function (mots) {
                return creerBoutonModele(def, { etat: em, refuse: refuse, titre: h, temps: mots, corps: corps });
            }));
            if (!unSeul) {
                deux.appendChild(creerTemps(def, 'pratique', e, def.total, function (mots) {
                    return creerBoutonParcours(def, { etat: e, refuse: refuse, titre: h, temps: mots, corps: corps });
                }));
            }
            corps.appendChild(deux);
        }

        li.appendChild(corps);
        return li;
    }

    var listeTelephone = null; // la largeur (téléphone ou non) pour laquelle la liste est dessinée

    function surTelephone() {
        return !!window.ParcoursMoteur && typeof window.ParcoursMoteur.surTelephone === 'function'
            && window.ParcoursMoteur.surTelephone();
    }

    function remplirListe(liste) {
        liste.textContent = '';
        listeTelephone = surTelephone();
        offerts().forEach(function (def) { liste.appendChild(creerParcoursItem(def)); });
    }

    /** Panneau ouvert, la fenêtre franchit le seuil du téléphone : la liste suit (refus, bouton). */
    function rafraichirListe() {
        if (dansLaVueOrtho()) return;   // la liste de la vue n'a qu'un parcours, sans refus de largeur
        var liste = document.getElementById('assistance-parcours-liste');
        if (!liste || surTelephone() === listeTelephone) return;
        var focusDedans = liste.contains(document.activeElement)
            ? document.activeElement.closest('[data-parcours]') : null;
        var id = focusDedans ? focusDedans.dataset.parcours : null;
        remplirListe(liste);
        if (id) {
            var b = liste.querySelector('[data-parcours="' + id + '"] .assistance-parcours-bouton');
            if (b) b.focus();
        }
    }

    /** Ce que dit le panneau quand un parcours ne peut pas partir : sous son bouton, annoncé (role status). */
    function direRefus(corps, texte, suite) {
        var p = corps.querySelector('.assistance-parcours-refus');
        if (!p) {
            p = document.createElement('p');
            p.className = 'assistance-parcours-refus';
            p.setAttribute('role', 'status');
            corps.appendChild(p);
        }
        p.textContent = texte;
        // Ce qu'il faut d'abord a quitté le panneau (1.320) : aucune carte à faire pulser, le refus porte son bouton.
        var b = corps.querySelector('.assistance-refus-suite');
        if (b) b.remove();
        if (!suite) return;
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'assistance-parcours-bouton assistance-refus-suite';
        b.textContent = suite.libelle;
        b.addEventListener('click', suite.action);
        corps.appendChild(b);
    }

    /**
     * Ce qu'un refus offre quand son préalable a quitté le panneau : pour un modèle, l'exemple à voir d'abord ; pour la
     * Pratique guidée, la démarche à faire d'abord. Rien si le préalable est encore un parcours du panneau.
     */
    function suiteDuRefus(def, raison, modele) {
        var id = prealableDe(def, raison);
        if (!id || !estExemple(id)) return null;
        if (modele) return { libelle: MOTS_EXEMPLE.voir, action: function () { voirExemple(id); } };
        return EXEMPLES[id].demarche ? { libelle: MOTS_EXEMPLE.demarche, action: function () { faireAvecMaClasse(id); } } : null;
    }

    function definitionDe(id) {
        return registre.find(function (p) { return p.id === id; }) || null;
    }

    function prealableDe(def, raison) {
        if (!def) return null;
        return (typeof def.prealable === 'function' ? def.prealable(raison) : def.prealable) || null;
    }

    /**
     * Le parcours à faire d'abord : le premier non fait de la chaîne des préalables, en partant de sa racine. Une
     * chaîne toute faite (les données ont pu changer depuis) : le préalable direct. Rien si aucun n'est déclaré.
     */
    function parcoursAFaireDAbord(def, raison) {
        var chaine = [];
        var id = prealableDe(def, raison);
        while (id && chaine.indexOf(id) === -1 && definitionDe(id)) {
            chaine.unshift(id);
            id = prealableDe(definitionDe(id));
        }
        if (!chaine.length) return null;
        return chaine.find(function (x) { return etatDe(x).etat !== 'fait'; }) || chaine[chaine.length - 1];
    }

    /** Au refus : la pulsation sur le bouton du parcours à faire d'abord, et sur lui seul. */
    function appelerPrealable(def, raison, modele) {
        var liste = document.getElementById('assistance-parcours-liste');
        if (!liste) return;
        [].forEach.call(liste.querySelectorAll('.assistance-parcours-bouton--appel'), function (b) {
            b.classList.remove('assistance-parcours-bouton--appel');
        });
        // Une Modélisation refusée appelle la Modélisation à faire d'abord (son préalable direct), pas la Pratique guidée.
        var id = modele ? prealableDe(def, raison) : parcoursAFaireDAbord(def, raison);
        var b = id ? liste.querySelector('[data-parcours="' + id + '"] ' + (modele ? '.assistance-modele-bouton' : '.assistance-parcours-bouton')) : null;
        if (!b) return;
        b.classList.add('assistance-parcours-bouton--appel');
        if (typeof b.scrollIntoView === 'function') b.scrollIntoView({ block: 'nearest' });
    }

    // ---------- La présentation en quatre temps ----------
    // Les quatre lignes : Grégoire, 16 nov. 2026 (8 h 47 à 9 h 46), mot pour mot ; elles remplacent celles du 14 nov.
    // Le titre : la définition d'un parcours assisté, fixée par Grégoire le 30 déc. 2026 (avant : « Apprendre l'application, en
    // quatre temps. »). Le gras du début (le chiffre et le verbe, qui sont les noms des boutons) : supposé.

    var QUATRE_TEMPS = {
        titre: 'Développer une approche, par la modélisation et la pratique guidée.',
        temps: [
            ["1. J'explore", 'la démo et son groupe fictif, par moi-même.'],
            ['2. Je regarde', 'un modèle, avec le matériel de la démo.'],
            ['3. Nous faisons', 'le parcours ensemble, avec mon propre matériel.'],
            ['4. Je fais,', "en autonomie, avec l'aide dans les pages au besoin."]
        ]
    };

    /** L'espace insécable du français, devant les deux-points et dans les guillemets. */
    function typo(t) {
        return String(t).replace(/ :/g, '\u00a0:').replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»');
    }

    function grasPuisTexte(balise, gras, texte) {
        var el = document.createElement(balise);
        var b = document.createElement('strong');
        b.textContent = typo(gras);
        el.appendChild(b);
        if (texte) el.appendChild(document.createTextNode(' ' + typo(texte)));
        return el;
    }

    // La phrase d'avant les quatre temps (celle de `main` jusqu'au 16 nov. 2026), mot pour mot : elle présente le
    // panneau tant qu'aucun parcours ouvert n'a ses deux temps.
    var INTRO_SANS_LES_TEMPS = 'Des parcours où tu fais les gestes toi-même, accompagné·e pas à pas : quoi faire, comment le faire, et pourquoi.';

    /**
     * La présentation du panneau. Les quatre temps nomment « Je regarde » et « Nous faisons » : ils ne paraissent que
     * si un parcours OUVERT offre ces deux boutons (le verrou, en tête). Sinon, la phrase d'avant : le panneau
     * n'annonce pas des boutons qu'il ne montre pas (16 nov. 2026, « Découvrir » seul en ligne).
     */
    function construireIntro() {
        if (!premierModele() || dansLaVueOrtho()) {
            var phrase = document.createElement('p');
            phrase.className = 'assistance-intro';
            phrase.textContent = INTRO_SANS_LES_TEMPS;
            return phrase;
        }
        var intro = document.createElement('div');
        intro.className = 'assistance-intro';
        var tete = grasPuisTexte('p', QUATRE_TEMPS.titre, '');
        tete.className = 'assistance-intro-titre';
        intro.appendChild(tete);
        var ol = document.createElement('ul');
        ol.className = 'assistance-intro-temps';
        QUATRE_TEMPS.temps.forEach(function (t) { ol.appendChild(grasPuisTexte('li', t[0], t[1])); });
        intro.appendChild(ol);
        return intro;
    }

    // ---------- « Remettre la démo à neuf », et « Refaire » une Modélisation ----------

    async function remettreANeuf() {
        var accepte = await window.uiDialogues.confirmerAction({
            titre: MOTS_NEUF.bouton,
            message: typo(MOTS_NEUF.question),
            texteAnnuler: 'Annuler',
            texteConfirmer: MOTS_NEUF.confirmer,
            variante: 'danger'   // « Annuler » a le focus ; Entrée le suit
        });
        if (accepte !== true || typeof window.remettreDemoANeuf !== 'function') return;
        fermerPanneau({ sansRetourFocus: true });
        await remettreEtDire();
    }

    /** La démo remise à neuf, ses Modélisations oubliées, et le mot qui le dit. @returns {Promise<boolean>} */
    async function remettreEtDire() {
        var fait = await window.remettreDemoANeuf();
        if (fait) oublierModeles();
        if (window.notifications) {
            if (fait && typeof window.notifications.succes === 'function') window.notifications.succes(MOTS_NEUF.fait);
            if (!fait && typeof window.notifications.warning === 'function') window.notifications.warning(MOTS_NEUF.bouton, MOTS_NEUF.rate);
        }
        return !!fait;
    }

    /**
     * « Refaire » une Modélisation faite (voir « REFAIRE », en tête) : une confirmation dit que la démo sera remise à
     * neuf et d'où les modèles se rejouent ; acceptée, la démo est remise à neuf et le PREMIER modèle part, gestes
     * compris. Refusée, ou la remise à neuf ratée : rien ne change, rien ne part. Rien ne sort jamais de la démo.
     */
    async function refaireModele(def) {
        // UN MODÈLE QUI SAIT DÉFAIRE CE QU'IL A POSÉ (22 nov. 2026 ; consigne du 22 nov., § 3.1 et § 4.1 : « défaire retire
        // l'évaluation et l'intervention » ; « Refaire retire le cinquième critère, les codes posés et l'évaluation
        // d'Antilope Vaillante ; Tapir Doux reste intact ») : `defaireModele()` retire de la démo ce que CE modèle y a
        // écrit, et lui seul ; le modèle repart de sa première bulle. La démo n'est pas remise à neuf : les modèles d'avant
        // et leurs traces restent. Sans question : rien ne sort de la démo, et ce qui part, ce modèle l'avait posé.
        if (typeof def.defaireModele === 'function') {
            fermerPanneau({ sansRetourFocus: true });
            if (await def.defaireModele() === false) return;
            def.lancerModele();
            return;
        }
        var premier = premierModele();
        if (!premier || typeof window.remettreDemoANeuf !== 'function') return;
        var accepte = await window.uiDialogues.confirmerAction({
            titre: MOTS_REFAIRE.titre,
            message: typo(premier.id === def.id ? MOTS_REFAIRE.seul : MOTS_REFAIRE.depuis(premier.titre)),
            texteAnnuler: 'Annuler',
            texteConfirmer: MOTS_REFAIRE.confirmer,
            variante: 'danger'   // « Annuler » a le focus ; Entrée le suit
        });
        if (accepte !== true) return;
        fermerPanneau({ sansRetourFocus: true });
        if (!(await remettreEtDire())) return;
        premier.lancerModele();
    }

    function construireBoutonNeuf() {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'assistance-demo-neuf';
        b.id = 'assistance-demo-neuf';
        b.textContent = MOTS_NEUF.bouton;
        b.addEventListener('click', function () { remettreANeuf(); });
        return b;
    }

    /**
     * DANS LA VUE D'ORTHOPÉDAGOGIE (lot 3 de l'orthopédagogie, 7 déc. 2026). Le panneau y garde ce qui vaut ici, « Aide
     * dans les pages », et n'offre qu'un parcours, celui de la vue (« Ouvrir ton service d'orthopédagogie »,
     * js/orthopedagogie/parcours-orthopedagogie.js), qui était la ligne « Parcours guidé » du menu de la vue. Les neuf
     * parcours de l'enseignant·e, la remise à neuf de la démo et « À venir » n'y sont pas : tous mènent à des écrans de
     * la vue étendue. Le parcours de la vue ne s'inscrit toujours pas au registre : il ne porte ni rang, ni état retenu.
     */
    function dansLaVueOrtho() {
        return !!document.body && document.body.classList.contains('vue-ortho') && !!window.ParcoursOrthopedagogie;
    }

    function construireParcoursDeLaVue() {
        var P = window.ParcoursOrthopedagogie;
        var mots = P.mots();
        var li = document.createElement('li');
        li.className = 'assistance-parcours-item';
        li.dataset.parcours = 'orthopedagogie';
        var pastille = document.createElement('span');
        pastille.className = 'assistance-pastille';
        pastille.setAttribute('aria-hidden', 'true');
        pastille.textContent = '1';
        li.appendChild(pastille);
        var corps = document.createElement('div');
        corps.className = 'assistance-parcours-corps';
        var l1 = document.createElement('div');
        l1.className = 'assistance-parcours-ligne1';
        var h = document.createElement('h3');
        h.className = 'assistance-parcours-titre';
        h.id = 'assistance-parcours-titre-orthopedagogie';
        h.textContent = mots.titre;
        l1.appendChild(h);
        corps.appendChild(l1);
        var p = document.createElement('p');
        p.className = 'assistance-parcours-ligne';
        p.textContent = mots.ligne;
        corps.appendChild(p);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'assistance-parcours-bouton';
        btn.textContent = libelleDuBouton({ etat: 'a-faire' });
        btn.setAttribute('aria-describedby', h.id);
        btn.addEventListener('click', function () {
            fermerPanneau({ sansRetourFocus: true });
            P.lancer();
        });
        corps.appendChild(btn);
        li.appendChild(corps);
        return li;
    }

    function construirePanneau() {
        var voile = document.createElement('div');
        voile.className = 'assistance-voile';
        voile.id = 'assistance-voile';
        voile.addEventListener('click', function () { fermerPanneau(); });

        var panneau = document.createElement('aside');
        panneau.className = 'assistance-panneau est-entrant';
        panneau.id = 'panneau-assistance';
        panneau.setAttribute('role', 'dialog');
        panneau.setAttribute('aria-modal', 'true');
        panneau.setAttribute('aria-labelledby', 'assistance-titre');

        var tete = document.createElement('div');
        tete.className = 'assistance-tete';
        var h = document.createElement('h2');
        h.className = 'assistance-titre';
        h.id = 'assistance-titre';
        h.textContent = 'Parcours assistés';
        var fermerBtn = document.createElement('button');
        fermerBtn.type = 'button';
        fermerBtn.className = 'assistance-fermer';
        fermerBtn.setAttribute('aria-label', 'Fermer');
        var img = document.createElement('img');
        img.src = 'icons/icon-close-window.svg';
        img.alt = '';
        img.className = 'modal-close-icon';
        fermerBtn.appendChild(img);
        fermerBtn.addEventListener('click', function () { fermerPanneau(); });
        tete.appendChild(h);
        tete.appendChild(fermerBtn);
        panneau.appendChild(tete);

        panneau.appendChild(construireIntro());

        var filet = document.createElement('div');
        filet.className = 'assistance-filet';
        filet.setAttribute('aria-hidden', 'true');
        panneau.appendChild(filet);

        var intitule = document.createElement('p');
        intitule.className = 'assistance-intitule';
        intitule.id = 'assistance-intitule';
        intitule.textContent = 'Tes parcours';
        panneau.appendChild(intitule);

        if (dansLaVueOrtho()) {
            var seule = document.createElement('ol');
            seule.className = 'assistance-parcours';
            seule.id = 'assistance-parcours-liste';
            seule.setAttribute('aria-labelledby', 'assistance-intitule');
            seule.appendChild(construireParcoursDeLaVue());
            panneau.appendChild(seule);
            panneau.addEventListener('keydown', pieger);
            return { voile: voile, panneau: panneau };
        }

        if (offerts().length) {
            // La remise à neuf de la démo (12 nov. 2026), au-dessus de la liste : elle sert les modèles, et ne
            // paraît que si un parcours ouvert en a un.
            if (premierModele()) panneau.appendChild(construireBoutonNeuf());

            var liste = document.createElement('ol');
            liste.className = 'assistance-parcours';
            liste.id = 'assistance-parcours-liste';
            liste.setAttribute('aria-labelledby', 'assistance-intitule');
            remplirListe(liste);
            panneau.appendChild(liste);
        }
        if (jouables().length < registre.length || !registre.length) {
            // Des parcours fermés : la mention seule, sous la liste des ouverts (à sa place quand tous le sont).
            // Ils ne sont pas nommés, et aucun bouton ne les lance.
            var aVenir = document.createElement('p');
            aVenir.className = 'assistance-a-venir';
            aVenir.id = 'assistance-a-venir';
            aVenir.textContent = TEXTE_A_VENIR;
            panneau.appendChild(aVenir);
        }

        panneau.addEventListener('keydown', pieger);
        return { voile: voile, panneau: panneau };
    }

    /** Le focus reste dans le panneau tant qu'il est ouvert (aria-modal). */
    function pieger(ev) {
        if (ev.key === 'Escape') { ev.stopPropagation(); fermerPanneau(); return; }
        if (ev.key !== 'Tab') return;
        var p = document.getElementById('panneau-assistance');
        var f = [].slice.call(p.querySelectorAll('button:not([disabled])'));
        if (!f.length) return;
        var premier = f[0], dernier = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === premier) { ev.preventDefault(); dernier.focus(); }
        else if (!ev.shiftKey && document.activeElement === dernier) { ev.preventDefault(); premier.focus(); }
    }

    function surEchapDocument(ev) {
        if (ev.key === 'Escape' && document.getElementById('panneau-assistance')) {
            ev.stopPropagation();
            fermerPanneau();
        }
    }

    /**
     * @param {Object} [opts] - { sur?: string } : l'identifiant du parcours DEVANT lequel le panneau s'ouvre (la fin d'un
     *   parcours, 20 nov. 2026 : « Voir le parcours N »). Sa carte est amenée dans la vue du panneau et son premier
     *   bouton (« Je regarde », ou le bouton d'un parcours à un temps) prend le focus. Rien n'est lancé.
     */
    function ouvrirPanneau(opts) {
        var sur = (opts || {}).sur;
        fermerPanneau({ sansRetourFocus: true });
        // Le menu à trois traits se referme : le panneau prend sa place.
        var menu = document.getElementById('entete-menu-panneau');
        var menuBtn = document.getElementById('entete-menu-bouton');
        if (menu && !menu.hidden) {
            menu.hidden = true;
            if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
        }
        // Le focus revient où il était ; s'il était dans le menu (refermé), au bouton du menu.
        var actif = document.activeElement;
        focusAvant = actif && actif !== document.body && !(menu && menu.contains(actif)) ? actif : menuBtn;
        var els = construirePanneau();
        // Sous l'en-tête : sa hauteur change avec la largeur (la bande du groupe, l'iPhone).
        els.voile.style.top = els.panneau.style.top = hautEntete() + 'px';
        document.body.appendChild(els.voile);
        document.body.appendChild(els.panneau);
        window.mesurerGeste?.('Assistance ouverte');
        document.addEventListener('keydown', surEchapDocument, true);
        window.addEventListener('resize', rafraichirListe);
        requestAnimationFrame(function () { els.panneau.classList.remove('est-entrant'); });
        var titre = els.panneau.querySelector('.assistance-fermer');
        if (!montrerLeParcours(els.panneau, sur) && titre) titre.focus();
    }

    /**
     * Le panneau ouvert DEVANT un parcours (`sur`) : sa carte marquée, amenée au milieu du panneau, et son premier
     * bouton au focus. @returns {boolean} true si le parcours y est (sinon le panneau s'ouvre en haut de la liste)
     */
    function montrerLeParcours(panneau, sur) {
        var carte = sur ? panneau.querySelector('[data-parcours="' + sur + '"]') : null;
        var bouton = carte ? carte.querySelector('.assistance-modele-bouton, .assistance-parcours-bouton') : null;
        if (!carte || !bouton) return false;
        carte.classList.add('assistance-parcours-item--suggere');
        if (typeof carte.scrollIntoView === 'function') carte.scrollIntoView({ block: 'center' });
        try { bouton.focus({ preventScroll: true }); } catch (e) { bouton.focus(); }
        return true;
    }

    function fermerPanneau(opts) {
        var p = document.getElementById('panneau-assistance');
        var v = document.getElementById('assistance-voile');
        document.removeEventListener('keydown', surEchapDocument, true);
        window.removeEventListener('resize', rafraichirListe);
        if (!p && !v) return;
        if (p) p.remove();
        if (v) v.remove();
        if (!(opts && opts.sansRetourFocus) && focusAvant && focusAvant.isConnected) {
            try { focusAvant.focus(); } catch (e) { /* rien */ }
        }
        focusAvant = null;
    }

    /** Le parcours qui suit `id` dans la liste (rien : c'était le dernier). */
    function suivantDe(id) {
        var liste = offerts();
        var k = liste.findIndex(function (p) { return p.id === id; });
        return k !== -1 && liste[k + 1] ? liste[k + 1] : null;
    }

    /**
     * L'IDENTITÉ D'UN PARCOURS, pour la première bulle (Grégoire, 20 nov. 2026 : « Parcours 3 · Évaluer une première
     * production · Nous faisons ») : son rang dans ce panneau, son nom, et le nom du temps joué. Un parcours à un seul
     * temps (sans Modélisation) n'en nomme aucun.
     * @param {string} id ; @param {boolean} modele - la Modélisation (« Je regarde ») est jouée
     */
    function identiteDe(id, modele) {
        var def = definitionDe(id);
        if (!def) return null;
        var deux = typeof def.lancerModele === 'function';
        if (estExemple(id)) return { rang: null, exemple: true, titre: EXEMPLES[id].nom, temps: '' };
        return { rang: rangDe(def), titre: def.titre, temps: deux ? MOTS_TEMPS[modele ? 'modele' : 'pratique'].bouton : '' };
    }

    /**
     * LA SUITE SUGGÉRÉE à la fin d'un parcours (Grégoire, 20 nov. 2026) : le parcours qui suit `id` dans ce panneau,
     * la phrase qui le nomme, le libellé de son bouton, et ce que fait ce bouton : ouvrir le panneau devant ce
     * parcours. RIEN N'EST LANCÉ D'OFFICE : la personne choisit « Je regarde » ou « Nous faisons ». Les mots ne sont
     * écrits qu'ici. Rien après le dernier parcours.
     */
    function suiteDe(id) {
        // Le parcours qui suit dans le panneau. (Du 23 nov. au 31 déc. 2026, une définition pouvait nommer sa suite : les
        // deux seules suites nommées menaient à des parcours qui ont quitté le panneau ; le champ est retiré, 1.320.)
        var s = suivantDe(id);
        if (!s) return null;
        var n = rangDe(s);
        return {
            id: s.id, rang: n, titre: s.titre,
            libelle: 'Voir le parcours ' + n,
            phrase: 'Suite suggérée : le parcours ' + n + ', « ' + s.titre + ' ».',
            voir: function () { ouvrirPanneau({ sur: s.id }); }
        };
    }

    // ---------- Les exemples des démarches (1.320) ----------
    // Mots validés par Grégoire, 31 déc. 2026, 20 h 49.
    var MOTS_EXEMPLE = {
        voir: 'Voir cet exemple',
        demarche: 'Ouvrir cette démarche',
        titre: 'Un exemple à voir d\'abord',
        annuler: 'Annuler'
    };

    /**
     * « Voir un exemple » : joue, dans la démo, le « Je regarde » d'un parcours qui a quitté le panneau (ou d'un parcours
     * du panneau : le refus d'un modèle y mène). Mêmes gardes que son ancien bouton : l'écran trop petit, l'exemple
     * déjà fait (« Refaire » : la démo remise à neuf, après question), et ce qu'il lui faut. LES EXEMPLES SE SUIVENT dans
     * la démo (la classe, puis la production, puis les productions reçues) : celui à qui il manque le précédent le dit et
     * offre de le lancer ; rien n'est posé en silence.
     * @returns {Promise<boolean>} true s'il est parti
     */
    async function voirExemple(id) {
        var def = definitionDe(id);
        if (!def || typeof def.lancerModele !== 'function' || !(estExemple(id) || estOuvert(id))) return false;
        if (tropPetitPour(def)) {
            if (window.notifications && typeof window.notifications.info === 'function') window.notifications.info(TEXTE_GRAND_ECRAN);
            return false;
        }
        fermerPanneau({ sansRetourFocus: true });
        if (etatModeleDe(id).etat === 'fait') { await refaireModele(def); return true; }
        var raison = typeof def.refusModele === 'function' ? def.refusModele() : null;
        if (raison) {
            var avant = prealableDe(def, raison);
            var accepte = await window.uiDialogues.confirmerAction({
                titre: MOTS_EXEMPLE.titre,
                message: typo(raison),
                texteAnnuler: MOTS_EXEMPLE.annuler,
                texteConfirmer: MOTS_EXEMPLE.voir
            });
            return accepte === true && !!avant ? voirExemple(avant) : false;
        }
        await def.lancerModele();
        return true;
    }

    /**
     * « Le refaire avec ma classe », à la fin d'un exemple : la démarche qui le remplace, à sa prochaine étape, sur les
     * vraies données (la démo se referme). L'exemple sans démarche (la fiche d'aide) ne mène nulle part.
     */
    function faireAvecMaClasse(id) {
        var demarche = EXEMPLES[id] && EXEMPLES[id].demarche;
        if (!demarche || !window.AccueilDemarches || typeof window.AccueilDemarches.commencer !== 'function') return false;
        fermerPanneau({ sansRetourFocus: true });
        window.AccueilDemarches.commencer(demarche);
        return true;
    }

    /**
     * La pratique guidée d'un exemple, lancée hors du panneau (1.320) : la démarche « Automatiser tes commentaires » garde
     * le guide de l'ancien parcours, sur les vraies données. Mêmes gardes que `lancerParcours` ; refusée, elle dit pourquoi
     * là où la personne a touché (une notification : l'exemple n'a plus de carte au panneau). Reprend où elle s'est arrêtée.
     * @returns {boolean} true si elle est partie
     */
    function guiderExemple(id) {
        var def = definitionDe(id);
        if (!estExemple(id) || !def || typeof def.lancer !== 'function') return false;
        var raison = tropPetitPour(def) ? TEXTE_GRAND_ECRAN : (typeof def.refus === 'function' ? def.refus() : null);
        if (raison) {
            if (window.notifications && typeof window.notifications.info === 'function') window.notifications.info(typo(raison));
            return false;
        }
        var e = etatDe(id);
        fermerPanneau({ sansRetourFocus: true });
        def.lancer(e.etat === 'en-cours' ? e.etape : 0);
        return true;
    }

    /**
     * Lance un parcours comme le fait son bouton dans le panneau (« Le refaire avec ma classe », à la fin d'un
     * « Je regarde ») : mêmes gardes. Refusé (l'écran trop petit, la condition d'entrée), il ne part pas : le panneau
     * s'ouvre et dit pourquoi, sous son bouton.
     * @returns {boolean} true s'il est parti
     */
    function lancerParcours(id) {
        if (estExemple(id)) return faireAvecMaClasse(id);
        if (!estOuvert(id)) return false;
        var def = definitionDe(id);
        if (!def || typeof def.lancer !== 'function') return false;
        var petit = tropPetitPour(def);
        var raison = petit ? null : (typeof def.refus === 'function' ? def.refus() : null);
        if (petit || raison) {
            ouvrirPanneau();
            var corps = document.querySelector('#panneau-assistance [data-parcours="' + id + '"] .assistance-parcours-corps');
            if (corps && raison) { direRefus(corps, raison, suiteDuRefus(def, raison, false)); appelerPrealable(def, raison); }
            return false;
        }
        var e = etatDe(id);
        fermerPanneau({ sansRetourFocus: true });
        def.lancer(e.etat === 'en-cours' ? e.etape : 0);
        return true;
    }

    window.Assistance = {
        suivantDe: suivantDe,
        suiteDe: suiteDe,
        identiteDe: identiteDe,
        lancerParcours: lancerParcours,
        guiderExemple: guiderExemple,
        enregistrer: enregistrer,
        etatDe: etatDe,
        definirEtat: definirEtat,
        ouvrirPanneau: ouvrirPanneau,
        fermerPanneau: fermerPanneau,
        majMenu: majMenu,
        // Les deux temps (12 nov. 2026) : l'état des Modélisations (sur l'appareil).
        etatModeleDe: etatModeleDe,
        definirEtatModele: definirEtatModele,
        // La liste rendue ne porte que les parcours ouverts : l'accueil et la fin de « Découvrir » y cherchent le
        // parcours à lancer.
        parcours: offerts,
        estOuvert: estOuvert,
        // 1.320 : les exemples des démarches.
        voirExemple: voirExemple,
        // Le panneau ouvert devant un parcours, sans rien lancer (l'étape « Ta pratique de notation » de « Construire une note »).
        voirParcours: function (id) { if (estOuvert(id)) ouvrirPanneau({ sur: id }); },
        estExemple: estExemple,
        exempleDe: function (id) { return estExemple(id) ? EXEMPLES[id] : null; },
        // Pour les bancs : tout ouvrir (`true`, ou rien), tout fermer (`false`), ou la liste livrée (un tableau).
        ouvrirLesParcours: function (oui) {
            ouverts = Array.isArray(oui) ? oui.slice() : oui === false ? [] : true;
            // Tout fermer ferme aussi les exemples ; tout autre jeu les rend (ceux qu'il n'ouvre pas).
            exemples = oui === false ? [] : Object.keys(EXEMPLES);
            fermerPanneau({ sansRetourFocus: true });
            majMenu();
        }
    };
    // Le dispatcher data-action de main.js : le menu, « À propos », l'aide de la visite.
    window.ouvrirPanneauAssistance = ouvrirPanneau;

    // Les préférences se lisent après le démarrage : le rang se recalcule aussi à chaque section.
    window.addEventListener('sectionAffichee', majMenu);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', majMenu);
    else majMenu();
})();
