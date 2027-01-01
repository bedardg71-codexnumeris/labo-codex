/* ===============================
   MODULE TABLEAU-BLANC-POSE — choisir ce qu'on pose sur un tableau : des photos, des pages de documents (lot C, 28 déc. 2026)

   Ce module PRÉPARE des images : il les choisit, les valide, les réduit et les rend en JPEG. Il ne range rien et ne
   pose rien : js/modelisation.js range chaque image (js/tableau-blanc-tableaux.js, `inscrireImage`) puis la donne au
   moteur (`poserImages`).

   - UNE PHOTO : le sélecteur du système, plusieurs à la fois ; sur l'iPad, il offre aussi l'appareil photo. Chaque
     fichier passe par `validerMagicBytes` (règle de sécurité 3) ; un HEIC par `HeicDecodeur`, comme dans Annoter.
     Un fichier refusé ou illisible est COMPTÉ et dit, les autres passent.
   - UNE PAGE DE DOCUMENT : d'un PDF de l'appareil ou d'un document déjà ouvert au tableau blanc. Une fenêtre montre
     les pages en vignettes ; on en coche une ou plusieurs. Pour un document annoté, la case « Avec ses annotations »
     les fond dans l'image, dessinées par le code partagé avec Annoter (js/annotation-dessin.js, `travauxOutils`).
     Le document d'origine et ses annotations ne changent pas. Une page devient une IMAGE : on ne peut plus y
     sélectionner le texte.

   Mots à valider par Grégoire (consigne du lot C, § 8) : ils sont tous dans `MOTS`.
   Noms de fichiers : posés par `textContent`, jamais par innerHTML.

   Dépendances, lues à l'appel : window.TableauBlancImages, window.travauxImport (validerMagicBytes),
   window.HeicDecodeur, pdfjsLib (son worker est préparé par `travauxVisionneuse.initialiser`, que l'outil appelle en
   s'allumant), window.annotationDessin, window.travauxOutils.
   Banc : tests/integration/tableau-blanc-images.spec.js.
   =============================== */

