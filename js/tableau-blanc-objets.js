/* ===============================
   MODULE TABLEAU-BLANC-OBJETS — formes, lignes, tampons, codes, texte et sélection du tableau (lot B2, 28 déc. 2026)

   Le moteur (js/tableau-blanc-moteur.js) tient le canevas, la vue, le Stylo, le Surligneur et la Gomme. Ce module
   porte le reste de la barre d'Annoter sur le tableau sans bord :
   - Formes et Lignes : on glisse d'un coin à l'autre, d'un bout à l'autre ;
   - Polygone : un toucher par sommet, comme dans Annoter ; toucher le premier ferme la forme, Annuler retire le dernier
     sommet, Échap ou un autre outil abandonne. Déplacer ou agrandir le tableau entre deux sommets garde le tracé ;
   - Tampons, symboles et Codes : posés d'un toucher ;
   - Texte : un toucher ouvre une zone de saisie ; toucher un texte avec l'outil Texte le rouvre ; ses quatre
     coins règlent la largeur du bloc, à la saisie et quand il est pris, comme dans Annoter ;
   - Sélection : toucher un objet le prend, glisser dans le vide en prend plusieurs ; on déplace, on agrandit par les
     coins (une ligne : par ses deux bouts), on duplique, on supprime ; la couleur et l'épaisseur de la barre
     s'appliquent à ce qui est pris.

   CE QUI EST PARTAGÉ AVEC ANNOTER, jamais recopié : le dessin (js/annotation-dessin.js, js/annotation-formes.js) et
   ce que la barre sait (`travauxOutils` : outil, couleur, épaisseur, pointes, tampon choisi, images des tampons).
   La forme des objets et leur géométrie sont dans js/tableau-blanc-contenu.js (pur).

   UN GESTE NE CHANGE JAMAIS UN OBJET POSÉ : déplacer ou agrandir remplace l'objet par une copie changée, à son rang
   (`TableauBlancContenu.echanger`) ; Annuler remet l'ancien. Pendant le geste, les objets pris sont retirés de
   l'encre et peints seuls sur le canevas du trait en cours : rien d'autre n'est redessiné.

   LES IMAGES ET CE QUI LEUR EST ATTACHÉ (lot C, 28 déc. 2026). Une image se prend, se déplace, s'agrandit par ses
   coins (proportions gardées), se duplique et se supprime comme le reste. Ce qui commence sur une image lui est
   attaché : ses coordonnées sont dans le repère de l'image (js/tableau-blanc-contenu.js), il la suit sans être
   réécrit. Un objet attaché se prend et se change comme les autres, dans son repère ; il reste attaché.
   Supprimer une image emporte ce qui lui est attaché (un seul geste : Annuler remet le tout) ; la dupliquer le copie.

   LES SIGNES (lot E1, 31 déc. 2026). Un signe se prend par tout son cadre, se déplace, s'agrandit par les coins
   (proportions gardées), TOURNE par une poignée ronde au-dessus de lui (autour du milieu de son cadre ; il s'arrête
   sur les multiples de 15°), se duplique (ses pièces reçoivent des ids neufs) et se supprime. Un schéma (`bloc`) se
   « Déverrouille » : ses pièces deviennent des signes libres ; « Verrouiller » les réunit. Un seul geste chaque fois.

   RÉGLER, ACCROCHER, ALIGNER (lot E2-b, 31 déc. 2026 ; les calculs sont dans js/tableau-blanc-reglages.js). Un signe
   pris seul montre en plus ses poignées de RÉGLAGE, rondes et violettes : ouvrir, étirer, pivoter. Une ligne posée
   seule se prend par ses deux bouts et son milieu (la courbure), sans coins. Un signe déposé sur un plus grand, ou un
   bout de ligne déposé sur un signe, y est ACCROCHÉ : il le suit ; le support visé s'entoure de vert pendant le geste,
   tirer ailleurs décroche. Ce qui suit passe en main avec ce qui est pris (`enMain.accroches`) et revient dans le même
   geste : Annuler remet le tout. L'AIMANT pose les bords et le milieu de ce qu'on déplace sur ceux d'un voisin ; un
   trait rose le montre ; l'accrochage l'emporte ; `env.aimant()` l'éteint.

   Il ne connaît ni la base ni les trimestres. Le moteur lui passe ce dont il a besoin (`env`) :
     scene, objets() → la liste, historique() , vue() → { x, y, z }, versTableau(x, y) → [x, y], demander(quoi),
     modifie(), idNeuf(), peindreObjet(ctx, o), finesse() → pixels de canevas par unité du tableau,
     montre(o) → l'objet se voit (faux : écrit à un autre instant d'une vidéo, lot C3), instantDe(support) → l'instant
     arrêté d'une vidéo, surSelection() → la sélection (ou le tracé d'un polygone) vient de changer, ecritCache() → « Cacher ce qui est écrit » est allumé,
     aimant() → l'aimant est allumé.

   Banc : tests/integration/tableau-blanc-objets.spec.js.
   =============================== */

