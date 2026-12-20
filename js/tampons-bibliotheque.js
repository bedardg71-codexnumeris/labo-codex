/* ===============================
   MODULE BIBLIOTHÈQUE DE TAMPONS
   Version: 2026032001

   Partage et réutilisation des collections de tampons
   entre trimestres et entre collègues.

   Lot 2 de la 1.280 (17 déc. 2026) — LA BIBLIOTHÈQUE MONTRE TOUT : la colonne de droite lit le
   catalogue (les tampons fournis, tous les tampons à soi, retirés compris) et les imports pas
   encore utilisés (`bibliothequeTampons`). « Garder dans ma bibliothèque » n'existe plus : tout y
   est. Une entrée gardée avant ce lot n'est plus lue quand son tampon est au catalogue ; elle
   n'est pas effacée.

   La fenêtre est celle des autres bibliothèques, en deux colonnes
   (BibliothequeUI.creerFenetreDeuxColonnes, #1158).
   =============================== */

(function() {
'use strict';

var MODAL_ID = 'modalBibliothequeTampons';
var CLE_BIBLIO = 'bibliothequeTampons';

/** « 1 tampon exporté », « 3 tampons exportés » : pas de « (s) » dans les notifications (règle du plan). */
function _nTampons(n, participe) {
    var s = n > 1 ? 's' : '';
    return n + ' tampon' + s + (participe ? ' ' + participe + s : '');
}

// ============================================
// CRUD — IDB non-namespacée (globale)
// ============================================

function obtenirTousSync() {
    return db.getSync(CLE_BIBLIO, []);
}

async function obtenirTous() {
    return (await db.get(CLE_BIBLIO)) || [];
}

async function sauvegarder(items) {
    await db.set(CLE_BIBLIO, items);
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(CLE_BIBLIO);   // lot F : geste hors témoin (bibliothèque de tampons : partager, supprimer, importer)
}

async function retirerDeLaBibliotheque(tamponId) {
    var items = await obtenirTous();
    items = items.filter(function(t) { return t.id !== tamponId; });
    await sauvegarder(items);
}

async function importerDansBibliotheque(tampons) {
    var items = await obtenirTous();
    var idsExistants = new Set(items.map(function(t) { return t.id; }));
    // Lot 2 de la 1.280 : un tampon que le catalogue connaît déjà (fourni, ou à soi, retiré compris) est déjà dans la
    // bibliothèque ; son entrée importée n'y serait jamais lue.
    _catalogue().forEach(function(a) { idsExistants.add(a.id); });
    var ajoutes = 0;
    // Défense H — vérifier les sceaux SHA-256 avant sanitisation. La
    // sanitisation retire des champs et invaliderait le sceau, donc l'ordre
    // est important : vérifier le sceau sur l'objet brut, puis assainir.
    var resumeSceau = null;
    if (window.SecuriteHash && typeof window.SecuriteHash.verifierLot === 'function') {
        resumeSceau = await window.SecuriteHash.verifierLot(tampons);
        if (resumeSceau.altere > 0) {
            console.warn('[Sécurité H] ' + resumeSceau.altere + ' tampon(s) avec sceau invalide :', resumeSceau.alteres);
        }
    }
    // Défense P (cf. MODELE-MENACES.md §3.1.bis) : chaque tampon importé est
    // sanitisé via le schéma défini en B-α. Tout champ hors schéma est retiré
    // (whitelist), et les chaînes sont tronquées + débalisées.
    var schema = (typeof SCHEMAS_IMPORT !== 'undefined' && SCHEMAS_IMPORT && SCHEMAS_IMPORT.tampon) ? SCHEMAS_IMPORT.tampon : null;
    var sanitiser = (typeof assainirObjet === 'function' && schema)
        ? function(t) { return Object.assign({}, assainirObjet(t, schema)); }
        : function(t) { return t; };
    tampons.forEach(function(brut) {
        var t = sanitiser(brut);
        if (!t.id) return; // tampon sans id après sanitisation : refusé
        if (!idsExistants.has(t.id)) {
            t.dansBibliotheque = true;
            t.dateAjoutBiblio = new Date().toISOString();
            items.push(t);
            ajoutes++;
        }
    });
    await sauvegarder(items);
    // Retourne soit juste le nombre (compat ancienne API), soit un object
    // si des informations de sceau sont disponibles (callers peuvent les
    // utiliser pour enrichir l'UI).
    if (resumeSceau && resumeSceau.altere > 0) {
        return { ajoutes: ajoutes, sceauAltere: resumeSceau.altere };
    }
    return ajoutes;
}

// ============================================
// LE CRITÈRE D'UN TAMPON EXPORTÉ
// ============================================

/**
 * Tampons d'observation, lot 1 (24 nov. 2026) — le critère qu'un tampon déclare part avec lui : l'export d'un tampon,
 * d'une catégorie ou de la bibliothèque. Seul `travaux-outils.js` lit et écrit `personnalisationObservations` ; il rend le
 * critère que la catégorie du tampon soit d'observation ou non (retouche du 24 nov.). Sans critère, l'entrée n'a pas le champ.
 */
function _avecCritere(entree) {
    var critere = (typeof travauxOutils !== 'undefined' && travauxOutils.critereDuTampon) ? travauxOutils.critereDuTampon(entree.id) : '';
    if (critere) entree.critere = critere;
    return entree;
}

// ============================================
// AJOUTER — bibliothèque → tampons actifs
// ============================================

/**
 * Lot T (1.279) — « Utiliser dans ma palette » sur un tampon à soi RETIRÉ (sa définition est gardée, masquée) :
 * lève son masque au lieu de l'écrire une deuxième fois. Rend false si le tampon n'est pas un tampon gardé.
 */
/** #1166 — le dessin d'une entrée de bibliothèque, rangé là où la palette le lit (travaux-outils.js en est le seul écrivain). */
function _rangerLeDessin(entree) {
    if (entree && entree.imageBase64 && typeof travauxOutils !== 'undefined' && travauxOutils.declarerDessinTampon) {
        travauxOutils.declarerDessinTampon(entree.id, entree.imageBase64);
    }
}

function _remettreTamponGarde(customs, tampon, autocollants) {
    var garde = customs.find(function(c) { return c && c.id === tampon.id; });
    if (!garde) return false;
    var categoriesConnues = autocollants.filter(function(a) { return !a.custom && !a.legacy; }).map(function(a) { return a.categorie; })
        .concat((db.getSync('categoriesPerso', null) || []).map(function(c) { return c.id; }));
    if (categoriesConnues.indexOf(garde.categorie) === -1) {
        garde.categorie = (categoriesConnues.indexOf(tampon.categorie) !== -1) ? tampon.categorie : 'observations';
        delete garde.nomCategorie;
    }
    delete garde.retire;   // la marque du retrait vit sur la définition : elle voyage avec le codex
    db.setSync('tamponsPersonnalises', customs);
    _rangerLeDessin(tampon);   // #1166 : un tampon gardé sans dessin prend celui de son entrée de bibliothèque
    _leverMasque({ id: garde.id, categorie: garde.categorie });
    notifications.succes('Tampon « ' + (tampon.nom || garde.nom) + ' » remis dans ta palette');
    rafraichirModal();
    return true;
}

async function ajouterDepuisBibliotheque(tamponId) {
    // Lot 2 de la 1.280 : la colonne de droite montre le catalogue ; un tampon s'y « utilise » avec ou sans entrée
    // dans `bibliothequeTampons` (un import pas encore utilisé).
    var entree = (await obtenirTous()).find(function(t) { return t.id === tamponId; }) || null;
    var autocollants = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirAutocollants)
        ? travauxOutils.obtenirAutocollants() : [];
    var connu = autocollants.find(function(a) { return a.id === tamponId && !a.legacy; }) || null;
    if (!entree && !connu) return;

    // Déjà dans la palette, tampons intégrés compris (#1167) : même ensemble que « ✓ Déjà dans ta palette ».
    var customs = db.getSync('tamponsPersonnalises', []);
    if (_idsPalette().has(tamponId)) {
        notifications.erreur('Déjà présent', 'Ce tampon est déjà dans ta palette');
        return;
    }

    // 14 déc. 2026 — un tampon intégré retiré revient dans la palette : on lève son masque (et celui de sa
    // catégorie), sans l'écrire dans `tamponsPersonnalises`, où il ferait doublon (#1167).
    if (connu && !connu.custom) {
        _leverMasque(connu);
        notifications.succes('Tampon « ' + connu.nom + ' » remis dans ta palette');
        rafraichirModal();
        return;
    }

    // Lot T (1.279) — un tampon à soi retiré (définition gardée) revient dans la palette : sa marque est levée, sans
    // l'écrire une deuxième fois. Si sa catégorie n'existe plus, il entre sous celle de l'entrée, sinon dans « Analyse ».
    var tampon = entree || { id: connu.id, nom: connu.nom, categorie: connu.categorie };
    if (_remettreTamponGarde(customs, tampon, autocollants)) return;
    if (entree) _utiliserUnImport(entree, customs);
}

/** Un import pas encore utilisé entre dans les tampons à soi, avec son dessin et le critère qu'il déclare. */
function _utiliserUnImport(tampon, customs) {
    customs.push({
        id: tampon.id,
        nom: tampon.nom,
        categorie: tampon.categorie || 'observations'
    });
    db.setSync('tamponsPersonnalises', customs);

    // #1166 (lot 2 de la 1.280) : le dessin est rangé là où la palette le lit. Avant, il partait dans `tamponsImages`,
    // que rien ne lisait ; ceux qui y sont restés sont lus en repli par travaux-outils.js.
    _rangerLeDessin(tampon);
    // Tampons d'observation, lot 1 : le critère que l'entrée déclare arrive avec elle (rangé par travaux-outils.js).
    if (tampon.critere && typeof travauxOutils !== 'undefined' && travauxOutils.declarerCritereTampon) travauxOutils.declarerCritereTampon(tampon.id, tampon.critere);
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('tamponsPersonnalises');   // lot F : geste hors témoin (ajouter un tampon depuis la bibliothèque)
    // #1158 — la palette le montre tout de suite, et la colonne « Dans ta palette » aussi.
    if (typeof travauxOutils !== 'undefined' && travauxOutils.rechargerTamponsPersonnalises) travauxOutils.rechargerTamponsPersonnalises();

    notifications.succes('Tampon « ' + tampon.nom + ' » ajouté à ta palette');
    rafraichirModal();
}

// ============================================
// EXPORT / IMPORT JSON
// ============================================

/**
 * Lot 2 de la 1.280 — ce que « Exporter ta bibliothèque » emporte : tout ce que la bibliothèque montre. Les tampons
 * fournis (avec le nom et le dessin du moment), tes tampons à toi (retirés de la palette compris) et tes imports pas
 * encore utilisés. Grégoire, 17 déc. 2026 : ses tampons à lui SONT les fournis ; les laisser hors de l'export lui
 * retirait le moyen de les sortir.
 */
async function _entreesAExporter() {
    var entrees = await Promise.all(_catalogue().map(async function(t) {
        return _avecCritere({
            id: t.id,
            nom: t.nom,
            fichier: t.custom ? '' : (t.fichier || ''),
            categorie: t.categorie || 'observations',
            imageBase64: await _capturerImageBase64(t.id),
            custom: !!t.custom,
            metadata_cc: { licence: 'CC BY-NC-SA 4.0', auteur_original: obtenirIdentiteCCUtilisateur(), description_courte: t.nom }
        });
    }));
    return entrees.concat(_importsPasUtilises());
}

async function exporterBibliotheque() {
    var items = await _entreesAExporter();
    if (!items || items.length === 0) {
        notifications.erreur('Aucune donnée', 'Aucun tampon à toi à exporter');
        return;
    }

    var _hasProg = typeof window.afficherProgression === 'function';
    if (_hasProg) {
        window.afficherProgression('Export bibliothèque tampons');
        window.majProgression(20, 'Scellement des tampons...', items.length + ' tampons');
    }

    // Défense H — sceller chaque tampon avant export.
    var tamponsScelles = items;
    if (window.SecuriteHash && typeof window.SecuriteHash.scellerLot === 'function') {
        tamponsScelles = await window.SecuriteHash.scellerLot(items);
    }

    if (_hasProg) window.majProgression(70, 'Validation...');

    var payload = {
        type: 'monitorage-tampons',
        version: 1,
        dateExport: new Date().toISOString(),
        tampons: tamponsScelles,
        metadata_cc: {
            licence: 'CC BY-NC-SA 4.0',
            auteur_original: obtenirIdentiteCCUtilisateur(),
            description_courte: 'Collection de tampons Luciole'
        }
    };

    // Défense K — valider la structure du payload JSON avant download.
    // Bloque l'export si un payload a injecté un champ annexe à la racine.
    if (window.SecuriteExportValidation && typeof window.SecuriteExportValidation.validerExportTampons === 'function') {
        try {
            window.SecuriteExportValidation.validerExportTampons(payload);
        } catch (e) {
            console.error(e);
            notifications.erreur('Export bloqué', e.message);
            return;
        }
    }

    // K-β — preview UI : montrer les champs racine et demander confirmation.
    // Masquer la progression pendant la modale de preview (sinon superposition).
    if (window.SecuriteExportPreview && typeof window.SecuriteExportPreview.previewJsonEtConfirmer === 'function') {
        if (_hasProg) window.masquerProgression();
        var okPreview = await window.SecuriteExportPreview.previewJsonEtConfirmer(payload, 'bibliothèque tampons');
        if (!okPreview) {
            return;
        }
    } else if (_hasProg) {
        window.masquerProgression();
    }

    var jsonStr = JSON.stringify(payload, null, 2);
    var blob = new Blob([jsonStr], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tampons-bibliotheque-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);

    notifications.succes(_nTampons(items.length, 'exporté'));
}

// Limites de surface — équivalent JSON de validerZipSecurite pour le canal
// isolé d'import des tampons (Défense P, cf. MODELE-MENACES.md §3.1.bis).
// Les valeurs sont calibrées pour un usage légitime large (200 tampons
// d'une catégorie complète, 5 Mo couvre des PNG en base64 raisonnables).
var TAMPONS_FICHIER_TAILLE_MAX_OCTETS = 5 * 1024 * 1024;
var TAMPONS_NOMBRE_MAX_PAR_IMPORT = 200;

async function importerFichier(event) {
    var file = event.target.files && event.target.files[0];
    if (!file) return;

    try {
        if (file.size > TAMPONS_FICHIER_TAILLE_MAX_OCTETS) {
            notifications.erreur('Fichier trop volumineux', 'Limite : ' + window.TailleFichier.dire(TAMPONS_FICHIER_TAILLE_MAX_OCTETS, { decimales: 0 }) + '.');
            event.target.value = '';
            return;
        }

        var texte = await file.text();
        var data = JSON.parse(texte);

        if (data.type !== 'monitorage-tampons' || !Array.isArray(data.tampons)) {
            notifications.erreur('Format invalide', 'Ce fichier n\'est pas une collection de tampons Luciole');
            event.target.value = '';
            return;
        }

        if (data.tampons.length > TAMPONS_NOMBRE_MAX_PAR_IMPORT) {
            notifications.erreur('Trop de tampons', 'Limite : ' + TAMPONS_NOMBRE_MAX_PAR_IMPORT + ' tampons par import.');
            event.target.value = '';
            return;
        }

        var resultat = await importerDansBibliotheque(data.tampons);
        var ajoutes = (typeof resultat === 'object' && resultat !== null) ? resultat.ajoutes : resultat;
        var sceauAltere = (typeof resultat === 'object' && resultat !== null) ? resultat.sceauAltere : 0;
        var msg = _nTampons(ajoutes, 'importé') + ' dans la bibliothèque';
        if (sceauAltere > 0) {
            msg += '\n\n⚠ ' + _nTampons(sceauAltere) + ' avec sceau invalide (' + (sceauAltere > 1 ? 'modifiés' : 'modifié') + ' après l\'export). Vérifie avant utilisation.';
        }
        notifications.succes(msg);
        rafraichirModal();
    } catch (e) {
        console.error('[Tampons-Biblio] Erreur import:', e);
        notifications.erreur('Erreur', 'Impossible de lire le fichier JSON');
    }

    // Reset input pour permettre de re-sélectionner le même fichier
    event.target.value = '';
}

// ============================================
// MODALE — La fenêtre en deux colonnes (#1158, lot 5 du plan du 24 oct. 2026)
// ============================================

/*
 * « Dans ta palette » | « Dans ta bibliothèque ». La palette et la bibliothèque sont toutes deux communes à tous les
 * trimestres : « ce trimestre » y serait faux (mots de Grégoire, 25 oct., 16 h 55).
 * Lot 2 de la 1.280 : la colonne de droite est LE CATALOGUE (fournis, tampons à soi, retirés compris) et les imports
 * pas encore utilisés. La palette en est la partie non retirée : LA RELATION SE LIT PAR L'`id`.
 */

/**
 * Le catalogue : les tampons fournis et tous les tampons à soi (retirés de la palette compris), sans les anciens
 * (`legacy`) ni les jetons (#240).
 */
function _catalogue() {
    var autocollants = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirAutocollants)
        ? travauxOutils.obtenirAutocollants() : [];
    return autocollants.filter(function(a) { return !a.legacy && a.categorie !== 'jeton'; });
}