(function () {
'use strict';

var MOTS = {
    titre: 'Poser des pages d\u2019un document',
    message: 'Choisis un document, puis les pages \u00e0 poser. Chaque page devient une image\u00a0: on ne peut plus y s\u00e9lectionner le texte.',
    duPoste: 'Un PDF de cet appareil\u2026',
    dejaOuverts: 'Documents du tableau blanc',
    page: 'Page',
    avecAnnotations: 'Avec ses annotations',
    poser: 'Poser',
    poserN: ['Poser 1 page', 'Poser {n} pages'],
    annuler: 'Annuler',
    lecture: 'Lecture du document\u2026',
    preparation: 'Pr\u00e9paration des pages\u2026',
    protege: 'Ce PDF est prot\u00e9g\u00e9 par un mot de passe\u00a0: Luciole ne peut pas l\u2019ouvrir.',
    illisible: 'Ce document n\u2019a pas pu \u00eatre lu.',
    absent: 'Le fichier de ce document n\u2019est plus sur cet appareil.'
};

var LARGEUR_VIGNETTE = 150;

function creer(balise, classe, texte) {
    var el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
}

function liberer(canevas) { if (canevas) { canevas.width = 0; canevas.height = 0; } }

/* ----- les photos ----- */

/**
 * Ouvre le sélecteur du système. Résout avec les fichiers choisis ; une liste vide quand on annule.
 * @param {string} accepte - l'attribut `accept`
 * @param {boolean} plusieurs
 * @returns {Promise<File[]>}
 */
function choisirFichiers(accepte, plusieurs) {
    return new Promise(function (resoudre) {
        var input = document.createElement('input');
        input.type = 'file';
        input.accept = accepte;
        input.multiple = plusieurs === true;
        input.className = 'tableau-pose-fichier';
        var fini = false;
        function repondre(fichiers) {
            if (fini) return;
            fini = true;
            input.remove();
            resoudre(fichiers);
        }
        input.addEventListener('change', function () { repondre(Array.prototype.slice.call(input.files || [])); });
        input.addEventListener('cancel', function () { repondre([]); });
        document.body.appendChild(input);
        input.click();
    });
}

function choisirPhotos() {
    return choisirFichiers('image/*,.heic,.heif', true);
}

/** Une vidéo de l'appareil (lot C3), ou null quand on annule. Elle n'est ni lue ni rangée ici. */
async function choisirVideo() {
    return (await choisirFichiers('video/*,.mp4,.m4v,.mov,.webm', false))[0] || null;
}

async function octetsValides(fichier) {
    var I = window.travauxImport;
    if (!I || typeof I.validerMagicBytes !== 'function') return false;   // dans le doute, refuser
    return I.validerMagicBytes(fichier);
}

/**
 * Prépare une photo : octets vérifiés, HEIC converti, image réduite à 1 600 px, en JPEG.
 * Rejette si le fichier n'est pas une image lisible (l'appelant compte l'échec et continue).
 * @param {File|Blob} fichier
 * @returns {Promise<{blob: Blob, largeur: number, hauteur: number}>}
 */
async function preparerPhoto(fichier) {
    if (!(await octetsValides(fichier))) throw new Error('type refusé');
    if (fichier.type === 'application/pdf') throw new Error('un PDF n\'est pas une photo');
    var H = window.HeicDecodeur;
    var source = fichier;
    if (H && H.estHeic(fichier, fichier.name) && H.decodagePossible()) {
        try {
            source = (await H.convertirEnJpeg(fichier)).blob;
        } catch (e) {
            source = fichier;   // Safari sait lire un HEIC sans le décodeur : on le laisse essayer
        }
    }
    return window.TableauBlancImages.reduire(source, { page: false });
}

/* ----- les pages d'un document ----- */

/**
 * Fond les annotations d'une page d'Annoter sur un canevas déjà peint (la page), avec le dessin partagé.
 * @param {CanvasRenderingContext2D} ctx
 * @param {Object} page - `{ strokes, shapes, textAnnotations, stickers }`
 * @param {number} w - largeur du canevas
 * @param {number} h - hauteur du canevas
 */
async function fondreAnnotations(ctx, page, w, h) {
    var outils = window.travauxOutils, D = window.annotationDessin;
    if (!page || !outils || !D) return;
    var ratio = w / outils.RESOLUTION_REFERENCE;
    var reperes = D.reperesDe(outils, window.codesAnnotation || null);

    // Le surligneur d'abord, sur un canevas à part, multiplié sur la page comme à l'écran.
    var surligne = (page.strokes || []).filter(function (t) { return t && t.tool === 'surligneur'; });
    var formesSurlignees = (page.shapes || []).filter(function (f) { return f && f.type === 'surligneur'; });
    if (surligne.length || formesSurlignees.length) {
        var calque = document.createElement('canvas');
        calque.width = w; calque.height = h;
        var c2 = calque.getContext('2d');
        surligne.forEach(function (t) { tracerTrait(c2, t, w, h, ratio); });
        formesSurlignees.forEach(function (f) { D.forme(c2, f, w, h, ratio, reperes); });
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(calque, 0, 0);
        ctx.restore();
        liberer(calque);
    }
    (page.strokes || []).forEach(function (t) { if (t && t.tool !== 'surligneur') tracerTrait(ctx, t, w, h, ratio); });
    (page.shapes || []).forEach(function (f) { if (f && f.type !== 'surligneur') D.forme(ctx, f, w, h, ratio, reperes); });
    (page.textAnnotations || []).forEach(function (t) { if (t) D.texte(ctx, t, w, h, ratio); });
    var tampons = page.stickers || [];
    for (var i = 0; i < tampons.length; i++) await tracerTampon(ctx, tampons[i], w, h, ratio);
}

function tracerTrait(ctx, trait, w, h, ratio) {
    var outils = window.travauxOutils;
    if (!trait.points || !trait.points.length) return;
    ctx.save();
    ctx.globalAlpha = trait.opacity || 1.0;
    ctx.strokeStyle = trait.color;
    if (outils.traitEstLisse(trait)) {
        outils.dessinerTraitLisse(ctx, trait, w, h, ratio);
    } else if (trait.points.length >= 2) {
        // Un trait posé avant le lissage : un segment droit d'un point au suivant, comme à l'écran.
        var surl = trait.tool === 'surligneur';
        ctx.lineCap = surl ? 'butt' : 'round';
        ctx.lineJoin = surl ? 'bevel' : 'round';
        for (var i = 1; i < trait.points.length; i++) {
            var a = trait.points[i - 1], b = trait.points[i];
            ctx.lineWidth = outils.calculerEpaisseurPression(b.pressure, trait.tool, trait.lineWidth) * ratio;
            ctx.beginPath();
            ctx.moveTo(a.x * w, a.y * h);
            ctx.lineTo(b.x * w, b.y * h);
            ctx.stroke();
        }
    }
    ctx.restore();
}

function imageChargee(img) {
    if (!img || img.complete) return Promise.resolve();
    return new Promise(function (resoudre) {
        img.addEventListener('load', resoudre, { once: true });
        img.addEventListener('error', resoudre, { once: true });
    });
}

async function tracerTampon(ctx, tampon, w, h, ratio) {
    var outils = window.travauxOutils, D = window.annotationDessin;
    if (!tampon) return;
    if (tampon.texteTampon) { D.tamponTexte(ctx, tampon, w, h, ratio); return; }
    var img = outils.getImageAutocollant(tampon.autocollantId);
    if (!img) return;
    await imageChargee(img);
    if (!img.naturalWidth) return;
    // Sur le papier clair de la page : jamais inversé.
    D.tamponImage(ctx, img, tampon.x * w, tampon.y * h, tampon.width * w, tampon.height * h, {
        teinte: outils.teinteDuTampon(tampon.autocollantId, tampon.tint),
        gardeCouleurs: outils.tamponGardeSesCouleurs(tampon.autocollantId),
        sombre: false,
        finesse: 1
    });
}

/**
 * Ouvre un document pour en lire les pages. Un PDF passe par PDF.js ; une image est un document d'une page.
 * @param {Blob} blob
 * @returns {Promise<{pages: number, rendre: function(number, number): Promise<HTMLCanvasElement>, fermer: function(): void}>}
 *   `rendre(n, cote)` : la page n (dès 1) peinte sur un canevas dont le grand côté fait `cote` pixels.
 *   Rejette avec `{ raison: 'protege' | 'illisible' }`.
 */
async function ouvrirDocument(blob) {
    if (!(await octetsValides(blob))) throw { raison: 'illisible' };
    var tete = new Uint8Array(await blob.slice(0, 4).arrayBuffer());
    var estPdf = tete[0] === 0x25 && tete[1] === 0x50 && tete[2] === 0x44 && tete[3] === 0x46;
    if (!estPdf) {
        // Une image : réduite une fois, elle sert de source à sa vignette et à sa page.
        var reduite;
        try { reduite = await window.TableauBlancImages.reduire(blob, { page: true }); } catch (e) { throw { raison: 'illisible' }; }
        return {
            pages: 1,
            rendre: async function (n, cote) {
                var bitmap = await createImageBitmap(reduite.blob);
                var t = window.TableauBlancImages.tailleReduite(bitmap.width, bitmap.height, cote);
                var c = document.createElement('canvas');
                c.width = t.largeur; c.height = t.hauteur;
                c.getContext('2d').drawImage(bitmap, 0, 0, t.largeur, t.hauteur);
                if (bitmap.close) bitmap.close();
                return c;
            },
            fermer: function () {}
        };
    }
    if (typeof pdfjsLib === 'undefined') throw { raison: 'illisible' };
    var tache = pdfjsLib.getDocument({ data: await blob.arrayBuffer(), isEvalSupported: false });
    var pdf;
    try {
        pdf = await tache.promise;
    } catch (e) {
        try { await tache.destroy(); } catch (x) { /* déjà détruit */ }
        throw { raison: e && e.name === 'PasswordException' ? 'protege' : 'illisible' };
    }
    return {
        pages: pdf.numPages,
        rendre: async function (n, cote) {
            var page = await pdf.getPage(n);
            try {
                // La rotation inscrite dans le PDF est appliquée par `getViewport` : une page tournée arrive droite.
                var base = page.getViewport({ scale: 1 });
                var echelle = cote / Math.max(base.width, base.height);
                var vue = page.getViewport({ scale: echelle });
                var c = document.createElement('canvas');
                c.width = Math.max(1, Math.round(vue.width));
                c.height = Math.max(1, Math.round(vue.height));
                var ctx = c.getContext('2d');
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(0, 0, c.width, c.height);
                await page.render({ canvasContext: ctx, viewport: vue }).promise;
                return c;
            } finally {
                try { page.cleanup(); } catch (e) { /* déjà libérée */ }
            }
        },
        fermer: function () { try { tache.destroy(); } catch (e) { /* déjà détruit */ } }
    };
}

/**
 * La fenêtre « Poser des pages d'un document ». Résout avec les pages choisies, déjà réduites (JPEG, 2 000 px), dans
 * l'ordre du document ; null si on annule.
 * @param {Object} options
 * @param {Array<{id: string, nomFichier: string}>} options.documents - les documents du tableau blanc affichés
 * @param {function(string): Promise<Blob|null>} options.lireFichier - le fichier d'un document
 * @param {function(string): (Object|null)} options.annotationDe - l'annotation d'un document (`{ pages: {...} }`), si elle a du contenu
 * @returns {Promise<Array<{blob: Blob, largeur: number, hauteur: number}>|null>}
 */
function choisirPages(options) {
    return new Promise(function (resoudre) {
        var focusPrecedent = document.activeElement;
        var fond = creer('div', 'modal-overlay actif');
        fond.id = 'overlay-tableau-pages';
        fond.setAttribute('role', 'presentation');
        var fenetre = creer('div', 'modal-contenu tableau-pages-fenetre');
        fenetre.setAttribute('role', 'dialog');
        fenetre.setAttribute('aria-modal', 'true');
        fenetre.setAttribute('aria-labelledby', 'tableau-pages-titre');
        var titre = creer('h3', 'modal-titre', MOTS.titre);
        titre.id = 'tableau-pages-titre';
        fenetre.appendChild(titre);

        var section = creer('div', 'modal-section tableau-pages-section');
        section.appendChild(creer('p', '', MOTS.message));

        var sources = creer('div', 'tableau-pages-sources');
        var boutonPoste = creer('button', 'btn btn-neutre', MOTS.duPoste);
        boutonPoste.type = 'button';
        boutonPoste.id = 'tableau-pages-du-poste';
        sources.appendChild(boutonPoste);
        var docs = (options.documents || []).filter(function (d) { return d && d.id; });
        if (docs.length) {
            sources.appendChild(creer('p', 'tableau-pages-sous-titre', MOTS.dejaOuverts));
            var listeDocs = creer('div', 'ui-dialogue-choix tableau-pages-documents');
            docs.forEach(function (d) {
                var b = creer('button', 'ui-dialogue-choix-ligne', String(d.nomFichier || ''));
                b.type = 'button';
                b.setAttribute('data-id', String(d.id));
                b.addEventListener('click', function () { charger(function () { return options.lireFichier(d.id); }, d, b); });
                listeDocs.appendChild(b);
            });
            sources.appendChild(listeDocs);
        }
        section.appendChild(sources);

        var etat = creer('p', 'tableau-pages-etat');
        etat.setAttribute('role', 'status');
        section.appendChild(etat);

        var ligneAnnot = creer('label', 'tableau-pages-annotations u-hide');
        var caseAnnot = document.createElement('input');
        caseAnnot.type = 'checkbox';
        caseAnnot.id = 'tableau-pages-avec-annotations';
        caseAnnot.checked = true;
        ligneAnnot.appendChild(caseAnnot);
        ligneAnnot.appendChild(creer('span', '', ' ' + MOTS.avecAnnotations));
        section.appendChild(ligneAnnot);

        var grille = creer('div', 'tableau-pages-grille');
        grille.id = 'tableau-pages-grille';
        section.appendChild(grille);
        fenetre.appendChild(section);

        var actions = creer('div', 'modal-actions');
        var annuler = creer('button', 'btn btn-neutre', MOTS.annuler);
        annuler.type = 'button';
        var poser = creer('button', 'btn btn-principal', MOTS.poser);
        poser.type = 'button';
        poser.id = 'tableau-pages-poser';
        poser.disabled = true;
        actions.appendChild(annuler);
        actions.appendChild(poser);
        fenetre.appendChild(actions);
        fond.appendChild(fenetre);

        var termine = false;
        var ouvert = null;        // le document en cours : { doc, annotation }
        var rangDeCharge = 0;     // la dernière source choisie gagne
        var cochees = {};         // n° de page → true

        function fermerDocument() {
            if (ouvert) { ouvert.doc.fermer(); ouvert = null; }
        }

        function repondre(resultat) {
            if (termine) return;
            termine = true;
            rangDeCharge++;
            fermerDocument();
            document.removeEventListener('keydown', surTouche, true);
            fond.remove();
            if (focusPrecedent && typeof focusPrecedent.focus === 'function') { try { focusPrecedent.focus(); } catch (e) { /* élément détaché */ } }
            resoudre(resultat);
        }
        function surTouche(e) { if (e.key === 'Escape') { e.preventDefault(); repondre(null); } }

        function majPoser() {
            var n = Object.keys(cochees).length;
            poser.disabled = n === 0;
            poser.textContent = n === 0 ? MOTS.poser : (n === 1 ? MOTS.poserN[0] : MOTS.poserN[1].replace('{n}', String(n)));
        }

        function dire(texte) { etat.textContent = texte || ''; }

        /** Charge une source et montre ses pages. `lire` rend le fichier (ou null). */
        async function charger(lire, fiche, bouton) {
            var rang = ++rangDeCharge;
            fermerDocument();
            cochees = {};
            majPoser();
            grille.replaceChildren();
            ligneAnnot.classList.add('u-hide');
            fenetre.querySelectorAll('.tableau-pages-documents .actif').forEach(function (b) { b.classList.remove('actif'); });
            if (bouton) bouton.classList.add('actif');
            dire(MOTS.lecture);
            var doc = await ouvrirLaSource(lire, fiche, rang);
            if (!doc) return;
            var annotation = fiche && options.annotationDe ? options.annotationDe(fiche.id) : null;
            ouvert = { doc: doc, annotation: annotation };
            ligneAnnot.classList.toggle('u-hide', !annotation);
            dire('');
            var boutons = [];
            for (var n = 1; n <= doc.pages; n++) boutons.push(caseDePage(n));
            // Un document d'une page : elle est cochée d'office.
            if (doc.pages === 1) basculer(1, boutons[0]);
            await montrerLesVignettes(doc, boutons, rang);
        }

        /** Lit la source et ouvre son document. Rend null, la raison dite, quand il n'y a rien à montrer. */
        async function ouvrirLaSource(lire, fiche, rang) {
            var blob = null, doc = null;
            try { blob = await lire(); } catch (e) { blob = null; }
            if (rang !== rangDeCharge) return null;
            if (!blob) { dire(fiche ? MOTS.absent : ''); return null; }
            try {
                doc = await ouvrirDocument(blob);
            } catch (e) {
                if (rang === rangDeCharge) dire(e && e.raison === 'protege' ? MOTS.protege : MOTS.illisible);
                return null;
            }
            if (rang !== rangDeCharge) { doc.fermer(); return null; }
            return doc;
        }

        /** Les vignettes, l'une après l'autre : la fenêtre reste vive, et une autre source arrête la série. */
        async function montrerLesVignettes(doc, boutons, rang) {
            for (var i = 1; i <= doc.pages; i++) {
                if (rang !== rangDeCharge) return;
                try {
                    var c = await doc.rendre(i, LARGEUR_VIGNETTE * 2);
                    if (rang !== rangDeCharge) { liberer(c); return; }
                    boutons[i - 1].querySelector('img').src = c.toDataURL('image/jpeg', 0.7);
                    liberer(c);
                } catch (e) { /* la page garde sa case sans vignette */ }
            }
        }

        function basculer(n, bouton) {
            if (cochees[n]) delete cochees[n]; else cochees[n] = true;
            bouton.setAttribute('aria-pressed', cochees[n] ? 'true' : 'false');
            majPoser();
        }

        function caseDePage(n) {
            var b = creer('button', 'tableau-pages-page');
            b.type = 'button';
            b.setAttribute('data-page', String(n));
            b.setAttribute('aria-pressed', 'false');
            var img = creer('img', 'tableau-pages-vignette');
            img.alt = '';
            b.appendChild(img);
            b.appendChild(creer('span', 'tableau-pages-numero', MOTS.page + ' ' + n));
            b.addEventListener('click', function () { basculer(n, b); });
            grille.appendChild(b);
            return b;
        }

        boutonPoste.addEventListener('click', async function () {
            var fichiers = await choisirFichiers('application/pdf,.pdf', false);
            if (termine || !fichiers.length) return;
            charger(function () { return Promise.resolve(fichiers[0]); }, null, null);
        });

        poser.addEventListener('click', async function () {
            if (!ouvert || poser.disabled) return;
            var numeros = Object.keys(cochees).map(Number).sort(function (a, b) { return a - b; });
            var avec = !!ouvert.annotation && caseAnnot.checked;
            poser.disabled = true;
            annuler.disabled = true;
            dire(MOTS.preparation);
            var pages = [];
            try {
                for (var i = 0; i < numeros.length; i++) {
                    var c = await ouvert.doc.rendre(numeros[i], window.TableauBlancImages.COTE_PAGE);
                    try {
                        if (avec) {
                            var p = ouvert.annotation.pages && ouvert.annotation.pages[numeros[i] - 1];
                            if (p) await fondreAnnotations(c.getContext('2d'), p, c.width, c.height);
                        }
                        pages.push(await window.TableauBlancImages.reduire(c, { page: true }));
                    } finally {
                        liberer(c);
                    }
                }
            } catch (e) {
                console.error('[Tableau blanc] Une page n\'a pas pu être préparée :', e && e.name);
                annuler.disabled = false;
                majPoser();
                dire(MOTS.illisible);
                return;
            }
            repondre(pages);
        });

        annuler.addEventListener('click', function () { repondre(null); });
        fond.addEventListener('click', function (e) { if (e.target === fond) repondre(null); });
        document.addEventListener('keydown', surTouche, true);
        document.body.appendChild(fond);
        boutonPoste.focus();
    });
}

window.TableauBlancPose = {
    choisirVideo: choisirVideo,
    MOTS: MOTS,
    choisirPhotos: choisirPhotos,
    preparerPhoto: preparerPhoto,
    choisirPages: choisirPages,
    fondreAnnotations: fondreAnnotations,
    ouvrirDocument: ouvrirDocument
};

})();
