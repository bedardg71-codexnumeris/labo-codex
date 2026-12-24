/**
 * materiel-dissection.js — Conception › « Apporter mon matériel » : la DISSECTION, lot 1.
 *
 * Consigne : `plans de travail/CONSIGNE-LOT-2026-10-18-dissection-1-etiqueter.md` ; plan :
 * `PLAN-2026-10-18-la-dissection-pour-lundi.md`. Elle remplace, dans l'onglet, l'assistant en sept
 * étapes (débranché le 18 oct., retiré le 19 : `CONSIGNE-LOT-2026-10-19-retrait-ancien-assistant.md`).
 *
 * L'enseignant colle sa grille ; il la voit telle qu'il l'a écrite, chaque ligne de chaque case
 * devenue un morceau. Une étiquette de la palette, touchée, devient son surligneur ; il touche ou
 * glisse sur les morceaux qu'elle désigne, retouche un morceau surligné pour le retirer. Sous la
 * grille, la lecture de l'application se refait à chaque geste (`materielDissectionLecture`).
 *
 * RIEN N'ENTRE DANS SES GRILLES (ni échelles, ni cartouches) tant que l'enseignant ne touche pas
 * « Créer ma grille ». Lot 11 (`CONSIGNE-LOT-2026-10-19-dissection-11-enregistrement.md`) : la dissection
 * en cours, elle, s'enregistre à chaque geste dans son BROUILLON (`<trim>_brouillonDissection`, par le
 * témoin commun « Enregistré »), et se reprend telle quelle à l'ouverture de l'onglet (`reprendre`).
 * Lot 2a (`CONSIGNE-LOT-2026-10-18-dissection-2a-creer-en-points.md`) : « Créer ma grille », sous la
 * lecture, pour une grille en points ; l'écriture est celle de `materielCreation.creer` (le seul
 * chemin, rien de neuf), puis la confirmation de `materiel.js`. Ce qui l'empêche s'écrit à côté.
 * Lot 2b (`CONSIGNE-LOT-2026-10-18-dissection-2b-creer-en-niveaux.md`) : une grille en niveaux se crée
 * aussi ; pour une grille qui a les deux logiques, un choix (des points par défaut). Le tableau « Ce que
 * vaut chaque niveau » demande la plage et la note retenue de chaque niveau, champs VIDES ; ce qui y
 * est saisi s'enregistre avec les étiquettes, dans le brouillon (lot 11).
 *
 * Lot 5 (`CONSIGNE-LOT-2026-10-18-dissection-5-couper.md`) : l'outil « Couper », dans la palette après
 * « Suite », se prend comme une étiquette ; un toucher coupe un morceau en deux à l'espace la plus proche
 * (`materielDissectionLecture.couper`), le glisser ne coupe pas. Les coupes vivent dans la page, en pile,
 * et s'annulent (« Annuler la dernière coupe ») ; le brouillon les garde, pile comprise (lot 11).
 *
 * Lot 7 (`CONSIGNE-LOT-2026-10-18-dissection-7-rattacher.md`) : l'outil « Rattacher », après « Couper ».
 * Lot 12 (`CONSIGNE-LOT-2026-10-19-dissection-12-rattacher-sans-ordre.md`) : deux touchers joignent deux
 * morceaux, dans l'ordre qu'on veut ; deux touchers sur un morceau rattaché le détachent. Un membre garde sa
 * marque, la tête de son groupe montre sous elle le nom entier ; l'outil en main, une flèche va de chaque
 * membre vers la tête.
 * Rien n'est déplacé dans la feuille, rien n'est deviné, rien n'entre dans les grilles avant « Créer ma grille ».
 *
 * Sécurité (règle 1) : tout texte venu du collage s'écrit par `textContent` ; le HTML collé n'est
 * jamais inséré (le document disséqué ne porte que du texte). Boutons par `data-action` (dispatcher
 * de main.js) ; les gestes sur la feuille, par des écouteurs de pointeur posés ici, aucun handler inline.
 *
 * iPad : les gestes passent par les événements de pointeur (pas de glisser-déposer HTML5). Lot de la dissection sur
 * l'iPad (12 nov. 2026, point 2) : `touch-action: none` est retiré ; au doigt, la feuille défile toujours, et une
 * étiquette se pose au TOUCHER (au lever, sans glisser) ; garder le doigt posé, puis glisser, surligne plusieurs
 * morceaux (`gesteTactile`). La souris garde son geste : appuyer et glisser.
 * Même lot : la palette montre qu'elle défile (`majDefilementPalette`) et s'ouvre en haut ; l'exemple du parcours
 * (`ouvrirExemple`) n'écrit rien ; l'aide pas à pas de la bulle « Ta grille » (`aide`) suit le premier manque.
 *
 * Textes d'écran de Claude Code ou de l'ébauche : validé G. 18 oct. (étape 3 du plan ; L3 réécrit ce jour-là).
 */
