/* ===============================
   MODULE : LES SKILLS IA — le modèle de la bibliothèque IA
   Date : 22 décembre 2026 (consigne « bibliothèque IA », 1.284)

   Vocation
     Un skill est un TEXTE (frontmatter YAML `name` + `description`, puis de la prose) que
     l'enseignant·e remet à l'IA de son choix. Aller simple : Luciole remet un texte, rien ne lui
     revient par ce chemin, et aucune IA n'entre dans l'application. Ce module tient :
       - le catalogue : les skills FOURNIS (js/skills/skills-fournis.js, jamais écrits dans le
         stockage) et ceux de la bibliothèque de l'enseignant·e (copies et skills reçus) ;
       - les réglages : la case « Offrir dans la section » et l'étoile « Par défaut » ;
       - la lecture d'un fichier reçu (.zip de Claude ou .md), avec ses refus ;
       - les deux gestes de remise : le .zip pour Claude, le texte au presse-papier.
     Il ne dessine rien : les écrans sont dans js/skills/bibliotheque-ia.js.

   Le stockage (deux clés GLOBALES, hors trimestre, qui voyagent dans le codex ; docs/DATA-OWNERSHIP.md)
     - `bibliothequeSkillsIA` : [{ id, nom, description, section, texte, origine: 'copie'|'recu',
         modifieAPartirDe?, dateAjout, dateModification? }]
     - `reglagesSkillsIA` : { nonOfferts: { <clé>: true }, parDefaut: { <section>: <clé> } }
     La CLÉ d'un skill fourni est son nom (minuscules et traits d'union) ; celle d'un skill de la
     bibliothèque est son `id` (« SKILL_… ») : les deux ne se croisent pas. Les réglages se rangent
     à part, par clé : un skill fourni reçoit l'étoile ou perd sa case sans être copié.

   Ce qui voyage dans un fichier échangé
     Le texte, et deux mentions rangées sous `metadata:` dans son frontmatter (la seule place
     qu'un frontmatter de skill laisse à des champs libres) : `luciole-section` et
     `luciole-origine` (« Modifié à partir de »). Luciole les retire du texte à l'import et les
     remet à l'export ; le texte d'un skill FOURNI part tel quel, octet pour octet.

   Sécurité
     Un skill reçu est du texte seulement : tout autre fichier d'un .zip fait refuser l'import
     (« texte seulement, sans script », 13 nov. 2026). Le .zip passe par `validerZipSecurite`
     (règle 3). Ce module ne rend aucun HTML.

   Dépendances : skills-fournis.js ; JSZip, fichier-sortant.js, utils-notifications.js et
   import-export.js (validerZipSecurite), lus au geste ; db et modes.js (modifierEtAnnoncer).

   API : window.SkillsIA
   =============================== */