/** Les entrées de `bibliothequeTampons` que le catalogue ne connaît pas : les imports pas encore utilisés. */
function _importsPasUtilises() {
    var connus = new Set(_catalogue().map(function(a) { return a.id; }));
    return obtenirTousSync().filter(function(t) { return t && t.id && !connus.has(t.id); });
}

/**
 * Les tampons de la palette, sans les anciens (`legacy`), comme avant ; ni les jetons (#240), que la
 * palette ne montre pas (js/travaux-outils.js, `categorie: 'jeton'`) : la colonne s'appelle
 * maintenant « Dans ta palette ».
 */
function _tamponsPalette() {
    return _catalogue().filter(function(a) { return !_integreRetire(a); });
}

/**
 * 14 déc. 2026 (Grégoire) — un tampon intégré retiré de la palette (`elementsMasques`, ou sa catégorie dans
 * `categoriesMasquees`) n'est plus « dans ta palette » : la colonne le montrait quand même, sans moyen de l'en
 * retirer.
 * ↻ Lot T de la 1.279 (17 déc. 2026) : un tampon à soi retiré n'est plus effacé ; il garde sa définition et son
 * identifiant entre dans `elementsMasques`. Il n'est donc plus « dans ta palette » non plus.
 */
function _aSoiRetires() {
    return (db.getSync('tamponsPersonnalises', null) || []).filter(function(c) { return c && c.retire === true; }).map(function(c) { return c.id; });
}

