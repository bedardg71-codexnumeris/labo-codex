/* ===============================
   MODULE TABLEAU-BLANC-VIDEO — les vidéos posées sur un tableau (tableau blanc, lot C3, 28 déc. 2026)

   ⛔ LE FICHIER RESTE SUR L'APPAREIL. Ce module ne lit jamais ses octets : il donne au navigateur une adresse `blob:`,
   que l'élément <video> ouvre lui-même, morceau par morceau. Rien de la vidéo n'entre dans la base, le magasin de
   fichiers ni le codex, pas même une image. Le tableau garde sa place, son nom, son poids et sa durée (objet `video`,
   js/tableau-blanc-contenu.js). Vidéos de l'appareil seulement (Grégoire, 28 déc. 2026) : aucune adresse du web.

   RETROUVER LE FICHIER. Une page ne peut pas rouvrir seule un fichier : après un rechargement, il faut le choisir de
   nouveau. Les fichiers déjà choisis sont retenus le temps de la page (`connus`, par nom et par poids) : une copie de
   la vidéo, un autre tableau qui la porte, un retrait annulé la retrouvent sans rien demander.
   Une adresse `blob:` par élément <video> : créée avec lui, libérée avec lui (vidéo retirée, tableau fermé).

   LES INSTANTS. Ce qui est écrit sur une vidéo porte `t` et ne se voit que vidéo arrêtée à cet instant. `cible` retient
   l'instant DEMANDÉ : `currentTime` n'est pas rendu exactement d'un navigateur à l'autre, et l'on resterait à côté du
   marqueur qu'on vient de choisir. La lecture s'arrête à chaque marqueur, sauf si l'écriture est cachée.
   Une seule vidéo joue à la fois ; une page cachée les arrête toutes.

   CE QU'ON VOIT. La vidéo est un élément de la page, au-dessus des photos et sous le surligneur et l'encre ; sa place
   suit l'objet à chaque peinture du moteur. Ses commandes sont sous elle, à la taille du doigt quel que soit
   l'agrandissement. Sans fichier, le moteur peint un cadre (il paraît aussi dans la petite vue d'un modèle), et ce
   module y pose « Choisir de nouveau ».

   Le nom d'un fichier vient de la personne, ou d'un tableau reçu : jamais posé en HTML.
   Mots à valider par Grégoire (consigne du lot C3, § 8) : ceux des commandes sont dans `MOTS`.
   Banc : tests/integration/tableau-blanc-video.spec.js ; géométrie et marqueurs : tests/unit/tableau-blanc-video.test.js.
   =============================== */

