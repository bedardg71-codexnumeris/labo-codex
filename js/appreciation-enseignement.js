/* ===============================
   MODULE: APPRÉCIATION DE L'ENSEIGNEMENT — LECTURE ET RANGEMENT
   Portrait de fin de trimestre, lot 1 (24 déc. 2026).

   Lit le fichier d'appréciation de l'enseignement remis par l'établissement (CSV), SANS modèle
   d'établissement : les questions, les sections et les valeurs viennent du fichier ; ce module
   PROPOSE une lecture, l'écran (appreciation-enseignement-ecran.js) la fait confirmer ou corriger.

   PROPRIÉTAIRE (SSOT, docs/DATA-OWNERSHIP.md) de la famille de clés
       <trim>_appreciationEnseignement_gc_<groupeCoursId>
   Une clé par groupe-cours. Ce qui y entre est AGRÉGÉ : des comptes par question et les
   commentaires gardés à la relecture. Aucune ligne du fichier, aucun numéro de bulletin, aucun
   DA. La forme est décrite à `construireEnregistrement`.

   Les résultats du questionnaire maison (`resultatsBilan`, bilan-reflexif-csv.js) ne sont ni lus
   ni écrits ici : ils restent où ils sont.

   Dépendances (à l'appel, jamais au chargement) : db, window.cle, window.refuserSiTrimestreClos,
   window.annoncerEcritureUsager, BilanReflexifCSV (parserCSV, detecterSeparateur, normaliserTexte).

   Pures éprouvées par tests/unit/appreciation-enseignement.test.js.
   =============================== */

