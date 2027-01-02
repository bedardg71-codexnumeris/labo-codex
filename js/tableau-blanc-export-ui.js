/* ===============================
   MODULE TABLEAU-BLANC-EXPORT-UI — la fenêtre « Exporter le tableau » (tableau blanc, lot D, 29 déc. 2026)

   On choisit ce qui sort (tout le tableau, ce qui est à l'écran, la planche des marqueurs d'une vidéo), on voit la page,
   puis on touche « Enregistrer ». Les fichiers sont faits par js/tableau-blanc-export.js.

   - Le tableau se prépare tout seul à chaque choix, une préparation à la fois ; la planche, sur demande : elle est plus
     longue, dit où elle en est et s'arrête. Ses images prêtes, « Aperçu de la planche » s'ouvre par-dessus
     (js/tableau-blanc-planche-ui.js) : on y dispose les images et on y enregistre. Fermé, il se rouvre où on l'a laissé.
   - « Enregistrer » ne s'allume qu'une fois le fichier prêt : la feuille de partage de l'iPad veut un toucher frais.
     Sur un appareil tactile qui la connaît, elle s'ouvre ; ailleurs, le fichier est téléchargé.
   - Rien n'est gardé : fermer la fenêtre jette ce qui a été préparé, et arrête une planche en cours.

   Les noms (tableau, vidéos) sont posés par `textContent`. ⛔ Pas de `innerHTML` ici.

   Dépendances, lues à l'appel : window.TableauBlancExport, TableauBlancPlancheUI, TableauBlancVideo, TableauBlancContenu, FichierSortant,
   Appareil, TailleFichier. Ouverte par js/modelisation.js (`exporterTableau`).
   Banc : tests/integration/tableau-blanc-export.spec.js.
   =============================== */

