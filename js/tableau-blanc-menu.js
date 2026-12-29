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
    bulleCacherEcrit: 'Allum\u00e9\u00a0: seules les images et les vid\u00e9os sont montr\u00e9es. \u00c9crire remontre ce qui est \u00e9crit.',
    devant: 'Mettre devant',
    derriere: 'Mettre derri\u00e8re',
    ordre: 'Ordre de l\u2019image ou de la vid\u00e9o',
    // Lot C3-b (29 déc. 2026), mots à valider.
    pointeur: 'Pointeur',
    bullePointeur: 'Allum\u00e9\u00a0: pendant la lecture, le Stylo laisse sur la vid\u00e9o un trait qui s\u2019efface, et qui repara\u00eet au m\u00eame moment \u00e0 chaque passage. Vid\u00e9o arr\u00eat\u00e9e, il \u00e9crit comme d\u2019habitude.',
    dureePointeur: 'Dur\u00e9e du trait du pointeur',
    secondes: function (n) { return 'S\u2019efface apr\u00e8s ' + n + '\u00a0s'; },
    // Lot C2 (28 déc. 2026), mots à valider (consigne du lot C2, § 7).
    garder: 'Garder en biblioth\u00e8que',
    bibliotheque: 'Biblioth\u00e8que de tableaux\u2026',
    bulleBibliotheque: 'Les tableaux mod\u00e8les gard\u00e9s pour tous tes groupes et tous tes trimestres',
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
 * image est prise. Lot C3-b : « Pointeur », quand une vidéo est sur le tableau, et la durée de son trait quand il est allumé.
 */
function htmlSurLeTableau() {
    return '<div class="tableau-sur-scene" id="model-tableau-sur">'
        + '<div class="tableau-ordre u-hide" id="model-tableau-ordre" role="group" aria-label="' + MOTS.ordre + '">'
        + '<button type="button" class="travaux-btn-zoom" data-action="modelisation.imageDevant">' + MOTS.devant + '</button>'
        + '<button type="button" class="travaux-btn-zoom" data-action="modelisation.imageDerriere">' + MOTS.derriere + '</button>'
        + '</div>'
        + '<div class="tableau-pointeur u-hide" id="model-tableau-pointeur">'
        + '<select class="travaux-btn-zoom u-hide" id="model-pointeur-duree" data-on-change="modelisation.choisirDureeDuPointeur" aria-label="' + MOTS.dureePointeur + '">'
        + window.TableauBlancPointeur.DUREES.map(function (n) { return '<option value="' + n + '">' + MOTS.secondes(n) + '</option>'; }).join('')
        + '</select>'
        + '<button type="button" class="travaux-btn-zoom tableau-btn-bascule" id="model-btn-pointeur" data-action="modelisation.basculerPointeur" aria-pressed="false" title="' + MOTS.bullePointeur + '">' + MOTS.pointeur + '</button>'
        + '</div>'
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
 * @param {{fiches: Array, ouvertId: string|null, nomOuvert: string|null, trimestreId: string|null}} etat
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
    marquerMotif: marquerMotif
};

})();