(function () {
'use strict';

var TOLERANCE = 6;          // px d'écran autour d'un objet pour le toucher à la souris ou au stylet
var TOLERANCE_DOIGT = 14;   // au doigt
var POIGNEE = 5;            // demi-côté d'une poignée dessinée, en px d'écran
var GLISSER_MIN = 4;        // px d'écran avant qu'un appui devienne un glisser
var TOUCHER_MAX = 16;       // px d'écran : en deçà, un contact qui a bougé reste un toucher (le Pencil et le doigt tremblent)
var DECALAGE_COPIE = 16;    // unités du tableau : où se pose une copie par rapport à l'original
var TAILLE_MIN = 6;         // unités du tableau : en dessous, une forme glissée n'est pas posée
var FERMETURE = 14;         // px d'écran : toucher le premier sommet à moins de ceci ferme le polygone (comme dans Annoter)
var FERMETURE_DOIGT = 22;   // au doigt, moins précis
var SOMMETS_CONFONDUS = 3;  // px d'écran : un second toucher au même endroit n'ajoute pas de sommet
var COULEUR_CADRE = '#2f7f8f';
var TIGE = 26;              // px d'écran : la poignée qui tourne un signe, au-dessus de son cadre
var CRAN = 15;              // degrés : un signe qu'on tourne s'arrête sur ces multiples…
var PRES_DU_CRAN = 4;       // …quand il en est à moins de ceci
var COULEUR_REGLAGE = '#7a4fc4';   // les poignées de réglage d'un signe (lot E2-b)
var COULEUR_VISEE = '#2e9d57';     // le support sur lequel on s'apprête à accrocher
var COULEUR_GUIDE = '#d6336c';     // le trait de l'aimant
var MILIEU_PRES = 7;        // px d'écran : une courbure ramenée à moins de ceci du milieu redresse la ligne
var COINS = [[0, 1], [2, 1], [2, 3], [0, 3]];   // les quatre coins d'une boîte [x1, y1, x2, y2] : indices de x et de y

/** Ce module prend-il l'appui, avec l'outil choisi ? (Le Stylo, le Surligneur, la Gomme et Position : le moteur.) */
function prend(outil) {
    if (!outil) return false;
    if (window.travauxOutils.getAutocollantActif()) return true;
    return outil.id === 'selection' || outil.id === 'texte' || outil.type === 'symbole' || outil.type === 'forme';
}

function creer(env) {
    var C = window.TableauBlancContenu;
    var D = function () { return window.annotationDessin; };
    var R = function () { return window.TableauBlancReglages; };
    var E = function () { return window.TableauBlancEtapes; };
    var K = function () { return window.TableauBlancContour; };
    var outils = function () { return window.travauxOutils; };
    var scene = env.scene;

    var selection = [];     // les objets pris (des références dans la liste)
    var glisse = null;      // entre deux étapes : { paires: [{ avant, apres }], debut } ; jamais écrit, un enregistrement ne l'arrête pas
    var enMain = null;      // pendant un déplacement ou un agrandissement : { avant: [objets], apres: [copies] }
    var forme = null;       // la forme en train d'être glissée
    var polygone = null;    // le polygone que l'on trace : { sommets, apercu, color, lineWidth, trait }, en unités du tableau
    var rectangle = null;   // le rectangle de sélection en cours : [x1, y1, x2, y2]
    var contour = null;     // lot E2-d, le contour à points que l'on trace : { pts: [six nombres par point, unités du tableau], tige }
    var retouche = null;    // lot E2-d, le contour dont on retouche les points : { id, i (le point courant) }
    var editeur = null;     // { zone, coins, objet (texte rouvert) | null, x, y, taille, largeur (0 : celle du texte) }
    var ctxMesure = document.createElement('canvas').getContext('2d');

    function reperes() { return D().reperesDe(outils(), window.codesAnnotation || null); }

    /* ----- mesurer, peindre ----- */

    /** La taille d'un texte tel qu'il est dessiné (coupé à sa largeur s'il en a une). */
    function mesurer(texte) {
        var taille = texte.fontSize || 14;
        ctxMesure.font = taille + 'px sans-serif';
        var lignes = [];
        String(texte.text || '').split('\n').forEach(function (l) {
            if (texte.width > 0) D().couperLigne(ctxMesure, l, texte.width).forEach(function (x) { lignes.push(x); });
            else lignes.push(l);
        });
        var large = texte.width > 0 ? texte.width : lignes.reduce(function (m, l) { return Math.max(m, ctxMesure.measureText(l).width); }, taille / 2);
        return { largeur: large, hauteur: lignes.length * taille * 1.3 };
    }

    function peindreTampon(ctx, o, k) {
        if (o.texteTampon) { D().tamponTexte(ctx, o, 1, 1, 1); return; }
        var img = outils().getImageAutocollant(o.autocollantId);
        if (!img) return;
        if (!img.complete) {
            img.addEventListener('load', function () { env.demander({ encre: true, vif: true }); }, { once: true });
            return;
        }
        // Le papier du tableau garde sa couleur en mode sombre : le tampon n'est jamais inversé ici.
        D().tamponImage(ctx, img, o.x, o.y, o.width, o.height, {
            teinte: outils().teinteDuTampon(o.autocollantId, o.tint),
            gardeCouleurs: outils().tamponGardeSesCouleurs(o.autocollantId),
            sombre: false,
            finesse: env.finesse() * (k > 0 ? k : 1)
        });
    }

    /**
     * Peint une forme, un texte ou un tampon sur un contexte déjà placé dans le repère de l'objet.
     * @param {number} [k] - ce que vaut une unité de ce repère en unités du tableau (1 hors d'une image)
     */
    function peindre(ctx, o, k) {
        if (C.estForme(o)) D().forme(ctx, o, 1, 1, 1, reperes());
        else if (C.estTexte(o)) D().texte(ctx, o, 1, 1, 1);
        else if (C.estTampon(o)) peindreTampon(ctx, o, k);
    }

    /** Un objet que l'encre ne doit pas peindre : il est en main, il suit une image en main, ou son texte est en cours de saisie. */
    function estCache(o) {
        if (glisse && glisse.paires.some(function (p) { return p.apres === o; })) return true;   // il se peint en chemin, entre deux étapes
        return (!!enMain && (enMain.avant.indexOf(o) !== -1 || enMain.suiveurs.indexOf(o) !== -1)) || (!!editeur && editeur.objet === o);
    }

    /** Le repère d'un objet de la liste (celui du tableau pour un objet libre). */
    function repere(o) { return C.repereDe(o, env.objets()) || C.REPERE_DU_TABLEAU; }

    /** Ce qu'on peut toucher : ce qui se voit. */
    function ceQuiSeVoit() { return { imagesSeules: !!(env.ecritCache && env.ecritCache()), montre: env.montre }; }

    /* ----- la sélection ----- */

    function prendre(objets) {
        selection = objets.slice();
        env.demander({ vif: true });
        if (env.surSelection) env.surSelection();
    }

    function deselectionner() {
        if (selection.length) prendre([]);
    }

    /**
     * Après Annuler, Rétablir, la gomme, « Effacer le tableau », ou quand une vidéo change d'instant : ne garder pris
     * que ce qui est encore sur le tableau et se voit.
     */
    function purger() {
        var liste = env.objets();
        var restent = selection.filter(function (o) { return liste.indexOf(o) !== -1 && env.montre(o); });
        if (restent.length !== selection.length) prendre(restent);
    }

    /** La boîte d'un objet sur le tableau, épaisseur comprise (un objet attaché : là où son image le montre). */
    function boiteAvecMarge(o) {
        var r = repere(o);
        var b = C.boiteDe(o, mesurer), m = C.margeDe(o);
        return [r.x + (b[0] - m) * r.k, r.y + (b[1] - m) * r.k, r.x + (b[2] + m) * r.k, r.y + (b[3] + m) * r.k];
    }

    /**
     * Les poignées de l'objet pris seul, en unités du tableau : deux bouts pour une ligne, quatre coins sinon. Ceux
     * d'un texte règlent la largeur du bloc, jamais la taille des lettres (comme dans Annoter).
     */
    function poigneesDe(o) {
        var r = repere(o);
        var ici = function (p) { p.x = r.x + p.x * r.k; p.y = r.y + p.y * r.k; return p; };
        if (C.estLigne(o)) return [ici({ bout: 1, x: o.x1, y: o.y1 }), ici({ bout: 2, x: o.x2, y: o.y2 })];
        // Une ligne posée seule : ses deux bouts et sa courbure, rien d'autre (lot E2-b).
        if (C.estSigne(o) && R().ligneSeule(o)) return R().poignees(o);
        // Lot E2-d : pendant la retouche d'un contour, ses points et rien d'autre.
        if (retoucheDe(o)) return K().poignees(o, retouche.i);
        var b = C.boiteDe(o, mesurer);
        var poignees = COINS.map(function (c, i) { return ici({ coin: i, x: b[c[0]], y: b[c[1]] }); });
        if (!C.estSigne(o)) return poignees;
        poignees.push({ tourne: true, x: (b[0] + b[2]) / 2, y: b[1] - TIGE / env.vue().z });
        // Les poignées de réglage viennent en dernier : sous le doigt, elles passent avant un coin.
        return poignees.concat(R().poignees(o));
    }

    /** Ne garde pris que le matériel : images, vidéos et signes (« Cacher ce qui est écrit » vient de s'allumer). */
    function garderLesImages() {
        var restent = selection.filter(C.estMateriel);
        if (restent.length !== selection.length) prendre(restent);
    }

    function poigneeAuPoint(x, y, tolerance) {
        if (selection.length !== 1) return null;
        var trouvee = null;
        poigneesDe(selection[0]).forEach(function (p) {
            if (Math.abs(p.x - x) <= tolerance && Math.abs(p.y - y) <= tolerance) trouvee = p;
        });
        return trouvee;
    }

    /* ----- ce que la barre fait de la sélection ----- */

    function noter(geste) {
        if (!geste) return false;
        env.historique().noter(geste);
        env.demander({ encre: true, vif: true });
        env.modifie();
        return true;
    }

    /** Supprimer une image emporte ce qui lui est attaché, d'un seul geste : Annuler remet le tout. */
    function supprimerSelection() {
        if (!selection.length) return false;
        var liste = env.objets();
        var avecElles = C.attachesA(liste, selection.filter(C.estSupport)).filter(function (o) { return selection.indexOf(o) === -1; });
        var g = C.retirer(liste, selection.concat(avecElles));
        selection = [];
        if (env.surSelection) env.surSelection();
        return noter(g);
    }

    /**
     * Les copies de ce qui est pris, décalées. La copie d'une image emmène une copie de ce qui lui est attaché ; un
     * objet attaché pris seul est copié sur la même image.
     */
    function dupliquerSelection() {
        if (!selection.length) return false;
        var liste = env.objets();
        var images = selection.filter(C.estSupport);
        var copies = [], prises = [], jumeaux = {};
        var copieDe = function (o, dx, dy) {
            var c = C.decale(o, dx, dy);
            c.id = env.idNeuf();
            copies.push(c);
            return c;
        };
        images.forEach(function (image) {
            var c = copieDe(image, DECALAGE_COPIE, DECALAGE_COPIE);
            prises.push(c);
            C.attachesA(liste, [image]).forEach(function (o) { copieDe(o, 0, 0).sur = c.id; });
        });
        selection.forEach(function (o) {
            if (C.estSupport(o) || C.estAttacheA(o, images)) return;
            var k = repere(o).k;
            var c = copieDe(o, DECALAGE_COPIE / k, DECALAGE_COPIE / k);
            // Les pièces de la copie d'un signe ont leurs propres ids : deux pièces n'ont jamais le même.
            if (C.estSigne(c)) { copies[copies.length - 1] = c = window.TableauBlancSignes.avecIdsNeufs(c, env.idNeuf); jumeaux[o.id] = c.id; }
            prises.push(c);
        });
        // L'accrochage d'une copie : à la copie de son support s'il est copié avec elle, sinon au même support, à la
        // place qu'elle a maintenant.
        var parId = R().index(liste);
        copies.filter(R().estAccroche).forEach(function (c) {
            ['acc', 'ac1', 'ac2'].forEach(function (champ) { if (jumeaux[c[champ]]) c[champ] = jumeaux[c[champ]]; });
            R().raccrocher(c, parId);
        });
        var g = C.ajouter(liste, copies);
        prendre(prises);
        return noter(g);
    }

    /** Remplace chaque objet pris par ce que `changer` en rend (ou le garde, si `changer` rend null). */
    function changerLaSelection(changer) {
        var paires = [];
        selection.forEach(function (o) {
            var apres = changer(o);
            if (apres) paires.push({ avant: o, apres: apres });
        });
        if (!paires.length) return false;
        var g = C.echanger(env.objets(), paires.concat(suiteDe(paires)));
        selection = selection.map(function (o) {
            var p = paires.filter(function (x) { return x.avant === o; })[0];
            return p ? p.apres : o;
        });
        return noter(g);
    }

    /**
     * Ce qu'un changement hors geste entraîne (lot E2-b) : un signe changé garde ses supports, à sa nouvelle pose ; ce
     * qu'il porte le suit. Rend les paires de ceux qui suivent.
     */
    function suiteDe(paires) {
        var liste = env.objets(), parId = R().index(liste);
        var avant = paires.map(function (p) { return p.avant; }), apres = paires.map(function (p) { return p.apres; });
        var maintenant = Object.assign({}, parId);
        apres.forEach(function (o) { maintenant[o.id] = o; });
        apres.forEach(function (o) { if (C.estSigne(o)) R().raccrocher(o, maintenant); });
        var suivent = R().suiveurs(liste, avant);
        return R().poses(suivent, avant, apres, parId).map(function (o, i) { return { avant: suivent[i], apres: o }; })
            .filter(function (p) { return p.avant !== p.apres; });
    }

    /* ----- retourner, décrocher, donner une poignée (lot E2-b) ----- */

    function signesPris() { return selection.filter(C.estSigne); }

    /** « Retourner » : chaque signe pris change de sens, sur place. */
    function retourner() {
        return changerLaSelection(function (o) { return C.estSigne(o) ? R().retourne(o) : null; });
    }

    /** « Décrocher » : ce qui est pris ne suit plus rien. */
    function decrocher() {
        // `decroche` rend une copie SANS accrochage : `suiteDe` n'a alors rien à lui remettre.
        return changerLaSelection(function (o) { return R().decroche(o); });
    }

    /** Le signe pris seul, à qui l'atelier peut donner une poignée ; sinon null. */
    function signePourPoignee() {
        return selection.length === 1 && C.estSigne(selection[0]) ? selection[0] : null;
    }

    function donnerPoignee(sorte) {
        return changerLaSelection(function (o) { return C.estSigne(o) ? R().avecPoignee(o, String(sorte || '')) : null; });
    }

    function copieAvec(o, champs) { return Object.assign(JSON.parse(JSON.stringify(o)), champs); }

    function estMarque(o) { return C.estForme(o) && !C.estLigne(o) && !outils().estFormeFermee(o.type); }   // symbole ou code

    function surCouleur(e) {
        var couleur = e && e.detail && e.detail.couleur ? e.detail.couleur : outils().getCouleurActive();
        changerLaSelection(function (o) {
            if (C.estTrait(o)) return o.c === couleur ? null : copieAvec(o, { c: couleur });
            if (C.estTampon(o) || C.estMateriel(o)) return null;   // un signe garde ses couleurs : elles sont dans ses pièces
            return o.color === couleur ? null : copieAvec(o, { color: couleur });
        });
    }

    function surEpaisseur(e) {
        var epaisseur = e && e.detail && e.detail.epaisseur > 0 ? e.detail.epaisseur : outils().getEpaisseurActive();
        changerLaSelection(function (o) {
            if (C.estTrait(o)) return o.e === epaisseur ? null : copieAvec(o, { e: epaisseur });
            if (C.estForme(o) && !estMarque(o)) return o.lineWidth === epaisseur ? null : copieAvec(o, { lineWidth: epaisseur });
            return null;
        });
    }

    /* ----- les schémas : déverrouiller, verrouiller (lot E1) ----- */

    /** Le schéma pris seul, qu'on peut déverrouiller ; sinon null. */
    function schemaPris() {
        var o = selection.length === 1 ? selection[0] : null;
        return o && C.estSigne(o) && o.bloc && o.pieces.length > 0 ? o : null;
    }

    /** L'id du schéma dont un signe pris a été libéré ; sinon null. */
    function schemaOuvert() {
        var libre = selection.filter(function (o) { return C.estSigne(o) && typeof o.b === 'string' && o.b !== ''; })[0];
        return libre ? libre.b : null;
    }

    /** Remplace la liste d'un coup : UN geste, qu'Annuler défait. */
    function remplacerLaListe(apres, pris) {
        var liste = env.objets(), avant = liste.slice();
        liste.length = 0;
        apres.forEach(function (o) { liste.push(o); });
        selection = pris;
        if (env.surSelection) env.surSelection();
        return noter({ type: 'remplacement', avant: avant, apres: apres });
    }

    /** « Déverrouiller » : les pièces du schéma pris deviennent des signes libres, à son rang. Rien n'est pris ensuite. */
    function deverrouiller() {
        var schema = schemaPris();
        if (!schema) return false;
        var liste = env.objets(), rang = liste.indexOf(schema);
        var deja = {};
        liste.forEach(function (o) { if (o !== schema) deja[o.id] = true; });
        var libres = window.TableauBlancSignes.liberer(schema);
        // Un id déjà pris sur le tableau (deux tableaux réunis) : le signe libéré en reçoit un neuf.
        libres.forEach(function (o) { if (deja[o.id]) o.id = env.idNeuf(); deja[o.id] = true; E().commeMembre(o, liste); });
        return remplacerLaListe(liste.slice(0, rang).concat(libres, liste.slice(rang + 1)), []);
    }

    /** « Verrouiller » : tous les signes libérés du même schéma redeviennent un schéma, pris, au rang du plus haut. */
    function verrouiller() {
        var id = schemaOuvert();
        if (!id) return false;
        var liste = env.objets();
        var membres = liste.filter(function (o) { return C.estSigne(o) && o.b === id; });
        var schema = window.TableauBlancSignes.reunir(membres);
        if (!schema) return false;
        if (liste.some(function (o) { return o.id === schema.id && membres.indexOf(o) === -1; })) schema.id = env.idNeuf();
        var dernier = membres[membres.length - 1], apres = [];
        liste.forEach(function (o) {
            if (membres.indexOf(o) === -1) apres.push(o);
            if (o === dernier) apres.push(schema);
        });
        return remplacerLaListe(apres, [schema]);
    }

    /* ----- l'atelier : grouper, dégrouper (lot E2-a) ----- */

    /** Ce qui, parmi ce qui est pris, entre dans un signe (signes, traits du stylo, textes), dans l'ordre du tableau. */
    function membresDuGroupe() {
        var A = window.TableauBlancAtelier;
        return env.objets().filter(function (o) { return selection.indexOf(o) !== -1 && A.entre(o); });
    }

    /**
     * « Grouper » : ce qui est pris devient UN signe, pris, au rang du plus haut. Ce qui n'entre pas dans un signe reste
     * où il est. Un signe pris seul est déjà groupé : il est rendu tel quel (ou fait schéma si `bloc`).
     * @param {{nom?: string, bloc?: boolean}} [options]
     * @returns {Object|null} le signe, ou null si rien ne se groupe
     */
    function grouper(options) {
        options = options || {};
        var membres = membresDuGroupe();
        if (!membres.length) return null;
        if (membres.length === 1 && C.estSigne(membres[0]) && !options.bloc === !membres[0].bloc && !options.sansPoser) return membres[0];
        var id = env.idNeuf();
        var faire = function (objets) { return window.TableauBlancAtelier.grouper(objets, { id: id, nom: options.nom, bloc: options.bloc }); };
        // Un schéma fait sur une surface à étapes les emporte (lot E2-c) ; un signe, lui, se fait de l'étape montrée.
        var signe = (options.bloc && E().schema(membres, env.objets(), faire)) || faire(membres);
        if (!signe) return null;
        // « Garder » sur une surface à étapes : le signe est fait, la surface reste telle quelle, avec ses étapes.
        if (options.sansPoser) return window.TableauBlancSignes.nombreDEtapes(signe) ? signe : window.TableauBlancSignes.sansEtapes(signe);
        E().commeMembre(signe, env.objets());
        var dernier = membres[membres.length - 1], apres = [];
        env.objets().forEach(function (o) {
            if (membres.indexOf(o) === -1) apres.push(o);
            if (o === dernier) apres.push(signe);
        });
        remplacerLaListe(apres, [signe]);
        return signe;
    }

    /** Le signe pris seul qui a plus d'une pièce ; sinon null. */
    function groupePris() {
        var o = selection.length === 1 ? selection[0] : null;
        return o && C.estSigne(o) && window.TableauBlancAtelier.degrouper(o) ? o : null;
    }

    /** « Dégrouper » : les pièces du signe pris deviennent des signes, pris, à son rang. */
    function degrouper() {
        var signe = groupePris();
        if (!signe) return false;
        var liste = env.objets(), rang = liste.indexOf(signe);
        var deja = {};
        liste.forEach(function (o) { if (o !== signe) deja[o.id] = true; });
        var libres = window.TableauBlancAtelier.degrouper(signe);
        libres.forEach(function (o) { if (deja[o.id]) o.id = env.idNeuf(); deja[o.id] = true; E().commeMembre(o, liste); });
        return remplacerLaListe(liste.slice(0, rang).concat(libres, liste.slice(rang + 1)), libres);
    }

    /* ----- les étapes (lot E2-c) : composer dans l'atelier, jouer sur un tableau ----- */

    /** Le glissement en cours finit tout de suite : ce qui glissait est à sa place. */
    function finirGlisse() {
        if (!glisse) return;
        glisse = null;
        env.demander({ encre: true, vif: true });
    }

    /** Ce qui change d'étape glisse jusqu'à sa nouvelle place ; sans mouvement si le système le demande. */
    function glisser(paires) {
        finirGlisse();
        var calme = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!calme) glisse = { paires: paires, debut: performance.now() };
    }

    /** UN geste : chaque paire est échangée ; ce qui était pris le reste, sauf ce qui devient absent. */
    function echangerLesPaires(paires) {
        if (!paires || !paires.length) return false;
        var g = C.echanger(env.objets(), paires);
        selection = selection.map(function (o) {
            var p = paires.filter(function (x) { return x.avant === o; })[0];
            return p ? p.apres : o;
        }).filter(function (o) { return !o.cache; });
        if (env.surSelection) env.surSelection();
        return noter(g);
    }

    function ajouterEtape() { finirGlisse(); return echangerLesPaires(E().ajouter(env.objets())); }
    function retirerEtape() { finirGlisse(); return echangerLesPaires(E().retirer(env.objets())); }
    function cacherALEtape() { finirGlisse(); return echangerLesPaires(E().cacher(env.objets(), selection)); }

    /** Remontre un signe absent de l'étape montrée ; il est pris. */
    function remontrerALEtape(id) {
        finirGlisse();
        var paires = E().remontrer(env.objets(), String(id));
        if (!paires) return false;
        selection = [];
        var fait = echangerLesPaires(paires);
        prendre([paires[0].apres]);
        if (env.surSelection) env.surSelection();
        return fait;
    }

    /** Dans l'atelier : passer à l'étape d'avant (`pas` = -1) ou d'après (1). Tout ce qui change glisse. */
    function changerDEtape(pas) {
        var e = E().etat(env.objets());
        var paires = e ? E().aller(env.objets(), e.j + pas) : null;
        if (!paires) return false;
        glisser(paires);
        return echangerLesPaires(paires);
    }

    /** Sur un tableau : le schéma à étapes qu'on joue passe à l'étape d'avant ou d'après. */
    function jouerLeSchema(pas) {
        var schema = E().porteur(env.objets(), selection);
        if (!schema) return false;
        var apres = window.TableauBlancSignes.aLEtape(schema, E().montree(schema) + pas);
        if (apres === schema) return false;
        var paires = [{ avant: schema, apres: apres }];
        glisser(paires);
        return echangerLesPaires(paires);
    }

    /** Où en sont les étapes : celles de la surface (atelier) et celles du schéma qu'on joue. */
    function etatDesEtapes() {
        var liste = env.objets(), schema = E().porteur(liste, selection);
        return {
            surface: E().etat(liste),
            absents: E().absents(liste).map(function (o) { return { id: o.id, nom: String(o.nom || '') }; }),
            schema: schema ? { id: schema.id, nom: String(schema.nom || ''), n: window.TableauBlancSignes.nombreDEtapes(schema), j: E().montree(schema) } : null,
            peutCacher: !!E().etat(liste) && selection.some(function (o) { return C.estSigne(o) && !o.cache; }),
            glisse: !!glisse
        };
    }

    /** `liste` sans ce qui est en train de glisser. */
    function sansCeQuiGlisse(liste) {
        return glisse ? liste.filter(function (o) { return !glisse.paires.some(function (p) { return p.apres === o; }); }) : liste;
    }

    /** Ce qui glisse entre deux étapes, peint là où il en est ; à l'arrivée, il rejoint le reste. */
    function peindreLeGlissement(ctx) {
        var u = (performance.now() - glisse.debut) / E().DUREE;
        if (u >= 1) { finirGlisse(); return; }
        glisse.paires.forEach(function (p) { env.peindreObjet(ctx, E().entre(p.avant, p.apres, u)); });
        env.demander({ vif: true });
    }

    window.addEventListener('travaux-couleur-change', surCouleur);
    window.addEventListener('travaux-epaisseur-change', surEpaisseur);

    /* ----- poser d'un toucher : tampon, symbole, code ----- */

    function tamponNeuf(autocollantId, x, y) {
        var def = outils().getAutocollant ? outils().getAutocollant(autocollantId) : null;
        if (def && def.texteTampon) {
            return { id: env.idNeuf(), k: 'tampon', autocollantId: autocollantId, texteTampon: def.texteTampon, x: x, y: y - 11, width: def.texteTampon.length * 14, height: 26 };
        }
        var img = outils().getImageAutocollant(autocollantId);
        var proportion = img && img.naturalWidth && img.naturalHeight ? img.naturalHeight / img.naturalWidth : 1;
        var large = 0.04 * outils().RESOLUTION_REFERENCE;   // la taille d'un tampon d'Annoter sur une page de référence
        var haut = large * proportion;
        var o = { id: env.idNeuf(), k: 'tampon', autocollantId: autocollantId, x: x - large / 2, y: y - haut / 2, width: large, height: haut };
        var teinte = outils().obtenirCouleurCategorieAutocollant(autocollantId);
        if (teinte) o.tint = teinte;
        return o;
    }

    function marqueNeuve(outil, x, y) {
        var demi = (outil.taille || 30) / 2;
        var o = { id: env.idNeuf(), k: 'forme', type: outil.id, color: outil.couleurBouton || '#888888', lineWidth: 3, x1: x - demi, y1: y - demi, x2: x + demi, y2: y + demi };
        if (outil.icone && !/^errfr_/.test(outil.id)) o.icone = outil.icone;
        return o;
    }

    /**
     * L'objet neuf, attaché à l'image ou à la vidéo qui est sous le point (x, y) s'il y en a une : ce qui commence
     * dessus, ou dans la marge ouverte d'une vidéo, la suit ; sur une vidéo il est lié à l'instant arrêté.
     */
    function surSonImage(o, x, y) {
        var a = C.attacheAuPoint(env.objets(), x, y);
        return a ? C.attache(o, a.support, env.instantDe(a.support), a.enMarge) : o;
    }

    /** Un texte neuf touché dans une marge y tient : il va à la ligne à son bord droit. Ailleurs, il n'a pas de largeur. */
    function editeurNeuf(zone, x, y) {
        var taille = outils().getTailleTexte() || 14;
        var e = { zone: zone, objet: null, x: x, y: y, taille: taille, largeur: 0 };
        var a = C.attacheAuPoint(env.objets(), x, y - taille / 2);
        if (!a || !a.enMarge) return e;
        var b = C.boiteDeLaMarge(a.support), blanc = (b[2] - b[0]) * 0.04;
        // Touché près du bord droit, il commence plus à gauche : au moins la moitié de la marge pour écrire.
        e.x = Math.max(b[0] + blanc, Math.min(x, (b[0] + b[2]) / 2));
        e.largeur = Math.round((b[2] - blanc - e.x) * 10) / 10;
        return e;
    }

    function poser(g) {
        var id = outils().getAutocollantActif();
        var o = id ? tamponNeuf(id, g.m[0], g.m[1]) : marqueNeuve(g.outil, g.m[0], g.m[1]);
        noter(C.ajouter(env.objets(), [surSonImage(o, g.m[0], g.m[1])]));
    }

    /* ----- le polygone, sommet par sommet ----- */

    function ecartEcran(a, b) { return Math.hypot(a.x - b.x, a.y - b.y) * env.vue().z; }

    function sommetEn(m) { return { x: Math.round(m[0] * 10) / 10, y: Math.round(m[1] * 10) / 10 }; }

    /** Le tracé a gagné ou perdu un sommet : il se repeint, et « Annuler » suit. */
    function traceChange() {
        env.demander({ vif: true });
        if (env.surSelection) env.surSelection();
    }

    /** Un contact se lève : un sommet de plus, là où il s'est posé (un vrai glisser : là où il se lève). */
    function poserSommet(g) {
        var s = sommetEn(g.loin ? g.fin : g.m);
        if (!polygone) {
            polygone = { sommets: [s], apercu: null, color: outils().getCouleurActive(), lineWidth: outils().getEpaisseurActive(), trait: outils().traitPourFormeFermee(g.outil) };
            traceChange();
            return;
        }
        polygone.apercu = null;
        var sommets = polygone.sommets;
        if (ecartEcran(s, sommets[0]) <= (g.source === 'touch' ? FERMETURE_DOIGT : FERMETURE)) {
            // Moins de trois sommets : toucher le premier ne ferme rien, et n'en pose pas un autre.
            if (sommets.length >= 3) fermerPolygone();
            else env.demander({ vif: true });
            return;
        }
        if (ecartEcran(s, sommets[sommets.length - 1]) > SOMMETS_CONFONDUS) sommets.push(s);
        traceChange();
    }

    /** La forme est posée ; le premier sommet décide de l'image à laquelle elle s'attache. */
    function fermerPolygone() {
        var p = polygone;
        polygone = null;
        var o = Object.assign({ id: env.idNeuf(), k: 'forme', type: 'polygone', color: p.color, lineWidth: p.lineWidth, sommets: p.sommets },
            window.annotationFormes.cadreDesSommets(p.sommets));
        if (p.trait) o.trait = p.trait;
        noter(C.ajouter(env.objets(), [surSonImage(o, p.sommets[0].x, p.sommets[0].y)]));
    }

    /** « Annuler » pendant le tracé retire le dernier sommet. Rend faux si aucun polygone ne se trace. */
    function retirerSommet() {
        if (contour) return retirerPoint();
        if (!polygone) return false;
        polygone.sommets.pop();
        polygone.apercu = null;
        if (polygone.sommets.length === 0) polygone = null;
        traceChange();
        return true;
    }

    /** Laisse tomber le polygone non fermé. Rend faux s'il n'y en avait pas. */
    function abandonnerPolygone() {
        if (contour) { contour = null; traceChange(); return true; }
        if (!polygone) return false;
        polygone = null;
        traceChange();
        return true;
    }

    /** La souris ou le stylet passe sans appuyer : le prochain côté le suit. */
    function survol(x, y) {
        if (!polygone) return;
        polygone.apercu = sommetEn(env.versTableau(x, y));
        env.demander({ vif: true });
    }

    function peindrePolygone(ctx, z) {
        var p = polygone;
        ctx.save();
        ctx.strokeStyle = p.color;
        ctx.fillStyle = p.color;
        ctx.lineWidth = p.lineWidth;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        p.sommets.concat(p.apercu || []).forEach(function (s, i) { if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); });
        ctx.stroke();
        // Le premier sommet, plus gros : c'est lui qui ferme la forme.
        ctx.beginPath();
        ctx.arc(p.sommets[0].x, p.sommets[0].y, POIGNEE / z, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    /* ----- le contour à points (lot E2-d) : toucher pose un angle, glisser tire une courbe ----- */

    /** Le contour pris seul dont on retouche les points ; sinon null (la retouche s'éteint dès qu'on prend autre chose). */
    function retoucheDe(o) {
        return retouche && selection.length === 1 && selection[0] === o && o.id === retouche.id && K().estContour(o) ? retouche : null;
    }

    /** « Contour à points » : le prochain toucher pose le premier point. */
    function tracerUnContour() {
        validerTexte();
        abandonnerPolygone();
        deselectionner();
        contour = { pts: [], tige: null };
        traceChange();
        return true;
    }

    /** Le tracé devient un signe, pris. `ferme` : en surface. Moins de deux points : rien n'est posé. */
    function finirLeContour(ferme) {
        if (!contour) return false;
        var pts = contour.pts;
        contour = null;
        var signe = K().signeDe(pts, !!ferme && pts.length >= 18, env.idNeuf());
        traceChange();
        if (!signe) return false;
        var fait = noter(C.ajouter(env.objets(), [signe]));
        if (fait) prendre([signe]);
        return fait;
    }

    /** Un contact se lève : un point de plus. Sur le premier point, le contour se ferme ; sur le dernier, il se termine. */
    function poserPoint(g) {
        var pts = contour.pts, n = pts.length / 6, x = Math.round(g.m[0] * 10) / 10, y = Math.round(g.m[1] * 10) / 10;
        var pres = g.source === 'touch' ? FERMETURE_DOIGT : FERMETURE;
        contour.tige = null;
        if (n >= 3 && ecartEcran({ x: x, y: y }, { x: pts[0], y: pts[1] }) <= pres) { finirLeContour(true); return; }
        if (n >= 2 && ecartEcran({ x: x, y: y }, { x: pts[pts.length - 6], y: pts[pts.length - 5] }) <= pres) { finirLeContour(false); return; }
        if (n >= K().POINTS_MAX) { finirLeContour(false); return; }
        // Un vrai glisser tire les deux tiges du point, à l'opposé l'une de l'autre : une courbe lisse.
        var dx = g.loin && g.fin ? Math.round((g.fin[0] - g.m[0]) * 10) / 10 : 0, dy = g.loin && g.fin ? Math.round((g.fin[1] - g.m[1]) * 10) / 10 : 0;
        pts.push(x, y, -dx || 0, -dy || 0, dx, dy);   // jamais « moins zéro »
        traceChange();
    }

    function retirerPoint() {
        contour.pts.splice(-6, 6);
        contour.tige = null;
        if (!contour.pts.length) contour = null;
        traceChange();
        return true;
    }

    function peindreLeContour(ctx, z) {
        var pts = contour.pts.slice(), t = contour.tige;
        if (t) pts.push(t[0], t[1], t[0] - t[2], t[1] - t[3], t[2] - t[0], t[3] - t[1]);
        ctx.save();
        ctx.strokeStyle = ctx.fillStyle = COULEUR_REGLAGE;
        ctx.lineWidth = 2 / z;
        if (pts.length >= 12) ctx.stroke(new Path2D(K().chemin(pts, false)));
        for (var i = 0; i < pts.length; i += 6) {
            ctx.beginPath();
            ctx.arc(pts[i], pts[i + 1], (i === 0 ? POIGNEE : POIGNEE * 0.6) / z, 0, Math.PI * 2);
            ctx.fill();
        }
        if (t) { ctx.beginPath(); ctx.moveTo(t[0] * 2 - t[2], t[1] * 2 - t[3]); ctx.lineTo(t[2], t[3]); ctx.stroke(); }
        ctx.restore();
    }

    function choisirLePoint(poignee) {
        if (!poignee.contour || !retouche || retouche.i === poignee.i) return;
        retouche.i = poignee.i;
        traceChange();
    }

    /** « Points » : la retouche du contour pris s'allume ou s'éteint. */
    function retoucherLeContour(oui) {
        var o = selection.length === 1 && K().estContour(selection[0]) ? selection[0] : null;
        retouche = oui !== false && o ? { id: o.id, i: 0 } : null;
        traceChange();
        return !!retouche;
    }

    /** Un geste de la retouche sur le point courant : 'ajouter', 'retirer', 'courber', 'fermer', 'surface'. */
    function changerLeContour(quoi) {
        var o = selection[0], r = o ? retoucheDe(o) : null;
        if (!r || ['ajouter', 'retirer', 'courber', 'fermer', 'surface'].indexOf(quoi) === -1) return false;
        var fait = changerLaSelection(function (signe) { return K()[quoi](signe, r.i); });
        if (!fait) return false;
        var n = K().etat(selection[0]).points;
        if (quoi === 'ajouter') r.i = r.i + 1;
        r.i = Math.min(r.i, n - 1);
        traceChange();
        return true;
    }

    /** Ce que la bande montre : le tracé en cours (son nombre de points), le contour pris, la retouche et son point. */
    function etatDuContour() {
        var o = selection.length === 1 ? selection[0] : null, r = o ? retoucheDe(o) : null;
        return { trace: contour ? contour.pts.length / 6 : null, pris: o ? K().etat(o) : null, retouche: !!r, point: r ? r.i : null };
    }

    /** Le signe pris seul est remplacé par `signe` (même id, même place) : UN geste, qu'Annuler défait. */
    function remplacerLeSignePris(signe) {
        if (selection.length !== 1 || !C.estSigne(selection[0]) || !C.estSigne(signe)) return false;
        var avant = selection[0];
        return changerLaSelection(function () { return Object.assign(JSON.parse(JSON.stringify(signe)), { id: avant.id }); });
    }

    function surOutil() {
        if (outils().getAutocollantActif() || outils().getOutilActif().id !== 'polygone') abandonnerPolygone();
    }
    window.addEventListener('travaux-outil-change', surOutil);

    /* ----- le texte ----- */

    /** Une largeur de bloc, dans le repère de l'objet : jamais sous LARGEUR_TEXTE_MIN px d'écran. */
    function largeurDeTexte(largeur, k) {
        return Math.round(Math.max(largeur, window.annotationDessin.LARGEUR_TEXTE_MIN / env.vue().z / k) * 10) / 10;
    }

    function estAGauche(coin) { return COINS[coin][0] === 0; }

    /** Le bloc [gauche, droite] dont un coin est tiré à l'abscisse `x` : le bord opposé ne bouge pas. */
    function blocTire(gauche, droite, aGauche, x, k) {
        var large = largeurDeTexte(aGauche ? droite - x : x - gauche, k);
        return { x: Math.round((aGauche ? droite - large : gauche) * 10) / 10, width: large };
    }

    function placerEditeur() {
        if (!editeur) return;
        var v = env.vue();
        var taille = editeur.taille * v.z;
        editeur.zone.style.left = ((editeur.x - v.x) * v.z) + 'px';
        editeur.zone.style.top = ((editeur.y - editeur.taille - v.y) * v.z) + 'px';
        editeur.zone.style.fontSize = taille + 'px';
        editeur.zone.style.lineHeight = (taille * 1.3) + 'px';
        if (editeur.largeur > 0) editeur.zone.style.width = (editeur.largeur * v.z) + 'px';
        ajusterEditeur();
    }

    function ajusterEditeur() {
        var z = editeur.zone;
        z.style.height = 'auto';
        z.style.height = z.scrollHeight + 'px';
        if (!(editeur.largeur > 0)) {
            z.style.width = 'auto';
            z.style.width = Math.max(z.scrollWidth + 4, window.annotationDessin.LARGEUR_TEXTE_MIN) + 'px';
        }
        editeur.coins.placer();
    }

    /** Un coin de la zone est tiré : le bloc change de largeur, et le texte s'y replie. */
    function tirerLaZone(decalage, largeur) {
        var z = env.vue().z;
        editeur.x = Math.round((editeur.xPris + decalage / z) * 10) / 10;
        editeur.largeur = largeurDeTexte(largeur / z, 1);
        editeur.zone.wrap = 'soft';
        placerEditeur();
    }

    /** Un texte existant se rouvre là où il est montré : attaché à une image, à la place et à la taille qu'elle lui donne. */
    function editeurDuTexte(zone, objet) {
        var r = repere(objet);
        return {
            zone: zone, objet: objet,
            x: r.x + objet.x * r.k, y: r.y + objet.y * r.k,
            taille: (objet.fontSize || 14) * r.k,
            largeur: objet.width > 0 ? objet.width * r.k : 0
        };
    }

    /** Ouvre la zone de saisie : sur un texte existant (`objet`), ou au point touché. */
    function ouvrirEditeur(objet, x, y) {
        validerTexte();
        deselectionner();   // sinon le cadre d'un texte pris reste sous la zone de saisie, à l'ancienne largeur
        var zone = document.createElement('textarea');
        zone.className = 'tableau-zone-texte';
        zone.setAttribute('aria-label', 'Texte du tableau');
        zone.rows = 1;
        zone.value = objet ? objet.text : '';
        zone.style.color = objet ? (objet.color || '') : outils().getCouleurActive();
        editeur = objet ? editeurDuTexte(zone, objet) : editeurNeuf(zone, x, y);
        zone.wrap = editeur.largeur > 0 ? 'soft' : 'off';
        editeur.avant = { x: editeur.x, largeur: editeur.largeur };
        zone.addEventListener('input', ajusterEditeur);
        // PAS de validation à la perte du curseur : sur l'iPad, la zone le perd sitôt ouverte (clavier refusé au Pencil,
        // Griffonner), et une zone vide validée disparaît (essai de Grégoire, 28 déc.). Elle se valide au toucher
        // suivant sur le tableau, à Échap, au changement d'outil et quand le tableau s'enregistre ou se ferme.
        zone.addEventListener('keydown', function (e) {
            e.stopPropagation();
            if (e.key === 'Escape') { e.preventDefault(); validerTexte(); }
        });
        scene.appendChild(zone);
        editeur.coins = window.annotationDessin.coinsDeTexte(zone, {
            prendre: function () { editeur.xPris = editeur.x; },
            tirer: tirerLaZone
        });
        placerEditeur();
        if (objet) env.demander({ encre: true });   // le texte rouvert sort de l'encre le temps de la saisie
        zone.focus();
    }

    /** Ferme la zone de saisie et garde ce qui y est écrit. Un texte vidé est retiré ; Annuler le remet. */
    function validerTexte() {
        var e = editeur;
        if (!e) return;
        editeur = null;
        var ecrit = e.zone.value.replace(/\s+$/, '');
        e.zone.remove();
        e.coins.retirer();
        var elargi = e.largeur !== e.avant.largeur || e.x !== e.avant.x;   // un coin a servi
        var liste = env.objets();
        if (e.objet) {
            if (liste.indexOf(e.objet) === -1 || (ecrit === e.objet.text && !elargi)) { env.demander({ encre: true }); return; }
            var champs = { text: ecrit };
            if (elargi) {
                var r = repere(e.objet);
                champs.x = Math.round((e.x - r.x) / r.k * 10) / 10;
                champs.width = largeurDeTexte(e.largeur / r.k, r.k);
            }
            noter(ecrit ? C.echanger(liste, [{ avant: e.objet, apres: copieAvec(e.objet, champs) }]) : C.retirer(liste, [e.objet]));
            purger();
            return;
        }
        if (!ecrit) return;
        var neuf = { id: env.idNeuf(), k: 'texte', x: Math.round(e.x * 10) / 10, y: Math.round(e.y * 10) / 10, text: ecrit, fontSize: e.taille, color: outils().getCouleurActive() };
        if (e.largeur > 0) neuf.width = e.largeur;
        noter(C.ajouter(liste, [surSonImage(neuf, e.x, e.y - e.taille / 2)]));
    }

    function toucherPourLeTexte(g) {
        var touche = C.objetAuPoint(env.objets(), g.m[0], g.m[1], g.tolerance, mesurer, ceQuiSeVoit());
        if (touche && C.estTexte(touche)) ouvrirEditeur(touche);
        else ouvrirEditeur(null, g.m[0], g.m[1] + (outils().getTailleTexte() || 14) / 2);
    }

    /* ----- les gestes ----- */

    function formeNeuve(outil, m) {
        var o = { id: env.idNeuf(), k: 'forme', type: outil.id, color: outils().getCouleurActive(), lineWidth: outils().getEpaisseurActive(), x1: m[0], y1: m[1], x2: m[0], y2: m[1] };
        var trait = outils().traitPourFormeFermee(outil);
        if (trait) o.trait = trait;
        if (outil.id === 'ondule') { o.amplitude = 6; o.wavelength = 30; }
        if (outil.id === 'pointille') o.tirets = outil.tirets || [6, 4];
        if (outil.id === 'fleche' || outil.id === 'ondule' || outil.id === 'pointille') o.pointes = outils().getFlechePointes();
        return o;
    }

    /**
     * Commence un geste au point d'écran (x, y). Rend le geste, que le moteur garde et repasse à `mouvement`,
     * `terminer` ou `abandonner`.
     */
    function commencer(outil, x, y, source) {
        if (!contour) return commencerSurLesObjets(outil, x, y, source);
        // Lot E2-d : un contour se trace ; chaque contact y pose un point, quel que soit l'outil.
        validerTexte();
        return { objets: true, type: 'objets', source: source, outil: outil, x: x, y: y, m: env.versTableau(x, y), glisse: false, mode: 'point' };
    }

    function commencerSurLesObjets(outil, x, y, source) {
        validerTexte();
        finirGlisse();
        var m = env.versTableau(x, y);
        var z = env.vue().z;
        var g = { objets: true, type: 'objets', source: source, outil: outil, x: x, y: y, m: m, glisse: false, tolerance: (source === 'touch' ? TOLERANCE_DOIGT : TOLERANCE) / z };
        if (outils().getAutocollantActif() || outil.type === 'symbole') { g.mode = 'poser'; return g; }
        if (outil.id === 'texte') { g.mode = 'texte'; return g; }
        if (outil.type === 'forme') {
            deselectionner();
            if (outil.id === 'polygone') { g.mode = 'sommet'; return g; }
            g.mode = 'forme';
            forme = formeNeuve(outil, m);
            return g;
        }
        var poignee = poigneeAuPoint(m[0], m[1], Math.max(g.tolerance, (POIGNEE + 3) / z));
        if (poignee && poignee.regle) {
            g.mode = 'regler';
            g.poignee = poignee;
            // Lot E2-d : le point touché devient le point courant de la retouche, même sans glisser.
            choisirLePoint(poignee);
            return g;
        }
        if (poignee && poignee.tourne) {
            g.mode = 'tourner';
            g.centre = window.TableauBlancSignes.centre(selection[0]);
            g.depart = Math.atan2(m[1] - g.centre[1], m[0] - g.centre[0]);
            return g;
        }
        if (poignee) {
            g.mode = 'agrandir';
            g.poignee = poignee;
            g.rep = repere(selection[0]);   // l'objet s'agrandit dans son repère
            g.boite = C.boiteDe(selection[0], mesurer);
            return g;
        }
        var touche = C.objetAuPoint(env.objets(), m[0], m[1], g.tolerance, mesurer, ceQuiSeVoit());
        if (touche) {
            if (selection.indexOf(touche) === -1) prendre([touche]);
            g.mode = 'deplacer';
            return g;
        }
        g.mode = 'rectangle';
        return g;
    }

    /**
     * Ce qui est pris passe en main. Ce qui est attaché à une image prise la SUIT sans être changé (`suiveurs`), même
     * s'il est pris lui aussi : le déplacer en plus le ferait bouger deux fois.
     */
    function prendreEnMain() {
        var suiveurs = C.attachesA(env.objets(), selection.filter(C.estSupport));
        var bougent = selection.filter(function (o) { return suiveurs.indexOf(o) === -1; });
        // Lot E2-b : ce qui est accroché à ce qui bouge passe en main à sa suite. Les supports où déposer sont relevés
        // une fois, maintenant.
        var liste = env.objets(), accroches = R().suiveurs(liste, bougent);
        enMain = { avant: bougent.concat(accroches), apres: bougent.concat(accroches), suiveurs: suiveurs, pris: bougent.length, accroches: accroches,
            parId: R().index(liste), cibles: R().cibles(liste, bougent, env.montre), visee: [], guides: [], reperes: null };
        env.demander({ encre: true });   // l'encre est repeinte une fois, sans les objets pris
    }

    function prisEnMain() { return enMain.avant.slice(0, enMain.pris); }

    /** Ce qui est pris devient `apres` ; ce qui y est accroché suit, sauf `sansSuite` (un réglage ne déplace rien d'autre). */
    function tenir(apres, sansSuite) {
        enMain.apres = apres.concat(sansSuite ? enMain.accroches : R().poses(enMain.accroches, prisEnMain(), apres, enMain.parId));
    }

    /** La boîte d'un objet sur le tableau, sans marge. */
    function boiteSurTableau(o) {
        var r = repere(o), b = C.boiteDe(o, mesurer);
        return [r.x + b[0] * r.k, r.y + b[1] * r.k, r.x + b[2] * r.k, r.y + b[3] * r.k];
    }

    /**
     * Les repères de l'aimant, relevés au début du déplacement : la boîte de ce qui est pris et celles des voisins
     * qui se voient dans la fenêtre. Les traits à la main n'attirent pas et ne sont pas attirés.
     */
    function reperesDeLAimant() {
        var pris = prisEnMain();
        if (!env.aimant || !env.aimant() || !pris.length || pris.every(C.estTrait)) return null;
        var B = [Infinity, Infinity, -Infinity, -Infinity];
        pris.forEach(function (o) {
            var b = boiteSurTableau(o);
            B = [Math.min(B[0], b[0]), Math.min(B[1], b[1]), Math.max(B[2], b[2]), Math.max(B[3], b[3])];
        });
        var v = env.vue(), fin = env.versTableau(scene.clientWidth, scene.clientHeight);
        var cache = !!(env.ecritCache && env.ecritCache());
        var voisines = env.objets().filter(function (o) {
            return enMain.avant.indexOf(o) === -1 && enMain.suiveurs.indexOf(o) === -1 && !C.estTrait(o) && env.montre(o) && (!cache || C.estMateriel(o));
        }).map(boiteSurTableau).filter(function (b) { return b[2] > v.x && b[0] < fin[0] && b[3] > v.y && b[1] < fin[1]; });
        return { B: B, V: voisines };
    }

    /** Les supports que visent les signes pris, là où ils sont maintenant. */
    function viseeDe(apres) {
        var z = env.vue().z, vus = [];
        apres.forEach(function (o, i) {
            if (!C.estSigne(o)) return;
            R().visee(o, enMain.cibles, z, boutsADeposer(enMain.avant[i], prisEnMain())).forEach(function (t) { if (vus.indexOf(t) === -1) vus.push(t); });
        });
        return vus;
    }

    /** Les bouts d'une ligne prise qu'un dépôt juge : ceux dont le support n'est pas pris avec elle. */
    function boutsADeposer(o, pris) {
        return [0, 1].filter(function (e) { return !pris.some(function (p) { return p.id === o['ac' + (e + 1)]; }); });
    }

    /** Ce qui est pris glisse de (dx, dy) ; l'aimant l'aligne sur un voisin, sauf si un support est visé. */
    function deplacerEnMain(dx, dy) {
        var pris = prisEnMain();
        var placer = function (x, y) { return pris.map(function (o) { var k = repere(o).k; return C.decale(o, x / k, y / k); }); };
        var apres = placer(dx, dy);
        enMain.guides = [];
        enMain.visee = viseeDe(apres);
        if (!enMain.visee.length && enMain.reperes) {
            var B = enMain.reperes.B;
            var a = R().aimante([B[0] + dx, B[1] + dy, B[2] + dx, B[3] + dy], enMain.reperes.V, env.vue().z);
            if (a.dx || a.dy) {
                // Si l'alignement amène au-dessus d'un support, l'objet reste sous le doigt : l'accrochage l'emporte.
                var aligne = placer(dx + a.dx, dy + a.dy);
                if (!viseeDe(aligne).length) { apres = aligne; enMain.guides = a.guides; }
            } else enMain.guides = a.guides;
        }
        tenir(apres);
    }

    /**
     * Le geste finit : ce qui a été déplacé s'accroche à ce qui est sous lui ou se décroche ; ce qui a été tourné,
     * agrandi ou réglé garde ses supports, à sa nouvelle pose ; ce que porte un signe réglé reste où il est.
     */
    function finirLAccrochage(g, main) {
        var z = env.vue().z, pris = main.avant.slice(0, main.pris);
        var maintenant = Object.assign({}, main.parId);
        main.apres.forEach(function (o) { maintenant[o.id] = o; });
        for (var i = 0; i < main.pris; i++) {
            var avant = main.avant[i], o = main.apres[i];
            if (o === avant || !C.estSigne(o)) continue;
            if (g.mode === 'deplacer') {
                // Pris avec son support, il y reste accroché.
                if (!pris.some(function (p) { return p.id === avant.acc; })) R().deposer(o, main.cibles, z, boutsADeposer(avant, pris));
            } else if (g.mode === 'regler' && g.poignee.bout) R().deposer(o, main.cibles, z, [g.poignee.bout - 1]);
            else R().raccrocher(o, maintenant);
        }
        if (g.mode !== 'regler') return;
        // Limite acceptée le 27 déc. : un support qu'on déforme ne replace pas ce qu'il porte. Ce qu'il porte garde
        // donc sa place, et note sa nouvelle pose sur lui.
        for (var j = main.pris; j < main.apres.length; j++) {
            var f = main.avant[j], c = R().raccrocher(JSON.parse(JSON.stringify(f)), maintenant);
            if (JSON.stringify(c) !== JSON.stringify(f)) { main.apres[j] = c; maintenant[c.id] = c; }
        }
    }

    /** La boîte d'après, quand le coin `coin` de `boite` est tiré en (x, y). Symbole, code, tampon : proportions gardées. */
    function boiteTiree(boite, coin, x, y, proportionnelle) {
        var c = COINS[coin], oppose = COINS[(coin + 2) % 4];
        var fx = boite[oppose[0]], fy = boite[oppose[1]];
        var sensX = boite[c[0]] >= fx ? 1 : -1, sensY = boite[c[1]] >= fy ? 1 : -1;
        var l = Math.max(TAILLE_MIN, (x - fx) * sensX), h = Math.max(TAILLE_MIN, (y - fy) * sensY);
        if (proportionnelle) {
            var l0 = boite[2] - boite[0] || 1, h0 = boite[3] - boite[1] || 1;
            var f = Math.max(l / l0, h / h0);
            l = l0 * f; h = h0 * f;
        }
        var b = boite.slice();
        b[c[0]] = fx + l * sensX; b[c[1]] = fy + h * sensY;
        return [Math.min(b[0], b[2]), Math.min(b[1], b[3]), Math.max(b[0], b[2]), Math.max(b[1], b[3])];
    }

    function gardeSesProportions(o) { return estMarque(o) || C.estTampon(o) || C.estMateriel(o); }

    /** Le signe en main tourne autour de son centre ; près d'un cran, il s'y pose. */
    function tournerEnMain(g, m, premier) {
        if (premier) prendreEnMain();
        var signe = enMain.avant[0], angle = signe.a || 0;
        var degres = (Math.atan2(m[1] - g.centre[1], m[0] - g.centre[0]) - g.depart) * 180 / Math.PI;
        var cran = Math.round((angle + degres) / CRAN) * CRAN;
        if (Math.abs(angle + degres - cran) <= PRES_DU_CRAN) degres = cran - angle;
        tenir([window.TableauBlancSignes.tourne(signe, degres)]);
    }

    /** La poignée de réglage suit le doigt ; ce que le signe porte ne bouge pas pendant qu'on le règle. */
    function reglerEnMain(g, m, premier) {
        if (premier) prendreEnMain();
        var regle = g.poignee.contour ? K().regle(enMain.avant[0], g.poignee, m[0], m[1]) : R().regle(enMain.avant[0], g.poignee, m[0], m[1], MILIEU_PRES / env.vue().z);
        enMain.visee = g.poignee.bout ? R().visee(regle, enMain.cibles, env.vue().z, [g.poignee.bout - 1]) : [];
        tenir([regle], true);
    }

    // Un point ou un sommet que l'on pose : ce qui suit le contact avant qu'il se lève.
    var SUIT_LE_CONTACT = {
        point: function (g, m) { if (contour) contour.tige = [g.m[0], g.m[1], m[0], m[1]]; },
        sommet: function (g, m, x, y) { survol(x, y); }
    };

    function mouvement(g, x, y) {
        var ecart = Math.hypot(x - g.x, y - g.y);
        if (ecart >= TOUCHER_MAX) g.loin = true;
        if (!g.glisse && ecart < GLISSER_MIN) return;
        var premier = !g.glisse;
        g.glisse = true;
        var m = env.versTableau(x, y);
        if (g.mode === 'forme') {
            forme.x2 = Math.round(m[0] * 10) / 10;
            forme.y2 = Math.round(m[1] * 10) / 10;
        } else if (SUIT_LE_CONTACT[g.mode]) {
            g.fin = m;
            SUIT_LE_CONTACT[g.mode](g, m, x, y);
        } else if (g.mode === 'rectangle') {
            rectangle = [g.m[0], g.m[1], m[0], m[1]];
        } else if (g.mode === 'deplacer') {
            if (premier) { prendreEnMain(); enMain.reperes = reperesDeLAimant(); }
            deplacerEnMain(m[0] - g.m[0], m[1] - g.m[1]);
        } else if (g.mode === 'regler') {
            reglerEnMain(g, m, premier);
        } else if (g.mode === 'agrandir') {
            if (premier) prendreEnMain();
            var o = enMain.avant[0];
            var mx = (m[0] - g.rep.x) / g.rep.k, my = (m[1] - g.rep.y) / g.rep.k;   // le point tiré, dans le repère de l'objet
            if (C.estTexte(o)) tenir([copieAvec(o, blocTire(g.boite[0], g.boite[2], estAGauche(g.poignee.coin), mx, g.rep.k))]);
            else if (g.poignee.bout) tenir([C.boutDeplace(o, g.poignee.bout, mx, my)]);
            else tenir([C.agrandi(o, g.boite, boiteTiree(g.boite, g.poignee.coin, mx, my, gardeSesProportions(o)))]);
        } else if (g.mode === 'tourner') {
            tournerEnMain(g, m, premier);
        } else return;
        env.demander({ vif: true });
    }

    function terminer(g) {
        var m = g.mode;
        // Un toucher qui a tremblé reste un toucher : au Pencil et au doigt, le contact bouge toujours de quelques pixels,
        // et l'outil Texte ne s'ouvrait jamais sur l'iPad (essai de Grégoire, 28 déc.). Seul un vrai glisser n'agit pas.
        if (m === 'poser') { if (!g.loin) poser(g); return; }
        if (m === 'sommet') { poserSommet(g); return; }
        if (m === 'point') { if (contour) poserPoint(g); return; }
        if (m === 'texte') { if (!g.loin) toucherPourLeTexte(g); return; }
        if (m === 'forme') {
            var f = forme;
            forme = null;
            env.demander({ vif: true });
            if (!g.glisse || Math.hypot(f.x2 - f.x1, f.y2 - f.y1) < TAILLE_MIN) return;
            noter(C.ajouter(env.objets(), [surSonImage(f, f.x1, f.y1)]));   // c'est le point de départ qui décide
            return;
        }
        if (m === 'rectangle') {
            var r = rectangle;
            rectangle = null;
            prendre(r ? C.objetsDansLeRectangle(env.objets(), r, mesurer, ceQuiSeVoit()) : []);
            env.demander({ vif: true });
            return;
        }
        var main = enMain;
        enMain = null;
        if (!main) return;   // un toucher sans glisser : l'objet reste pris, rien ne bouge
        finirLAccrochage(g, main);
        var paires = main.avant.map(function (o, i) { return { avant: o, apres: main.apres[i] }; }).filter(function (p) { return p.avant !== p.apres; });
        paires.forEach(function (p) { C.accorderALaMarge(p.apres, env.objets(), mesurer); });
        var geste = C.echanger(env.objets(), paires);
        selection = selection.map(function (o) { var i = main.avant.indexOf(o); return i === -1 ? o : main.apres[i]; });
        if (!noter(geste)) env.demander({ encre: true, vif: true });
    }

    function abandonner() {
        forme = null;
        rectangle = null;
        if (contour) contour.tige = null;
        if (polygone) polygone.apercu = null;   // le polygone reste : deux doigts déplacent le tableau entre deux sommets
        if (enMain) { enMain = null; env.demander({ encre: true }); }
        env.demander({ vif: true });
    }

    /* ----- ce qui se peint par-dessus l'encre : la forme glissée, les objets en main, le cadre de ce qui est pris ----- */

    function tracerCadre(ctx, b, z) {
        ctx.save();
        ctx.strokeStyle = COULEUR_CADRE;
        ctx.lineWidth = 1.5 / z;
        ctx.setLineDash([5 / z, 4 / z]);
        ctx.strokeRect(b[0], b[1], b[2] - b[0], b[3] - b[1]);
        ctx.restore();
    }

    function tracerPoignee(ctx, p, z) {
        var d = POIGNEE / z;
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = COULEUR_CADRE;
        ctx.lineWidth = 1.5 / z;
        ctx.beginPath();
        if (p.regle) {
            // Une poignée de réglage : ronde et violette ; celle qui pivote tient au bout d'une tige.
            ctx.fillStyle = COULEUR_REGLAGE;
            ctx.strokeStyle = '#ffffff';
            if (p.tige) {
                ctx.save();
                ctx.strokeStyle = COULEUR_REGLAGE;
                ctx.beginPath(); ctx.moveTo(p.tige[0], p.tige[1]); ctx.lineTo(p.x, p.y); ctx.stroke();
                ctx.restore();
                ctx.beginPath();
            }
            ctx.arc(p.x, p.y, d * (p.courant ? 1.7 : 1.25), 0, Math.PI * 2);   // le point courant d'un contour : plus gros
        } else if (p.tourne) ctx.arc(p.x, p.y, d * 1.3, 0, Math.PI * 2);
        else if (p.bout) ctx.arc(p.x, p.y, d, 0, Math.PI * 2);
        else ctx.rect(p.x - d, p.y - d, d * 2, d * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }

    /** Le support visé pendant le geste : son cadre, entouré de vert, tourné comme lui. */
    function tracerVisee(ctx, signe, z) {
        var q = window.TableauBlancSignes.coins(signe);
        ctx.save();
        ctx.strokeStyle = COULEUR_VISEE;
        ctx.lineWidth = 3 / z;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        q.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }

    /** Un trait de l'aimant : d'un bout à l'autre de ce qui est aligné. */
    function tracerGuide(ctx, guide, z) {
        ctx.save();
        ctx.strokeStyle = COULEUR_GUIDE;
        ctx.lineWidth = 1 / z;
        ctx.beginPath();
        if (guide.k === 0) { ctx.moveTo(guide.v, guide.a); ctx.lineTo(guide.v, guide.b); }
        else { ctx.moveTo(guide.a, guide.v); ctx.lineTo(guide.b, guide.v); }
        ctx.stroke();
        ctx.restore();
    }

    /** Sur le canevas du trait en cours, déjà placé en unités du tableau. Rend vrai si quelque chose est peint. */
    function peindreVif(ctx) {
        var z = env.vue().z;
        var montres = selection;
        if (glisse) peindreLeGlissement(ctx);
        if (forme) peindre(ctx, forme);
        if (polygone) peindrePolygone(ctx, z);
        if (contour) peindreLeContour(ctx, z);
        if (enMain) {
            // Une image ou une vidéo en main, puis ce qui la suit, dans le repère de l'image telle qu'elle est en main.
            enMain.apres.forEach(function (o, i) {
                env.peindreObjet(ctx, o);
                if (!C.estSupport(o)) return;
                var origine = enMain.avant[i];
                enMain.suiveurs.forEach(function (s) { if (s.sur === origine.id) env.peindreObjet(ctx, s, C.repereSur(o, s.sl)); });
            });
            montres = enMain.apres.slice(0, enMain.pris);   // ce qui suit se peint, sans cadre
            enMain.visee.forEach(function (t) { tracerVisee(ctx, t, z); });
            enMain.guides.forEach(function (guide) { tracerGuide(ctx, guide, z); });
        } else if (env.ecritCache && env.ecritCache()) {
            montres = selection.filter(C.estMateriel);
        }
        montres = sansCeQuiGlisse(montres);   // son cadre l'attend à l'arrivée
        montres.forEach(function (o) { tracerCadre(ctx, boiteAvecMarge(o), z); });
        if (montres.length === 1) poigneesDe(montres[0]).forEach(function (p) { tracerPoignee(ctx, p, z); });
        if (rectangle) {
            ctx.save();
            ctx.fillStyle = 'rgba(47, 127, 143, 0.12)';
            ctx.fillRect(rectangle[0], rectangle[1], rectangle[2] - rectangle[0], rectangle[3] - rectangle[1]);
            ctx.restore();
            tracerCadre(ctx, rectangle, z);
        }
        return !!forme || !!polygone || !!contour || !!rectangle || montres.length > 0;
    }

    function fermer() {
        validerTexte();
        abandonnerPolygone();
        window.removeEventListener('travaux-outil-change', surOutil);
        window.removeEventListener('travaux-couleur-change', surCouleur);
        window.removeEventListener('travaux-epaisseur-change', surEpaisseur);
    }

    return {
        commencer: commencer,
        mouvement: mouvement,
        terminer: terminer,
        abandonner: abandonner,
        peindre: peindre,
        peindreVif: peindreVif,
        estCache: estCache,
        // L'objet tel qu'on le voit : sa copie en main pendant un geste, sinon lui-même (la place d'une vidéo, lot C3).
        telQuEnMain: function (o) { var i = enMain ? enMain.avant.indexOf(o) : -1; return i === -1 ? o : enMain.apres[i]; },
        mesurer: mesurer,
        selection: function () { return selection.slice(); },
        prendre: prendre,
        deselectionner: deselectionner,
        garderLesImages: garderLesImages,
        purger: purger,
        supprimerSelection: supprimerSelection,
        dupliquerSelection: dupliquerSelection,
        peutDeverrouiller: function () { return !!schemaPris(); },
        peutVerrouiller: function () { return !!schemaOuvert(); },
        deverrouiller: deverrouiller,
        grouper: grouper,
        peutGrouper: function () { return membresDuGroupe().length > 0; },
        peutDegrouper: function () { return !!groupePris(); },
        degrouper: degrouper,
        verrouiller: verrouiller,
        finirGlisse: finirGlisse,
        ajouterEtape: ajouterEtape,
        retirerEtape: retirerEtape,
        cacherALEtape: cacherALEtape,
        remontrerALEtape: remontrerALEtape,
        changerDEtape: changerDEtape,
        jouerLeSchema: jouerLeSchema,
        etatDesEtapes: etatDesEtapes,
        peutRetourner: function () { return signesPris().length > 0; },
        retourner: retourner,
        peutDecrocher: function () { return selection.some(R().estAccroche); },
        decrocher: decrocher,
        poigneeDuSignePris: function () { var o = signePourPoignee(); return o ? R().choixDePoignee(o) : null; },
        donnerPoignee: donnerPoignee,
        // Pour les bancs : ce que le geste en cours vise et aligne.
        enMain: function () { return enMain ? { visee: enMain.visee.map(function (o) { return o.id; }), guides: enMain.guides.slice(), suivent: enMain.accroches.length,
            deplaces: enMain.apres.filter(function (o, i) { return i >= enMain.pris && o !== enMain.avant[i]; }).length } : null; },
        traceUnPolygone: function () { return !!polygone || !!contour; },
        traceUnContour: function () { return !!contour; },
        tracerUnContour: tracerUnContour,
        finirLeContour: finirLeContour,
        retoucherLeContour: retoucherLeContour,
        changerLeContour: changerLeContour,
        etatDuContour: etatDuContour,
        remplacerLeSignePris: remplacerLeSignePris,
        retirerSommet: retirerSommet,
        abandonnerPolygone: abandonnerPolygone,
        survol: survol,
        validerTexte: validerTexte,
        saisieEnCours: function () { return !!editeur; },
        estLaZoneDeSaisie: function (el) { return !!editeur && el === editeur.zone; },
        surVue: placerEditeur,
        fermer: fermer
    };
}

window.TableauBlancObjets = { creer: creer, prend: prend };

})();