(function () {
'use strict';

// Mots à valider par Grégoire (consigne du lot D, § 7).
var MOTS = {
    titre: 'Exporter le tableau',
    quoi: 'Ce qui est export\u00e9',
    tout: 'Tout le tableau',
    ecran: 'Ce qui est \u00e0 l\u2019\u00e9cran',
    planche: 'Planche des marqueurs d\u2019une vid\u00e9o',
    format: 'Format',
    pdf: 'PDF (une page lettre)',
    image: 'Image (JPEG)',
    quelleVideo: 'Quelle vid\u00e9o\u00a0?',
    // La même vidéo posée deux fois porte deux fois le même nom : le nombre de marqueurs aide à les distinguer.
    uneVideo: function (nom, n) { return nom + ' (' + window.TableauBlancVideo.MOTS.marqueurs(n) + ')'; },
    detailPlanche: function (n) {
        return (n > 1 ? 'Une image pour chacun des ' + n + ' marqueurs' : 'L\u2019image du marqueur')
            + ', avec ce qui y est \u00e9crit. Tu ' + (n > 1 ? 'les disposes' : 'la disposes') + ' sur la page avant d\u2019enregistrer.';
    },
    sansFichier: 'Le fichier de cette vid\u00e9o n\u2019est pas ouvert. Choisis-le de nouveau pour pr\u00e9parer la planche.',
    choisirDeNouveau: 'Choisir de nouveau',
    preparerPlanche: 'Pr\u00e9parer la planche',
    rouvrirApercu: 'Rouvrir l\u2019aper\u00e7u',
    preparation: 'Pr\u00e9paration de l\u2019aper\u00e7u\u2026',
    avance: function (n, total) { return 'Image ' + n + ' sur ' + total; },
    arreter: 'Arr\u00eater',
    arretEnCours: 'Arr\u00eat\u2026',
    arretee: 'Pr\u00e9paration arr\u00eat\u00e9e. Rien n\u2019a \u00e9t\u00e9 enregistr\u00e9.',
    prete: function (f, poids) { return 'Pr\u00eat\u00a0: \u00ab\u00a0' + f + '\u00a0\u00bb (' + poids + ').'; },
    ratees: function (numeros) {
        return numeros.length > 1
            ? 'Les images des marqueurs ' + numeros.join(', ') + ' n\u2019ont pas pu \u00eatre saisies. La planche le dit \u00e0 leur place et garde ce qui est \u00e9crit.'
            : 'L\u2019image du marqueur ' + numeros[0] + ' n\u2019a pas pu \u00eatre saisie. La planche le dit \u00e0 sa place et garde ce qui est \u00e9crit.';
    },
    ecritCache: 'Ce qui est \u00e9crit est cach\u00e9 \u00e0 l\u2019\u00e9cran\u00a0: il ne sera pas dans le fichier.',
    images: 'Ce fichier sort de Luciole. V\u00e9rifie qu\u2019aucun \u00e9l\u00e8ve n\u2019est reconnaissable sur les images avant de le partager.',
    anonymise: 'Mode anonymis\u00e9\u00a0: le nom de la vid\u00e9o est retir\u00e9. Le nom du tableau, ce qui est \u00e9crit et les images restent tels quels.',
    rienAVoir: 'Rien \u00e0 exporter\u00a0: ce qui est \u00e9crit est cach\u00e9.',
    echec: 'Le fichier n\u2019a pas pu \u00eatre pr\u00e9par\u00e9. L\u2019appareil manque peut-\u00eatre de m\u00e9moire\u00a0: ferme d\u2019autres onglets, puis r\u00e9essaie.',
    apercu: 'Aper\u00e7u du fichier',
    fermer: 'Fermer',
    enregistrer: 'Enregistrer',
    telecharger: 'T\u00e9l\u00e9charger',
    telecharge: 'Fichier t\u00e9l\u00e9charg\u00e9.',
    partageRate: 'Le partage n\u2019a pas abouti. \u00ab\u00a0T\u00e9l\u00e9charger\u00a0\u00bb enregistre le fichier autrement.'
};

var ID = 'overlay-tableau-export';
var ATTENTE_VIDEO = 8000;   // ms : le temps qu'une vidéo choisie de nouveau montre son image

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

/** Un groupe de boutons ronds. `choix` : `[[valeur, mots]]` ; `actuel` absent : rien n'est présélectionné. */
function groupe(nom, titre, choix, actuel, surChoix) {
    var cadre = creer('fieldset', 'tableau-export-choix');
    cadre.id = 'tableau-export-' + nom;
    cadre.appendChild(creer('legend', '', titre));
    choix.forEach(function (c) {
        var etiquette = creer('label', 'model-reprise-case');
        var rond = creer('input');
        rond.type = 'radio';
        rond.name = 'tableau-export-' + nom;
        rond.value = c[0];
        rond.checked = c[0] === actuel;
        rond.addEventListener('change', function () { surChoix(c[0]); });
        etiquette.appendChild(rond);
        etiquette.appendChild(creer('span', '', c[1]));
        cadre.appendChild(etiquette);
    });
    return cadre;
}

/** La feuille de partage sert sur les appareils tactiles ; ailleurs, on télécharge. */
function peutPartager(fichier) {
    var appareil = window.Appareil && window.Appareil.ici().appareil;
    if (['iPad', 'iPhone', 'Android'].indexOf(appareil) === -1) return false;
    if (!navigator.share || !navigator.canShare) return false;
    try { return navigator.canShare({ files: [fichier] }) === true; } catch (e) { return false; }
}

/**
 * Partage le fichier, ou le télécharge. À appeler DANS le toucher : rien d'asynchrone avant `share`.
 * @param {{blob: Blob, nom: string}} r
 * @param {function('telecharge'|'partage'|'rate', string=): void} suite
 */
function livrer(r, suite) {
    var fichier = new File([r.blob], r.nom, { type: r.blob.type });
    if (!peutPartager(fichier)) { suite('telecharge', telechargerFichier(r)); return; }
    // `files` SEUL (1er déc. 2026, js/codex.js) : un titre devient un second fichier sur iPadOS.
    navigator.share({ files: [fichier] }).then(function () { suite('partage'); }, function (e) {
        console.warn('[Tableau blanc] Partage : ' + (e && e.name));
        suite('rate', MOTS.partageRate);
    });
}
function telechargerFichier(r) {
    window.FichierSortant.telecharger(r.blob, r.nom);
    return MOTS.telecharge;
}
function motPret(r) { return MOTS.prete(r.nom, window.TailleFichier.dire(r.blob.size, { decimales: 1 })); }

/**
 * Ouvre la fenêtre.
 * @param {{moteur: Object, nom: string, couleur: string, lireImage: function, choisirVideo: function(string): Promise}} source
 *   le tableau ouvert ; `choisirVideo` : « Choisir de nouveau » le fichier d'une vidéo
 */
function ouvrir(source) {
    if (document.getElementById(ID)) return;
    var X = window.TableauBlancExport, moteur = source.moteur;
    moteur.arreterLesVideos();

    var videos = X.videosAnnotees(moteur);
    var etat = { quoi: 'tout', format: 'pdf', video: videos.length === 1 ? videos[0].id : null };
    var ouverte = true;
    var demande = 0;              // la dernière préparation demandée gagne
    var file = Promise.resolve(); // une à la fois : la mémoire de l'iPad
    var resultat = null;          // le fichier prêt
    var planche = null;           // la préparation en cours : { arretee }
    var prete = null;             // la planche prête : { video, images, etat }
    var adresse = null;           // l'aperçu montré
    var focusPrecedent = document.activeElement;

    /* ----- la fenêtre ----- */
    var fond = creer('div', 'modal-overlay actif');
    fond.id = ID;
    fond.setAttribute('role', 'presentation');
    var fenetre = creer('div', 'modal-contenu modal-compact');
    fenetre.setAttribute('role', 'dialog');
    fenetre.setAttribute('aria-modal', 'true');
    fenetre.setAttribute('aria-labelledby', 'tableau-export-titre');
    fenetre.tabIndex = -1;
    var titre = creer('h3', 'modal-titre', MOTS.titre);
    titre.id = 'tableau-export-titre';
    fenetre.appendChild(titre);

    var section = creer('div', 'modal-section tableau-export');
    var quoi = [['tout', MOTS.tout], ['ecran', MOTS.ecran]];
    if (videos.length) quoi.push(['planche', MOTS.planche]);
    section.appendChild(groupe('quoi', MOTS.quoi, quoi, etat.quoi, function (v) { etat.quoi = v; actualiser(); }));
    var formats = groupe('format', MOTS.format, [['pdf', MOTS.pdf], ['image', MOTS.image]], etat.format, function (v) { etat.format = v; actualiser(); });
    section.appendChild(formats);
    var choixVideo = groupe('video', MOTS.quelleVideo, videos.map(function (v) {
        return [v.id, MOTS.uneVideo(X.estAnonymise() ? X.MOTS.video : v.nom, v.marqueurs.length)];
    }), etat.video, function (v) { etat.video = v; actualiser(); });
    section.appendChild(choixVideo);

    var detail = creer('p', 'tableau-export-detail');
    section.appendChild(detail);
    var gestes = creer('div', 'tableau-export-gestes');
    var btnChoisir = bouton('btn btn-neutre', 'tableau-export-choisir', MOTS.choisirDeNouveau, choisirDeNouveau);
    var btnPreparer = bouton('btn btn-neutre', 'tableau-export-preparer', MOTS.preparerPlanche, preparerPlanche);
    var btnArreter = bouton('btn btn-neutre', 'tableau-export-arreter', MOTS.arreter, arreterPlanche);
    [btnChoisir, btnPreparer, btnArreter].forEach(function (b) { gestes.appendChild(b); });
    section.appendChild(gestes);

    var apercu = creer('div', 'tableau-export-apercu');
    var page = creer('div', 'tableau-export-page');
    var vue = creer('img');
    vue.alt = MOTS.apercu;
    page.appendChild(vue);
    apercu.appendChild(page);
    section.appendChild(apercu);

    var statut = creer('p', 'tableau-export-statut');
    statut.id = 'tableau-export-statut';
    statut.setAttribute('role', 'status');
    section.appendChild(statut);
    if (moteur.ecritEstCache()) section.appendChild(creer('p', 'tableau-garder-rappel', MOTS.ecritCache));
    if (moteur.contenu().objets.some(window.TableauBlancContenu.estSupport)) section.appendChild(creer('p', 'tableau-garder-rappel', MOTS.images));
    if (X.estAnonymise()) section.appendChild(creer('p', 'tableau-garder-rappel', MOTS.anonymise));
    fenetre.appendChild(section);

    var actions = creer('div', 'modal-actions');
    var btnFermer = bouton('btn btn-neutre', 'tableau-export-fermer', MOTS.fermer, fermer);
    var btnTelecharger = bouton('btn btn-neutre', 'tableau-export-telecharger', MOTS.telecharger, telecharger);
    var btnEnregistrer = bouton('btn btn-principal', 'tableau-export-enregistrer', MOTS.enregistrer, enregistrer);
    [btnFermer, btnTelecharger, btnEnregistrer].forEach(function (b) { actions.appendChild(b); });
    fenetre.appendChild(actions);
    fond.appendChild(fenetre);

    function montrer(el, oui) { el.classList.toggle('u-hide', !oui); }
    function dire(texte, erreur) {
        statut.textContent = texte;
        statut.classList.toggle('tableau-garder-erreur', !!erreur);
    }

    /* ----- ce qui est prêt ----- */

    function oublier() {
        resultat = null;
        btnEnregistrer.disabled = true;
        montrer(btnTelecharger, false);
        montrer(apercu, false);
        vue.removeAttribute('src');
        if (adresse) URL.revokeObjectURL(adresse);
        adresse = null;
    }

    function rendrePret(r) {
        resultat = r;
        btnEnregistrer.disabled = false;
        dire(motPret(r));
    }

    /** L'image montrée est celle du fichier, à sa place sur la page. */
    function montrerApercu(r) {
        adresse = URL.createObjectURL(r.apercu);
        vue.src = adresse;
        page.classList.toggle('tableau-export-page--libre', !r.page);
        page.classList.toggle('tableau-export-page--debout', !!r.page && r.page.hauteur > r.page.largeur);
        page.removeAttribute('style');
        vue.removeAttribute('style');
        if (r.page) placerSurLaPage(r.page, r.image);
        montrer(apercu, true);
    }
    function placerSurLaPage(p, image) {
        page.style.aspectRatio = p.largeur + ' / ' + p.hauteur;
        vue.style.left = (100 * image.x / p.largeur) + '%';
        vue.style.top = (100 * image.y / p.hauteur) + '%';
        vue.style.width = (100 * image.l / p.largeur) + '%';
        vue.style.height = (100 * image.h / p.hauteur) + '%';
    }

    /* ----- préparer ----- */

    function laVideo() {
        // Relue à chaque fois : « Choisir de nouveau » l'ouvre pendant que la fenêtre est là.
        return X.videosAnnotees(moteur).filter(function (v) { return v.id === etat.video; })[0] || null;
    }

    function actualiser() {
        var pourPlanche = etat.quoi === 'planche';
        demande++;
        oublier();
        dire('');
        montrer(formats, !pourPlanche);
        montrer(choixVideo, pourPlanche && videos.length > 1);
        montrer(btnArreter, false);
        var v = pourPlanche ? laVideo() : null;
        montrer(btnPreparer, pourPlanche && (!v || v.ouverte));
        btnPreparer.disabled = !v;
        btnPreparer.textContent = plancheDe(v) ? MOTS.rouvrirApercu : MOTS.preparerPlanche;
        montrer(btnEnregistrer, !pourPlanche);     // une planche s'enregistre dans son aperçu
        montrer(btnChoisir, !!v && !v.ouverte);
        montrer(detail, !!v);
        if (v) detail.textContent = v.ouverte ? MOTS.detailPlanche(v.marqueurs.length) : MOTS.sansFichier;
        if (!pourPlanche) preparerTableau();
    }

    function preparerTableau() {
        var rang = demande, choix = { quoi: etat.quoi, format: etat.format };
        dire(MOTS.preparation);
        file = file.then(async function () {
            if (!ouverte || rang !== demande) return;
            try {
                var r = await X.exporterTableau(source, choix);
                if (!ouverte || rang !== demande) return;
                if (!r) { dire(MOTS.rienAVoir); return; }
                montrerApercu(r);
                rendrePret(r);
            } catch (e) {
                console.error('[Tableau blanc] L\'exportation a échoué :', e && e.name);
                if (ouverte && rang === demande) dire(MOTS.echec, true);
            }
        });
    }

    function verrouiller(oui) {
        section.querySelectorAll('input').forEach(function (i) { i.disabled = oui; });
        montrer(btnPreparer, !oui);
        montrer(btnArreter, oui);
        btnArreter.disabled = false;
        (oui ? btnArreter : btnPreparer).focus();
    }

    /** Les images déjà prêtes de cette vidéo : le tableau ne change pas pendant que la fenêtre est là. */
    function plancheDe(v) { return v && prete && prete.video === v.id ? prete : null; }

    function montrerLaPlanche() {
        window.TableauBlancPlancheUI.ouvrir(prete.images, prete.etat, {
            motPret: function (r) { return motPret(r) + (prete.images.ratees.length ? ' ' + MOTS.ratees(prete.images.ratees) : ''); },
            motEchec: MOTS.echec, livrer: livrer, telecharger: telechargerFichier,
            surFermeture: function (e) { prete.etat = e; }
        });
    }

    function preparerPlanche() {
        if (planche) return;
        if (plancheDe(laVideo())) { montrerLaPlanche(); return; }
        var p = planche = { arretee: false };
        oublier();
        verrouiller(true);
        dire(MOTS.preparation);
        file = file.then(async function () {
            try {
                var r = await X.preparerPlanche(source, etat.video, {
                    surAvance: function (n, total) { dire(MOTS.avance(n, total)); },
                    arrete: function () { return p.arretee; }
                });
                planche = null;
                if (!ouverte) return;
                verrouiller(false);
                if (!r) { dire(MOTS.arretee); return; }
                prete = { video: etat.video, images: r, etat: null };
                actualiser();
                montrerLaPlanche();
            } catch (e) {
                console.error('[Tableau blanc] La planche des marqueurs a échoué :', e && e.name);
                planche = null;
                if (!ouverte) return;
                verrouiller(false);
                dire(MOTS.echec, true);
            }
        });
    }

    function arreterPlanche() {
        if (!planche) return;
        planche.arretee = true;
        btnArreter.disabled = true;
        dire(MOTS.arretEnCours);
    }

    async function choisirDeNouveau() {
        var id = etat.video;
        await source.choisirVideo(id);
        // Le fichier est pris ; son image arrive un peu après.
        var limite = Date.now() + ATTENTE_VIDEO;
        while (ouverte && !moteur.lecteurDe(id) && moteur.videos().some(function (v) { return v.id === id && v.ouverte; }) && Date.now() < limite) {
            await new Promise(function (r) { setTimeout(r, 60); });
        }
        if (ouverte && etat.quoi === 'planche') actualiser();
    }

    /* ----- enregistrer ----- */

    function telecharger() { if (resultat) dire(telechargerFichier(resultat)); }

    function enregistrer() {
        if (!resultat) return;
        livrer(resultat, function (suite, mot) {
            if (suite === 'partage') { fermer(); return; }
            if (!ouverte) return;
            dire(mot);
            if (suite === 'rate') montrer(btnTelecharger, true);
        });
    }

    /* ----- fermer, clavier ----- */

    function fermer() {
        if (!ouverte) return;
        ouverte = false;
        if (planche) planche.arretee = true;
        document.removeEventListener('keydown', surTouche, true);
        oublier();
        fond.remove();
        if (focusPrecedent && typeof focusPrecedent.focus === 'function') { try { focusPrecedent.focus(); } catch (e) { /* élément détaché */ } }
    }

    function surTouche(e) {
        // Une question de Luciole (« Choisir de nouveau », autre fichier) est par-dessus : elle a ses touches.
        // De même l'aperçu de la planche.
        if (document.getElementById('overlay-ui-dialogue') || document.getElementById('overlay-planche-apercu')) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fermer(); return; }
        // Le reste ne va pas au tableau : son moteur n'écoute pas le clavier sous une fenêtre.
        if (e.key !== 'Tab') return;
        if (!fenetre.contains(e.target)) { e.preventDefault(); btnFermer.focus(); return; }
        var atteignables = Array.from(fenetre.querySelectorAll('button, input')).filter(function (b) { return !b.disabled && b.offsetParent; });
        var bout = e.shiftKey ? atteignables[0] : atteignables[atteignables.length - 1];
        if (document.activeElement === bout) { e.preventDefault(); (e.shiftKey ? atteignables[atteignables.length - 1] : atteignables[0]).focus(); }
    }
    fond.addEventListener('click', function (e) { if (e.target === fond && !planche) fermer(); });
    document.addEventListener('keydown', surTouche, true);

    document.body.appendChild(fond);
    fenetre.focus();
    actualiser();
}

// `livrer`, `telecharger`, `motPret` : lus aussi par js/travaux-exporter-affichee.js (2 janv. 2027).
window.TableauBlancExportUI = { MOTS: MOTS, ouvrir: ouvrir, livrer: livrer, telecharger: telechargerFichier, motPret: motPret };

})();
