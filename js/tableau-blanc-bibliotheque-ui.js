/* ===============================
   MODULE TABLEAU-BLANC-BIBLIOTHEQUE-UI — la fenêtre « Bibliothèque de tableaux » et ses gestes (lot C2, 28 déc. 2026)

   La fenêtre est celle des autres bibliothèques (`BibliothequeUI.creerFenetreDeuxColonnes`) : à gauche les tableaux
   que voit le groupe affiché, à droite les modèles, avec les dossiers communs. Ce module ne range rien : il demande,
   puis passe à js/tableau-blanc-bibliotheque.js.

   - « Garder en bibliothèque » : une fenêtre demande le nom, « Avec ce qui est écrit » (cochée), rappelle la règle
     des images d'élèves si le tableau porte des images, et, si le tableau est déjà lié à un modèle, fait choisir
     entre « Remplacer le modèle » et « Garder comme un nouveau modèle » (rien n'est présélectionné).
   - « Utiliser dans ce trimestre » : un tableau neuf dans le groupe affiché, qui s'ouvre.
   - Un modèle ne se modifie pas ici : on le tire, on le travaille, on le remplace.

   Les noms viennent de la personne ou d'un codex : posés par `textContent`, ou échappés par la fenêtre commune.
   Aucun emoji, aucun gestionnaire en ligne. Mots à valider par Grégoire : ils sont tous dans `MOTS`.

   Dépendances, lues à l'appel : db, BibliothequeUI, uiDialogues, notifications, window.TableauBlancBibliotheque,
   window.TableauBlancTableaux, window.TableauBlancContenu, window.modelisation, window.travauxStockage.
   Banc : tests/integration/tableau-blanc-bibliotheque.spec.js.
   =============================== */

