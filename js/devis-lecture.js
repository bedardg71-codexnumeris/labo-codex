/**
 * devis-lecture.js — Conception › « Apporter mon matériel » : LIRE un devis ministériel collé.
 *
 * Lot « Le devis ministériel dans Apporter mon matériel » (28 nov. 2026, demande de Grégoire, 7 h 26 à 7 h 55).
 * Un devis copié d'un PDF n'est que du texte à plat, sans tableau : la lecture se fait PAR REPÈRES
 * (« Code : », « Énoncé de la compétence », « Contexte de réalisation », « Éléments de la compétence » ou
 * « Éléments », « Critères de performance », les numéros des éléments, les puces des critères).
 *
 * Fonctions pures : aucun DOM, aucun stockage. Bancs : tests/unit/devis-lecture.test.js, sur les cinq devis
 * réels du 28 nov. (tests/fixtures/devis/).
 *
 * LA RÈGLE DE LA LECTURE : ne rien inventer, ne rien perdre. Une ligne que la lecture ne sait pas ranger va dans
 * `ecartees`, que l'écran montre et d'où l'enseignant·e la reprend. L'ordre du collage n'est JAMAIS reconstruit :
 * une puce se range sous le dernier élément lu, même quand le copier-coller a mélangé les colonnes (devis 000Z).
 *
 * Le modèle rendu, et que les gestes de correction transforment :
 *   { numero, enonce, contexte: [texte], elements: [{ texte, criteres: [texte] }],
 *     activites: { discipline, ponderation, unites, heures, precisions }, ecartees: [texte] }
 *
 * Correctif du 28 nov., 8 h 08 (Grégoire : « numériser ne touche aucun cours et c'est la création du cours qui vient
 * puiser dans le devis numérisé ») : un devis accepté se range dans une RÉSERVE de devis (§ 4), jamais dans une fiche
 * de cours. `activites` garde ce que le bloc « Activités d'apprentissage » porte, pour la création d'un cours.
 *
 * CHARGÉ AVANT materiel-devis.js.
 */