(function () {
'use strict';

var MOTS = {
    commandes: 'Commandes de la vid\u00e9o',
    lire: 'Lire la vid\u00e9o',
    arreter: 'Arr\u00eater la vid\u00e9o',
    precedent: 'Marqueur pr\u00e9c\u00e9dent',
    suivant: 'Marqueur suivant',
    temps: 'Position dans la vid\u00e9o',
    couperLeSon: 'Couper le son',
    remettreLeSon: 'Remettre le son',
    ouvrirLaMarge: 'Ouvrir la marge',     // lot D-b
    fermerLaMarge: 'Fermer la marge',
    choisir: 'Choisir de nouveau',
    marqueurs: function (n) { return n === 0 ? '' : (n === 1 ? '1 marqueur' : n + ' marqueurs'); }
};

var ICONES = 'icons/luciole/';
var LARGEUR_MIN = 440;      // px d'écran : les commandes, au moins et au plus
var LARGEUR_MAX = 640;
var HAUTEUR_BARRE = 54;
var ECART_BARRE = 12;       // sous la vidéo : la poignée du coin reste libre
var CRANS = 10000;          // les pas de la barre du temps
var AIMANT = 9;             // px d'écran : la barre du temps se colle au marqueur
var ATTENTE_LECTURE = 20000;    // ms : au-delà, un fichier dont le navigateur ne dit rien est illisible
var ECART_DE_DUREE = 0.5;       // s : deux navigateurs n'arrondissent pas pareil la durée d'un même fichier

/** Les fichiers choisis depuis que la page est ouverte : `nom|poids` → File. Une référence, jamais des octets. */
var connus = new Map();

function cleDe(nom, taille) { return taille + '|' + nom; }

/** « 1:05 », « 1:02:03 » (fonction pure). */
function minutes(secondes) {
    var s = Math.max(0, Math.floor(secondes || 0));
    var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
    var deux = function (n) { return (n < 10 ? '0' : '') + n; };
    return (h ? h + ':' + deux(m) : String(m)) + ':' + deux(s % 60);
}

/**
 * Le fichier choisi est-il celui que l'objet attend ? (fonction pure) Même nom, même poids, même durée ; une durée
 * inconnue d'un côté ne tranche pas.
 * @param {{nom: string, taille: number, duree: number}} attendu
 * @param {{nom: string, taille: number, duree: number}} choisi
 */
function estLeMeme(attendu, choisi) {
    if (attendu.nom !== choisi.nom || attendu.taille !== choisi.taille) return false;
    return !(attendu.duree > 0) || !(choisi.duree > 0) || Math.abs(attendu.duree - choisi.duree) <= ECART_DE_DUREE;
}

/** Le marqueur suivant (`sens` > 0) ou précédent, vu de l'instant `t` ; null s'il n'y en a pas (fonction pure). */
function marqueurVoisin(marqueurs, t, sens) {
    var pres = window.TableauBlancContenu.PRES_DU_MARQUEUR;
    var restent = marqueurs.filter(function (m) { return sens > 0 ? m > t + pres : m < t - pres; });
    if (!restent.length) return null;
    return sens > 0 ? restent[0] : restent[restent.length - 1];
}

/** L'instant `t` collé au marqueur le plus proche, à `portee` secondes près (fonction pure). */
function aimanter(marqueurs, t, portee) {
    var proche = t, ecart = portee;
    marqueurs.forEach(function (m) {
        var e = Math.abs(m - t);
        if (e <= ecart) { ecart = e; proche = m; }
    });
    return proche;
}

/** Libère un élément <video> et son adresse : Safari garde sinon le décodeur et le fichier ouverts. */
function eteindre(el, url) {
    el.pause();
    el.removeAttribute('src');
    el.load();
    URL.revokeObjectURL(url);
}

/** Un élément <video> sur ce fichier. ⛔ L'adresse est à libérer (`eteindre`). */
function allumer(fichier) {
    var el = document.createElement('video');
    el.playsInline = true;
    el.setAttribute('playsinline', '');
    el.disableRemotePlayback = true;
    return { el: el, url: URL.createObjectURL(fichier) };
}

/**
 * Ce que le navigateur sait d'un fichier vidéo : son nom, son poids, sa durée et ses dimensions. Le fichier n'est pas lu
 * en entier. Rejette s'il n'y a pas d'image à montrer (format inconnu, son seul).
 * @param {File} fichier
 * @returns {Promise<{nom: string, taille: number, duree: number, largeur: number, hauteur: number}>}
 */
function sonder(fichier) {
    return new Promise(function (resoudre, rejeter) {
        var v = allumer(fichier), el = v.el, minuterie = 0;
        function finir(issue) {
            clearTimeout(minuterie);
            el.onloadedmetadata = el.onerror = el.ondurationchange = null;
            var mesures = { nom: String(fichier.name || ''), taille: fichier.size, duree: isFinite(el.duration) ? Math.round(el.duration * 10) / 10 : 0, largeur: el.videoWidth, hauteur: el.videoHeight };
            eteindre(el, v.url);
            if (issue && mesures.largeur > 0 && mesures.hauteur > 0) resoudre(mesures); else rejeter(new Error('vidéo illisible'));
        }
        minuterie = setTimeout(function () { finir(false); }, ATTENTE_LECTURE);
        el.preload = 'metadata';
        el.muted = true;
        el.onerror = function () { finir(false); };
        el.onloadedmetadata = function () {
            if (isFinite(el.duration)) { finir(true); return; }
            // Une vidéo faite par un navigateur n'annonce pas sa durée : aller loin la fait connaître.
            el.ondurationchange = function () { if (isFinite(el.duration)) finir(true); };
            el.currentTime = 1e7;
        };
        el.src = v.url;
        el.load();
    });
}

function bouton(classe, nom, icone) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tableau-video-bouton ' + classe;
    if (icone) {
        var img = document.createElement('img');
        img.alt = '';
        b.appendChild(img);
    }
    nommer(b, nom, icone);
    return b;
}

function nommer(b, nom, icone) {
    if (!icone) { b.textContent = nom; return; }
    b.title = nom;
    b.setAttribute('aria-label', nom);
    b.firstChild.src = ICONES + icone;
}

/**
 * Les vidéos d'un tableau ouvert.
 * @param {Object} env
 * @param {HTMLElement} env.scene
 * @param {Element} env.dessous - la couche devant laquelle les vidéos se posent (le surligneur : elles sont sous lui)
 * @param {function(): Array} env.objets - la liste du tableau
 * @param {function(): {x: number, y: number, z: number}} env.vue
 * @param {function(Object): Object} env.telQuEnMain - l'objet, ou sa copie pendant qu'on le déplace
 * @param {function(): void} env.surChange - ce qui se voit vient de changer : l'encre est à repeindre
 * @param {function(): void} env.avantGeste - une commande est touchée : le geste ou le texte en cours se termine
 * @param {function(): boolean} env.ecritCache
 * @param {function(): void} env.surImage - l'image du film vient de changer : le pointeur est à repeindre
 * @param {function(string): void} env.surArret - la vidéo d'`id` donné vient de s'arrêter
 * @param {function(string): boolean} env.estPointee - on y trace au pointeur : la lecture ne s'arrête pas aux marqueurs
 * @param {function(string): void} env.basculerLaMarge - ouvrir ou fermer la marge de la vidéo d'`id` donné (lot D-b)
 * @param {function(string): void} env.choisir - « Choisir de nouveau » : ouvrir le sélecteur pour la vidéo d'`id` donné
 */
function creer(env) {
    var C = window.TableauBlancContenu;
    var lecteurs = new Map();   // id de l'objet vidéo → son lecteur
    var forces = new Map();     // id → File : un autre fichier accepté sans écrire sur le tableau (trimestre clos)
    var zone = document.createElement('div');
    zone.className = 'tableau-videos';
    env.scene.insertBefore(zone, env.dessous);
    var barres = document.createElement('div');
    barres.className = 'tableau-videos-barres';
    env.scene.appendChild(barres);
    // Toucher une commande n'est pas un geste du tableau.
    ['pointerdown', 'touchstart', 'wheel'].forEach(function (nom) {
        barres.addEventListener(nom, function (e) { e.stopPropagation(); }, { passive: true });
    });

    function objetDe(id) { var o = C.supportDe(env.objets(), id); return o && C.estVideo(o) ? o : null; }

    function fichierPour(o) { return forces.get(o.id) || connus.get(cleDe(o.nom, o.taille)) || null; }

    function pret(l) { return !!l && !!l.el && l.el.readyState >= 1; }

    function joue(l) { return !!l && !!l.el && !l.el.paused && !l.el.ended; }

    function instantDuLecteur(l) { return l.cible !== null ? l.cible : l.el.currentTime; }

    /** Le marqueur que la vidéo montre : arrêtée dessus. Sinon null : rien de ce qui porte un instant ne se voit. */
    function marqueurMontre(id) {
        var l = lecteurs.get(id);
        if (!pret(l) || joue(l)) return null;
        return C.marqueurA(l.marqueurs, instantDuLecteur(l));
    }

    /* ----- lire, arrêter, aller à un instant ----- */

    /** Repeint l'encre si la vidéo ne montre plus le même marqueur, et met ses commandes à jour. */
    function actualiser(l) {
        afficherEtat(l);
        env.surImage();
        var montre = marqueurMontre(l.id);
        if (montre === l.montre) return;
        l.montre = montre;
        env.surChange();
    }

    function allerA(l, t) {
        l.cible = t;
        l.depuis = t;
        if (l.el.seeking) l.attente = t;    // un seul déplacement à la fois : le dernier demandé gagne
        else l.el.currentTime = t;
        actualiser(l);
    }

    function arreter(l) {
        l.reprendre = false;
        if (l.el) l.el.pause();
    }

    function toutArreter() { lecteurs.forEach(arreter); }

    function lire(l) {
        lecteurs.forEach(function (autre) { if (autre !== l) arreter(autre); });
        // On repart d'un marqueur sans s'y arrêter de nouveau ; à la fin du film, on repart du début.
        l.depuis = l.el.ended ? -1 : Math.max(l.el.currentTime, l.cible === null ? 0 : l.cible);
        l.cible = null;
        l.reprendre = false;
        var issue = l.el.play();
        if (issue && issue.catch) issue.catch(function () { if (l.el) actualiser(l); });   // arrêtée avant d'avoir commencé
    }

    /** À chaque image de l'écran pendant la lecture : s'arrêter au marqueur qu'on vient d'atteindre. */
    function surveiller(l) {
        if (!l.el || l.el.paused) return;
        env.surImage();
        if (!arretAuMarqueur(l)) l.image = requestAnimationFrame(function () { surveiller(l); });
    }

    function arretAuMarqueur(l) {
        var t = l.el.currentTime;
        var atteint = env.ecritCache() || env.estPointee(l.id) ? [] : l.marqueurs.filter(function (m) { return m > l.depuis && m <= t; });
        if (!atteint.length) { l.depuis = t; return false; }
        l.el.pause();
        allerA(l, atteint[0]);
        return true;
    }

    function sauter(l, sens) {
        var t = marqueurVoisin(l.marqueurs, instantDuLecteur(l), sens);
        if (t === null) return;
        arreter(l);
        allerA(l, t);
    }

    /* ----- les commandes ----- */

    function dureeDe(l) {
        if (l.el && isFinite(l.el.duration) && l.el.duration > 0) return l.el.duration;
        var o = objetDe(l.id);
        return o ? o.duree : 0;
    }

    function afficherEtat(l) {
        if (!l.el) return;
        var enLecture = joue(l), d = dureeDe(l), t = instantDuLecteur(l);
        if (l.enLecture !== enLecture) {
            l.enLecture = enLecture;
            nommer(l.boutonLire, enLecture ? MOTS.arreter : MOTS.lire, enLecture ? 'pause.svg' : 'lecture.svg');
        }
        var heure = minutes(t) + ' / ' + minutes(d);
        if (l.heure.textContent !== heure) l.heure.textContent = heure;
        if (!l.enGlisse) l.temps.value = d > 0 ? Math.round(t / d * CRANS) : 0;
        l.temps.setAttribute('aria-valuetext', heure);
        l.precedent.disabled = marqueurVoisin(l.marqueurs, t, -1) === null;
        l.suivant.disabled = marqueurVoisin(l.marqueurs, t, 1) === null;
    }

    function afficherLaMarge(l) {
        if (!l.el) return;
        var ouverte = C.margeOuverte(objetDe(l.id));
        if (l.margeOuverte === ouverte) return;
        l.margeOuverte = ouverte;
        nommer(l.marge, ouverte ? MOTS.fermerLaMarge : MOTS.ouvrirLaMarge, 'marge.svg');
        l.marge.classList.toggle('ouverte', ouverte);
    }

    function afficherReperes(l) {
        if (!l.el) return;
        var d = dureeDe(l);
        if (!(d > 0)) { l.reperes.replaceChildren(); return; }
        var repere = function (t) {
            var i = document.createElement('i');
            i.style.left = (Math.min(1, t / d) * 100) + '%';
            return i;
        };
        // Un pointeur : une ligne fine, du premier au dernier point. Un marqueur : un trait debout.
        l.reperes.replaceChildren.apply(l.reperes, l.pointeurs.map(function (p) {
            var i = repere(p[0]);
            i.className = 'pointeur';
            i.style.width = (Math.min(1, (p[1] - p[0]) / d) * 100) + '%';
            return i;
        }).concat(l.marqueurs.map(repere)));
    }

    /** La barre du temps : elle suit le doigt, se colle aux marqueurs, et la lecture reprend si elle était en cours. */
    function surTemps(l) {
        var d = dureeDe(l);
        if (!(d > 0)) return;
        if (joue(l)) { l.el.pause(); l.reprendre = true; }
        l.enGlisse = true;
        var portee = AIMANT / Math.max(1, l.temps.clientWidth) * d;
        allerA(l, aimanter(l.marqueurs, l.temps.value / CRANS * d, portee));
    }

    function surTempsLache(l) {
        l.enGlisse = false;
        var reprend = l.reprendre && (env.ecritCache() || marqueurMontre(l.id) === null);
        l.reprendre = false;
        if (reprend) lire(l); else afficherEtat(l);
    }

    function commander(l, geste) {
        return function () { env.avantGeste(); if (lecteurs.get(l.id) === l && l.el) geste(l); };
    }

    function garnirLesCommandes(l) {
        l.barre.classList.remove('sans-fichier');
        l.boutonLire = bouton('tableau-video-lire', MOTS.lire, 'lecture.svg');
        l.precedent = bouton('tableau-video-precedent', MOTS.precedent, 'marqueur-precedent.svg');
        l.suivant = bouton('tableau-video-suivant', MOTS.suivant, 'marqueur-suivant.svg');
        l.son = bouton('tableau-video-son', MOTS.couperLeSon, 'son.svg');
        l.temps = document.createElement('input');
        l.temps.type = 'range';
        l.temps.min = 0;
        l.temps.max = CRANS;
        l.temps.value = 0;
        l.temps.setAttribute('aria-label', MOTS.temps);
        l.reperes = document.createElement('div');
        l.reperes.className = 'tableau-video-reperes';
        l.reperes.setAttribute('aria-hidden', 'true');
        var piste = document.createElement('div');
        piste.className = 'tableau-video-piste';
        piste.append(l.temps, l.reperes);
        l.heure = document.createElement('span');
        l.heure.className = 'tableau-video-heure';
        l.boutonLire.addEventListener('click', commander(l, function () { if (joue(l)) arreter(l); else lire(l); }));
        l.precedent.addEventListener('click', commander(l, function () { sauter(l, -1); }));
        l.suivant.addEventListener('click', commander(l, function () { sauter(l, 1); }));
        l.son.addEventListener('click', commander(l, function () {
            l.el.muted = !l.el.muted;
            nommer(l.son, l.el.muted ? MOTS.remettreLeSon : MOTS.couperLeSon, l.el.muted ? 'son-coupe.svg' : 'son.svg');
        }));
        l.temps.addEventListener('input', commander(l, surTemps));
        l.temps.addEventListener('change', commander(l, surTempsLache));
        l.marge = bouton('tableau-video-marge', MOTS.ouvrirLaMarge, 'marge.svg');
        l.marge.addEventListener('click', commander(l, function () { env.basculerLaMarge(l.id); }));
        l.margeOuverte = false;
        l.barre.replaceChildren(l.boutonLire, l.precedent, piste, l.suivant, l.heure, l.son, l.marge);
    }

    function garnirSansFichier(l) {
        l.barre.classList.add('sans-fichier');
        var b = bouton('tableau-video-choisir', MOTS.choisir);
        b.addEventListener('click', function () { env.avantGeste(); env.choisir(l.id); });
        l.barre.replaceChildren(b);
    }

    /* ----- ouvrir et retirer ----- */

    function brancher(l, fichier) {
        var v = allumer(fichier), el = v.el;
        l.fichier = fichier;
        l.el = el;
        l.url = v.url;
        l.enLecture = null;
        el.preload = 'auto';
        el.addEventListener('loadedmetadata', function () {
            // Sans déplacement, Safari ne peint pas la première image d'une vidéo jamais lue.
            el.currentTime = 0.001;
            afficherReperes(l);
            actualiser(l);
        });
        // Le fichier n'est plus lisible (déplacé, disque retiré) : le cadre revient, avec « Choisir de nouveau ».
        el.addEventListener('error', function () {
            if (l.el !== el) return;
            connus.forEach(function (f, repere) { if (f === fichier) connus.delete(repere); });
            forces.delete(l.id);
            debrancher(l);
            garnirSansFichier(l);
            env.surChange();
        });
        el.addEventListener('play', function () { actualiser(l); surveiller(l); });
        el.addEventListener('pause', function () { env.surArret(l.id); actualiser(l); });
        el.addEventListener('timeupdate', function () { afficherEtat(l); });
        el.addEventListener('ended', function () { if (!arretAuMarqueur(l)) actualiser(l); });
        el.addEventListener('seeked', function () {
            var t = l.attente;
            l.attente = null;
            if (t !== null && l.el) el.currentTime = t; else actualiser(l);
        });
        garnirLesCommandes(l);
        afficherEtat(l);
        zone.appendChild(el);
        el.src = v.url;
        el.load();
    }

    /** Éteint la vidéo du lecteur et libère son adresse ; ses commandes restent. */
    function debrancher(l) {
        if (!l.el) return;
        cancelAnimationFrame(l.image);
        var el = l.el;
        l.el = null;
        l.fichier = null;
        l.cible = l.attente = l.montre = null;
        eteindre(el, l.url);
        l.url = '';
        el.remove();
    }

    function lecteurPour(o) {
        var l = lecteurs.get(o.id);
        if (l) return l;
        l = { id: o.id, el: null, url: '', fichier: null, marqueurs: [], pointeurs: [], montre: null, cible: null, attente: null, depuis: 0, reprendre: false, enGlisse: false, enLecture: null, image: 0, barre: document.createElement('div') };
        l.barre.className = 'tableau-video-barre';
        l.barre.setAttribute('role', 'group');
        l.barre.setAttribute('aria-label', MOTS.commandes);
        l.barre.dataset.video = String(o.id);
        barres.appendChild(l.barre);
        lecteurs.set(o.id, l);
        garnirSansFichier(l);
        return l;
    }

    function accorderLeFichier(l, o) {
        var fichier = fichierPour(o);
        if (l.fichier === fichier) return;
        debrancher(l);
        if (fichier) brancher(l, fichier); else garnirSansFichier(l);
    }

    /** Relit la liste : une vidéo de plus, de moins, un marqueur de plus, de moins. Appelée à chaque changement. */
    function accorder() {
        var la = new Set(), rang = 0;
        env.objets().forEach(function (o) {
            if (!C.estVideo(o)) return;
            la.add(o.id);
            var l = lecteurPour(o);
            var marqueurs = C.marqueursDe(env.objets(), o.id);
            accorderLeFichier(l, o);
            afficherLaMarge(l);
            if (l.el) l.el.style.zIndex = String(++rang);   // « Mettre devant » : l'ordre de la liste
            var pointeurs = env.objets().filter(function (p) { return p.sur === o.id && C.estPointeur(p); })
                .map(function (p) { return [p.t, p.t + p.p[p.p.length - 1] / 1000]; });
            if (marqueurs.join() === l.marqueurs.join() && pointeurs.join() === l.pointeurs.join()) return;
            l.marqueurs = marqueurs;
            l.pointeurs = pointeurs;
            if (!l.el) return;
            afficherReperes(l);
            afficherEtat(l);
            l.montre = marqueurMontre(l.id);
        });
        lecteurs.forEach(function (l, id) {
            if (la.has(id)) return;
            debrancher(l);
            l.barre.remove();
            lecteurs.delete(id);
        });
    }

    /* ----- la place ----- */

    function placerLaBarre(l, x, y, w, h) {
        var L = env.scene.clientWidth, H = env.scene.clientHeight;
        var cachee = x > L || y > H || x + w < 0 || y + h < 0;
        l.barre.style.display = cachee ? 'none' : '';
        if (cachee) return;
        var borner = function (v, min, max) { return Math.max(min, Math.min(max, v)); };
        if (!l.el) {
            // « Choisir de nouveau » : au milieu du cadre, sous le nom ; sous le cadre quand il est trop petit.
            var haut = h >= 130 ? y + h / 2 : y + h + ECART_BARRE;
            l.barre.style.width = '';
            l.barre.style.transform = 'translate(' + Math.round(x + w / 2) + 'px,' + Math.round(haut) + 'px) translateX(-50%)';
            return;
        }
        var large = Math.min(L - 8, borner(w, LARGEUR_MIN, LARGEUR_MAX));
        l.barre.style.width = large + 'px';
        l.barre.style.transform = 'translate(' + Math.round(borner(x, 4, Math.max(4, L - large - 4))) + 'px,'
            + Math.round(Math.max(y, Math.min(y + h + ECART_BARRE, H - HAUTEUR_BARRE - 4))) + 'px)';
    }

    /** Pose chaque vidéo exactement où l'encre la voit. Appelée à chaque peinture du moteur. */
    function placer() {
        if (!lecteurs.size) return;
        var v = env.vue();
        lecteurs.forEach(function (l) {
            var o = objetDe(l.id);
            if (!o) return;
            o = env.telQuEnMain(o);
            var x = (o.x - v.x) * v.z, y = (o.y - v.y) * v.z, w = o.l * v.z, h = o.l * o.r * v.z;
            if (l.el) {
                l.el.style.width = w + 'px';
                l.el.style.height = h + 'px';
                l.el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
            }
            placerLaBarre(l, x, y, w, h);
        });
    }

    function surPageCachee() { if (document.hidden) toutArreter(); }
    document.addEventListener('visibilitychange', surPageCachee);

    return {
        accorder: accorder,
        placer: placer,
        marqueurMontre: marqueurMontre,
        /** Vrai quand la vidéo est ouverte et son image connue : on peut écrire dessus. */
        estOuverte: function (id) { return pret(lecteurs.get(id)); },
        /** Vrai quand un élément <video> tient la place : le cadre n'est pas peint. */
        aUnLecteur: function (id) { var l = lecteurs.get(id); return !!l && !!l.el; },
        /** L'instant où en est la vidéo ; null tant que son image n'est pas connue. */
        instant: function (id) { var l = lecteurs.get(id); return pret(l) ? instantDuLecteur(l) : null; },
        /** Pour l'exportation (lot D) : l'élément, son fichier, et le marqueur qu'il montre ; null si rien n'est à montrer. */
        lecteurDe: function (id) {
            var l = lecteurs.get(id);
            return pret(l) ? { el: l.el, fichier: l.fichier, marqueur: marqueurMontre(id) } : null;
        },
        joue: function (id) { var l = lecteurs.get(id); return pret(l) && joue(l); },
        vitesse: function (id) { var l = lecteurs.get(id); return l && l.el ? l.el.playbackRate : 1; },
        arreter: function (id) { var l = lecteurs.get(id); if (l && l.el) { arreter(l); actualiser(l); } },
        toutArreter: toutArreter,
        /**
         * L'instant auquel lier ce qu'on écrit sur la vidéo arrêtée : le marqueur où l'on est, sinon l'instant de
         * l'image, à la milliseconde. Il devient l'instant demandé : la vidéo n'en bouge plus d'elle-même.
         */
        instantPourEcrire: function (id) {
            var l = lecteurs.get(id);
            if (!pret(l)) return null;
            var t = marqueurMontre(id);
            if (t === null) t = Math.round(instantDuLecteur(l) * 1000) / 1000;
            // L'image montrée est alors celle que l'on reverra en revenant à cet instant.
            if (l.cible !== t) { l.cible = t; if (!l.el.seeking) l.el.currentTime = t; }
            return t;
        },
        /** Un autre fichier pour cette vidéo, sans rien écrire sur le tableau. */
        forcer: function (id, fichier) { forces.set(id, fichier); accorder(); },
        // Pour les bancs.
        etat: function () {
            return Array.from(lecteurs.values()).map(function (l) {
                return { id: l.id, ouverte: !!l.el, url: l.url, instant: pret(l) ? instantDuLecteur(l) : null, reel: pret(l) ? l.el.currentTime : null, joue: joue(l), marqueurs: l.marqueurs.slice(), montre: marqueurMontre(l.id), deplacement: !!l.el && l.el.seeking };
            });
        },
        fermer: function () {
            document.removeEventListener('visibilitychange', surPageCachee);
            lecteurs.forEach(debrancher);
            lecteurs.clear();
            forces.clear();
            zone.remove();
            barres.remove();
        }
    };
}

window.TableauBlancVideo = {
    MOTS: MOTS,
    creer: creer,
    sonder: sonder,
    allumer: allumer,
    eteindre: eteindre,
    retenir: function (fichier) { connus.set(cleDe(String(fichier.name || ''), fichier.size), fichier); },
    minutes: minutes,
    estLeMeme: estLeMeme,
    marqueurVoisin: marqueurVoisin,
    aimanter: aimanter
};

})();