(function () {
'use strict';

var ID_FENETRE = 'modalBibliothequeTableaux';
var BIBLIO = 'tableaux';   // le nom de cette bibliothèque pour les dossiers (js/repertoires-bibliotheque.js)

var MOTS = {
    titre: 'Biblioth\u00e8que de tableaux',
    colonneTrimestre: 'Dans ce trimestre',
    phraseTrimestre: 'Les tableaux de ce groupe. En garder un dans ta biblioth\u00e8que ne le change pas.',
    videTrimestre: 'Aucun tableau pour ce groupe. Ouvre un tableau vide avec \u00ab\u00a0+ Tableau\u00a0\u00bb, ou prends-en un dans ta biblioth\u00e8que.',
    sansTrimestre: 'Cr\u00e9e d\u2019abord un trimestre\u00a0: un tableau se range avec son trimestre.',
    colonneBibliotheque: 'Dans ta biblioth\u00e8que',
    phraseBibliotheque: 'Les tableaux mod\u00e8les que tu gardes pour tous tes groupes et tous tes trimestres. Pour en changer un\u00a0: utilise-le, travaille-le, puis remplace le mod\u00e8le.',
    videBibliotheque: 'Ta biblioth\u00e8que est vide. Garde-y un tableau de ce trimestre pour le retrouver plus tard.',
    toutMasque: 'Tous les tableaux de ta biblioth\u00e8que sont d\u00e9j\u00e0 dans ce trimestre.',
    videDossier: 'Aucun tableau dans ce dossier.',
    masquer: 'Masquer ce qui est d\u00e9j\u00e0 dans ce trimestre',
    garder: 'Garder en biblioth\u00e8que',
    utiliser: 'Utiliser dans ce trimestre',
    renommer: 'Renommer',
    supprimer: 'Supprimer de ma biblioth\u00e8que',
    fourni: 'Fourni par Luciole',
    exemples: 'Exemples de Luciole',
    replierExemples: 'Replier les exemples',
    montrerExemples: 'Montrer les exemples',
    par: 'par ',
    exporter: 'Exporter pour partager',
    bulleExporter: 'G\u00e9n\u00e9rer un fichier .luciole sign\u00e9 \u00e0 transmettre',
    importer: 'Importer le partage d\u2019une ou d\u2019un coll\u00e8gue',
    noteFichiers: 'Fichiers .luciole',
    dejaGarde: 'gard\u00e9 en biblioth\u00e8que',
    dejaUtilise: 'd\u00e9j\u00e0 dans ce trimestre',
    modifieLe: 'Modifi\u00e9 le ',
    gardeLe: 'Gard\u00e9 le ',
    vue: 'Vue du tableau',
    fenetreGarder: {
        titre: 'Garder en biblioth\u00e8que',
        message: 'Une copie de ce tableau sera rang\u00e9e dans ta biblioth\u00e8que, hors de tout trimestre. Le tableau de ce groupe ne change pas.',
        nom: 'Nom du mod\u00e8le',
        nomVide: 'Donne un nom au mod\u00e8le.',
        avecEcrit: 'Avec ce qui est \u00e9crit',
        remplacer: function (nom) { return 'Remplacer le mod\u00e8le \u00ab\u00a0' + nom + '\u00a0\u00bb'; },
        nouveau: 'Garder comme un nouveau mod\u00e8le',
        dejaLie: 'Ce tableau est d\u00e9j\u00e0 li\u00e9 \u00e0 un mod\u00e8le de ta biblioth\u00e8que. Remplacer le mod\u00e8le ne change pas les tableaux d\u00e9j\u00e0 tir\u00e9s de lui.',
        confirmer: 'Garder',
        annuler: 'Annuler'
    },
    images: function (n) {
        return (n === 1 ? 'Ce tableau porte une image.' : 'Ce tableau porte ' + n + ' images.')
            + ' Un mod\u00e8le sert \u00e0 plusieurs groupes\u00a0: n\u2019y garde pas d\u2019image qui montre un \u00e9l\u00e8ve ou son nom.';
    },
    garde: function (nom) { return ['Tableau gard\u00e9', '\u00ab\u00a0' + nom + '\u00a0\u00bb est dans ta biblioth\u00e8que.']; },
    remplace: function (nom) { return ['Mod\u00e8le remplac\u00e9', '\u00ab\u00a0' + nom + '\u00a0\u00bb est \u00e0 jour dans ta biblioth\u00e8que. Les tableaux d\u00e9j\u00e0 tir\u00e9s de lui n\u2019ont pas chang\u00e9.']; },
    enDemo: ['D\u00e9mo', 'En d\u00e9mo, rien n\u2019entre dans ta biblioth\u00e8que\u00a0: ce tableau n\u2019a pas \u00e9t\u00e9 gard\u00e9.'],
    bulleEnDemo: 'En d\u00e9mo, rien n\u2019entre dans ta biblioth\u00e8que.',
    nonEnregistre: ['Tableau non gard\u00e9', 'Ce tableau n\u2019a pas pu \u00eatre enregistr\u00e9 d\u2019abord\u00a0: rien n\u2019a \u00e9t\u00e9 gard\u00e9.'],
    tableauAbsent: ['Tableau introuvable', 'Ce tableau n\u2019est plus l\u00e0\u00a0: rien n\u2019a \u00e9t\u00e9 gard\u00e9.'],
    espace: ['Espace insuffisant', 'Le mod\u00e8le n\u2019a pas pu \u00eatre rang\u00e9 sur cet appareil\u00a0: rien n\u2019a \u00e9t\u00e9 gard\u00e9. Lib\u00e8re de l\u2019espace, puis r\u00e9essaie.'],
    modeleAbsent: ['Mod\u00e8le introuvable', 'Ce mod\u00e8le n\u2019est plus dans ta biblioth\u00e8que\u00a0: aucun tableau n\u2019a \u00e9t\u00e9 cr\u00e9\u00e9.'],
    fenetreRenommer: { titre: 'Renommer le mod\u00e8le', message: 'Nom du mod\u00e8le', confirmer: 'Renommer' },
    fenetreSupprimer: {
        titre: function (nom) { return 'Supprimer le mod\u00e8le \u00ab\u00a0' + nom + '\u00a0\u00bb\u00a0?'; },
        message: 'Il sort de ta biblioth\u00e8que pour de bon. Les tableaux d\u00e9j\u00e0 tir\u00e9s de lui restent, avec leurs images.',
        confirmer: 'Supprimer'
    },
    gesteGarder: 'Garder un tableau en biblioth\u00e8que',
    gesteUtiliser: 'Utiliser un tableau mod\u00e8le',
    gesteRenommer: 'Renommer un tableau mod\u00e8le',
    gesteSupprimer: 'Supprimer un tableau mod\u00e8le'
};

function B() { return window.TableauBlancBibliotheque; }
function T() { return window.TableauBlancTableaux; }

function trimestreAffiche() {
    return typeof window.obtenirTrimestreId === 'function' ? (window.obtenirTrimestreId() || null) : null;
}

function groupeActif() { return window.db.getSync('groupeCoursActif', null); }

/** Les tableaux que voit le groupe affiché (la règle du menu des tableaux). */
function tableauxAffiches(trimestreId) {
    if (!trimestreId) return [];
    var groupes = window.db.getSync(trimestreId + '_groupesCours', []);
    return T().tableauxAffiches(T().lireListe(trimestreId), { groupeActif: groupeActif(), groupes: Array.isArray(groupes) ? groupes : [] });
}

function annoncer(cles, geste) {
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cles, { geste: geste });
}

function dire(sorte, mots) {
    if (typeof window.notifications !== 'undefined' && window.notifications[sorte]) window.notifications[sorte](mots[0], mots[1]);
}

function dateCourte(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return '';
    return d.toLocaleDateString('fr-CA', { day: 'numeric', month: 'short', year: 'numeric' });
}

function motDesImages(n) { return n === 1 ? '1 image' : n + ' images'; }

function nombreDImages(fiche) { return Array.isArray(fiche.images) ? fiche.images.length : 0; }

/* ----- la petite vue : lue au moment d'ouvrir la fenêtre, rendue avec elle ----- */

function enDonnees(blob) {
    return new Promise(function (resolve) {
        var lecteur = new FileReader();
        lecteur.onload = function () { resolve(typeof lecteur.result === 'string' ? lecteur.result : ''); };
        lecteur.onerror = function () { resolve(''); };
        lecteur.readAsDataURL(blob);
    });
}

/** Les petites vues des modèles, par id de modèle : une adresse `data:` que la fenêtre commune accepte, ou rien. */
async function lireLesVues(fiches) {
    var vues = {};
    await Promise.all(fiches.map(async function (f) {
        if (!f.vue) return;
        try {
            var blob = await window.travauxStockage.recupererBlob(f.vue);
            var src = blob ? window.BibliothequeUI.sourceImageApercu(await enDonnees(blob)) : '';
            if (src) vues[f.id] = src;
        } catch (e) { /* sans vue : la rangée garde son nom */ }
    }));
    return vues;
}

/* ----- les exemples fournis (lot E1) : leur petite vue est dessinée à l'ouverture, tenue en mémoire, jamais rangée ----- */

var vuesDesExemples = {};
var exemplesReplies = false;   // le temps de la session, comme « Gérer les dossiers » : aucune clé n'est écrite

async function lireLesVuesDesExemples(exemples) {
    await Promise.all(exemples.map(async function (f) {
        if (vuesDesExemples[f.id] !== undefined) return;
        vuesDesExemples[f.id] = '';
        try {
            var blob = await B().dessinerVue(await B().lireContenu(f.id), f.fond, function () { return Promise.resolve(null); });
            vuesDesExemples[f.id] = blob ? window.BibliothequeUI.sourceImageApercu(await enDonnees(blob)) : '';
        } catch (e) { /* sans vue : la rangée garde son nom */ }
    }));
    return vuesDesExemples;
}

/** « Replier » ou « Montrer » le groupe des exemples. */
function replierExemples() {
    exemplesReplies = !exemplesReplies;
    return rafraichir();
}

/* ----- la fenêtre ----- */

function rangeeDuTableau(fiche, modeles, enDemo) {
    var lies = B().modelesDuTableau(modeles, fiche);
    var parts = [MOTS.modifieLe + dateCourte(fiche.dateModification || fiche.dateCreation)];
    if (nombreDImages(fiche)) parts.push(motDesImages(nombreDImages(fiche)));
    if (lies.length) parts.push(MOTS.dejaGarde);
    var rangee = { id: fiche.id, nom: String(fiche.nom || ''), ligne: parts.join(' \u00b7 '), menu: [] };
    if (!enDemo) rangee.passage = { label: MOTS.garder, action: 'tableauBlancBibliotheque.garder', param: fiche.id, sens: 'versBibliotheque' };
    return rangee;
}

function menuDuModele(modele, reps, repCourant) {
    var menu = [];
    reps.forEach(function (r) {
        if (r.id !== repCourant) menu.push({ label: 'Classer dans : ' + r.nom, action: 'BibliothequeUI.repertoires.classer', param: BIBLIO, param2: modele.id, param3: r.id, title: 'Ranger dans ce dossier' });
    });
    if (repCourant) menu.push({ label: 'Retirer du dossier', action: 'BibliothequeUI.repertoires.retirer', param: BIBLIO, param2: modele.id, title: 'Sortir du dossier (repasse en non class\u00e9es)' });
    if (modele.source === B().SOURCE_LUCIOLE) return menu;   // un modèle fourni ne se renomme ni ne se supprime
    if (menu.length) menu.push({ separateur: true });
    menu.push({ label: MOTS.exporter, action: 'TableauBlancPartage.exporter', param: modele.id, title: MOTS.bulleExporter });
    menu.push({ label: MOTS.renommer, action: 'tableauBlancBibliotheque.renommer', param: modele.id });
    menu.push({ label: MOTS.supprimer, action: 'tableauBlancBibliotheque.supprimer', param: modele.id, classe: 'btn-supprimer' });
    return menu;
}

function rangeeDuModele(modele, ctx) {
    var nom = String(modele.nom || '');
    var repCourant = ctx.repParModele[modele.id] || null;
    var parts = [];
    if (modele.source === B().SOURCE_LUCIOLE) parts.push(MOTS.fourni);
    if (modele.inspireDe && modele.inspireDe.auteur) parts.push(MOTS.par + String(modele.inspireDe.auteur));
    // Un exemple fourni n'a pas été gardé : il n'a pas de date.
    if (!modele.exemple) parts.push(MOTS.gardeLe + dateCourte(modele.dateModification || modele.dateCreation));
    if (nombreDImages(modele)) parts.push(motDesImages(nombreDImages(modele)));
    var dejaPresent = !!ctx.modelesUtilises[modele.id];
    if (dejaPresent) parts.push(MOTS.dejaUtilise);
    var src = ctx.vues[modele.id];
    var rangee = {
        id: modele.id,
        nom: nom,
        ligne: parts.join(' \u00b7 '),
        dossier: repCourant,
        dejaPresent: dejaPresent,
        menu: menuDuModele(modele, ctx.reps, repCourant)
    };
    if (modele.exemple) rangee.groupe = MOTS.exemples;
    if (src) {
        rangee.marqueHtml = '<img class="tableau-biblio-vue" src="' + window.echapperAttribut(src) + '" alt="">';
        rangee.apercu = { image: { src: src, alt: MOTS.vue + ' ' + nom } };
    }
    // Un modèle peut servir à plusieurs groupes du même trimestre : le geste reste offert quand il y est déjà.
    if (ctx.trimestreId) rangee.passage = { label: MOTS.utiliser, action: 'tableauBlancBibliotheque.utiliser', param: modele.id, sens: 'versTrimestre' };
    return rangee;
}

/** Bâtit (ou rebâtit) la fenêtre. */
async function afficher() {
    var UI = window.BibliothequeUI;
    UI.repertoires.enregistrer(BIBLIO, { rafraichir: afficher });
    var trimestreId = trimestreAffiche();
    var enDemo = B().estDeLaDemo(trimestreId);
    var modeles = B().lireFiches();
    var reps = (window.repertoiresBibliotheque && typeof window.repertoiresBibliotheque.obtenir === 'function')
        ? window.repertoiresBibliotheque.obtenir(BIBLIO) : [];
    var repParModele = {};
    reps.forEach(function (r) { (r.itemIds || []).forEach(function (id) { repParModele[id] = r.id; }); });
    var modelesUtilises = {};
    T().lireListe(trimestreId).forEach(function (f) { if (f.modele) modelesUtilises[f.modele] = true; });
    var ctx = { trimestreId: trimestreId, reps: reps, repParModele: repParModele, modelesUtilises: modelesUtilises, vues: await lireLesVues(modeles) };
    // Lot E1 — les exemples fournis, APRÈS les modèles de l'enseignant, sous leur intertitre.
    var exemples = B().lireExemples();
    var vuesExemples = await lireLesVuesDesExemples(exemples);
    exemples.forEach(function (f) { if (vuesExemples[f.id]) ctx.vues[f.id] = vuesExemples[f.id]; });

    var toutes = modeles.concat(exemples).map(function (m) { return rangeeDuModele(m, ctx); });
    var montrees = UI.filtrerParDejaPresent(toutes);
    var menusGroupe = {};
    menusGroupe[MOTS.exemples] = [{ label: exemplesReplies ? MOTS.montrerExemples : MOTS.replierExemples, action: 'tableauBlancBibliotheque.replierExemples' }];
    UI.creerFenetreDeuxColonnes({
        modalId: ID_FENETRE,
        titre: MOTS.titre,
        menuFichiers: [
            { label: MOTS.importer, action: 'partageImport.ouvrirSelecteurFichier' },
            { note: MOTS.noteFichiers }
        ],
        trimestre: {
            titre: MOTS.colonneTrimestre,
            phrase: enDemo ? MOTS.bulleEnDemo : MOTS.phraseTrimestre,
            idListe: 'listeTableauxDuTrimestre',
            rangees: tableauxAffiches(trimestreId).map(function (f) { return rangeeDuTableau(f, modeles, enDemo); }),
            vide: trimestreId ? MOTS.videTrimestre : MOTS.sansTrimestre
        },
        bibliotheque: {
            titre: MOTS.colonneBibliotheque,
            phrase: MOTS.phraseBibliotheque,
            idListe: 'listeTableauxModeles',
            compte: toutes.length,
            rangees: montrees,
            vide: toutes.length > 0 && montrees.length === 0 ? MOTS.toutMasque : MOTS.videBibliotheque,
            videFiltre: MOTS.videDossier,
            menusGroupe: menusGroupe,
            dossiers: {
                biblio: BIBLIO,
                reps: reps.map(function (r) { return { id: r.id, nom: r.nom }; }),
                refreshFn: 'afficherBibliothequeTableaux',
                masquerLibelle: MOTS.masquer,
                labelPluriel: 'tableaux'
            }
        }
    });
    // Le repli tient à une classe de la liste : le filtre des dossiers, qui montre et cache les rangées, ne le défait pas.
    var liste = document.getElementById('listeTableauxModeles');
    if (liste) liste.classList.toggle('tableau-exemples-replies', exemplesReplies);
}

function fenetreEstLa() { return !!document.getElementById(ID_FENETRE); }

/** Redessine la fenêtre si elle est ouverte (un tableau vient d'arriver par un fichier). */
function rafraichir() { return fenetreEstLa() ? afficher() : Promise.resolve(); }

function fermer() { window.BibliothequeUI.fermerFenetre(ID_FENETRE); }

/** « Bibliothèque… » : le tableau ouvert est enregistré d'abord, pour que la colonne de gauche dise vrai. */
async function ouvrir() {
    if (window.modelisation && window.modelisation.enregistrerTableau) await window.modelisation.enregistrerTableau();
    await afficher();
}

/* ----- garder ----- */

function creer(balise, classe, texte) {
    var el = document.createElement(balise);
    if (classe) el.className = classe;
    if (texte !== undefined) el.textContent = texte;
    return el;
}

function caseOuRond(type, nom, id, texte) {
    var etiquette = creer('label', 'model-reprise-case');
    var champ = creer('input');
    champ.type = type;
    champ.id = id;
    if (nom) champ.name = nom;
    etiquette.appendChild(champ);
    etiquette.appendChild(creer('span', '', texte));
    return { etiquette: etiquette, champ: champ };
}

/**
 * La fenêtre « Garder en bibliothèque ». Échap, « Annuler » et le clic dehors ne gardent rien.
 * @param {Object} fiche - la fiche du tableau
 * @param {Object|null} modeleLie - le modèle déjà lié à ce tableau, s'il y en a un
 * @returns {Promise<{nom: string, avecEcrit: boolean, remplacer: boolean}|null>}
 */
function demanderCommentGarder(fiche, modeleLie) {
    var M = MOTS.fenetreGarder;
    return new Promise(function (resolve) {
        var focusPrecedent = document.activeElement;
        var fond = creer('div', 'modal-overlay actif');
        fond.id = 'overlay-tableau-garder';
        fond.setAttribute('role', 'presentation');
        var fenetre = creer('div', 'modal-contenu modal-compact');
        fenetre.setAttribute('role', 'dialog');
        fenetre.setAttribute('aria-modal', 'true');
        fenetre.setAttribute('aria-labelledby', 'tableau-garder-titre');
        var titre = creer('h3', 'modal-titre', M.titre);
        titre.id = 'tableau-garder-titre';
        fenetre.appendChild(titre);

        var section = creer('div', 'modal-section tableau-garder');
        section.appendChild(creer('p', '', M.message));
        var etiquetteNom = creer('label', 'tableau-garder-nom', M.nom);
        etiquetteNom.setAttribute('for', 'tableau-garder-nom');
        var nom = creer('input', 'controle-form');
        nom.type = 'text';
        nom.id = 'tableau-garder-nom';
        // Déjà lié à un modèle : son nom est proposé (le remplacer ne le renomme pas sans qu'on le veuille).
        nom.value = String((modeleLie && modeleLie.nom) || fiche.nom || '');
        section.appendChild(etiquetteNom);
        section.appendChild(nom);
        var avecEcrit = caseOuRond('checkbox', '', 'tableau-garder-avec-ecrit', M.avecEcrit);
        avecEcrit.champ.checked = true;
        section.appendChild(avecEcrit.etiquette);
        if (nombreDImages(fiche)) {
            var rappel = creer('p', 'tableau-garder-rappel', MOTS.images(nombreDImages(fiche)));
            rappel.id = 'tableau-garder-rappel';
            section.appendChild(rappel);
        }
        var remplacer = null, nouveau = null;
        if (modeleLie) {
            var choix = creer('div', 'tableau-garder-choix');
            choix.setAttribute('role', 'radiogroup');
            choix.setAttribute('aria-labelledby', 'tableau-garder-deja');
            var deja = creer('p', 'tableau-garder-deja', M.dejaLie);
            deja.id = 'tableau-garder-deja';
            choix.appendChild(deja);
            remplacer = caseOuRond('radio', 'tableau-garder-choix', 'tableau-garder-remplacer', M.remplacer(String(modeleLie.nom || '')));
            nouveau = caseOuRond('radio', 'tableau-garder-choix', 'tableau-garder-nouveau', M.nouveau);
            choix.appendChild(remplacer.etiquette);
            choix.appendChild(nouveau.etiquette);
            section.appendChild(choix);
        }
        var erreur = creer('p', 'tableau-garder-erreur u-hide', M.nomVide);
        erreur.setAttribute('role', 'alert');
        section.appendChild(erreur);
        fenetre.appendChild(section);

        var actions = creer('div', 'modal-actions');
        var annuler = creer('button', 'btn btn-neutre', M.annuler);
        annuler.type = 'button';
        var confirmer = creer('button', 'btn btn-principal', M.confirmer);
        confirmer.type = 'button';
        confirmer.id = 'tableau-garder-confirmer';
        actions.appendChild(annuler);
        actions.appendChild(confirmer);
        fenetre.appendChild(actions);
        fond.appendChild(fenetre);

        // Rien n'est présélectionné : « Garder » attend le choix.
        function choisi() { return !modeleLie || remplacer.champ.checked || nouveau.champ.checked; }
        function majConfirmer() { confirmer.disabled = !choisi(); }
        if (modeleLie) {
            remplacer.champ.addEventListener('change', majConfirmer);
            nouveau.champ.addEventListener('change', majConfirmer);
        }
        majConfirmer();

        var termine = false;
        function repondre(reponse) {
            if (termine) return;
            termine = true;
            document.removeEventListener('keydown', surTouche, true);
            fond.remove();
            if (focusPrecedent && typeof focusPrecedent.focus === 'function') { try { focusPrecedent.focus(); } catch (e) { /* élément détaché */ } }
            resolve(reponse);
        }
        function valider() {
            if (!choisi()) return;
            var propre = nom.value.trim();
            if (!propre) { erreur.classList.remove('u-hide'); nom.focus(); return; }
            repondre({ nom: propre, avecEcrit: avecEcrit.champ.checked, remplacer: !!(modeleLie && remplacer.champ.checked) });
        }
        function surTouche(e) {
            if (e.key === 'Escape') { e.preventDefault(); repondre(null); }
            else if (e.key === 'Enter' && e.target === nom) { e.preventDefault(); valider(); }
        }
        annuler.addEventListener('click', function () { repondre(null); });
        confirmer.addEventListener('click', valider);
        fond.addEventListener('click', function (e) { if (e.target === fond) repondre(null); });
        document.addEventListener('keydown', surTouche, true);
        document.body.appendChild(fond);
        nom.focus();
        nom.select();
    });
}

/** Le modèle qu'on offrirait de remplacer : le plus récent de ceux liés au tableau, jamais un modèle fourni. */
function modeleARemplacer(fiche) {
    return B().modelesDuTableau(B().lireFiches(), fiche)
        .filter(function (m) { return m.source !== B().SOURCE_LUCIOLE; })[0] || null;
}

/** Le contenu à dessiner pour la petite vue : celui qui sera gardé. Sans lui, pas de vue (le modèle se garde quand même). */
async function dessinerLaVue(trimestreId, fiche, avecEcrit) {
    try {
        var contenu = T().contenuAReprendre(await T().lireContenu(trimestreId, fiche.id), avecEcrit);
        return await B().dessinerVue(contenu, fiche.fond, function (id) { return window.travauxStockage.recupererBlob(id); });
    } catch (e) {
        return null;
    }
}

/**
 * « Garder en bibliothèque » : permis dans un trimestre clos (il ne change pas) ; refusé en démo.
 * @param {string} id - le tableau, dans le trimestre affiché
 */
async function garder(id) {
    var trimestreId = trimestreAffiche();
    if (!trimestreId) return;
    if (B().estDeLaDemo(trimestreId)) { dire('info', MOTS.enDemo); return; }
    var fiche = await ficheAJour(trimestreId, id);
    if (!fiche) return;
    var lie = modeleARemplacer(fiche);
    var reponse = await demanderCommentGarder(fiche, lie);
    if (!reponse) return;
    var modele = await rangerLeModele(trimestreId, fiche, reponse, reponse.remplacer ? lie.id : undefined);
    if (!modele) return;
    annoncer([B().CLE_IMAGES, B().cleContenu(modele.id), B().CLE_FICHES], MOTS.gesteGarder);
    dire('succes', reponse.remplacer ? MOTS.remplace(modele.nom) : MOTS.garde(modele.nom));
    if (fenetreEstLa()) await afficher();
}

/** La fiche du tableau à garder, le tableau ouvert enregistré d'abord (le modèle reçoit le dernier trait). Dit l'échec. */
async function ficheAJour(trimestreId, id) {
    var M = window.modelisation;
    var ouvert = M && M.tableauOuvert ? M.tableauOuvert() : null;
    if (ouvert && ouvert.id === id && (await M.enregistrerTableau()) === false) { dire('erreur', MOTS.nonEnregistre); return null; }
    var fiche = T().lireListe(trimestreId).filter(function (f) { return f.id === id; })[0];
    if (!fiche) dire('erreur', MOTS.tableauAbsent);
    return fiche || null;
}

/** Dessine la petite vue et range le modèle. Dit l'échec (plus de place, tableau disparu) et rend alors null. */
async function rangerLeModele(trimestreId, fiche, reponse, remplacer) {
    var vue = await dessinerLaVue(trimestreId, fiche, reponse.avecEcrit);
    var modele = null;
    try {
        modele = await B().garder({ trimestreId: trimestreId, id: fiche.id },
            { nom: reponse.nom, avecEcrit: reponse.avecEcrit, remplacer: remplacer, vue: vue });
    } catch (e) {
        console.error('[Tableau blanc] Le modèle n\'a pas pu être rangé :', e && e.name);
        dire('erreur', MOTS.espace);
        return null;
    }
    if (!modele) dire('erreur', MOTS.tableauAbsent);
    return modele;
}

/* ----- utiliser, renommer, supprimer ----- */

/** « Utiliser dans ce trimestre » : refusé dans un trimestre clos ; le tableau créé s'ouvre. */
async function utiliser(id) {
    var trimestreId = trimestreAffiche();
    if (!trimestreId) return;
    if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(T().cleListe(trimestreId), MOTS.gesteUtiliser)) return;
    var fiche = null;
    try {
        fiche = await B().utiliser(id, trimestreId, { groupeActif: groupeActif() });
    } catch (e) {
        console.warn('[Tableau blanc] Le modèle n\'a pas pu être lu :', e && e.name);
    }
    if (!fiche) { dire('erreur', MOTS.modeleAbsent); if (fenetreEstLa()) await afficher(); return; }
    annoncer([T().cleImages(trimestreId), T().cleContenu(trimestreId, fiche.id), T().cleListe(trimestreId)], MOTS.gesteUtiliser);
    fermer();
    if (window.modelisation && window.modelisation.ouvrirTableauCree) await window.modelisation.ouvrirTableauCree(fiche.id);
    // Un exemple fourni est large (la collection, puis les schémas) : il s'ouvre sur « Tout voir », pas sur son coin.
    var E = window.TableauBlancExemples;
    if (E && E.estExemple(id) && window.modelisation && window.modelisation.tableauToutVoir) window.modelisation.tableauToutVoir();
}

