/**
 * profil-etudiant-diagnostics.js
 *
 * Sous-module extrait de profil-etudiant.js (session B refactor, 18 mai 2026).
 *
 * Périmètre : génération HTML des diagnostics SRPNF / Critères / Générique,
 * onglets de développement (les blocs RLO, retirés au lot A de la 1.275).
 *
 * 3 fonctions, 3 exports window.X (convention systématique session A décision b ; 11 avant le lot A de la 1.275).
 *
 * Appels privés résiduels (helpers, calculs, rapport) résolvent via chaîne de
 * scope global (window.X exposés par les sous-modules chargés AVANT celui-ci).
 *
 * @see SESSION.md — Récap session B
 * @see audit/refactoring-prep/MODULES-MAP.md §2.3
 */
(function () {
    'use strict';

// #824 (11 sept. 2026) — `genererDiagnosticCriteres`, `genererDiagnosticSRPNF` et
// `genererDiagnosticGenerique` vivaient ici (~380 lignes). Aucun appelant — ni statique,
// ni par chaîne, ni par `data-action` : le seul chemin vers `pratique.detecterDefis` depuis
// le profil, jamais emprunté. Le titre « Diagnostic par critère (seuil force : N %) »
// qu'elles rendaient n'a donc jamais été affiché ; le seuil `defiSpecifique` agit par
// `genererSectionPerformance` (couleur des badges forces / défis) et la carte RàI.

/**
 * Génère les barres de progression SRPNF (Forces et défis parmi les critères).
 * Indépendant du portfolio — utilise les moyennes SRPNF de l'étudiant.
 * Depuis la refonte onglets (avril 2026), le graphique critères est rendu
 * séparément dans l'onglet « Critères » ; cette fonction ne l'inclut plus.
 * @param {string} da - Numéro DA
 * @returns {string} - HTML des barres + encadré suivi des fondamentaux
 */
function _genererBarresSRPNF(da) {

    // ⮕ #575 (lot 4 du plan SOLO, rapport §3 n° 5) — LA CINQUIÈME TABLE IDME A
    // ÉTÉ RETIRÉE D'ICI, ET L'ÉCHELLE N'EST PLUS DEVINÉE.
    //
    // Ce qui vivait là : `echelles.find(e => e.active) || echelles[0]` — « l'échelle
    // active, sinon la première » — et, si elle manquait, un repli
    // `I 0-64 / D 65-74 / M 75-84 / E 85-100` avec ses quatre couleurs, plus le
    // calcul du dégradé. Le tout en DOUBLE avec `_obtenirNiveauxEtGradientSRPNF`
    // (`profil-etudiant-sections-affichage.js`), à deux lignes près. L'audit du
    // 27 août donnait cette fonction pour « probablement morte » : elle est
    // vivante (`genererSectionPerformance` l'appelle).
    //
    // ⮕ Le calcul vit maintenant une seule fois, dans
    // `niveauxEtGradientDesEvaluations` : l'échelle COMMUNE des évaluations de
    // l'élève (pas 3b de #542), qui refuse de choisir quand elles divergent et
    // dit pourquoi. Sans elle : fond neutre, pas de légende, cause au survol.
    const { niveaux, gradientCSS, message: messageEchelle } = (typeof niveauxEtGradientDesEvaluations === 'function')
        ? niveauxEtGradientDesEvaluations(da)
        : { niveaux: [], gradientCSS: 'var(--gris-pale, #e9e9e9)', message: '' };
    const survolBarre = messageEchelle ? ` title="${echapperHtml(messageEchelle)}"` : '';

    // Calculer moyennes SRPNF
    const moyennes = calculerMoyennesCriteres(da);
    const directions = calculerDirectionsCriteres(da);

    // Générer les barres
    const barresHTML = criteresDeLaGrillePourAffichage().map(critere => {
        // #529 — voir le bloc jumeau plus haut : mêmes cinq clés littérales,
        // même cascade de ternaires, même angle mort.
        const nomCritere = echapperHtml(critere.nom);

        const score = moyennes?.[critere.cle];
        // Pas de donnée => pas de barre. Jamais une barre à 0 % : « aucune
        // évaluation » et « zéro » se liraient pareil.
        if (typeof score !== 'number' || isNaN(score)) return '';

        const pourcentage = Math.round(score * 100);
        const direction = directions ? directions[critere.cle] : null;
        const symboleDirection = direction && direction.symbole ? direction.symbole : '';

        const pointsHTML = `<div class="critere-point" style="left: ${Math.min(pourcentage, 100)}%;"></div>`;
        const symbolesHTML = symboleDirection ? `<div style="position: absolute; left: ${Math.min(pourcentage, 100)}%; transform: translateX(-50%); top: -32px; font-size: 1.2rem; font-weight: bold; color: var(--gris-fonce);" title="${direction.interpretation}">${symboleDirection}</div>` : '';

        return `
            <div class="critere-container">
                <div class="critere-header">
                    <span class="critere-nom" style="min-width: 120px;">${nomCritere}</span>
                    <span class="critere-valeur" style="margin-left: auto; font-weight: 600;">${formaterPourcentage(pourcentage)}</span>
                </div>
                <div class="critere-barre-gradient" style="background: ${gradientCSS};"${survolBarre}>
                    ${symbolesHTML}
                    ${pointsHTML}
                </div>
            </div>
        `;
    }).join('');

    // Légende
    const legendeHTML = `
        <div class="legende-idme-container">
            ${niveaux.map(n => {
                const pos = (n.min + n.max) / 2;
                // #575 — code et nom viennent de l'échelle de l'utilisateur : ils
                // sont échappés, comme partout ailleurs. La couleur, elle, est
                // filtrée à la construction de `niveaux` (un `echapperHtml` ne
                // neutraliserait pas une injection CSS).
                return `<div class="legende-idme-item" style="left: ${pos}%; color: ${n.couleur};">
                    <span class="legende-idme-code">${echapperHtml(n.code)}</span>
                    <span class="legende-idme-nom">${echapperHtml(n.nom)}</span>
                </div>`;
            }).join('')}
        </div>
    `;

    // Contenu des barres ou message
    let contenuBarres = '';
    if (!barresHTML || barresHTML.trim() === '') {
        // ⚠ #806 — deuxième exemplaire du même chemin faux (l'autre était dans
        // `profil-etudiant-sections-affichage.js`). Les deux citaient « Conception
        // → Pratiques de notation » ; le réglage est dans « Labo → Outils
        // d'observation ». Deux copies d'une phrase, deux occasions de se tromper :
        // la phrase vient maintenant du diagnostic #550, qui en est la seule source.
        const lectureGrille = (typeof diagnostiquerGrilleReferenceDepistage === 'function')
            ? diagnostiquerGrilleReferenceDepistage()
            : { grille: null, raison: null, message: '' };
        if (!lectureGrille.grille || lectureGrille.raison) {
            contenuBarres = `<div class="info-box info-box--attention" style="margin: 15px 0;">
                <strong style="color: var(--alerte-texte-attention);">Configuration requise</strong>
                <p style="margin: 5px 0 0; color: var(--alerte-texte-attention); font-size: 0.9rem;">
                    ${echapperHtml(lectureGrille.message || '')}
                </p>
            </div>`;
        } else {
            contenuBarres = `<div class="info-box info-box--info" style="margin: 15px 0;">
                <strong style="color: var(--alerte-texte-information);">Aucune donnée disponible</strong>
                <p style="margin: 5px 0 0; color: var(--alerte-texte-information); font-size: 0.9rem;">
                    Aucune évaluation complétée avec des critères correspondant à la grille de référence.
                </p>
            </div>`;
        }
    } else {
        contenuBarres = barresHTML + legendeHTML;
    }

    // Encadré « Suivi de l'apprentissage des fondamentaux » retiré (17 avril 2026)
    // Raison : recoupement partiel avec le bloc « Consolidation », lui-même
    // retiré le 10 septembre 2026 avec tout le module (jamais concluant).
    // Le diagnostic IPB × direction peut être réinjecté dans l'onglet
    // Accompagnement plus tard au besoin.

    return `
        <div class="section-titre">Forces et défis parmi les critères</div>
        <div style="margin: 20px 0;">${contenuBarres}</div>
    `;
}

// Lot A de la 1.275 (14 déc. 2026) : les blocs RLO (« Profil ACO », son évolution, sa note) et le conteneur de l'onglet
// « Gestes cognitifs » sont retirés avec actions-rlo.js. Les tampons d'observation se lisent dans la section « Traces
// d'apprentissage » du profil (js/traces-apprentissage.js), dans toutes les pratiques.

/**
 * Onglets « Développement des habiletés » — deux vues : Critères, Forces et défis.
 * Réduit le scroll vertical en scindant les pavés.
 * Persistance de l'onglet actif via localStorage (`profilOngletDeveloppementActif`) : un onglet persisté qui n'existe
 * plus (« gestes-cognitifs », retiré au lot A de la 1.275) retombe sur « Critères ».
 */
function genererOngletsDeveloppement(da, contenus) {
    const CLE_PERSISTANCE = 'profilOngletDeveloppementActif';
    const onglets = [
        { id: 'criteres',         libelle: 'Critères',          contenu: contenus.criteres || '' },
        { id: 'forces-defis',     libelle: 'Forces et défis',   contenu: contenus.forcesDefis || '' }
    ];

    const actifPersiste = db.getSync(CLE_PERSISTANCE, null);
    let idActif = onglets.find(o => o.id === actifPersiste) ? actifPersiste : 'criteres';
    if (!onglets.find(o => o.id === idActif)) idActif = 'criteres';

    const boutons = onglets.map(o => {
        const actif = o.id === idActif;
        return `<button type="button" role="tab" class="onglet-developpement-tab${actif ? ' actif' : ''}"
            data-action="changerOngletDeveloppement"
            data-param="${o.id}" data-param2="${da}"
            aria-selected="${actif}" aria-controls="panel-dev-${o.id}-${da}"
            id="tab-dev-${o.id}-${da}">${o.libelle}</button>`;
    }).join('');

    const panels = onglets.map(o => {
        const actif = o.id === idActif;
        return `<div class="onglet-developpement-panel" role="tabpanel"
            id="panel-dev-${o.id}-${da}" aria-labelledby="tab-dev-${o.id}-${da}"
            data-panel="${o.id}"${actif ? '' : ' hidden'}>${o.contenu}</div>`;
    }).join('');

    return `
        <div class="onglets-developpement" data-da="${da}">
            <div class="onglets-developpement-tabs" role="tablist">${boutons}</div>
            ${panels}
        </div>
    `;
}

/**
 * Bascule l'onglet actif de « Développement des habiletés ».
 * Persisté dans localStorage. Si le panel devenu visible contient un canvas
 * Chart.js non encore rendu (création différée parent display:none), relance
 * la création du graphique approprié.
 * @param {string} idOnglet - 'criteres' | 'forces-defis'
 * @param {string} da
 */
function changerOngletDeveloppement(idOnglet, da) {
    if (!idOnglet || !da) return;
    const conteneur = document.querySelector('.onglets-developpement[data-da="' + da + '"]');
    if (!conteneur) return;

    conteneur.querySelectorAll('.onglet-developpement-tab').forEach(btn => {
        const actif = btn.dataset.param === idOnglet;
        btn.classList.toggle('actif', actif);
        btn.setAttribute('aria-selected', actif ? 'true' : 'false');
    });
    conteneur.querySelectorAll('.onglet-developpement-panel').forEach(panel => {
        const actif = panel.dataset.panel === idOnglet;
        if (actif) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
    });

    db.setSync('profilOngletDeveloppementActif', idOnglet);

    // Chart.js ne rend pas dans un parent caché : relancer au besoin
    setTimeout(function() {
        if (idOnglet === 'criteres') {
            const canvas = document.getElementById('graphique-criteres-' + da);
            if (canvas && typeof creerGraphiqueCriteres === 'function') {
                creerGraphiqueCriteres(canvas.id, da);
            }
        }
    }, 50);
}


    // === EXPORTS window.X (convention systématique session A décision b) ===
    window._genererBarresSRPNF              = _genererBarresSRPNF;
    window.genererOngletsDeveloppement      = genererOngletsDeveloppement;
    window.changerOngletDeveloppement       = changerOngletDeveloppement;
})();