(function () {
'use strict';

const NOM_CLE = 'appreciationEnseignement';
const SUFFIXE_GC = '_gc_';
const VERSION = 1;

// Le sens d'une valeur de réponse. `na` et `aucune` sortent des pourcentages.
const SENS = ['accord', 'neutre', 'desaccord', 'na', 'aucune'];
const ROLES = ['question', 'commentaires', 'ignoree'];

// Une question fermée : peu de valeurs différentes, toutes courtes.
const MAX_VALEURS_FERMEES = 8;
const MAX_LONGUEUR_VALEUR_FERMEE = 40;

// Le passage masqué d'un commentaire, tel qu'il est gardé.
const MARQUE_MASQUE = '[\u2026]';

/* ===============================
   1. DÉCODAGE DU FICHIER
   =============================== */

/**
 * Les octets du fichier → son texte. UTF-8 d'abord, en mode strict : un fichier Windows-1252
 * (l'export courant d'un tableur) y échoue à la première lettre accentuée, et il est relu en
 * Windows-1252. Rend `null` pour un fichier qui n'est pas du texte (octet nul).
 * @param {Uint8Array} octets
 * @returns {{texte: string, encodage: string}|null}
 */
function decoderOctets(octets) {
    if (!octets || !octets.length) return { texte: '', encodage: 'utf-8' };
    for (let i = 0; i < octets.length && i < 4096; i++) {
        if (octets[i] === 0) return null;
    }
    let texte;
    let encodage = 'utf-8';
    try {
        texte = new TextDecoder('utf-8', { fatal: true }).decode(octets);
    } catch (e) {
        texte = new TextDecoder('windows-1252').decode(octets);
        encodage = 'windows-1252';
    }
    if (texte.charCodeAt(0) === 0xFEFF) texte = texte.substring(1);
    return { texte: texte, encodage: encodage };
}

/** Le texte du fichier → `{ entetes, lignes }`, ou `null` s'il n'a pas une ligne de titres et une réponse. */
function lireTableau(texte) {
    const sep = BilanReflexifCSV.detecterSeparateur(texte);
    const tout = BilanReflexifCSV.parserCSV(texte, sep);
    if (tout.length < 2) return null;
    return { entetes: tout[0], lignes: tout.slice(1) };
}

/* ===============================
   2. LECTURE DES TITRES DE COLONNES
   =============================== */

function _norm(texte) {
    return BilanReflexifCSV.normaliserTexte(texte);
}

/**
 * Un titre de colonne → son numéro, son étiquette et son texte.
 *   « Question 2.1- Choix: Le cours est clair » → { numero: '2.1', etiquette: 'Choix', texte: 'Le cours est clair' }
 *   « Question 5: Commentaires »                 → { numero: '5', etiquette: '', texte: 'Commentaires' }
 * L'étiquette (un seul mot devant deux-points) n'est qu'une CANDIDATE : `analyser` ne la retient
 * que si une autre colonne porte la même question sous une autre étiquette.
 */
function lireEntete(entete) {
    let reste = String(entete || '').trim();
    let numero = '';
    const m = reste.match(/^(?:question|q)?\s*(?:n[o\u00b0]\s*)?(\d+(?:\.\d+)*)\s*[-\u2013\u2014:.)]*\s*(.*)$/i);
    if (m && m[2] !== '') {
        numero = m[1];
        reste = m[2];
    }
    let etiquette = '';
    let texte = reste;
    const e = reste.match(/^([^\s:]{1,20})\s*:\s*(\S.*)$/);
    if (e) {
        etiquette = e[1];
        texte = e[2];
    }
    return { numero: numero, etiquette: etiquette, texte: texte.trim(), brut: reste };
}

function _aDesLettres(texte) {
    return /[A-Za-z\u00c0-\u024f]/.test(texte);
}

/** Le profil des réponses d'une colonne : combien, lesquelles, fermée ou ouverte. */
function _profilColonne(index, lignes) {
    const comptes = {};
    const ordre = [];
    let nb = 0;
    let longue = false;
    for (let r = 0; r < lignes.length; r++) {
        const v = String(lignes[r][index] === undefined ? '' : lignes[r][index]).trim();
        if (!v) continue;
        nb++;
        if (v.length > MAX_LONGUEUR_VALEUR_FERMEE) longue = true;
        if (!Object.prototype.hasOwnProperty.call(comptes, v)) { comptes[v] = 0; ordre.push(v); }
        comptes[v]++;
    }
    const toutesNumeriques = ordre.length > 0 && ordre.every((v) => /^-?\d+([.,]\d+)?$/.test(v));
    return {
        nbRemplies: nb,
        valeurs: ordre,
        comptes: comptes,
        fermee: nb > 0 && !longue && ordre.length <= MAX_VALEURS_FERMEES,
        toutesDifferentes: nb >= 3 && ordre.length === nb,
        toutesNumeriques: toutesNumeriques
    };
}

function _estIdentifiant(lu, profil) {
    const titre = lu.brut;
    if (BilanReflexifCSV.estColonneIgnoree(titre)) return true;
    if (/bulletin|r[\u00e9e]pondant|identifiant/i.test(titre) && !lu.numero) return true;
    // Sans numéro de question, des nombres tous différents : un numéro de ligne, pas une réponse.
    return !lu.numero && profil.toutesNumeriques && profil.toutesDifferentes;
}

function _valeurEtiquetteDeValeur(etiquette) {
    return /^(valeur|value|score|cote|points?)$/i.test(etiquette);
}

/**
 * La lecture PROPOSÉE d'un fichier. Rien n'est écrit.
 *
 * @param {string[]} entetes
 * @param {string[][]} lignes
 * @param {object|null} [memoire] - les choix d'un import précédent (`forme` d'un enregistrement)
 * @returns {object} lecture : { nbBulletins, etiquettes, etiquetteRetenue, items, sections, echelle }
 *   item : { cle, numero, texte, texteDuFichier, section, colonnes: {[etiquette]: index}, role, repris }
 */
function analyser(entetes, lignes, memoire) {
    const lus = entetes.map(lireEntete);
    const profils = entetes.map((_, i) => _profilColonne(i, lignes));

    // 1. Quelles étiquettes distinguent deux colonnes d'une même question ?
    const groupes = {};
    lus.forEach((lu, i) => {
        if (!lu.etiquette) return;
        const k = lu.numero + '|' + _norm(lu.texte);
        if (!groupes[k]) groupes[k] = [];
        groupes[k].push(i);
    });
    const jumelees = {};
    Object.keys(groupes).forEach((k) => {
        const etiquettes = groupes[k].map((i) => lus[i].etiquette);
        const differentes = etiquettes.filter((e, n) => etiquettes.indexOf(e) === n);
        if (groupes[k].length > 1 && differentes.length === groupes[k].length) {
            groupes[k].forEach((i) => { jumelees[i] = k; });
        }
    });

    // 2. Les items : une question (une ou plusieurs colonnes), dans l'ordre du fichier.
    const items = [];
    const parCle = {};
    const etiquettes = [];
    lus.forEach((lu, i) => {
        if (Object.prototype.hasOwnProperty.call(jumelees, i)) {
            const k = jumelees[i];
            if (etiquettes.indexOf(lu.etiquette) === -1) etiquettes.push(lu.etiquette);
            if (!parCle[k]) {
                parCle[k] = { cle: k, numero: lu.numero, texteDuFichier: lu.texte, colonnes: {} };
                items.push(parCle[k]);
            }
            parCle[k].colonnes[lu.etiquette] = i;
        } else {
            // Colonne seule : l'étiquette candidate fait partie du texte.
            items.push({ cle: lu.numero + '|' + _norm(lu.brut) + '|' + i, cleMemoire: lu.numero + '|' + _norm(lu.brut),
                numero: lu.numero, texteDuFichier: lu.brut, colonnes: { '': i } });
        }
    });

    // 3. La colonne retenue quand une question en a plusieurs.
    let etiquetteRetenue = '';
    if (etiquettes.length) {
        const deMemoire = memoire && etiquettes.indexOf(memoire.etiquetteRetenue) !== -1 ? memoire.etiquetteRetenue : null;
        etiquetteRetenue = deMemoire || etiquettes.filter(_valeurEtiquetteDeValeur)[0] || etiquettes[etiquettes.length - 1];
    }

    // 4. Le rôle, le texte et la section de chaque item.
    const souvenirs = (memoire && memoire.colonnes) || {};
    const titresRetenus = (memoire && memoire.sections) || {};
    const sections = [];
    const sectionVue = {};
    items.forEach((item) => {
        const index = indexRetenu(item, etiquetteRetenue);
        const profil = profils[index];
        const lu = lus[index];
        const souvenir = souvenirs[item.cleMemoire || item.cle] || null;
        item.vide = profil.nbRemplies === 0;
        item.texte = item.texteDuFichier;
        item.section = item.numero.indexOf('.') !== -1 ? item.numero.split('.')[0] : '';
        item.role = _roleDeLaColonne(lu, profil, Object.keys(item.colonnes).length === 1);
        item.repris = !item.vide && _reprendreSouvenir(item, souvenir);
        if (!sectionVue[item.section]) {
            sectionVue[item.section] = true;
            sections.push({ id: item.section, titre: typeof titresRetenus[item.section] === 'string' ? titresRetenus[item.section] : '' });
        }
    });

    const lecture = {
        nbBulletins: lignes.length,
        etiquettes: etiquettes,
        etiquetteRetenue: etiquetteRetenue,
        items: items,
        sections: sections,
        echelle: []
    };
    lecture.echelle = proposerEchelle(lecture, lignes, memoire);
    return lecture;
}

/** Le rôle PROPOSÉ d'une colonne, d'après ses réponses. */
function _roleDeLaColonne(lu, profil, colonneSeule) {
    if (profil.nbRemplies === 0) return 'ignoree';
    if (colonneSeule && _estIdentifiant(lu, profil)) return 'ignoree';
    if (profil.fermee) return 'question';
    return profil.valeurs.some(_aDesLettres) ? 'commentaires' : 'ignoree';
}

/** Les choix d'un import précédent pour cette colonne passent devant la proposition. Rend vrai s'il y en avait. */
function _reprendreSouvenir(item, souvenir) {
    if (!souvenir) return false;
    if (ROLES.indexOf(souvenir.role) !== -1) item.role = souvenir.role;
    if (typeof souvenir.texte === 'string' && souvenir.texte.trim()) item.texte = souvenir.texte;
    if (typeof souvenir.section === 'string') item.section = souvenir.section;
    return true;
}

/** La colonne lue pour un item : celle de l'étiquette retenue, sinon sa seule colonne. */
function indexRetenu(item, etiquetteRetenue) {
    if (Object.prototype.hasOwnProperty.call(item.colonnes, etiquetteRetenue)) return item.colonnes[etiquetteRetenue];
    const noms = Object.keys(item.colonnes);
    return item.colonnes[noms[0]];
}

/* ===============================
   3. LE SENS DES RÉPONSES
   =============================== */

function _sensDUnTexte(valeur) {
    const n = _norm(valeur);
    if (/applique pas|non applicable|sans objet|ne sais pas|^n ?a$|^s ?o$/.test(n)) return 'na';
    if (/desaccord|pas d'accord|pas du tout|disagree/.test(n)) return 'desaccord';
    if (/neutre|^ni /.test(n)) return 'neutre';
    if (/accord|agree/.test(n)) return 'accord';
    return null;
}

function _nombre(valeur) {
    return parseFloat(String(valeur).replace(',', '.'));
}

/**
 * Des nombres → leur sens, en supposant que le plus grand vaut le plus d'accord. Zéro, à côté de
 * valeurs positives, est lu « ne s'applique pas ». Un nombre impair de valeurs laisse celle du
 * milieu neutre.
 */
function _sensDesNombres(valeurs) {
    const sens = {};
    const positives = valeurs.filter((v) => _nombre(v) > 0).sort((a, b) => _nombre(a) - _nombre(b));
    valeurs.forEach((v) => { if (!(_nombre(v) > 0)) sens[v] = positives.length ? 'na' : 'aucune'; });
    const moitie = Math.floor(positives.length / 2);
    positives.forEach((v, i) => {
        if (i < moitie) sens[v] = 'desaccord';
        else if (positives.length % 2 === 1 && i === moitie) sens[v] = 'neutre';
        else sens[v] = 'accord';
    });
    return sens;
}

/**
 * Quand une question a deux colonnes, la correspondance entre leurs valeurs, lue ligne par ligne :
 * `{ [valeur de `de`]: valeur de `vers` }`. `null` dès qu'une valeur en donne deux.
 */
function _correspondance(lecture, lignes, de, vers) {
    const table = {};
    for (let q = 0; q < lecture.items.length; q++) {
        const item = lecture.items[q];
        if (item.role !== 'question') continue;
        if (!Object.prototype.hasOwnProperty.call(item.colonnes, de) || !Object.prototype.hasOwnProperty.call(item.colonnes, vers)) continue;
        for (let r = 0; r < lignes.length; r++) {
            const a = String(lignes[r][item.colonnes[de]] || '').trim();
            const b = String(lignes[r][item.colonnes[vers]] || '').trim();
            if (!a || !b) continue;
            if (Object.prototype.hasOwnProperty.call(table, a) && table[a] !== b) return null;
            table[a] = b;
        }
    }
    return Object.keys(table).length ? table : null;
}

const LIBELLES_QUATRE = ['Pas du tout d\u2019accord', 'Plut\u00f4t en d\u00e9saccord', 'Plut\u00f4t d\u2019accord', 'Tout \u00e0 fait d\u2019accord'];
const LIBELLE_NA = 'Ne s\u2019applique pas';

/**
 * L'échelle PROPOSÉE pour les questions de la lecture : chaque valeur trouvée dans la colonne
 * retenue, son compte, un libellé et un sens. Les choix d'un import précédent passent d'abord.
 * @returns {Array<{valeur: string, nb: number, libelle: string, sens: string, repris: boolean}>}
 */
function proposerEchelle(lecture, lignes, memoire) {
    const comptes = {};
    const ordre = [];
    lecture.items.forEach((item) => {
        if (item.role !== 'question') return;
        const index = indexRetenu(item, lecture.etiquetteRetenue);
        for (let r = 0; r < lignes.length; r++) {
            const v = String(lignes[r][index] === undefined ? '' : lignes[r][index]).trim();
            if (!v) continue;
            if (!Object.prototype.hasOwnProperty.call(comptes, v)) { comptes[v] = 0; ordre.push(v); }
            comptes[v]++;
        }
    });
    if (!ordre.length) return [];

    // Le rang d'une valeur (le plus d'accord d'abord) et son sens, lus sur des nombres quand il y en a.
    let enNombres = ordre.every((v) => !isNaN(_nombre(v)) && !_aDesLettres(v));
    let lues = ordre.slice();
    let traduction = null;
    if (enNombres && lecture.etiquettes.length > 1 && !_valeurEtiquetteDeValeur(lecture.etiquetteRetenue)) {
        // La colonne retenue n'est pas celle des valeurs : son sens se lit à travers l'autre colonne.
        const autre = lecture.etiquettes.filter(_valeurEtiquetteDeValeur)[0];
        const table = autre ? _correspondance(lecture, lignes, lecture.etiquetteRetenue, autre) : null;
        if (table && ordre.every((v) => Object.prototype.hasOwnProperty.call(table, v) && !isNaN(_nombre(table[v])))) {
            traduction = table;
            lues = ordre.map((v) => table[v]);
        }
    }
    const sensNombres = enNombres ? _sensDesNombres(lues) : {};
    const positives = enNombres ? lues.filter((v) => _nombre(v) > 0).sort((a, b) => _nombre(a) - _nombre(b)) : [];

    const retenus = (memoire && memoire.echelle && memoire.echelle[lecture.etiquetteRetenue]) || {};
    const echelle = ordre.map((v, i) => {
        const lue = traduction ? traduction[v] : v;
        let sens;
        let libelle = v;
        let rang;
        if (enNombres) {
            sens = sensNombres[lue];
            rang = -_nombre(lue);
            if (sens === 'na') libelle = LIBELLE_NA;
            else if (positives.length === 4) libelle = LIBELLES_QUATRE[positives.indexOf(lue)];
        } else {
            sens = _sensDUnTexte(v) || 'aucune';
            const cote = BilanReflexifCSV.convertirLikert(v);
            rang = cote ? -cote : i;
        }
        const souvenir = retenus[v];
        const repris = !!(souvenir && SENS.indexOf(souvenir.sens) !== -1);
        if (repris) {
            sens = souvenir.sens;
            if (typeof souvenir.libelle === 'string' && souvenir.libelle.trim()) libelle = souvenir.libelle;
        }
        return { valeur: v, nb: comptes[v], libelle: libelle, sens: sens, repris: repris, _rang: rang };
    });
    echelle.sort((a, b) => (SENS.indexOf(a.sens) - SENS.indexOf(b.sens)) || (a._rang - b._rang));
    echelle.forEach((e) => { delete e._rang; });
    return echelle;
}

/* ===============================
   4. LES COMMENTAIRES
   =============================== */

/**
 * La réponse ouverte telle qu'elle est gardée : sans l'apostrophe qu'un tableur pose devant un
 * texte, sans espaces aux bouts. Le reste, mot pour mot.
 */
function nettoyerCommentaire(texte) {
    let t = String(texte === undefined || texte === null ? '' : texte).trim();
    if (t.charAt(0) === '\'') t = t.substring(1).trim();
    return t;
}

/** Une réponse faite seulement de ponctuation (« . », « --- », « … ») n'est pas un commentaire. */
function estCommentaire(texte) {
    return /[\p{L}\p{N}]/u.test(nettoyerCommentaire(texte));
}

/** Les réponses ouvertes des colonnes « commentaires », dans l'ordre du fichier. */
function extraireCommentaires(lecture, lignes) {
    const sortie = [];
    let nbSansMot = 0;
    lecture.items.forEach((item) => {
        if (item.role !== 'commentaires') return;
        const index = indexRetenu(item, lecture.etiquetteRetenue);
        for (let r = 0; r < lignes.length; r++) {
            const brut = String(lignes[r][index] === undefined ? '' : lignes[r][index]).trim();
            if (!brut) continue;
            if (!estCommentaire(brut)) { nbSansMot++; continue; }
            sortie.push({ cleItem: item.cle, texte: nettoyerCommentaire(brut) });
        }
    });
    return { commentaires: sortie, nbSansMot: nbSansMot };
}

/** Un commentaire → ses morceaux, mots et blancs alternés, pour masquer un mot à la fois. */
function decouperEnMots(texte) {
    return String(texte || '').split(/(\s+)/).filter((m) => m !== '');
}

/**
 * Le commentaire gardé : chaque suite de mots masqués devient une seule marque « […] ».
 * @param {string[]} morceaux - `decouperEnMots`
 * @param {Object<number, boolean>} masques - index des morceaux masqués
 */
function appliquerMasques(morceaux, masques) {
    const sortie = [];
    let dansMasque = false;
    for (let i = 0; i < morceaux.length; i++) {
        const blanc = /^\s+$/.test(morceaux[i]);
        if (masques && masques[i]) {
            if (!dansMasque) sortie.push(MARQUE_MASQUE);
            dansMasque = true;
        } else if (blanc && dansMasque) {
            // Un blanc entre deux mots masqués disparaît avec eux ; celui qui suit le dernier reste.
            let suivant = i + 1;
            while (suivant < morceaux.length && /^\s+$/.test(morceaux[suivant])) suivant++;
            if (!(suivant < morceaux.length && masques[suivant])) { sortie.push(morceaux[i]); dansMasque = false; }
        } else {
            sortie.push(morceaux[i]);
            dansMasque = false;
        }
    }
    return sortie.join('').trim();
}

/* ===============================
   5. L'AGRÉGATION ET L'ENREGISTREMENT
   =============================== */

function _sensParValeur(echelle) {
    const table = {};
    echelle.forEach((e) => { table[e.valeur] = e.sens; });
    return table;
}

/** Combien de bulletins ne portent aucune réponse d'accord, de désaccord ou neutre. */
function compterBulletinsSansAvis(lecture, lignes) {
    const sens = _sensParValeur(lecture.echelle);
    const index = lecture.items.filter((i) => i.role === 'question').map((i) => indexRetenu(i, lecture.etiquetteRetenue));
    if (!index.length) return 0;
    let nb = 0;
    for (let r = 0; r < lignes.length; r++) {
        const avis = index.some((c) => {
            const v = String(lignes[r][c] === undefined ? '' : lignes[r][c]).trim();
            return v && ['accord', 'neutre', 'desaccord'].indexOf(sens[v]) !== -1;
        });
        if (!avis) nb++;
    }
    return nb;
}

/**
 * Ce qui est gardé pour un groupe-cours. FORME (version 1) :
 * {
 *   version: 1, groupeCoursId, dateImport (ISO), source (nom du fichier),
 *   nbBulletins, nbBulletinsSansAvis,
 *   echelle:  [{ valeur, libelle, sens }]                     // sens : accord | neutre | desaccord | na | aucune
 *   sections: [{ id, titre, questions: [{ numero, texte, comptes: { [valeur]: nombre }, nbSansReponse }] }],
 *   commentaires: null | { question, textes: [string], nbRecus, nbEcartes },
 *   forme: { etiquetteRetenue, colonnes: { [cle]: { role, texte, section } }, sections: { [id]: titre },
 *            echelle: { [etiquette]: { [valeur]: { libelle, sens } } } }
 * }
 * `forme` porte les choix de l'écran de confirmation, repris pour un fichier de même forme.
 *
 * @param {object} lecture - confirmée
 * @param {string[][]} lignes
 * @param {object} options - { groupeCoursId, source, commentairesGardes: [string], nbCommentairesRecus, date }
 */
function construireEnregistrement(lecture, lignes, options) {
    options = options || {};
    const sections = [];
    const parId = {};
    lecture.sections.forEach((s) => {
        parId[s.id] = { id: s.id, titre: (s.titre || '').trim(), questions: [] };
    });
    lecture.items.forEach((item) => {
        if (item.role !== 'question') return;
        const index = indexRetenu(item, lecture.etiquetteRetenue);
        const comptes = {};
        lecture.echelle.forEach((e) => { comptes[e.valeur] = 0; });
        let vides = 0;
        for (let r = 0; r < lignes.length; r++) {
            const v = String(lignes[r][index] === undefined ? '' : lignes[r][index]).trim();
            if (!v) { vides++; continue; }
            if (Object.prototype.hasOwnProperty.call(comptes, v)) comptes[v]++;
        }
        if (!parId[item.section]) parId[item.section] = { id: item.section, titre: '', questions: [] };
        if (sections.indexOf(parId[item.section]) === -1) sections.push(parId[item.section]);
        parId[item.section].questions.push({ numero: item.numero, texte: (item.texte || '').trim(), comptes: comptes, nbSansReponse: vides });
    });

    const itemsCommentaires = lecture.items.filter((i) => i.role === 'commentaires');
    let commentaires = null;
    if (itemsCommentaires.length) {
        const gardes = (options.commentairesGardes || []).filter((t) => typeof t === 'string' && t.trim());
        const recus = typeof options.nbCommentairesRecus === 'number' ? options.nbCommentairesRecus : gardes.length;
        commentaires = {
            question: itemsCommentaires.map((i) => (i.texte || '').trim()).join(' / '),
            textes: gardes,
            nbRecus: recus,
            nbEcartes: Math.max(0, recus - gardes.length)
        };
    }

    return {
        version: VERSION,
        groupeCoursId: options.groupeCoursId || null,
        dateImport: options.date || new Date().toISOString(),
        source: options.source || '',
        nbBulletins: lignes.length,
        nbBulletinsSansAvis: compterBulletinsSansAvis(lecture, lignes),
        echelle: lecture.echelle.map((e) => ({ valeur: e.valeur, libelle: (e.libelle || '').trim() || e.valeur, sens: e.sens })),
        sections: sections,
        commentaires: commentaires,
        forme: formeDeLaLecture(lecture)
    };
}

/** Les choix de l'écran de confirmation, à reprendre pour un fichier de même forme. */
function formeDeLaLecture(lecture) {
    const colonnes = {};
    lecture.items.forEach((item) => {
        colonnes[item.cleMemoire || item.cle] = { role: item.role, texte: item.texte, section: item.section };
    });
    const titres = {};
    lecture.sections.forEach((s) => { titres[s.id] = s.titre || ''; });
    const valeurs = {};
    lecture.echelle.forEach((e) => { valeurs[e.valeur] = { libelle: e.libelle, sens: e.sens }; });
    const echelle = {};
    echelle[lecture.etiquetteRetenue] = valeurs;
    return { etiquetteRetenue: lecture.etiquetteRetenue, colonnes: colonnes, sections: titres, echelle: echelle };
}

/**
 * Les nombres d'une question, prêts à afficher. Les pourcentages portent sur les réponses
 * d'accord, neutres et de désaccord ; « ne s'applique pas » est compté à part.
 * @returns {{exprimes: number, na: number, sansReponse: number, pourcentAccord: number|null,
 *            parValeur: Array<{valeur, libelle, sens, nb, pourcent}>}}
 */
function chiffresDeLaQuestion(question, echelle) {
    let exprimes = 0;
    let accord = 0;
    let na = 0;
    echelle.forEach((e) => {
        const nb = (question.comptes && question.comptes[e.valeur]) || 0;
        if (e.sens === 'na') na += nb;
        else if (e.sens !== 'aucune') {
            exprimes += nb;
            if (e.sens === 'accord') accord += nb;
        }
    });
    const pct = (nb) => (exprimes > 0 ? Math.round((nb / exprimes) * 100) : null);
    return {
        exprimes: exprimes,
        na: na,
        sansReponse: question.nbSansReponse || 0,
        pourcentAccord: pct(accord),
        parValeur: echelle.filter((e) => e.sens !== 'na' && e.sens !== 'aucune').map((e) => {
            const nb = (question.comptes && question.comptes[e.valeur]) || 0;
            return { valeur: e.valeur, libelle: e.libelle, sens: e.sens, nb: nb, pourcent: pct(nb) };
        })
    };
}

/* L'intensité d'une réponse, lue dans ses mots : « Tout à fait d'accord » avant « Plutôt d'accord ». */
const MOTS_FORTS = /tout \u00e0 fait|tr\u00e8s|fortement|totalement|enti\u00e8rement|compl\u00e8tement|toujours|jamais|pas du tout|aucun|excellent/i;
const MOTS_DOUX = /plut\u00f4t|assez|un peu|partiellement|souvent|parfois|rarement|moyennement/i;

function _intensite(libelle) {
    if (MOTS_FORTS.test(libelle)) return 1;
    return MOTS_DOUX.test(libelle) ? -1 : 0;
}

/**
 * Les réponses qui comptent, de la plus favorable à la moins favorable, avec une nuance pour l'affichage. L'enregistrement
 * garde l'ordre de l'écran de confirmation, qui peut être à l'envers (une échelle où 1 vaut « tout à fait d'accord ») :
 * l'ordre se relit ici sur les nombres, sinon sur les mots, sinon il reste tel quel.
 * @returns {Array<{valeur: string, libelle: string, sens: string, nuance: 'fort'|'moyen'|'doux'|'neutre'}>}
 */
function reponsesOrdonnees(echelle) {
    const comptees = echelle.filter((e) => e.sens === 'accord' || e.sens === 'neutre' || e.sens === 'desaccord');
    const nombres = comptees.length > 0 && comptees.every((e) => !_aDesLettres(e.valeur) && !isNaN(_nombre(e.valeur)));
    const moyenne = (sens) => {
        const l = comptees.filter((e) => e.sens === sens).map((e) => _nombre(e.valeur));
        return l.length ? l.reduce((a, b) => a + b, 0) / l.length : NaN;
    };
    const aLEnvers = nombres && moyenne('accord') < moyenne('desaccord');
    const nuancer = (liste, sens) => liste.map((e, i) => {
        let nuance = 'neutre';
        if (sens !== 'neutre') {
            const dernier = liste.length - 1;
            const pos = sens === 'accord' ? i : dernier - i;
            nuance = pos === 0 ? 'fort' : (pos === dernier ? 'doux' : 'moyen');
        }
        return { valeur: e.valeur, libelle: e.libelle, sens: e.sens, nuance: nuance };
    });
    const rangees = [];
    ['accord', 'neutre', 'desaccord'].forEach((sens) => {
        const liste = comptees.filter((e) => e.sens === sens);
        if (nombres) liste.sort((a, b) => (aLEnvers ? 1 : -1) * (_nombre(a.valeur) - _nombre(b.valeur)));
        else if (sens !== 'neutre') liste.sort((a, b) => (sens === 'accord' ? -1 : 1) * (_intensite(a.libelle) - _intensite(b.libelle)));
        rangees.push.apply(rangees, nuancer(liste, sens));
    });
    return rangees;
}

/**
 * Les questions d'une appréciation, classées selon la part des réponses en accord. À part égale, celle de la réponse la plus
 * favorable départage, puis l'ordre du questionnaire. Une question sans réponse exprimée va à la fin dans les deux sens.
 * @param {Object} enr - l'enregistrement
 * @param {'moins'|'mieux'} ordre - ce qui vient d'abord
 * @param {string[]} [horsClassement] - les identifiants des sections à ne pas classer
 * @returns {{classees: Array<{question, section, chiffres}>, hors: Array<{question, section, chiffres}>}}
 */
function classerQuestions(enr, ordre, horsClassement) {
    const exclues = horsClassement || [];
    const meilleure = (reponsesOrdonnees(enr.echelle)[0] || {}).valeur;
    const classees = [];
    const hors = [];
    enr.sections.forEach((s) => s.questions.forEach((q) => {
        const c = chiffresDeLaQuestion(q, enr.echelle);
        const part = (garder) => c.parValeur.filter(garder).reduce((t, v) => t + v.nb, 0) / c.exprimes;
        (exclues.indexOf(s.id) === -1 ? classees : hors).push({
            question: q, section: s, chiffres: c,
            accord: part((v) => v.sens === 'accord'), haut: part((v) => v.valeur === meilleure)
        });
    }));
    const signe = ordre === 'mieux' ? -1 : 1;
    classees.sort((a, b) => {
        if (!a.chiffres.exprimes || !b.chiffres.exprimes) return (a.chiffres.exprimes ? 0 : 1) - (b.chiffres.exprimes ? 0 : 1);
        return signe * ((a.accord - b.accord) || (a.haut - b.haut));
    });
    const nette = (x) => ({ question: x.question, section: x.section, chiffres: x.chiffres });
    return { classees: classees.map(nette), hors: hors.map(nette) };
}

/** Les textes des questions d'une section, dans une `forme` : deux sections qui les partagent sont la même. */
function _empreinteDeSection(forme, id) {
    const colonnes = (forme && forme.colonnes) || {};
    return Object.keys(colonnes).map((k) => colonnes[k]).filter((c) => c.role === 'question' && c.section === id)
        .map((c) => c.texte).sort().join('\n');
}

/** Les sections laissées hors du classement au dernier import, là où le nouveau fichier pose les mêmes questions. */
function reprendreHorsClassement(forme, memoire) {
    return ((memoire && memoire.horsClassement) || []).filter((id) => {
        const empreinte = _empreinteDeSection(forme, id);
        return empreinte !== '' && empreinte === _empreinteDeSection(memoire, id);
    });
}

/* ===============================
   6. LE RANGEMENT (une clé par groupe-cours)
   =============================== */

/** La clé d'un groupe-cours du trimestre actif ; `null` sans trimestre actif ou sans groupe-cours. */
function cleDuGroupeCours(groupeCoursId) {
    if (!groupeCoursId) return null;
    const base = window.cle(NOM_CLE);
    if (base === NOM_CLE) return null;
    return base + SUFFIXE_GC + groupeCoursId;
}

/**
 * L'appréciation d'un groupe-cours. `trimestreId` (facultatif) : un trimestre NOMMÉ plutôt que le trimestre actif
 * (le portrait de fin de trimestre se produit à « Clore », pour un trimestre qu'on a quitté).
 */
function lire(groupeCoursId, trimestreId) {
    const cleCible = trimestreId
        ? (groupeCoursId ? trimestreId + '_' + NOM_CLE + SUFFIXE_GC + groupeCoursId : null)
        : cleDuGroupeCours(groupeCoursId);
    if (!cleCible) return null;
    const v = db.getSync(cleCible, null);
    return (v && typeof v === 'object' && v.version === VERSION) ? v : null;
}

/**
 * Écrit l'appréciation d'un groupe-cours (elle remplace celle qui s'y trouve).
 * @returns {boolean|null} vrai si écrit ; `null` si le trimestre est clos (le témoin l'a dit) ; faux sinon
 */
function ecrire(groupeCoursId, enregistrement) {
    const cleCible = cleDuGroupeCours(groupeCoursId);
    if (!cleCible || !enregistrement) return false;
    if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cleCible, 'Importer l\u2019appr\u00e9ciation')) return null;
    if (db.setSync(cleCible, enregistrement) === false) return false;
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cleCible);
    return true;
}