function _integreRetire(tampon) {
    if (!tampon) return false;
    var elemMasques = db.getSync('elementsMasques', null) || [];
    if (tampon.custom) return _aSoiRetires().indexOf(tampon.id) !== -1;   // lot T : le retrait est noté sur la définition
    var catsMasquees = db.getSync('categoriesMasquees', null) || [];
    return elemMasques.indexOf(tampon.id) !== -1 || catsMasquees.indexOf(tampon.categorie) !== -1;
}

/**
 * Les `id` de la palette, tampons intégrés compris : « ✓ Déjà dans ta palette » doit reconnaître un
 * tampon intégré gardé dans la bibliothèque (consigne du lot 5, § 1.4). Même ensemble qu'avant.
 */
function _idsPalette() {
    // Lot T (1.279) : un tampon à soi retiré (`retire`) n'est plus dans la palette.
    var ids = new Set(db.getSync('tamponsPersonnalises', []).filter(function(c) { return c && c.retire !== true; }).map(function(c) { return c.id; }));
    var autocollants = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirAutocollants)
        ? travauxOutils.obtenirAutocollants() : [];
    autocollants.forEach(function(a) { if (!_integreRetire(a)) ids.add(a.id); });
    return ids;
}

/** L'image d'un tampon de la palette, telle que la palette et la copie l'affichent. */
function _sourceImagePalette(tampon) {
    var img = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirImageAutocollant)
        ? travauxOutils.obtenirImageAutocollant(tampon.id) : null;
    var src = img ? img.getAttribute('src') : '';
    // #1216 — l'aperçu refuse un SVG (BibliothequeUI.sourceImageApercu, et c'est voulu) : la rangée d'un
    // tampon à l'image SVG restait sans aperçu. On lui montre sa PNG, jamais l'image par défaut.
    if (/^data:image\/svg\+xml/.test(src)) return travauxOutils.imageVersBase64(img) || '';
    return src || (tampon.fichier ? 'autocollants/' + tampon.fichier : '');
}

