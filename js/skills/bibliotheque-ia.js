/* ===============================
   MODULE : LA BIBLIOTHÈQUE IA — les écrans (Conception › Skills IA)
   Date : 22 décembre 2026 (consigne « bibliothèque IA », 1.284 ; décisions de Grégoire du 21 déc.)

   Vocation
     Trois écrans, un seul modèle (js/skills/skills-ia.js) :
       1. la PAGE « Skills IA » : « Consulter la bibliothèque », le menu de sélection, la fiche d'un
          skill (lecture seule pour un fourni ; texte modifiable pour une copie ou un skill reçu) ;
       2. la FENÊTRE « Bibliothèque IA », au cadre commun (`BibliothequeUI.creerFenetreDeuxColonnes`) :
          « Fournis par Luciole » | « Dans ta bibliothèque », et l'import d'un skill reçu, dont le
          texte se lit EN ENTIER avant d'être accepté ;
       3. les ZONES de section (« Préparer ta … avec une IA ») : dans l'accueil de Pratiques, d'Échelles,
          de Grilles et de Cartouches, et sous les trois familles de la vue simple. Chacune offre les
          skills cochés de sa section (un menu dès qu'il y en a deux) et les deux gestes de remise.

   Sécurité
     Tout ce qui vient d'un skill (nom, description, texte) passe par `echapperHtml` ou `textContent` ;
     aucun gestionnaire en ligne (data-action / data-on-change, dispatcher de main.js).

   Dépendances : skills-ia.js, skills-fournis.js, bibliotheque-ui.js, utils (echapperHtml).

   API : window.BibliothequeIA
   =============================== */