/** Range les sections laissées hors du classement (dans `forme`, avec les autres choix). Même retour que `ecrire`. */
function reglerHorsClassement(groupeCoursId, ids) {
    const enr = lire(groupeCoursId);
    if (!enr) return false;
    const forme = Object.assign({}, enr.forme, { horsClassement: ids.slice() });
    return ecrire(groupeCoursId, Object.assign({}, enr, { forme: forme }));
}

/** Retire l'appréciation d'un groupe-cours. Même retour que `ecrire`. */
function retirer(groupeCoursId) {
    const cleCible = cleDuGroupeCours(groupeCoursId);
    if (!cleCible) return false;
    if (window.refuserSiTrimestreClos && window.refuserSiTrimestreClos(cleCible, 'Retirer l\u2019appr\u00e9ciation')) return null;
    db.removeSync(cleCible);
    if (window.annoncerEcritureUsager) window.annoncerEcritureUsager(cleCible);
    return true;
}

/**
 * Les choix du dernier import, tous trimestres confondus : la `forme` de l'enregistrement le plus
 * récent. Seule cette partie d'un autre trimestre est lue ; rien n'y est écrit.
 */
function derniereForme() {
    let meilleure = null;
    const motif = '_' + NOM_CLE + SUFFIXE_GC;
    db.keysSync().forEach((k) => {
        if (k.indexOf(motif) === -1) return;
        const v = db.getSync(k, null);
        if (!v || v.version !== VERSION || !v.forme) return;
        if (!meilleure || String(v.dateImport) > String(meilleure.dateImport)) meilleure = v;
    });
    return meilleure ? meilleure.forme : null;
}