/**
 * L'aperçu d'un tampon : son image, si le composant peut l'afficher ; sinon sa description, si elle
 * dit plus que son nom ; sinon rien (null : le nom n'est pas un bouton).
 */
function _apercuTampon(nom, src, description) {
    if (BibliothequeUI.sourceImageApercu(src)) return { image: { src: src, alt: nom } };
    if (description && description !== nom) return { paragraphes: [description] };
    return null;
}

/**
 * Les catégories dans l'ordre de la palette, puis celles qu'elle ne connaît pas (un import).
 * 16 déc. 2026 (Grégoire) — DANS une catégorie, les tampons par ordre alphabétique de leur nom, en français
 * (« Déduction » avant « Identification », « Inférence » entre « Identification » et « Interprétation ») ;
 * à nom égal, l'ordre reçu. Seule la fenêtre trie : l'ordre de la palette d'Annoter (`ordreAutocollants_*`,
 * réglé à la main) et celui de la bibliothèque enregistrée ne sont pas touchés.
 */
function _rangerParCategorie(items, categorieDe, nomDe) {
    var ordre = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirOrdreCategories)
        ? travauxOutils.obtenirOrdreCategories().slice() : [];
    items.forEach(function(it) {
        var cat = categorieDe(it);
        if (ordre.indexOf(cat) < 0) ordre.push(cat);
    });
    var rang = function(it) { return ordre.indexOf(categorieDe(it)); };
    var nom = function(it) { return String((nomDe ? nomDe(it) : it.nom) || ''); };
    return items.map(function(it, i) { return { it: it, i: i }; })
        .sort(function(a, b) {
            return (rang(a.it) - rang(b.it))
                || nom(a.it).localeCompare(nom(b.it), 'fr', { sensitivity: 'base', numeric: true })
                || (a.i - b.i);
        })
        .map(function(x) { return x.it; });
}