(function() {
'use strict';

var CLE_BIBLIOTHEQUE = 'bibliothequeSkillsIA';
var CLE_REGLAGES = 'reglagesSkillsIA';
/** Plafond d'un texte de skill, à l'import comme à l'enregistrement d'une copie (consigne : 200 Ko). */
var TAILLE_MAX = 200 * 1024;
var NOM_VALIDE = /^[a-z0-9][a-z0-9-]{0,63}$/;

/* Les sections de la chaîne, dans son ordre. `titre` et `phrase` : la zone « … avec une IA » de la
   section. Pratique : mots validés par Grégoire (21 déc. 2026, 14 h 08). Les trois autres, et les lignes
   `recoit` / `remet` / `importe` de la fiche : mots PROPOSÉS (rapport du 22 déc. 2026). */
var SECTIONS = [
    {
        cle: 'pratique', nom: 'Pratique',
        titre: 'Préparer ta pratique avec une IA',
        phrase: 'Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à fixer tes cibles, tes critères et ta famille de pratiques. Il ne contient aucune de tes données. L\'assistant de pratique prend ensuite le relais pour les réglages.',
        recoit: 'Rien : c\'est le premier maillon de la chaîne.',
        remet: 'Le résumé de ta pratique : tes cibles, tes critères, ton échelle et ta famille de pratiques.',
        importe: 'À l\'accueil, dans « Construire une note », à l\'étape de la pratique : « Remplir ma pratique avec un résumé ».'
    },
    {
        cle: 'echelle', nom: 'Échelle',
        titre: 'Préparer ton échelle avec une IA',
        phrase: 'Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à décrire tes niveaux, leurs plages et tes seuils. Il ne contient aucune de tes données. Tu importes ensuite le fichier qu\'elle te remet dans la bibliothèque d\'échelles.',
        recoit: 'Le résumé de ta pratique.',
        remet: 'Le résumé de ton échelle et son fichier JSON.',
        importe: 'Conception › Échelles › Consulter la bibliothèque › Importer ou exporter › Importer des échelles.'
    },
    {
        cle: 'grille', nom: 'Grille',
        titre: 'Préparer ta grille avec une IA',
        phrase: 'Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à choisir les critères d\'une production, leur poids et leurs descripteurs. Il ne contient aucune de tes données. Tu importes ensuite le fichier qu\'elle te remet dans la bibliothèque de grilles.',
        recoit: 'Le résumé de ta pratique et celui de ton échelle.',
        remet: 'Le résumé de ta grille et son fichier JSON.',
        importe: 'Conception › Grilles › Consulter la bibliothèque › Importer ou exporter › Importer des grilles.'
    },
    {
        cle: 'cartouche', nom: 'Cartouche',
        titre: 'Préparer ta cartouche avec une IA',
        phrase: 'Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à rédiger un commentaire par critère et par niveau. Il ne contient aucune de tes données. Tu importes ensuite le texte qu\'elle te remet dans une cartouche ouverte.',
        recoit: 'Le résumé de ta grille et celui de ton échelle.',
        remet: 'Un texte, une ligne par critère et par niveau.',
        importe: 'Conception › Cartouches, dans une cartouche ouverte : Importer depuis un fichier texte.'
    },
    // 31 déc. 2026 : hors de la chaîne, offerte par « Planifier un cours » (js/demarche-carte.js). Mots PROPOSÉS. Son skill n'est pas encore fourni.
    {
        cle: 'carte', nom: 'Carte',
        titre: 'Préparer ta carte avec une IA',
        phrase: 'Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à planifier ton cours sur tout le trimestre. Il ne contient aucune de tes données. Tu ajoutes ensuite à Luciole la carte qu\'elle te remet.',
        recoit: 'Ton devis ministériel ou tes cibles, ou la carte que tu as déjà.',
        remet: 'Un fichier JSON et un court résumé.',
        importe: 'Accueil › Planifier un cours, à l\'étape « Ton point de départ ».'
    },
    // 30 déc. 2026 : hors de la chaîne, offerte par « Préparer une production » (js/demarche-production.js) ; 31 déc. : et par Conception › Productions, accueil et fiche. Mots PROPOSÉS.
    {
        cle: 'consignes', nom: 'Consignes',
        titre: 'Préparer tes consignes avec une IA',
        phrase: 'Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à préciser l\'objectif, la tâche et les détails d\'une production. Il ne contient aucune de tes données. Tu colles ensuite le texte qu\'elle te remet dans Luciole.',
        recoit: 'Rien d\'obligatoire : tes consignes actuelles, si tu en as.',
        remet: 'Un texte en trois parties : objectif, tâche et détails.',
        importe: 'Conception › Productions, dans la fiche de la production : « Remplir ma fiche avec un texte ». Aussi dans l\'accueil, à l\'étape « Tes consignes » de « Préparer une production ».'
    },
    // 31 déc. 2026 : hors de la chaîne, et sans import. Aucune page de Luciole n'a de zone pour elle (`sansZone`) : ses skills se
    // prennent dans Conception › Skills IA. Mots PROPOSÉS.
    {
        cle: 'plan-de-cours', nom: 'Plan de cours', sansZone: true,
        titre: 'Vérifier ton plan de cours avec une IA',
        phrase: 'Ce guide t\'accompagne avec l\'IA de ton choix : une question à la fois, elle t\'aide à vérifier si ton plan de cours respecte les textes qui l\'encadrent. Il ne contient aucune de tes données.',
        recoit: 'Ton plan de cours actuel et les textes de ton collège : devis, plan-cadre, politiques d\'évaluation.',
        remet: 'La liste des écarts, puis des corrections si tu en demandes.',
        importe: 'Rien à importer dans Luciole : tu reportes les corrections dans ton plan de cours.'
    }
];

/* Messages. Les quatre premiers : validés par Grégoire le 21 déc. 2026 (14 h 08 et 14 h 33, PR 186).
   Les refus de l'import et de l'enregistrement : PROPOSÉS (rapport du 22 déc. 2026). */
var MOTS = {
    zip: 'Pour Claude (.zip)',
    copie: 'Pour une autre IA (copier le texte)',
    messageZip: 'Fichier téléchargé : importe-le dans tes skills de Claude.',
    messageCopie: 'Texte copié : colle-le au début d\'une conversation avec ton IA.',
    echecZip: 'Le fichier n\'a pas pu être préparé.',
    echecCopie: 'Le texte n\'a pas pu être copié.',
    refus: {
        entete: 'Ce texte n\'est pas un skill : il doit commencer par un en-tête entre deux lignes « --- ».',
        nom: 'L\'en-tête du skill doit donner son nom (« name »).',
        nomForme: 'Le nom du skill (« name ») s\'écrit en minuscules, en chiffres et en traits d\'union, sans espace ni accent.',
        description: 'L\'en-tête du skill doit dire à quoi il sert (« description »).',
        taille: 'Ce skill est trop long : la limite est de 200 Ko.',
        type: 'Ce fichier n\'est pas un skill : choisis un .zip ou un .md.',
        zipIllisible: 'Ce fichier .zip ne s\'ouvre pas.',
        zipSansSkill: 'Ce .zip ne contient pas de fichier SKILL.md.',
        zipAutreFichier: 'Ce .zip contient autre chose qu\'un texte de skill. Luciole n\'accepte que le fichier SKILL.md, sans script ni autre fichier.'
    }
};

function _section(cle) {
    for (var i = 0; i < SECTIONS.length; i++) if (SECTIONS[i].cle === cle) return SECTIONS[i];
    return null;
}

function _fournis() {
    return Array.isArray(window.SkillsFournis) ? window.SkillsFournis : [];
}

/* ===============================
   LE FRONTMATTER
   =============================== */

function _sansGuillemets(v) {
    v = String(v).trim();
    if (v.length >= 2 && ((v[0] === '"' && v[v.length - 1] === '"') || (v[0] === '\'' && v[v.length - 1] === '\''))) {
        v = v.slice(1, -1);
    }
    return v.trim();
}

/**
 * Lit l'en-tête d'un texte de skill. Lecture MINIMALE du YAML : les champs de premier niveau sur une
 * ligne (`name`, `description`), et sous `metadata:` les deux mentions de Luciole. Rien n'est évalué.
 * @returns {{ok: boolean, erreur?: string, nom?, description?, section?, origine?, lignes?, fin?}}
 *   `lignes` : les lignes de l'en-tête (sans les deux « --- ») ; `fin` : l'index de la ligne « --- » fermante
 */
function lireFrontmatter(texte) {
    if (typeof texte !== 'string') return { ok: false, erreur: MOTS.refus.entete };
    var lignes = texte.replace(/^\uFEFF/, '').split(/\r?\n/);
    var fin = _finEntete(lignes);
    if (fin < 0) return { ok: false, erreur: MOTS.refus.entete };
    var lu = _champsEntete(lignes, fin);
    var champs = lu.champs;
    var luciole = lu.luciole;

    if (!champs.name) return { ok: false, erreur: MOTS.refus.nom };
    if (!NOM_VALIDE.test(champs.name)) return { ok: false, erreur: MOTS.refus.nomForme };
    if (!champs.description) return { ok: false, erreur: MOTS.refus.description };
    return {
        ok: true,
        nom: champs.name,
        description: champs.description,
        section: _section(luciole['luciole-section']) ? luciole['luciole-section'] : null,
        origine: NOM_VALIDE.test(luciole['luciole-origine'] || '') ? luciole['luciole-origine'] : null,
        lignes: lignes.slice(1, fin),
        fin: fin
    };
}

/** L'index de la ligne « --- » qui ferme l'en-tête ; -1 si le texte n'en a pas. */
function _finEntete(lignes) {
    if (lignes[0].trim() !== '---') return -1;
    for (var i = 1; i < lignes.length; i++) {
        if (lignes[i].trim() === '---') return i;
    }
    return -1;
}

/** Les champs de premier niveau de l'en-tête (le premier de chaque nom), et les mentions de Luciole sous `metadata:`. */
function _champsEntete(lignes, fin) {
    var champs = {};
    var luciole = {};
    var dansMetadata = false;
    for (var j = 1; j < fin; j++) {
        var m = /^([A-Za-z][\w-]*):(.*)$/.exec(lignes[j]);
        if (m) {
            dansMetadata = m[1] === 'metadata';
            if (!Object.prototype.hasOwnProperty.call(champs, m[1])) champs[m[1]] = _sansGuillemets(m[2]);
            continue;
        }
        var s2 = dansMetadata ? /^\s+(luciole-section|luciole-origine):(.*)$/.exec(lignes[j]) : null;
        if (s2) luciole[s2[1]] = _sansGuillemets(s2[2]);
    }
    return { champs: champs, luciole: luciole };
}

function _octets(texte) {
    return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(texte).length : texte.length;
}

/**
 * La version qu'un texte de skill annonce, par sa ligne « Version 3, 22 déc. 2026 … » ; '' s'il n'en dit rien (un skill reçu).
 * @returns {string} « 3 (22 déc. 2026) », ou « 3 » si la ligne ne porte pas de date
 */
function versionDuTexte(texte) {
    var m = /^Version (\d+)\b(?: \([^)]*\))?(?:, (\d{1,2}(?:er)? [^\s,.()]+\.? \d{4}))?/m.exec(String(texte || ''));
    return m ? m[1] + (m[2] ? ' (' + m[2] + ')' : '') : '';
}

/** Un texte de skill recevable : la taille, puis l'en-tête. Même forme de réponse que `lireFrontmatter`. */
function validerTexte(texte) {
    if (typeof texte === 'string' && _octets(texte) > TAILLE_MAX) return { ok: false, erreur: MOTS.refus.taille };
    return lireFrontmatter(texte);
}

var MENTION = /^\s+luciole-(section|origine):/;

/** Le texte sans les deux mentions de Luciole (et sans un `metadata:` qu'elles laissent vide). */
function sansMentions(texte) {
    var f = lireFrontmatter(texte);
    if (!f.ok) return texte;
    var saut = texte.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    var lignes = texte.split(/\r?\n/);
    var entete = [];
    for (var i = 1; i < f.fin; i++) {
        if (MENTION.test(lignes[i])) continue;
        entete.push(lignes[i]);
    }
    // Un « metadata: » nu que plus aucune ligne indentée ne suit n'a plus rien à dire.
    entete = entete.filter(function(l, i) {
        if (!/^metadata:\s*$/.test(l)) return true;
        return i + 1 < entete.length && /^\s+\S/.test(entete[i + 1]);
    });
    return [lignes[0]].concat(entete, lignes.slice(f.fin)).join(saut);
}

/** Le texte avec ses mentions (`section`, et `origine` s'il y en a une), sous `metadata:`. */
function avecMentions(texte, section, origine) {
    var propre = sansMentions(texte);
    var f = lireFrontmatter(propre);
    if (!f.ok) return propre;
    var saut = propre.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    var lignes = propre.split(/\r?\n/);
    var mentions = [];
    if (_section(section)) mentions.push('  luciole-section: ' + section);
    if (origine && NOM_VALIDE.test(origine)) mentions.push('  luciole-origine: ' + origine);
    if (!mentions.length) return propre;
    var iMeta = -1;
    for (var i = 1; i < f.fin; i++) if (/^metadata:\s*$/.test(lignes[i])) { iMeta = i; break; }
    if (iMeta >= 0) {
        lignes.splice.apply(lignes, [iMeta + 1, 0].concat(mentions));
    } else {
        lignes.splice.apply(lignes, [f.fin, 0, 'metadata:'].concat(mentions));
    }
    return lignes.join(saut);
}

/** Le même texte sous un autre nom : seule la ligne `name:` de l'en-tête change, guillemets gardés. */
function renommer(texte, nom) {
    var f = lireFrontmatter(texte);
    if (!f.ok) return texte;
    var saut = texte.indexOf('\r\n') >= 0 ? '\r\n' : '\n';
    var lignes = texte.split(/\r?\n/);
    for (var i = 1; i < f.fin; i++) {
        var m = /^name:(\s*)(["']?)/.exec(lignes[i]);
        if (m) { lignes[i] = 'name:' + (m[1] || ' ') + m[2] + nom + m[2]; break; }
    }
    return lignes.join(saut);
}

/* ===============================
   LE CATALOGUE ET LES RÉGLAGES (fonctions pures : la bibliothèque et les réglages sont reçus)
   =============================== */

/** Les anciens noms des skills fournis renommés, vers leur nom d'aujourd'hui. */
function _nomsActuels() {
    var noms = {};
    _fournis().forEach(function(f) { (f.anciensNoms || []).forEach(function(n) { noms[n] = f.nom; }); });
    return noms;
}

/** Des réglages lisibles. Ce qui a été réglé sous l'ancien nom d'un skill fourni vaut pour son nom actuel. */
function _reglagesSains(r) {
    r = (r && typeof r === 'object' && !Array.isArray(r)) ? r : {};
    var noms = _nomsActuels();
    var actuel = function(cle) { return noms[cle] || cle; };
    var nonOfferts = {};
    var parDefautLus = {};
    var n = (r.nonOfferts && typeof r.nonOfferts === 'object') ? r.nonOfferts : {};
    var p = (r.parDefaut && typeof r.parDefaut === 'object') ? r.parDefaut : {};
    Object.keys(n).forEach(function(cle) { nonOfferts[actuel(cle)] = n[cle]; });
    Object.keys(p).forEach(function(section) { parDefautLus[section] = actuel(p[section]); });
    return { nonOfferts: nonOfferts, parDefaut: parDefautLus };
}

/**
 * Tous les skills, sous une même forme : les fournis d'abord (ordre de la chaîne), puis ceux de la
 * bibliothèque (ordre de la chaîne, puis d'arrivée).
 * @returns {Array<{cle, nom, description, section, texte, fourni: boolean, aLEssai?: boolean, origine?, modifieAPartirDe?}>}
 */
function catalogue(bibliotheque) {
    var liste = _fournis().map(function(s) {
        var f = lireFrontmatter(s.texte);
        return { cle: s.nom, nom: s.nom, description: f.ok ? f.description : '', section: s.section, texte: s.texte, fourni: true, aLEssai: s.aLEssai === true };
    });
    var siens = (Array.isArray(bibliotheque) ? bibliotheque : []).filter(function(s) {
        return s && typeof s.id === 'string' && typeof s.texte === 'string' && _section(s.section);
    });
    SECTIONS.forEach(function(section) {
        siens.forEach(function(s) {
            if (s.section !== section.cle) return;
            liste.push({
                cle: s.id, nom: s.nom, description: s.description || '', section: s.section, texte: s.texte,
                fourni: false, origine: s.origine === 'copie' ? 'copie' : 'recu', modifieAPartirDe: s.modifieAPartirDe || null
            });
        });
    });
    return liste;
}

function trouver(cle, bibliotheque) {
    var liste = catalogue(bibliotheque);
    for (var i = 0; i < liste.length; i++) if (liste[i].cle === cle) return liste[i];
    return null;
}

function estOffert(cle, reglages) {
    return _reglagesSains(reglages).nonOfferts[cle] !== true;
}

/** Le menu d'une section : ses skills cochés « Offrir dans la section », dans l'ordre du catalogue. */
function offerts(section, bibliotheque, reglages) {
    return catalogue(bibliotheque).filter(function(s) { return s.section === section && estOffert(s.cle, reglages); });
}

/**
 * Le skill présélectionné d'une section : celui qui porte l'étoile s'il est encore offert, sinon le
 * premier offert (un fourni, s'il en reste un). null quand la section n'offre plus rien.
 */
function parDefaut(section, bibliotheque, reglages) {
    var liste = offerts(section, bibliotheque, reglages);
    var etoile = _reglagesSains(reglages).parDefaut[section];
    for (var i = 0; i < liste.length; i++) if (liste[i].cle === etoile) return etoile;
    return liste.length ? liste[0].cle : null;
}

/** Coche ou décoche « Offrir dans la section ». Rend de NOUVEAUX réglages. */
function reglerOffre(reglages, cle, offert) {
    var r = _reglagesSains(reglages);
    var nonOfferts = Object.assign({}, r.nonOfferts);
    if (offert) delete nonOfferts[cle]; else nonOfferts[cle] = true;
    return { nonOfferts: nonOfferts, parDefaut: Object.assign({}, r.parDefaut) };
}

/** Pose l'étoile : UNE par section, la nouvelle remplace l'ancienne. Rend de NOUVEAUX réglages. */
function reglerParDefaut(reglages, section, cle) {
    var r = _reglagesSains(reglages);
    var etoiles = Object.assign({}, r.parDefaut);
    etoiles[section] = cle;
    return { nonOfferts: Object.assign({}, r.nonOfferts), parDefaut: etoiles };
}

/** Les réglages sans rien qui nomme ce skill (il vient d'être retiré de la bibliothèque). */
function oublier(reglages, cle) {
    var r = _reglagesSains(reglages);
    var nonOfferts = Object.assign({}, r.nonOfferts);
    delete nonOfferts[cle];
    var etoiles = {};
    Object.keys(r.parDefaut).forEach(function(s) { if (r.parDefaut[s] !== cle) etoiles[s] = r.parDefaut[s]; });
    return { nonOfferts: nonOfferts, parDefaut: etoiles };
}

function _nomLibre(base, bibliotheque) {
    var pris = {};
    catalogue(bibliotheque).forEach(function(s) { pris[s.nom] = true; });
    var racine = base.slice(0, 54);
    var nom = racine + '-copie';
    for (var n = 2; pris[nom]; n++) nom = racine + '-copie-' + n;
    return nom;
}

function _nouvelId() {
    if (typeof window.genererIdUnique === 'function') return window.genererIdUnique('SKILL_');
    return 'SKILL_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
}

/**
 * La copie d'un skill, à ranger dans la bibliothèque : même texte sous un nom neuf (« …-copie »), pour
 * que l'original et la copie ne se confondent ni dans les menus ni dans les skills de l'IA.
 */
function creerCopie(source, bibliotheque) {
    var nom = _nomLibre(source.nom, bibliotheque);
    return {
        id: _nouvelId(),
        nom: nom,
        description: source.description,
        section: source.section,
        texte: renommer(sansMentions(source.texte), nom),
        origine: 'copie',
        modifieAPartirDe: source.modifieAPartirDe || source.nom,
        dateAjout: new Date().toISOString()
    };
}

/** Un skill reçu et accepté, à ranger dans la bibliothèque. `lu` : ce que `lireFichier` a rendu. */
function creerRecu(lu, section) {
    return {
        id: _nouvelId(),
        nom: lu.nom,
        description: lu.description,
        section: section,
        texte: lu.texte,
        origine: 'recu',
        modifieAPartirDe: lu.origine || null,
        dateAjout: new Date().toISOString()
    };
}

/** Ce qui part dans un fichier : le texte tel quel pour un fourni ; avec ses mentions pour un autre. */
function texteAExporter(skill) {
    if (!skill) return '';
    if (skill.fourni) return skill.texte;
    return avecMentions(skill.texte, skill.section, skill.modifieAPartirDe);
}

/* ===============================
   LIRE UN FICHIER REÇU
   =============================== */

function _lu(texte) {
    var v = validerTexte(texte);
    if (!v.ok) return { ok: false, erreur: v.erreur };
    // La section d'un skill qui porte le nom d'un fourni et ne dit rien est celle de ce fourni.
    var section = v.section;
    if (!section) {
        _fournis().forEach(function(f) { if ([f.nom].concat(f.anciensNoms || []).some(function(n) { return n === v.nom || n === v.origine; })) section = f.section; });
    }
    var propre = sansMentions(texte);
    var p = lireFrontmatter(propre);
    return { ok: true, texte: propre, nom: p.nom, description: p.description, section: section, origine: v.origine };
}

function _lireTexte(fichier) {
    if (typeof fichier.text === 'function') return fichier.text();
    return new Promise(function(resolve, reject) {
        var lecteur = new FileReader();
        lecteur.onload = function() { resolve(String(lecteur.result)); };
        lecteur.onerror = function() { reject(lecteur.error); };
        lecteur.readAsText(fichier);
    });
}

/**
 * Lit un fichier reçu : un .md, ou le .zip d'un skill de Claude (`<dossier>/SKILL.md`). RIEN n'est
 * écrit : l'appelant montre le texte en entier, et l'enseignant·e accepte ou non.
 * @param {File|Blob} fichier - avec son `name`
 * @returns {Promise<{ok, erreur?, texte?, nom?, description?, section?, origine?}>}
 */
function lireFichier(fichier) {
    var nom = String((fichier && fichier.name) || '').toLowerCase();
    if (/\.md$/.test(nom)) {
        if (fichier.size > TAILLE_MAX) return Promise.resolve({ ok: false, erreur: MOTS.refus.taille });
        return _lireTexte(fichier).then(_lu, function() { return { ok: false, erreur: MOTS.refus.type }; });
    }
    if (!/\.zip$/.test(nom)) return Promise.resolve({ ok: false, erreur: MOTS.refus.type });
    if (!window.JSZip) return Promise.resolve({ ok: false, erreur: MOTS.refus.zipIllisible });
    // Un .zip de skill pèse moins que son texte : au-delà de dix fois le plafond, on ne l'ouvre pas.
    if (fichier.size > TAILLE_MAX * 10) return Promise.resolve({ ok: false, erreur: MOTS.refus.taille });

    var octets = typeof fichier.arrayBuffer === 'function' ? fichier.arrayBuffer() : fichier;
    return Promise.resolve(octets).then(function(o) { return window.JSZip.loadAsync(o); }).then(function(zip) {
        var securite = typeof window.validerZipSecurite === 'function' ? window.validerZipSecurite(zip) : { valide: true };
        if (!securite.valide) return { ok: false, erreur: MOTS.refus.zipAutreFichier };
        var fichiers = Object.keys(zip.files).filter(function(n) { return !zip.files[n].dir; });
        var skills = fichiers.filter(function(n) { return /^(?:[^/]+\/)?skill\.md$/i.test(n); });
        if (!skills.length) return { ok: false, erreur: MOTS.refus.zipSansSkill };
        if (fichiers.length !== 1) return { ok: false, erreur: MOTS.refus.zipAutreFichier };
        var entree = zip.files[skills[0]];
        var annoncee = entree._data && entree._data.uncompressedSize;
        if (annoncee && annoncee > TAILLE_MAX) return { ok: false, erreur: MOTS.refus.taille };
        return entree.async('string').then(_lu);
    }, function() {
        return { ok: false, erreur: MOTS.refus.zipIllisible };
    });
}

/* ===============================
   LE STOCKAGE
   =============================== */

function lireBibliotheque() {
    var b = (typeof db !== 'undefined' && db.getSync) ? db.getSync(CLE_BIBLIOTHEQUE, []) : [];
    return Array.isArray(b) ? b : [];
}

function lireReglages() {
    var r = (typeof db !== 'undefined' && db.getSync) ? db.getSync(CLE_REGLAGES, null) : null;
    return _reglagesSains(r);
}

/** Écrit la bibliothèque par le témoin commun (« Enregistré »). `mutateur` reçoit la liste lue à l'instant. */
function modifierBibliotheque(mutateur, geste) {
    return window.modifierEtAnnoncer(CLE_BIBLIOTHEQUE, function(lue) {
        return mutateur(Array.isArray(lue) ? lue.slice() : []);
    }, [], { geste: geste });
}

function modifierReglages(mutateur, geste) {
    return window.modifierEtAnnoncer(CLE_REGLAGES, function(lus) {
        return mutateur(_reglagesSains(lus));
    }, null, { geste: geste });
}

/* ===============================
   LES DEUX GESTES DE REMISE
   =============================== */

function _dire(type, message) {
    if (window.notifications && typeof window.notifications[type] === 'function') {
        window.notifications[type](message);
    }
}

/** Le .zip : un dossier au nom du skill, et dedans SKILL.md. C'est la forme que l'import de skills de Claude demande. */
function construireZip(skill) {
    var zip = new window.JSZip();
    zip.file(skill.nom + '/SKILL.md', texteAExporter(skill));
    return zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
}

/** « Pour Claude (.zip) » et « Exporter (.zip) ». Rend true quand le téléchargement est lancé. */
function telechargerZip(skill) {
    return Promise.resolve()
        .then(function() { return construireZip(skill); })
        .then(function(blob) {
            window.FichierSortant.telecharger(blob, skill.nom + '.zip');
            _dire('succes', MOTS.messageZip);
            return true;
        })
        .catch(function(err) {
            console.error('[SkillsIA] zip :', err);
            _dire('erreur', MOTS.echecZip);
            return false;
        });
}

function _copierParTextarea(texte) {
    var ta = document.createElement('textarea');
    ta.value = texte;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px';
    document.body.appendChild(ta);
    ta.select();
    var fait = false;
    try { fait = document.execCommand('copy'); } catch (e) { fait = false; }
    document.body.removeChild(ta);
    return fait;
}

/**
 * Met un texte au presse-papier : l'API, puis le repli par textarea quand elle manque ou REFUSE (promesse
 * rejetée). Rend une promesse de booléen ; ne dit rien. Sert aussi au prompt du bilan réflexif.
 */
function copierAuPressePapier(texte) {
    var essai;
    try {
        essai = navigator.clipboard.writeText(texte).then(function() { return true; });
    } catch (e) {
        essai = Promise.reject(e);
    }
    return essai.catch(function() { return _copierParTextarea(texte); });
}

/** « Pour une autre IA (copier le texte) ». Rend true quand le texte est au presse-papier. */
function copierTexte(skill) {
    return copierAuPressePapier(texteAExporter(skill)).then(function(fait) {
        _dire(fait ? 'succes' : 'erreur', fait ? MOTS.messageCopie : MOTS.echecCopie);
        return fait;
    });
}

window.SkillsIA = {
    CLE_BIBLIOTHEQUE: CLE_BIBLIOTHEQUE,
    CLE_REGLAGES: CLE_REGLAGES,
    TAILLE_MAX: TAILLE_MAX,
    SECTIONS: SECTIONS,
    MOTS: MOTS,
    section: _section,
    lireFrontmatter: lireFrontmatter,
    versionDuTexte: versionDuTexte,
    validerTexte: validerTexte,
    sansMentions: sansMentions,
    avecMentions: avecMentions,
    renommer: renommer,
    catalogue: catalogue,
    trouver: trouver,
    estOffert: estOffert,
    offerts: offerts,
    parDefaut: parDefaut,
    reglerOffre: reglerOffre,
    reglerParDefaut: reglerParDefaut,
    oublier: oublier,
    creerCopie: creerCopie,
    creerRecu: creerRecu,
    texteAExporter: texteAExporter,
    lireFichier: lireFichier,
    lireBibliotheque: lireBibliotheque,
    lireReglages: lireReglages,
    modifierBibliotheque: modifierBibliotheque,
    modifierReglages: modifierReglages,
    construireZip: construireZip,
    telechargerZip: telechargerZip,
    copierTexte: copierTexte,
    copierAuPressePapier: copierAuPressePapier
};

})();
