/* ===============================
   MODULE TABLEAU-BLANC-MENU — le menu des tableaux et les commandes propres au tableau vide (lot B, 28 déc. 2026)

   Ce module ne fait que BÂTIR ce qu'on voit : le bouton qui porte le nom du tableau ouvert et sa liste, les quatre
   motifs du menu « Fond », les boutons d'agrandissement, l'écran sans rien d'ouvert. Aucun geste ne se décide ici :
   chaque bouton porte un `data-action` de `modelisation`, qui passe au rangement ou au moteur.

   ⛔ Aucune question n'est posée dans le menu (exigence de Grégoire, 27 déc. 2026) : Renommer et Supprimer ouvrent
   une fenêtre de Luciole (`uiDialogues`), depuis js/modelisation.js.

   Les noms de tableaux viennent de la personne, ou d'un codex ouvert : ils sont posés par `textContent`, jamais par
   innerHTML. Icônes de Luciole, aucun emoji, aucun gestionnaire en ligne.

   Mots à valider par Grégoire (consigne du lot B, § 9) : ils sont tous dans `MOTS`.
   =============================== */

(function () {
'use strict';

var MOTS = {
    bouton: 'Tableaux',
    bulleBouton: 'Les tableaux de ce groupe',
    nouveau: '+ Tableau',
    bulleNouveau: 'Ouvrir un tableau vide',
    sansTrimestre: 'Crée d\u2019abord un trimestre\u00a0: un tableau se range avec son trimestre.',
    aucun: 'Aucun tableau pour ce groupe.',
    renommer: 'Renommer',
    dupliquer: 'Dupliquer',
    supprimer: 'Supprimer',
    motifs: 'Motif du tableau',
    fonds: { vierge: 'Vierge', ligne: 'Lign\u00e9', quadrille: 'Quadrill\u00e9', pointille: 'Pointill\u00e9' },
    zoomMoins: 'R\u00e9duire',
    zoomPlus: 'Agrandir',
    zoomCent: 'Revenir \u00e0 100\u00a0%',
    toutVoir: 'Tout voir',
    bulleToutVoir: 'Montrer tout ce qui est \u00e9crit sur le tableau',
    ecrireAuDoigt: '\u00c9crire au doigt',
    bulleEcrireAuDoigt: 'Allum\u00e9\u00a0: un doigt seul \u00e9crit. \u00c9teint\u00a0: un doigt seul d\u00e9place le tableau, le stylet \u00e9crit.',
    // Lot C (28 déc. 2026), mots à valider (consigne du lot C, § 8).
    image: '+ M\u00e9dia',   // « + Image » jusqu'au lot C3 : il pose aussi une vidéo
    bulleImage: 'Poser une photo, une page de document ou une vid\u00e9o sur le tableau',
    photo: 'Photo\u2026',
    bullePhoto: 'Poser une ou plusieurs photos\u00a0: de l\u2019appareil, ou prises sur place',
    pages: 'Page d\u2019un document\u2026',
    bullePages: 'Poser une ou plusieurs pages d\u2019un PDF ou d\u2019un document du tableau blanc',
    // Lot C3 (28 déc. 2026), mots à valider (consigne du lot C3, § 8).
    video: 'Vid\u00e9o\u2026',
    bulleVideo: 'Poser une vid\u00e9o de l\u2019appareil. Le fichier reste sur l\u2019appareil\u00a0: Luciole n\u2019en garde que ce que tu \u00e9cris dessus.',
    cacherEcrit: 'Cacher ce qui est \u00e9crit',
    bulleCacherEcrit: 'Allum\u00e9\u00a0: seuls les images, les vid\u00e9os et les signes sont montr\u00e9s. \u00c9crire remontre ce qui est \u00e9crit.',
    devant: 'Mettre devant',
    derriere: 'Mettre derri\u00e8re',
    ordre: 'Ordre de l\u2019image, de la vid\u00e9o ou du signe',
    // Lot E1 (31 déc. 2026), mots à valider (consigne du lot E, § 9).
    deverrouiller: 'D\u00e9verrouiller',
    bulleDeverrouiller: 'Lib\u00e9rer les signes de ce sch\u00e9ma pour les d\u00e9placer un \u00e0 un',
    verrouiller: 'Verrouiller',
    bulleVerrouiller: 'R\u00e9unir les signes de ce sch\u00e9ma pour le d\u00e9placer d\u2019un bloc',
    // Lot E2-b (31 déc. 2026), mots à valider (consigne du lot E, § 9).
    retourner: 'Retourner',
    bulleRetourner: 'Retourner le signe pris\u00a0: sa gauche passe \u00e0 droite',
    decrocher: 'D\u00e9crocher',
    bulleDecrocher: 'Ce qui est pris ne suit plus l\u2019objet sur lequel il est pos\u00e9',
    // Lot E2-c (31 déc. 2026), mots à valider (consigne du lot E, § 9).
    etapes: '\u00c9tapes',
    etapePrecedente: '\u00c9tape pr\u00e9c\u00e9dente',
    etapeSuivante: '\u00c9tape suivante',
    etapeDe: function (j, n, nom) { return '\u00c9tape ' + j + ' de ' + n + (nom ? ' \u00b7 ' + nom : ''); },
    aimant: 'Aimant',
    bulleAimant: 'Allum\u00e9\u00a0: ce que tu d\u00e9places s\u2019aligne sur ses voisins.',
    // Lot E2-a (31 déc. 2026), mots à valider (consigne du lot E, § 9).
    atelier: 'Atelier de signes\u2026',
    bulleAtelier: 'Cr\u00e9er ses propres signes \u00e0 partir de pi\u00e8ces simples',
    // Lot C2 (28 déc. 2026), mots à valider (consigne du lot C2, § 7).
    garder: 'Garder en biblioth\u00e8que',
    bibliotheque: 'Biblioth\u00e8que de tableaux\u2026',
    bulleBibliotheque: 'Les tableaux mod\u00e8les gard\u00e9s pour tous tes groupes et tous tes trimestres',
    // Lot D (29 déc. 2026), mots à valider (consigne du lot D, § 7).
    exporter: 'Exporter\u2026',
    bulleExporter: 'Faire du tableau ouvert un PDF ou une image, ou la planche des marqueurs d\u2019une vid\u00e9o',
    exporterVide: 'Rien \u00e0 exporter\u00a0: ce tableau est vide.',
    vide: 'Ouvre un tableau vide, ou un fichier \u00e0 annoter.',
    ouvrir: '+ Ouvrir'
};

var ICONES = 'icons/luciole/';

function creer(balise, classe, texte) {
    var el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
}

function bouton(classe, action, param, texte) {
    var b = creer('button', classe, texte);
    b.type = 'button';
    b.setAttribute('data-action', action);
    if (param !== undefined) b.setAttribute('data-param', String(param));
    return b;
}

function boutonIcone(classe, action, param, fichier, nom) {
    var b = bouton(classe, action, param);
    b.title = nom;
    b.setAttribute('aria-label', nom);
    var img = creer('img', 'btn-delete-icon');
    img.src = ICONES + fichier;
    img.alt = '';
    b.appendChild(img);
    return b;
}

/** Le bouton du menu et sa liste, vides : `remplir` les met à jour. HTML de l'application, sans donnée de la personne. */
function htmlDuMenu() {
    return '<div class="actions-menu tableau-menu">'
        + '<button type="button" class="model-btn-ouvrir-compact model-btn-reprendre tableau-menu-bouton" id="model-btn-tableaux" aria-haspopup="true" title="' + MOTS.bulleBouton + '">'
        + '<span id="model-nom-tableau" class="tableau-menu-nom-courant">' + MOTS.bouton + '</span> <span class="barre2-fleche" aria-hidden="true">\u25BE</span></button>'
        + '<div class="actions-dropdown tableau-menu-liste" id="model-tableaux-dropdown"></div>'
        + '</div>';
}

/** Les commandes d'agrandissement du tableau, à la place du zoom des documents. */
function htmlDesCommandes() {
    return '<div class="annot-bande-soudee">'
        + '<button type="button" class="travaux-btn-zoom" data-action="modelisation.tableauZoomMoins" title="' + MOTS.zoomMoins + '" aria-label="' + MOTS.zoomMoins + '">\u2212</button>'
        + '<button type="button" class="travaux-btn-zoom" id="model-tableau-zoom" data-action="modelisation.tableauZoomCent" title="' + MOTS.zoomCent + '">100\u00a0%</button>'
        + '<button type="button" class="travaux-btn-zoom" data-action="modelisation.tableauZoomPlus" title="' + MOTS.zoomPlus + '" aria-label="' + MOTS.zoomPlus + '">+</button>'
        + '</div>'
        + '<button type="button" class="travaux-btn-zoom" data-action="modelisation.tableauToutVoir" title="' + MOTS.bulleToutVoir + '">' + MOTS.toutVoir + '</button>';
}

/**
 * Lots C et C3 : le bouton qui pose une photo, une page de document ou une vidéo.
 * À la suite des commandes d'agrandissement, tableau ouvert seulement.
 */
function htmlDesImages() {
    return '<div class="actions-menu tableau-menu-image">'
        + '<button type="button" class="travaux-btn-zoom" id="model-btn-image" aria-haspopup="true" title="' + MOTS.bulleImage + '">' + MOTS.image + ' <span class="barre2-fleche" aria-hidden="true">\u25BE</span></button>'
        + '<div class="actions-dropdown" id="model-image-dropdown">'
        + '<button type="button" class="actions-item" id="model-image-photo" data-action="modelisation.poserPhotos" title="' + MOTS.bullePhoto + '">' + MOTS.photo + '</button>'
        + '<button type="button" class="actions-item" id="model-image-pages" data-action="modelisation.poserPages" title="' + MOTS.bullePages + '">' + MOTS.pages + '</button>'
        + '<button type="button" class="actions-item" id="model-image-video" data-action="modelisation.poserVideo" title="' + MOTS.bulleVideo + '">' + MOTS.video + '</button>'
        + '</div></div>';
}

/**
 * Lot C : ce qui se pose SUR le tableau, en haut à droite. « Cacher ce qui est écrit » y est toujours (la barre du haut
 * n'a plus de place à 1180 px, mesuré le 28 déc. 2026) ; « Mettre devant » et « Mettre derrière » s'y ajoutent quand une
 * image est prise.
 */
function htmlSurLeTableau() {
    return '<div class="tableau-sur-scene" id="model-tableau-sur">'
        // Lot E2-c : la barre des étapes, en tête du groupe ; elle ne paraît que s'il y a des étapes à jouer.
        + '<div class="tableau-etapes u-hide" id="model-tableau-etapes" role="group" aria-label="' + MOTS.etapes + '">'
        + '<button type="button" class="travaux-btn-zoom" id="model-btn-etape-prec" data-action="modelisation.etapePrecedente" title="' + MOTS.etapePrecedente + '" aria-label="' + MOTS.etapePrecedente + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>'
        + '<span class="tableau-etapes-nom" id="model-etapes-nom" aria-live="polite"></span>'
        + '<button type="button" class="travaux-btn-zoom" id="model-btn-etape-suiv" data-action="modelisation.etapeSuivante" title="' + MOTS.etapeSuivante + '" aria-label="' + MOTS.etapeSuivante + '"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>'
        + '</div>'
        + '<div class="tableau-ordre u-hide" id="model-tableau-ordre" role="group" aria-label="' + MOTS.ordre + '">'
        + '<button type="button" class="travaux-btn-zoom" data-action="modelisation.imageDevant">' + MOTS.devant + '</button>'
        + '<button type="button" class="travaux-btn-zoom" data-action="modelisation.imageDerriere">' + MOTS.derriere + '</button>'
        + '</div>'
        + '<button type="button" class="travaux-btn-zoom u-hide" id="model-btn-deverrouiller" data-action="modelisation.deverrouillerSchema" title="' + MOTS.bulleDeverrouiller + '">' + MOTS.deverrouiller + '</button>'
        + '<button type="button" class="travaux-btn-zoom u-hide" id="model-btn-verrouiller" data-action="modelisation.verrouillerSchema" title="' + MOTS.bulleVerrouiller + '">' + MOTS.verrouiller + '</button>'
        + '<button type="button" class="travaux-btn-zoom u-hide" id="model-btn-retourner" data-action="modelisation.retournerSigne" title="' + MOTS.bulleRetourner + '">' + MOTS.retourner + '</button>'
        + '<button type="button" class="travaux-btn-zoom u-hide" id="model-btn-decrocher" data-action="modelisation.decrocherSigne" title="' + MOTS.bulleDecrocher + '">' + MOTS.decrocher + '</button>'
        + window.TableauBlancPalette.htmlDuBouton()
        + '<button type="button" class="travaux-btn-zoom tableau-btn-bascule" id="model-btn-aimant" data-action="modelisation.basculerAimant" aria-pressed="true" title="' + MOTS.bulleAimant + '">' + MOTS.aimant + '</button>'
        + '<button type="button" class="travaux-btn-zoom tableau-btn-bascule" id="model-btn-cacher-ecrit" data-action="modelisation.basculerEcritCache" aria-pressed="false" title="' + MOTS.bulleCacherEcrit + '">' + MOTS.cacherEcrit + '</button>'
        + '</div>';
}

/** Les quatre motifs, sous les couleurs du menu « Fond ». */
function htmlDesMotifs() {
    return '<div class="tableau-motifs" id="model-fond-motifs">'
        + '<div class="actions-sous-titre">' + MOTS.motifs + '</div>'
        + window.TableauBlancContenu.FONDS.map(function (f) {
            return '<button type="button" class="actions-item tableau-motif" data-motif="' + f + '" data-action="modelisation.choisirMotif" data-param="' + f + '" aria-pressed="false">' + MOTS.fonds[f] + '</button>';
        }).join('')
        + '</div>';
}

/** L'écran sans rien d'ouvert : une phrase et les deux gestes. */
function htmlDeLEcranVide() {
    return '<p>' + MOTS.vide + '</p>'
        + '<div class="tableau-vide-gestes">'
        + '<button type="button" class="btn btn-principal" id="model-vide-nouveau" data-action="modelisation.nouveauTableau">' + MOTS.nouveau + '</button>'
        + '<button type="button" class="btn btn-neutre" data-action="modelisation.ouvrirFichierLocal">' + MOTS.ouvrir + '</button>'
        + '<button type="button" class="btn btn-neutre" id="model-vide-bibliotheque" data-action="tableauBlancBibliotheque.ouvrir" title="' + MOTS.bulleBibliotheque + '">' + MOTS.bibliotheque + '</button>'
        + '</div>';
}

/**
 * Met à jour le bouton et la liste.
 * @param {{fiches: Array, ouvertId: string|null, nomOuvert: string|null, trimestreId: string|null, ouvertEstVide: boolean}} etat
 */
function remplir(etat) {
    var nom = document.getElementById('model-nom-tableau');
    if (nom) nom.textContent = etat.nomOuvert || MOTS.bouton;
    var liste = document.getElementById('model-tableaux-dropdown');
    if (!liste) return;
    liste.replaceChildren();

    var nouveau = bouton('actions-item tableau-menu-nouveau', 'modelisation.nouveauTableau', undefined, MOTS.nouveau);
    nouveau.id = 'model-menu-nouveau';
    nouveau.title = etat.trimestreId ? MOTS.bulleNouveau : MOTS.sansTrimestre;
    nouveau.disabled = !etat.trimestreId;
    liste.appendChild(nouveau);
    // Lot C2 : la bibliothèque s'ouvre d'ici, avec ou sans trimestre (on peut la consulter et la ranger).
    var bibliotheque = bouton('actions-item tableau-menu-bibliotheque', 'tableauBlancBibliotheque.ouvrir', undefined, MOTS.bibliotheque);
    bibliotheque.id = 'model-menu-bibliotheque';
    bibliotheque.title = MOTS.bulleBibliotheque;
    liste.appendChild(bibliotheque);
    // Lot E2-a : l'atelier de signes s'ouvre d'ici aussi (et de la palette de signes).
    var atelier = bouton('actions-item tableau-menu-bibliotheque', 'modelisation.ouvrirAtelier', undefined, MOTS.atelier);
    atelier.id = 'model-menu-atelier';
    atelier.title = MOTS.bulleAtelier;
    liste.appendChild(atelier);
    // Lot D : seulement pour le tableau ouvert. Sa raison est écrite dessous : un toucher ne montre pas de bulle.
    if (etat.ouvertId) {
        var exporter = bouton('actions-item tableau-menu-bibliotheque', 'modelisation.exporterTableau', undefined, MOTS.exporter);
        exporter.id = 'model-menu-exporter';
        exporter.setAttribute('aria-describedby', 'model-menu-exporter-vide');
        liste.appendChild(exporter);
        var raison = creer('p', 'tableau-menu-aucun', MOTS.exporterVide);
        raison.id = 'model-menu-exporter-vide';
        liste.appendChild(raison);
        marquerExporter(etat.ouvertEstVide);
    }

    var videNouveau = document.getElementById('model-vide-nouveau');
    if (videNouveau) {
        videNouveau.disabled = !etat.trimestreId;
        videNouveau.title = etat.trimestreId ? MOTS.bulleNouveau : MOTS.sansTrimestre;
    }

    if (!etat.fiches.length) {
        liste.appendChild(creer('p', 'tableau-menu-aucun', etat.trimestreId ? MOTS.aucun : MOTS.sansTrimestre));
        return;
    }
    etat.fiches.forEach(function (f) {
        var rangee = creer('div', 'tableau-menu-rangee' + (f.id === etat.ouvertId ? ' actif' : ''));
        rangee.setAttribute('data-id', String(f.id));
        var ouvrir = bouton('actions-item tableau-menu-nom', 'modelisation.ouvrirTableau', f.id, String(f.nom || ''));
        if (f.id === etat.ouvertId) ouvrir.setAttribute('aria-current', 'true');
        rangee.appendChild(ouvrir);
        rangee.appendChild(bouton('tableau-menu-geste tableau-menu-mot', 'modelisation.renommerTableau', f.id, MOTS.renommer));
        rangee.appendChild(boutonIcone('tableau-menu-geste', 'modelisation.dupliquerTableau', f.id, 'copier.svg', MOTS.dupliquer));
        // Lot C2 : en démo le geste n'est pas offert (rien de la démo n'entre dans la vraie bibliothèque).
        if (etat.trimestreId !== 'demo') rangee.appendChild(boutonIcone('tableau-menu-geste', 'tableauBlancBibliotheque.garder', f.id, 'bibliotheque.svg', MOTS.garder));
        rangee.appendChild(boutonIcone('tableau-menu-geste', 'modelisation.supprimerTableau', f.id, 'supprimer.svg', MOTS.supprimer));
        liste.appendChild(rangee);
    });
}

/** « Exporter… » est sans effet sur un tableau vide ; la raison se lit alors sous le geste. */
function marquerExporter(vide) {
    var exporter = document.getElementById('model-menu-exporter');
    if (!exporter) return;
    exporter.disabled = vide;
    exporter.title = vide ? MOTS.exporterVide : MOTS.bulleExporter;
    document.getElementById('model-menu-exporter-vide').classList.toggle('u-hide', !vide);
}

/** Marque le motif du tableau ouvert dans le menu « Fond ». */
function marquerMotif(fond) {
    document.querySelectorAll('#model-fond-motifs [data-motif]').forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-motif') === fond ? 'true' : 'false');
    });
}

window.TableauBlancMenu = {
    MOTS: MOTS,
    htmlDuMenu: htmlDuMenu,
    htmlDesCommandes: htmlDesCommandes,
    htmlDesImages: htmlDesImages,
    htmlSurLeTableau: htmlSurLeTableau,
    htmlDesMotifs: htmlDesMotifs,
    htmlDeLEcranVide: htmlDeLEcranVide,
    remplir: remplir,
    marquerExporter: marquerExporter,
    marquerMotif: marquerMotif
};

})();
