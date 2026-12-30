/**
 * L'ONGLET « FORCES ET DÉFIS » DU PROFIL — lot C des traces d'apprentissage, 1.278 (16 déc. 2026)
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-16-traces-lot-C-objet-suivi-1.278.md (§ 3, C2).
 * Décisions de Grégoire : QC2 (le nouveau calcul remplace l'ancien pour tout le monde, avec la mention « à l'essai »),
 * QC4 (tous les critères du cours, par leur nom), QC5 (« sans repère »), QD2 (16 déc., 5 h 45 : trois listes à la place
 * des barres, « Sans repère » replié ; nom, dernier niveau, date, nombre de traces).
 * Mots PROPOSÉS : plans de travail/TEXTES-2026-12-16-traces-lot-C.md (C-T1 à C-T26). Ne pas les reformuler sans Grégoire.
 *
 * CE QUE C'EST. Le rendu de l'objet suivi d'un·e étudiant·e (`lireObjetSuivi`, profil-etudiant-calculs.js) : les critères
 * du cours, ou les cibles en « Par standards ». Il remplace les barres de moyenne par critère de la grille de référence
 * (`_genererBarresSRPNF`, `_genererBlocForcesDefisSRPNF`) et leur message « Configuration requise ». La Progression par
 * critère et le graphique des critères gardent les moyennes.
 *
 * AU-DESSUS DES LISTES (29 déc. 2026) : le graphique polaire (js/profil-graphique-polaire.js), quand il y a de quoi le
 * dessiner. Les listes ne changent pas : elles en sont l'équivalent en mots.
 *
 * PAGES VIDES (30 déc. 2026, lot 1 du dépistage selon la pratique). Une page sans données nomme ce qui la remplirait et ce
 * qu'on y verrait, sans prescrire d'action : ni impératif, ni bouton, ni ton d'alerte (Grégoire, 29 déc.). Les textes sont
 * ici (`MOTS.vide`), lus par cet onglet ET par « Évolution » (`pageVideCriteresHTML`) : un seul endroit.
 *
 * Sécurité : tout texte passe par `echapperHtml` ; aucun handler inline ; aucune couleur en dur (css/traces-apprentissage.css).
 */
