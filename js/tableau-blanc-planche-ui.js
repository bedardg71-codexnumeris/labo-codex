/* ===============================
   MODULE TABLEAU-BLANC-PLANCHE-UI — « Aperçu de la planche » : disposer les images avant d'enregistrer (lot D-c, 29 déc. 2026)

   Les feuilles lettre à gauche, les réglages à droite (maquette approuvée par Grégoire le 29 déc.). On touche une image,
   puis on tire son coin pour la dimensionner ou on la glisse pour la déplacer ; les boutons font les mêmes gestes.

   - Tout calcul vient de js/tableau-blanc-planche-plan.js, que le PDF lit aussi.
   - Le PDF se refait un moment après le dernier geste ; « Enregistrer » ne s'allume qu'une fois qu'il est prêt, car la
     feuille de partage de l'iPad veut un toucher frais.
   - Au doigt, seule l'image CHOISIE se laisse tirer : ailleurs, le doigt fait défiler les feuilles.
   - Rien n'est écrit : l'arrangement est rendu à la fenêtre d'exportation, qui l'oublie en se fermant.

   Les noms sont posés par `textContent`. ⛔ Pas de `innerHTML` ici.

   Dépendances, lues à l'appel : window.TableauBlancPlanchePlan, TableauBlancExport, TailleFichier, dateEnLettres.
   Ouverte par js/tableau-blanc-export-ui.js. Banc : tests/integration/tableau-blanc-planche.spec.js.
   =============================== */