(function () {
    'use strict';

    var D = {};

    // ------------------------------------------------------------------
    // 1. LES REPÈRES
    // ------------------------------------------------------------------

    var PUCE = /^(?:[•●▪■◦‣·∙○]|[-–—*](?=\s))\s*/;
    var NUMERO_ELEMENT = /^(\d{1,2})(?:[.)]\s*|\s+)(\S.*)$/;
    var NUMERO_SEUL = /^(\d{1,2})[.)]$/;
    var CODE = /^[0-9A-Za-z]{3,6}$/;
    var MAJUSCULE = /^[«"“(]?\s*[A-ZÀ-ÖØ-Þ]/;
    var FINIE = /[.!?…][»”")]?$/;

    /** Pour comparer un repère : sans accents, sans casse, apostrophe droite, sans deux-points final. */
    function cle(s) {
        return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
            .replace(/[’ʼ`]/g, '\'').replace(/\s*:\s*$/, '').replace(/\s+/g, ' ').trim();
    }

    var TITRES = {
        'enonce de la competence': 'enonce',
        'contexte de realisation': 'contexte',
        'elements de la competence': 'elements',
        'elements': 'elements',
        'criteres de performance': 'criteres',
        'activites d\'apprentissage': 'activites',
        // Les intitulés de colonnes du tableau du ministère : reconnus, sans contenu à ranger.
        'objectif': 'colonne',
        'standard': 'colonne'
    };

    function propre(ligne) {
        return String(ligne).normalize('NFC').replace(/[   \t]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    /** Recoud une phrase coupée en fin de ligne ; un trait d'union final garde son mot d'un seul tenant. */
    function recoudre(debut, suite) {
        if (!debut) return suite;
        if (!suite) return debut;
        return /[A-Za-zÀ-ÿ]-$/.test(debut) ? debut + suite : debut + ' ' + suite;
    }

    var CHAMPS_ACTIVITES = ['discipline', 'ponderation', 'unites', 'heures', 'precisions'];
    function activitesVides() { return { discipline: '', ponderation: '', unites: '', heures: '', precisions: '' }; }

    /** Les libellés du bloc « Activités d'apprentissage », comparés par `cle` (sans accents ni casse). */
    var LIBELLES_ACTIVITES = [
        [/^discipline$/, 'discipline'],
        [/^ponderation$/, 'ponderation'],
        [/^(nombre d')?unites$/, 'unites'],
        [/^(periodes d'enseignement|(nombre d')?heures-contact|nombre d'heures|heures d'enseignement)$/, 'heures'],
        [/^precisions?$/, 'precisions']
    ];

    function modeleVide() {
        return { numero: '', enonce: '', contexte: [], elements: [], activites: activitesVides(), ecartees: [] };
    }
    D.modeleVide = modeleVide;

    // ------------------------------------------------------------------
    // 2. LIRE
    // ------------------------------------------------------------------

    /**
     * Les lignes qui reviennent à l'identique d'une page à l'autre (pied de page, titre courant). Seule une ligne
     * qui OUVRE un bloc (précédée d'un vide) peut l'être : la fin d'un critère (« simples. ») revient aussi d'un
     * critère à l'autre, et ne doit pas partir.
     */
    function reperesRepetes(lignes) {
        var compte = {};
        lignes.forEach(function (l, i) {
            if (!l || (i > 0 && lignes[i - 1])) return;
            if (PUCE.test(l) || NUMERO_ELEMENT.test(l) || TITRES[cle(l)] || /^code\s*:/.test(cle(l) + ':')) return;
            compte[l] = (compte[l] || 0) + 1;
        });
        return compte;
    }

    /**
     * L'état d'une lecture en cours. `etat` : avant | enonce | contexte | elements | activites.
     * `courant` : ce que la prochaine ligne sans repère prolonge, `{ liste, i }` ou `{ element }`.
     */
    function lectureNeuve(repetes) {
        return {
            m: modeleVide(), repetes: repetes, etat: 'avant',
            puisContexte: false,     // « Énoncé » et « Contexte » côte à côte : le premier paragraphe est l'énoncé
            contexteAPuces: false,
            attendCode: false,       // « Code : » seul sur sa ligne : le code suit
            numeroEnAttente: null,   // « 3. » seul sur sa ligne : le texte de l'élément suit
            puceEnAttente: false,    // « • » seul sur sa ligne : le texte suit
            champActivite: null,     // le champ des activités d'apprentissage que la ligne suivante prolonge
            numeros: {}, dernierNumero: 0, courant: null, videAvant: true
        };
    }

    function texteCourant(x) {
        if (!x.courant) return '';
        return x.courant.element ? x.courant.element.texte : x.courant.liste[x.courant.i];
    }
    function prolonger(x, l) {
        if (x.courant.element) x.courant.element.texte = recoudre(x.courant.element.texte, l);
        else x.courant.liste[x.courant.i] = recoudre(x.courant.liste[x.courant.i], l);
    }
    function nouvelItem(x, liste, l) {
        liste.push(l);
        x.courant = { liste: liste, i: liste.length - 1 };
    }
    /**
     * Ce numéro peut-il ouvrir un élément ? Il n'a pas déjà servi, et il suit de près le dernier lu (au plus trois de
     * plus, pour tolérer un collage dans le désordre). Un pied de page « 78 Techniques professionnelles… » commence
     * lui aussi par un nombre et une majuscule : il ne passe pas.
     */
    function numeroPlausible(x, numero) {
        var n = Number(numero);
        return !x.numeros[numero] && n >= 1 && n <= x.dernierNumero + 3;
    }

    function nouvelElement(x, numero, l) {
        var el = { texte: l, criteres: [] };
        x.m.elements.push(el);
        x.numeros[numero] = true;
        x.dernierNumero = Math.max(x.dernierNumero, Number(numero));
        x.courant = { element: el };
    }
    function changerEtat(x, etat) { x.etat = etat; x.courant = null; }

    /** Une ligne vide : elle ferme l'énoncé quand le contexte attend à côté. */
    function surVide(x) {
        if (x.etat === 'enonce' && x.puisContexte && x.m.enonce) { changerEtat(x, 'contexte'); x.puisContexte = false; }
        x.champActivite = null;
        x.videAvant = true;
    }

    /** Retient un code lu ; un second code, différent, est mis de côté tel qu'écrit. */
    function retenirCode(x, code, ligne) {
        if (!x.m.numero) x.m.numero = code.toUpperCase();
        else if (x.m.numero !== code.toUpperCase()) x.m.ecartees.push(ligne);
    }

    /** Le code de la compétence, parfois sur la ligne qui suit « Code : ». */
    function lireCode(x, l) {
        if (x.attendCode) {
            x.attendCode = false;
            if (CODE.test(l)) { retenirCode(x, l, 'Code : ' + l); return true; }
        }
        var code = /^code\s*:\s*(.*)$/i.exec(l);
        if (!code) return false;
        var v = code[1].trim();
        if (!v) x.attendCode = true;
        else if (CODE.test(v)) retenirCode(x, v, l);
        else x.m.ecartees.push(l);
        return true;
    }

    /** Un intitulé du tableau : il change de zone, et ne porte aucun texte à ranger. */
    function lireTitre(x, l) {
        var titre = TITRES[cle(l)];
        if (!titre) return false;
        x.numeroEnAttente = null;
        x.puceEnAttente = false;
        if (titre === 'enonce') { changerEtat(x, 'enonce'); x.puisContexte = false; }
        else if (titre === 'contexte') {
            if (x.etat === 'enonce' && !x.m.enonce) x.puisContexte = true;
            else changerEtat(x, 'contexte');
        }
        else if (titre === 'elements' || titre === 'criteres') { if (x.etat !== 'elements') changerEtat(x, 'elements'); }
        else if (titre === 'activites') changerEtat(x, 'activites');
        return true;
    }

    /** Le champ que nomme un libellé des activités d'apprentissage (« Pondération »), ou null. */
    function champActivite(libelle) {
        var k = cle(libelle), trouve = null;
        LIBELLES_ACTIVITES.forEach(function (paire) { if (!trouve && paire[0].test(k)) trouve = paire[1]; });
        return trouve;
    }

    /**
     * Le bloc « Activités d'apprentissage » (formation générale) : « Libellé : valeur », la valeur parfois sur les
     * lignes qui suivent, jusqu'au prochain libellé ou au prochain vide. Ce ne sont pas des critères. Une valeur que
     * rien ne rattache à son libellé (les nombres en vrac de 0013) va de côté : la lecture ne devine pas.
     */
    /**
     * La ligne prolonge-t-elle le champ en cours ? Les précisions courent sur plusieurs lignes ; les autres champs
     * (discipline, pondération, unités, heures) tiennent en une valeur : une fois qu'ils l'ont, la ligne qui suit n'est
     * pas la leur (dans une vraie copie, c'est le pied de page : « Nombre d'unités : 2 », puis « 48 Techniques… »).
     */
    function suiteDActivite(x) {
        return !!x.champActivite && (x.champActivite === 'precisions' || !x.m.activites[x.champActivite]);
    }

    function lireActivites(x, l) {
        if (x.etat !== 'activites') return false;
        var paire = /^([^:]{3,40}?)\s*:\s*(.*)$/.exec(l);
        var champ = paire ? champActivite(paire[1]) : null;
        if (champ && !x.m.activites[champ]) {
            x.champActivite = champ;
            x.m.activites[champ] = paire[2].trim();
        }
        else if (suiteDActivite(x)) x.m.activites[x.champActivite] = recoudre(x.m.activites[x.champActivite], l);
        else x.m.ecartees.push(l);
        return true;
    }

    /** Ce qui n'est pas la compétence : une ligne qui se répète d'une page à l'autre, un numéro de page, l'avant. */
    function lireHorsDevis(x, l, ouvreBloc) {
        var hors = (ouvreBloc && x.repetes[l] > 1) || x.etat === 'avant' || /^\d{1,4}$/.test(l);
        if (hors) x.m.ecartees.push(l);
        return hors;
    }

    /** Une puce : une ligne du contexte, ou un critère du dernier élément lu. */
    function lirePuce(x, l) {
        var puce = PUCE.exec(l);
        if (!puce) {
            if (!x.puceEnAttente) return false;
            x.puceEnAttente = false;
            prolonger(x, l);
            return true;
        }
        var reste = l.slice(puce[0].length).trim();
        if (x.etat === 'enonce' && x.puisContexte) { changerEtat(x, 'contexte'); x.puisContexte = false; }
        var dernier = x.m.elements[x.m.elements.length - 1];
        if (x.etat === 'contexte') { x.contexteAPuces = true; nouvelItem(x, x.m.contexte, reste); }
        else if (x.etat === 'elements' && dernier) nouvelItem(x, dernier.criteres, reste);
        else { x.m.ecartees.push(l); return true; }
        x.puceEnAttente = !reste;
        return true;
    }

    /** Un élément numéroté (« 1. », « 1 » sans point, ou le numéro seul sur sa ligne). Un numéro déjà lu n'en ouvre pas un second. */
    function lireElement(x, l) {
        if (x.etat !== 'elements') return false;
        if (x.numeroEnAttente !== null) {
            nouvelElement(x, x.numeroEnAttente, l);
            x.numeroEnAttente = null;
            return true;
        }
        var seul = NUMERO_SEUL.exec(l);
        if (seul && numeroPlausible(x, seul[1])) { x.numeroEnAttente = seul[1]; return true; }
        var num = NUMERO_ELEMENT.exec(l);
        if (!num || !numeroPlausible(x, num[1]) || !MAJUSCULE.test(num[2])) return false;
        nouvelElement(x, num[1], num[2].trim());
        return true;
    }

    /** Un contexte en phrases, sans puces : une phrase finie, puis une majuscule, c'est la ligne suivante. */
    function lireContexteEnPhrases(x, l) {
        if (x.etat !== 'contexte' || (x.contexteAPuces && x.courant)) return false;
        if (!x.courant || x.contexteAPuces || (FINIE.test(texteCourant(x)) && MAJUSCULE.test(l))) nouvelItem(x, x.m.contexte, l);
        else prolonger(x, l);
        return true;
    }

    /**
     * Une ligne de l'énoncé. Quand « Énoncé » et « Contexte » étaient côte à côte, l'énoncé se ferme aussi sans ligne
     * vide (une vraie copie n'en laisse pas) : il est fini par un point, et la ligne qui suit commence par une majuscule.
     */
    function lireEnonce(x, l) {
        if (x.etat !== 'enonce') return false;
        if (x.puisContexte && FINIE.test(x.m.enonce) && MAJUSCULE.test(l)) {
            changerEtat(x, 'contexte');
            x.puisContexte = false;
            return false;
        }
        // La rangée du tableau sur une seule ligne : « Gérer sa carrière. En tenant compte des besoins… » — la première
        // phrase est l'énoncé, ce qui la suit ouvre le contexte.
        var deux = x.puisContexte && !x.m.enonce ? /^(.+?[.!?])\s+([A-ZÀ-ÖØ-Þ].*)$/.exec(l) : null;
        if (deux) {
            x.m.enonce = deux[1];
            changerEtat(x, 'contexte');
            x.puisContexte = false;
            nouvelItem(x, x.m.contexte, deux[2]);
            return true;
        }
        x.m.enonce = recoudre(x.m.enonce, l);
        return true;
    }

    /** Une ligne sans repère : la suite de ce qui précède, ou une ligne à part. */
    function lireSuite(x, l, ouvreBloc) {
        if (lireEnonce(x, l)) return;
        if (lireContexteEnPhrases(x, l)) return;
        // Sous une phrase finie, une ligne sans repère n'est pas sa suite (un pied de page, un titre courant) : mise de
        // côté, visible. Avec ou sans ligne vide entre les deux : une vraie copie n'en laisse aucune (3e amendement).
        if (x.courant && FINIE.test(texteCourant(x))) x.courant = null;
        if (x.courant) prolonger(x, l);
        else x.m.ecartees.push(l);
    }

    function lireLigne(x, l) {
        if (!l) { surVide(x); return; }
        var ouvreBloc = x.videAvant;
        x.videAvant = false;
        if (lireCode(x, l) || lireTitre(x, l) || lireActivites(x, l) || lireHorsDevis(x, l, ouvreBloc) || lirePuce(x, l) || lireElement(x, l)) return;
        lireSuite(x, l, ouvreBloc);
    }

    // --- Les repères au milieu d'une ligne (troisième amendement, 28 nov. 2026 : la vraie copie depuis Safari) ---
    //
    // Un PDF copié dans un navigateur rend le tableau du ministère RANGÉE PAR RANGÉE : ce que `pdftotext` donnait sur
    // des lignes séparées arrive sur une seule (« 1. Reconnaître le propos du texte. • Formulation juste… »). Avant de
    // lire, chaque ligne est donc découpée là où un repère SÛR la traverse. Trois repères, et eux seuls :
    //   1. deux intitulés (ou plus) qui font à eux seuls toute la ligne (« Éléments de la compétence Critères de
    //      performance », « Objectif Standard ») ;
    //   2. « Code : » précédé d'un autre texte (« Langue d'enseignement et littérature Code : 4EF0 ») ;
    //   3. une vraie puce (•, ●, ▪…) précédée d'un texte : ce qui la suit est une ligne à elle.
    // ⛔ Un NOMBRE au milieu d'une ligne n'est JAMAIS un repère (« au moins 700 mots. », « 2. » dans une énumération) :
    // un élément ne s'ouvre que par son numéro en DÉBUT de ligne. Un tiret ou un astérisque au milieu d'une ligne non
    // plus (un mot composé, une plage « 2-2-3 »).

    var PUCE_AU_MILIEU = /\s+(?=[•●▪■◦‣]\s*\S)/;
    var CLES_DES_TITRES = Object.keys(TITRES).sort(function (a, b) { return b.length - a.length; });

    /** Une ligne faite SEULEMENT d'intitulés : rend ces intitulés, un par ligne ; sinon null. */
    function titresSeuls(l) {
        var mots = l.split(' '), trouves = [], i = 0;
        while (i < mots.length) {
            var pris = 0;
            for (var k = 0; k < CLES_DES_TITRES.length && !pris; k++) {
                var n = CLES_DES_TITRES[k].split(' ').length;
                if (cle(mots.slice(i, i + n).join(' ')) === CLES_DES_TITRES[k]) pris = n;
            }
            if (!pris) return null;
            trouves.push(mots.slice(i, i + pris).join(' '));
            i += pris;
        }
        return trouves.length > 1 ? trouves : null;
    }

    /** Une ligne, découpée à ses repères sûrs (les trois de la note ci-dessus) ; le plus souvent, elle-même. */
    function decouperLigne(l) {
        var titres = titresSeuls(l);
        if (titres) return titres;
        var code = /^(.*\S)\s+(Code\s*:.*)$/i.exec(l);
        if (code && !PUCE.test(l)) return decouperLigne(code[1]).concat([code[2]]);
        return l.split(PUCE_AU_MILIEU);
    }

    function decouper(lignes) {
        var r = [];
        lignes.forEach(function (l) { if (l) decouperLigne(l).forEach(function (m) { r.push(m); }); else r.push(l); });
        return r;
    }

    /**
     * Le collage est long et la lecture n'en a presque rien tiré : aucun élément, ou un énoncé qui a tout avalé. L'écran
     * ne doit pas présenter ce résultat comme une lecture ordinaire.
     */
    D.lectureMaigre = function (m, texte) {
        var lignes = String(texte == null ? '' : texte).split(/\r\n?|\n|\f/).filter(function (l) { return l.trim(); }).length;
        return lignes >= 8 && (!(m.elements || []).length || String(m.enonce || '').length > 240);
    };

    /**
     * Lit le texte d'un devis collé.
     * @param {string} texte
     * @returns {{numero: string, enonce: string, contexte: string[], elements: Array<{texte: string, criteres: string[]}>,
     *            ecartees: string[], reconnu: boolean}}
     */
    D.lire = function (texte) {
        var lignes = decouper(String(texte == null ? '' : texte).replace(/\r\n?/g, '\n').replace(/\f/g, '\n\n').split('\n').map(propre));
        var x = lectureNeuve(reperesRepetes(lignes));
        lignes.forEach(function (l) { lireLigne(x, l); });
        x.m.reconnu = !!(x.m.numero || x.m.enonce || x.m.elements.length);
        return x.m;
    };

    // ------------------------------------------------------------------
    // 3. LES GESTES DE CORRECTION (chacun rend un modèle neuf)
    // ------------------------------------------------------------------

    /** Les cinq champs des activités, en textes, quoi qu'on ait reçu. */
    function activitesSures(a) {
        var r = activitesVides();
        if (a && typeof a === 'object') CHAMPS_ACTIVITES.forEach(function (c) { if (typeof a[c] === 'string') r[c] = a[c]; });
        return r;
    }

    function copie(m) {
        return {
            numero: m.numero || '',
            enonce: m.enonce || '',
            contexte: (m.contexte || []).slice(),
            elements: (m.elements || []).map(function (el) { return avecSonId({ texte: el.texte || '', criteres: (el.criteres || []).slice() }, el); }),
            activites: activitesSures(m.activites),
            ecartees: (m.ecartees || []).slice()
        };
    }
    D.copie = copie;

    /**
     * #1259 (1.287, 23 déc. 2026) — L'IDENTIFIANT D'UN ÉLÉMENT DE COMPÉTENCE. Un critère de grille peut viser un élément
     * (`critere.objectifs`, js/pratiques/objectifs-des-criteres.js) ; or l'écran du devis déplace et retire les éléments :
     * le rang ne tient pas. Chaque élément porte donc un `id`, qui le suit quand on le monte, le descend ou retouche
     * son texte, et qui part avec lui quand on le retire.
     *   · L'id se pose à l'ÉCRITURE (`ranger`), jamais à la lecture : un devis d'avant reçoit ses ids au premier geste
     *     qui l'écrit (`donnerLesIds`, pour le geste de relier un critère).
     *   · Il est tiré du texte de l'élément à ce moment-là, puis il ne bouge plus : un texte corrigé garde son id. Deux
     *     collègues qui rangent le même devis obtiennent les mêmes ids ; si l'un l'avait corrigé avant de le ranger, le
     *     lien d'une grille partagée se retrouve par le libellé (objectifs-des-criteres.js, règle 5). Deux éléments du
     *     même texte dans un devis : le second porte un suffixe.
     *   · Un devis RECOLLÉ ou REÇU à la place d'un devis rangé n'a pas ces ids : `reprendreLesIds` les lui rend.
     *   · `memeContenu` l'ignore : deux devis qui disent la même chose restent « identiques ».
     */
    function avecSonId(neuf, source) {
        if (source && typeof source.id === 'string' && source.id) neuf.id = source.id;
        return neuf;
    }

    /** Une empreinte courte et stable d'un texte (FNV-1a, 32 bits), en base 36. */
    function empreinte(texte) {
        var h = 0x811c9dc5, t = cle(String(texte == null ? '' : texte));
        for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
        return h.toString(36);
    }

    /**
     * Les éléments, chacun avec son `id` : celui qu'il porte, sinon un neuf tiré de son texte. Rend de nouveaux objets.
     * @param {Array} elements
     * @param {Array} [anciens] - les éléments du devis remplacé : un id neuf ne reprend jamais un des leurs, sinon un
     *   lien vers l'élément disparu désignerait en silence un autre élément
     */
    function elementsAvecIds(elements, anciens) {
        var liste = Array.isArray(elements) ? elements : [];
        var pris = {};
        (Array.isArray(anciens) ? anciens : []).forEach(function (el) { if (el && el.id) pris[el.id] = el; });
        var vus = {};
        liste.forEach(function (el) { if (el && typeof el.id === 'string' && el.id && !vus[el.id]) { vus[el.id] = true; pris[el.id] = el; } });
        return liste.map(function (el) {
            var r = Object.assign({}, el);
            if (typeof el.id === 'string' && el.id && pris[el.id] === el) return r;
            var base = 'EL_' + empreinte(el.texte), id = base, n = 2;
            while (pris[id]) id = base + '_' + (n++);
            pris[id] = r;
            r.id = id;
            return r;
        });
    }
    D.elementsAvecIds = elementsAvecIds;

    /** Les mots d'un texte, pour reconnaître un élément : sans accents, casse, ponctuation ni marque du pluriel. */
    function motsDe(texte) {
        return cle(texte == null ? '' : texte).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean)
            .map(function (m) { return m.length > 2 ? m.replace(/[sx]$/, '') : m; });
    }

    /** Une seule lettre de trop, de moins, changée, ou deux voisines inversées. */
    function aUneLettrePres(a, b) {
        if (a.length > b.length) { var t = a; a = b; b = t; }
        if (b.length - a.length > 1) return false;
        var i = 0;
        while (i < a.length && a[i] === b[i]) i++;
        if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
        return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    }

    /**
     * Le même texte, à une coquille près : les mêmes mots dans le même ordre, dont deux au plus diffèrent d'une seule
     * lettre. Prudent exprès : dans un vrai devis (000Z), « Saisir le sens d'un message oral » et « … d'un message lu »
     * sont deux éléments. Un mot de moins de quatre lettres ou qui porte un chiffre doit être le même.
     */
    function aUneCoquillePres(a, b) {
        var x = motsDe(a), y = motsDe(b), ecarts = 0;
        if (!x.length || x.length !== y.length) return false;
        for (var i = 0; i < x.length; i++) {
            if (x[i] === y[i]) continue;
            if (++ecarts > 2 || Math.min(x[i].length, y[i].length) < 4 || /\d/.test(x[i] + y[i]) || !aUneLettrePres(x[i], y[i])) return false;
        }
        return true;
    }

    /**
     * Un devis prend la place d'un devis rangé (recollé, reçu d'un·e collègue) : chaque élément qu'on y reconnaît
     * reprend l'id de l'ancien, pour que les critères reliés le restent. On le reconnaît à son id ; sinon au même texte ;
     * sinon au même texte à une coquille près. Dans le doute (deux candidats), on ne choisit pas : le lien est rompu, et
     * l'écran le dit, plutôt que de suivre un autre objectif.
     */
    function reprendreLesIds(elements, anciens) {
        var neufs = elements.map(function (el) { return Object.assign({}, el); });
        var restants = anciens.filter(function (a) { return a.id && !neufs.some(function (n) { return n.id === a.id; }); });
        var aTrouver = neufs.filter(function (n) { return !n.id || !anciens.some(function (a) { return a.id === n.id; }); });
        var memeTexte = function (a, b) { var t = motsDe(a).join(''); return !!t && t === motsDe(b).join(''); };
        [memeTexte, aUneCoquillePres].forEach(function (meme) {
            var paires = [];
            aTrouver.forEach(function (n) {
                var siens = restants.filter(function (a) { return meme(n.texte, a.texte); });
                if (!siens.length) return;
                var rivaux = aTrouver.filter(function (x) { return meme(x.texte, siens[0].texte); });
                // Des jumeaux (le même texte deux fois, avant et après) se suivent dans l'ordre ; une coquille, elle, ne souffre aucun doute.
                if (siens.length === rivaux.length && (siens.length === 1 || meme === memeTexte)) paires.push([n, siens[rivaux.indexOf(n)]]);
            });
            paires.forEach(function (p) {
                p[0].id = p[1].id;
                aTrouver.splice(aTrouver.indexOf(p[0]), 1);
                restants.splice(restants.indexOf(p[1]), 1);
            });
        });
        return neufs;
    }

    /** La liste que désigne une adresse `{ zone: 'contexte' | 'ecartees' }` ou `{ zone: 'element', e }`. */
    function liste(m, adr) {
        if (!adr) return null;
        if (adr.zone === 'contexte') return m.contexte;
        if (adr.zone === 'ecartees') return m.ecartees;
        if (adr.zone === 'element' && m.elements[adr.e]) return m.elements[adr.e].criteres;
        return null;
    }

    /**
     * Déplace une ligne (ou cette ligne ET celles qui la suivent dans sa liste) au bout d'une autre liste.
     * « Retirer » une ligne, c'est la déplacer vers `ecartees` : rien ne se perd.
     * @param {Object} m - le modèle
     * @param {{zone: string, e?: number, i: number}} de
     * @param {{zone: string, e?: number}} vers
     * @param {boolean} [avecSuivantes]
     */
    D.deplacer = function (m, de, vers, avecSuivantes) {
        var r = copie(m);
        var source = liste(r, de), cible = liste(r, vers);
        if (!source || !cible || source === cible || !(de.i >= 0 && de.i < source.length)) return r;
        var prises = source.splice(de.i, avecSuivantes ? source.length - de.i : 1);
        prises.forEach(function (t) { cible.push(t); });
        return r;
    };

    /** Une ligne mise de côté devient un élément, au bout de la liste. */
    D.enElement = function (m, i) {
        var r = copie(m);
        if (!(i >= 0 && i < r.ecartees.length)) return r;
        r.elements.push({ texte: r.ecartees.splice(i, 1)[0], criteres: [] });
        return r;
    };

    D.ajouterElement = function (m) {
        var r = copie(m);
        r.elements.push({ texte: '', criteres: [] });
        return r;
    };

    D.ajouterLigne = function (m, vers) {
        var r = copie(m), cible = liste(r, vers);
        if (cible) cible.push('');
        return r;
    };

    /** Retirer un élément : son texte et ses critères vont de côté, dans l'ordre. */
    D.retirerElement = function (m, e) {
        var r = copie(m);
        if (!r.elements[e]) return r;
        var el = r.elements.splice(e, 1)[0];
        [el.texte].concat(el.criteres).forEach(function (t) { if (String(t).trim()) r.ecartees.push(t); });
        return r;
    };

    /** Monter (sens −1) ou descendre (sens 1) un élément, avec ses critères. */
    D.bougerElement = function (m, e, sens) {
        var r = copie(m), j = e + sens;
        if (!r.elements[e] || !r.elements[j]) return r;
        var t = r.elements[e]; r.elements[e] = r.elements[j]; r.elements[j] = t;
        return r;
    };

    /** Retoucher un texte : `adr` = { zone: 'numero' | 'enonce' }, { zone: 'activite', champ }, { zone: 'elementTexte', e } ou une adresse de ligne. */
    D.retoucher = function (m, adr, texte) {
        var r = copie(m), t = String(texte == null ? '' : texte);
        if (adr.zone === 'numero') r.numero = t;
        else if (adr.zone === 'enonce') r.enonce = t;
        else if (adr.zone === 'activite') { if (CHAMPS_ACTIVITES.indexOf(adr.champ) !== -1) r.activites[adr.champ] = t; }
        else if (adr.zone === 'elementTexte') { if (r.elements[adr.e]) r.elements[adr.e].texte = t; }
        else { var l = liste(r, adr); if (l && adr.i >= 0 && adr.i < l.length) l[adr.i] = t; }
        return r;
    };

    // ------------------------------------------------------------------
    // 4. LA RÉSERVE DE DEVIS (une collection à elle, hors trimestre ; aucune fiche de cours n'est touchée)
    // ------------------------------------------------------------------

    function net(t) { return propre(t == null ? '' : t); }
    function codeNet(c) { return net(c).toUpperCase(); }
    function textes(a) { return Array.isArray(a) ? a.filter(function (t) { return typeof t === 'string'; }) : []; }

    /**
     * Ce que la réserve garde d'un devis accepté, tout ce que la création d'un cours voudra lire : le code de la
     * compétence, son énoncé, le contexte de réalisation, les éléments avec leurs critères de performance, et les
     * activités d'apprentissage (discipline, pondération, unités, heures ou périodes, précisions). Les lignes vides
     * partent ; les lignes mises de côté ne sont pas gardées.
     */
    D.pourReserve = function (m) {
        var a = activitesSures(m.activites);
        CHAMPS_ACTIVITES.forEach(function (c) { a[c] = net(a[c]); });
        return {
            code: codeNet(m.numero),
            enonce: net(m.enonce),
            contexte: (m.contexte || []).map(net).filter(Boolean),
            elements: (m.elements || []).map(function (el) {
                return avecSonId({ texte: net(el.texte), criteres: (el.criteres || []).map(net).filter(Boolean) }, el);   // #1259 : l'id suit
            }).filter(function (el) { return el.texte || el.criteres.length; }),
            activites: a
        };
    };

    /** Un devis de la réserve tel qu'on peut s'y fier (la réserve voyage dans les exports) : des textes, rien d'autre. */
    function devisSur(d) {
        if (!d || typeof d !== 'object' || Array.isArray(d)) return null;
        var r = {
            code: typeof d.code === 'string' ? codeNet(d.code) : '',
            enonce: typeof d.enonce === 'string' ? d.enonce : '',
            contexte: textes(d.contexte),
            elements: (Array.isArray(d.elements) ? d.elements : []).filter(function (el) { return el && typeof el === 'object'; })
                .map(function (el) { return avecSonId({ texte: typeof el.texte === 'string' ? el.texte : '', criteres: textes(el.criteres) }, el); }),   // #1259
            activites: activitesSures(d.activites)
        };
        ['id', 'dateCreation', 'dateModification'].forEach(function (k) { if (typeof d[k] === 'string') r[k] = d[k]; });
        return r;
    }

    /** La réserve lue du stockage : un tableau de devis sûrs, quoi qu'on y trouve. */
    D.reserveSure = function (v) {
        return (Array.isArray(v) ? v : []).map(devisSur).filter(Boolean);
    };

    /** Un devis de la réserve, sous la forme du modèle de l'écran (pour le relire et le corriger). */
    D.depuisReserve = function (d) {
        var s = devisSur(d) || devisSur({});
        var m = modeleVide();
        m.numero = s.code; m.enonce = s.enonce; m.contexte = s.contexte; m.elements = s.elements; m.activites = s.activites;
        return m;
    };

    /**
     * Où ce devis irait dans la réserve, sans rien écrire.
     *   - rouvert (`idOuvert`) : il reprend sa place, quel que soit son code ; mais si un AUTRE devis porte déjà son
     *     nouveau code, c'est un conflit (`conflit`), et rien ne se range ;
     *   - collé : le devis du même code, s'il existe, est celui qu'il remplacerait (`ancien`).
     * @returns {{index: number, ancien: Object|null, conflit: Object|null}}
     */
    D.place = function (reserve, devis, idOuvert) {
        var liste = D.reserveSure(reserve), code = codeNet(devis.code);
        var parCode = code ? liste.findIndex(function (d) { return d.code === code; }) : -1;
        if (!idOuvert) return { index: parCode, ancien: parCode === -1 ? null : liste[parCode], conflit: null };
        var parId = liste.findIndex(function (d) { return d.id === idOuvert; });
        if (parId === -1) return { index: parCode, ancien: parCode === -1 ? null : liste[parCode], conflit: null };
        if (parCode !== -1 && parCode !== parId) return { index: -1, ancien: null, conflit: liste[parCode] };
        return { index: parId, ancien: liste[parId], conflit: null };
    };

    /**
     * Range un devis dans la réserve et rend la réserve neuve (ou null sur un conflit, ou sans code : rien ne se range).
     * Un devis remplacé garde son `id` et sa date de création ; aucun autre devis ne bouge ; rien n'est supprimé.
     * @param {Array} reserve
     * @param {Object} devis - ce que rend `pourReserve`
     * @param {{idOuvert?: string, idNeuf: string, maintenant: string}} opts
     */
    D.ranger = function (reserve, devis, opts) {
        var liste = D.reserveSure(reserve), net2 = devisSur(devis);
        if (!net2 || !net2.code) return null;
        var p = D.place(liste, net2, opts.idOuvert);
        if (p.conflit) return null;
        // #1259 : chaque élément rangé porte son id ; à la place d'un devis rangé, il reprend celui de l'ancien.
        var anciens = p.index === -1 ? [] : liste[p.index].elements;
        net2.elements = elementsAvecIds(reprendreLesIds(net2.elements, anciens), anciens);
        net2.dateModification = opts.maintenant;
        if (p.index === -1) {
            net2.id = opts.idNeuf;
            net2.dateCreation = opts.maintenant;
            return liste.concat([net2]);
        }
        net2.id = liste[p.index].id || opts.idNeuf;
        net2.dateCreation = liste[p.index].dateCreation || opts.maintenant;
        liste[p.index] = net2;
        return liste;
    };

    /**
     * #1259 — donne leurs ids aux éléments d'un devis rangé AVANT ce lot, pour le geste qui relie un critère à l'un d'eux.
     * Rend la réserve neuve, ou `null` quand il n'y a rien à écrire (devis absent, ou ses éléments ont déjà leurs ids).
     * Rien d'autre ne bouge : ni les textes, ni les dates.
     * @param {Array} reserve
     * @param {string} code - le code du devis
     */
    D.donnerLesIds = function (reserve, code) {
        var liste = D.reserveSure(reserve), c = codeNet(code);
        var i = c ? liste.findIndex(function (d) { return d.code === c; }) : -1;
        if (i === -1 || liste[i].elements.every(function (el) { return typeof el.id === 'string' && el.id; })) return null;
        liste[i] = Object.assign({}, liste[i], { elements: elementsAvecIds(liste[i].elements) });
        return liste;
    };

    /** Le compte que les écrans disent : éléments, critères, lignes de contexte. */
    D.compter = function (m) {
        var el = (m.elements || []).filter(function (x) { return net(x.texte) || (x.criteres || []).some(net); });
        return {
            elements: el.length,
            criteres: el.reduce(function (n, x) { return n + (x.criteres || []).filter(net).length; }, 0),
            contexte: (m.contexte || []).filter(net).length,
            ecartees: (m.ecartees || []).filter(net).length
        };
    };

    /** Deux devis disent-ils la même chose ? (Le contenu seul : ni l'id, ni les dates.) */
    D.memeContenu = function (a, b) {
        var contenu = function (d) {
            var s = devisSur(d) || devisSur({});
            // #1259 : sans les ids des éléments — un devis rangé avant eux et le même devis rangé après disent la même chose.
            var elements = s.elements.map(function (el) { return { texte: el.texte, criteres: el.criteres }; });
            return JSON.stringify(D.pourReserve({ numero: s.code, enonce: s.enonce, contexte: s.contexte, elements: elements, activites: s.activites }));
        };
        return contenu(a) === contenu(b);
    };

    /**
     * Les devis d'un fichier reçu, confrontés à la réserve, sans rien écrire. Pour chacun : `neuf` (ce code n'est pas
     * rangé), `identique` (rangé, même contenu : rien à faire) ou `different` (rangé, autre contenu : `ancien` le
     * porte, et rien ne se remplace sans accord). Un devis sans code, ou un second devis du même code dans le fichier,
     * n'est pas proposé.
     */
    D.confronter = function (reserve, fichier) {
        var liste = D.reserveSure(reserve), vus = {};
        return D.reserveSure(fichier).filter(function (d) {
            if (!d.code || vus[d.code]) return false;
            vus[d.code] = true;
            return true;
        }).map(function (d) {
            var ancien = liste.find(function (x) { return x.code === d.code; }) || null;
            return { devis: d, ancien: ancien, etat: !ancien ? 'neuf' : D.memeContenu(ancien, d) ? 'identique' : 'different' };
        });
    };

    D.CHAMPS_ACTIVITES = CHAMPS_ACTIVITES;
    /** La clé de la réserve : globale, hors trimestre (inscrite à CLES_GLOBALES, js/trimestres.js). */
    D.CLE_RESERVE = 'devisMinisteriels';
    /**
     * La réserve de la démonstration (second amendement, 28 nov., 10 h 03) : un devis rangé dans la démo vit avec elle,
     * sous le préfixe `demo_` comme tout ce qu'on y crée, et ne touche jamais la réserve réelle.
     */
    D.CLE_RESERVE_DEMO = 'demo_devisMinisteriels';

    window.devisLecture = D;
})();
