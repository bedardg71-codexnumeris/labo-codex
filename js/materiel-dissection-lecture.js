/**
 * materiel-dissection-lecture.js — « Apporter mon matériel », la dissection, lot 1 : LIRE une
 * grille collée en MORCEAUX, puis COMPRENDRE les étiquettes que l'enseignant y a posées.
 *
 * Consigne : `plans de travail/CONSIGNE-LOT-2026-10-18-dissection-1-etiqueter.md` ;
 * plan : `plans de travail/PLAN-2026-10-18-la-dissection-pour-lundi.md`.
 * Référence de comportement : l'ébauche `PROTOTYPE-2026-10-18-dissection.html` (hors git) ; ses
 * fonctions `comprendre` et `lireCollage` sont portées ici, même comportement.
 *
 * Module de FONCTIONS PURES : ni DOM de l'application, ni stockage. Le collage passe par les
 * lecteurs de `materiel-lecture.js` (`lirePressePapiers` : le HTML de Word ou de Pages lu par
 * un `DOMParser` inerte, ou le texte à tabulations) ; seul le texte brut d'un PDF, sans aucun
 * tableau, est lu ici, ligne par ligne. Le HTML collé n'est jamais inséré : seul son texte sort.
 *
 * Le document disséqué :
 *   { mode: 'table', rows: [[{ cs, rs, lines: [{ id, t }] }]] }  — un tableau, cases fusionnées
 *       comprises ; chaque ligne d'une case (paragraphe, puce, saut de ligne) est un morceau ;
 *   { mode: 'texte', lines: [{ id, t }] }                        — un texte brut, dans l'ordre.
 * Les étiquettes : `liens`, { idDuMorceau: clé d'un type de TYPES }.
 *
 * Règle de la lecture : un morceau étiqueté qui ne trouve pas sa place finit dans `sansPlace`,
 * avec sa raison — jamais en erreur, jamais en silence.
 *
 * Lot 2a (`CONSIGNE-LOT-2026-10-18-dissection-2a-creer-en-points.md`) : la grille comprise devient
 * le modèle EN POINTS de `materielAssistant.construire` (`modele`, `creation`) ; l'écriture reste
 * celle de `materielCreation.creer`.
 * Lot 2b (`CONSIGNE-LOT-2026-10-18-dissection-2b-creer-en-niveaux.md`) : une grille seulement en
 * niveaux, ou une grille « les deux » que l'enseignant choisit de compter par niveaux, devient le
 * modèle EN NIVEAUX (une échelle, puis la grille). La plage et la note retenue de chaque niveau sont
 * celles qu'il a SAISIES, rien de proposé (décision de Grégoire, 18 oct., 8 h 43).
 * Lot 5 (`CONSIGNE-LOT-2026-10-18-dissection-5-couper.md`) : `couper` un morceau en deux (jamais dans un
 * mot, rien de perdu), `recoller` ; des pondérations sur chaque critère, sans niveaux, font une grille en
 * points ; les raisons d'un refus NOMMENT le critère ou le morceau en cause, sans renvoi à l'assistant.
 * Lot 7 (`CONSIGNE-LOT-2026-10-18-dissection-7-rattacher.md`) : rattacher un morceau à celui dont il est
 * la suite. Lot 12 (`CONSIGNE-LOT-2026-10-19-dissection-12-rattacher-sans-ordre.md`) : l'ordre des touchers ne
 * compte plus ; `joindre` fait des groupes, lus dans l'ordre du document (`morceauxLus`). Rien n'est déplacé.
 * Lot 11 (`CONSIGNE-LOT-2026-10-19-dissection-11-enregistrement.md`) : le brouillon de la dissection en
 * cours (`brouillon`, `lireBrouillon`) ; ce module ne l'écrit pas, `materiel-dissection.js` le fait.
 */