(function () {
    'use strict';

    var SVG = 'http://www.w3.org/2000/svg';

    /**
     * L'état d'une dissection : le document, ses étiquettes, ce qui est en main, les coupes (lot 5) ;
     * lot 7, les rattachements { idMembre: idTete } (lot 12) et `choix`, le morceau choisi au premier toucher
     * de « Rattacher ».
     */
    function etatNeuf(doc) {
        // Étape 5 du critère algorithmique (22 oct. 2026) : `destination`, le critère choisi pour une liste de codes
        // (« grilleId\ncritereId ») ; `codesAjoutes`, ce que la confirmation dit. Ni l'un ni l'autre n'entre au brouillon.
        // Lot de la dissection sur l'iPad (12 nov. 2026) : `exemple`, l'exemple du parcours (« complet » ou « exercice ») ;
        // il n'écrit rien (ni brouillon, ni grille) et n'efface pas le brouillon de l'enseignant·e.
        return { doc: doc, liens: {}, actif: null, morceaux: doc ? D().morceaux(doc) : null, erreur: '', enCours: false, nomSaisi: null, compte: 'points', valeurs: {}, coupes: [], rattachements: {}, choix: null,
            destination: null, codesAjoutes: null, exemple: null, echelleExistante: false, attendre: null,
            // #1281 : `pasLus`, les trois pas généraux ont été lus (un premier geste est fait) : ils se replient derrière
            // « Comment étiqueter ? » ; `pasOuverts`, la personne les a redemandés. Ni l'un ni l'autre n'entre au brouillon.
            pasLus: false, pasOuverts: false };
    }
    var etat = etatNeuf(null);
    var blocs = {};
    var dessinPrevu = false;

    /**
     * Lot 5, « Couper » : textes de Claude Code (18 oct.), validé G. 18 oct. 13 h 48.
     * Lot « La carte d'aide dans Apporter mon matériel » (13 nov. 2026) : une phrase qui dit quoi faire part dans la
     * carte (`consignes`), une phrase qui dit ce qui vient de se passer reste dans la page. `bandeau` : la phrase de
     * l'outil, que la carte dit mot pour mot ; `enMain` ne garde que le fait (sa consigne redisait `bandeau`).
     */
    var TEXTES_COUPE = {
        bandeau: 'Outil « Couper » : touche l’endroit d’une partie où la séparer en deux. La coupe tombe entre deux mots.',
        enMain: 'Outil « Couper » en main.',
        coupe: function (a, b) { return 'Partie coupée en deux : « ' + a + ' » et « ' + b + ' ».'; },
        unMot: 'Cette partie n’a qu’un mot : elle ne se coupe pas.',
        annulee: function (t) { return 'Coupe annulée : « ' + t + ' » est recollé.'; },
        // Lot 7 : quand l'annulation défait un lien. Validé G. 18 oct. 17 h 18.
        lienDefait: ' Le lien qui touchait ses parties est défait.'
    };

    /**
     * Lot 7, « Rattacher » : textes de Claude Code (18 oct.), sur le modèle de ceux de « Couper ». Validé G.
     * 18 oct. 17 h 18 : `annule`, `lie`, `etiquetteRetiree`, `defait`, `suiteDe`. Lot 12 : `bandeau`,
     * `bandeauChoix`, `enMain`, `choisi`, `reportee`, `rien`, `nomEntier` et `sansEtiquette` (« le texte
     * entier » pour « les deux », « Détache-le » pour « Défais le lien ») de Claude Code, 19 oct., validé G.
     * 19 oct. 9 h 06.
     * Les textes collés y entrent par leurs premiers mots (`premiersMots`).
     */
    var TEXTES_LIEN = {
        bandeau: 'Outil « Rattacher » : touche deux parties d’un même texte, dans l’ordre que tu veux ; l’application les lit dans l’ordre de ta grille. Touche deux fois une partie rattachée pour la détacher.',
        bandeauChoix: function (b, rattache) { return 'Outil « Rattacher » : touche maintenant la partie à joindre à « ' + b + ' ». Retouche « ' + b + ' » pour ' + (rattache ? 'la détacher.' : 'annuler.'); },
        // 13 nov. 2026 : `bandeau` et `bandeauChoix` se lisent dans la carte ; `enMain` et `choisi` ne gardent que le fait.
        enMain: 'Outil « Rattacher » en main.',
        choisi: function (b) { return 'Partie choisie : « ' + b + ' ».'; },
        annule: 'Choix annulé : aucun lien créé.',
        lie: function (t) { return 'Parties rattachées : l’application lit « ' + t + ' ».'; },
        etiquetteRetiree: function (nom) { return ' L’étiquette « ' + nom + ' » de la suite est retirée : celle de la première partie vaut pour le texte entier.'; },
        reportee: function (nom) { return ' L’étiquette « ' + nom + ' » passe à la première partie : elle vaut pour le texte entier.'; },
        defait: function (b) { return 'Lien défait : « ' + b + ' » redevient une partie à part.'; },
        rien: 'Ces deux parties sont déjà rattachées : rien ne change.',
        sansEtiquette: function (a) { return 'Cette partie est la suite de « ' + a + ' » : l’étiquette de « ' + a + ' » vaut pour le texte entier. Détache-la avec « Rattacher » pour l’étiqueter à part.'; },
        suiteDe: function (a) { return 'Cette partie est la suite de « ' + a + ' » : l’application les lit comme un seul texte.'; },
        nomEntier: function (t) { return 'L’application lit : « ' + t + ' »'; }
    };

    /**
     * Lot 11 : textes de Claude Code (19 oct.), validé G. 19 oct. 9 h 06. `geste` n'apparaît que sur un échec, dans
     * le témoin commun (« Non enregistré – ‹geste› : ‹raison› »).
     */
    var TEXTES_BROUILLON = {
        geste: 'enregistrer ta dissection',
        reprise: 'Dissection reprise telle que tu l’as laissée.'
    };

    /**
     * Lot de la dissection sur l'iPad (12 nov. 2026), point 5 : l'exemple du parcours « Évaluer une première production ».
     * Textes PROPOSÉS (Claude Code), lus par l'enseignant·e, corrigeables.
     */
    var TEXTES_EXEMPLE = {
        // 14 nov. 2026 (essai novice, lot 4e) : la page ne dit plus qu'UNE fois que l'exemple ne s'enregistre pas, en
        // bas, près du nom (`note`). Ces deux phrases le redisaient en haut (« Il ne s'enregistre pas. »).
        complet: 'L’exemple, avec toutes ses étiquettes posées.',
        exercice: 'L’exemple, sans étiquettes : à toi de les poser.',
        note: 'C’est l’exemple : il ne devient pas une de tes grilles.',
        // PROPOSÉ (13 nov. 2026) : la sortie de l'exemple dans la page, à la place de « Coller une autre grille ».
        quitter: 'Quitter l’exemple'
    };

    /**
     * Point 1 : la liste des étiquettes montre qu'elle défile (sur l'iPad, la barre de défilement est invisible). En haut
     * et en bas de la palette, ce qui reste à voir, compté ; touché, il fait défiler d'une hauteur de liste. PROPOSÉ.
     */
    var TEXTES_DEFILEMENT = {
        haut: function (n) { return '▲ ' + pluriel(n, 'étiquette', 'étiquettes') + ' plus haut'; },
        bas: function (n) { return '▼ ' + pluriel(n, 'étiquette', 'étiquettes') + ' plus bas'; }
    };

    /**
     * Relais du 12 nov. 2026, 11 h 25, point 2 : la légende remplace le surligneur (un surligneur se glisse sur le texte,
     * geste qui fait désormais défiler). `aucune` et `plusieurs` : mots de Grégoire (10 h 31) ; les autres, PROPOSÉS par
     * Claude Code le 12 nov. : ils partent tels quels et restent corrigeables. `plusieurs` suit l'appareil (`appareil`).
     * 13 nov. 2026 (la carte d'aide) : les trois étapes de l'étiquetage quittent la page pour la carte (`consignes`) :
     * `aucune`, puis `designe` + `plusieurs` + `retirer`, puis `lire`, mot pour mot ceux de la page. `bandeau(nom)` et
     * `tableau` redisaient les deux premières : retirés. `choisie` ne garde que le fait. `aucune` reste aussi la réponse
     * à un morceau touché sans étiquette en main (un refus).
     */
    var TEXTES_LEGENDE = {
        aucune: 'Touche une étiquette dans la légende.',
        plusieurs: {
            doigt: 'Pour en étiqueter plusieurs d’un coup, garde le doigt posé un instant, puis glisse.',
            souris: 'Pour en étiqueter plusieurs d’un coup, glisse dessus.'
        },
        designe: 'Touche les parties de ta grille qu’elle désigne : elles prennent sa couleur.',
        retirer: 'Touche une partie déjà étiquetée pour retirer son étiquette.',
        lire: 'En bas, lis la grille que l’application en tirerait, puis crée-la.',
        choisie: function (nom) { return 'Étiquette « ' + nom + ' » choisie.'; },
        lectureVide: 'Étiquette ta grille : la lecture de l’application apparaîtra ici.',
        aucunCritere: 'Aucun critère pour l’instant : pose « Critère » sur une question que tu te poses devant la production, ou « Descripteur » sur des réponses.'
    };

    function D() { return window.materielDissectionLecture; }
    function el(id) { return document.getElementById(id); }

    function noeud(tag, cls, txt) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (txt != null) n.textContent = txt;
        return n;
    }

    function pluriel(n, un, plusieurs) { return n + ' ' + (n > 1 ? plusieurs : un); }
    function dire(m) { var s = el('dissection-statut'); if (s) s.textContent = m || ''; }
    function typeDe(id) { var t = etat.liens[id]; return D().TYPE[t] ? t : null; }
    /** La lecture de l'application : les étiquettes et, lot 7, les rattachements. */
    function lire() { return D().comprendre(etat.doc, etat.liens, etat.rattachements); }
    // ------------------------------------------------------------------
    // Le brouillon (lot 11) : écrit à chaque geste, par le témoin commun
    // ------------------------------------------------------------------

    /** Clé du registre des trimestres (`trimestres.js`) : en démo, `cle()` la range sous `demo_`. */
    var CLE_BROUILLON = 'brouillonDissection';
    var minuterieSaisie = null;

    /** Écrit le brouillon de la dissection ouverte ; le témoin commun dit « Enregistré » (ou l'échec). */
    function enregistrer() {
        clearTimeout(minuterieSaisie);
        minuterieSaisie = null;
        if (!etat.doc || etat.exemple || typeof window.sauvegarderDonneesSelonMode !== 'function') return;
        window.sauvegarderDonneesSelonMode(CLE_BROUILLON, D().brouillon(etat), { geste: TEXTES_BROUILLON.geste });
    }

    /** Une saisie au clavier : le brouillon s'écrit à la pause de la frappe (et au départ du champ). */
    function enregistrerBientot() {
        clearTimeout(minuterieSaisie);
        minuterieSaisie = setTimeout(enregistrer, 400);
    }

    /** « Coller une autre grille » : le geste de l'enseignant qui efface le brouillon. */
    function oublierBrouillon() {
        clearTimeout(minuterieSaisie);
        minuterieSaisie = null;
        // L'exemple ouvert : le brouillon n'est pas le sien, il reste (« Coller une autre grille » depuis l'exemple).
        if (etat.exemple) return;
        if (typeof window.cle === 'function') db.removeSync(window.cle(CLE_BROUILLON));
    }

    /** #1119 : un brouillon existe (lisible ou non) — la confirmation offre alors « Revenir à mon étiquetage » (#1152, lot 5). */
    function aUnBrouillon() {
        return typeof window.cle === 'function' && db.getSync(window.cle(CLE_BROUILLON), null) != null;
    }

    /** Lot 7 : les premiers mots d'un morceau, pour le nommer sur la ligne d'état. */
    function mots(id) { return D().premiersMots(etat.morceaux.texte[id] || ''); }

    // ------------------------------------------------------------------
    // La feuille : la grille telle que l'enseignant l'a écrite
    // ------------------------------------------------------------------

    function bloc(L) {
        var b = noeud('div', 'dissection-morceau', L.t);   // textContent : jamais de balise
        b.setAttribute('data-id', L.id);
        return b;
    }

    /**
     * La feuille d'un document disséqué : un tableau (cases fusionnées comprises), ou les lignes
     * d'un texte brut. Chaque morceau, un `.dissection-morceau[data-id]`. Exposée pour les bancs.
     */
    function construireFeuille(doc) {
        var f = noeud('div', 'dissection-feuille');
        if (doc.mode === 'table') {
            var table = noeud('table');
            var tbody = noeud('tbody');
            doc.rows.forEach(function (row) {
                var tr = noeud('tr');
                row.forEach(function (cell) {
                    var td = noeud('td');
                    if (cell.cs > 1) td.colSpan = cell.cs;
                    if (cell.rs > 1) td.rowSpan = cell.rs;
                    cell.lines.forEach(function (L) { td.appendChild(bloc(L)); });
                    tr.appendChild(td);
                });
                tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            f.appendChild(table);
        } else {
            f.classList.add('dissection-feuille-texte');
            doc.lines.forEach(function (L) { f.appendChild(bloc(L)); });
        }
        return f;
    }

    /** Lot 5 : ce que la palette met en main, une étiquette (`TYPE`) ou un outil (`OUTIL`, « Couper »). */
    function enMain(k) { return D().TYPE[k] || D().OUTIL[k] || null; }
    function estOutil(k) { return !!D().OUTIL[k]; }

    function classeType(n, type) {
        D().TYPES.concat(D().OUTILS).forEach(function (t) { n.classList.remove('dis-t-' + t.k); });
        if (type) n.classList.add('dis-t-' + type);
    }

    /** `M` : la lecture des rattachements (`morceauxLus`), calculée une fois pour toute la feuille. */
    function marquer(id, M) {
        var b = blocs[id];
        if (!b) return;
        M = M || D().morceauxLus(etat.doc, etat.rattachements);
        var t = typeDe(id);
        b.classList.toggle('dissection-marque', !!t);
        if (t) b.setAttribute('data-type', t); else b.removeAttribute('data-type');
        // Lot 7 : un membre garde sa marque en tout temps (trait en pointillé et symbole, en CSS), dans la
        // couleur de l'étiquette de la tête de son groupe ; le morceau choisi au premier toucher, la sienne.
        var a = etat.rattachements[id];
        b.classList.toggle('dissection-rattache', a != null);
        b.classList.toggle('dissection-choisi', etat.choix === id);
        classeType(b, a != null ? typeDe(a) : t);
        if (a != null) { b.setAttribute('data-suite-de', a); b.title = 'Suite de « ' + mots(a) + ' »'; }
        else { b.removeAttribute('data-suite-de'); b.removeAttribute('title'); }
        // Lot 12 : sous la tête d'un groupe, en tout temps, le nom entier tel que l'application le lit
        // (du texte, lu aussi par les lecteurs d'écran ; `textContent`, jamais de balise).
        var sous = b.nextElementSibling && b.nextElementSibling.classList.contains('dissection-nom-entier') ? b.nextElementSibling : null;
        if (M.suites[id]) {
            if (!sous) { sous = noeud('div', 'dissection-nom-entier'); b.after(sous); }
            sous.setAttribute('data-de', id);
            sous.textContent = TEXTES_LIEN.nomEntier(M.texte[id]);
        } else if (sous) sous.remove();
    }

    function marquerTout() {
        var M = D().morceauxLus(etat.doc, etat.rattachements);
        etat.morceaux.ordre.forEach(function (id) { marquer(id, M); });
    }

    function rendreFeuille() {
        var contenu = el('dissection-contenu');
        if (!contenu) return;
        // Lot 5 : refaite après une coupe, la feuille garde son défilement.
        var cv = el('dissection-canevas'), haut = cv ? cv.scrollTop : 0, gauche = cv ? cv.scrollLeft : 0;
        contenu.textContent = '';
        blocs = {};
        var f = construireFeuille(etat.doc);
        Array.prototype.forEach.call(f.querySelectorAll('.dissection-morceau'), function (b) { blocs[b.getAttribute('data-id')] = b; });
        contenu.appendChild(f);
        if (cv) { cv.scrollTop = haut; cv.scrollLeft = gauche; }
        marquerTout();
    }

    // ------------------------------------------------------------------
    // La palette : chaque étiquette est un surligneur
    // ------------------------------------------------------------------

    /** Les outils qui ont une bulle au survol (clés de js/accompagnement-contenu-hover.js, 19 oct. 2026). */
    var BULLES_OUTILS = { couper: 'materiel-outil-couper', rattacher: 'materiel-outil-rattacher' };

    function rendrePalette() {
        var pal = el('dissection-palette');
        if (!pal || pal.childNodes.length) return;
        var groupes = {};
        function bouton(t) {
            var b = noeud('button', 'dissection-etiquette dis-t-' + t.k + (estOutil(t.k) ? ' dissection-outil' : ''));
            b.type = 'button';
            b.setAttribute('data-action', 'materielDissection.choisir');
            b.setAttribute('data-param', t.k);
            b.setAttribute('data-type', t.k);
            b.setAttribute('aria-pressed', 'false');
            if (BULLES_OUTILS[t.k]) b.setAttribute('data-tooltip', BULLES_OUTILS[t.k]);   // C5, C6 : le texte est au catalogue des bulles
            b.appendChild(noeud('span', 'dissection-etiquette-trait'));
            b.lastChild.setAttribute('aria-hidden', 'true');
            b.appendChild(noeud('span', 'dissection-etiquette-nom', t.nom));
            b.appendChild(noeud('span', 'dissection-etiquette-aide', t.aide));
            if (t.precision) b.appendChild(noeud('span', 'dissection-etiquette-precision', t.precision));
            b.appendChild(noeud('span', 'dissection-etiquette-compte', ''));
            groupes[t.groupe].appendChild(b);
        }
        D().TYPES.forEach(function (t) {
            if (!groupes[t.groupe]) {
                var g = noeud('div', 'dissection-groupe');
                g.appendChild(noeud('span', 'dissection-groupe-nom', t.groupe));
                groupes[t.groupe] = g;
                pal.appendChild(g);
            }
            bouton(t);
            // Lot 5 : un outil prend place juste après l'étiquette ou l'outil qu'il suit (« Couper » après
            // « Suite », lot 7 : « Rattacher » après « Couper »).
            (function placer(k) {
                D().OUTILS.forEach(function (o) { if (o.apres === k) { bouton(o); placer(o.k); } });
            })(t.k);
        });
        // Point 1 : ce qui reste à voir, en haut et en bas de la liste (collés à ses bords, ils ne la déplacent pas).
        ['haut', 'bas'].forEach(function (sens) {
            var b = noeud('button', 'dissection-palette-plus dissection-palette-plus-' + sens);
            b.type = 'button';
            b.id = 'dissection-palette-' + sens;
            b.tabIndex = -1;   // au clavier, la liste se parcourt par ses étiquettes : le défilement suit le focus
            b.setAttribute('aria-hidden', 'true');
            b.addEventListener('click', function () {
                var pas = Math.max(80, pal.clientHeight * 0.8) * (sens === 'haut' ? -1 : 1);
                try { pal.scrollBy({ top: pas, behavior: 'smooth' }); } catch (e) { pal.scrollTop += pas; }
            });
            // Point 7 du relais du 12 nov., 11 h 25 : hors de la liste qui défile, au-dessus et au-dessous d'elle (dans la
            // légende) ; sur elle, « ▲ … plus haut » couvrait le nom de la première étiquette visible.
            pal.parentNode.insertBefore(b, sens === 'haut' ? pal : pal.nextSibling);
        });
        pal.addEventListener('scroll', majDefilementPalette, { passive: true });
        // Point 5 : les flèches d'étiquetage suivent le défilement de la légende (bornées à son cadre, `dessiner`).
        pal.addEventListener('scroll', planifierDessin, { passive: true });
        var defs = el('dissection-pointes');
        if (defs && !defs.childNodes.length) {
            // Lot 7 : « Rattacher » a sa pointe, pour la flèche d'une suite vers son morceau.
            D().TYPES.concat(D().OUTILS).forEach(function (t) {
                var m = document.createElementNS(SVG, 'marker');
                m.setAttribute('id', 'dissection-pointe-' + t.k);
                m.setAttribute('viewBox', '0 0 10 10'); m.setAttribute('refX', '9'); m.setAttribute('refY', '5');
                m.setAttribute('markerWidth', '7'); m.setAttribute('markerHeight', '7'); m.setAttribute('orient', 'auto-start-reverse');
                var p = document.createElementNS(SVG, 'path');
                p.setAttribute('d', 'M0,0 L10,5 L0,10 z');
                p.setAttribute('class', 'dissection-pointe dis-t-' + t.k);
                m.appendChild(p);
                defs.appendChild(m);
            });
        }
    }

    /**
     * Point 1 : « ▲ N étiquettes plus haut » quand la liste n'est pas à son début, « ▼ N étiquettes plus bas » quand elle
     * n'est pas à sa fin ; N compte les étiquettes (et outils) qui dépassent de ce côté. Liste entière visible : rien.
     */
    function majDefilementPalette() {
        var pal = el('dissection-palette'), h = el('dissection-palette-haut'), b = el('dissection-palette-bas'), lg = el('dissection-legende');
        if (!pal || !h || !b || !lg) return;
        // Point 7 : les pastilles prennent leur place seulement quand la liste défile ; la place qu'elles prennent est
        // comptée, pour qu'une liste qui tiendrait sans elles les rende (sans aller-retour d'une image à l'autre).
        var avec = lg.classList.contains('dissection-legende-defile');
        var place = avec ? h.offsetHeight + b.offsetHeight + 12 : 0;
        var defile = getComputedStyle(pal).overflowY !== 'visible' && pal.scrollHeight > pal.clientHeight + place + 1;
        if (defile !== avec) { lg.classList.toggle('dissection-legende-defile', defile); planifierDessin(); majDefilementPalette(); return; }
        var nh = 0, nb = 0;
        if (defile) {
            var pr = pal.getBoundingClientRect();
            Array.prototype.forEach.call(pal.querySelectorAll('.dissection-etiquette'), function (e) {
                var r = e.getBoundingClientRect();
                if (r.top < pr.top - 0.5) nh++;
                else if (r.bottom > pr.bottom + 0.5) nb++;
            });
        }
        [[h, nh, TEXTES_DEFILEMENT.haut], [b, nb, TEXTES_DEFILEMENT.bas]].forEach(function (x) {
            var t = x[1] ? x[2](x[1]) : '';
            if (x[0].textContent !== t) x[0].textContent = t;
            x[0].classList.toggle('est-visible', !!x[1]);
        });
    }

    function majPalette() {
        var compte = {};
        Object.keys(etat.liens).forEach(function (id) { var t = etat.liens[id]; compte[t] = (compte[t] || 0) + 1; });
        var pal = el('dissection-palette');
        if (!pal) return;
        var ex = exercice(), faits = ex ? ex.faits : [];
        Array.prototype.forEach.call(pal.querySelectorAll('.dissection-etiquette'), function (b) {
            var t = b.getAttribute('data-type'), T = enMain(t);
            b.setAttribute('aria-pressed', t === etat.actif ? 'true' : 'false');
            b.querySelector('.dissection-etiquette-compte').textContent = compte[t] ? String(compte[t]) : '';
            b.setAttribute('aria-label', T.nom + ' : ' + T.aide + (compte[t] ? ', ' + pluriel(compte[t], 'partie étiquetée', 'parties étiquetées') : ''));
            // #1281 : dans l'exercice, l'étiquette d'un pas fait est grisée (elle reste prenable : le gris dit où on en est).
            b.classList.toggle('dissection-etiquette-faite', faits.indexOf(t) >= 0);
        });
    }

    // ------------------------------------------------------------------
    // L'exercice sur l'exemple (#1281) : un ordre fixe sur la première section
    // ------------------------------------------------------------------

    /** Où en est l'exercice (`materielDissectionLecture.exercice`), ou null hors de l'exercice. */
    function exercice() {
        return etat.doc && etat.exemple === 'exercice' ? D().exercice(etat.doc, etat.liens) : null;
    }

    /** La première section de l'exercice est faite et des parties restent sans étiquette : la page offre la suite. */
    function suiteOfferte() {
        var ex = exercice();
        return !!(ex && ex.sectionFaite && lire().sansEtiquette > 0);
    }

    /**
     * « Voir la suite de l'exemple », sur la page : les étiquettes qui restent, préparées d'avance (`exempleLiens`),
     * posées par la pose du modèle d'« Évaluer » (`poserEtiquettes`). Une étiquette déjà posée reste. Rien ne s'écrit.
     */
    function voirLaSuite() {
        if (!suiteOfferte()) return;
        poserEtiquettes(D().exempleLiens(etat.doc));
        dire(TEXTES_EXEMPLE.complet);
    }

    /**
     * Le bandeau de l'étiquette en main, toujours à sa place au-dessus de l'atelier (C1, relecture du 18 oct.) : sa
     * PRÉCISION (que la palette étroite ne montre plus) et « Terminer ». 13 nov. 2026 : ses consignes sont dans la carte
     * (`consignes`) ; sans étiquette ni outil en main, il n'a ni texte ni bouton et ne s'affiche pas — sa place reste
     * (`dissection-bandeau-vide`) : la grille ne bouge pas quand on prend une étiquette.
     */
    function majBandeau() {
        var bd = el('dissection-bandeau'), cv = el('dissection-canevas');
        if (!bd || !cv) return;
        var T = etat.actif ? enMain(etat.actif) : null, coupe = etat.actif === 'couper';
        cv.classList.toggle('dissection-pointage', !!T);
        cv.classList.toggle('dissection-coupe', coupe);
        // #1281 : « Voir la suite de l'exemple » loge ici (la place du bandeau est toujours là : la grille ne bouge pas).
        var suite = el('dissection-voir-suite'), offerte = !!suite && suiteOfferte();
        if (suite) suite.classList.toggle('u-hide', !offerte);
        bd.classList.toggle('dissection-bandeau-actif', !!T);
        bd.classList.toggle('dissection-bandeau-vide', !T && !offerte);
        classeType(bd, etat.actif);
        classeType(cv, etat.actif);
        el('dissection-terminer').classList.toggle('u-hide', !T);
        // Lot 5 : tant que « Couper » est en main, « Annuler la dernière coupe » dès qu'une coupe est faite.
        var annuler = el('dissection-annuler-coupe');
        if (annuler) annuler.classList.toggle('u-hide', !(coupe && etat.coupes.length));
        var pr = el('dissection-bandeau-precision');
        pr.textContent = T && T.precision ? T.nom + ' : ' + T.precision : '';
        pr.classList.toggle('u-hide', !(T && T.precision));
    }

    function choisir(type) {
        if (!enMain(type)) return;
        etat.actif = etat.actif === type ? null : type;
        etat.pasLus = true; etat.pasOuverts = false;   // #1281 : un premier geste, les trois pas se replient
        desarmer();
        // Lot 7 : poser « Rattacher » (une autre étiquette, « Terminer », Échap) annule le choix d'un morceau.
        if (etat.choix) { var s = etat.choix; etat.choix = null; marquer(s); }
        majPalette(); majBandeau(); planifierDessin();
        if (etat.actif === 'couper') dire(TEXTES_COUPE.enMain);
        else if (etat.actif === 'rattacher') dire(TEXTES_LIEN.enMain);
        else dire(etat.actif ? TEXTES_LEGENDE.choisie(D().TYPE[etat.actif].nom) : '');
    }

    function terminer() {
        if (etat.actif) choisir(etat.actif);
    }

    function eclair(type) {
        var b = document.querySelector('#dissection-palette .dissection-etiquette[data-type="' + type + '"]');
        if (!b) return;
        b.classList.remove('dissection-eclair');
        void b.offsetWidth;
        b.classList.add('dissection-eclair');
    }

    // ------------------------------------------------------------------
    // Les gestes : toucher, glisser (événements de pointeur)
    // ------------------------------------------------------------------

    /** Lot 7 : le morceau rattaché qu'un surlignage a voulu étiqueter, pour le dire au lever du doigt. */
    var suiteTouchee = null;

    function appliquer(id, mode) {
        etat.erreur = '';
        // Lot 7 : un membre ne prend pas d'étiquette ; celle de la tête de son groupe vaut pour le texte entier.
        if (etat.rattachements[id] != null) { suiteTouchee = id; return; }
        if (mode === 'ajouter') etat.liens[id] = etat.actif;
        else if (etat.liens[id] === etat.actif) delete etat.liens[id];
        marquer(id);
        // C1 du lot 7 (verdict du 18 oct., 17 h 15) : les membres de son groupe prennent la couleur de
        // l'étiquette posée, changée ou retirée sur lui.
        Object.keys(etat.rattachements).forEach(function (b) { if (etat.rattachements[b] === id) marquer(b); });
        planifierDessin();
    }

    function surPointeur(e) {
        var b = e.target.closest ? e.target.closest('.dissection-morceau') : null;
        if (!b || !etat.doc) return;
        var id = b.getAttribute('data-id');
        if (!etat.actif) {
            var t = typeDe(id);
            if (etat.rattachements[id] != null) dire(TEXTES_LIEN.suiteDe(mots(etat.rattachements[id])));
            else if (t) { eclair(t); dire('Cette partie porte l’étiquette « ' + D().TYPE[t].nom + ' ». Pour la changer, touche une autre étiquette, puis cette partie.'); }
            else dire(TEXTES_LEGENDE.aucune);
            return;
        }
        if (etat.actif === 'couper') { gesteCoupe(e, id); return; }
        if (etat.actif === 'rattacher') { gesteToucher(e, function () { toucherLien(id); }); return; }
        if (e.pointerType === 'touch' || e.pointerType === 'pen') { gesteTactile(e, id); return; }
        e.preventDefault();
        var feuille = e.currentTarget;
        var mode = etat.liens[id] === etat.actif ? 'retirer' : 'ajouter';
        var vus = {};
        vus[id] = 1;
        suiteTouchee = null;
        appliquer(id, mode);
        try { feuille.setPointerCapture(e.pointerId); } catch (er) { /* sans capture, le surlignage s'arrête au bord */ }
        var bouger = surlignerSous(feuille, vus, mode);
        function fin() {
            feuille.removeEventListener('pointermove', bouger);
            feuille.removeEventListener('pointerup', fin);
            feuille.removeEventListener('pointercancel', fin);
            finSurlignage();
        }
        feuille.addEventListener('pointermove', bouger);
        feuille.addEventListener('pointerup', fin);
        feuille.addEventListener('pointercancel', fin);
    }

    /** Au glisser : chaque morceau neuf sous le doigt (ou la souris) reçoit le même geste que le premier. */
    function surlignerSous(feuille, vus, mode) {
        return function (ev) {
            var cible = document.elementFromPoint(ev.clientX, ev.clientY);
            var bb = cible && cible.closest ? cible.closest('.dissection-morceau') : null;
            if (bb && feuille.contains(bb)) {
                var i2 = bb.getAttribute('data-id');
                if (!vus[i2]) { vus[i2] = 1; appliquer(i2, mode); }
            }
        };
    }

    /** Un surlignage fini : la palette, la lecture, le brouillon ; un membre rattaché touché, dit. */
    function finSurlignage() {
        // 13 nov. 2026 (rapport de Grégoire, 16 h 46, iPad : « à chaque fois que je clique sur un élément, l'affichage de la
        // grille remonte ») : un geste d'étiquetage ne remet plus les repères de l'amenée. Avant, le redessin suivant
        // ramenait le canevas et la légende à ce que l'aide désigne, où que la personne soit en train d'étiqueter.
        desarmer();
        etat.pasLus = true; etat.pasOuverts = false;
        majPalette();
        majBandeau();   // #1281 : « Voir la suite de l'exemple » paraît quand la première section est faite
        rendreLecture();
        enregistrer();
        if (suiteTouchee) { dire(TEXTES_LIEN.sansEtiquette(mots(etat.rattachements[suiteTouchee]))); suiteTouchee = null; }
    }

    /**
     * Point 2 (iPad, 11 nov.) : sur un écran tactile, un doigt qui fait défiler ne pose AUCUNE étiquette ; poser une
     * étiquette reste un geste simple. Le geste proposé (Grégoire le juge sur l'iPad) :
     *  · TOUCHER (poser, lever sans glisser) : l'étiquette se pose ou se retire, au lever ;
     *  · GLISSER aussitôt : la feuille défile (le navigateur la fait défiler : `touch-action` le permet), rien n'est posé ;
     *  · GARDER LE DOIGT POSÉ (MAINTIEN_MS), PUIS GLISSER : le surlignage de plusieurs morceaux d'un coup, comme à la
     *    souris ; la feuille ne défile pas pendant ce glisser (`touchmove` retenu).
     * Un geste repris par le navigateur (`pointercancel`, un défilement ou un pincement) ne pose rien.
     */
    var MAINTIEN_MS = 350, SEUIL_GLISSE = 10;
    function gesteTactile(e, id) {
        var feuille = e.currentTarget, x = e.clientX, y = e.clientY, pid = e.pointerId;
        var phase = 'attente';   // 'attente' → 'surligne' (maintenu) | 'defile' (glissé aussitôt)
        var mode = etat.liens[id] === etat.actif ? 'retirer' : 'ajouter';
        var vus = {};
        vus[id] = 1;
        suiteTouchee = null;
        var bougerSurlignage = surlignerSous(feuille, vus, mode);
        var minuterie = setTimeout(function () {
            if (phase !== 'attente') return;
            phase = 'surligne';
            try { feuille.setPointerCapture(pid); } catch (er) { /* sans capture, le surlignage s'arrête au bord */ }
            appliquer(id, mode);
        }, MAINTIEN_MS);
        // Le doigt maintenu surligne : son glisser ne fait pas défiler la feuille (un `touchmove` non passif, retenu).
        function retenir(ev) { if (phase === 'surligne' && ev.cancelable) ev.preventDefault(); }
        function bouger(ev) {
            if (ev.pointerId !== pid) return;
            if (phase === 'attente' && (Math.abs(ev.clientX - x) > SEUIL_GLISSE || Math.abs(ev.clientY - y) > SEUIL_GLISSE)) {
                phase = 'defile';
                clearTimeout(minuterie);
            } else if (phase === 'surligne') bougerSurlignage(ev);
        }
        function fin(ev) {
            if (ev.pointerId !== pid) return;
            clearTimeout(minuterie);
            feuille.removeEventListener('pointermove', bouger);
            feuille.removeEventListener('pointerup', fin);
            feuille.removeEventListener('pointercancel', fin);
            document.removeEventListener('touchmove', retenir, { passive: false });
            if (phase === 'attente' && ev.type === 'pointerup') { appliquer(id, mode); phase = 'pose'; }
            if (phase === 'pose' || phase === 'surligne') finSurlignage();
        }
        document.addEventListener('touchmove', retenir, { passive: false });
        feuille.addEventListener('pointermove', bouger);
        feuille.addEventListener('pointerup', fin);
        feuille.addEventListener('pointercancel', fin);
    }

    // ------------------------------------------------------------------
    // Couper (lot 5) : un toucher, une coupe ; le glisser ne coupe pas
    // ------------------------------------------------------------------

    /**
     * Le rang touché dans le texte d'un morceau : `caretRangeFromPoint` (WebKit), sinon
     * `caretPositionFromPoint` ; à défaut, ou hors de son texte, le milieu du morceau.
     */
    function rangTouche(b, x, y) {
        var r = null;
        try {
            if (document.caretRangeFromPoint) {
                var rg = document.caretRangeFromPoint(x, y);
                if (rg) r = { n: rg.startContainer, o: rg.startOffset };
            } else if (document.caretPositionFromPoint) {
                var cp = document.caretPositionFromPoint(x, y);
                if (cp) r = { n: cp.offsetNode, o: cp.offset };
            }
        } catch (er) { r = null; }
        if (r && b.firstChild && r.n === b.firstChild) return r.o;
        return Math.floor(String(b.textContent).length / 2);
    }

    /**
     * Un toucher d'outil : `agir` se fait au lever, si le doigt n'a pas glissé (« Couper », lot 5 ;
     * « Rattacher », lot 7).
     */
    function gesteToucher(e, agir) {
        e.preventDefault();
        var feuille = e.currentTarget, x = e.clientX, y = e.clientY, glisse = false;
        try { feuille.setPointerCapture(e.pointerId); } catch (er) { /* sans capture, le lever hors de la feuille n'agit pas */ }
        function bouger(ev) { if (Math.abs(ev.clientX - x) > 8 || Math.abs(ev.clientY - y) > 8) glisse = true; }
        function fin(ev) {
            feuille.removeEventListener('pointermove', bouger);
            feuille.removeEventListener('pointerup', fin);
            feuille.removeEventListener('pointercancel', fin);
            desarmer();
            if (ev.type === 'pointerup' && !glisse) agir();
        }
        feuille.addEventListener('pointermove', bouger);
        feuille.addEventListener('pointerup', fin);
        feuille.addEventListener('pointercancel', fin);
    }

    /** Le point touché est lu au toucher ; la coupe se fait au lever, si le doigt n'a pas glissé. */
    function gesteCoupe(e, id) {
        var decalage = rangTouche(blocs[id], e.clientX, e.clientY);
        gesteToucher(e, function () { couperMorceau(id, decalage); });
    }

    /** La feuille, les compteurs, le bandeau et la lecture, refaits après une coupe ou son annulation. */
    function apresCoupe() {
        etat.erreur = '';
        etat.morceaux = D().morceaux(etat.doc);
        rendreFeuille();
        majPalette(); majBandeau(); rendreLecture(); planifierDessin();
    }

    function couperMorceau(id, decalage) {
        if (!etat.doc || etat.enCours) return;
        var r = D().couper(etat.doc, id, decalage);
        if (!r) { dire(TEXTES_COUPE.unMot); return; }
        // La pile garde le document d'avant et l'étiquette d'origine : l'annulation les rend tels quels.
        etat.coupes.push({ doc: etat.doc, id: id, type: etat.liens[id] || null, parties: r.parties });
        etat.liens = D().liensApresCoupe(etat.liens, id, r.parties);
        // Lot 7 : la première partie prend aussi sa place dans ses liens.
        etat.rattachements = D().rattachementsApresCoupe(etat.rattachements, id, r.parties);
        etat.doc = r.doc;
        apresCoupe();
        enregistrer();
        var M = etat.morceaux;
        dire(TEXTES_COUPE.coupe(M.texte[r.parties[0]], M.texte[r.parties[1]]));
    }

    /** « Annuler la dernière coupe » : les deux parties recollées, l'étiquette d'origine rendue. */
    function annulerCoupe() {
        var c = etat.coupes.pop();
        if (!c || !etat.doc || etat.enCours) { if (c) etat.coupes.push(c); return; }
        // Lot 7 : d'abord défaire les liens qui touchent ses deux parties.
        var avant = Object.keys(etat.rattachements).length;
        etat.rattachements = D().rattachementsSansParties(etat.rattachements, c.parties);
        var defaits = avant > Object.keys(etat.rattachements).length;
        var r = D().recoller(etat.liens, c);
        etat.doc = r.doc;
        etat.liens = r.liens;
        apresCoupe();
        enregistrer();
        dire(TEXTES_COUPE.annulee(etat.morceaux.texte[c.id]) + (defaits ? TEXTES_COUPE.lienDefait : ''));
    }

    // ------------------------------------------------------------------
    // Rattacher (lot 7, revu au lot 12) : deux touchers, dans l'ordre qu'on veut
    // ------------------------------------------------------------------

    /** La feuille marquée, la palette, le bandeau, la lecture et les flèches, refaits après un geste de lien. */
    function apresLien() {
        etat.erreur = '';
        marquerTout();
        majPalette(); majBandeau(); rendreLecture(); planifierDessin();
    }

    /**
     * Un toucher, « Rattacher » en main (lot 12). Sans choix : le morceau est choisi. Avec : un AUTRE
     * morceau est joint au choisi (leurs groupes se rejoignent, lus dans l'ordre du document) ; le MÊME
     * morceau se détache s'il est rattaché, sinon le choix s'annule. Deux membres d'un même groupe : rien
     * ne change, et cela se dit.
     */
    function toucherLien(id) {
        if (!etat.doc || etat.enCours) return;
        var c = etat.choix;
        if (!c) {
            etat.choix = id;
            apresLien();
            dire(TEXTES_LIEN.choisi(mots(id)));
            return;
        }
        etat.choix = null;
        if (id === c) {
            if (!D().estRattache(etat.rattachements, id)) { apresLien(); dire(TEXTES_LIEN.annule); return; }
            var d = D().detacher(etat.doc, etat.rattachements, etat.liens, id);
            etat.rattachements = d.rattachements;
            etat.liens = d.liens;
            apresLien();
            enregistrer();
            dire(TEXTES_LIEN.defait(mots(id)));
            return;
        }
        var r = D().joindre(etat.doc, etat.rattachements, etat.liens, c, id);
        if (r.rien) { apresLien(); dire(TEXTES_LIEN.rien); return; }
        etat.rattachements = r.rattachements;
        etat.liens = r.liens;
        apresLien();
        enregistrer();
        var M = D().morceauxLus(etat.doc, etat.rattachements);
        dire(TEXTES_LIEN.lie(M.texte[r.tete])
            + (r.reportee ? TEXTES_LIEN.reportee(D().TYPE[r.reportee].nom) : '')
            + (r.retiree ? TEXTES_LIEN.etiquetteRetiree(D().TYPE[r.retiree].nom) : ''));
    }

    // ------------------------------------------------------------------
    // Les flèches : de l'étiquette en main vers ses morceaux visibles
    // ------------------------------------------------------------------

    function planifierDessin() {
        if (dessinPrevu) return;
        dessinPrevu = true;
        requestAnimationFrame(function () { dessinPrevu = false; dessiner(); });
    }

    function proche(R, px, py) { return { x: Math.min(Math.max(px, R.x), R.x + R.w), y: Math.min(Math.max(py, R.y), R.y + R.h) }; }

    function dessiner() {
        var traits = el('dissection-traits'), atelier = el('dissection-atelier'), cv = el('dissection-canevas');
        if (!traits || !atelier || !cv) return;
        traits.textContent = '';
        if (!etat.actif || !etat.doc) return;
        if (etat.actif === 'rattacher') { dessinerLiens(traits, atelier.getBoundingClientRect(), cv.getBoundingClientRect()); return; }
        var it =document.querySelector('#dissection-palette .dissection-etiquette[data-type="' + etat.actif + '"]');
        if (!it) return;
        var a = atelier.getBoundingClientRect(), ir = it.getBoundingClientRect(), c = cv.getBoundingClientRect();
        // La palette défile dans son cadre : une étiquette sortie du cadre envoie ses flèches depuis son bord.
        var pr = el('dissection-palette').getBoundingClientRect();
        var haut = Math.min(Math.max(ir.top, pr.top), pr.bottom), bas = Math.max(Math.min(ir.bottom, pr.bottom), pr.top);
        var C = { x: ir.left - a.left, y: haut - a.top, w: ir.width, h: bas - haut };
        Object.keys(etat.liens).forEach(function (id) {
            if (etat.liens[id] !== etat.actif || !blocs[id]) return;
            var r = blocs[id].getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
            if (cx < c.left || cx > c.right || cy < c.top || cy > c.bottom) return;
            var B = { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
            var s = proche(C, B.x + B.w / 2, B.y + B.h / 2), f = proche(B, C.x + C.w / 2, C.y + C.h / 2);
            var mx = s.x + (f.x - s.x) / 2;
            var p = document.createElementNS(SVG, 'path');
            p.setAttribute('d', 'M' + s.x + ',' + s.y + ' C' + mx + ',' + s.y + ' ' + mx + ',' + f.y + ' ' + f.x + ',' + f.y);
            p.setAttribute('class', 'dissection-trait dis-t-' + etat.actif);
            p.setAttribute('marker-end', 'url(#dissection-pointe-' + etat.actif + ')');
            traits.appendChild(p);
        });
    }

    /**
     * Lot 7, « Rattacher » en main : une flèche de chaque membre vers la tête de son groupe (lot 12), par la
     * gauche des deux morceaux (un membre est le plus souvent juste sous elle, dans la même case), si les
     * deux sont dans le canevas visible.
     */
    function dessinerLiens(traits, a, c) {
        function dedans(r) { var cy = r.top + r.height / 2; return r.right > c.left && r.left < c.right && cy >= c.top && cy <= c.bottom; }
        Object.keys(etat.rattachements).forEach(function (b) {
            var idA = etat.rattachements[b];
            if (!blocs[b] || !blocs[idA]) return;
            var rb = blocs[b].getBoundingClientRect(), ra = blocs[idA].getBoundingClientRect();
            if (!dedans(rb) || !dedans(ra)) return;
            var sx = Math.max(rb.left, c.left) - a.left, sy = rb.top + rb.height / 2 - a.top;
            var fx = Math.max(ra.left, c.left) - a.left, fy = ra.top + ra.height / 2 - a.top;
            // La courbe reste dans le canevas : elle ne passe pas sur la palette.
            var bx = Math.max(c.left - a.left + 4, Math.min(sx, fx) - 18 - Math.min(40, Math.abs(fy - sy) / 6));
            var p = document.createElementNS(SVG, 'path');
            p.setAttribute('d', 'M' + sx + ',' + sy + ' C' + bx + ',' + sy + ' ' + bx + ',' + fy + ' ' + fx + ',' + fy);
            p.setAttribute('class', 'dissection-trait dissection-trait-lien dis-t-rattacher');
            p.setAttribute('data-de', b);
            p.setAttribute('data-vers', idA);
            p.setAttribute('marker-end', 'url(#dissection-pointe-rattacher)');
            traits.appendChild(p);
        });
    }

    // ------------------------------------------------------------------
    // La lecture : « Ta grille, telle que l'application la comprendrait »
    // ------------------------------------------------------------------

    function pts(arr) {
        return arr.map(function (p) {
            return p[0] === p[1] ? formaterNombre(p[0]) + ESPACE_INSECABLE + (p[0] > 1 ? 'pts' : 'pt') : formaterNombre(p[0]) + ' à ' + formaterNombre(p[1]) + ESPACE_INSECABLE + 'pts';
        }).join(', ');
    }

    /**
     * LOT « JE REGARDE » D'« ÉVALUER » (18 nov. 2026, point C.2 de la consigne), BORNÉ AU MODÈLE. Une grille qui ne porte
     * ni points ni niveaux nommés (un nom, une description, une pondération par critère) est lue « en points » et naît
     * en critères analytiques (mesuré le 18 nov. 2026). Le modèle d'« Évaluer une première production » la tient pour
     * jugée par niveaux, avec une échelle qui existe déjà (`tenirPourNiveaux`) : ses critères naissent comme ceux d'une
     * grille composée à la main (`holistique`), sans échelle neuve, sans « Ce que vaut chaque niveau ». Rien ne change
     * pour une grille collée par l'enseignant·e : seul le modèle pose ce drapeau, qui n'entre pas au brouillon.
     */
    function tenuePourNiveaux(R) { return !!etat.echelleExistante && !R.avecNiveaux; }

    /**
     * @param {{attendre?: function(): string}} [o] - `attendre` : ce qui manque encore avant « Créer ma grille » (rien :
     *   la grille peut naître). Le 15 nov. 2026, la grille du modèle se créait après un seul critère étiqueté.
     */
    function tenirPourNiveaux(o) {
        if (!etat.doc || etat.exemple || etat.echelleExistante) return;
        etat.echelleExistante = true;
        etat.attendre = o && typeof o.attendre === 'function' ? o.attendre : null;
        rendreLecture();
    }

    /**
     * « Voir la suite de l'exemple » (décidé le 14 nov. 2026, codé le 18) : le modèle pose lui-même les étiquettes qui
     * restent. Seulement sur une grille que le modèle a ouverte (`tenirPourNiveaux`), ou sur l'exercice de l'exemple
     * (#1281, `voirLaSuite`) ; une étiquette déjà posée reste.
     * @param {Object<string, string>} liens - { idDuMorceau: étiquette }
     */
    function poserEtiquettes(liens) {
        if (!etat.doc || !(etat.echelleExistante || etat.exemple === 'exercice')) return false;
        Object.keys(liens || {}).forEach(function (id) {
            if (blocs[id] && D().TYPE[liens[id]] && !etat.liens[id] && etat.rattachements[id] == null) etat.liens[id] = liens[id];
        });
        marquerTout();
        finSurlignage();
        planifierDessin();
        return true;
    }

    function phraseLogique(b, R) {
        // La phrase d'une grille en niveaux, telle quelle : aucun mot neuf.
        if (R && tenuePourNiveaux(R) && b.logique === 'points') b = { logique: 'niveaux' };
        if (b.logique === 'deux') return 'L’application y lirait les deux logiques : des niveaux nommés, et des points qui s’additionnent' + (b.jusqua != null ? ' jusqu’à ' + formaterNombre(b.jusqua) : '') + '. Ce serait à toi de dire laquelle donne le résultat d’une production.';   // L2, validé G. 19 oct. 19 h 01
        if (b.logique === 'points') return 'L’application y lirait une grille en points : les points de chaque critère s’additionnent' + (b.jusqua != null ? ' jusqu’à un total de ' + formaterNombre(b.jusqua) : '') + '. Aucun niveau n’y est nommé (et l’application n’en inventerait pas).';
        if (b.logique === 'niveaux') return 'L’application y lirait une grille en niveaux : chaque critère se juge par niveau, sans points à additionner.';
        return '';
    }

    /** La case « Réponses possibles et leurs points » d'un critère ; aucune pour une grille tenue pour jugée par niveaux. */
    function ajouterReponses(tr, c, R) {
        if (tenuePourNiveaux(R)) return;
        var tdr = noeud('td');
        if (c.reponses.length) {
            var ulr = noeud('ul', 'dissection-reponses');
            c.reponses.forEach(function (r) {
                var li = noeud('li');
                li.appendChild(noeud('span', 'dissection-pts' + (r.pts.length ? '' : ' dissection-pts-sans'), r.pts.length ? pts(r.pts) : 'sans points'));
                li.appendChild(noeud('span', null, r.desc));
                ulr.appendChild(li);
            });
            tdr.appendChild(ulr);
        } else tdr.appendChild(noeud('span', 'dissection-vide', '—'));
        tr.appendChild(tdr);
    }

    /** La case « Pondération » d'un critère compris : écrite, multipliée (#1109), tirée des points, ou absente. */
    function celluleDePonderation(c) {
        var tdp = noeud('td');
        if (c.pond != null && c.facteur > 0) {
            // #1109 (Grégoire, 10 déc., 7 h 32) : les points de ses réponses sont multipliés ; mots validés par Grégoire le 10 déc. (16 h à 16 h 53).
            tdp.appendChild(document.createTextNode(formaterNombre(c.pond) + ' '));
            tdp.appendChild(noeud('span', 'dissection-deduit', '(points des réponses × ' + formaterNombre(c.facteur) + ')'));
        } else if (c.pond != null) tdp.textContent = formaterNombre(c.pond);
        else if (c.pondDeduite != null) {
            tdp.appendChild(document.createTextNode(formaterNombre(c.pondDeduite) + ' '));
            tdp.appendChild(noeud('span', 'dissection-deduit', '(tirée des points)'));
        } else tdp.appendChild(noeud('span', 'dissection-vide', '—'));
        return tdp;
    }

    function tableComprise(R) {
        var nCol = R.avecNiveaux ? R.niveaux.length : 1;
        var t = noeud('table', 'dissection-table-comprise');
        var thead = noeud('thead'), th = noeud('tr');
        [ 'Critère', 'Pondération' ].forEach(function (x) { var c = noeud('th', null, x); c.scope = 'col'; th.appendChild(c); });
        if (R.avecNiveaux) R.niveaux.forEach(function (n) { var c = noeud('th', null, n); c.scope = 'col'; th.appendChild(c); });
        else if (!tenuePourNiveaux(R)) { var c0 = noeud('th', null, 'Réponses possibles et leurs points'); c0.scope = 'col'; th.appendChild(c0); }
        thead.appendChild(th);
        t.appendChild(thead);
        var tbody = noeud('tbody'), sec = null;
        R.criteres.forEach(function (c) {
            if (c.section && c.section !== sec) {
                sec = c.section;
                var trs = noeud('tr', 'dissection-ligne-section'), tds = noeud('td', null, c.section.nom);
                tds.colSpan = nCol + 2;
                trs.appendChild(tds);
                tbody.appendChild(trs);
            }
            var tr = noeud('tr'), tdn = noeud('td');
            if (c.nom) tdn.appendChild(noeud('div', 'dissection-crit-nom', c.nom));
            else tdn.appendChild(noeud('div', 'dissection-a-nommer', 'Critère à nommer (' + c.numero + ')'));
            if (c.langue) tdn.appendChild(noeud('div', 'dissection-crit-desc', TEXTES_LANGUE.decrit(c)));
            c.desc.forEach(function (d) { tdn.appendChild(noeud('div', 'dissection-crit-desc', d)); });
            if (c.sous.length) {
                var ul = noeud('ul');
                c.sous.forEach(function (s) { ul.appendChild(noeud('li', null, s)); });
                tdn.appendChild(ul);
            }
            tr.appendChild(tdn);
            tr.appendChild(celluleDePonderation(c));
            if (R.avecNiveaux) {
                for (var i = 0; i < nCol; i++) {
                    var cell = c.niv[i], td = noeud('td');
                    if (cell && (cell.desc.length || cell.pts.length)) {
                        if (cell.desc.length) td.appendChild(noeud('div', null, cell.desc.join(' ')));
                        if (cell.pts.length) td.appendChild(noeud('span', 'dissection-pts', pts(cell.pts)));
                    } else td.appendChild(noeud('span', 'dissection-vide', '—'));
                    tr.appendChild(td);
                }
            } else ajouterReponses(tr, c, R);
            tbody.appendChild(tr);
        });
        t.appendChild(tbody);
        return t;
    }

    /**
     * Étape 5 du critère algorithmique : la liste de codes comprise, une rangée par code (code, nom, poids,
     * commentaire). Tout passe par `textContent` : rien de collé n'est interprété. Un poids absent se lit
     * « 1 », comme il s'écrira.
     */
    function tableCodes(R) {
        var t = noeud('table', 'dissection-table-comprise dissection-table-codes');
        var thead = noeud('thead'), th = noeud('tr');
        TEXTES_CODES.colonnes.forEach(function (x) { var c = noeud('th', null, x); c.scope = 'col'; th.appendChild(c); });
        thead.appendChild(th);
        t.appendChild(thead);
        var tbody = noeud('tbody');
        D().codesCompris(R).codes.forEach(function (k) {
            var tr = noeud('tr');
            tr.appendChild(noeud('td', 'dissection-crit-nom', k.code));
            tr.appendChild(k.nom ? noeud('td', null, k.nom) : vide());
            tr.appendChild(noeud('td', null, formaterNombre(k.poids)));
            tr.appendChild(k.commentaire ? noeud('td', 'dissection-code-commentaire', k.commentaire) : vide());
            tbody.appendChild(tr);
        });
        t.appendChild(tbody);
        return t;
        function vide() { var td = noeud('td'); td.appendChild(noeud('span', 'dissection-vide', '—')); return td; }
    }

    // ------------------------------------------------------------------
    // #1098 (Grégoire, 9 déc. 2026, 18 h 16) : une ligne de calcul de la langue, PROPOSÉE comme critère algorithmique.
    // Rien ne se crée sans le geste : « En faire un critère algorithmique » pose l'étiquette « Calcul de la langue » ;
    // « Laisser de côté » pose « À ignorer ». Les deux se changent comme toute étiquette. Le titre et les deux boutons : validés par
    // Grégoire le 10 déc. 2026 (16 h à 16 h 53) ; la phrase de la proposition, les lignes d'état et la description, validées le 11 déc. (8 h 25).
    // ------------------------------------------------------------------

    var TEXTES_LANGUE = {
        titre: 'Une ligne ressemble à un calcul de la langue',
        lu: function (p) {
            var nombres = [];
            if (p.lu.ponderation != null) nombres.push('sur ' + formaterNombre(p.lu.ponderation));
            if (p.lu.facteur != null) nombres.push('facteur ' + formaterNombre(p.lu.facteur));
            return '« ' + D().premiersMots(p.t) + ' » : l’application peut en faire un critère algorithmique (les erreurs divisées par les mots' +
                (nombres.length ? ', ' + nombres.join(', ') : '') + ').';
        },
        accepter: 'En faire un critère algorithmique',
        laisser: 'Laisser de côté',
        acceptee: function (t) { return '« ' + t + ' » porte l’étiquette « Calcul de la langue » : elle deviendra un critère algorithmique.'; },
        laissee: function (t) { return '« ' + t + ' » porte l’étiquette « À ignorer ». Une autre étiquette la remplace en tout temps.'; },
        decrit: function (c) {
            return 'Critère algorithmique : les erreurs divisées par les mots' + (c.langue.facteur != null ? ', facteur ' + formaterNombre(c.langue.facteur) : '');
        }
    };

    function rendrePropositions() {
        var z = el('dissection-propositions');
        if (!z) return;
        z.textContent = '';
        if (!etat.doc || etat.exemple) return;
        D().propositionsLangue(etat.doc, etat.liens, etat.rattachements).forEach(function (p) {
            var bloc = noeud('div', 'dissection-proposition');
            bloc.setAttribute('data-proposition', p.id);
            bloc.appendChild(noeud('p', 'dissection-proposition-titre', TEXTES_LANGUE.titre));
            bloc.appendChild(noeud('p', null, TEXTES_LANGUE.lu(p)));
            var actions = noeud('div', 'dissection-proposition-actions');
            [['accepter', 'langue', 'btn btn-principal'], ['laisser', 'ignorer', 'btn btn-secondaire']].forEach(function (x) {
                var b = noeud('button', x[2], TEXTES_LANGUE[x[0]]);
                b.type = 'button';
                b.setAttribute('data-action', 'materielDissection.repondreLangue');
                b.setAttribute('data-param', p.id);
                b.setAttribute('data-param2', x[1]);
                actions.appendChild(b);
            });
            bloc.appendChild(actions);
            z.appendChild(bloc);
        });
    }

    /** La réponse à une proposition : l'étiquette posée sur la partie, puis tout se relit, comme après un geste de la légende. */
    function repondreLangue(id, type) {
        if (!etat.doc || (type !== 'langue' && type !== 'ignorer') || etat.liens[id] || etat.rattachements[id] != null) return;
        if (etat.morceaux.texte[id] == null) return;
        etat.liens[id] = type;
        marquer(id);
        majPalette();
        rendreLecture();
        enregistrer();
        dire((type === 'langue' ? TEXTES_LANGUE.acceptee : TEXTES_LANGUE.laissee)(mots(id)));
        planifierDessin();
    }

    function rendreLecture() {
        var cs = el('dissection-constats'), cp = el('dissection-comprise'), sp = el('dissection-sans-place'), lg = el('dissection-logique');
        if (!cs || !cp || !sp || !lg || !etat.doc) return;
        var R = lire(), b = D().bilan(R);
        cs.textContent = ''; cp.textContent = ''; sp.textContent = ''; lg.textContent = '';
        lg.classList.add('u-hide');
        rendrePropositions();
        rendreCreer(R);
        if (!Object.keys(etat.liens).length) {
            cp.appendChild(noeud('p', 'dissection-vide', TEXTES_LEGENDE.lectureVide));
            return;
        }
        rendreSansPlace(sp, R);
        if (D().estListeDeCodes(R)) {
            cs.appendChild(noeud('span', 'dissection-constat', pluriel(R.codes.length, 'code', 'codes')));
            cs.appendChild(noeud('span', 'dissection-constat', pluriel(R.sansEtiquette, 'partie sans étiquette', 'parties sans étiquette')));
            if (R.codes.length) cp.appendChild(tableCodes(R));
            return;
        }
        var phrase = phraseLogique(b, R);
        if (phrase) { lg.textContent = phrase; lg.classList.remove('u-hide'); }
        rendreConstats(cs, R, b);
        if (R.description.length) cp.appendChild(noeud('p', 'dissection-crit-desc', R.description.join(' ')));
        if (!R.criteres.length) {
            cp.appendChild(noeud('p', 'dissection-vide', TEXTES_LEGENDE.aucunCritere));
        } else {
            cp.appendChild(tableComprise(R));
        }
    }

    function rendreSansPlace(sp, R) {
        if (!R.sansPlace.length) return;
        sp.appendChild(noeud('p', null, 'Ces parties ont une étiquette, mais l’application ne saurait pas où les ranger :'));
        var ul = noeud('ul');
        R.sansPlace.forEach(function (s) { ul.appendChild(noeud('li', null, '« ' + s.t + ' » (' + D().TYPE[s.type].nom + ') : ' + s.raison)); });
        sp.appendChild(ul);
    }

    // ------------------------------------------------------------------
    // Créer (lot 2a) : le bouton, ou ce qui l'empêche
    // ------------------------------------------------------------------

    function nomsGrilles() {
        if (etat.exemple) return [];   // l'exemple ne se crée pas : le nom d'une grille existante ne le bloque pas
        try {
            return (db.getSync(cle('grillesTemplates'), []) || []).map(function (g) { return g && g.nom; }).filter(Boolean);
        } catch (err) { return []; }
    }

    // Textes de Claude Code, validé G. 18 oct. ; « Avant de créer, il reste : » est celui de la 1.203.
    var TEXTES_CREER = {
        bouton: 'Créer ma grille',
        enCours: 'Création…',
        nom: 'Nom de ta grille',
        raisons: 'Avant de créer, il reste :',
        // Lot 9, validé G. 18 oct. 20 h 08 : ce qui manque sans empêcher de créer.
        aCompleter: 'Tu pourras créer ta grille, puis compléter dans « Grilles de critères » :',
        // Lot 2b : le choix (logique « les deux » seulement) et le tableau des niveaux.
        choix: 'Le résultat d’une production viendrait :',
        choixPoints: 'des points',
        choixNiveaux: 'des niveaux de performance',   // 14 nov. 2026 (règle 6 : « niveau de performance »)
        niveaux: 'Ce que vaut chaque niveau',
        niveauxAide: 'Pour chaque niveau : la plage de notes qu’il couvre, et la note qu’une production reçoit à ce niveau.',
        de: 'de',
        a: 'à',
        note: 'note retenue',
        pourcent: '%'
    };

    /** Le nom tapé (C3), ou `undefined` tant que l'enseignant n'a pas touché au champ : le Titre étiqueté vaut. */
    function nomTape() { return etat.nomSaisi == null ? undefined : etat.nomSaisi; }

    function creation(R) {
        var c = D().creation(R, { nomsGrilles: nomsGrilles() }, nomTape(), { compte: etat.compte, valeurs: etat.valeurs });
        // Le modèle d'« Évaluer » (`tenirPourNiveaux`) : ce qu'il attend encore s'ajoute aux raisons, et retient le bouton.
        var attendu = '';
        try { attendu = etat.echelleExistante && etat.attendre ? etat.attendre() : ''; } catch (e) { attendu = ''; }
        if (attendu) c.raisons = c.raisons.concat([attendu]);
        return c;
    }

    /**
     * Lot 2b : « Le résultat d'une copie viendrait : des points / des niveaux », pour une grille qui a
     * les deux seulement ; « des points » coché par défaut (décision de Grégoire, 18 oct., 7 h 31).
     */
    function champChoix() {
        var fs = noeud('fieldset', 'dissection-creer-choix');
        fs.id = 'dissection-creer-choix';
        fs.setAttribute('data-tooltip', 'materiel-compte');   // C10
        fs.appendChild(noeud('legend', null, TEXTES_CREER.choix));
        [['points', TEXTES_CREER.choixPoints], ['niveaux', TEXTES_CREER.choixNiveaux]].forEach(function (o) {
            var lab = noeud('label', 'dissection-creer-option');
            var r = noeud('input');
            r.type = 'radio';
            r.name = 'dissection-compte';
            r.id = 'dissection-compte-' + o[0];
            r.value = o[0];
            r.checked = etat.compte === o[0];
            r.addEventListener('change', function () {
                if (!r.checked) return;
                etat.compte = o[0];
                etat.erreur = '';
                rendreCreer(lire());
                enregistrer();
            });
            lab.appendChild(r);
            lab.appendChild(noeud('span', null, o[1]));
            fs.appendChild(lab);
        });
        return fs;
    }

    /** Un champ de saisie d'un niveau : vide, sauf ce que l'enseignant y a tapé (décision du 18 oct., 8 h 43). */
    function champNiveau(cleNiv, quoi, id, libelle, nomNiveau, sansUnite) {
        var bloc = noeud('span', 'dissection-niveau-champ');
        var lab = noeud('label');
        lab.setAttribute('for', id);
        lab.appendChild(noeud('span', 'u-lecteur-ecran', nomNiveau + ', '));
        lab.appendChild(document.createTextNode(libelle));
        var c = noeud('input', 'controle-form');
        c.id = id;
        c.type = 'text';
        c.inputMode = 'decimal';
        c.autocomplete = 'off';
        c.value = (etat.valeurs[cleNiv] && etat.valeurs[cleNiv][quoi]) || '';   // .value : jamais du HTML
        c.addEventListener('input', function () {
            if (!etat.valeurs[cleNiv]) etat.valeurs[cleNiv] = {};
            etat.valeurs[cleNiv][quoi] = c.value;
            etat.erreur = '';
            rendreActions(creation(lire()));
            enregistrerBientot();
        });
        c.addEventListener('change', enregistrer);
        bloc.appendChild(lab);
        bloc.appendChild(c);
        if (!sansUnite) bloc.appendChild(noeud('span', 'dissection-niveau-unite', TEXTES_CREER.pourcent));
        return bloc;
    }

    /**
     * Lot 2b : « Ce que vaut chaque niveau », une rangée par niveau dans l'ordre lu, son nom tel
     * qu'étiqueté, puis « de … à … % » et « note retenue … % ». Rien de proposé ni de calculé, même
     * quand des points sont écrits par niveau. Les `id` suivent le rang du niveau.
     */
    function tableauNiveaux(R) {
        var fs = noeud('fieldset', 'dissection-creer-niveaux');
        fs.id = 'dissection-creer-niveaux';
        fs.appendChild(noeud('legend', null, TEXTES_CREER.niveaux));
        fs.appendChild(noeud('p', 'dissection-creer-niveaux-aide', TEXTES_CREER.niveauxAide));
        var cles = D().clesNiveaux(R);
        R.niveaux.forEach(function (nom, i) {
            var rangee = noeud('div', 'dissection-niveau');
            rangee.appendChild(noeud('span', 'dissection-niveau-nom', nom));
            var plage = noeud('span', 'dissection-niveau-plage');
            plage.appendChild(champNiveau(cles[i], 'min', 'dissection-niv-' + i + '-min', TEXTES_CREER.de, nom, true));   // « de … à … % »
            plage.appendChild(champNiveau(cles[i], 'max', 'dissection-niv-' + i + '-max', TEXTES_CREER.a, nom));
            rangee.appendChild(plage);
            rangee.appendChild(champNiveau(cles[i], 'note', 'dissection-niv-' + i + '-note', TEXTES_CREER.note, nom));
            fs.appendChild(rangee);
        });
        return fs;
    }

    /**
     * C3 (verdict du 18 oct., décision de Grégoire) : le champ « Nom de ta grille », au-dessus du bouton,
     * prérempli avec le Titre étiqueté. Aucun « (2) » ajouté : le nom s'imprime sur le PDF des étudiant·es.
     */
    function champNom(R) {
        var bloc = noeud('div', 'dissection-creer-nom');
        bloc.setAttribute('data-tooltip', 'materiel-nom-grille');   // C9
        var lab = noeud('label', null, TEXTES_CREER.nom);
        lab.setAttribute('for', 'dissection-nom-grille');
        var champ = noeud('input', 'controle-form');
        champ.id = 'dissection-nom-grille';
        champ.type = 'text';
        champ.maxLength = window.materielAssistant.MAX_NOM;
        champ.autocomplete = 'off';
        champ.value = etat.nomSaisi != null ? etat.nomSaisi : D().nomPropose(R);   // .value : jamais du HTML
        champ.addEventListener('input', function () {
            etat.nomSaisi = champ.value;
            etat.erreur = '';
            rendreActions(creation(lire()));
            enregistrerBientot();
        });
        champ.addEventListener('change', enregistrer);
        bloc.appendChild(lab);
        bloc.appendChild(champ);
        return bloc;
    }

    /** Le bouton, ce qui l'empêche (écrit à côté), l'échec d'une écriture. Le champ n'est pas redessiné. */
    function rendreActions(c) {
        var z = el('dissection-creer-actions'), champ = el('dissection-nom-grille');
        if (!z) return;
        z.textContent = '';
        // L'exemple du parcours ne se crée pas : à la place du bouton, la phrase qui le dit (`TEXTES_EXEMPLE.note`).
        var b = etat.exemple ? noeud('p', 'dissection-exemple-note', TEXTES_EXEMPLE.note)
            : noeud('button', 'btn btn-principal', etat.enCours ? TEXTES_CREER.enCours : TEXTES_CREER.bouton);
        if (etat.exemple) b.id = 'dissection-exemple-note';
        else {
            b.type = 'button';
            b.setAttribute('data-action', 'materielDissection.creer');
            b.setAttribute('data-tooltip', 'materiel-creer');   // C11
            b.disabled = c.raisons.length > 0 || etat.enCours;
        }
        z.appendChild(b);
        if (champ) champ.removeAttribute('aria-describedby');
        if (c.raisons.length) {
            var r = noeud('div', 'dissection-creer-raisons');
            r.id = 'dissection-creer-raisons';
            r.appendChild(noeud('strong', null, TEXTES_CREER.raisons));
            var ul = noeud('ul');
            c.raisons.forEach(function (t) { ul.appendChild(noeud('li', null, t)); });
            r.appendChild(ul);
            z.appendChild(r);
            b.setAttribute('aria-describedby', r.id);
            if (champ) champ.setAttribute('aria-describedby', r.id);
        }
        // Lot 9 : les points ou pondérations qui manquent, sous leur intitulé ; ils ne grisent pas le bouton.
        if ((c.aCompleter || []).length) {
            var ac = noeud('div', 'dissection-creer-a-completer');
            ac.id = 'dissection-creer-a-completer';
            ac.appendChild(noeud('strong', null, TEXTES_CREER.aCompleter));
            var ula = noeud('ul');
            c.aCompleter.forEach(function (t) { ula.appendChild(noeud('li', null, t)); });
            ac.appendChild(ula);
            z.appendChild(ac);
        }
        // Lot 2b : les avertissements de `calculs(m)`, tels quels ; ils n'empêchent rien.
        (c.avertissements || []).forEach(function (t) { z.appendChild(noeud('p', 'alerte alerte-attention dissection-creer-avert', t)); });
        if (etat.erreur) {
            var p = noeud('p', 'alerte alerte-erreur', etat.erreur);
            p.setAttribute('role', 'alert');
            z.appendChild(p);
        }
    }

    /**
     * Sous la lecture : rien sans étiquette ; sinon, le choix (logique « les deux »), le tableau des
     * niveaux (en niveaux, lot 2b), le champ du nom, le bouton et ses raisons. Le champ du nom existant
     * est GARDÉ (pas de focus perdu) ; tant qu'on n'y a pas touché, il suit le Titre étiqueté. Le choix
     * et le tableau se refont d'un geste d'étiquetage ou du choix, jamais d'une frappe : leurs valeurs
     * viennent de l'état de la page.
     */
    function rendreCreer(R) {
        var z = el('dissection-creer');
        if (!z) return;
        if (!Object.keys(etat.liens).length) { z.textContent = ''; delete z.dataset.mode; return; }
        // Étape 5 : une liste de codes ne crée pas de grille ; elle va dans un critère existant.
        if (D().estListeDeCodes(R)) { rendreCodes(z, R); return; }
        if (z.dataset.mode === 'codes') { z.textContent = ''; delete z.dataset.mode; }
        var c = creation(R);
        var champ = el('dissection-nom-grille');
        if (!champ) {
            z.textContent = '';
            var zc = noeud('div', 'dissection-creer-saisie');
            zc.id = 'dissection-creer-saisie';
            z.appendChild(zc);
            z.appendChild(champNom(R));
            var actions = noeud('div', 'dissection-creer-actions');
            actions.id = 'dissection-creer-actions';
            z.appendChild(actions);
        } else if (etat.nomSaisi == null) champ.value = D().nomPropose(R);
        // Le choix, touché, n'est pas redessiné (son focus resterait sinon en l'air).
        var saisie = el('dissection-creer-saisie'), choix = el('dissection-creer-choix'), tab = el('dissection-creer-niveaux');
        var deux = D().bilan(R).logique === 'deux';
        if (choix && !deux) saisie.removeChild(choix);
        if (!choix && deux) saisie.insertBefore(champChoix(), saisie.firstChild);
        if (tab) saisie.removeChild(tab);
        if (c.enNiveaux) saisie.appendChild(tableauNiveaux(R));
        rendreActions(c);
    }

    /**
     * « Créer ma grille » : l'écriture de `materielCreation.creer`, puis la confirmation. Un échec
     * affiche son message, et la dissection reste telle quelle pour réessayer. Un second toucher
     * pendant l'écriture est sans effet.
     */
    async function creer() {
        if (etat.enCours || !etat.doc || etat.exemple) return;   // l'exemple n'entre jamais dans les grilles
        var c = creation(lire());
        if (c.raisons.length) { rendreLecture(); return; }
        var doc = etat.doc;
        etat.enCours = true;
        etat.erreur = '';
        rendreLecture();
        var r;
        // Le modèle d'« Évaluer » (`tenirPourNiveaux`) : la grille naît jugée par niveaux, sans échelle neuve.
        var modele = tenuePourNiveaux(lire()) ? Object.assign({}, c.modele, { echelleExistante: true }) : c.modele;
        try { r = await window.materielCreation.creer(modele); } finally { if (etat.doc === doc) etat.enCours = false; }
        if (etat.doc !== doc) return;   // la page a changé de grille pendant l'écriture
        if (r.erreur) {
            etat.erreur = r.erreur;
            rendreLecture();
            var b = document.querySelector('[data-action="materielDissection.creer"]');
            if (b) b.focus();
            return;
        }
        window.materiel.montrerCreee(r.resume);
    }

    // ------------------------------------------------------------------
    // Étape 5 du critère algorithmique (22 oct. 2026) : une liste de codes va dans un critère existant.
    // Consigne : `plans de travail/CONSIGNE-LOT-2026-10-22-critere-algorithmique-coller-codes.md`.
    // ------------------------------------------------------------------

    // Textes de Claude Code, validés par Grégoire le 22 oct. 2026 (retouches de Cowork comprises).
    var TEXTES_CODES = {
        colonnes: ['Code', 'Nom', 'Poids', 'Commentaire'],
        ou: 'Où vont ces codes ?',
        ouAide: 'Dans un critère algorithmique qui n’a pas encore de codes. Il garde sa formule et sa pondération ; rien n’est remplacé.',
        aucun: 'Aucun critère algorithmique dans les grilles de ce trimestre. Crée-le d’abord dans « Grilles de critères », puis reviens.',
        choisir: 'le critère qui recevra ces codes',
        bouton: 'Ajouter ces codes',
        enCours: 'Ajout…',
        raisons: 'Avant d’ajouter, il faut :',
        ajoutes: function (r) {
            return pluriel(r.nombre, 'code ajouté', 'codes ajoutés') + ' à « ' + r.critere + ' » (grille « ' + r.grille + ' »). Tu les retrouves dans « Grilles de critères ».';
        }
    };

    function cleDestination(d) { return d.grilleId + '\n' + d.critereId; }

    function destinations() {
        var grilles = [];
        try { grilles = db.getSync(cle('grillesTemplates'), []) || []; } catch (err) { grilles = []; }
        return D().destinationsCodes(grilles, window.materielCreation.reglesCodes());
    }

    /** Le choix du critère : un bouton radio par critère algorithmique ; ceux qui ne peuvent pas recevoir la liste, grisés, leur motif dessous. */
    function champDestination(dests) {
        var fs = noeud('fieldset', 'dissection-creer-choix dissection-destinations');
        fs.id = 'dissection-destinations';
        fs.appendChild(noeud('legend', null, TEXTES_CODES.ou));
        fs.appendChild(noeud('p', 'dissection-creer-niveaux-aide', TEXTES_CODES.ouAide));
        if (!dests.length) { fs.appendChild(noeud('p', 'dissection-vide', TEXTES_CODES.aucun)); return fs; }
        dests.forEach(function (d, i) {
            var lab = noeud('label', 'dissection-creer-option' + (d.motif ? ' dissection-option-refusee' : ''));
            var r = noeud('input');
            r.type = 'radio';
            r.name = 'dissection-destination';
            r.id = 'dissection-destination-' + i;
            r.value = cleDestination(d);   // .value : jamais du HTML
            r.disabled = !!d.motif;
            r.checked = !d.motif && etat.destination === r.value;
            r.addEventListener('change', function () {
                if (!r.checked) return;
                etat.destination = r.value;
                etat.erreur = '';
                etat.codesAjoutes = null;
                rendreActionsCodes(lire());
            });
            lab.appendChild(r);
            var txt = noeud('span', 'dissection-destination-texte');
            txt.appendChild(noeud('span', 'dissection-destination-critere', '« ' + d.critere + ' »'));
            txt.appendChild(noeud('span', 'dissection-destination-grille', d.grille));
            if (d.motif) {
                var m = noeud('span', 'dissection-destination-motif', d.motif);
                m.id = 'dissection-destination-motif-' + i;
                r.setAttribute('aria-describedby', m.id);
                txt.appendChild(m);
            }
            lab.appendChild(txt);
            fs.appendChild(lab);
        });
        return fs;
    }

    /** Ce qui empêche l'ajout, avant même de toucher au bouton : la liste, puis le choix. */
    function raisonsCodes(R) {
        var raisons = D().codesCompris(R).raisons.slice();
        var choisie = destinations().some(function (d) { return !d.motif && cleDestination(d) === etat.destination; });
        if (!choisie) raisons.push(TEXTES_CODES.choisir);
        return raisons;
    }

    function rendreActionsCodes(R) {
        var z = el('dissection-creer-actions');
        if (!z) return;
        z.textContent = '';
        var raisons = raisonsCodes(R);
        var b = noeud('button', 'btn btn-principal', etat.enCours ? TEXTES_CODES.enCours : TEXTES_CODES.bouton);
        b.type = 'button';
        b.setAttribute('data-action', 'materielDissection.ajouterCodes');
        b.disabled = raisons.length > 0 || etat.enCours;
        z.appendChild(b);
        if (raisons.length) {
            var r = noeud('div', 'dissection-creer-raisons');
            r.id = 'dissection-creer-raisons';
            r.appendChild(noeud('strong', null, TEXTES_CODES.raisons));
            var ul = noeud('ul');
            raisons.forEach(function (t) { ul.appendChild(noeud('li', null, t)); });
            r.appendChild(ul);
            z.appendChild(r);
            b.setAttribute('aria-describedby', r.id);
        }
        if (etat.codesAjoutes) {
            var ok = noeud('p', 'alerte alerte-succes', TEXTES_CODES.ajoutes(etat.codesAjoutes));
            ok.id = 'dissection-codes-ajoutes';
            ok.setAttribute('role', 'status');
            z.appendChild(ok);
        }
        if (etat.erreur) {
            var p = noeud('p', 'alerte alerte-erreur', etat.erreur);
            p.setAttribute('role', 'alert');
            z.appendChild(p);
        }
    }

    /** La zone de création, en mode « codes » : le choix du critère, puis le bouton et ses raisons. */
    function rendreCodes(z, R) {
        z.textContent = '';
        z.dataset.mode = 'codes';
        var dests = destinations();
        // Un choix qui ne vaut plus (la liste vient d'y entrer, ou la grille a changé) ne reste pas coché.
        if (!dests.some(function (d) { return !d.motif && cleDestination(d) === etat.destination; })) etat.destination = null;
        var zc = noeud('div', 'dissection-creer-saisie');
        zc.id = 'dissection-creer-saisie';
        zc.appendChild(champDestination(dests));
        z.appendChild(zc);
        var actions = noeud('div', 'dissection-creer-actions');
        actions.id = 'dissection-creer-actions';
        z.appendChild(actions);
        rendreActionsCodes(R);
    }

    /**
     * « Ajouter ces codes » : l'écriture de `materielCreation.ajouterCodes`, puis la confirmation, sur place.
     * La dissection reste ouverte ; le critère qui vient de recevoir la liste ne peut plus en recevoir une
     * autre (il a des codes) : un second toucher n'ajoute rien.
     */
    async function ajouterCodes() {
        if (etat.enCours || !etat.doc || etat.exemple) return;
        var R = lire();
        if (raisonsCodes(R).length) { rendreLecture(); return; }
        var parts = etat.destination.split('\n'), doc = etat.doc;
        etat.enCours = true;
        etat.erreur = '';
        etat.codesAjoutes = null;
        rendreLecture();
        var r;
        try { r = await window.materielCreation.ajouterCodes(parts[0], parts[1], D().codesCompris(R).codes); } finally { if (etat.doc === doc) etat.enCours = false; }
        if (etat.doc !== doc) return;
        if (r.erreur) etat.erreur = r.erreur; else etat.codesAjoutes = r.resume;
        rendreLecture();
        // Le focus va à ce qui vient de se passer : la confirmation, ou le bouton à côté de l'échec.
        var cible = r.erreur ? document.querySelector('[data-action="materielDissection.ajouterCodes"]') : el('dissection-codes-ajoutes');
        if (cible) { if (!r.erreur) cible.tabIndex = -1; cible.focus(); }
    }

    /**
     * Lot « étiquette Sous-total » (13 nov. 2026) : une pastille par tranche en écart ; si toutes celles qui se
     * comparent tombent juste, une seule. Textes de la consigne du lot, proposés à Grégoire tels quels.
     */
    function rendreConstatsSousTotaux(constat, sousTotaux) {
        var juges = sousTotaux.filter(function (st) { return st.ok != null; });
        var ecarts = juges.filter(function (st) { return !st.ok; });
        ecarts.forEach(function (st) {
            constat('Sous-total de ' + formaterNombre(st.ecrit) + ' : ses critères donnent ' + formaterNombre(st.somme) + ' : écart', 'dissection-constat-ecart');
        });
        if (juges.length && !ecarts.length) constat('Sous-totaux ✓', 'dissection-constat-ok');
    }

    /** Les constats en pastilles : titre, sections, critères, niveaux, réponses, somme et total, morceaux sans étiquette. */
    function rendreConstats(cs, R, b) {
        function constat(t, cl) { cs.appendChild(noeud('span', 'dissection-constat' + (cl ? ' ' + cl : ''), t)); }
        var secs = [];
        R.criteres.forEach(function (c) { if (c.section && secs.indexOf(c.section) < 0) secs.push(c.section); });
        if (R.titre.length) constat('Titre : ' + R.titre.join(' '));
        if (secs.length) constat(pluriel(secs.length, 'section', 'sections'));
        constat(pluriel(R.criteres.length, 'critère', 'critères') + (R.aNommer ? ', dont ' + R.aNommer + ' à nommer' : ''));
        if (R.avecNiveaux) constat(pluriel(R.niveaux.length, 'niveau', 'niveaux'));
        if (R.nb.descripteur) constat(pluriel(R.nb.descripteur, 'réponse décrite', 'réponses décrites'));
        if (b.totalOk != null) {
            constat('Somme des pondérations : ' + formaterNombre(b.somme) + ' · ton total : ' + formaterNombre(b.total) + (b.totalOk ? ' ✓' : ' : écart'),
                b.totalOk ? 'dissection-constat-ok' : 'dissection-constat-ecart');
        } else if (b.aDesPoids) constat('Somme des pondérations : ' + formaterNombre(b.somme));
        rendreConstatsSousTotaux(constat, b.sousTotaux || []);
        constat(pluriel(R.sansEtiquette, 'partie sans étiquette', 'parties sans étiquette'));
    }

    // ------------------------------------------------------------------
    // Ouvrir, fermer
    // ------------------------------------------------------------------

    function brancher() {
        var contenu = el('dissection-contenu'), vue = el('materiel-dissection');
        if (contenu && !contenu.dataset.dissectionBranche) {
            contenu.addEventListener('pointerdown', surPointeur);
            contenu.dataset.dissectionBranche = '1';
        }
        // Point 2b : le dernier pointeur posé dans l'application (doigt ou stylet, souris) est retenu, sans rien changer à
        // l'écran ; la consigne le suit à l'ouverture de la dissection. Changée au toucher même, elle déplaçait la grille
        // entre l'appui et le lever du doigt (mesuré sous WebKit le 12 nov. : « Couper » et « Rattacher » manquaient leur morceau).
        if (vue && !vue.dataset.consigneBranchee) {
            window.addEventListener('pointerdown', function (e) { appareilVu = e.pointerType === 'mouse' ? 'souris' : 'doigt'; }, { capture: true, passive: true });
            vue.dataset.consigneBranchee = '1';
        }
        appareilALOuverture = appareil();
    }

    /**
     * Relais du 12 nov. 2026, 11 h 25, point 2b : la phrase du milieu de la consigne, au doigt ou à la souris, arrêtée à
     * l'ouverture de la dissection. Sans geste encore, l'appareil : `(pointer: coarse)` (l'iPad, un téléphone) → le doigt ;
     * sinon la souris. Ensuite, le type du dernier pointeur posé dans l'application (un iPad au trackpad passe à la souris,
     * un écran tactile au doigt), à la prochaine ouverture.
     */
    var appareilVu = null, appareilALOuverture = null;
    function appareil() {
        return appareilVu || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 'doigt' : 'souris');
    }

    /**
     * Lot « La carte d'aide dans Apporter mon matériel » (13 nov. 2026) : ce que la page disait de faire, pour la carte
     * (`materiel-aide.js`), mot pour mot. `etapes` : les trois étapes de l'étiquetage (mots de Grégoire, 12 nov., 10 h 31) ;
     * `outil` : la phrase de l'outil en main (« Couper », « Rattacher », un morceau choisi), sinon null. Null sans dissection.
     */
    function consignes() {
        if (!etat.doc) return null;
        var outil = etat.actif === 'couper' ? TEXTES_COUPE.bandeau
            : etat.actif === 'rattacher'
                ? (etat.choix ? TEXTES_LIEN.bandeauChoix(mots(etat.choix), D().estRattache(etat.rattachements, etat.choix)) : TEXTES_LIEN.bandeau)
                : null;
        return {
            outil: outil,
            // #1281 : les trois pas se lisent une fois, jusqu'au premier geste ; ensuite, derrière « Comment étiqueter ? ».
            replie: etat.pasLus && !etat.pasOuverts,
            etapes: [
                TEXTES_LEGENDE.aucune,
                TEXTES_LEGENDE.designe + ' ' + TEXTES_LEGENDE.plusieurs[appareilALOuverture || appareil()] + ' ' + TEXTES_LEGENDE.retirer,
                TEXTES_LEGENDE.lire
            ]
        };
    }

    /** « Comment étiqueter ? » (#1281), dans la carte : les trois pas généraux, montrés de nouveau, ou repliés. */
    function montrerLesPas() {
        if (!etat.doc) return;
        etat.pasLus = true;
        etat.pasOuverts = !etat.pasOuverts;
    }

    /** L'interrupteur de la carte d'aide suit l'écran (13 nov. 2026) : il passe sous l'en-tête de l'étiquetage. */
    function aideSuitLEcran() {
        if (window.MaterielAide) window.MaterielAide.regler();
    }

    /**
     * Ouvre la dissection sur un document disséqué (`materielDissectionLecture.docDepuisPressePapiers`
     * ou `exempleDoc`) : l'accueil se masque, la grille s'affiche sans étiquette. Lot 11 : le collage
     * est un geste, il écrit le brouillon (il remplace celui d'avant). `reprise` : ce que porte un
     * brouillon relu (`reprendre`), qui ne s'écrit pas de nouveau.
     */
    function ouvrir(doc, message, reprise, exemple) {
        var vue = el('materiel-dissection'), accueil = el('materiel-accueil');
        if (!doc || !vue) return false;
        // Une frappe en attente d'une dissection de l'enseignant·e s'écrit avant que l'exemple la remplace dans la page.
        if (minuterieSaisie) enregistrer();
        etat = etatNeuf(doc);
        if (reprise) {
            ['liens', 'coupes', 'rattachements', 'nomSaisi', 'compte', 'valeurs'].forEach(function (k) { etat[k] = reprise[k]; });
        }
        // #1281 : un étiquetage repris a déjà ses gestes ; les trois pas ne se relisent pas.
        etat.pasLus = Object.keys(etat.liens).length > 0;
        etiquetteAmenee = null;
        canevasAAmener = true;
        if (exemple) {
            etat.exemple = exemple;
            if (exemple === 'complet') etat.liens = D().exempleLiens(doc);
        }
        desarmer();
        brancher();
        rendrePalette();
        rendreFeuille();
        majPalette(); majBandeau(); rendreLecture(); planifierDessin();
        if (accueil) accueil.classList.add('u-hide');
        vue.classList.remove('u-hide');
        aideSuitLEcran();
        // Point 1 (iPad, 11 nov.) : la liste des étiquettes s'ouvre en montrant le haut. Après l'affichage : sur une vue
        // masquée, WebKit ignore le geste et rend, au retour, le défilement de la dissection d'avant (mesuré le 12 nov.).
        var pal = el('dissection-palette');
        if (pal) pal.scrollTop = 0;
        majDefilementPalette();
        var n = etat.morceaux.ordre.length;
        dire(message || (exemple ? TEXTES_EXEMPLE[exemple] : null) || (doc.mode === 'table'
            ? 'Tableau collé : ' + pluriel(doc.rows.length, 'rangée', 'rangées') + ', ' + pluriel(n, 'partie', 'parties') + '.'
            // Validé G. 18 oct. 9 h 52 avec « rattachera » ; revu pour le nom de l'outil du lot 7, validé G. 18 oct. 17 h 18.
            : 'Texte collé : ' + pluriel(n, 'ligne', 'lignes') + ', sans tableau. L’application rangera les parties selon leur ordre.'));
        var titre = el('dissection-titre');
        if (titre) titre.focus();   // règle SPA : le focus suit le changement de vue
        if (!reprise) enregistrer();
        return true;
    }

    /** Vrai si une dissection est ouverte dans la page. */
    function estOuverte() { return !!etat.doc; }

    /**
     * Point 5 : l'exemple du parcours, « complet » (toutes ses étiquettes posées) ou « exercice » (sans étiquettes). Il
     * n'écrit rien : ni brouillon, ni grille ; le brouillon de l'enseignant·e reste où il est (`quitterExemple`).
     */
    function ouvrirExemple(complet) {
        return ouvrir(D().exempleDoc(), null, null, complet ? 'complet' : 'exercice');
    }

    /** L'exemple ouvert : 'complet', 'exercice', ou null. */
    function exempleOuvert() { return etat.doc ? etat.exemple : null; }

    /** Les manques de la dissection ouverte, dans l'ordre de « Avant de créer, il reste » (ou « Avant d'ajouter »). */
    function manques(R) {
        if (!D().estListeDeCodes(R)) return creation(R).manques;
        var m = D().codesCompris(R).manques.slice();
        var choisie = destinations().some(function (d) { return !d.motif && cleDestination(d) === etat.destination; });
        if (!choisie) m.push({ sorte: 'destination', texte: TEXTES_CODES.choisir });
        return m;
    }

    /** Le champ sous la lecture que nomme une aide (`cible`), dans la page. */
    function cibleDeLAide(cible) {
        if (cible === 'nom') return el('dissection-nom-grille');
        if (cible === 'suite') return el('dissection-voir-suite');
        if (cible === 'raisons') return el('dissection-creer-raisons');
        if (cible === 'creer') return etat.exemple ? null : document.querySelector('[data-action="materielDissection.creer"], [data-action="materielDissection.ajouterCodes"]');
        if (cible === 'destination') {
            var r = document.querySelector('#dissection-destinations input[type="radio"]:not(:disabled)');
            return r ? (r.closest('label') || r) : el('dissection-destinations');
        }
        if (cible === 'niveaux') {
            var champs = document.querySelectorAll('#dissection-creer-niveaux input');
            for (var k = 0; k < champs.length; k++) if (!String(champs[k].value).trim()) return champs[k];
            return el('dissection-creer-niveaux');
        }
        return null;
    }

    /**
     * L'étiquette que l'aide désigne, amenée au milieu de la liste, une fois par changement : sinon, en haut ou en bas,
     * elle restait sous « ▲ … plus haut » (mesuré sous WebKit le 12 nov. : la flèche et le halo ne la trouvaient pas).
     */
    var etiquetteAmenee = null;

    /**
     * Le morceau que l'aide désigne, amené dans le canevas (lui seul défile, la page ne bouge pas) : défilé de côté hors
     * du canevas, il ne recevait pas de flèche (mesuré à 820 × 1180, le 12 nov.). 13 nov. 2026 : il n'y est amené qu'à
     * l'ouverture de la dissection et quand la personne agit sur la carte (`amenerLeMorceauDesigne`, l'interrupteur) ;
     * jamais à la suite d'un geste dans le canevas, même si le morceau désigné change : la feuille reste où elle est.
     */
    var canevasAAmener = false;
    function amenerLeMorceauDesigne() { canevasAAmener = true; }
    function amenerDansLeCanevas(b) {
        var cv = el('dissection-canevas');
        if (!b || !cv) return;
        var r = b.getBoundingClientRect(), c = cv.getBoundingClientRect(), m = 16;
        if (r.left < c.left + m || r.right > c.right - m) cv.scrollLeft += r.left - c.left - m;
        if (r.top < c.top + m || r.bottom > c.bottom - m) cv.scrollTop += (r.top + r.height / 2) - (c.top + c.height / 2);
    }
    /** Le morceau se voit dans le canevas : son milieu est dans le cadre (défilé hors de lui, il ne se voit pas). */
    function vuDansLeCanevas(b) {
        var cv = el('dissection-canevas');
        if (!b || !cv) return false;
        var r = b.getBoundingClientRect(), c = cv.getBoundingClientRect();
        var x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2;
        return x >= c.left && x <= c.right && y >= c.top && y <= c.bottom;
    }
    /** Vrai si la légende défile dans son cadre (à 661 px et moins, elle s'étale : tout s'y voit). */
    function legendeDefile(pal) {
        return !!pal && getComputedStyle(pal).overflowY !== 'visible' && pal.scrollHeight > pal.clientHeight + 1;
    }
    /** Point 7 : l'étiquette entièrement dans le cadre de la légende (les pastilles sont hors de lui, rien ne la couvre). */
    function dansLeCadre(b, pal) {
        var r = b.getBoundingClientRect(), pr = pal.getBoundingClientRect();
        return r.top >= pr.top - 0.5 && r.bottom <= pr.bottom + 0.5;
    }
    function amenerDansLaListe(b) {
        var pal = el('dissection-palette');
        if (!b || !legendeDefile(pal) || dansLeCadre(b, pal)) return;
        var r = b.getBoundingClientRect(), pr = pal.getBoundingClientRect();
        pal.scrollTop += (r.top + r.height / 2) - (pr.top + pr.height / 2);
    }
    /**
     * Point 6 du relais du 12 nov., 11 h 25 : « rien ne vise ce qui ne se voit pas ». L'étiquette désignée, si la personne a
     * fait défiler la légende au point de la cacher : à sa place, la pastille de son côté (« ▲ … plus haut » ou « ▼ … plus
     * bas »), qui y mène. La flèche et le halo de la carte la suivent ainsi au fil du défilement (le moteur redessine à
     * chaque défilement). `null` si ni l'une ni l'autre ne se voit.
     */
    function etiquetteOuSonChemin(b) {
        var pal = el('dissection-palette');
        if (!b || !legendeDefile(pal) || dansLeCadre(b, pal)) return b;
        var dessus = b.getBoundingClientRect().top < pal.getBoundingClientRect().top;
        var p = el(dessus ? 'dissection-palette-haut' : 'dissection-palette-bas');
        return p && p.classList.contains('est-visible') ? p : null;
    }


    /**
     * #1281 : l'aide de l'exercice sur l'exemple, à la place du premier manque. Tant que la première section n'est pas
     * faite, le pas suivant de l'ordre fixe (`sorte: 'ordre'`) : une étiquette, une partie. La section faite et des
     * parties encore sans étiquette (`sorte: 'sectionFaite'`) : le message validé, et « Voir la suite de l'exemple » sur
     * la page. Tout étiqueté, ou hors de l'exercice : null, l'aide ordinaire reprend.
     */
    function aideDeLExercice(R) {
        var ex = exercice(), T = D().TEXTES_EXERCICE;
        if (!ex) return null;
        var base = { phrase: '', etiquette: null, morceau: null, retirer: false, cible: null };
        if (ex.prochain) {
            var p = ex.prochain;
            return Object.assign(base, { sorte: 'ordre', etiquette: p.type, morceau: p.morceau,
                phrase: T.pas(D().TYPE[p.type].nom, etat.morceaux.texte[p.morceau] || '') + (p.restants > 1 ? T.encore(p.restants) : '') });
        }
        return R.sansEtiquette > 0 ? Object.assign(base, { sorte: 'sectionFaite', cible: 'suite' }) : null;
    }

    /**
     * Point 4 : l'aide pas à pas de la bulle « Ta grille », pour la dissection ouverte (null sinon). `D.aide` sur le
     * PREMIER manque, puis ce qu'elle désigne dans la page : `etiquetteEl` (le bouton de la légende, ou la pastille qui y
     * mène quand il est caché : `etiquetteOuSonChemin`), `morceauEl` (le
     * morceau où toucher, quand l'application le sait ; `morceauVu` : il se voit dans le canevas), `cibleEl` (un champ sous la lecture, ou « Créer ma grille »),
     * `enMain` (l'étiquette à prendre est déjà le surligneur). Rien ne s'écrit.
     */
    function aide() {
        if (!etat.doc) return null;
        var R = lire(), m = manques(R), a = aideDeLExercice(R);
        if (!a) a = D().aide({ doc: etat.doc, liens: etat.liens, rattachements: etat.rattachements, manque: m[0] || null, enCodes: D().estListeDeCodes(R) });
        var b = a.etiquette ? document.querySelector('#dissection-palette .dissection-etiquette[data-type="' + a.etiquette + '"]') : null;
        a.morceauEl = a.morceau && blocs[a.morceau] ? blocs[a.morceau] : null;
        // La légende : amenée quand l'étiquette désignée CHANGE, pas après chaque geste d'étiquetage (13 nov. 2026).
        // Point 6 du relais du 12 nov., 11 h 25 : un défilement de la personne seul ne la ramène pas (elle garde la main
        // sur la légende) ; cachée par lui, la carte vise la pastille qui y mène, jamais l'étiquette hors du cadre.
        if (a.etiquette !== etiquetteAmenee) { etiquetteAmenee = a.etiquette; amenerDansLaListe(b); }
        a.etiquetteEl = etiquetteOuSonChemin(b);
        // Le canevas : une seule fois par demande (l'ouverture, la carte) ; sans morceau désigné, la demande s'éteint.
        if (canevasAAmener) { canevasAAmener = false; amenerDansLeCanevas(a.morceauEl); }
        // `morceauVu` : hors de la vue du canevas, le morceau désigné n'est pas le contour de la carte (`materiel-aide.js`) ;
        // sinon le moteur l'amenait lui-même (`suivreContour`, `scrollIntoView`), et la feuille bougeait sous la personne.
        a.morceauVu = vuDansLeCanevas(a.morceauEl);
        a.cibleEl = a.cible ? cibleDeLAide(a.cible) : null;
        a.enMain = !!a.etiquette && etat.actif === a.etiquette;
        return a;
    }

    /**
     * Lot 11, à l'ouverture de l'onglet : le brouillon lisible rouvre la dissection telle qu'elle était,
     * sans question ('reprise'). Rien ('aucun') : l'accueil. Illisible ('illisible') : l'accueil aussi,
     * et le brouillon n'est PAS effacé (seul un geste de l'enseignant le remplace).
     */
    function reprendre() {
        if (etat.doc || typeof window.cle !== 'function') return 'aucun';
        var b = db.getSync(window.cle(CLE_BROUILLON), null);
        if (b == null) return 'aucun';
        var r = D().lireBrouillon(b);
        if (!r) return 'illisible';
        return ouvrir(r.doc, TEXTES_BROUILLON.reprise, r) ? 'reprise' : 'aucun';
    }

    /**
     * Retour à l'accueil (ou à la confirmation d'une grille créée) : la dissection quitte la page. Son
     * brouillon reste (lot 11) ; seul « Coller une autre grille » l'efface (`oublierBrouillon`).
     */
    function fermer() {
        if (minuterieSaisie) enregistrer();
        etat = etatNeuf(null);
        blocs = {};
        var vue = el('materiel-dissection'), contenu = el('dissection-contenu'), traits = el('dissection-traits');
        if (contenu) contenu.textContent = '';
        if (traits) traits.textContent = '';
        if (vue) vue.classList.add('u-hide');
        dire('');
    }

    // ------------------------------------------------------------------
    // Les gestes à deux temps : un premier toucher arme le bouton, le second agit
    // ------------------------------------------------------------------

    /** Texte de repos et texte armé (« Confirmer : … » : de Claude Code, validé G. 18 oct.). */
    var DEUX_TEMPS = {
        'materielDissection.toutRetirer': { repos: 'Retirer les étiquettes', armee: 'Confirmer : tout retirer' },
        'materielDissection.collerAutre': { repos: 'Coller une autre grille', armee: 'Confirmer : coller une autre grille' }
    };

    /**
     * Tout autre geste (une étiquette, un surlignage, une autre grille) désarme les boutons. 13 nov. 2026 : l'exemple
     * ouvert, « Coller une autre grille » est sa sortie et le dit (`TEXTES_EXEMPLE.quitter`) ; son infobulle, qui parle
     * de retirer la grille, se tait.
     */
    var INFOBULLE_COLLER = 'materiel-coller-autre';
    function desarmer() {
        Object.keys(DEUX_TEMPS).forEach(function (action) {
            var b = document.querySelector('[data-action="' + action + '"]');
            if (!b) return;
            var sortie = action === 'materielDissection.collerAutre' && !!etat.exemple;
            b.removeAttribute('data-confirmer');
            b.textContent = sortie ? TEXTES_EXEMPLE.quitter : DEUX_TEMPS[action].repos;
            if (action !== 'materielDissection.collerAutre') return;
            if (sortie) b.removeAttribute('data-tooltip'); else b.setAttribute('data-tooltip', INFOBULLE_COLLER);
        });
    }

    /** Vrai si ce toucher doit agir : le bouton était armé (ou l'appel ne vient pas d'un bouton). */
    function confirme(bouton, action) {
        if (bouton && bouton.getAttribute && bouton.getAttribute('data-confirmer') !== '1') {
            desarmer();
            bouton.setAttribute('data-confirmer', '1');
            bouton.textContent = DEUX_TEMPS[action].armee;
            return false;
        }
        desarmer();
        return true;
    }

    /**
     * « Coller une autre grille » (C2, relecture du 18 oct.) : sans étiquette posée, retour à l'accueil
     * tout de suite ; dès qu'une étiquette est posée, une coupe faite (lot 5) ou un lien créé (lot 7), un
     * premier toucher demande confirmation.
     */
    function collerAutre(bouton) {
        // L'exemple (13 nov. 2026) : sa sortie, sans confirmation ; rien ne s'efface, la dissection de la personne revient.
        if (etat.exemple) { if (window.materiel) window.materiel.quitterExemple(); return; }
        var travail = Object.keys(etat.liens).length || etat.coupes.length || Object.keys(etat.rattachements).length;
        if (travail && !confirme(bouton, 'materielDissection.collerAutre')) return;
        if (window.materiel) window.materiel.recommencer();
    }

    /** « Retirer les étiquettes » : un premier toucher demande confirmation, le second retire tout. */
    function toutRetirer(bouton) {
        if (!etat.doc || !confirme(bouton, 'materielDissection.toutRetirer')) return;
        etat.liens = {};
        etat.actif = null;
        etat.erreur = '';
        // Lot 2b : les niveaux partent avec leurs étiquettes, et ce qui était saisi pour eux aussi.
        etat.compte = 'points';
        etat.valeurs = {};
        // Lot 5 : les coupes restent, mais une coupe annulée ensuite ne rend plus d'étiquette retirée.
        etat.coupes.forEach(function (c) { c.type = null; });
        // Lot 7 : les liens restent aussi (comme les coupes) ; un choix en cours tombe avec l'outil.
        etat.choix = null;
        marquerTout();
        majPalette(); majBandeau(); rendreLecture(); planifierDessin();
        enregistrer();
        dire('Toutes les étiquettes sont retirées.');
    }

    function initialiser() {
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && etat.actif) terminer(); });
        // Lot 11 : une frappe en attente s'écrit avant que la page parte.
        window.addEventListener('pagehide', function () { if (minuterieSaisie) enregistrer(); });
        window.addEventListener('resize', planifierDessin);
        window.addEventListener('resize', majDefilementPalette);
        window.addEventListener('scroll', planifierDessin, { passive: true });
        var cv = el('dissection-canevas');
        if (cv) cv.addEventListener('scroll', planifierDessin, { passive: true });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialiser);
    else initialiser();

    window.materielDissection = {
        ouvrir: ouvrir,
        ouvrirExemple: ouvrirExemple,
        exempleOuvert: exempleOuvert,
        aide: aide,
        amenerLeMorceauDesigne: amenerLeMorceauDesigne,
        /** Une étiquette de la légende, amenée dans son cadre si elle en est sortie (le parcours « Évaluer » s'en sert). */
        amenerEtiquette: amenerDansLaListe,
        consignes: consignes,
        montrerLesPas: montrerLesPas,
        voirLaSuite: voirLaSuite,
        fermer: fermer,
        reprendre: reprendre,
        estOuverte: estOuverte,
        oublierBrouillon: oublierBrouillon,
        aUnBrouillon: aUnBrouillon,
        choisir: choisir,
        terminer: terminer,
        collerAutre: collerAutre,
        toutRetirer: toutRetirer,
        annulerCoupe: annulerCoupe,
        creer: creer,
        ajouterCodes: ajouterCodes,
        repondreLangue: repondreLangue,
        construireFeuille: construireFeuille,
        /** L'état de la dissection (lecture) — pour les bancs. */
        tenirPourNiveaux: tenirPourNiveaux,
        poserEtiquettes: poserEtiquettes,
        etatCourant: function () { return etat; },
        comprise: function () { return etat.doc ? lire() : null; }
    };
})();