window.AppreciationEnseignement = {
    NOM_CLE: NOM_CLE,
    SUFFIXE_GC: SUFFIXE_GC,
    MARQUE_MASQUE: MARQUE_MASQUE,
    // Lecture
    decoderOctets: decoderOctets,
    lireTableau: lireTableau,
    lireEntete: lireEntete,
    analyser: analyser,
    indexRetenu: indexRetenu,
    proposerEchelle: proposerEchelle,
    // Commentaires
    nettoyerCommentaire: nettoyerCommentaire,
    estCommentaire: estCommentaire,
    extraireCommentaires: extraireCommentaires,
    decouperEnMots: decouperEnMots,
    appliquerMasques: appliquerMasques,
    // Agrégation
    compterBulletinsSansAvis: compterBulletinsSansAvis,
    construireEnregistrement: construireEnregistrement,
    formeDeLaLecture: formeDeLaLecture,
    chiffresDeLaQuestion: chiffresDeLaQuestion,
    reponsesOrdonnees: reponsesOrdonnees,
    classerQuestions: classerQuestions,
    reprendreHorsClassement: reprendreHorsClassement,
    // Rangement
    cleDuGroupeCours: cleDuGroupeCours,
    lire: lire,
    ecrire: ecrire,
    reglerHorsClassement: reglerHorsClassement,
    retirer: retirer,
    derniereForme: derniereForme
};

})();
