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
        sansCritere: 'Ce cours n’a encore aucun critère : aucune de ses productions n’a de grille.',
        sansCible: 'La pratique de ce groupe n’a encore aucune cible.',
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
        if (objets.length === 0) {
            return `${titre}<div class="os-panneau">${regle}<p class="tc-aide">${esc(enCibles ? MOTS.sansCible : MOTS.sansCritere)}</p></div>`;
        }
        // L'onglet garde la ligne d'un critère « Aucun » (#740) : il classe tout ce qui est lu, le dépistage non.
        const c = window.ObjetSuivi.classer(objets);
        const aucunNiveau = objets.every(o => !o.retenu);
        const replie = c.sansRepere.length
            ? `<details class="os-sans-repere"><summary>${esc(MOTS.sansRepere)} <span class="os-compte">${c.sansRepere.length}</span></summary>${_tableauHTML(c.sansRepere, enCibles, true)}</details>`
            : '';
        return `${titre}<div class="os-panneau">${regle}`
            + (window.ProfilGraphiquePolaire ? window.ProfilGraphiquePolaire.html(lecture) : '')
            + (aucunNiveau ? `<p class="tc-aide">${esc(MOTS.aucuneCopie)}</p>` : '')
            + _listeHTML('force', MOTS.forces, c.forces, enCibles)
            + _listeHTML('progression', MOTS.progression, c.progression, enCibles)
            + _listeHTML('defi', MOTS.defis, c.defis, enCibles)
            + replie + '</div>';
    }

    /** L'onglet « Forces et défis » d'un·e étudiant·e. */
    function html(da) {
        const lecture = (typeof window.lireObjetSuivi === 'function' && window.ObjetSuivi) ? window.lireObjetSuivi(da, null, { avecPlaces: true }) : { mode: 'criteres', objets: [] };
        return htmlDeLaLecture(lecture);
    }

    window.ProfilForcesDefis = { MOTS, html, htmlDeLaLecture, criteresNourrisHTML };
})();