(function() {
'use strict';

var ID_FENETRE = 'modalBibliothequeIA';
var ID_APERCU = 'modalApercuSkillIA';
var ID_CHAMP_IMPORT = 'fichier-import-skill-ia';

/* Mots. « Skills IA », « Bibliothèque IA », « Fournis par Luciole », « Dans ta bibliothèque » : validés
   par Grégoire (21 déc. 2026, 22 h 26 à 22 h 29). « Modifié à partir de : » : validé (Q3, 22 h 32).
   Tout le reste : PROPOSÉ (rapport du 22 déc. 2026). */
var MOTS = {
    titreFenetre: 'Bibliothèque IA',
    fournis: 'Fournis par Luciole',
    phraseFournis: 'Les skills que Luciole te fournit, un par section. Ils ne se modifient pas : garde une copie pour en faire le tien.',
    tiens: 'Dans ta bibliothèque',
    phraseTiens: 'Tes copies et les skills que tu as reçus. Tu peux modifier leur texte dans leur fiche.',
    videTiens: 'Ta bibliothèque est vide. Garde une copie d\'un skill fourni, ou importe un skill reçu.',
    garderCopie: 'Garder une copie',
    exporter: 'Exporter (.zip)',
    retirer: 'Retirer',
    importer: 'Importer un skill',
    noteFichiers: 'Fichiers .zip et .md',
    recoit: 'Reçoit',
    remet: 'Remet',
    importe: 'S\'importe dans',
    section: 'Section',
    sert: 'À quoi il sert',
    offrir: 'Offrir dans la section',
    parDefaut: 'Par défaut',
    version: 'Version',
    aLEssai: 'À l\'essai',
    // Validé par Grégoire, 31 déc. 2026, 13 h 05 : mot pour mot. Les boutons cités sont ceux de l'en-tête et de js/rapport-bug.js.
    invitation: 'Ce skill est à l\'essai. Si tu t\'en sers, dis-nous ce qu\'il a manqué ou mal jugé : ouvre « Signaler », dans le menu en haut à droite, puis « Partager un commentaire ». Indique la version annoncée au début de la conversation, ta discipline et ton collège. N\'écris aucun nom ni aucun renseignement sur un·e élève ou un·e collègue.',
    origineFourni: 'Fourni par Luciole',
    origineRecu: 'Reçu',
    origineCopie: 'Ta copie',
    modifieDe: 'Modifié à partir de : ',
    texte: 'Texte du skill',
    fermer: 'Fermer',
    aucun: 'Aucun skill ouvert',
    menu: 'Skill ouvert',
    menuSection: 'Skill à remettre',
    ligneOffert: 'Offert dans la section',
    ligneNonOffert: 'Pas offert dans la section',
    apercuTitre: 'Lis ce skill avant de l\'accepter',
    apercuPhrase: 'Un skill est une suite de consignes que ton IA suivra. Lis-le en entier : n\'accepte que ce que tu comprends, d\'une personne en qui tu as confiance.',
    apercuSection: 'Dans quelle section le ranger ?',
    apercuChoisir: 'Choisis une section',
    accepter: 'Accepter ce skill',
    annuler: 'Annuler',
    retirerQuestion: function(nom) { return 'Retirer « ' + nom + ' » de ta bibliothèque ?\n\nSon texte sera effacé. Cette action est irréversible.'; }
};

/** La fiche ouverte dans la page (clé du skill), et le skill choisi dans le menu de chaque section. */
var _ficheOuverte = null;
var _choixSection = {};
/** Le skill lu par « Importer un skill », en attente d'être accepté. */
var _enAttente = null;

function S() { return window.SkillsIA; }
function esc(v) { return window.echapperHtml(v == null ? '' : String(v)); }

function _nomSection(cle) {
    var s = S().section(cle);
    return s ? s.nom : '';
}

/* ===============================
   LES ZONES DE SECTION
   =============================== */

/** Le skill que les deux gestes d'une zone remettent : celui du menu, sinon celui par défaut. */
function _skillDeLaSection(section) {
    var offerts = S().offerts(section, S().lireBibliotheque(), S().lireReglages());
    var choix = _choixSection[section];
    for (var i = 0; i < offerts.length; i++) if (offerts[i].cle === choix) return offerts[i];
    var defaut = S().parDefaut(section, S().lireBibliotheque(), S().lireReglages());
    for (var j = 0; j < offerts.length; j++) if (offerts[j].cle === defaut) return offerts[j];
    return null;
}

/** L'intérieur d'une zone : titre, phrase, menu (dès deux skills offerts), deux gestes. '' si rien n'est offert. */
function _interieurZone(section) {
    var s = S().section(section);
    if (!s) return '';
    var offerts = S().offerts(section, S().lireBibliotheque(), S().lireReglages());
    if (!offerts.length) return '';
    var choisi = _skillDeLaSection(section);
    var menu = '';
    if (offerts.length > 1) {
        var id = 'menuSkillsIA-' + section + '-' + (++_compteurMenus);
        menu = '<div class="accueil-skill-ia-menu">' +
            '<label class="u-lecteur-ecran" for="' + esc(id) + '">' + esc(MOTS.menuSection) + '</label>' +
            '<select id="' + esc(id) + '" class="controle-form" data-on-change="BibliothequeIA.choisirDansSection" data-param="' + esc(section) + '">' +
            offerts.map(function(o) {
                return '<option value="' + esc(o.cle) + '"' + (choisi && o.cle === choisi.cle ? ' selected' : '') + '>' + esc(o.nom) + '</option>';
            }).join('') +
            '</select></div>';
    }
    return '<h3 class="accueil-skill-ia-titre">' + esc(s.titre) + '</h3>' +
        '<p>' + esc(s.phrase) + '</p>' +
        menu +
        '<div class="accueil-skill-ia-gestes">' +
        '<button type="button" data-action="BibliothequeIA.zipDeLaSection" data-param="' + esc(section) + '" class="btn btn-secondaire">' + esc(S().MOTS.zip) + '</button>' +
        '<button type="button" data-action="BibliothequeIA.copierDeLaSection" data-param="' + esc(section) + '" class="btn btn-secondaire">' + esc(S().MOTS.copie) + '</button>' +
        '</div>';
}
var _compteurMenus = 0;

/**
 * La zone d'une section, pour un écran DESSINÉ en JS (la vue simple, écran « Pratique »). Elle porte
 * `data-zone-skills-ia`, comme celles d'index.html : `rendreZones` la tient à jour avec les autres.
 */
function zoneHTML(section) {
    var interieur = _interieurZone(section);
    return '<div class="accueil-skill-ia accueil-skill-ia--vue-simple" data-zone-skills-ia="' + esc(section) + '"' +
        (interieur ? '' : ' hidden') + '>' + interieur + '</div>';
}

/** Redessine toutes les zones présentes dans la page. Une zone dont la section n'offre plus rien se cache. */
function rendreZones() {
    if (typeof document === 'undefined') return;
    var zones = document.querySelectorAll('[data-zone-skills-ia]');
    for (var i = 0; i < zones.length; i++) {
        var interieur = _interieurZone(zones[i].getAttribute('data-zone-skills-ia'));
        zones[i].innerHTML = interieur;
        zones[i].hidden = !interieur;
    }
}

function choisirDansSection(section, el) {
    _choixSection[section] = el && el.value;
    rendreZones();
}

function zipDeLaSection(section) {
    var skill = _skillDeLaSection(section);
    return skill ? S().telechargerZip(skill) : Promise.resolve(false);
}

function copierDeLaSection(section) {
    var skill = _skillDeLaSection(section);
    return skill ? S().copierTexte(skill) : Promise.resolve(false);
}

/* ===============================
   LA PAGE : LE MENU ET LA FICHE
   =============================== */

function _optionsDuMenu(liste, groupe) {
    if (!liste.length) return '';
    return '<optgroup label="' + esc(groupe) + '">' + liste.map(function(s) {
        return '<option value="' + esc(s.cle) + '"' + (s.cle === _ficheOuverte ? ' selected' : '') + '>' +
            esc(_nomSection(s.section) + ' : ' + s.nom) + '</option>';
    }).join('') + '</optgroup>';
}

/** Le menu de sélection : les fournis, puis les tiens, chacun dans l'ordre de la chaîne. */
function rendreMenu() {
    var emplacement = document.getElementById('selectionSkillsIA');
    if (!emplacement) return;
    var liste = S().catalogue(S().lireBibliotheque());
    if (_ficheOuverte && !liste.some(function(s) { return s.cle === _ficheOuverte; })) _ficheOuverte = null;
    emplacement.innerHTML =
        '<label class="u-lecteur-ecran" for="menuSkillsIA">' + esc(MOTS.menu) + '</label>' +
        '<select id="menuSkillsIA" class="controle-form rangee-selection-menu" data-on-change="BibliothequeIA.choisirFiche">' +
        '<option value="" disabled' + (_ficheOuverte ? '' : ' selected') + '>' + esc(MOTS.aucun) + '</option>' +
        _optionsDuMenu(liste.filter(function(s) { return s.fourni; }), MOTS.fournis) +
        _optionsDuMenu(liste.filter(function(s) { return !s.fourni; }), MOTS.tiens) +
        '</select>';
}

function _ligne(terme, valeurHTML) {
    return '<div class="fiche-skill-ia-ligne"><dt>' + esc(terme) + '</dt><dd>' + valeurHTML + '</dd></div>';
}

function _etoile() {
    return '<svg class="fiche-skill-ia-etoile-dessin" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
        '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
}

function _origine(skill) {
    if (skill.fourni) return MOTS.origineFourni + (skill.aLEssai ? ' · ' + MOTS.aLEssai : '');
    var debut = skill.origine === 'copie' ? MOTS.origineCopie : MOTS.origineRecu;
    return skill.modifieAPartirDe ? debut + ' · ' + MOTS.modifieDe + skill.modifieAPartirDe : debut;
}

/** La case « Offrir dans la section » et l'étoile : sans objet pour une section qui n'a de zone nulle part (`sansZone`). */
function _reglagesHTML(skill, offert, etoile) {
    return '<div class="fiche-skill-ia-reglages">' +
            '<label class="fiche-skill-ia-offrir"><input type="checkbox" id="offrirSkillIA"' + (offert ? ' checked' : '') +
                ' data-on-change="BibliothequeIA.basculerOffre" data-param="' + esc(skill.cle) + '"> ' + esc(MOTS.offrir) + '</label>' +
            '<button type="button" id="etoileSkillIA" class="btn btn-neutre fiche-skill-ia-etoile" aria-pressed="' + (etoile ? 'true' : 'false') + '"' +
                (offert ? '' : ' disabled') + ' data-action="BibliothequeIA.mettreParDefaut" data-param="' + esc(skill.cle) + '">' +
                _etoile() + '<span>' + esc(MOTS.parDefaut) + '</span></button>' +
        '</div>';
}

/** Dessine la fiche du skill ouvert (ou l'accueil de la page, si aucun). */
function rendreFiche() {
    var fiche = document.getElementById('ficheSkillIA');
    var accueil = document.getElementById('accueilSkillsIA');
    if (!fiche || !accueil) return;
    var bibliotheque = S().lireBibliotheque();
    var reglages = S().lireReglages();
    var skill = _ficheOuverte ? S().trouver(_ficheOuverte, bibliotheque) : null;
    if (!skill) {
        _ficheOuverte = null;
        fiche.innerHTML = '';
        fiche.classList.add('u-hide');
        accueil.classList.remove('u-hide');
        return;
    }
    var section = S().section(skill.section);
    var version = S().versionDuTexte(skill.texte);
    var offert = S().estOffert(skill.cle, reglages);
    var etoile = offert && S().parDefaut(skill.section, bibliotheque, reglages) === skill.cle;

    var champSection = skill.fourni
        ? esc(section.nom)
        : '<select id="sectionSkillIA" class="controle-form fiche-skill-ia-section" aria-label="' + esc(MOTS.section) + '"' +
            ' data-on-change="BibliothequeIA.changerSection" data-param="' + esc(skill.cle) + '">' +
            S().SECTIONS.map(function(s) {
                return '<option value="' + esc(s.cle) + '"' + (s.cle === skill.section ? ' selected' : '') + '>' + esc(s.nom) + '</option>';
            }).join('') + '</select>';

    fiche.innerHTML =
        '<div class="panneau-formulaire fiche-skill-ia">' +
            '<div class="fiche-skill-ia-entete">' +
                '<div><h3 class="fiche-skill-ia-nom">' + esc(skill.nom) + '</h3>' +
                '<p class="fiche-skill-ia-origine">' + esc(_origine(skill)) + '</p></div>' +
                '<button type="button" class="btn btn-annuler" data-action="BibliothequeIA.fermerFiche">' + esc(MOTS.fermer) + '</button>' +
            '</div>' +
            '<dl class="fiche-skill-ia-lignes">' +
                _ligne(MOTS.section, champSection) +
                (version ? _ligne(MOTS.version, esc(version)) : '') +
                _ligne(MOTS.sert, esc(skill.description)) +
                _ligne(MOTS.recoit, esc(section.recoit)) +
                _ligne(MOTS.remet, esc(section.remet)) +
                _ligne(MOTS.importe, esc(section.importe)) +
            '</dl>' +
            (skill.aLEssai ? '<div class="alerte alerte-information u-mt-10" id="invitationSkillIA"><p>' + esc(MOTS.invitation) + '</p></div>' : '') +
            (section.sansZone ? '' : _reglagesHTML(skill, offert, etoile)) +
            '<div class="accueil-skill-ia-gestes fiche-skill-ia-gestes">' +
                '<button type="button" class="btn btn-secondaire" data-action="BibliothequeIA.zipDuSkill" data-param="' + esc(skill.cle) + '">' + esc(S().MOTS.zip) + '</button>' +
                '<button type="button" class="btn btn-secondaire" data-action="BibliothequeIA.copierLeSkill" data-param="' + esc(skill.cle) + '">' + esc(S().MOTS.copie) + '</button>' +
            '</div>' +
            '<h4 class="fiche-skill-ia-titre-texte"><label for="texteSkillIA">' + esc(MOTS.texte) + '</label></h4>' +
            (skill.fourni
                ? '<pre id="texteSkillIA" class="fiche-skill-ia-texte" tabindex="0"></pre>'
                : '<textarea id="texteSkillIA" class="controle-form fiche-skill-ia-texte" spellcheck="false"' +
                    ' data-on-change="BibliothequeIA.enregistrerTexte" data-param="' + esc(skill.cle) + '"></textarea>' +
                  '<p id="erreurTexteSkillIA" class="fiche-skill-ia-erreur" role="alert" hidden></p>') +
        '</div>';

    // Le texte entre par le DOM, jamais par le HTML.
    var champ = document.getElementById('texteSkillIA');
    if (skill.fourni) champ.textContent = skill.texte; else champ.value = skill.texte;
    accueil.classList.add('u-hide');
    fiche.classList.remove('u-hide');
}

/** Tout ce qui dépend de la bibliothèque ou des réglages se redessine. */
function _toutRedessiner() {
    rendreMenu();
    rendreFiche();
    rendreZones();
    if (document.getElementById(ID_FENETRE)) ouvrirFenetre();
}

function ouvrirFiche(cle) {
    _ficheOuverte = cle;
    rendreMenu();
    rendreFiche();
}

function choisirFiche(el) {
    ouvrirFiche(el && el.value);
}

function fermerFiche() {
    _ficheOuverte = null;
    rendreMenu();
    rendreFiche();
}

function zipDuSkill(cle) {
    var skill = S().trouver(cle, S().lireBibliotheque());
    return skill ? S().telechargerZip(skill) : Promise.resolve(false);
}

function copierLeSkill(cle) {
    var skill = S().trouver(cle, S().lireBibliotheque());
    return skill ? S().copierTexte(skill) : Promise.resolve(false);
}

/* ===============================
   LES RÉGLAGES : LA CASE ET L'ÉTOILE
   =============================== */

function basculerOffre(cle, el) {
    var offert = !!(el && el.checked);
    return S().modifierReglages(function(r) { return S().reglerOffre(r, cle, offert); }, MOTS.offrir)
        .then(_toutRedessiner);
}

function mettreParDefaut(cle) {
    var skill = S().trouver(cle, S().lireBibliotheque());
    if (!skill || !S().estOffert(cle, S().lireReglages())) return Promise.resolve();
    return S().modifierReglages(function(r) { return S().reglerParDefaut(r, skill.section, cle); }, MOTS.parDefaut)
        .then(function() {
            delete _choixSection[skill.section];
            _toutRedessiner();
        });
}

/* ===============================
   UNE COPIE OU UN SKILL REÇU : SA SECTION, SON TEXTE
   =============================== */

function changerSection(cle, el) {
    var section = el && el.value;
    if (!S().section(section)) return Promise.resolve();
    return S().modifierBibliotheque(function(liste) {
        var trouve = false;
        liste = liste.map(function(s) {
            if (!s || s.id !== cle) return s;
            trouve = true;
            return Object.assign({}, s, { section: section, dateModification: new Date().toISOString() });
        });
        return trouve ? liste : undefined;
    }, MOTS.section).then(_toutRedessiner);
}

/** Le texte d'une copie, au sortir du champ. Un texte qui n'est plus un skill n'est PAS enregistré, et la fiche dit pourquoi. */
function enregistrerTexte(cle, el) {
    var texte = el ? el.value : '';
    var erreur = document.getElementById('erreurTexteSkillIA');
    var v = S().validerTexte(texte);
    if (!v.ok) {
        if (erreur) { erreur.textContent = v.erreur; erreur.hidden = false; }
        return Promise.resolve(false);
    }
    if (erreur) { erreur.textContent = ''; erreur.hidden = true; }
    var propre = S().sansMentions(texte);
    return S().modifierBibliotheque(function(liste) {
        var change = false;
        liste = liste.map(function(s) {
            if (!s || s.id !== cle || s.texte === propre) return s;
            change = true;
            return Object.assign({}, s, { texte: propre, nom: v.nom, description: v.description, dateModification: new Date().toISOString() });
        });
        return change ? liste : undefined;
    }, MOTS.texte).then(function(ecrit) {
        if (ecrit === undefined) return false;
        // Le nom et la description viennent du texte : le menu, l'en-tête de la fiche et les zones suivent.
        // La fiche n'est pas redessinée d'un bloc : le champ garde le curseur de qui écrit encore.
        rendreMenu();
        rendreZones();
        var skill = S().trouver(cle, S().lireBibliotheque());
        var nom = document.querySelector('#ficheSkillIA .fiche-skill-ia-nom');
        if (skill && nom) nom.textContent = skill.nom;
        if (document.getElementById(ID_FENETRE)) ouvrirFenetre();
        return true;
    });
}

/* ===============================
   LA FENÊTRE « BIBLIOTHÈQUE IA »
   =============================== */

/** L'aperçu d'une rangée : à quoi sert le skill, puis les trois lignes de sa section. En paragraphes : la table des
 *  aperçus du cadre commun est faite pour des valeurs courtes (points, pourcentages), pas pour des phrases. */
function _apercu(skill) {
    var section = S().section(skill.section);
    var paragraphes = [skill.description];
    if (section) {
        paragraphes.push(MOTS.recoit + ' : ' + section.recoit, MOTS.remet + ' : ' + section.remet, MOTS.importe + ' : ' + section.importe);
    }
    return { paragraphes: paragraphes };
}

function _ligneRangee(skill, bibliotheque, reglages) {
    var parts = [];
    if (!skill.fourni) parts.push(_origine(skill));
    var version = S().versionDuTexte(skill.texte);
    if (version) parts.push(MOTS.version + ' ' + version);
    if (skill.aLEssai) parts.push(MOTS.aLEssai);
    if (S().section(skill.section).sansZone) return parts.join(' · ');
    var offert = S().estOffert(skill.cle, reglages);
    parts.push(offert ? MOTS.ligneOffert : MOTS.ligneNonOffert);
    if (offert && S().parDefaut(skill.section, bibliotheque, reglages) === skill.cle) parts.push(MOTS.parDefaut);
    return parts.join(' · ');
}

function ouvrirFenetre() {
    // Le compteur de pages : une ouverture, pas chaque fois que la fenêtre se redessine.
    window.MesureUsage?.fenetreOuverteSi(!document.getElementById(ID_FENETRE), 'bibliotheque-ia');
    var bibliotheque = S().lireBibliotheque();
    var reglages = S().lireReglages();
    var liste = S().catalogue(bibliotheque);

    var rangeesFournis = liste.filter(function(s) { return s.fourni; }).map(function(s) {
        return {
            id: s.cle, nom: s.nom, groupe: _nomSection(s.section),
            ligne: _ligneRangee(s, bibliotheque, reglages),
            apercu: _apercu(s),
            passage: { label: MOTS.garderCopie, action: 'BibliothequeIA.garderCopie', param: s.cle, sens: 'versBibliotheque' },
            menu: [{ label: MOTS.exporter, action: 'BibliothequeIA.zipDuSkill', param: s.cle }]
        };
    });
    var rangeesTiens = liste.filter(function(s) { return !s.fourni; }).map(function(s) {
        return {
            id: s.cle, nom: s.nom, groupe: _nomSection(s.section),
            ligne: _ligneRangee(s, bibliotheque, reglages),
            apercu: _apercu(s),
            menu: [
                { label: MOTS.exporter, action: 'BibliothequeIA.zipDuSkill', param: s.cle },
                { separateur: true },
                { label: MOTS.retirer, action: 'BibliothequeIA.retirer', param: s.cle, classe: 'btn-supprimer' }
            ]
        };
    });

    window.BibliothequeUI.creerFenetreDeuxColonnes({
        modalId: ID_FENETRE,
        titre: MOTS.titreFenetre,
        menuFichiers: [
            { label: MOTS.importer, action: 'BibliothequeIA.ouvrirImport' },
            { note: MOTS.noteFichiers }
        ],
        champsFichier: [{ id: ID_CHAMP_IMPORT, accept: '.zip,.md', onChange: 'BibliothequeIA.fichierChoisi' }],
        // La colonne de gauche du cadre commun (« Dans ce trimestre » ailleurs) : un skill ne dépend pas d'un trimestre.
        trimestre: {
            titre: MOTS.fournis,
            phrase: MOTS.phraseFournis,
            idListe: 'listeSkillsIAFournis',
            rangees: rangeesFournis
        },
        bibliotheque: {
            titre: MOTS.tiens,
            phrase: MOTS.phraseTiens,
            idListe: 'listeSkillsIATiens',
            rangees: rangeesTiens,
            vide: MOTS.videTiens
        }
    });
}

function garderCopie(cle) {
    var copie = null;
    return S().modifierBibliotheque(function(liste) {
        var source = S().trouver(cle, liste);
        if (!source) return undefined;
        copie = S().creerCopie(source, liste);
        liste.push(copie);
        return liste;
    }, MOTS.garderCopie).then(function() {
        _toutRedessiner();
        return copie;
    });
}

function retirer(cle) {
    var skill = S().trouver(cle, S().lireBibliotheque());
    if (!skill || skill.fourni) return Promise.resolve(false);
    if (!window.confirm(MOTS.retirerQuestion(skill.nom))) return Promise.resolve(false);
    return S().modifierBibliotheque(function(liste) {
        var reste = liste.filter(function(s) { return !s || s.id !== cle; });
        return reste.length === liste.length ? undefined : reste;
    }, MOTS.retirer).then(function() {
        var r = S().lireReglages();
        var nomme = r.nonOfferts[cle] === true || Object.keys(r.parDefaut).some(function(s) { return r.parDefaut[s] === cle; });
        return nomme ? S().modifierReglages(function(lus) { return S().oublier(lus, cle); }, MOTS.retirer) : null;
    }).then(function() {
        if (_ficheOuverte === cle) _ficheOuverte = null;
        _toutRedessiner();
        return true;
    });
}

/* ===============================
   IMPORTER UN SKILL REÇU : LE LIRE EN ENTIER, PUIS L'ACCEPTER
   =============================== */

function ouvrirImport() {
    var champ = document.getElementById(ID_CHAMP_IMPORT);
    if (champ) { champ.value = ''; champ.click(); }
}

function fichierChoisi(el) {
    var fichier = el && el.files && el.files[0];
    if (!fichier) return Promise.resolve(false);
    return S().lireFichier(fichier).then(function(lu) {
        if (el) el.value = '';
        if (!lu.ok) {
            if (window.notifications) window.notifications.erreur(lu.erreur);
            return false;
        }
        _montrerApercu(lu);
        return true;
    });
}

function _montrerApercu(lu) {
    annulerImport();
    _enAttente = lu;
    var options = '<option value=""' + (lu.section ? '' : ' selected') + ' disabled>' + esc(MOTS.apercuChoisir) + '</option>' +
        S().SECTIONS.map(function(s) {
            return '<option value="' + esc(s.cle) + '"' + (s.cle === lu.section ? ' selected' : '') + '>' + esc(s.nom) + '</option>';
        }).join('');
    document.body.insertAdjacentHTML('beforeend',
        '<div id="' + ID_APERCU + '" class="modal-js-overlay apercu-skill-ia-voile">' +
            '<section class="modal-js-contenu apercu-skill-ia" role="dialog" aria-modal="true" aria-labelledby="' + ID_APERCU + '-titre" tabindex="-1">' +
                '<h2 id="' + ID_APERCU + '-titre" class="apercu-skill-ia-titre">' + esc(MOTS.apercuTitre) + '</h2>' +
                '<p class="apercu-skill-ia-phrase">' + esc(MOTS.apercuPhrase) + '</p>' +
                '<dl class="fiche-skill-ia-lignes">' +
                    _ligne('Nom', esc(lu.nom)) +
                    _ligne(MOTS.sert, esc(lu.description)) +
                    (lu.origine ? _ligne(MOTS.modifieDe.replace(/\s*:\s*$/, ''), esc(lu.origine)) : '') +
                '</dl>' +
                '<pre id="' + ID_APERCU + '-texte" class="fiche-skill-ia-texte apercu-skill-ia-texte" tabindex="0"></pre>' +
                '<div class="apercu-skill-ia-pied">' +
                    '<label for="' + ID_APERCU + '-section">' + esc(MOTS.apercuSection) + '</label>' +
                    '<select id="' + ID_APERCU + '-section" class="controle-form" data-on-change="BibliothequeIA.sectionChoisie">' + options + '</select>' +
                    '<span class="apercu-skill-ia-boutons">' +
                        '<button type="button" class="btn btn-annuler" data-action="BibliothequeIA.annulerImport">' + esc(MOTS.annuler) + '</button>' +
                        '<button type="button" id="' + ID_APERCU + '-accepter" class="btn btn-confirmer" data-action="BibliothequeIA.accepterImport"' +
                            (lu.section ? '' : ' disabled') + '>' + esc(MOTS.accepter) + '</button>' +
                    '</span>' +
                '</div>' +
            '</section>' +
        '</div>');
    document.getElementById(ID_APERCU + '-texte').textContent = lu.texte;
    var fenetre = document.querySelector('#' + ID_APERCU + ' .apercu-skill-ia');
    if (fenetre && typeof fenetre.focus === 'function') fenetre.focus({ preventScroll: true });
}

/** « Accepter » ne s'offre qu'une fois la section choisie. */
function sectionChoisie(el) {
    var bouton = document.getElementById(ID_APERCU + '-accepter');
    if (bouton) bouton.disabled = !S().section(el && el.value);
}

function annulerImport() {
    _enAttente = null;
    var apercu = document.getElementById(ID_APERCU);
    if (apercu) apercu.remove();
}

function accepterImport() {
    var lu = _enAttente;
    var menu = document.getElementById(ID_APERCU + '-section');
    var section = menu && menu.value;
    if (!lu || !S().section(section)) return Promise.resolve(null);
    var recu = S().creerRecu(lu, section);
    return S().modifierBibliotheque(function(liste) {
        liste.push(recu);
        return liste;
    }, MOTS.importer).then(function() {
        annulerImport();
        _toutRedessiner();
        return recu;
    });
}

/* ===============================
   AU CHARGEMENT
   =============================== */

function _initialiser() {
    rendreMenu();
    rendreFiche();
    rendreZones();
}

if (typeof document !== 'undefined') {
    // Les scripts sont au pied de la page : les emplacements existent. Une fois la base prête (`auDbPret`, #414), la bibliothèque
    // (qui peut vivre dans IndexedDB seulement) est lisible : on redessine. Échap ferme l'aperçu d'un import.
    _initialiser();
    if (typeof window.auDbPret === 'function') window.auDbPret(_initialiser, { once: false });
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && document.getElementById(ID_APERCU)) {
            e.preventDefault();
            e.stopImmediatePropagation();
            annulerImport();
        }
    }, true);
}

window.BibliothequeIA = {
    MOTS: MOTS,
    zoneHTML: zoneHTML,
    rendreZones: rendreZones,
    choisirDansSection: choisirDansSection,
    zipDeLaSection: zipDeLaSection,
    copierDeLaSection: copierDeLaSection,
    rendreMenu: rendreMenu,
    rendreFiche: rendreFiche,
    ouvrirFiche: ouvrirFiche,
    choisirFiche: choisirFiche,
    fermerFiche: fermerFiche,
    zipDuSkill: zipDuSkill,
    copierLeSkill: copierLeSkill,
    basculerOffre: basculerOffre,
    mettreParDefaut: mettreParDefaut,
    changerSection: changerSection,
    enregistrerTexte: enregistrerTexte,
    ouvrirFenetre: ouvrirFenetre,
    garderCopie: garderCopie,
    retirer: retirer,
    ouvrirImport: ouvrirImport,
    fichierChoisi: fichierChoisi,
    sectionChoisie: sectionChoisie,
    annulerImport: annulerImport,
    accepterImport: accepterImport
};

})();
