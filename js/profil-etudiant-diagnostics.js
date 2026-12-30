/**
 * profil-etudiant-diagnostics.js
 *
 * Sous-module extrait de profil-etudiant.js (session B refactor, 18 mai 2026).
 *
 * Périmètre : génération HTML des diagnostics SRPNF / Critères / Générique,
 * onglets de développement (les blocs RLO, retirés au lot A de la 1.275).
 *
 * 2 fonctions, 2 exports window.X (convention systématique session A décision b ; 11 avant le lot A de la 1.275,
 * 3 avant le lot C de la 1.278).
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

// Lot C des traces (1.278, 16 déc. 2026) : `_genererBarresSRPNF` (les barres de moyenne par critère de la grille de
// référence, leur légende et le message « Configuration requise ») est retirée. L'onglet « Forces et défis » est rendu
// par `ProfilForcesDefis.html(da)` (js/profil-forces-defis.js), sur l'objet suivi : décision QD2 de Grégoire.

// Lot A de la 1.275 (14 déc. 2026) : les blocs RLO (« Profil ACO », son évolution, sa note) et le conteneur de l'onglet
// « Gestes cognitifs » sont retirés avec actions-rlo.js. Les tampons d'observation se lisent dans la section « Traces
// d'apprentissage » du profil (js/traces-apprentissage.js), dans toutes les pratiques.

/**
 * Onglets « Développement des habiletés » — deux vues : Forces et défis (ouverte d'office), Évolution.
 * Réduit le scroll vertical en scindant les pavés.
 * L'onglet choisi est gardé (`CLE_SOUS_ONGLET`) ; un onglet gardé qui n'existe plus retombe sur « Forces et défis ».
 */
// #1420 (30 déc. 2026) : clé NEUVE. L'ancienne (`profilOngletDeveloppementActif`) n'est plus lue : « Critères », l'onglet
// d'office d'avant, continuerait de s'ouvrir chez qui l'avait en mémoire. Le choix suivant est gardé sous celle-ci.
const CLE_SOUS_ONGLET = 'profilSousOngletDeveloppement';

function genererOngletsDeveloppement(da, contenus) {
    const onglets = [
        { id: 'forces-defis',     libelle: 'Forces et défis',   contenu: contenus.forcesDefis || '' },
        { id: 'criteres',         libelle: 'Évolution',         contenu: contenus.criteres || '' }
    ];

    const garde = db.getSync(CLE_SOUS_ONGLET, null);
    const idActif = (onglets.find(o => o.id === garde) || onglets[0]).id;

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

    db.setSync(CLE_SOUS_ONGLET, idOnglet);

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
    window.genererOngletsDeveloppement      = genererOngletsDeveloppement;
    window.changerOngletDeveloppement       = changerOngletDeveloppement;
})();