/** La rangée, à droite, d'un tampon du catalogue : fourni ou à soi, dans la palette ou retiré. Il s'exporte ; il ne se supprime pas. */
function _rangeeDuCatalogue(t, idsPalette, nomCategorie) {
    var morceaux = [];
    if (!t.custom) morceaux.push('Intégré');
    if (!idsPalette.has(t.id)) morceaux.push('Retiré de ta palette');
    return {
        id: t.id,
        nom: t.nom,
        groupe: nomCategorie(t.categorie || 'observations'),
        ligne: morceaux.join(' · '),
        apercu: _apercuTampon(t.nom, _sourceImagePalette(t), ''),
        menu: [
            { label: 'Exporter', action: 'tamponsBibliotheque.exporterUnTampon', param: t.id, title: 'Télécharger en JSON' }
        ]
    };
}

/** La rangée, à droite, d'un import pas encore utilisé : le seul qui se supprime de la bibliothèque. */
function _rangeeDeLImport(item, auteurActif, nomCategorie) {
    var nom = item.nom || 'Sans titre';
    var meta = item.metadata_cc || {};
    var auteur = meta.auteur_original || meta.auteur || '';
    var morceaux = item.custom ? [] : ['Intégré'];
    if (auteur && auteur !== auteurActif) morceaux.push('par ' + (window.BibliothequeUI ? window.BibliothequeUI.auteurAffiche(auteur) : auteur));
    return {
        id: item.id,
        nom: nom,
        groupe: nomCategorie(item.categorie || 'observations'),
        ligne: morceaux.join(' · '),
        apercu: _apercuTampon(nom, item.imageBase64 || (item.fichier ? 'autocollants/' + item.fichier : ''), meta.description_courte || ''),
        menu: [
            { label: 'Supprimer de ma bibliothèque', action: 'tamponsBibliotheque.supprimerDeBibliotheque', param: item.id, classe: 'btn-supprimer', title: 'Supprimer de la bibliothèque' }
        ]
    };
}