(function () {
    'use strict';

    var D = {};

    /**
     * Les étiquettes de la palette. Celles du noyau (critère, élément observable, descripteur,
     * points, niveau) ont été tranchées par Grégoire le 18 oct. 2026 ; les autres textes sont
     * ceux de l'ébauche, validé G. 18 oct.
     */
    D.TYPES = [
        { k: 'titre', nom: 'Titre', aide: 'Le nom de ta grille', groupe: 'La grille' },
        { k: 'description', nom: 'Description', aide: 'Une phrase qui présente la grille ou un critère', groupe: 'La grille' },
        { k: 'section', nom: 'Section', aide: 'Un regroupement de critères', groupe: 'La grille' },
        // Lot « étiquette Sous-total » (13 nov. 2026) : une étiquette ne suffisait pas à dire lequel est un sous-total et
        // lequel est le total. Nom et aide : textes de la consigne du lot, proposés à Grégoire tels quels.
        { k: 'soustotal', nom: 'Sous-total', aide: 'Le total d’un groupe de critères', groupe: 'La grille' },
        { k: 'total', nom: 'Total', aide: 'La ligne du total', groupe: 'La grille' },
        // #1277 (Grégoire, 8 déc. 2026, 12 h 00) : une conversion change l'affichage, pas la note ; aide PROPOSÉE.
        { k: 'conversion', nom: 'Conversion', aide: 'Le total ramené sur une autre base (par ex. « Résultat sur 80 »)', groupe: 'La grille' },
        { k: 'critere', nom: 'Critère', aide: 'Ce que tu évalues', precision: 'Ce qui est attendu : la question que tu te poses devant la production', groupe: 'Les critères' },
        { k: 'souscritere', nom: 'Élément observable', aide: 'Un sous-critère', precision: 'Ce que tu regardes dans toutes les productions pour juger du critère', groupe: 'Les critères' },
        // Relais du 12 nov. 2026, 11 h 25, point 3 (mots de Grégoire, 11 h 11) : un exemple de forme, « Points » posé sur un « / 10 ».
        { k: 'ponderation', nom: 'Pondération', aide: 'Le poids d’un critère', precision: 'Sur combien il se note (par ex. « / 10 »)', groupe: 'Les critères' },
        // #1098 (Grégoire, 9 déc. 2026, 18 h 16) : une ligne de calcul de la langue devient un critère algorithmique. Nom et aide
        // validés par Grégoire le 10 déc. 2026 (16 h à 16 h 53) ; la précision, acceptée « telle quelle » le 10 déc. (19 h 26).
        { k: 'langue', nom: 'Calcul de la langue', aide: 'Une ligne qui compte les erreurs sur les mots', precision: 'Elle devient un critère algorithmique (par ex. « erreurs ___ / mots ___ »)', groupe: 'Les critères' },
        { k: 'descripteur', nom: 'Descripteur', aide: 'Ce que tu vois dans une production, à un niveau donné', precision: 'Une réponse possible à la question du critère (une seule vaut pour une production)', groupe: 'Les réponses' },
        { k: 'points', nom: 'Points', aide: 'Les points d’une réponse', precision: 'Ce qu’elle vaut, en chiffres (par ex. « 3 », « 4-5 »)', groupe: 'Les réponses' },
        { k: 'niveau', nom: 'Niveau', aide: 'Le nom d’un niveau de réussite', precision: 'Un stade de qualité du travail observé (par ex. « Sommaire », « Efficace »)', groupe: 'Les réponses' },
        // Étape 5 du critère algorithmique (22 oct. 2026) : une liste de codes, collée seule. Textes de Claude Code,
        // validés par Grégoire le 22 oct. 2026, retouches de Cowork comprises (consigne `CONSIGNE-LOT-2026-10-22-critere-algorithmique-coller-codes.md`).
        { k: 'code', nom: 'Code', aide: 'Ce que tu écris sur la production', precision: 'Un code d’annotation : des lettres ou des chiffres (par ex. « 3 », « S »)', groupe: 'Les codes' },
        { k: 'nomcode', nom: 'Nom du code', aide: 'Ce que le code désigne', groupe: 'Les codes' },
        { k: 'poids', nom: 'Poids', aide: 'Ce que pèse un code posé', precision: 'Un nombre plus grand que 0 ; sans poids, le code pèse 1. Il devient la pondération de son sous-critère.', groupe: 'Les codes' },
        { k: 'commentaire', nom: 'Commentaire', aide: 'Ce que l’étudiant·e lit pour ce code', precision: 'Il passe tel quel dans la rétroaction', groupe: 'Les codes' },
        { k: 'suite', nom: 'Suite', aide: 'La fin d’une partie coupée en deux par la mise en page', groupe: 'Le reste' },
        { k: 'ignorer', nom: 'À ignorer', aide: 'Un symbole, une décoration', groupe: 'Le reste' }
    ];
    var TYPE = {};
    D.TYPES.forEach(function (t) { TYPE[t.k] = t; });
    D.TYPE = TYPE;

    function propre(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

    /** Un fabricant d'identifiants de morceaux, propre à chaque document. */
    function fabrique() {
        var n = 0;
        return function (t) { n += 1; return { id: 'm' + n, t: t }; };
    }

    // ------------------------------------------------------------------
    // 1. LIRE : du presse-papiers au document disséqué
    // ------------------------------------------------------------------

    /** Éléments dont le texte n'est jamais du contenu (même liste que materiel-lecture.js). */
    var ELEMENTS_IGNORES = 'script, style, template, noscript, head, title, meta, link, object, embed, iframe';
    var BLOC = /^(P|DIV|LI|H[1-6]|UL|OL|TABLE|TR|BLOCKQUOTE|PRE)$/;

    /** Les lignes d'un HTML collé sans tableau (porté de `lignesDeCellule`, l'ébauche). */
    function lignesDuHtml(html) {
        if (!html || typeof DOMParser !== 'function') return [];
        var doc;
        try { doc = new DOMParser().parseFromString(String(html), 'text/html'); } catch (e) { return []; }
        if (!doc || !doc.body) return [];
        Array.prototype.forEach.call(doc.querySelectorAll(ELEMENTS_IGNORES), function (n) {
            if (n.parentNode) n.parentNode.removeChild(n);
        });
        var out = [], cur = '';
        function pousser() { var t = propre(cur); if (t) out.push(t); cur = ''; }
        (function marcher(n) {
            for (var ch = n.firstChild; ch; ch = ch.nextSibling) {
                if (ch.nodeType === 3) cur += ch.nodeValue;
                else if (ch.nodeType === 1) {
                    var tag = ch.tagName.toUpperCase();
                    if (tag === 'BR') { pousser(); continue; }
                    var b = BLOC.test(tag);
                    if (b) pousser();
                    marcher(ch);
                    if (b) pousser();
                }
            }
        })(doc.body);
        pousser();
        return out;
    }

    /**
     * Les rangées lues par `materielLecture` ({ rangees, avant, apres }) → un document 'table'.
     * Le texte avant et après le tableau (un titre, une note) devient une rangée d'une case sur
     * toute la largeur : il reste à l'écran, étiquetable comme le reste.
     * #1097 (27 nov. 2026) : un collage de plusieurs tableaux arrive en un seul document, leurs rangées
     * à la suite ; le texte lu entre deux tableaux (`lu.entre`) devient de même une rangée pleine largeur,
     * à sa place. Il s'étiquette comme le reste : « Section » sur un titre de partie, par exemple.
     */
    function docDuTableau(lu) {
        var nouveau = fabrique();
        var nb = lu.rangees.length;
        var largeur = lu.rangees.reduce(function (m, row) {
            return Math.max(m, row.reduce(function (s, c) { return s + Math.max(1, c.span || 1); }, 0));
        }, 1);
        function rangeeHors(t) { return [{ cs: largeur, rs: 1, lines: [nouveau(t)] }]; }
        var rows = (lu.avant || []).map(rangeeHors);
        lu.rangees.forEach(function (row, r) {
            ((lu.entre && lu.entre[r]) || []).forEach(function (t) { rows.push(rangeeHors(t)); });
            rows.push(row.map(function (cell) {
                return {
                    cs: Math.max(1, cell.span || 1),
                    rs: Math.max(1, Math.min(cell.rspan || 1, nb - r)),
                    lines: String(cell.t || '').split('\n').map(propre).filter(Boolean).map(nouveau)
                };
            }));
        });
        (lu.apres || []).forEach(function (t) { rows.push(rangeeHors(t)); });
        return { mode: 'table', rows: rows };
    }

    function docDuTexte(lignes) {
        var nouveau = fabrique();
        var ls = lignes.map(propre).filter(Boolean);
        return ls.length ? { mode: 'texte', lines: ls.map(nouveau) } : null;
    }

    /**
     * Le presse-papiers → le document disséqué, ou null s'il n'y a rien de lisible.
     * Un tableau (HTML, ou texte à tabulations) d'abord, par `materielLecture.lirePressePapiers` ;
     * sinon le texte brut, ligne par ligne (un PDF copié arrive ainsi).
     *
     * @param {{html?: string, texte?: string}} pp
     */
    D.docDepuisPressePapiers = function (pp) {
        var p = pp || {};
        var lu = window.materielLecture.lirePressePapiers({ html: p.html || '', texte: p.texte || '' });
        if (lu) return docDuTableau(lu);
        var txt = String(p.texte || '');
        if (!propre(txt) && p.html) return docDuTexte(lignesDuHtml(p.html));
        return docDuTexte(txt.split(/\r\n|\r|\n/));
    };

    /**
     * Chaque morceau, dans l'ordre de lecture, avec son texte et sa place : rangée, colonne et
     * fusions de sa case, rang dans la case (k). Dans un texte brut, la place est le seul rang.
     */
    D.morceaux = function (doc) {
        var ordre = [], texte = {}, pos = {};
        if (!doc) return { ordre: ordre, texte: texte, pos: pos };
        if (doc.mode === 'table') {
            var occ = {};
            doc.rows.forEach(function (row, r) {
                var c = 0;
                row.forEach(function (cell) {
                    while (occ[r + ',' + c]) c += 1;
                    var cs = cell.cs || 1, rs = cell.rs || 1;
                    for (var i = 0; i < rs; i++) for (var j = 0; j < cs; j++) occ[(r + i) + ',' + (c + j)] = 1;
                    cell.lines.forEach(function (L, k) {
                        ordre.push(L.id); texte[L.id] = L.t;
                        pos[L.id] = { r: r, c: c, cs: cs, rs: rs, k: k };
                    });
                    c += cs;
                });
            });
        } else {
            doc.lines.forEach(function (L, i) { ordre.push(L.id); texte[L.id] = L.t; pos[L.id] = { k: i }; });
        }
        return { ordre: ordre, texte: texte, pos: pos };
    };

    // ------------------------------------------------------------------
    // 1 bis. COUPER (lot 5) : un morceau devient deux, à la même place
    // ------------------------------------------------------------------

    /**
     * Lot 5 (`CONSIGNE-LOT-2026-10-18-dissection-5-couper.md`) : les outils de la palette qui ne sont
     * pas des étiquettes. Ils ne surlignent rien et ne comptent rien. Nom et aide : validé G. 18 oct. 13 h 48.
     */
    D.OUTILS = [
        { k: 'couper', nom: 'Couper', aide: 'Sépare une partie en deux, là où tu touches', groupe: 'Le reste', apres: 'suite' },
        // Lot 7 : nom et aide validés par Grégoire (18 oct., 16 h 44).
        { k: 'rattacher', nom: 'Rattacher', aide: 'Joint une partie à celle dont elle est la suite', groupe: 'Le reste', apres: 'couper' }
    ];
    var OUTIL = {};
    D.OUTILS.forEach(function (o) { OUTIL[o.k] = o; });
    D.OUTIL = OUTIL;

    /** L'espace la plus proche d'un point du texte (un rang entre deux caractères), ou -1 s'il n'y en a pas. */
    function espaceProche(t, decalage) {
        var meilleure = -1, ecart = Infinity;
        for (var i = 0; i < t.length; i++) {
            if (!/\s/.test(t.charAt(i))) continue;
            // L'espace i sépare les rangs i et i + 1 : y toucher, c'est un écart nul.
            var e = decalage < i ? i - decalage : (decalage > i + 1 ? decalage - (i + 1) : 0);
            if (e < ecart) { ecart = e; meilleure = i; }
        }
        return meilleure;
    }

    /** Le plus grand numéro d'identifiant du document : les parties d'une coupe prennent les suivants. */
    function dernierNumero(doc) {
        return D.morceaux(doc).ordre.reduce(function (m, id) {
            var n = /^m(\d+)$/.exec(id);
            return n ? Math.max(m, parseInt(n[1], 10)) : m;
        }, 0);
    }

    /**
     * Coupe le morceau `id` en deux, à l'espace la plus proche du rang `decalage` (0 à la longueur
     * de son texte) : jamais dans un mot. Les deux parties, sans leurs espaces de bord, prennent sa
     * place, l'une après l'autre (dans la même case d'un tableau), avec des identifiants neufs ; mises
     * bout à bout avec une espace, elles redonnent son texte. L'application ne coupe jamais d'elle-même.
     *
     * @returns {{doc: object, parties: string[]}|null} - le NOUVEAU document (l'ancien est intact) et
     *   les identifiants des deux parties ; null si le morceau n'existe pas ou n'a qu'un mot.
     */
    D.couper = function (doc, id, decalage) {
        if (!doc) return null;
        var n = dernierNumero(doc), parties = null;
        function trancher(lines) {
            var out = [];
            lines.forEach(function (L) {
                if (L.id !== id) { out.push(L); return; }
                var t = String(L.t);
                var i = espaceProche(t, Math.max(0, Math.min(t.length, Math.round(Number(decalage) || 0))));
                var a = i < 0 ? '' : t.slice(0, i).trim(), b = i < 0 ? '' : t.slice(i + 1).trim();
                if (!a || !b) { out.push(L); return; }
                parties = ['m' + (n + 1), 'm' + (n + 2)];
                out.push({ id: parties[0], t: a }, { id: parties[1], t: b });
            });
            return out;
        }
        var nouveau = doc.mode === 'table'
            ? { mode: 'table', rows: doc.rows.map(function (row) {
                return row.map(function (cell) { return { cs: cell.cs, rs: cell.rs, lines: trancher(cell.lines) }; });
            }) }
            : { mode: 'texte', lines: trancher(doc.lines) };
        return parties ? { doc: nouveau, parties: parties } : null;
    };

    /** Les étiquettes après une coupe : la première partie garde celle du morceau coupé, la seconde n'en a pas. */
    D.liensApresCoupe = function (liens, id, parties) {
        var l = Object.assign({}, liens);
        if (l[id]) l[parties[0]] = l[id];
        delete l[id];
        return l;
    };

    /**
     * Annuler une coupe : `coupe` = { doc (le document d'avant), id, type (l'étiquette d'origine, ou
     * null), parties }. Rend ce document tel quel (les deux parties recollées exactement) et les
     * étiquettes, sans celles des parties, avec celle d'origine rendue au morceau. Les coupes
     * s'annulent de la dernière à la première : le document d'avant est alors celui de la page.
     */
    D.recoller = function (liens, coupe) {
        var l = Object.assign({}, liens);
        coupe.parties.forEach(function (p) { delete l[p]; });
        if (coupe.type) l[coupe.id] = coupe.type;
        return { doc: coupe.doc, liens: l };
    };

    // ------------------------------------------------------------------
    // 1 ter. RATTACHER (lot 7) : un morceau lu comme la suite d'un autre
    // ------------------------------------------------------------------

    /*
     * Lot 7 (`CONSIGNE-LOT-2026-10-18-dissection-7-rattacher.md`), revu au lot 12
     * (`CONSIGNE-LOT-2026-10-19-dissection-12-rattacher-sans-ordre.md`) : les rattachements font des GROUPES,
     * { idMembre: idTete }, un seul niveau. La TÊTE est le premier membre dans l'ordre de lecture du document,
     * jamais l'ordre des touchers : elle porte l'étiquette et la place du groupe. Le document n'est jamais
     * touché : chaque morceau garde son texte et sa place, et le détacher le rend tel quel. L'application ne
     * crée jamais de lien d'elle-même.
     */

    /** Le rang de chaque morceau dans l'ordre de lecture. */
    function rangs(doc) {
        var rang = {};
        D.morceaux(doc).ordre.forEach(function (id, i) { rang[id] = i; });
        return rang;
    }

    /** La tête du groupe d'un morceau (lui-même s'il est seul ou tête). */
    function teteDe(rat, id) { return rat[id] != null ? rat[id] : id; }

    /** Les membres du groupe dont `tete` est la tête, elle comprise, dans l'ordre du document. */
    function membres(rat, tete, rang) {
        var m = [tete];
        Object.keys(rat).forEach(function (b) { if (rat[b] === tete && b !== tete) m.push(b); });
        return m.sort(function (x, y) { return rang[x] - rang[y]; });
    }

    /** Vrai si le morceau est dans un groupe (tête ou membre). */
    D.estRattache = function (rattachements, id) {
        var rat = rattachements || {};
        return rat[id] != null || Object.keys(rat).some(function (b) { return rat[b] === id; });
    };

    /** La tête du groupe d'un morceau, ou null s'il est seul. */
    D.teteDuGroupe = function (rattachements, id) {
        var rat = rattachements || {};
        return D.estRattache(rat, id) ? teteDe(rat, id) : null;
    };

    /**
     * Joint deux morceaux, dans l'ordre où ils sont touchés, sans que cet ordre compte : leurs groupes se
     * rejoignent, et la tête est le premier membre dans l'ordre du document. L'étiquette du groupe est celle
     * de la tête ; sans elle, celle du premier membre étiqueté, reportée sur la tête (`reportee`). Les
     * étiquettes des autres membres sont retirées (`retiree` : la première, pour la ligne d'état).
     *
     * @returns {{rattachements: object, liens: object, tete: string, retiree: string|null, reportee: string|null}|{rien: true}}
     *   les NOUVEAUX objets (les anciens sont intacts) ; `rien` si les deux sont déjà du même groupe (ou un seul).
     */
    D.joindre = function (doc, rattachements, liens, id1, id2) {
        var rat = rattachements || {}, rang = rangs(doc);
        if (!(id1 in rang) || !(id2 in rang)) return { rien: true };
        var t1 = teteDe(rat, id1), t2 = teteDe(rat, id2);
        if (t1 === t2) return { rien: true };
        var tous = membres(rat, t1, rang).concat(membres(rat, t2, rang)).sort(function (x, y) { return rang[x] - rang[y]; });
        var tete = tous[0];
        var r = Object.assign({}, rat), l = Object.assign({}, liens);
        tous.forEach(function (m) { if (m === tete) delete r[m]; else r[m] = tete; });
        // L'étiquette gardée : celle de la tête, sinon celle du premier membre étiqueté.
        var garde = TYPE[l[tete]] ? tete : (tous.filter(function (m) { return TYPE[l[m]]; })[0] || null);
        var reportee = null, retiree = null;
        if (garde && garde !== tete) { l[tete] = l[garde]; reportee = l[tete]; }
        tous.forEach(function (m) {
            if (m === tete) return;
            if (m !== garde && TYPE[l[m]] && !retiree) retiree = l[m];
            delete l[m];
        });
        return { rattachements: r, liens: l, tete: tete, retiree: retiree, reportee: reportee };
    };

    /**
     * Détache un morceau de son groupe : il redevient un morceau à part, son texte tel quel. Si c'est la
     * tête, le membre suivant (dans l'ordre du document) devient la tête et garde l'étiquette du groupe ; un
     * groupe d'un seul morceau cesse d'exister. Le morceau détaché repart sans étiquette s'il était la tête
     * (elle reste au groupe) ; un autre membre n'en avait déjà plus.
     *
     * @returns {{rattachements: object, liens: object}} les NOUVEAUX objets.
     */
    D.detacher = function (doc, rattachements, liens, id) {
        var rat = rattachements || {}, r = Object.assign({}, rat), l = Object.assign({}, liens);
        if (rat[id] != null) { delete r[id]; return { rattachements: r, liens: l }; }
        var reste = membres(rat, id, rangs(doc)).filter(function (m) { return m !== id; });
        if (!reste.length) return { rattachements: r, liens: l };
        var nouvelle = reste[0];
        reste.forEach(function (m) { if (m === nouvelle) delete r[m]; else r[m] = nouvelle; });
        if (l[id] != null) { l[nouvelle] = l[id]; delete l[id]; }
        return { rattachements: r, liens: l };
    };

    /** Après une coupe : la première partie prend la place du morceau coupé dans ses liens, comme son étiquette. */
    D.rattachementsApresCoupe = function (rattachements, id, parties) {
        var r = {};
        Object.keys(rattachements || {}).forEach(function (b) {
            var a = rattachements[b];
            r[b === id ? parties[0] : b] = a === id ? parties[0] : a;
        });
        return r;
    };

    /** Annuler une coupe défait d'abord les liens qui touchent ses deux parties (consigne du lot 7, point 6). */
    D.rattachementsSansParties = function (rattachements, parties) {
        var r = {};
        Object.keys(rattachements || {}).forEach(function (b) {
            if (parties.indexOf(b) < 0 && parties.indexOf(rattachements[b]) < 0) r[b] = rattachements[b];
        });
        return r;
    };

    /**
     * Les morceaux tels que la lecture les prend : chaque membre sort de l'ordre de lecture, et le texte de
     * la tête devient celui de tous les membres du groupe, DANS L'ORDRE DE LECTURE DU DOCUMENT (pas dans
     * celui des gestes), séparés par une espace (lot 12). Un lien dont un bout manque au document, ou dont
     * la tête est elle-même membre d'un autre groupe, est ignoré : son membre reste un morceau à part (rien
     * ne se perd). Mêmes champs que `morceaux`, plus `suites` { idTete: [idMembre…] }.
     */
    D.morceauxLus = function (doc, rattachements) {
        var M = D.morceaux(doc), rat = rattachements || {};
        var rang = {};
        M.ordre.forEach(function (id, i) { rang[id] = i; });
        var valide = {};
        Object.keys(rat).forEach(function (b) {
            var a = rat[b];
            if (b !== a && b in rang && a in rang && !(a in rat && rat[a] in rang)) valide[b] = a;
        });
        var suites = {};
        M.ordre.forEach(function (id) { if (valide[id]) (suites[valide[id]] = suites[valide[id]] || []).push(id); });
        var texte = Object.assign({}, M.texte);
        Object.keys(suites).forEach(function (a) {
            var tout = [a].concat(suites[a]).sort(function (x, y) { return rang[x] - rang[y]; });
            texte[a] = tout.map(function (b) { return M.texte[b]; }).join(' ');
        });
        return { ordre: M.ordre.filter(function (id) { return !valide[id]; }), texte: texte, pos: M.pos, suites: suites };
    };

    // ------------------------------------------------------------------
    // 1 quater. LE BROUILLON (lot 11) : la dissection en cours, telle qu'enregistrée
    // ------------------------------------------------------------------

    /*
     * Lot 11 (`CONSIGNE-LOT-2026-10-19-dissection-11-enregistrement.md`) : la dissection en cours
     * s'enregistre à chaque geste, et se reprend telle quelle. Le brouillon porte le document DÉJÀ
     * DISSÉQUÉ (jamais le HTML collé), les étiquettes, les coupes (chacune avec le document d'avant,
     * pour « Annuler la dernière coupe »), les rattachements et la saisie. Rien de l'état d'écran
     * (l'outil en main, le morceau choisi, l'erreur affichée).
     */
    D.FORMAT_BROUILLON = 'dissection-1';

    function copie(x) { return JSON.parse(JSON.stringify(x)); }
    function chaine(x) { return typeof x === 'string'; }
    function dictionnaire(o, valeurOk) {
        return !!o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).every(function (k) { return valeurOk(o[k]); });
    }
    function ligneOk(L) { return !!L && chaine(L.id) && chaine(L.t); }
    function fusionOk(n) { return n === undefined || (Number.isInteger(n) && n >= 1); }
    function docOk(d) {
        if (!d || typeof d !== 'object') return false;
        if (d.mode === 'texte') return Array.isArray(d.lines) && d.lines.every(ligneOk);
        if (d.mode !== 'table' || !Array.isArray(d.rows)) return false;
        return d.rows.every(function (row) {
            return Array.isArray(row) && row.every(function (c) {
                return !!c && fusionOk(c.cs) && fusionOk(c.rs) && Array.isArray(c.lines) && c.lines.every(ligneOk);
            });
        });
    }
    function coupeOk(c) {
        return !!c && docOk(c.doc) && chaine(c.id) && (c.type === null || chaine(c.type))
            && Array.isArray(c.parties) && c.parties.length === 2 && c.parties.every(chaine);
    }

    /**
     * Le brouillon d'une dissection en cours : un NOUVEL objet, sans référence partagée avec `etat`.
     * @param {object} etat - { doc, liens, coupes, rattachements, nomSaisi, compte, valeurs }
     */
    D.brouillon = function (etat) {
        return copie({
            format: D.FORMAT_BROUILLON,
            doc: etat.doc,
            liens: etat.liens || {},
            coupes: etat.coupes || [],
            rattachements: etat.rattachements || {},
            nomSaisi: etat.nomSaisi == null ? null : etat.nomSaisi,
            compte: etat.compte === 'niveaux' ? 'niveaux' : 'points',
            valeurs: etat.valeurs || {}
        });
    };

    /**
     * Relit un brouillon enregistré. Rend une COPIE de ce qu'il porte, ou null s'il est illisible (format
     * inconnu, champ abîmé) : l'appelant laisse alors l'accueil s'ouvrir, sans effacer le brouillon.
     */
    D.lireBrouillon = function (b) {
        if (!b || typeof b !== 'object' || b.format !== D.FORMAT_BROUILLON) return null;
        if (!docOk(b.doc) || !dictionnaire(b.liens, chaine) || !dictionnaire(b.rattachements, chaine)) return null;
        if (!Array.isArray(b.coupes) || !b.coupes.every(coupeOk)) return null;
        if (!(b.nomSaisi === null || chaine(b.nomSaisi)) || (b.compte !== 'points' && b.compte !== 'niveaux')) return null;
        if (!dictionnaire(b.valeurs, function (v) { return dictionnaire(v, chaine); })) return null;
        return copie({ doc: b.doc, liens: b.liens, coupes: b.coupes, rattachements: b.rattachements, nomSaisi: b.nomSaisi, compte: b.compte, valeurs: b.valeurs });
    };

    // ------------------------------------------------------------------
    // 2. COMPRENDRE : des étiquettes à la grille que l'application en tire
    // ------------------------------------------------------------------

    function nombres(t) {
        var m = String(t).match(/\d+(?:[.,]\d+)?/g);
        return m ? m.map(function (x) { return parseFloat(x.replace(',', '.')); }) : [];
    }
    D.nombres = nombres;

    function intervalle(nn) { return [Math.min.apply(null, nn), Math.max.apply(null, nn)]; }

    /**
     * #1109 (Grégoire, 9 déc. 2026, 18 h 14, et 10 déc., 7 h 32) — UNE PARTIE QUI SE MULTIPLIE : « 23 points X 2 = / 46 ».
     * La pondération est le dernier nombre (46) ; les points de ses niveaux, écrits sur 23, se multiplient par le facteur
     * (18-23 → 36-46), pour que la note égale celle du « × 2 » de la grille d'origine (banc `materiel-1109-*`). Aucun
     * multiplicateur n'entre dans la grille : elle ne porte que des points et une pondération, comme les autres.
     * `null` si la ligne n'écrit pas « × facteur = total », ou si la base écrite ne donne pas ce total.
     */
    function multiplication(t) {
        var m = String(t).match(/(?:(\d+(?:[.,]\d+)?)\s*(?:points?|pts?\.?)?\s*)?[x×*]\s*(\d+(?:[.,]\d+)?)\s*=\s*\/?\s*(\d+(?:[.,]\d+)?)/i);
        if (!m) return null;
        var n = function (v) { return v == null ? null : parseFloat(v.replace(',', '.')); };
        var base = n(m[1]), facteur = n(m[2]), total = n(m[3]);
        if (!(facteur > 0) || !(total > 0)) return null;
        if (base != null && Math.abs(base * facteur - total) > 1e-9) return null;
        return { base: base, facteur: facteur, ponderation: total };
    }
    D.multiplication = multiplication;

    /**
     * #1109 : une pondération qui se multiplie, rangée sous son critère. Après « / 23 », « X 2 = / 46 » la complète si
     * 23 × 2 = 46 ; sinon, ou si le critère a déjà son facteur, c'est une seconde pondération (la raison du lot 5).
     */
    function lireMultiplication(x, cr, id, tx, t, mu) {
        var complete = cr.pond == null || mu.base != null || Math.abs(cr.pond * mu.facteur - mu.ponderation) < 1e-9;
        if (cr.facteur != null || !complete) {
            sansPlace(x, id, tx, t, 'son critère a déjà une pondération (' + formaterNombre(cr.pond) + ') ; une ligne de total prend l’étiquette « Total »');
            return;
        }
        cr.pond = mu.ponderation;
        cr.facteur = mu.facteur;
    }

    /** #1109 : des points multipliés, écrits comme `avecUnite` les écrit (« 36-46 », « 0 point »). */
    function pointsEcrits(p) {
        return p[0] === p[1] ? formaterNombre(p[0]) : formaterNombre(p[0]) + '-' + formaterNombre(p[1]);
    }

    /** #1109 : chaque critère qui se multiplie reçoit ses points multipliés (niveaux et réponses) ; ses réponses, leurs clés. */
    function multiplierLesPoints(R) {
        R.criteres.forEach(function (c) {
            if (!(c.facteur > 0)) return;
            var f = function (p) { return [p[0] * c.facteur, p[1] * c.facteur]; };
            Object.keys(c.niv).forEach(function (k) { c.niv[k].pts = c.niv[k].pts.map(f); });
            c.reponses.forEach(function (r) { r.pts = r.pts.map(f); if (r.ecrits.length) r.ecrits = [pointsEcrits(intervalle([].concat.apply([], r.pts)))]; });
        });
    }

    // ------------------------------------------------------------------
    // #1098 — UNE LIGNE DE CALCUL DE LA LANGUE (décision de Grégoire, 9 déc. 2026, 18 h 16) : collée, elle est PROPOSÉE
    // comme critère algorithmique, avec les nombres lus ; rien n'est créé sans le geste de l'enseignant·e, qui accepte
    // (l'étiquette « Calcul de la langue ») ou la laisse de côté (« À ignorer », que toute autre étiquette remplace).
    // ------------------------------------------------------------------

    var MOT_ERREUR = /\b(?:erreurs?|fautes?)\b/i;
    var MOT_MOTS = /\bmots?\b/i;
    // Une FORME de calcul, pas une phrase : des blancs à remplir (« ___ »), ou erreurs et mots joints par une division.
    // « moins de 5 erreurs par 100 mots » (un descripteur, essai R.2b de l'étape 5b) n'en est pas une.
    var BLANCS = /_{2,}|…{2,}|\.{4,}/;
    var DIVISION = /\b(?:erreurs?|fautes?)\b[^/÷]{0,20}[/÷][^/÷]{0,25}\bmots?\b/i;

    function nombreLu(m) { return m ? parseFloat(m[1].replace(',', '.')) : null; }

    /**
     * Ce qu'une ligne de calcul de la langue dit, ou `null` si ce n'en est pas une : `facteur`, le nombre qui suit un
     * « × » (« (erreurs ÷ mots) × 100 » : 100), et `ponderation`, celui qui suit un « / » ou « sur » (« / 10 », « sur 10 ») ;
     * `null` quand la ligne n'en écrit pas. Rien n'est inventé : un nombre absent reste absent.
     */
    D.ligneDeLangue = function (t) {
        var s = propre(t);
        if (!s || s.length > 300 || !MOT_ERREUR.test(s) || !MOT_MOTS.test(s)) return null;
        if (!BLANCS.test(s) && !DIVISION.test(s)) return null;
        var facteur = nombreLu(s.match(/[×x*]\s*(\d+(?:[.,]\d+)?)/i));
        var ponderation = nombreLu(s.match(/(?:\/|\bsur)\s*(\d+(?:[.,]\d+)?)/i));
        return { facteur: facteur > 0 ? facteur : null, ponderation: ponderation > 0 ? ponderation : null };
    };

    /**
     * Les lignes de calcul de la langue à PROPOSER : les parties lues (rattachements compris) qui n'ont encore AUCUNE
     * étiquette. Une partie acceptée, laissée de côté ou étiquetée autrement n'est plus proposée.
     * @returns {Array<{id: string, t: string, lu: {facteur: ?number, ponderation: ?number}}>}
     */
    D.propositionsLangue = function (doc, liens, rattachements) {
        if (!doc) return [];
        var M = D.morceauxLus(doc, rattachements);
        liens = liens || {};
        return M.ordre.filter(function (id) { return !TYPE[liens[id]]; }).map(function (id) {
            var lu = D.ligneDeLangue(M.texte[id]);
            return lu ? { id: id, t: M.texte[id], lu: lu } : null;
        }).filter(Boolean);
    };

    /** Le nom du critère : ce qui précède le deux-points (« Langue : … »), s'il ne nomme pas une donnée ; sinon « Langue » (validé G. 10 déc. 2026). */
    function nomDeLangue(t) {
        var m = propre(t).match(/^([^:;(]{1,40}?)\s*[:(]/);
        return m && !/erreur|faute|\bmots?\b|nombre|_/i.test(m[1]) ? m[1] : 'Langue';
    }
    D.nomDeLangue = nomDeLangue;

    // La lecture tient son état dans un contexte `x` : R (la grille comprise), table (bool), pos
    // (places des morceaux), nivIdx { colonne: rang du niveau }, avecNiveaux, section et enCours
    // (où l'on en est), parRangee { rangée: critère }, suite (ce qu'une « Suite » complète).

    /**
     * Un morceau étiqueté sans place. Lot de la dissection sur l'iPad (12 nov. 2026) : il garde son identifiant et, dans
     * un tableau, sa rangée (`r`, sinon `null`) : l'aide pas à pas (`D.aide`) pointe le morceau sans relire la grille.
     */
    function sansPlace(x, id, tx, t, raison) {
        x.R.sansPlace.push({ t: tx, type: t, raison: raison, id: id, r: x.table && x.pos[id] ? x.pos[id].r : null });
    }

    /** Les niveaux nommés : par colonne dans un tableau, par ordre d'apparition dans un texte. */
    function lireNiveaux(x, ordre, texte, typeDe) {
        var colNiv = {};
        ordre.forEach(function (id) {
            if (typeDe(id) !== 'niveau') return;
            var nom = texte[id];
            if (x.table) { var p = x.pos[id]; for (var c = p.c; c < p.c + p.cs; c++) if (!(c in colNiv)) colNiv[c] = nom; }
            else if (x.R.niveaux.indexOf(nom) < 0) x.R.niveaux.push(nom);
        });
        if (x.table) Object.keys(colNiv).map(Number).sort(function (a, b) { return a - b; }).forEach(function (c, i) { x.nivIdx[c] = i; x.R.niveaux.push(colNiv[c]); });
        x.avecNiveaux = x.R.niveaux.length > 0;
    }

    function idxNiveau(x, p) { for (var c = p.c; c < p.c + p.cs; c++) if (c in x.nivIdx) return x.nivIdx[c]; return null; }

    function nouveauCritere(x, nom, auto) {
        // `tranche` : le rang du « Sous-total » qui fermera ce critère (celui qui n'est pas encore lu).
        var c = { nom: nom, auto: !!auto, section: x.section, tranche: x.R.sousTotaux.length, desc: [], sous: [], pond: null, niv: {}, reponses: [], nDesc: 0, dernierNiv: null };
        x.R.criteres.push(c); x.enCours = c; return c;
    }

    /** Le critère d'un morceau : celui de sa rangée dans un tableau, sinon le dernier ouvert. */
    function cible(x, id) { if (x.table && x.parRangee[x.pos[id].r]) return x.parRangee[x.pos[id].r]; return x.enCours; }

    // `ecrits` : les points tels que l'enseignant les a écrits (« 3-4 », « 2 points ») ; `pts`, leurs nombres.
    function caseDe(cr, i) { if (!cr.niv[i]) cr.niv[i] = { desc: [], pts: [], ecrits: [] }; return cr.niv[i]; }

    /** Un texte rangé dans un tableau de textes ; une « Suite » le complètera. */
    function ranger(x, arr, tx) { arr.push(tx); var k = arr.length - 1; x.suite = function (s) { arr[k] += ' ' + s; }; }

    /** #1106 — Le total visé, lu de tous les « Total » étiquetés (voir `LIRE_CADRE.total`) ; `null` sans nombre. */
    function totalVise(totaux) {
        if (!totaux.length) return null;
        var dernier = totaux[totaux.length - 1];
        if (totaux.length === 1) return dernier;
        var avant = totaux.slice(0, -1).reduce(function (a, b) { return a + b; }, 0);
        return Math.abs(avant - dernier) < 1e-9 ? dernier : avant + dernier;
    }

    /** Les étiquettes qui n'ont pas besoin d'un critère. */
    var LIRE_CADRE = {
        titre: function (x, id, tx) { ranger(x, x.R.titre, tx); },
        section: function (x, id, tx) { var sec = { nom: tx }; x.section = sec; x.enCours = null; x.suite = function (s) { sec.nom += ' ' + s; }; },
        // #1106 — plusieurs « Total » : des sous-totaux qui s'additionnent (« / 70 », puis « / 30 » →
        // 100), sauf si le dernier vaut la somme des autres (le total général, « / 100 », garde 100).
        // Avant, seul le dernier comptait : « ton total : 30 : écart » sur une grille juste.
        total: function (x, id, tx) {
            x.R.total = tx; var n = nombres(tx);
            if (n.length) x.R.totaux.push(n[n.length - 1]);
            x.R.totalNb = totalVise(x.R.totaux);
        },
        // #1277 (Grégoire, 8 déc. 2026, 12 h 00) — UNE CONVERSION N'EST PAS UN TOTAL. « Résultat sur 80 » dit sur quelle
        // base montrer la note ; elle n'entre jamais dans `R.totaux` (la règle #1106 ne l'additionne pas) et ne change pas
        // la note, qui reste en points. Sa base est le dernier nombre écrit ; sans nombre, elle n'a pas de place.
        conversion: function (x, id, tx) {
            var n = nombres(tx);
            if (!n.length || !(n[n.length - 1] > 0)) { sansPlace(x, id, tx, 'conversion', 'aucun nombre'); return; }
            x.R.conversion = { t: tx, id: id, sur: n[n.length - 1] };
            x.enCours = null;
        },
        // Lot « étiquette Sous-total » (13 nov. 2026) : un « Sous-total » ferme la TRANCHE des critères lus depuis le
        // « Sous-total » précédent (ou depuis le début), pas depuis la « Section » : une section peut tenir deux
        // tableaux et deux sous-totaux. Il ferme aussi le critère en cours : ce qui suit n'est plus à lui. Il n'entre
        // pas dans `R.totaux` : la règle #1106 ne lit que les « Total », comme avant.
        soustotal: function (x, id, tx) {
            var n = nombres(tx);
            if (!n.length) { sansPlace(x, id, tx, 'soustotal', 'aucun nombre'); return; }
            x.R.sousTotaux.push({ t: tx, id: id, ecrit: n[n.length - 1], somme: 0, ok: null });
            x.enCours = null;
        },
        // #1098 : la ligne acceptée ouvre un critère à elle ; une « Pondération » de sa rangée (ou qui la suit) s'y range.
        langue: function (x, id, tx) {
            var lu = D.ligneDeLangue(tx) || { facteur: null, ponderation: null };
            var nc = nouveauCritere(x, nomDeLangue(tx), false);
            nc.langue = { t: tx, facteur: lu.facteur };
            if (lu.ponderation != null) nc.pond = lu.ponderation;
            if (x.table) for (var i = 0; i < x.pos[id].rs; i++) x.parRangee[x.pos[id].r + i] = nc;
        },
        critere: function (x, id, tx) {
            var nc = nouveauCritere(x, tx, false);
            if (x.table) for (var i = 0; i < x.pos[id].rs; i++) x.parRangee[x.pos[id].r + i] = nc;
            x.suite = function (s) { nc.nom += ' ' + s; };
        },
        description: function (x, id, tx) {
            var cd = x.R.criteres.length ? cible(x, id) : null;
            ranger(x, cd ? cd.desc : x.R.description, tx);
        }
    };

    function lireDescripteur(x, cr, id, tx, t) {
        if (!x.avecNiveaux) {
            var rep = { desc: tx, pts: [], ecrits: [], r: x.table ? x.pos[id].r : null };
            cr.reponses.push(rep); x.suite = function (s) { rep.desc += ' ' + s; };
            return;
        }
        var ni;
        if (x.table) ni = idxNiveau(x, x.pos[id]); else { ni = cr.nDesc < x.R.niveaux.length ? cr.nDesc : null; cr.nDesc += 1; }
        if (ni == null) { sansPlace(x, id, tx, t, x.table ? 'aucun niveau nommé dans sa colonne' : 'plus de réponses que de niveaux'); return; }
        cr.dernierNiv = ni;
        ranger(x, caseDe(cr, ni).desc, tx);
    }

    /** La réponse à qui vont des points : celle de leur rangée, sinon la première encore sans points. */
    function reponsePourPoints(x, cr, id) {
        var q;
        if (x.table) for (q = cr.reponses.length - 1; q >= 0; q--) if (cr.reponses[q].r === x.pos[id].r) return cr.reponses[q];
        for (q = 0; q < cr.reponses.length; q++) if (!cr.reponses[q].pts.length) return cr.reponses[q];
        return null;
    }

    function lirePoints(x, cr, id, tx, t) {
        var nn = nombres(tx);
        if (!nn.length) { sansPlace(x, id, tx, t, 'aucun nombre'); return; }
        var dest = null;
        if (x.avecNiveaux) {
            var ip = x.table ? idxNiveau(x, x.pos[id]) : null;
            if (ip == null) ip = cr.dernierNiv;
            if (ip != null) dest = caseDe(cr, ip);
        } else dest = reponsePourPoints(x, cr, id);
        if (!dest) { sansPlace(x, id, tx, t, 'aucune réponse pour ces points'); return; }
        dest.pts.push(intervalle(nn));
        dest.ecrits.push(tx);
    }

    /** Les étiquettes qui se rangent sous un critère. */
    var LIRE_SOUS_CRITERE = {
        souscritere: function (x, cr, id, tx) { ranger(x, cr.sous, tx.replace(/^[·•\-–]\s*/, '')); },
        ponderation: function (x, cr, id, tx, t) {
            var np = nombres(tx);
            if (!np.length) { sansPlace(x, id, tx, t, 'aucun nombre'); return; }
            // #1109 : « 23 points X 2 = / 46 », ou « X 2 = / 46 » après « / 23 » : la pondération écrite au bout, et le facteur.
            var mu = multiplication(tx);
            if (mu && !cr.auto) { lireMultiplication(x, cr, id, tx, t, mu); return; }
            if (cr.auto && cr.reponses.length) { cr.reponses[cr.reponses.length - 1].pondApres = np[np.length - 1]; return; }
            // Lot 5 : une seconde Pondération (celle d'une ligne de total, après le dernier critère) ne
            // remplace plus en silence celle du critère. Texte validé G. 18 oct. 13 h 48.
            if (cr.pond != null) { sansPlace(x, id, tx, t, 'son critère a déjà une pondération (' + formaterNombre(cr.pond) + ') ; une ligne de total prend l’étiquette « Total »'); return; }
            cr.pond = np[np.length - 1];
        },
        descripteur: lireDescripteur,
        points: lirePoints
    };

    /**
     * C1 du lot 5 (verdict du 18 oct., 13 h 36) : dans un tableau, une Pondération ne se range que sous
     * le critère de SA rangée (rangées fusionnées comprises) : celle d'une ligne de total ne devient plus
     * en silence le poids du critère d'au-dessus. Inchangés : le texte brut (l'ordre fait foi) et les
     * critères à nommer (`pondApres`, sans rangée à eux).
     */
    function ciblePonderation(x, id) {
        var cr = cible(x, id);
        if (!x.table || x.parRangee[x.pos[id].r] || (cr && cr.auto && cr.reponses.length)) return cr;
        return null;
    }

    /**
     * Lot 5 : la raison d'un morceau sans critère ; pour une Pondération, l'indice de la ligne de total.
     * « aucun critère avant lui ; une ligne de total… » : validé G. 18 oct. 13 h 48. « aucun critère dans sa
     * rangée ; une ligne de total prend l'étiquette « Total » » (texte de Cowork, verdict du lot 5, 13 h 36) :
     * validé G. 18 oct. 13 h 48 (le texte K13 de sa page, accepté tel quel).
     */
    function raisonSansCritere(x, t) {
        if (t !== 'ponderation') return 'aucun critère avant lui';
        return (x.table ? 'aucun critère dans sa rangée' : 'aucun critère avant lui') + ' ; une ligne de total prend l’étiquette « Total »';
    }

    // ------------------------------------------------------------------
    // Étape 5 du critère algorithmique (22 oct. 2026) : une LISTE DE CODES, rangée à part (`R.codes`).
    // Un « Code » ouvre une entrée ; son nom, son poids et son commentaire la rejoignent : celle de leur
    // rangée dans un tableau, sinon la dernière ouverte (le même principe que les critères).
    // ------------------------------------------------------------------

    function nouveauCode(x, id, tx) {
        var e = { code: tx, nom: [], poids: null, poidsNegatif: false, commentaire: [] };
        x.R.codes.push(e);
        x.codeEnCours = e;
        if (x.table) x.codeParRangee[x.pos[id].r] = e;
        x.suite = null;   // un code est un identifiant : une « Suite » ne le continue pas
        return e;
    }

    function codeDe(x, id) {
        if (x.table) return x.codeParRangee[x.pos[id].r] || null;
        return x.codeEnCours;
    }

    var LIRE_CODE = {
        nomcode: function (x, e, id, tx) { ranger(x, e.nom, tx); },
        commentaire: function (x, e, id, tx) { ranger(x, e.commentaire, tx); },
        poids: function (x, e, id, tx, t) {
            var n = nombres(tx);
            if (!n.length) { sansPlace(x, id, tx, t, 'aucun nombre'); return; }
            if (e.poids != null) { sansPlace(x, id, tx, t, 'son code a déjà un poids (' + formaterNombre(e.poids) + ')'); return; }
            e.poids = n[0];
            e.poidsNegatif = /[-−]\s*\d/.test(tx);
        }
    };

    /** Un morceau du groupe « Les codes » : « Code » ouvre une entrée ; les autres rejoignent la leur. */
    function lireMorceauDeCode(x, id, t, tx) {
        if (t === 'code') { nouveauCode(x, id, tx); return; }
        var e = codeDe(x, id);
        if (!e) { sansPlace(x, id, tx, t, x.table ? 'aucun code dans sa rangée' : 'aucun code avant lui'); return; }
        LIRE_CODE[t](x, e, id, tx, t);
    }

    function lireMorceau(x, id, t, tx) {
        if (t === 'ignorer' || t === 'niveau') return;
        if (t === 'suite') { if (x.suite) x.suite(tx); else sansPlace(x, id, tx, t, 'aucune partie à compléter avant elle'); return; }
        // Lot 2a (trouvaille 1 du lot 1, tranchée par Cowork) : une « Suite » complète le dernier TEXTE
        // lu ; des points, une pondération et un poids sont des nombres, pas du texte à continuer.
        if (['points', 'ponderation', 'poids'].indexOf(t) < 0) x.suite = null;
        if (t === 'code' || LIRE_CODE[t]) { lireMorceauDeCode(x, id, t, tx); return; }
        if (LIRE_CADRE[t]) { LIRE_CADRE[t](x, id, tx); return; }
        var cr = t === 'ponderation' ? ciblePonderation(x, id) : cible(x, id);
        // Une réponse sans critère, quand aucun niveau n'est nommé : un critère « à nommer ».
        if (t === 'descripteur' && !cr && !x.avecNiveaux) cr = nouveauCritere(x, null, true);
        if (!cr) { sansPlace(x, id, tx, t, raisonSansCritere(x, t)); return; }
        LIRE_SOUS_CRITERE[t](x, cr, id, tx, t);
    }

    /** Des réponses sans critère nommé : un nouveau critère commence quand les points remontent (3, 2, 1, 0 puis 1, 0,5, 0). */
    function couperSansNom(criteres) {
        var final = [];
        criteres.forEach(function (c) {
            if (!c.auto) { final.push(c); return; }
            var groupe = null, prec = null;
            c.reponses.forEach(function (rep) {
                var mx = rep.pts.length ? Math.max.apply(null, rep.pts.map(function (p) { return p[1]; })) : null;
                if (!groupe || (mx != null && prec != null && mx >= prec)) {
                    groupe = { nom: null, auto: true, section: c.section, tranche: c.tranche, desc: [], sous: [], pond: null, niv: {}, reponses: [] };
                    final.push(groupe); prec = null;
                }
                groupe.reponses.push(rep);
                if (rep.pondApres != null) groupe.pond = rep.pondApres;
                if (mx != null) prec = mx;
            });
        });
        return final;
    }

    /** Le numéro d'un critère à nommer ; la pondération tirée des points, quand aucune n'est écrite. */
    function numeroterEtDeduire(R) {
        var na = 0;
        R.criteres.forEach(function (c) {
            if (c.auto) { na += 1; c.numero = na; }
            var mx = null;
            Object.keys(c.niv).forEach(function (k) { c.niv[k].pts.forEach(function (p) { mx = mx == null ? p[1] : Math.max(mx, p[1]); }); });
            c.reponses.forEach(function (r) { r.pts.forEach(function (p) { mx = mx == null ? p[1] : Math.max(mx, p[1]); }); });
            c.pondDeduite = c.pond == null ? mx : null;
        });
        R.aNommer = na;
    }

    /**
     * Lot « étiquette Sous-total » (13 nov. 2026) : chaque tranche reçoit la somme des pondérations de ses critères
     * (lues, ou tirées des points) et son verdict. `ok` reste `null` quand aucun de ses critères n'a de poids : rien
     * à comparer, comme `totalOk` dans `D.bilan`. Les critères lus après le dernier « Sous-total » n'ont pas de tranche.
     */
    function fermerTranches(R) {
        var pese = {};
        R.criteres.forEach(function (c) {
            var st = R.sousTotaux[c.tranche], p = c.pond != null ? c.pond : c.pondDeduite;
            if (!st || p == null) return;
            st.somme += p; pese[c.tranche] = true;
        });
        R.sousTotaux.forEach(function (st, i) { st.ok = pese[i] ? Math.abs(st.somme - st.ecrit) < 1e-9 : null; });
    }

    /**
     * La grille comprise. Dans un tableau, c'est la PLACE d'un morceau qui dit à quel critère et
     * à quel niveau il appartient (la rangée d'un critère, la colonne d'un niveau) ; dans un
     * texte brut, c'est son ORDRE.
     *
     * Lot 7 : un morceau rattaché ne se lit pas à part ; son texte complète celui de la tête de son groupe
     * (`morceauxLus`, lot 12), et l'étiquette de la tête vaut pour le texte entier.
     *
     * @param {object} doc - le document disséqué
     * @param {Object<string, string>} liens - { idDuMorceau: type }
     * @param {Object<string, string>} [rattachements] - lot 7 : { idMembre: idTete } (lot 12)
     * @returns {object} R : titre, description, criteres, niveaux, total, totalNb, sousTotaux [{ t, id, ecrit, somme, ok }], sansEtiquette,
     *   sansPlace [{ t, type, raison }], nb { type: compte }, aNommer, avecNiveaux, aPoints
     */
    D.comprendre = function (doc, liens, rattachements) {
        var M = D.morceauxLus(doc, rattachements);
        liens = liens || {};
        function typeDe(id) { var t = liens[id]; return TYPE[t] ? t : null; }
        var R = { titre: [], description: [], criteres: [], niveaux: [], codes: [], total: null, totalNb: null, totaux: [], sousTotaux: [], conversion: null, sansEtiquette: 0, sansPlace: [], nb: {} };
        var x = { R: R, table: !!doc && doc.mode === 'table', pos: M.pos, nivIdx: {}, avecNiveaux: false, section: null, enCours: null, parRangee: {}, suite: null,
            codeEnCours: null, codeParRangee: {} };
        lireNiveaux(x, M.ordre, M.texte, typeDe);
        M.ordre.forEach(function (id) {
            var t = typeDe(id);
            if (!t) { R.sansEtiquette += 1; return; }
            R.nb[t] = (R.nb[t] || 0) + 1;
            lireMorceau(x, id, t, M.texte[id]);
        });
        R.criteres = couperSansNom(R.criteres);
        multiplierLesPoints(R);
        numeroterEtDeduire(R);
        fermerTranches(R);
        R.avecNiveaux = x.avecNiveaux;
        // Lot 5 : sans niveaux, des pondérations suffisent à une grille en points : chaque critère est noté
        // sur sa pondération, telle qu'écrite (aucune conversion). Lot 9 : il suffit qu'UN critère en ait une ;
        // ceux qui n'en ont pas sont à compléter ensuite (`creation`, `aCompleter`).
        var pondsLues = !R.avecNiveaux && R.criteres.some(function (c) { return c.pond != null; });
        R.aPoints = (R.nb.points || 0) > 0 || pondsLues;
        return R;
    };

    /**
     * Le total visé d'un bilan. #1106 — plusieurs « Total » restent ambigus (sous-totaux, total courant, total répété) :
     * quand la somme des pondérations tombe sur le dernier, c'est lui le total visé.
     * Lot « étiquette Sous-total » (13 nov. 2026) : les « Sous-total » ne s'additionnent jamais aux « Total ». Le total
     * visé est le « Total » étiqueté ; sans lui, la somme des sous-totaux. Sans « Sous-total », rien ne change.
     * Relecture de la fusion (13 nov. 2026, soir) : cette somme n'est un total que si les sous-totaux couvrent TOUS les
     * critères qui pèsent. Un critère lu après le dernier « Sous-total » (une partie sans sous-total, ou des sous-totaux
     * qu'on étiquette un à un) et la pastille disait « ton total : 18 : écart » à qui n'avait étiqueté aucun total.
     */
    function horsTranche(R) {
        return R.criteres.some(function (c) { return !R.sousTotaux[c.tranche] && (c.pond != null || c.pondDeduite != null); });
    }
    function totalDuBilan(R, somme, aDesPoids) {
        var totaux = R.totaux || [], sousTotaux = R.sousTotaux || [];
        if (aDesPoids && totaux.length > 1 && Math.abs(somme - totaux[totaux.length - 1]) < 1e-9) return totaux[totaux.length - 1];
        if (R.totalNb == null && sousTotaux.length && !horsTranche(R)) return sousTotaux.reduce(function (a, st) { return a + st.ecrit; }, 0);
        return R.totalNb;
    }

    /**
     * Le bilan d'une grille comprise : la somme des pondérations (lues, ou tirées des points),
     * le total visé, et la logique lue — 'deux' (niveaux nommés ET points), 'points', 'niveaux',
     * ou null. L'application dit laquelle elle lit ; elle ne convertit jamais l'une en l'autre.
     */
    D.bilan = function (R) {
        var somme = 0, aDesPoids = false;
        R.criteres.forEach(function (c) {
            var p = c.pond != null ? c.pond : c.pondDeduite;
            if (p != null) { somme += p; aDesPoids = true; }
        });
        var logique = R.avecNiveaux && R.aPoints ? 'deux' : (R.aPoints ? 'points' : (R.avecNiveaux ? 'niveaux' : null));
        var totalNb = totalDuBilan(R, somme, aDesPoids), sousTotaux = R.sousTotaux || [];
        return {
            somme: somme,
            aDesPoids: aDesPoids,
            total: totalNb,
            jusqua: totalNb != null ? totalNb : (aDesPoids ? somme : null),
            totalOk: aDesPoids && totalNb != null ? Math.abs(somme - totalNb) < 1e-9 : null,
            logique: logique,
            sousTotaux: sousTotaux
        };
    };

    // ------------------------------------------------------------------
    // 3. CRÉER (lot 2a) : de la grille comprise au modèle de `materielAssistant.construire`
    // ------------------------------------------------------------------

    /** Au plus 20 réponses par critère : `parNiveau` n'en voyage pas plus (`maxCles`, `partage-schemas.js`). */
    D.MAX_REPONSES = 20;
    D.MAX_REPONSE = 5000;

    function paire(valeur, etatV) { return { valeur: valeur, etat: etatV }; }

    /** « Section – Critère », la section à la casse de la règle 8.16 ; un critère à nommer, « Critère N ». */
    function nomDuCritere(c) {
        var nom = c.nom != null ? c.nom : 'Critère ' + c.numero;
        return c.section ? window.materielLecture.casseDePartie(c.section.nom) + ' – ' + nom : nom;
    }

    /**
     * Le texte d'un niveau : son ou ses descripteurs, puis, sur une ligne à part, ses points tels qu'écrits.
     * #1125 : la ligne des points ne vaut plus qu'EN NIVEAUX (les descripteurs vont dans l'échelle) ; en
     * points, elle est remplacée par les points de la tranche (`pointsDuNiveau`).
     */
    function texteDuNiveau(cell, avecPoints) {
        if (!cell) return '';
        var lignes = [];
        if (cell.desc.length) lignes.push(cell.desc.join(' '));
        if (avecPoints && cell.ecrits.length) lignes.push(cell.ecrits.join(' '));
        return lignes.join('\n');
    }

    /**
     * #1125 (22 oct. 2026) : les points d'un niveau, `[min, max]`, tous ses morceaux « Points » réunis
     * (« 11-12-13 » : de 11 à 13) ; `null` sans morceau « Points » (une tranche « à compléter »).
     */
    function pointsDuNiveau(cell) {
        if (!cell || !cell.pts.length) return null;
        return [Math.min.apply(null, cell.pts.map(function (p) { return p[0]; })), Math.max.apply(null, cell.pts.map(function (p) { return p[1]; }))];
    }

    /**
     * C1 (verdict du 18 oct.) : des points écrits en nombre seul prennent l'unité, au singulier sous 2
     * (« 0 point », « 0,5 point », « 2 points »). Une clé « 0 » ou « 1 » est un INDICE pour JavaScript
     * (et pour `JSON.parse`) : elle passerait avant les autres, et l'ordre de l'enseignant serait perdu
     * dans l'objet même. Les autres écritures (« 3-4 », « /2 », « 2 points ») restent telles quelles.
     */
    function avecUnite(ecrit) {
        if (!/^\d+(?:[.,]\d+)?$/.test(ecrit)) return ecrit;
        return ecrit + (parseFloat(ecrit.replace(',', '.')) < 2 ? ' point' : ' points');
    }

    /**
     * Sans niveaux, une clé par réponse : ses points tels qu'écrits, avec leur unité s'ils ne sont
     * qu'un nombre (C1) ; « Réponse N » sans points ; deux clés identiques se distinguent par « (2) ».
     * Clés de Claude Code, validé G. 18 oct.
     */
    function clesDesReponses(reponses) {
        var prises = {};
        return reponses.map(function (r, k) {
            var base = r.ecrits.length ? avecUnite(r.ecrits.join(' ')) : 'Réponse ' + (k + 1);
            var libre = base;
            for (var n = 2; prises[libre]; n++) libre = base + ' (' + n + ')';
            prises[libre] = true;
            return { cle: libre, texte: r.desc };
        });
    }

    /**
     * Lot 2b : la clé de chaque niveau lu, à laquelle se rattache ce que l'enseignant saisit pour lui :
     * son nom, et son rang parmi les niveaux du même nom (un nom ne contient jamais de saut de ligne).
     * Une saisie suit ainsi SON niveau quand un autre s'ajoute ou se retire avant lui.
     */
    D.clesNiveaux = function (R) {
        var vus = {};
        return R.niveaux.map(function (n) { vus[n] = (vus[n] || 0) + 1; return n + '\n' + vus[n]; });
    };

    /**
     * Lot 2b : la grille se crée-t-elle EN NIVEAUX ? Seulement en niveaux, oui ; « les deux », si
     * l'enseignant l'a choisi (des points par défaut, décision de Grégoire, 18 oct., 7 h 31).
     * @param {object} R - la grille comprise
     * @param {{compte?: string}} [saisie] - `compte` : 'points' (défaut) ou 'niveaux'
     */
    D.enNiveaux = function (R, saisie) {
        var logique = D.bilan(R).logique;
        return logique === 'niveaux' || (logique === 'deux' && !!saisie && saisie.compte === 'niveaux');
    };

    function saisi(v) { var s = String(v == null ? '' : v).trim(); return paire(s, window.materielAssistant.etatSaisi(s)); }

    /**
     * La grille comprise → le modèle que `materielAssistant.construire` sait écrire. Rien d'inventé.
     *
     * EN POINTS (lot 2a) : ni échelle, ni cartouche. Avec des niveaux nommés, chaque niveau garde son
     * nom (les plages restent vides : elles ne servent pas en points), et chaque critère, ses points
     * par niveau en `pointsParCase` (#1125) ; sans niveaux, chaque critère porte ses réponses en `parCle`.
     *
     * EN NIVEAUX (lot 2b, `enNiveaux`) : chaque niveau, son nom tel qu'étiqueté, un code tiré de son nom
     * (`materielLecture.coder`, corrigeable ensuite dans Échelles), puis la plage et la note retenue
     * SAISIES, telles quelles (vides si rien n'est saisi). Nature « descripteurs » : ni cartouche ni
     * rétroaction. La pondération : écrite, sinon tirée des points, sinon, si aucun critère n'en a, les
     * parts égales de `materielLecture.partsEgales` (la règle de la 1.203). Mesuré le 18 oct. : la note
     * d'une grille en niveaux rapporte les pondérations à leur somme (`calculerNote`,
     * `evaluation-calcul.js`) ; elles se reprennent donc telles quelles, sans conversion.
     *
     * @param {object} R - la grille comprise
     * @param {string} [nom] - C3 : le champ « Nom de ta grille », une fois modifié ; sinon le Titre étiqueté
     * @param {{compte?: string, valeurs?: Object<string, {min?: string, max?: string, note?: string}>}} [saisie]
     *   - lot 2b : le choix, et ce qui est saisi pour chaque niveau, par sa clé (`clesNiveaux`)
     */
    D.modele = function (R, nom, saisie) {
        var titre = nom != null ? String(nom).trim() : D.nomPropose(R);
        var desc = R.description.join('\n');
        var enNiveaux = D.enNiveaux(R, saisie);
        var valeurs = (saisie && saisie.valeurs) || {};
        var cles = D.clesNiveaux(R);
        var niveaux = !R.avecNiveaux ? [] : R.niveaux.map(function (n, i) {
            if (!enNiveaux) return { titre: paire(n, 'repris'), min: paire('', 'vide'), max: paire('', 'vide') };
            var v = valeurs[cles[i]] || {};
            return { titre: paire(n, 'repris'), min: saisi(v.min), max: saisi(v.max), note: saisi(v.note) };
        });
        var criteres = R.criteres.map(function (c) {
            var p = c.pond != null ? c.pond : c.pondDeduite;
            var d = c.desc.join('\n');
            var cr = {
                nom: paire(nomDuCritere(c), c.nom != null ? 'repris' : 'complete'),
                ponderation: p != null ? paire(String(p), 'repris') : paire('', 'remplir'),
                cases: R.avecNiveaux ? R.niveaux.map(function (n, i) { var t = texteDuNiveau(c.niv[i], enNiveaux); return paire(t, t ? 'repris' : 'vide'); }) : [],
                sousCriteres: c.sous.slice(),
                description: paire(d, d ? 'repris' : 'vide')
            };
            // #1125 : en points, chaque niveau garde ses points à part ; `construire` en fait les tranches du barème.
            if (R.avecNiveaux && !enNiveaux) cr.pointsParCase = R.niveaux.map(function (n, i) { return pointsDuNiveau(c.niv[i]); });
            if (!R.avecNiveaux) cr.parCle = clesDesReponses(c.reponses);
            // #1098 : un critère algorithmique, sans réponses ni niveaux ; `construire` en fait le calcul.
            if (c.langue) { cr.langue = { facteur: c.langue.facteur }; delete cr.pointsParCase; delete cr.parCle; }
            return cr;
        });
        if (enNiveaux && criteres.length && criteres.every(function (c) { return !c.ponderation.valeur; })) window.materielLecture.partsEgales(criteres);
        var m = {
            source: 'dissection', enPoints: !enNiveaux, lecture: null, tableau: null, roles: null,
            nom: paire(titre, titre ? 'repris' : 'remplir'),
            description: paire(desc, desc ? 'repris' : 'vide'),
            niveaux: enNiveaux ? window.materielLecture.coder(niveaux) : niveaux,
            criteres: criteres,
            aClasser: [], manquesLecture: []
        };
        if (enNiveaux) m.nature = paire('descripteurs', 'choisi');
        // #1277 : la base de la conversion suit la grille (affichage seulement, jamais dans la note).
        if (R.conversion && R.conversion.sur > 0) m.conversionSur = R.conversion.sur;
        return m;
    };

    /** C3 : ce que le champ « Nom de ta grille » propose tant qu'on n'y a pas touché, le Titre étiqueté. */
    D.nomPropose = function (R) { return R.titre.join(' '); };

    function compte(n, un, plusieurs) { return n === 1 ? un : plusieurs.replace('#', n); }

    // ------------------------------------------------------------------
    // Lot 5 : des raisons qui NOMMENT ce qui bloque, et aucun renvoi à l'assistant débranché.
    // Textes de Claude Code (18 oct.), validé G. 18 oct. 13 h 48.
    // ------------------------------------------------------------------

    D.LONGUEUR_PREMIERS_MOTS = 40;

    /** Les premiers mots d'un texte (40 caractères au plus, coupés entre deux mots), suivis de « … » s'il continue. */
    function premiersMots(t) {
        var s = propre(t);
        if (s.length <= D.LONGUEUR_PREMIERS_MOTS) return s;
        var coupe = s.lastIndexOf(' ', D.LONGUEUR_PREMIERS_MOTS);
        return s.slice(0, coupe > 0 ? coupe : D.LONGUEUR_PREMIERS_MOTS) + '…';
    }
    D.premiersMots = premiersMots;

    /** « « A », « B » et « C » », ou, au-delà de trois, « « A », « B », « C » et N autres ». */
    function nommer(textes) {
        var g = textes.slice(0, 3).map(function (t) { return '« ' + premiersMots(t) + ' »'; });
        if (textes.length > 3) return g.join(', ') + ' et ' + (textes.length - 3) + (textes.length - 3 > 1 ? ' autres' : ' autre');
        return g.length > 1 ? g.slice(0, -1).join(', ') + ' et ' + g[g.length - 1] : g.join('');
    }

    function aCouper(base, textes) {
        return base + ' pour ' + nommer(textes) + ' : ' + (textes.length > 1 ? 'coupe-les' : 'coupe-le') + ' avec « Couper »';
    }

    /** Le nom d'un critère compris, tel qu'à l'écran : son texte, ou « Critère à nommer (N) ». */
    function nomAffiche(c) { return c.nom != null ? c.nom : 'Critère à nommer (' + c.numero + ')'; }

    /**
     * #1107 — les raisons de `calculs` qui comptaient sans nommer (points ou pondération hors de 0 à 100,
     * trop d'éléments observables). « le nom de # critères » n'y est pas : un critère sans nom reçoit
     * « Critère N » (`nomDuCritere`), la raison ne peut pas venir de la dissection : le critère en cause, entre parenthèses, comme au lot 5.
     * `null` : ce n'est pas l'une d'elles.
     */
    function raisonQuiNomme(t, R, m, criteresOu) {
        var A = window.materielAssistant;
        function horsBornes(min, max) {
            return function (c) { var p = A.nombre(c.ponderation.valeur); return !isNaN(p) && (!Number.isInteger(p) || p < min || p > max); };
        }
        if (/^des points en nombre entier de 0 à 100 pour (un critère|\d+ critères)$/.test(t)) {
            return t + ' (' + nommer(criteresOu(horsBornes(A.MIN_POINTS, A.MAX_POINTS))) + ')';
        }
        if (/^une pondération en nombre entier de 0 à 100 pour (un critère|\d+ critères)$/.test(t)) {
            return t + ' (' + nommer(criteresOu(horsBornes(0, 100))) + ')';
        }
        if (t === 'au plus ' + A.MAX_SOUS_CRITERES + ' sous-critères par critère') {
            return 'au plus ' + A.MAX_SOUS_CRITERES + ' éléments observables par critère (' +
                nommer(criteresOu(function (c) { return (c.sousCriteres || []).length > A.MAX_SOUS_CRITERES; })) + ')';
        }
        return null;
    }

    /**
     * Un message de `materielAssistant.calculs(m).manquants` → sa forme dans la dissection : les mêmes
     * conditions, mais le critère ou le morceau en cause nommé, et jamais une étape de l'assistant.
     * Les messages de l'assistant lui-même ne changent pas. `null` : le message est retiré (déjà dit).
     */
    function raisonDissection(t, R, m, b) {
        var A = window.materielAssistant;
        function texteDe(p) { return String(p && p.valeur != null ? p.valeur : '').trim(); }
        function criteresOu(pred) { return m.criteres.map(function (c, i) { return pred(c) ? nomAffiche(R.criteres[i]) : null; }).filter(function (x) { return x != null; }); }
        function sansPoids(c) { return isNaN(A.nombre(c.ponderation.valeur)); }
        var nommee = raisonQuiNomme(t, R, m, criteresOu);
        if (nommee) return nommee;
        if (t === 'des noms de critères plus courts (' + A.MAX_NOM + ' caractères au plus)') {
            return aCouper('des noms de critères plus courts (' + A.MAX_NOM + ' caractères au plus)', criteresOu(function (c) { return texteDe(c.nom).length > A.MAX_NOM; }));
        }
        if (t === 'des sous-critères plus courts (' + A.MAX_NOM + ' caractères au plus)') {
            var sous = [];
            m.criteres.forEach(function (c) { (c.sousCriteres || []).forEach(function (s) { if (s.length > A.MAX_NOM) sous.push(s); }); });
            return aCouper('des éléments observables plus courts (' + A.MAX_NOM + ' caractères au plus)', sous);
        }
        if (t === 'des cases plus courtes (5 000 caractères au plus)') {
            var cases = [];
            m.criteres.forEach(function (c) { c.cases.forEach(function (d) { if (texteDe(d).length > A.MAX_CASE) cases.push(texteDe(d)); }); });
            return aCouper('des réponses plus courtes (5 000 caractères au plus)', cases);
        }
        // Le seul message de `calculs` qui renvoie à une étape de l'assistant (`NOMS_ETAPES.roles`).
        if (t.indexOf('les points de chaque critère') === 0 && t.indexOf('« ' + A.NOMS_ETAPES.roles + ' »') > 0) {
            // Sans aucune logique, « des points ou des niveaux » l'a déjà dit.
            return b.logique ? 'les points de chaque critère : pose l’étiquette « Pondération » sur le poids de chaque critère, ou l’étiquette « Points » sur ce que vaut chaque réponse' : null;
        }
        if (t === 'les points d’un critère' || /^les points de \d+ critères$/.test(t)) return t + ' (' + nommer(criteresOu(sansPoids)) + ')';
        if (t === 'la pondération d’un critère' || /^la pondération de \d+ critères$/.test(t)) return t + ' (' + nommer(criteresOu(sansPoids)) + ')';
        return t;
    }

    /**
     * Lot 9 (`CONSIGNE-LOT-2026-10-18-dissection-9-creer-quand-meme.md`, décision de Grégoire, 17 h 34) : les
     * messages de `calculs` qui ne disent QUE des points ou des pondérations manquants. Ils ne bloquent plus :
     * la grille se crée, et ces critères se complètent ensuite dans « Grilles de critères ». Les points hors de
     * 0 à 100 ou non entiers, eux, bloquent toujours (un objet faux).
     */
    function estACompleter(t) {
        return t === 'les points d’un critère' || /^les points de \d+ critères$/.test(t)
            || t === 'la pondération d’un critère' || /^la pondération de \d+ critères$/.test(t)
            || t.indexOf('les points de chaque critère') === 0;
    }

    /**
     * Peut-on créer ? `{ enNiveaux, raisons, aCompleter, avertissements, modele }`. Lot 9 : `aCompleter`, ce
     * qui manque sans bloquer (points ou pondérations), dit sous un intitulé à part (`estACompleter`). Les raisons d'un refus, dans
     * l'ordre : le nom, les morceaux sans place, les points ou les niveaux, les réponses par critère,
     * puis les mots de `calculs(m).manquants` (en niveaux : la plage, la note retenue, les codes, le
     * nombre de niveaux), ceux qui concernent des critères ou des morceaux précis les NOMMANT, et sans
     * aucun renvoi à une étape de l'assistant (lot 5, `raisonDissection`). Le total qui ne tombe pas juste n'en est pas une : le constat est
     * déjà à l'écran. En niveaux, les avertissements de `calculs(m)` (plages qui se chevauchent ou
     * laissent un trou, note retenue hors de sa plage), tels quels : ils n'empêchent rien.
     * Textes de Claude Code (18 oct.), validé G. 18 oct.
     * @param {object} R - la grille comprise
     * @param {{nomsGrilles?: string[]}} [contexte] - les noms des grilles déjà dans le trimestre
     * @param {string} [nom] - C3 : le champ « Nom de ta grille », une fois modifié
     * @param {object} [saisie] - lot 2b : le choix et les valeurs des niveaux (voir `modele`)
     */
    D.creation = function (R, contexte, nom, saisie) {
        var b = D.bilan(R);
        var m = D.modele(R, nom, saisie);
        var enNiveaux = !m.enPoints;
        // Lot de la dissection sur l'iPad (12 nov. 2026) : chaque raison porte sa SORTE, dans le même ordre (`manques`) ;
        // l'aide pas à pas de « Ta grille » suit la première (`D.aide`). `raisons` reste la liste affichée, inchangée.
        var raisons = [], manques = [], aCompleter = [];
        function manque(texte, sorte, plus) { raisons.push(texte); manques.push(Object.assign({ sorte: sorte, texte: texte }, plus || {})); }
        // C3 : un nom vide (ni Titre étiqueté, ni nom tapé) ; la raison remplace celle du Titre.
        var sansNom = !m.nom.valeur;
        if (sansNom) manque('un nom pour ta grille', 'nom');
        if (R.sansPlace.length) manque(compte(R.sansPlace.length, 'une place pour la partie étiquetée listée plus bas', 'une place pour les # parties étiquetées listées plus bas'), 'sansPlace', { morceau: R.sansPlace[0] });
        if (!b.logique) manque('des points ou des niveaux : pose l’étiquette « Points » sur ce que vaut chaque réponse, ou l’étiquette « Niveau » sur le nom de chaque niveau', 'logique');
        m.criteres.forEach(function (c) {
            if (!c.parCle) return;
            if (c.parCle.length > D.MAX_REPONSES) manque('au plus ' + D.MAX_REPONSES + ' réponses par critère (« ' + c.nom.valeur + ' » en a ' + c.parCle.length + ')', 'calcul');
            if (c.parCle.some(function (x) { return x.cle.charAt(0) === '_'; })) manque('des points qui ne commencent pas par « _ » (« ' + c.nom.valeur + ' »)', 'calcul');
        });
        var longues = [];
        m.criteres.forEach(function (c) { (c.parCle || []).forEach(function (x) { if (x.texte.length > D.MAX_REPONSE) longues.push(x.texte); }); });
        if (longues.length) manque(aCouper('des réponses plus courtes (5 000 caractères au plus)', longues), 'couper');
        var calc = window.materielAssistant.calculs(m, contexte);
        calc.manquants.forEach(function (t) {
            // Sans nom, « le nom de la grille » redirait la première raison.
            if (sansNom && t === 'le nom de la grille') return;
            var r = raisonDissection(t, R, m, b);
            if (r == null) return;
            if (estACompleter(t)) aCompleter.push(r);
            else manque(r, sorteDuCalcul(t, r));
        });
        var avertissements = enNiveaux ? [calc.avertPlages, calc.avertNotes].filter(Boolean) : [];
        return { enNiveaux: enNiveaux, raisons: raisons, manques: manques, aCompleter: aCompleter, avertissements: avertissements, modele: m };
    };

    /** La sorte d'une raison venue de `calculs` : le nom de la grille, une coupe, ce que vaut chaque niveau, sinon « calcul ». */
    function sorteDuCalcul(t, r) {
        if (t.indexOf('un autre nom de grille') === 0 || t.indexOf('un nom de grille plus court') === 0) return 'nomChamp';
        if (r.indexOf('avec « Couper »') >= 0) return 'couper';
        if (/^(une plage de notes|la note retenue)/.test(t)) return 'niveaux';
        return 'calcul';
    }

    // ------------------------------------------------------------------
    // 3 bis. UNE LISTE DE CODES (étape 5 du critère algorithmique, 22 oct. 2026)
    // Consigne : `plans de travail/CONSIGNE-LOT-2026-10-22-critere-algorithmique-coller-codes.md`.
    // Option A, tranchée par Cowork : la liste va dans un critère algorithmique EXISTANT qui n'a pas encore
    // de codes ; il garde sa formule et sa pondération ; rien n'est remplacé ni effacé. Le commentaire passe
    // tel quel (l'élève le lit) : aucun mot n'est réécrit. Textes des refus : PROVISOIRES (Claude Code).
    // ------------------------------------------------------------------

    // Les bornes des sous-critères (`partage-schemas.js`, `sousCriteres`) : un code EST un sous-critère du
    // critère algorithmique (`codes-annotation.js`, `_depuisSousCriteres`), et doit pouvoir voyager.
    D.MAX_CODES = 30;
    D.MAX_NOM_CODE = 200;
    D.MAX_COMMENTAIRE = 5000;
    D.MAX_POIDS = 100;
    // Le code vit dans un identifiant posé sur la copie (`errfr_<code>`) : la règle de `codes-annotation.js`.
    var CODE_VALIDE = /^[A-Za-z0-9_-]{1,20}$/;
    // Les étiquettes d'une grille : avec des codes, elles n'auraient nulle part où aller.
    var DE_GRILLE = ['titre', 'description', 'section', 'soustotal', 'total', 'conversion', 'critere', 'souscritere', 'ponderation', 'descripteur', 'points', 'niveau'];

    /** La dissection porte-t-elle une liste de codes (au moins un morceau étiqueté du groupe « Les codes ») ? */
    D.estListeDeCodes = function (R) {
        return ['code', 'nomcode', 'poids', 'commentaire'].some(function (t) { return (R.nb[t] || 0) > 0; });
    };

    /**
     * La liste comprise → `{ codes: [{ code, nom, poids, commentaire }], raisons: [] }`. Rien d'inventé : un
     * poids absent vaut 1 (le poids d'un code du repli, « comme hier », supposition de la consigne) ; un nom
     * ou un commentaire absent reste vide. Les raisons NOMMENT le code en cause.
     */
    D.codesCompris = function (R) {
        // Lot de la dissection sur l'iPad (12 nov. 2026) : chaque raison porte sa sorte (`manques`), comme dans `creation`.
        var raisons = [], manques = [];
        function manque(texte, sorte, plus) { raisons.push(texte); manques.push(Object.assign({ sorte: sorte || 'calcul', texte: texte }, plus || {})); }
        if (DE_GRILLE.some(function (t) { return (R.nb[t] || 0) > 0; })) {
            manque('une liste de codes seule : retire les étiquettes de grille (critères, réponses, titre…), ou celles des codes', 'melange');
        }
        if (!R.codes.length) manque('au moins un code : pose l’étiquette « Code » sur chaque code', 'aucunCode');
        if (R.codes.length > D.MAX_CODES) manque('au plus ' + D.MAX_CODES + ' codes (ta liste en a ' + R.codes.length + ')');
        var vus = {}, illisibles = [], doubles = [], sansPoids = [], tropLourds = [];
        var codes = R.codes.map(function (e) {
            var code = propre(e.code);
            if (!CODE_VALIDE.test(code)) illisibles.push(code);
            else if (vus[code]) { if (doubles.indexOf(code) < 0) doubles.push(code); }
            vus[code] = true;
            var poids = e.poids == null ? 1 : e.poids;
            if (e.poidsNegatif || !(poids > 0)) sansPoids.push(code);
            else if (poids > D.MAX_POIDS) tropLourds.push(code);
            return { code: code, nom: e.nom.join(' ').trim(), poids: poids, commentaire: e.commentaire.join('\n').trim() };
        });
        if (illisibles.length) manque('des codes faits de lettres, de chiffres, de « - » ou de « _ », 20 caractères au plus (' + nommer(illisibles) + ')');
        if (doubles.length) manque('des codes différents (' + nommer(doubles) + ' en double)');
        if (sansPoids.length) manque('un poids plus grand que 0 (' + nommer(sansPoids) + ')');
        if (tropLourds.length) manque('un poids de ' + D.MAX_POIDS + ' au plus (' + nommer(tropLourds) + ')');
        var noms = codes.filter(function (c) { return c.nom.length > D.MAX_NOM_CODE; }).map(function (c) { return c.code; });
        if (noms.length) manque('des noms plus courts (' + D.MAX_NOM_CODE + ' caractères au plus) pour ' + nommer(noms));
        var longs = codes.filter(function (c) { return c.commentaire.length > D.MAX_COMMENTAIRE; }).map(function (c) { return c.code; });
        if (longs.length) manque('des commentaires plus courts (5 000 caractères au plus) pour ' + nommer(longs));
        if (R.sansPlace.length) manque(compte(R.sansPlace.length, 'une place pour la partie étiquetée listée plus bas', 'une place pour les # parties étiquetées listées plus bas'), 'sansPlace', { morceau: R.sansPlace[0] });
        return { codes: codes, raisons: raisons, manques: manques };
    };

    // Les motifs d'un critère qui ne peut pas recevoir la liste. PROVISOIRES (Claude Code).
    D.MOTIFS_CODES = {
        pasLePremier: 'Seul le premier critère algorithmique d’une grille reçoit des codes',
        dejaDesSousCriteres: 'Il a déjà des codes ou des sous-critères : rien n’est remplacé',
        repli: 'Il reçoit encore les dix codes du français écrit : rien n’est remplacé'
    };

    /**
     * Les critères algorithmiques des grilles, et pour chacun s'il peut recevoir la liste : `{ grilleId,
     * critereId, grille, critere, motif }`, `motif` à `null` s'il le peut. Il le peut s'il est le critère
     * qui reçoit les codes de sa grille (#1132, `critereQuiRecoit`), s'il porte la marque d'un critère né
     * depuis le 21 oct. (`marque`, ses codes sont ses sous-critères et seulement eux) et s'il n'a AUCUN
     * sous-critère. Sans la marque, un critère sans sous-critère reçoit les dix codes du repli : il a déjà
     * des codes (`codes-annotation.js`, `listeCodes`). Fonction pure.
     * @param {Array} grilles - les grilles du trimestre
     * @param {{ critereQuiRecoit: function(Object): Object|null, marque: string }} regles
     */
    D.destinationsCodes = function (grilles, regles) {
        var out = [];
        (Array.isArray(grilles) ? grilles : []).forEach(function (g) {
            if (!g || !Array.isArray(g.criteres)) return;
            var recoit = regles.critereQuiRecoit(g);
            g.criteres.forEach(function (c) {
                if (!c || c.type !== 'algorithmique') return;
                var motif = null;
                if (!recoit || recoit.id !== c.id) motif = D.MOTIFS_CODES.pasLePremier;
                else if (Array.isArray(c.sousCriteres) && c.sousCriteres.length) motif = D.MOTIFS_CODES.dejaDesSousCriteres;
                else if (c[regles.marque] !== true) motif = D.MOTIFS_CODES.repli;
                out.push({ grilleId: g.id, critereId: c.id, grille: String(g.nom || ''), critere: String(c.nom || ''), motif: motif });
            });
        });
        return out;
    };

    // ------------------------------------------------------------------
    // 3 ter. L'AIDE PAS À PAS (lot de la dissection sur l'iPad, 12 nov. 2026)
    // Consigne de la conversation du Projet, point 4 (Grégoire, 11 nov., 8 h 40) : la bulle de « Ta grille » suit le
    // PREMIER manque de « Avant de créer, il reste » (`creation(...).manques`, ou `codesCompris(...).manques`, la seule
    // source, dans son ordre), le dit en une phrase et pointe : l'étiquette à prendre, le morceau où la poser quand
    // l'application le sait. Point 3 : quand des étiquettes de grille et de codes se mêlent, elle dit laquelle est de
    // trop et ce qu'elle veut dire. Aucune seconde lecture de la grille : les morceaux viennent de `R.sansPlace`, et
    // les candidats de leur rangée ou de leur colonne, des places de `morceauxLus`.
    // ------------------------------------------------------------------

    /**
     * Les phrases de l'aide, une par sorte de manque. PROPOSÉES (12 nov. 2026, Claude Code) : lues par l'enseignant·e,
     * elles partent telles quelles et restent corrigeables (Grégoire les valide sur l'iPad).
     */
    function g(t) { return '« ' + premiersMots(t) + ' »'; }
    D.TEXTES_AIDE = {
        nom: 'Ta grille n’a pas encore de nom : prends « Titre », puis touche son nom dans ta grille.',
        nomPris: function (nom) { return '« ' + nom + ' » est déjà le nom d’une de tes grilles : change-le dans « Nom de ta grille ».'; },
        nomLong: 'Le nom de ta grille est trop long : raccourcis-le dans « Nom de ta grille ».',
        critereRangee: function (m, c) { return g(m) + ' n’a aucun critère dans sa rangée : prends « Critère », puis touche ' + g(c) + '.'; },
        totalSeul: function (m) { return g(m) + ' est seul dans sa rangée : si c’est un total, prends « Total », puis touche-le.'; },
        critereAvant: function (m) { return g(m) + ' n’a aucun critère avant lui : prends « Critère », puis touche le critère qu’il complète.'; },
        niveauColonne: function (m, c) { return g(m) + ' n’a aucun niveau nommé dans sa colonne : prends « Niveau », puis touche ' + g(c) + '.'; },
        niveauEnTete: function (m) { return g(m) + ' n’a aucun niveau nommé dans sa colonne : prends « Niveau », puis touche le nom du niveau en tête de sa colonne.'; },
        niveauDeTrop: function (m) { return g(m) + ' est une réponse de plus que tes niveaux : prends « Niveau », puis touche le nom du niveau qui manque.'; },
        reponseRangee: function (m, c) { return g(m) + ' n’a aucune réponse à qui donner ces points : prends « Descripteur », puis touche ' + g(c) + '.'; },
        reponseAvant: function (m) { return g(m) + ' n’a aucune réponse à qui donner ces points : prends « Descripteur », puis touche la réponse qu’ils valent.'; },
        dejaPonderation: function (m) { return g(m) + ' : son critère a déjà une pondération ; si c’est un total, prends « Total », puis touche-le.'; },
        codeRangee: function (m, c) { return g(m) + ' n’a aucun code dans sa rangée : prends « Code », puis touche ' + g(c) + '.'; },
        codeAvant: function (m) { return g(m) + ' n’a aucun code avant lui : prends « Code », puis touche le code qu’il complète.'; },
        retirer: function (m, nom, raison) { return g(m) + ' ne peut pas garder l’étiquette « ' + nom + ' » (' + raison + ') : prends « ' + nom + ' », puis touche-le pour la retirer.'; },
        logique: 'Il manque ce que vaut chaque réponse : prends « Points », puis touche les points d’une réponse (ou « Niveau », pour le nom d’un niveau).',
        pointsSurPonderation: function (m) { return g(m) + ' ressemble au poids d’un critère (sur combien il se note), pas à ce que vaut une réponse : prends « Pondération », puis touche ' + g(m) + '.'; },
        poidsDeTrop: function (m) { return '« Poids » sert aux listes de codes (ce que pèse un code posé) : pour le poids d’un critère, prends « Pondération », puis touche ' + g(m) + '.'; },
        codeDeTrop: function (nom, aide, m) { return '« ' + nom + ' » sert aux listes de codes (' + aide.charAt(0).toLowerCase() + aide.slice(1) + ') : prends « ' + nom + ' », puis touche ' + g(m) + ' pour la retirer.'; },
        grilleDeTrop: function (nom, m) { return '« ' + nom + ' » sert aux grilles, pas aux listes de codes : prends « ' + nom + ' », puis touche ' + g(m) + ' pour la retirer.'; },
        aucunCode: 'Ta liste n’a encore aucun code : prends « Code », puis touche chaque code.',
        niveaux: 'Il reste ce que vaut chaque niveau : écris sa plage et sa note retenue dans « Ce que vaut chaque niveau ».',
        destination: 'Choisis le critère qui recevra ces codes, dans « Où vont ces codes ? ».',
        reste: function (texte) { return 'Avant de créer, il reste ' + texte + '.'; },
        pret: 'Ta grille est prête : touche « Créer ma grille ».',
        pretCodes: 'Ta liste est prête : touche « Ajouter ces codes ».'
    };

    // Étape 5 du critère algorithmique : ce que « Poids » veut dire dans une grille.
    var EN_GRILLE = { poids: 'ponderation' };

    /** Le premier morceau sans étiquette de la rangée `r` (cases fusionnées comprises), autre que `sauf`. */
    function libreDansRangee(M, liens, r, sauf) {
        if (r == null) return null;
        for (var k = 0; k < M.ordre.length; k++) {
            var id = M.ordre[k], p = M.pos[id];
            if (id !== sauf && !liens[id] && p.r != null && p.r <= r && r < p.r + p.rs && propre(M.texte[id])) return id;
        }
        return null;
    }

    /**
     * Relais du 12 nov. 2026, 11 h 25, point 4 : la réponse à qui donner des points, dans leur CASE : le plus proche morceau
     * sans étiquette qui les précède dans la même case (« Résume quelques événements » au-dessus de « 2 »). Pas le premier
     * morceau libre de la rangée : dans l'exemple, c'était un élément observable (« · Repérage des événements principaux »).
     */
    function libreAvantDansLaCase(M, liens, id) {
        var p = M.pos[id], meilleur = null;
        if (!p || p.r == null) return null;
        M.ordre.forEach(function (q) {
            var pq = M.pos[q];
            if (q === id || liens[q] || pq.r !== p.r || pq.c !== p.c || pq.k >= p.k || !propre(M.texte[q])) return;
            if (!meilleur || pq.k > M.pos[meilleur].k) meilleur = q;
        });
        return meilleur;
    }

    /** Au-dessus du morceau, dans sa colonne, le plus proche morceau sans étiquette d'une case d'une seule colonne. */
    function libreEnTete(M, liens, id) {
        var p = M.pos[id], meilleur = null;
        if (!p || p.r == null) return null;
        M.ordre.forEach(function (q) {
            var pq = M.pos[q];
            if (liens[q] || pq.r >= p.r || pq.cs !== 1 || pq.c !== p.c || !propre(M.texte[q])) return;
            if (!meilleur || pq.r > M.pos[meilleur].r) meilleur = q;
        });
        return meilleur;
    }

    /** Un morceau sans place → l'aide : la phrase, l'étiquette à prendre, le morceau où toucher. */
    function aideSansPlace(sp, M, liens) {
        var A = D.TEXTES_AIDE, m = M.texte[sp.id] || sp.t, nom = TYPE[sp.type] ? TYPE[sp.type].nom : sp.type, c;
        function retirer() { return { phrase: A.retirer(m, nom, sp.raison), etiquette: sp.type, morceau: sp.id, retirer: true }; }
        if (/^aucun critère (dans sa rangée|avant lui)/.test(sp.raison)) {
            c = libreDansRangee(M, liens, sp.r, sp.id);
            if (c) return { phrase: A.critereRangee(m, M.texte[c]), etiquette: 'critere', morceau: c };
            if (sp.type === 'ponderation' && sp.r != null) return { phrase: A.totalSeul(m), etiquette: 'total', morceau: sp.id };
            return { phrase: A.critereAvant(m), etiquette: 'critere', morceau: null };
        }
        if (sp.raison === 'aucun niveau nommé dans sa colonne') {
            c = libreEnTete(M, liens, sp.id);
            return c ? { phrase: A.niveauColonne(m, M.texte[c]), etiquette: 'niveau', morceau: c } : { phrase: A.niveauEnTete(m), etiquette: 'niveau', morceau: null };
        }
        if (sp.raison === 'plus de réponses que de niveaux') return { phrase: A.niveauDeTrop(m), etiquette: 'niveau', morceau: null };
        if (sp.raison === 'aucune réponse pour ces points') {
            c = libreAvantDansLaCase(M, liens, sp.id);
            return c ? { phrase: A.reponseRangee(m, M.texte[c]), etiquette: 'descripteur', morceau: c } : { phrase: A.reponseAvant(m), etiquette: 'descripteur', morceau: null };
        }
        if (sp.raison.indexOf('son critère a déjà une pondération') === 0) return { phrase: A.dejaPonderation(m), etiquette: 'total', morceau: sp.id };
        if (/^aucun code (dans sa rangée|avant lui)/.test(sp.raison)) {
            c = libreDansRangee(M, liens, sp.r, sp.id);
            return c ? { phrase: A.codeRangee(m, M.texte[c]), etiquette: 'code', morceau: c } : { phrase: A.codeAvant(m), etiquette: 'code', morceau: null };
        }
        return retirer();   // « aucun nombre », une « Suite » sans texte avant elle, un second poids : l'étiquette est de trop
    }

    /**
     * Point 3 : des étiquettes de grille et des étiquettes de codes mêlées. Le groupe le moins nombreux est de trop
     * (à égalité, les codes : une liste de codes ne porte jamais de grille) ; son premier morceau, dans l'ordre de la
     * grille, est nommé. « Poids » dit ce qu'il veut dire, et l'étiquette de grille qui convient (« Pondération »).
     */
    function aideMelange(M, liens) {
        var A = D.TEXTES_AIDE, grille = [], codes = [];
        M.ordre.forEach(function (id) {
            var t = liens[id];
            if (DE_GRILLE.indexOf(t) >= 0) grille.push(id);
            else if (['code', 'nomcode', 'poids', 'commentaire'].indexOf(t) >= 0) codes.push(id);
        });
        var codesDeTrop = codes.length <= grille.length, id = (codesDeTrop ? codes : grille)[0];
        if (!id) return null;
        var t = liens[id], T = TYPE[t], m = M.texte[id];
        if (!codesDeTrop) return { phrase: A.grilleDeTrop(T.nom, m), etiquette: t, morceau: id, retirer: true };
        if (EN_GRILLE[t]) return { phrase: A.poidsDeTrop(m), etiquette: EN_GRILLE[t], morceau: id };
        return { phrase: A.codeDeTrop(T.nom, T.aide, m), etiquette: t, morceau: id, retirer: true };
    }

    /**
     * L'aide d'un manque : `{ sorte, phrase, etiquette, morceau, retirer, cible }`. `etiquette` : la clé de l'étiquette
     * (ou de l'outil) à prendre dans la palette ; `morceau` : l'identifiant du morceau où toucher, quand l'application le
     * sait (sinon `null`) ; `retirer` : le geste retire l'étiquette du morceau ; `cible` : un champ sous la lecture plutôt
     * qu'un morceau ('nom', 'niveaux', 'destination', 'raisons', 'creer'). Sans manque, la grille est prête (`pret`).
     * Fonction pure.
     * @param {{doc: object, liens: object, rattachements?: object, manque?: object, enCodes?: boolean}} o
     */
    /** L'aide de chaque sorte de manque (une table : la complexité reste dans chaque entrée). */
    var AIDE_PAR_SORTE = {
        nom: function () { return { phrase: D.TEXTES_AIDE.nom, etiquette: 'titre' }; },
        nomChamp: function (mq) {
            var pris = /existe déjà/.test(mq.texte) && /« (.*) »/.exec(mq.texte);
            return { phrase: pris ? D.TEXTES_AIDE.nomPris(pris[1]) : D.TEXTES_AIDE.nomLong, cible: 'nom' };
        },
        sansPlace: function (mq, M, liens) { return aideSansPlace(mq.morceau, M, liens); },
        logique: function () { return { phrase: D.TEXTES_AIDE.logique, etiquette: 'points' }; },
        melange: function (mq, M, liens) { return aideMelange(M, liens) || { phrase: D.TEXTES_AIDE.reste(mq.texte), cible: 'raisons' }; },
        aucunCode: function () { return { phrase: D.TEXTES_AIDE.aucunCode, etiquette: 'code' }; },
        destination: function () { return { phrase: D.TEXTES_AIDE.destination, cible: 'destination' }; },
        niveaux: function () { return { phrase: D.TEXTES_AIDE.niveaux, cible: 'niveaux' }; },
        couper: function (mq) { return { phrase: D.TEXTES_AIDE.reste(mq.texte), etiquette: 'couper' }; }
    };

    /**
     * Relais du 12 nov. 2026, 11 h 25, point 3 (Grégoire a posé « Points » sur un « / 10 » : « J'ai confondu ») : « Points »
     * posé sur un morceau de la forme « / N », le premier dans l'ordre de la grille. Comme « Poids » (`poidsDeTrop`), l'aide
     * dit à quoi il ressemble et propose « Pondération » sur ce morceau. Avant le premier manque : une telle grille peut
     * être lisible (les points rattachés à une réponse) et pourtant fausse.
     */
    var FORME_PONDERATION = /^\/\s*\d+(?:[.,]\d+)?$/;
    function pointsSurPonderation(M, liens) {
        for (var k = 0; k < M.ordre.length; k++) {
            var id = M.ordre[k];
            if (liens[id] === 'points' && FORME_PONDERATION.test(propre(M.texte[id]))) return id;
        }
        return null;
    }

    D.aide = function (o) {
        var A = D.TEXTES_AIDE, mq = o.manque;
        function sortie(sorte, x) { return Object.assign({ sorte: sorte, phrase: '', etiquette: null, morceau: null, retirer: false, cible: null }, x); }
        if (!o.enCodes && o.doc) {
            var M = D.morceauxLus(o.doc, o.rattachements), ps = pointsSurPonderation(M, o.liens || {});
            if (ps) return sortie('pointsSurPonderation', { phrase: A.pointsSurPonderation(M.texte[ps]), etiquette: 'ponderation', morceau: ps });
        }
        if (!mq) return sortie(o.enCodes ? 'pretCodes' : 'pret', { phrase: o.enCodes ? A.pretCodes : A.pret, cible: 'creer' });
        var f = AIDE_PAR_SORTE[mq.sorte];
        if (!f) return sortie(mq.sorte || 'calcul', { phrase: A.reste(mq.texte), cible: 'raisons' });
        return sortie(mq.sorte, f(mq, D.morceauxLus(o.doc, o.rattachements), o.liens || {}));
    };

    // ------------------------------------------------------------------
    // 4. L'EXEMPLE : une grille FICTIVE, de la forme d'une grille à sections et niveaux
    // ------------------------------------------------------------------

    /**
     * Point 5 (Grégoire, 11 nov., 8 h 47) : l'exemple « avec toutes ses étiquettes posées » (« voir le travail
     * complet »). PROPOSÉ (12 nov. 2026) : Grégoire valide l'étiquetage sur capture. La première rangée : le Titre, puis
     * la Description ; une rangée de section : la Section, puis le nom de chaque Niveau ; une rangée de critère : le
     * Critère, ses Éléments observables (« · »), puis dans chaque case la réponse (Descripteur) et ses Points ; la
     * dernière rangée : le Total. Rien d'inventé : chaque morceau de `exempleDoc` reçoit une étiquette.
     * @param {object} doc - un document de `exempleDoc` (ses identifiants)
     * @returns {Object<string, string>} les liens { idDuMorceau: type }
     */
    D.exempleLiens = function (doc) {
        var liens = {};
        if (!doc || doc.mode !== 'table') return liens;
        var der = doc.rows.length - 1;
        doc.rows.forEach(function (row, r) {
            var section = /^SECTION /.test(propre(row[0].lines[0].t));
            row.forEach(function (cell, j) {
                cell.lines.forEach(function (L, k) {
                    var t;
                    if (r === 0) t = j === 0 ? 'titre' : 'description';
                    else if (r === der) t = 'total';
                    else if (section) t = j === 0 ? 'section' : 'niveau';
                    else if (j === 0) t = k === 0 ? 'critere' : 'souscritere';
                    else t = k === 0 ? 'descripteur' : 'points';
                    liens[L.id] = t;
                });
            });
        });
        return liens;
    };

    /**
     * #1281 (essai novice du 14 nov. 2026, lot 4 f ; codé pour la 1.288) : l'exercice sur l'exemple mène dans un ORDRE
     * FIXE, une étiquette à la fois, sur la PREMIÈRE SECTION ENTIÈRE : le titre de la grille, la section, ses critères,
     * leurs éléments observables, les niveaux de performance, les descripteurs, les points, puis le total.
     */
    D.ORDRE_EXERCICE = ['titre', 'section', 'critere', 'souscritere', 'niveau', 'descripteur', 'points', 'total'];

    /**
     * Où en est l'exercice, d'après les étiquettes posées. Les parties attendues sont celles de `exempleLiens`, bornées
     * à la première section (la rangée du titre, sans sa description ; la première rangée de section et ses critères ;
     * la rangée du total). Un pas est fait quand chacune de ses parties porte SON étiquette ; une partie mal étiquetée
     * reste à faire, et le geste demandé la corrige. Un type absent de la section n'a pas de pas : il est sauté.
     * Fonction pure.
     * @param {object} doc - un document de `exempleDoc`
     * @param {Object<string, string>} liens - les étiquettes posées
     * @returns {{pas: Array<{type: string, ids: string[], restants: string[]}>, prochain: ?{type: string, morceau: string, restants: number}, faits: string[], sectionFaite: boolean}}
     */
    D.exercice = function (doc, liens) {
        var vide = { pas: [], prochain: null, faits: [], sectionFaite: false };
        if (!doc || doc.mode !== 'table') return vide;
        liens = liens || {};
        var attendus = D.exempleLiens(doc), der = doc.rows.length - 1, sections = 0, parType = {};
        doc.rows.forEach(function (row, r) {
            if (/^SECTION /.test(propre(row[0].lines[0].t))) sections++;
            var dedans = r === 0 || r === der || sections === 1;
            if (!dedans) return;
            row.forEach(function (cell) {
                cell.lines.forEach(function (L) {
                    var t = attendus[L.id];
                    (parType[t] = parType[t] || []).push(L.id);
                });
            });
        });
        var pas = D.ORDRE_EXERCICE.filter(function (t) { return parType[t]; }).map(function (t) {
            return { type: t, ids: parType[t], restants: parType[t].filter(function (id) { return liens[id] !== t; }) };
        });
        if (!pas.length) return vide;
        var suivant = pas.filter(function (p) { return p.restants.length; })[0] || null;
        return {
            pas: pas,
            prochain: suivant ? { type: suivant.type, morceau: suivant.restants[0], restants: suivant.restants.length } : null,
            // Les étiquettes à griser dans la légende : celles des pas faits, tant que la section n'est pas finie.
            faits: suivant ? pas.filter(function (p) { return !p.restants.length; }).map(function (p) { return p.type; }) : [],
            sectionFaite: !suivant
        };
    };

    /**
     * Les mots de l'exercice (#1281). `sectionFaite` : VALIDÉ par Grégoire le 14 nov. 2026 (consigne de l'essai novice,
     * lot 4 f), mot pour mot. `pas`, `encore`, `commentEtiqueter` : PROPOSÉS le 23 déc. 2026, à valider.
     */
    D.TEXTES_EXERCICE = {
        pas: function (nom, m) { return 'Prends « ' + nom + ' », puis touche ' + g(m) + '.'; },
        encore: function (n) { return ' Il en reste ' + n + ' dans cette section.'; },
        sectionFaite: {
            titre: 'La première section est faite',
            note: 'L’application ne devine rien : sur ta propre grille, chaque partie recevra son étiquette de ta main.',
            continuer: 'Continue avec la seconde section, si tu veux t’exercer encore',
            suite: 'Ou touche « Voir la suite de l’exemple » : elle est déjà préparée'
        },
        boutonSuite: 'Voir la suite de l’exemple',
        commentEtiqueter: 'Comment étiqueter ?'
    };

    /**
     * « Essayer avec un exemple » : une grille fictive (aucun texte réel), sans étiquette. Deux
     * sections, quatre critères, quatre niveaux nommés, des points par niveau, un total sur 30.
     * Validé G. 18 oct. ; ses critères disent « L’étudiant·e » (décision de ce jour-là).
     */
    D.exempleDoc = function () {
        var nouveau = fabrique();
        function cell(lignes, cs) { return { cs: cs || 1, rs: 1, lines: lignes.map(nouveau) }; }
        var NIVEAUX = ['Insuffisant', 'Partiel', 'Satisfaisant', 'Remarquable'];
        function rangeeSection(nom) { return [cell([nom])].concat(NIVEAUX.map(function (n) { return cell([n]); })); }
        function rangeeCritere(question, sous, reponses) {
            return [cell([question].concat(sous.map(function (s) { return '· ' + s; })))].concat(reponses.map(function (r) {
                return cell(r[1] ? [r[0], r[1]] : [r[0]]);
            }));
        }
        return { mode: 'table', rows: [
            [cell(['Journal de lecture']), cell(['Rendre compte d’une lecture personnelle et la relier aux notions vues en classe.'], 4)],
            rangeeSection('SECTION A : COMPRÉHENSION'),
            rangeeCritere('L’étudiant·e résume l’œuvre avec justesse', ['Repérage des événements principaux', 'Exactitude des faits rapportés'],
                [['Résumé absent ou erroné'], ['Résume quelques événements', '2'], ['Résume l’essentiel', '3-4'], ['Résume avec précision et concision', '5']]),
            rangeeCritere('L’étudiant·e relève des procédés d’écriture', ['Procédés nommés correctement', 'Exemples tirés du texte'],
                [['Aucun procédé relevé'], ['Relève un procédé', '3'], ['Relève quelques procédés', '4'], ['Relève et illustre plusieurs procédés', '5']]),
            rangeeSection('SECTION B : RÉFLEXION'),
            rangeeCritere('L’étudiant·e relie l’œuvre aux notions du cours', ['Liens explicites avec les notions', 'Pertinence des rapprochements'],
                [['Liens absents'], ['Établit un lien', '4-5'], ['Établit quelques liens', '6-7'], ['Établit des liens nombreux et pertinents', '8-10']]),
            rangeeCritere('L’étudiant·e exprime une appréciation argumentée', ['Opinion formulée clairement', 'Arguments appuyés sur le texte'],
                [['Appréciation absente'], ['Donne une opinion', '4-5'], ['Justifie son opinion', '6-8'], ['Argumente avec nuance', '9-10']]),
            [cell(['TOTAL : / 30'], 5)]
        ] };
    };

    window.materielDissectionLecture = D;
})();