(function () {
    'use strict';

    const pluriel = (n, un, plusieurs) => `${n} ${n > 1 ? plusieurs : un}`;

    const MOTS = Object.freeze({
        titreCriteres: 'Forces et défis parmi les critères',
        titreCibles: 'Forces et défis parmi les cibles',
        essai: 'À l’essai',
        regleCriteres: 'Chaque critère est classé par son dernier niveau, lu dans l’échelle de la production : force au seuil de maîtrise ou au-dessus, défi sous le seuil minimal de réussite, en progression entre les deux.',
        regleCibles: 'Chaque cible est classée par son niveau retenu, lu dans l’échelle de la pratique : force au seuil de maîtrise ou au-dessus, défi sous le seuil minimal de réussite, en progression entre les deux.',
        forces: 'Forces',
        progression: 'En progression',
        defis: 'Défis',
        sansRepere: 'Sans repère',
        listeVide: 'Rien ici pour l’instant.',
        colCritere: 'Critère',
        // #1259, lot B (1.287) : mots PROPOSÉS, à valider (rapport du lot B).
        colCritereOuObjectif: 'Critère ou objectif',
        nourri: (nom, niveau) => `${nom} : ${niveau}`,
        nourrisAria: 'Critères qui évaluent cet objectif',
        colCible: 'Cible',
        colDernierNiveau: 'Dernier niveau',
        colNiveauRetenu: 'Niveau retenu',
        colDerniereTrace: 'Dernière trace',
        colTraces: 'Traces',
        colRaison: 'Pourquoi',
        raisons: Object.freeze({
            'aucun-niveau': 'Aucun niveau lu pour l’instant.',
            'echelle-sans-reperes': 'L’échelle n’a pas ses deux seuils (seuil minimal de réussite et seuil de maîtrise).',
            'code-hors-echelle': 'Le niveau inscrit n’existe pas dans l’échelle.',
            'echelle-introuvable': 'L’échelle est introuvable.'
        }),
        horsDepistage: 'non lu par le dépistage : complexité SOLO « Aucun »',
        // Mots VALIDÉS par Grégoire le 29 déc. 2026 (V1, V2, V3, V6 ; V5 retiré au lot 2, #1420 : plans de travail/RAPPORT-2026-12-30-pages-vides-du-profil.md).
        vide: Object.freeze({
            sansObjet: 'Cette page montre où en est l’étudiant·e par critère ou par cible d’apprentissage. Elle se remplit avec des critères repris d’une production à l’autre ou avec des cibles d’apprentissage. Pour l’instant, ses résultats se lisent dans la note du cours.',
            sansCible: 'Cette page montre où en est l’étudiant·e par cible d’apprentissage. Elle se remplit quand la pratique du groupe a des cibles et que des niveaux y sont inscrits.',
            criteresSansCopie: 'Cette page trace les critères des productions évaluées. Elle se remplit avec une première évaluation par critères.'
        }),
        // #1420 (30 déc. 2026) : « Évolution ». P1, P1b et P2 PROPOSÉS à Grégoire (rapport du lot 2).
        evolution: Object.freeze({
            criteres: 'L’évolution se trace à partir de trois évaluations d’un même critère ou objectif.',
            cibles: 'L’évolution se trace à partir de trois niveaux inscrits à une même cible.',
            compte: (nom, nombre) => `${nom}\u00a0: ${nombre} sur 3`,
            legendeCriteres: 'Critères\u00a0:',
            legendeObjectifs: 'Critères et objectifs\u00a0:',
            legendeCibles: 'Cibles\u00a0:'
        }),
        echelleSansSeuils: 'Les niveaux sont inscrits. Avec un seuil minimal de réussite et un seuil de maîtrise dans l’échelle, cette page pourrait les situer.',
        aucuneCopie: 'Aucun niveau lu pour l’instant : le classement viendra avec la première évaluation.',
        traces(t) {
            const morceaux = [];
            if (t.copies) morceaux.push(pluriel(t.copies, 'production', 'productions'));
            if (t.observations) morceaux.push(pluriel(t.observations, 'observation', 'observations'));
            if (t.conversations) morceaux.push(pluriel(t.conversations, 'conversation', 'conversations'));
            return morceaux.length ? morceaux.join(', ') : 'aucune trace';
        }
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));

    /** « 3 décembre 2026 » pour une date 'AAAA-MM-JJ' (la règle du tableau des cibles) ; sinon la date telle quelle. */
    function _dateLisible(iso) {
        if (!iso) return '—';
        const T = window.TableauCibles;
        return (T && typeof T.dateLisible === 'function') ? T.dateLisible(iso) : String(iso);
    }

    /**
     * #1259, étape 4 — sous un objectif, les critères qui l'ont nourri, chacun à son dernier niveau lu. '' sans critère.
     * @param {Array<{nom:string, niveau:{nom:string}}>} criteres - `objet.criteres` d'un objectif (objet-suivi.js)
     */
    function criteresNourrisHTML(criteres) {
        const lus = (Array.isArray(criteres) ? criteres : []).filter(c => c && c.nom);
        if (lus.length === 0) return '';
        return `<ul class="os-nourris" aria-label="${esc(MOTS.nourrisAria)}">`
            + lus.map(c => `<li>${esc(MOTS.nourri(c.nom, (c.niveau && c.niveau.nom) || '—'))}</li>`).join('') + '</ul>';
    }

    function _nomHTML(o) {
        return esc(o.nom) + (o.horsDepistage ? ` <span class="os-hors-depistage">(${esc(MOTS.horsDepistage)})</span>` : '')
            + (o.objectif ? criteresNourrisHTML(o.criteres) : '');
    }

    function _tableauHTML(objets, enCibles, sansRepere) {
        const avecObjectif = !enCibles && objets.some(o => o && o.objectif);
        const entete = `<tr><th scope="col">${esc(enCibles ? MOTS.colCible : (avecObjectif ? MOTS.colCritereOuObjectif : MOTS.colCritere))}</th>`
            + `<th scope="col">${esc(sansRepere ? MOTS.colRaison : (enCibles ? MOTS.colNiveauRetenu : MOTS.colDernierNiveau))}</th>`
            + `<th scope="col">${esc(MOTS.colDerniereTrace)}</th><th scope="col">${esc(MOTS.colTraces)}</th></tr>`;
        const corps = objets.map(o => {
            const niveau = sansRepere
                ? esc(MOTS.raisons[o.raison] || MOTS.raisons['aucun-niveau']) + (o.retenu ? ` <span class="os-niveau-lu">(${esc(o.retenu.nom)})</span>` : '')
                : esc(o.retenu ? o.retenu.nom : '—');
            return `<tr><th scope="row">${_nomHTML(o)}</th><td>${niveau}</td><td>${esc(_dateLisible(o.derniere))}</td><td>${esc(MOTS.traces(o.traces))}</td></tr>`;
        }).join('');
        return `<div class="pc-defilement"><table class="tableau ta-tableau os-tableau"><thead>${entete}</thead><tbody>${corps}</tbody></table></div>`;
    }

    function _listeHTML(etat, titre, objets, enCibles) {
        const contenu = objets.length ? _tableauHTML(objets, enCibles, false) : `<p class="tc-aide">${esc(MOTS.listeVide)}</p>`;
        return `<section class="os-liste os-liste--${etat}"><h4 class="os-titre"><span class="os-pastille" aria-hidden="true"></span>${esc(titre)} `
            + `<span class="os-compte">${objets.length}</span></h4>${contenu}</section>`;
    }

    /** Le texte d'une page sans aucun critère ni aucune cible : le même dans « Évolution » et dans « Forces et défis ». */
    const _sansAucunObjet = (enCibles) => (enCibles ? MOTS.vide.sansCible : MOTS.vide.sansObjet);

    const _pageVideHTML = (texte) => `<div class="os-panneau"><p class="tc-aide" data-page-vide>${esc(texte)}</p></div>`;

    /** Les critères, objectifs ou cibles qui n'ont pas encore trois valeurs, chacun avec son compte (#1420). '' s'il n'y en a pas. */
    function comptesEvolutionHTML(insuffisants) {
        if (insuffisants.length === 0) return '';
        return `<p class="tc-aide os-comptes" data-evolution-comptes>${insuffisants.map(o => esc(MOTS.evolution.compte(o.nom, o.nombre))).join(' · ')}</p>`;
    }

    /**
     * « Évolution » quand rien n'atteint trois valeurs (#1420) : la règle, les comptes et, s'il y en a, les valeurs illisibles.
     * @param {Object} donnees - `obtenirDonneesCriteres(da)`
     * @param {string} illisibles - le message du graphique (#752), ou ''
     */
    function evolutionEnAttenteHTML(donnees, illisibles) {
        return `<div class="os-panneau"><p class="tc-aide" data-page-vide>${esc(donnees.enCibles ? MOTS.evolution.cibles : MOTS.evolution.criteres)}</p>`
            + comptesEvolutionHTML(donnees.insuffisants) + (illisibles ? `<p class="tc-aide">${esc(illisibles)}</p>` : '') + '</div>';
    }

    /** Le mot qui ouvre la légende du graphique, selon ce qu'il trace. */
    function legendeEvolution(donnees) {
        if (donnees.enCibles) return MOTS.evolution.legendeCibles;
        return donnees.avecObjectifs ? MOTS.evolution.legendeObjectifs : MOTS.evolution.legendeCriteres;
    }

    /**
     * L'onglet « Évolution » quand il n'y a rien à lire : aucun objet, ou aucune évaluation par critères.
     * @param {string} da
     * @returns {string}
     */
    function pageVideCriteresHTML(da) {
        const lecture = _lire(da);
        return _pageVideHTML(lecture.objets.length === 0 ? _sansAucunObjet(lecture.mode === 'cibles') : MOTS.vide.criteresSansCopie);
    }

    /** Des niveaux sont lus, et aucun ne se situe parce que l'échelle n'a pas ses deux seuils. */
    function _niveauxSansSeuils(objets) {
        const avecNiveau = objets.filter(o => o.retenu);
        return avecNiveau.length > 0 && avecNiveau.every(o => o.raison === 'echelle-sans-reperes');
    }

    /**
     * Le HTML de l'onglet, à partir d'une lecture de l'objet suivi. Pure (aucune lecture du stockage).
     * @param {{mode:string, objets:Array}} lecture - `lireObjetSuivi(da)`
     * @returns {string}
     */
    function htmlDeLaLecture(lecture) {
        const enCibles = !!lecture && lecture.mode === 'cibles';
        const objets = (lecture && Array.isArray(lecture.objets)) ? lecture.objets : [];
        const titre = `<div class="section-titre os-entete">${esc(enCibles ? MOTS.titreCibles : MOTS.titreCriteres)} <span class="os-essai">${esc(MOTS.essai)}</span></div>`;
        const regle = `<p class="tc-aide os-regle">${esc(enCibles ? MOTS.regleCibles : MOTS.regleCriteres)}</p>`;
        // Sans rien à classer, la règle de classement ne se dit pas.
        if (objets.length === 0) return titre + _pageVideHTML(_sansAucunObjet(enCibles));
        // L'onglet garde la ligne d'un critère « Aucun » (#740) : il classe tout ce qui est lu, le dépistage non.
        const c = window.ObjetSuivi.classer(objets);
        const aucunNiveau = objets.every(o => !o.retenu);
        const replie = c.sansRepere.length
            ? `<details class="os-sans-repere"><summary>${esc(MOTS.sansRepere)} <span class="os-compte">${c.sansRepere.length}</span></summary>${_tableauHTML(c.sansRepere, enCibles, true)}</details>`
            : '';
        return `${titre}<div class="os-panneau">${regle}`
            + (window.ProfilGraphiquePolaire ? window.ProfilGraphiquePolaire.html(lecture) : '')
            + (aucunNiveau ? `<p class="tc-aide">${esc(MOTS.aucuneCopie)}</p>` : '')
            + (_niveauxSansSeuils(objets) ? `<p class="tc-aide" data-sans-seuils>${esc(MOTS.echelleSansSeuils)}</p>` : '')
            + _listeHTML('force', MOTS.forces, c.forces, enCibles)
            + _listeHTML('progression', MOTS.progression, c.progression, enCibles)
            + _listeHTML('defi', MOTS.defis, c.defis, enCibles)
            + replie + '</div>';
    }

    function _lire(da, options) {
        return (typeof window.lireObjetSuivi === 'function' && window.ObjetSuivi) ? window.lireObjetSuivi(da, null, options) : { mode: 'criteres', objets: [] };
    }

    /** L'onglet « Forces et défis » d'un·e étudiant·e. */
    function html(da) {
        return htmlDeLaLecture(_lire(da, { avecPlaces: true }));
    }

    window.ProfilForcesDefis = { MOTS, html, htmlDeLaLecture, criteresNourrisHTML, pageVideCriteresHTML,
        evolutionEnAttenteHTML, comptesEvolutionHTML, legendeEvolution };
})();