function preparerDonneesBibliothequeTampons() {
    var nomsCat = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirNomsCategories)
        ? travauxOutils.obtenirNomsCategories() : {};
    // Le nom d'une catégorie : celui des réglages ; pour une catégorie à soi disparue, celui gardé avec le tampon retiré
    // (`nomCategorie`, lot T), dont « Retrouvés » (lot 2 de la 1.280).
    var nomsGardes = {};
    (db.getSync('categoriesPerso', null) || []).forEach(function(c) { if (c && c.id && c.nom) nomsGardes[c.id] = c.nom; });
    (db.getSync('tamponsPersonnalises', null) || []).forEach(function(c) {
        if (c && c.categorie && c.nomCategorie && !nomsGardes[c.categorie]) nomsGardes[c.categorie] = c.nomCategorie;
    });
    var nomCategorie = function(catId) { return nomsCat[catId] || nomsGardes[catId] || catId; };
    var auteurActif = BibliothequeUI.obtenirAuteurActif();
    var idsPalette = _idsPalette();

    var palette = _rangerParCategorie(_tamponsPalette(), function(a) { return a.categorie || 'observations'; });
    var rangeesPalette = palette.map(function(t) {
        var rangee = {
            id: t.id,
            nom: t.nom,
            groupe: nomCategorie(t.categorie || 'observations'),
            // L'étiquette d'avant (« Intégré » / « Personnalisé »), en clair : rien pour un tampon à soi.
            ligne: t.custom ? '' : 'Intégré',
            apercu: _apercuTampon(t.nom, _sourceImagePalette(t), ''),
            menu: [
                { label: 'Exporter', action: 'tamponsBibliotheque.exporterUnTampon', param: t.id, title: 'Télécharger en JSON' }
            ]
        };
        // Un tampon se retire comme dans les réglages de la palette : un intégré est masqué, un tampon à soi garde sa
        // définition, marquée retirée (lot T de la 1.279). Rien n'est effacé. ↻ 19 déc. 2026 : le tampon à soi n'avait
        // que « Exporter » (l'exclusion datait du 14 déc., quand le retirer l'effaçait encore).
        rangee.menu.push({ label: 'Retirer de ma palette', action: 'tamponsBibliotheque.retirerDeLaPalette', param: t.id, title: 'Retirer ce tampon de ta palette ; il reste dans ta bibliothèque' });
        return rangee;
    });

    // Le ⋮ d'une catégorie de la palette : « Exporter ».
    var menusGroupe = {};
    palette.forEach(function(t) {
        var catId = t.categorie || 'observations';
        var nom = nomCategorie(catId);
        if (menusGroupe[nom]) return;
        menusGroupe[nom] = [{ label: 'Exporter', action: 'tamponsBibliotheque.exporterCategorie', param: catId, title: 'Exporter cette catégorie en JSON' }];
    });

    // La colonne de droite : le catalogue (fournis, tampons à soi, retirés compris), puis les imports pas encore utilisés.
    var tout = _catalogue().map(function(t) { return { tampon: t }; })
        .concat(_importsPasUtilises().map(function(item) { return { entree: item }; }));
    var bibliotheque = _rangerParCategorie(tout,
        function(x) { return (x.tampon || x.entree).categorie || 'observations'; },
        function(x) { return (x.tampon || x.entree).nom || 'Sans titre'; });
    var rangeesBibliotheque = bibliotheque.map(function(x) {
        var rangee = x.tampon ? _rangeeDuCatalogue(x.tampon, idsPalette, nomCategorie) : _rangeeDeLImport(x.entree, auteurActif, nomCategorie);
        if (idsPalette.has(rangee.id)) rangee.etat = 'Déjà dans ta palette';
        else rangee.passage = { label: 'Utiliser dans ma palette', action: 'tamponsBibliotheque.ajouterDepuisBibliotheque', param: rangee.id, sens: 'versTrimestre' };
        return rangee;
    });

    return { rangeesPalette: rangeesPalette, menusGroupe: menusGroupe, rangeesBibliotheque: rangeesBibliotheque };
}