(function () {
'use strict';

// Mots de la maquette approuvée ; les autres, à valider par Grégoire.
var MOTS = {
    titre: 'Aper\u00e7u de la planche',
    compte: function (n, pages) { return n + (n > 1 ? ' images, ' : ' image, ') + pages + (pages > 1 ? ' feuilles' : ' feuille'); },
    feuille: function (n, total) { return 'Feuille ' + n + ' sur ' + total; },
    feuilles: 'Feuilles de la planche',
    parRangee: 'Images par rang\u00e9e',
    rangs: ['Une', 'Deux', 'Trois'],
    sens: 'Feuille',
    portrait: 'Portrait',
    paysage: 'Paysage',
    choisie: 'Image choisie',
    aide: 'Touche une image, puis tire son coin pour la dimensionner ou glisse-la pour la d\u00e9placer.',
    reduire: 'R\u00e9duire',
    agrandir: 'Agrandir',
    avancer: 'Avancer',
    reculer: 'Reculer',
    retirer: 'Retirer de la planche',
    retirees: 'Images retir\u00e9es',
    remettre: function (n) { return 'Remettre le marqueur ' + n; },
    annuler: 'Annuler',
    fermer: 'Fermer',
    enregistrer: 'Enregistrer',
    telecharger: 'T\u00e9l\u00e9charger',
    miseEnPage: 'Pr\u00e9paration du PDF\u2026'
};

var ID = 'overlay-planche-apercu';
var ENTRE_FEUILLES = 46;    // px : la place de « Feuille 1 sur 3 »
var DELAI_PDF = 350;        // ms après le dernier geste
var SEUIL_GLISSER = 8;      // px
var BORD = 60;              // px : près d'un bord, les feuilles défilent
var SVG = 'http://www.w3.org/2000/svg';

function creer(balise, classe, texte) {
    var el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
}
function bouton(classe, id, texte, geste) {
    var b = creer('button', classe, texte);
    b.type = 'button';
    b.id = id;
    b.addEventListener('click', geste);
    return b;
}
function rangee(boutons) {
    var r = creer('div', 'planche-rangee');
    boutons.forEach(function (b) { r.appendChild(b); });
    return r;
}
function montrer(el, oui) { el.classList.toggle('u-hide', !oui); }

/** Le petit dessin d'un choix : `n` images par rangée. */
function dessinDeRangee(n) {
    var svg = document.createElementNS(SVG, 'svg'), l = (40 - 3 * (n - 1)) / n, h = l * 0.56;
    svg.setAttribute('viewBox', '0 0 40 29');
    svg.setAttribute('aria-hidden', 'true');
    for (var y = 0; y + h <= 29; y += h + 3) {
        for (var k = 0; k < n; k++) {
            var r = document.createElementNS(SVG, 'rect');
            [['x', k * (l + 3)], ['y', y], ['width', l], ['height', h], ['rx', 1]].forEach(function (c) { r.setAttribute(c[0], c[1]); });
            svg.appendChild(r);
        }
    }
    return svg;
}

/**
 * Ouvre l'aperçu, par-dessus la fenêtre d'exportation.
 * @param {Object} prete - ce que rend `TableauBlancExport.preparerPlanche`
 * @param {{arrangement: Object, passe: Object[]}|null} etat - où on l'avait laissé
 * @param {{motPret: function(Object): string, livrer: function(Object, function(string): void): void, telecharger: function(Object): string, surFermeture: function(Object): void}} avec
 *   `livrer` : appelée DANS le toucher ; dit la suite par sa seconde valeur ('partage' ferme, 'rate' offre « Télécharger »)
 */
function ouvrir(prete, etat, avec) {
    if (document.getElementById(ID)) return;
    var P = window.TableauBlancPlanchePlan, X = window.TableauBlancExport;
    var formes = prete.images.map(function (i) { return i.forme; });
    var a = etat ? etat.arrangement : P.depart(formes.length), passe = etat ? etat.passe : [];
    var choix = null;             // l'image choisie
    var prise = null;             // l'image tenue : { i, id, quoi: null | 'taille' | 'place', … }
    var plan, r = 1;              // r : px par point
    var ouverte = true, demande = 0, minuterie = 0, boucle = 0, dernier = null;
    var file = Promise.resolve(), resultat = null;
    var focusPrecedent = document.activeElement;
    var adresses = prete.images.map(function (i) { return URL.createObjectURL(i.vignette); });

    /* ----- la fenêtre ----- */
    var fond = creer('div', 'modal-overlay actif');
    fond.id = ID;
    fond.setAttribute('role', 'presentation');
    var fenetre = creer('div', 'planche-fenetre');
    fenetre.setAttribute('role', 'dialog');
    fenetre.setAttribute('aria-modal', 'true');
    fenetre.setAttribute('aria-labelledby', 'planche-titre');
    fenetre.tabIndex = -1;
    var defile = creer('div', 'planche-defile');
    defile.setAttribute('role', 'group');
    defile.setAttribute('aria-label', MOTS.feuilles);
    var scene = creer('div', 'planche-scene'), feuilles = creer('div'), place = creer('div', 'planche-place');
    scene.appendChild(feuilles);
    scene.appendChild(place);
    defile.appendChild(scene);
    fenetre.appendChild(defile);

    var panneau = creer('div', 'planche-panneau'), reglages = creer('div', 'planche-reglages');
    var titre = creer('h3', 'planche-titre', MOTS.titre);
    titre.id = 'planche-titre';
    var compte = creer('p', 'planche-compte');
    [titre, compte].forEach(function (e) { reglages.appendChild(e); });

    var rangs = [1, 2, 3].map(function (n) {
        var b = bouton('planche-choix planche-choix--dessin', 'planche-rang-' + n, undefined, function () { geste(P.parRangee(a, n)); });
        b.appendChild(dessinDeRangee(n));
        b.appendChild(creer('span', '', MOTS.rangs[n - 1]));
        return b;
    });
    var sens = [['v', MOTS.portrait], ['h', MOTS.paysage]].map(function (s) {
        return bouton('planche-choix', 'planche-sens-' + s[0], s[1], function () { geste(P.tourner(a, s[0])); });
    });
    function groupe(mot, boutons) {
        var t = creer('h4', 'planche-soustitre', mot), g = rangee(boutons);
        g.setAttribute('role', 'group');
        g.setAttribute('aria-label', mot);
        reglages.appendChild(t);
        reglages.appendChild(g);
    }
    groupe(MOTS.parRangee, rangs);
    groupe(MOTS.sens, sens);

    var nomChoisie = creer('h4', 'planche-soustitre');
    var aide = creer('p', 'planche-aide', MOTS.aide);
    var dun = function (id, mot, faire) { return bouton('planche-choix', 'planche-' + id, mot, function () { geste(faire()); }); };
    var btnReduire = dun('reduire', MOTS.reduire, function () { return P.changerDUnPas(a, formes, choix, -1); });
    var btnAgrandir = dun('agrandir', MOTS.agrandir, function () { return P.changerDUnPas(a, formes, choix, 1); });
    var btnAvancer = dun('avancer', MOTS.avancer, function () { return P.mettreA(a, choix, a.ordre.indexOf(choix) - 1); });
    var btnReculer = dun('reculer', MOTS.reculer, function () { return P.mettreA(a, choix, a.ordre.indexOf(choix) + 1); });
    var btnRetirer = dun('retirer', MOTS.retirer, function () { return P.retirer(a, choix); });
    var gestes = creer('div');
    [[btnReduire, btnAgrandir], [btnAvancer, btnReculer], [btnRetirer]].forEach(function (l) { gestes.appendChild(rangee(l)); });
    var dehors = creer('div'), listeDehors = creer('div', 'planche-dehors');
    dehors.appendChild(creer('h4', 'planche-soustitre', MOTS.retirees));
    dehors.appendChild(listeDehors);
    [nomChoisie, aide, gestes, dehors].forEach(function (e) { reglages.appendChild(e); });
    panneau.appendChild(reglages);

    var pied = creer('div', 'planche-pied');
    var statut = creer('p', 'planche-statut');
    statut.id = 'planche-statut';
    statut.setAttribute('role', 'status');
    var btnAnnuler = bouton('planche-choix', 'planche-annuler', MOTS.annuler, annuler);
    var btnFermer = bouton('planche-choix', 'planche-fermer', MOTS.fermer, fermer);
    var btnTelecharger = bouton('planche-choix', 'planche-telecharger', MOTS.telecharger, function () { if (resultat) dire(avec.telecharger(resultat)); });
    var btnEnregistrer = bouton('btn btn-principal planche-enregistrer', 'planche-enregistrer', MOTS.enregistrer, enregistrer);
    pied.appendChild(statut);
    pied.appendChild(rangee([btnAnnuler, btnFermer]));
    pied.appendChild(rangee([btnTelecharger]));
    pied.appendChild(rangee([btnEnregistrer]));
    panneau.appendChild(pied);
    fenetre.appendChild(panneau);
    fond.appendChild(fenetre);

    function dire(texte, erreur) {
        statut.textContent = texte;
        statut.classList.toggle('tableau-garder-erreur', !!erreur);
    }

    /* ----- les images ----- */

    var vues = prete.images.map(function (image, i) {
        var v = creer('div', 'planche-image');
        v.tabIndex = 0;
        v.setAttribute('role', 'button');
        v.setAttribute('aria-label', image.titre);
        var t = creer('span', 'planche-image-titre', image.titre), img = creer('img');
        img.src = adresses[i];
        img.alt = '';
        img.draggable = false;
        [t, img, creer('span', 'planche-part'), creer('span', 'planche-coin')].forEach(function (e) { v.appendChild(e); });
        v.addEventListener('pointerdown', function (e) { prendre(e, i); });
        v.addEventListener('pointermove', function (e) { if (prise && e.pointerId === prise.id) { dernier = e; suivre(); } });
        v.addEventListener('pointerup', lacher);
        v.addEventListener('pointercancel', lacher);
        v.addEventListener('click', function () { choisir(i); });
        v.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choisir(i); } });
        scene.appendChild(v);
        return v;
    });

    function choisir(i) { if (choix !== i) { choix = i; dessiner(); } }

    /* ----- dessiner ----- */

    function dessinerFeuille(p, f, haut) {
        var el = creer('div', 'planche-feuille'), no = creer('div', 'planche-numero', MOTS.feuille(p + 1, plan.pages));
        el.style.top = haut + 'px';
        el.style.height = f.hauteur * r + 'px';
        no.style.top = haut + f.hauteur * r + 8 + 'px';
        if (p === 0) {
            // Les mêmes lignes de base que `ecrireEntete`.
            [[prete.nom, 16, 14], [X.MOTS.planche + ' \u00b7 ' + window.dateEnLettres(prete.jour), 10.5, 31], [prete.video, 10.5, 46]].forEach(function (l, k) {
                var s = creer('span', 'planche-entete' + (k ? '' : ' planche-entete--nom'), l[0]);
                s.style.left = s.style.right = P.MARGE * r + 'px';
                s.style.top = (P.MARGE + l[2] - l[1]) * r + 'px';
                s.style.fontSize = l[1] * r + 'px';
                el.appendChild(s);
            });
        }
        feuilles.appendChild(el);
        feuilles.appendChild(no);
    }

    function poser(el, o, pas) {
        el.style.left = o.x * r + 'px';
        el.style.top = o.page * pas + o.y * r + 'px';
        el.style.width = o.l * r + 'px';
    }

    function dessinerImage(v, i, pas) {
        var o = plan.places[i];
        montrer(v, !!o);
        v.classList.toggle('choisie', choix === i);
        if (!o) return;
        var tenue = !!prise && prise.i === i;
        v.classList.toggle('tenue', tenue && prise.quoi === 'place');
        v.classList.toggle('tiree', tenue && prise.quoi === 'taille');
        v.setAttribute('aria-pressed', String(choix === i));
        var t = v.querySelector('.planche-image-titre');
        t.style.height = P.LIGNE * r + 'px';
        t.style.lineHeight = (P.LIGNE - 3) * r + 'px';
        t.style.fontSize = P.tailleDuTitre(o.l) * r + 'px';
        v.querySelector('img').style.height = (o.h - P.LIGNE) * r + 'px';
        v.querySelector('.planche-part').textContent = Math.round(o.l / P.utile(a) * 100) + '\u00a0%';
        if (!(tenue && prise.quoi === 'place')) { poser(v, o, pas); return; }
        v.style.width = o.l * r + 'px';     // elle suit le doigt ; sa place est montrée en pointillé
        poser(place, o, pas);
        place.style.height = o.h * r + 'px';
    }

    function dessiner() {
        var f = P.feuille(a);
        r = scene.clientWidth / f.largeur;
        plan = P.placer(a, formes);
        var pas = f.hauteur * r + ENTRE_FEUILLES;
        scene.style.height = plan.pages * pas + 'px';
        feuilles.textContent = '';
        for (var p = 0; p < plan.pages; p++) dessinerFeuille(p, f, p * pas);
        vues.forEach(function (v, i) { dessinerImage(v, i, pas); });
        montrer(place, !!prise && prise.quoi === 'place');
        dessinerPanneau();
    }

    function dessinerPanneau() {
        compte.textContent = MOTS.compte(a.ordre.length, plan.pages);
        var libre = Object.keys(a.largeurs).length > 0;
        rangs.forEach(function (b, k) { b.setAttribute('aria-pressed', String(!libre && a.rang === k + 1)); });
        sens.forEach(function (b, k) { b.setAttribute('aria-pressed', String(a.sens === 'vh'[k])); });
        btnAnnuler.disabled = !passe.length;
        var une = choix !== null;
        montrer(gestes, une);
        montrer(aide, !une);
        nomChoisie.textContent = une ? prete.images[choix].titre : MOTS.choisie;
        if (une) reglerGestes();
        montrer(dehors, a.dehors.length > 0);
        listeDehors.textContent = '';
        a.dehors.forEach(function (i) {
            listeDehors.appendChild(bouton('planche-choix', 'planche-remettre-' + (i + 1), MOTS.remettre(i + 1), function () {
                choix = i;
                geste(P.remettre(a, i));
            }));
        });
        // Un bouton qui s'éteint ou disparaît perd le clavier ; sous Safari, un bouton touché le laisse à la fenêtre.
        var actif = document.activeElement;
        if (actif === document.body || actif === fenetre || actif.disabled) (une ? vues[choix] : fenetre).focus({ preventScroll: true });
    }
    function reglerGestes() {
        var l = P.largeurDe(a, formes, choix), k = a.ordre.indexOf(choix);
        btnReduire.disabled = l <= P.plusPetite(a, formes[choix]) + 0.5;
        btnAgrandir.disabled = l >= P.plusLarge(a, formes[choix]) - 0.5;
        btnAvancer.disabled = k === 0;
        btnReculer.disabled = k === a.ordre.length - 1;
        btnRetirer.disabled = a.ordre.length < 2;
    }

    /* ----- les gestes ----- */

    function adopter(b) {
        a = b;
        if (choix !== null && a.ordre.indexOf(choix) < 0) choix = null;
        dessiner();
        refaireLePDF();
    }
    function geste(b) {
        if (P.pareils(a, b)) return;
        passe.push(a);
        adopter(b);
    }
    function annuler() { if (!prise && passe.length) adopter(passe.pop()); }

    function lieu(e) {
        var b = scene.getBoundingClientRect();
        return [e.clientX - b.left, e.clientY - b.top];
    }

    function prendre(e, i) {
        if (prise || e.button) return;
        var coin = e.target.classList.contains('planche-coin');
        // Au doigt, la première touche choisit ; le doigt qui glisse fait défiler.
        if (!coin && choix !== i && e.pointerType !== 'mouse') return;
        e.preventDefault();
        var v = vues[i], p = lieu(e);
        v.focus({ preventScroll: true });
        choisir(i);
        v.setPointerCapture(e.pointerId);
        prise = { i: i, id: e.pointerId, quoi: coin ? 'taille' : null, x: p[0], y: p[1], gauche: v.offsetLeft, haut: v.offsetTop, l: P.largeurDe(a, formes, i), avant: a };
    }

    function suivre() {
        var p = lieu(dernier), dx = p[0] - prise.x, dy = p[1] - prise.y;
        if (prise.quoi === 'taille') { tirerLeCoin(dx, dy); return; }
        if (!prise.quoi) {
            if (Math.hypot(dx, dy) < SEUIL_GLISSER) return;
            prise.quoi = 'place';
        }
        var v = vues[prise.i], pas = P.feuille(a).hauteur * r + ENTRE_FEUILLES, page = Math.max(0, Math.floor(p[1] / pas));
        v.style.left = prise.gauche + dx + 'px';
        v.style.top = prise.haut + dy + 'px';
        a = P.mettreA(a, prise.i, P.placeVisee(a, plan.places, prise.i, page, p[0] / r, (p[1] - page * pas) / r));
        dessiner();
        if (!boucle) boucle = requestAnimationFrame(defiler);
    }
    function tirerLeCoin(dx, dy) {
        var forme = formes[prise.i], l = P.aimanter(a, forme, prise.l + Math.max(dx, dy / forme) / r);
        if (Math.abs(l - P.largeurDe(a, formes, prise.i)) < 0.2) return;
        a = P.dimensionner(a, formes, prise.i, l);
        dessiner();
    }

    /** Une image tenue près d'un bord : les feuilles défilent. */
    function defiler() {
        boucle = 0;
        if (!prise || prise.quoi !== 'place') return;
        var b = defile.getBoundingClientRect(), y = dernier.clientY;
        var s = y < b.top + BORD ? -9 : (y > b.bottom - BORD ? 9 : 0), avantDefilement = defile.scrollTop;
        if (!s) return;
        defile.scrollTop += s;
        if (defile.scrollTop !== avantDefilement) suivre();
    }

    function lacher(e) {
        if (!prise || e.pointerId !== prise.id) return;
        finirLaPrise(e.type === 'pointercancel');
    }
    function finirLaPrise(abandonnee) {
        var avant = prise.avant, apres = a;
        cancelAnimationFrame(boucle);
        boucle = 0;
        prise = null;
        a = avant;
        if (abandonnee || P.pareils(avant, apres)) dessiner(); else geste(apres);
    }
    defile.addEventListener('click', function (e) { if (!e.target.closest('.planche-image')) choisir(null); });

    /* ----- le PDF ----- */

    function refaireLePDF() {
        var rang = ++demande;
        resultat = null;
        btnEnregistrer.disabled = true;
        montrer(btnTelecharger, false);
        dire(MOTS.miseEnPage);
        clearTimeout(minuterie);
        minuterie = setTimeout(function () {
            file = file.then(async function () {
                if (!ouverte || rang !== demande) return;
                try {
                    var f = await X.composerPlanche(prete, a);
                    if (!ouverte || rang !== demande) return;
                    resultat = f;
                    btnEnregistrer.disabled = false;
                    dire(avec.motPret(f));
                } catch (e) {
                    console.error('[Tableau blanc] La planche des marqueurs a échoué :', e && e.name);
                    if (ouverte && rang === demande) dire(avec.motEchec, true);
                }
            });
        }, DELAI_PDF);
    }

    function enregistrer() {
        if (!resultat) return;
        avec.livrer(resultat, function (suite, mot) {
            if (!ouverte) return;
            if (suite === 'partage') { fermer(); return; }
            dire(mot);
            montrer(btnTelecharger, suite === 'rate');
        });
    }

    /* ----- fermer, clavier ----- */

    function fermer() {
        if (!ouverte) return;
        if (prise) finirLaPrise(true);
        ouverte = false;
        clearTimeout(minuterie);
        guetteur.disconnect();
        document.removeEventListener('keydown', surTouche, true);
        fond.remove();
        adresses.forEach(function (u) { URL.revokeObjectURL(u); });
        if (focusPrecedent && typeof focusPrecedent.focus === 'function') focusPrecedent.focus();
        avec.surFermeture({ arrangement: a, passe: passe });
    }
    /** Échap défait ce qui est en cours, puis le choix, puis ferme. */
    function echapper() {
        if (prise) { finirLaPrise(true); return; }
        if (choix !== null) { choisir(null); return; }
        fermer();
    }
    function surTouche(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); echapper(); return; }
        if (e.key !== 'Tab') return;
        var atteignables = Array.from(fenetre.querySelectorAll('button, .planche-image')).filter(function (b) { return !b.disabled && b.offsetParent; });
        var bout = e.shiftKey ? atteignables[0] : atteignables[atteignables.length - 1];
        if (!fenetre.contains(e.target) || document.activeElement === bout) {
            e.preventDefault();
            (e.shiftKey ? atteignables[atteignables.length - 1] : atteignables[0]).focus();
        }
    }

    document.body.appendChild(fond);
    document.addEventListener('keydown', surTouche, true);
    fenetre.focus();
    dessiner();
    refaireLePDF();
    // L'appareil tourné, le Split View : les feuilles reprennent la largeur.
    var guetteur = new ResizeObserver(function () { if (ouverte && !prise) dessiner(); });
    guetteur.observe(defile);
}

window.TableauBlancPlancheUI = { MOTS: MOTS, ouvrir: ouvrir };

})();