async function renommer(id) {
    var modele = B().ficheDe(id);
    if (!modele || modele.source === B().SOURCE_LUCIOLE) return;
    var M = MOTS.fenetreRenommer;
    var nom = await window.uiDialogues.demanderSaisie({
        titre: M.titre,
        message: M.message,
        valeurInitiale: String(modele.nom || ''),
        texteConfirmer: M.confirmer,
        valider: function (v) { return String(v || '').trim() ? '' : MOTS.fenetreGarder.nomVide; }
    });
    if (nom === null || String(nom).trim() === String(modele.nom || '')) return;
    if (!B().renommer(id, nom)) return;
    annoncer(B().CLE_FICHES, MOTS.gesteRenommer);
    await afficher();
}

async function supprimer(id) {
    var modele = B().ficheDe(id);
    if (!modele || modele.source === B().SOURCE_LUCIOLE) return;
    var M = MOTS.fenetreSupprimer;
    var oui = await window.uiDialogues.confirmerAction({
        titre: M.titre(String(modele.nom || '')),
        message: M.message,
        texteAnnuler: 'Annuler',
        texteConfirmer: M.confirmer,
        variante: 'danger'
    });
    if (oui !== true) return;
    if (!(await B().supprimer(id))) return;
    if (window.repertoiresBibliotheque && typeof window.repertoiresBibliotheque.retirerItem === 'function') {
        window.repertoiresBibliotheque.retirerItem(id, BIBLIO);
    }
    annoncer([B().CLE_FICHES, B().CLE_IMAGES], MOTS.gesteSupprimer);
    await afficher();
}

// La case « Masquer… » de la fenêtre commune rappelle une fonction globale par son nom (`window[nom]`).
window.afficherBibliothequeTableaux = afficher;

window.tableauBlancBibliotheque = {
    MOTS: MOTS,
    ID_FENETRE: ID_FENETRE,
    ouvrir: ouvrir,
    afficher: afficher,
    fermer: fermer,
    rafraichir: rafraichir,
    garder: garder,
    utiliser: utiliser,
    replierExemples: replierExemples,
    renommer: renommer,
    supprimer: supprimer
};

})();