function afficherBibliothequeTampons() {
    var data = preparerDonneesBibliothequeTampons();

    BibliothequeUI.creerFenetreDeuxColonnes({
        modalId: MODAL_ID,
        titre: 'Bibliothèque de tampons',
        menuFichiers: [
            { label: 'Importer des tampons', action: 'tamponsBiblioClickImport' },
            { label: 'Exporter ta bibliothèque', action: 'tamponsBibliotheque.exporterBibliotheque' },
            { note: 'Fichiers .json' },
            { note: 'Assure-toi d\'avoir les droits sur les images importées.' }
        ],
        champsFichier: [{ id: 'biblio-tampons-fichier-import', accept: '.json', onChange: 'tamponsBiblioImporterFichier' }],
        trimestre: {
            titre: 'Dans ta palette',
            phrase: 'Les tampons de ta palette, dans Annoter, pour tous tes trimestres.',
            idListe: 'listeTamponsPerso',
            rangees: data.rangeesPalette,
            menusGroupe: data.menusGroupe,
            vide: 'Aucun tampon configuré.'
        },
        bibliotheque: {
            titre: 'Dans ta bibliothèque',
            phrase: 'Tous tes tampons : ceux fournis, ceux que tu as créés, ceux que tu as importés.',
            idListe: 'listeTamponsBibliotheque',
            rangees: data.rangeesBibliotheque,
            vide: 'Aucun tampon configuré.'
        }
    });
}

function fermerModal() {
    BibliothequeUI.fermerModal(MODAL_ID);
}

/** Après un geste : la fenêtre se redessine en gardant le défilement et les aperçus ouverts. */
function rafraichirModal() {
    if (document.getElementById(MODAL_ID)) afficherBibliothequeTampons();
}

/** Range le masque d'un tampon intégré, puis la palette d'Annoter se redessine. */
function _ecrireMasques(elemMasques, catsMasquees) {
    db.setSync('elementsMasques', elemMasques.length > 0 ? elemMasques : null);
    if (catsMasquees) db.setSync('categoriesMasquees', catsMasquees.length > 0 ? catsMasquees : null);
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager('elementsMasques');   // lot F : geste hors témoin (retirer un tampon de la palette, ou l'y remettre)
    if (typeof travauxOutils !== 'undefined' && travauxOutils.rechargerTamponsPersonnalises) travauxOutils.rechargerTamponsPersonnalises();
}

function _leverMasque(integre) {
    var elemMasques = (db.getSync('elementsMasques', null) || []).filter(function(id) { return id !== integre.id; });
    var catsMasquees = (db.getSync('categoriesMasquees', null) || []).filter(function(c) { return c !== integre.categorie; });
    _ecrireMasques(elemMasques, catsMasquees);
}

/**
 * 14 déc. 2026 (Grégoire) — « Retirer de ma palette », depuis la colonne de gauche : le même geste que dans les
 * réglages de la palette, pour un tampon intégré (son id entre dans `elementsMasques`). Sur les copies où il est posé,
 * il reste (le lecteur ne tait aucun tampon posé).
 * ↻ Lot 2 de la 1.280 : il n'est plus « gardé d'abord » dans `bibliothequeTampons` ; la colonne de droite lit le
 * catalogue, où il reste, marqué « Retiré de ta palette », avec « Utiliser dans ma palette ».
 */
function retirerDeLaPalette(tamponId) {
    var autocollants = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirAutocollants)
        ? travauxOutils.obtenirAutocollants() : [];
    var aSoi = autocollants.find(function(a) { return a.id === tamponId && a.custom; });
    if (aSoi) {
        var nom = (typeof travauxOutils.retirerTamponASoiDeLaPalette === 'function') ? travauxOutils.retirerTamponASoiDeLaPalette(tamponId) : null;
        if (!nom) return;
        notifications.succes('Tampon « ' + nom + ' » retiré de ta palette ; il reste dans ta bibliothèque');
        rafraichirModal();
        return;
    }
    var integre = autocollants.find(function(a) { return a.id === tamponId && !a.custom && !a.legacy; });
    if (!integre) return;
    var elemMasques = db.getSync('elementsMasques', null) || [];
    if (elemMasques.indexOf(tamponId) === -1) elemMasques.push(tamponId);
    _ecrireMasques(elemMasques, null);
    notifications.succes('Tampon « ' + integre.nom + ' » retiré de ta palette ; il reste dans ta bibliothèque');
    rafraichirModal();
}

async function supprimerDeBibliotheque(tamponId) {
    // #1007 : le codex proposé s'il n'est pas à jour, avant la question habituelle.
    if (typeof Codex !== 'undefined' && !(await Codex.proposerAvantSuppression('tampon'))) return;
    await retirerDeLaBibliotheque(tamponId);
    notifications.succes('Tampon retiré de la bibliothèque');
    rafraichirModal();
}

async function exporterUnTampon(tamponId) {
    var autocollants = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirAutocollants)
        ? travauxOutils.obtenirAutocollants() : [];
    var tampon = autocollants.find(function(a) { return a.id === tamponId; });
    if (!tampon) return;

    var payload = {
        type: 'monitorage-tampons',
        version: 1,
        dateExport: new Date().toISOString(),
        tampons: [_avecCritere({
            id: tampon.id,
            nom: tampon.nom,
            fichier: tampon.fichier || '',
            categorie: tampon.categorie || 'observations',
            imageBase64: await _capturerImageBase64(tamponId),
            custom: tampon.custom || false,
            metadata_cc: { licence: 'CC BY-NC-SA 4.0', auteur: '', description_courte: tampon.nom }
        })]
    };

    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tampon-' + tampon.id + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
}

// ============================================
// CATÉGORIES — export par catégorie
// ============================================

/**
 * L'image d'un tampon, en PNG. #1216 : on attend son chargement plutôt que d'exiger `complete` :
 * `appliquerPersonnalisations` recrée les images à chaque enregistrement, et la capture rendait ''.
 */
async function _capturerImageBase64(tamponId) {
    if (typeof travauxOutils === 'undefined' || !travauxOutils.obtenirImageAutocollant) return '';
    try { await travauxOutils.getPromesseAutocollant(tamponId); } catch (e) { /* l'image ne se lit pas : '' ci-dessous */ }
    return travauxOutils.imageVersBase64(travauxOutils.obtenirImageAutocollant(tamponId)) || '';
}

function _obtenirTamponsDCategorie(catId) {
    var autocollants = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirAutocollants)
        ? travauxOutils.obtenirAutocollants() : [];
    return autocollants.filter(function(a) {
        return !a.legacy && a.categorie === catId;
    });
}

async function exporterCategorie(catId) {
    var tampons = _obtenirTamponsDCategorie(catId);
    if (tampons.length === 0) {
        notifications.erreur('Catégorie vide', 'Aucun tampon dans cette catégorie');
        return;
    }

    var nomsCat = (typeof travauxOutils !== 'undefined' && travauxOutils.obtenirNomsCategories)
        ? travauxOutils.obtenirNomsCategories() : {};
    var nomCat = nomsCat[catId] || catId;

    var tamponsExport = await Promise.all(tampons.map(async function(t) {
        return _avecCritere({
            id: t.id,
            nom: t.nom,
            fichier: t.fichier || '',
            categorie: t.categorie,
            imageBase64: await _capturerImageBase64(t.id),
            custom: t.custom || false,
            metadata_cc: { licence: 'CC BY-NC-SA 4.0', auteur: '', description_courte: t.nom }
        });
    }));

    var payload = {
        type: 'monitorage-tampons',
        version: 1,
        dateExport: new Date().toISOString(),
        categorie: catId,
        categorieNom: nomCat,
        tampons: tamponsExport,
        metadata_cc: { licence: 'CC BY-NC-SA 4.0', auteur: '', description_courte: 'Catégorie : ' + nomCat }
    };

    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'tampons-' + catId + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);

    notifications.succes(_nTampons(tamponsExport.length) + ' "' + nomCat + '" ' + (tamponsExport.length > 1 ? 'exportés' : 'exporté'));
}

// ============================================
// API PUBLIQUE
// ============================================

// Wrappers délégués (data-action / data-on-change)
window.tamponsBiblioClickImport = function() {
    var input = document.getElementById('biblio-tampons-fichier-import');
    if (input) input.click();
};
window.tamponsBiblioImporterFichier = function(el) {
    importerFichier({ target: el });
};

window.tamponsBibliotheque = {
    afficherBibliothequeTampons: afficherBibliothequeTampons,
    fermerModal: fermerModal,
    ajouterDepuisBibliotheque: ajouterDepuisBibliotheque,
    retirerDeLaPalette: retirerDeLaPalette,
    preparerDonnees: preparerDonneesBibliothequeTampons,
    supprimerDeBibliotheque: supprimerDeBibliotheque,
    exporterBibliotheque: exporterBibliotheque,
    exporterUnTampon: exporterUnTampon,
    importerFichier: importerFichier,
    obtenirTousSync: obtenirTousSync,
    obtenirTous: obtenirTous,
    retirerDeLaBibliotheque: retirerDeLaBibliotheque,
    importerDansBibliotheque: importerDansBibliotheque,
    exporterCategorie: exporterCategorie
};

})();
