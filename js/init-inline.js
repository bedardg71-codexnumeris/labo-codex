/* ===============================
   INIT-INLINE.JS — Scripts extraits d'index.html pour CSP
   Phase 6 — Assainissement sécurité
   =============================== */

// ===============================
// SECTION: Toggle Sections + Clonage (ex-ligne 8611)
// ===============================

// Fonction pour plier/déplier une section
function toggleSection(sectionId) {
    const section = document.getElementById(sectionId);
    const icone = document.getElementById('icone-' + sectionId);

    if (section.style.display === 'none') {
        section.style.display = 'block';
        icone.textContent = '▼';
    } else {
        section.style.display = 'none';
        icone.textContent = '▶';
    }
}

// Initialisation statistiques clonage
document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
        if (typeof obtenirEtudiantsGroupe1 === 'function') {
            mettreAJourStatistiquesClonage();
        }
    }, 500);
});

document.addEventListener('click', function (e) {
    if (e.target.matches('[data-sous-onglet="reglages-groupe"]')) {
        setTimeout(function () {
            // Clonage anonymisé (section avancée)
            if (typeof obtenirEtudiantsGroupe1 === 'function') {
                mettreAJourStatistiquesClonage();
                afficherTableauMapping();
            }
        }, 100);
    }
});

function mettreAJourStatistiquesClonage() {
    const groupe1 = obtenirEtudiantsGroupe1();
    const groupe2 = obtenirEtudiantsGroupe2();
    const mapping = chargerMapping();

    document.getElementById('stat-groupe1').textContent = groupe1.length;
    document.getElementById('stat-groupe2').textContent = groupe2.length;
    document.getElementById('stat-mappings').textContent = Object.keys(mapping).length;
}

// ===============================
// SECTION: Wrappers Phase 5b — Délégation (ex-ligne 16983)
// ===============================

function _wrapDateCoursChange() {
    initialiserSaisiePresences();
    mettreAJourBoutonsNavigation();
}

// --- Wrappers Phase 5b : lignes 9000-13000 ---

// File inputs : dispatcher passe l'élément, on fabrique un faux event
function traiterImportPratiqueFromEl(el) {
    traiterImportPratique({ target: el });
}
function importerFichierEtudiantsV2FromEl(el) {
    importerFichierEtudiantsV2({ target: el });
}

// Thème : radios sombre/clair, inline avait definirTheme(false) / definirTheme(true)
function definirThemeFromRadio(el) {
    definirTheme(el.value === 'clair');
}

// Checkboxes qui passaient this.checked
function definirModeExpertFromEl(el) {
    definirModeExpert(el.checked);
}

// ===============================
// SECTION: Gestion des versions et initialisation (ex-ligne 17040)
// ===============================

/**
 * SYSTÈME DE NOTIFICATION À DEUX NIVEAUX
 *
 * 1. VERSION_MAJEURE : Nouvelle version (95.2, 96...) → Modal Bienvenue
 * 2. BUILD_DATE : Corrections de bugs → Lien vers Réglages > À propos
 *
 * La pastille 🔴 apparaît si l'un ou l'autre est nouveau.
 * Le clic adapte son comportement selon ce qui est nouveau.
 */

// === CONFIGURATION ===
// VERSION_MAJEURE et BUILD_ID sont lus depuis version.js au chargement : la version du
// code chargé, pas celle du serveur (#849). Les valeurs ici servent de repli si
// version.js manque ; release.mjs les tient à jour.
let VERSION_MAJEURE = '1.311.0';
let BUILD_ID = '1229-1004';
// Snapshot du build contenu dans CE fichier script (pour détecter les scripts périmés)
const _SCRIPT_BUILD = BUILD_ID;

// === CLÉS LOCALSTORAGE ===
const CLE_VERSION_VUE = 'monitorage-version-vue';
const CLE_BUILD_VU = 'monitorage-build-vu';

/**
 * #850 (13 sept. 2026) — LES DEUX REPÈRES « VU » PASSENT PAR `db`.
 *
 * `db.js` réhydrate localStorage depuis IDB à chaque démarrage, en JSON. Une clé
 * passée un jour par IDB y revient donc sous la forme `"0807-1529"`, guillemets
 * compris (mesuré chez Grégoire : repère du 7 août). Lue brute, elle ne valait
 * aucun build : bandeau « Nouvelle version chargée » à CHAQUE ouverture, pastille
 * toujours rouge. Écrite brute à la fermeture, elle était écrasée au démarrage
 * suivant par la copie IDB. `db.getSync` relit les deux formes (JSON et brute) ;
 * `db.setSync` atteint IDB, même avant la fin de l'init (#392).
 */
function lireRepereVu(cle) {
    try {
        if (window.db && typeof window.db.getSync === 'function') {
            const valeur = window.db.getSync(cle, null);
            return typeof valeur === 'string' ? valeur : null;
        }
        return localStorage.getItem(cle);
    } catch (e) {
        return null;
    }
}

function ecrireRepereVu(cle, valeur) {
    try {
        if (window.db && typeof window.db.setSync === 'function') {
            window.db.setSync(cle, valeur);
        } else {
            localStorage.setItem(cle, valeur);
        }
    } catch (e) { /* stockage indisponible */ }
}

/**
 * Vérifie s'il y a des nouveautés non vues
 */
function verifierNouveautes() {
    const versionVue = lireRepereVu(CLE_VERSION_VUE);
    const buildVu = lireRepereVu(CLE_BUILD_VU);

    const nouvelleVersionMajeure = versionVue !== VERSION_MAJEURE;
    const nouveauBuild = buildVu !== BUILD_ID;

    return {
        nouvelleVersionMajeure,
        nouveauBuild,
        aDesNouveautes: nouvelleVersionMajeure || nouveauBuild
    };
}

/**
 * Met à jour l'affichage de la pastille selon l'état
 */
function mettreAJourPastille() {
    // Lot 3 (7 nov. 2026, décision de Cowork) : la pastille vit à côté d'« Accueil », dans la navigation
    // (les mots en ligne et la liste des sections de l'iPhone). Un point dessiné en CSS ; les lecteurs
    // d'écran entendent « nouveautés disponibles » après « Accueil ».
    // 11 nov. 2026 : la même pastille à côté du lien « Nouveautés » du pied de l'accueil. Là, le nom du
    // bouton dit déjà « Nouveautés » : `data-annonce` y porte « (disponibles) », pour que l'annonce
    // entendue reste « Nouveautés (disponibles) » sans répéter le mot.
    const { aDesNouveautes } = verifierNouveautes();
    document.querySelectorAll('.pastille-nouveautes').forEach(function (pastille) {
        pastille.classList.toggle('pastille-active', aDesNouveautes);
        pastille.textContent = '';
        if (aDesNouveautes) {
            const dit = document.createElement('span');
            dit.className = 'u-lecteur-ecran';
            dit.textContent = pastille.dataset.annonce || ' (nouveautés disponibles)';
            pastille.appendChild(dit);
        }
    });
}

/**
 * Gère le clic sur la pastille
 * - Nouvelle version majeure → Modal Bienvenue
 * - Nouveau build seulement → Réglages > À propos
 */
function afficherModalNouveautes() {
    window.mesurerGeste?.('Nouvelles ouvertes');
    const { nouvelleVersionMajeure } = verifierNouveautes();

    if (nouvelleVersionMajeure) {
        // Nouvelle version majeure → ouvrir le modal Bienvenue
        const modal = document.getElementById('modalNouveautes');
        if (modal) {
            modal.classList.add('actif');
        }
        // Marquer version ET build comme vus
        ecrireRepereVu(CLE_VERSION_VUE, VERSION_MAJEURE);
        ecrireRepereVu(CLE_BUILD_VU, BUILD_ID);
    } else {
        // Juste un nouveau build → ouvrir aussi le modal (avec section testeurs)
        const modal = document.getElementById('modalNouveautes');
        if (modal) {
            modal.classList.add('actif');
        }
        // Marquer le build comme vu
        ecrireRepereVu(CLE_BUILD_VU, BUILD_ID);
    }

    // #801 : les nouveautés sont ouvertes — le bandeau « au chargement » qui les
    // annonçait n'a plus rien à dire. Le bandeau DISTANT reste : il demande un
    // rechargement que la modale ne remplace pas.
    // #859 (8 nov. 2026) : le repère vient d'être écrit ci-dessus ; la fermeture ne le réécrit pas
    // (`bandeauBuildLocal` remis à nul avant elle) — un seul écrivain par geste.
    if (bandeauBuildLocal) {
        bandeauBuildLocal = null;
        fermerBandeauMiseAJour();
    }

    mettreAJourPastille();
}

/**
 * Navigue vers Réglages > À propos
 */
function allerVersNotesDeVersion() {
    if (typeof afficherSection === 'function') {
        afficherSection('reglages');
        setTimeout(function() {
            if (typeof afficherSousSection === 'function') {
                afficherSousSection('reglages-a-propos');
            }
        }, 100);
    }
}

/**
 * Ferme le modal des nouveautés
 */
function fermerModalNouveautes() {
    const modal = document.getElementById('modalNouveautes');
    if (modal) {
        modal.classList.remove('actif');
    }
}

/**
 * Affiche la version chargée dans Réglages › À propos. Le pied de l'accueil la lit lui-même (accueil.js).
 * 11 nov. 2026 : `#version-entete` et `#build-numero` retirés, plus aucune page ne les portait.
 */
function afficherBuildNumero() {
    // #1152, lot 1 (24 oct. 2026) : la paire « aide-apropos-* » est partie avec la carte « À propos » de l'Aide
    [['apropos-version-beta', 'apropos-version-build']].forEach(function (ids) {
        const elBeta = document.getElementById(ids[0]);
        const elBuild = document.getElementById(ids[1]);
        if (elBeta) elBeta.textContent = 'Bêta publique ' + VERSION_MAJEURE;
        if (elBuild) elBuild.textContent = BUILD_ID;
    });
}

/**
 * #849 (13 sept. 2026) — LA VERSION AFFICHÉE EST CELLE DU CODE CHARGÉ.
 *
 * Rapport de Grégoire, 7 h 16 : le bandeau disait « 1.135.0 (Build 0911-2145) »,
 * la carte « Nouveautés » « 1.139.0 (Build 0912-1259) », et le code en ligne
 * était 1.139.0. Sur le site, cette fonction lisait `version.json` et en
 * ÉCRASAIT VERSION_MAJEURE et BUILD_ID : la carte, dessinée avant la réponse,
 * montrait le code chargé ; le bandeau et le rapport de bug, après, montraient
 * ce que `version.json` avait répondu — une copie périmée ce matin-là (source
 * non établie : la requête est pourtant en `no-store`).
 *
 * ⮕ L'identité vient de `version.js`, chargé par `index.html` avec le même jeton
 * `?v=` que les autres scripts : il décrit le code qui tourne, sur le site comme
 * en file://. `version.json` ne sert plus qu'à détecter une version PLUS RÉCENTE
 * sur le serveur (`verifierMiseAJourDistante`) ; il n'écrit plus la version.
 * Sans `version.js`, les valeurs de repli ci-dessus (tenues par release.mjs).
 */
function etablirVersionChargee() {
    // ⚠⚠ #495 (26 août 2026) — LE COMMENTAIRE PRÉCÉDENT ÉTAIT FAUX.
    //
    // Il disait « XHR synchrone (fonctionne sur Safari file://) ». Mesuré sous
    // WebKit ce jour-là : il ne fonctionne pas. Ni lui, ni le XHR asynchrone,
    // ni `fetch` — les trois échouent sur un fichier local et émettent
    // « … due to access control checks ». `version.json` n'a donc JAMAIS été lu
    // sur le Safari ni l'iPad de Grégoire : l'application tournait sur les
    // valeurs de repli ci-dessus, que `release.mjs` tient à jour.
    //
    // Ça marchait — mais ça privait #285 de sa référence : comparer le snapshot
    // d'un script à un BUILD_ID qui vient du script lui-même ne détecte rien.
    //
    // ⮕ `version.js` est un SCRIPT, et un script local se charge sans
    // restriction (vérifié sous WebKit, zéro erreur). Il est généré par
    // `release.mjs` en même temps que `version.json` : les deux ne peuvent pas
    // diverger, puisqu'ils sont écrits ensemble.
    if (window.__VERSION__) {
        if (window.__VERSION__.beta) VERSION_MAJEURE = window.__VERSION__.beta;
        if (window.__VERSION__.build) BUILD_ID = window.__VERSION__.build;
    }
    window.VERSION_MAJEURE = VERSION_MAJEURE;
    window.BUILD_ID = BUILD_ID;

    if (window.location.protocol === 'file:') {
        // BACKLOG #285 — Détecter les scripts périmés en cache Safari file://.
        // Chaque script critique inscrit dans cet objet doit embarquer un snapshot
        // du build. Comparer chaque snapshot au BUILD_ID lu depuis version.js :
        // - snapshot != BUILD_ID → périmé
        // - snapshot absent (undefined) → AUSSI considéré périmé, car le script
        //   est attendu dans la liste mais n'a pas exposé son snapshot. C'est
        //   exactement le cas d'une version cachée AVANT introduction de #285.
        // Pour retirer un script de la surveillance, retirer son entrée de l'objet.
        var snapshotsAVerifier = {
            'init-inline.js': _SCRIPT_BUILD,
            'main.js': window._SCRIPT_BUILD_main
        };
        var scriptsPerimes = [];
        for (var nomScript in snapshotsAVerifier) {
            var snap = snapshotsAVerifier[nomScript];
            if (snap !== BUILD_ID) {
                scriptsPerimes.push(nomScript + ' (' + (snap || 'snapshot manquant') + ')');
            }
        }

        if (scriptsPerimes.length > 0) {
            var cleReload = '_monitorage_reload_' + BUILD_ID;
            if (!sessionStorage.getItem(cleReload)) {
                // Première tentative : recharger la page pour forcer la relecture des fichiers
                sessionStorage.setItem(cleReload, '1');
                location.reload();
                return;
            }
            // Le rechargement n'a pas suffi — avertir l'utilisateur
            console.warn('[init] Scripts p\u00e9rim\u00e9s. Build attendu : ' + BUILD_ID + '. P\u00e9rim\u00e9s : ' + scriptsPerimes.join(', '));
            setTimeout(function() {
                var bandeau = document.createElement('div');
                bandeau.style.cssText = 'position:fixed;top:0;left:0;right:0;padding:10px 16px;background:#e84057;color:#fff;text-align:center;z-index:99999;font-size:var(--taille-controle);font-family:system-ui,sans-serif';
                bandeau.innerHTML = 'Scripts p\u00e9rim\u00e9s : ' + scriptsPerimes.join(', ') + ' au lieu de build ' + BUILD_ID + '. <strong>Quitter Safari (Cmd+Q) et le relancer.</strong>';
                document.body.prepend(bandeau);
            }, 300);
        } else {
            // Scripts à jour — nettoyer les anciens flags de reload
            try {
                for (var i = sessionStorage.length - 1; i >= 0; i--) {
                    var k = sessionStorage.key(i);
                    if (k && k.indexOf('_monitorage_reload_') === 0) {
                        sessionStorage.removeItem(k);
                    }
                }
            } catch (e) { /* ignore */ }
        }
    }

    afficherBuildNumero();
    signalerBuildChargeSiNouveau();
}

// Initialisation au chargement
document.addEventListener('DOMContentLoaded', function() {
    // Fermer le modal News si on clique sur l'overlay
    const modalNews = document.getElementById('modalNouveautes');
    if (modalNews) {
        modalNews.addEventListener('click', function(e) {
            if (e.target === modalNews) {
                fermerModalNouveautes();
            }
        });
    }

    // Générer le contenu du changelog dynamiquement
    var conteneur = document.getElementById('changelog-contenu');
    if (conteneur && typeof genererChangelogHTML === 'function') {
        conteneur.innerHTML = genererChangelogHTML();
    }

    // Version du code chargé (#849), puis bandeau si ce build n'a pas encore été vu
    etablirVersionChargee();

    // Mettre à jour l'affichage de la pastille (no-op si accueil pas encore rendu)
    mettreAJourPastille();
});

/**
 * BANDEAU VERSION — deux déclencheurs, deux textes.
 *
 * 1. DISTANT (polling) : `version.json` sur le serveur porte un build plus récent
 *    que celui chargé — vraie mise à jour déployée en cours de session. Texte
 *    « rafraîchis la page », bouton Recharger.
 * 2. AU CHARGEMENT (29 août 2026, demande de Grégoire) : le build chargé n'est
 *    pas le dernier build VU (`monitorage-build-vu`, la clé de la pastille).
 *    Texte au présent — « Nouvelle version chargée » — SANS bouton Recharger :
 *    le build chargé est déjà l'actif. Fermer le bandeau marque le build comme
 *    vu : il s'affiche UNE fois par nouveau build, jamais en boucle.
 *
 * ⚠ HISTORIQUE. Le 8 juin (retour terrain), l'affichage au chargement avait été
 * RETIRÉ : il s'affichait sans condition, avec « recharge pour l'activer » — un
 * non-sens qui revenait après chaque Recharger. Ce qui revient ici n'est pas ce
 * mécanisme : il est conditionné au build vu, et son texte dit ce qui est vrai.
 * Première visite (aucun build vu) : on enregistre le build, sans bandeau.
 */
let miseAJourDejaSignalee = false;
let bandeauBuildLocal = null;   // build annoncé par le bandeau AU CHARGEMENT, à marquer vu à la fermeture

function afficherBandeauVersion(beta, build, distant) {
    const bandeau = document.getElementById('bandeau-mise-a-jour');
    const elBuild = document.getElementById('bandeau-mise-a-jour-build');
    const elTexte = document.getElementById('bandeau-mise-a-jour-texte');
    const elDate = document.getElementById('bandeau-mise-a-jour-date');
    if (!bandeau || !elBuild || !elTexte || !elDate) return;

    const maintenant = new Date();
    const dateStr = window.dateEnLettres(maintenant, { day: 'numeric', month: 'long', year: 'numeric' });
    const heureStr = maintenant.toLocaleTimeString('fr-CA', { hour: '2-digit', minute: '2-digit' });

    elBuild.textContent = `BÊTA PUBLIQUE ${beta} (BUILD ${build})`;
    elTexte.textContent = distant
        ? `Une mise à jour a été déployée en arrière-plan pendant que tu travailles. Rafraîchis la page pour l\u2019activer. Tes données persistent.`
        : `Nouvelle version chargée. Tes données persistent.`;
    elDate.textContent = `${dateStr} à ${heureStr}`;

    // Le bouton Recharger n'a de sens que pour une mise à jour DISTANTE ; celui des
    // nouveautés, que pour une version DÉJÀ chargée (#801). Jamais les deux côte à côte.
    const btnRecharger = bandeau.querySelector('[data-action="rechargerPage"]');
    if (btnRecharger) btnRecharger.hidden = !distant;
    const btnNouveautes = bandeau.querySelector('[data-action="afficherModalNouveautes"]');
    if (btnNouveautes) btnNouveautes.hidden = distant;
    bandeauBuildLocal = distant ? null : build;

    poserBandeauSousLEntete(bandeau);
    montrerBandeau(bandeau);
}

/** Les bandeaux portent `hidden` tant que rien n'est à dire (index.html) ; la lecture de mise en page garde l'entrée glissée. */
function montrerBandeau(bandeau) {
    bandeau.hidden = false;
    void bandeau.offsetWidth;
    bandeau.classList.add('visible');
}

/**
 * LA VERSION QUI ATTEND, DITE AU BAS DE LA PAGE (29 déc. 2026, accord de Grégoire) : « – la 1.311.0 est prête.
 * Recharger ». Le bandeau se ferme ou se manque ; cette mention reste jusqu'au rechargement, dans
 * le bas de page commun à toutes les pages (index.html, #pied-de-page).
 */
let versionPrete = null;   // le numéro de la version la plus récente annoncée

function mettreAJourMentionVersionPrete() {
    const mention = document.querySelector('.accueil-pied-version-prete');
    if (!mention) return;
    mention.hidden = !versionPrete;
    mention.querySelector('span').textContent = versionPrete || '';
}

/** Une version plus récente peut être rendue par « Recharger » : la mention la suit toujours, le bandeau ne paraît qu'une fois. */
function signalerVersionPrete(beta, build) {
    versionPrete = beta;
    mettreAJourMentionVersionPrete();
    if (miseAJourDejaSignalee) return;
    miseAJourDejaSignalee = true;
    afficherBandeauVersion(beta, build, true);
}

/**
 * Le bandeau se pose SOUS l'en-tête et sous la bande du groupe actif (23 nov. 2026, verdict WebKit de la 1.258.0).
 * Fixé à 20 px du haut, il couvrait « Codex », le sélecteur de thème et le menu ; à 820 px, la fin de la navigation
 * aussi : il fallait le fermer pour atteindre le menu. Sa place est mesurée quand il paraît (le bas de ces deux bandes,
 * la page en haut) ; sans elles, la feuille de style décide (20 px du haut).
 */
function poserBandeauSousLEntete(bandeau) {
    const bas = ['header.entete', '#bandeau-groupe-cours'].map((s) => {
        const el = document.querySelector(s);
        return el && el.offsetHeight > 0 ? el.getBoundingClientRect().bottom + window.scrollY : 0;
    });
    const sous = Math.round(Math.max(...bas));
    if (sous > 0) bandeau.style.top = (sous + 12) + 'px';
}

function fermerBandeauMiseAJour() {
    const bandeau = document.getElementById('bandeau-mise-a-jour');
    if (bandeau) {
        bandeau.classList.remove('visible');
    }
    // Un bandeau « au chargement » fermé = ce build est vu. Le distant, lui, n'est
    // pas encore chargé : le marquer vu ferait taire le bandeau du prochain démarrage.
    if (bandeauBuildLocal) {
        ecrireRepereVu(CLE_BUILD_VU, bandeauBuildLocal);
        bandeauBuildLocal = null;
        mettreAJourPastille();
    }
}

/**
 * Au chargement : signaler le build si ce n'est pas le dernier VU.
 * Appelée une fois BUILD_ID établi (etablirVersionChargee).
 */
function signalerBuildChargeSiNouveau() {
    const buildVu = lireRepereVu(CLE_BUILD_VU);
    if (buildVu === null) {
        // Première visite : rien à annoncer, on prend le repère.
        ecrireRepereVu(CLE_BUILD_VU, BUILD_ID);
        return;
    }
    if (buildVu !== BUILD_ID) {
        afficherBandeauVersion(VERSION_MAJEURE, BUILD_ID, false);
    }
}

/**
 * Vrai si le numéro `a` (« 1.139.0 ») est plus récent que `b`. Comparaison
 * numérique, champ par champ : « 1.10.0 » est plus récent que « 1.9.0 ».
 */
function versionPlusRecente(a, b) {
    const pa = String(a).split('.').map(Number);
    const pb = String(b).split('.').map(Number);
    for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
        const x = pa[i] || 0;
        const y = pb[i] || 0;
        if (x !== y) return x > y;
    }
    return false;
}

/**
 * POLLING — Vérification de mise à jour distante (version.json)
 *
 * 1.292 (23 déc. 2026), avec la réserve hors ligne (js/reserve-hors-ligne.js) :
 *  - là où un service worker sert l'application, le bandeau ne paraît plus dès que `version.json` annonce une
 *    version : « Recharger » rendrait l'ancienne. On demande au navigateur de relire `sw.js` ; le bandeau paraît
 *    quand la version neuve est ENTIÈREMENT en réserve (événement `luciole:version-prete`) ;
 *  - `version.json` est lu avec `redirect: 'manual'` : une redirection, c'est la page de connexion de Cloudflare
 *    Access, donc une session expirée. Servie par sa réserve, l'application ne la verrait plus jamais et cesserait
 *    de se mettre à jour sans le dire. « Pas de réseau » reste silencieux ; « session expirée » se dit.
 */
const INTERVALLE_VERIFICATION_MS = 5 * 60 * 1000;
let derniereVerification = 0;

async function verifierMiseAJourDistante() {
    if (window.location.protocol === 'file:') return; // fetch impossible en file://
    derniereVerification = Date.now();
    let reponse;
    try {
        reponse = await fetch('version.json', { cache: 'no-store', redirect: 'manual' });
    } catch (e) {
        return; // Silencieux si hors-ligne ou erreur réseau
    }
    if (reponse.type === 'opaqueredirect' || reponse.status === 401 || reponse.status === 403) {
        signalerSessionExpiree();
        return;
    }
    if (!reponse.ok) return;
    const reserve = window.reserveHorsLigne;
    if (reserve && typeof reserve.estPossible === 'function' && reserve.estPossible()) {
        reserve.verifier();
        return;
    }
    try {
        const data = await reponse.json();
        // #849 — seulement une version PLUS RÉCENTE que le code chargé : une
        // réponse périmée (1.135.0 servie à un code 1.139.0, le 13 sept.) ne
        // s'annonce pas comme une mise à jour.
        if (data.beta && versionPlusRecente(data.beta, VERSION_MAJEURE)) {
            signalerVersionPrete(data.beta, data.build || '');
        }
    } catch (e) {
        // Réponse illisible : la prochaine vérification réessaiera
    }
}

// Une version neuve est entièrement en réserve (js/reserve-hors-ligne.js) : « Recharger » peut maintenant la rendre.
// Jamais une version plus ancienne que le code chargé (#849).
window.addEventListener('luciole:version-prete', function(evenement) {
    const version = evenement.detail || {};
    if (!version.build || version.build === BUILD_ID) return;
    if (version.beta && versionPlusRecente(VERSION_MAJEURE, version.beta)) return;
    signalerVersionPrete(version.beta || VERSION_MAJEURE, version.build);
});

/**
 * SESSION DE CONNEXION EXPIRÉE (1.292, lot B) — le bandeau M1, une fois par ouverture de page.
 * Textes validés par Grégoire le 23 déc. 2026 (dans index.html).
 */
let sessionExpireeSignalee = false;

function signalerSessionExpiree() {
    if (sessionExpireeSignalee) return;
    const bandeau = document.getElementById('bandeau-session-expiree');
    if (!bandeau) return;
    sessionExpireeSignalee = true;
    poserBandeauSousLEntete(bandeau);
    // Sous le bandeau de version s'il est là : les deux se lisent.
    const autre = document.getElementById('bandeau-mise-a-jour');
    if (autre && autre.classList.contains('visible')) {
        bandeau.style.top = Math.round(autre.getBoundingClientRect().bottom + window.scrollY + 12) + 'px';
    }
    montrerBandeau(bandeau);
}

function fermerBandeauSessionExpiree() {
    const bandeau = document.getElementById('bandeau-session-expiree');
    if (bandeau) bandeau.classList.remove('visible');
}

/**
 * « Me reconnecter » : passe par `reconnexion.html`, une adresse que le service worker laisse au réseau. Cloudflare
 * Access y montre sa page de connexion, puis la page ramène à l'application. Sans réseau, on ne part pas : la
 * page de connexion ne viendrait pas, et l'application disparaîtrait de l'écran.
 */
async function seReconnecter() {
    try {
        await fetch('version.json', { cache: 'no-store', redirect: 'manual' });
    } catch (e) {
        return;
    }
    if (window.db && typeof window.db.flush === 'function') await window.db.flush();
    window.location.assign('reconnexion.html');
}

// Une mise à jour déployée PENDANT la session : seul le polling la voit. Le bandeau
// « au chargement » est posé par signalerBuildChargeSiNouveau.
document.addEventListener('DOMContentLoaded', function() {
    // Polling distant : première vérif après 30s, puis toutes les 5 min
    setTimeout(verifierMiseAJourDistante, 30000);
    setInterval(verifierMiseAJourDistante, INTERVALLE_VERIFICATION_MS);
});

// #1004 : un onglet resté ouvert des jours ne voit la version neuve qu'au prochain tour du polling, que le navigateur
// suspend en arrière-plan. On revérifie quand l'onglet revient au premier plan, au plus une fois par 5 minutes.
// Jamais de rechargement d'office : du travail peut être en cours.
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState !== 'visible') return;
    if (Date.now() - derniereVerification < INTERVALLE_VERIFICATION_MS) return;
    verifierMiseAJourDistante();
});

// Export des fonctions pour usage global
window.afficherModalNouveautes = afficherModalNouveautes;
window.fermerModalNouveautes = fermerModalNouveautes;
window.allerVersNotesDeVersion = allerVersNotesDeVersion;
window.fermerBandeauMiseAJour = fermerBandeauMiseAJour;
window.fermerBandeauSessionExpiree = fermerBandeauSessionExpiree;
window.seReconnecter = seReconnecter;
window.BUILD_ID = BUILD_ID;
window.VERSION_MAJEURE = VERSION_MAJEURE;

// ===============================
// SECTION: Débogage visuel (ex-ligne 17288)
// ===============================

// Mise à jour de la zone de débogage visuelle
setInterval(() => {
    const debugSection = document.getElementById('debug-section');
    const debugSousSection = document.getElementById('debug-sous-section');

    if (debugSection && typeof sectionActive !== 'undefined') {
        debugSection.textContent = sectionActive || '--';
    }

    if (debugSousSection && typeof sousSectionActive !== 'undefined') {
        debugSousSection.textContent = sousSectionActive || '--';
    }
}, 500);

// ===============================
// SECTION: Emoji toggle listeners (ex-ligne 17305)
// ===============================

document.addEventListener('DOMContentLoaded', function() {
    // Sélectionner tous les emojis avec la classe emoji-toggle
    const emojiToggles = document.querySelectorAll('.emoji-toggle');

    emojiToggles.forEach(emoji => {
        emoji.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();

            // Récupérer l'ID de la cible depuis l'attribut data-target
            const targetId = this.getAttribute('data-target');
            const targetElement = document.getElementById(targetId);

            if (targetElement) {
                // Toggle la visibilité
                if (targetElement.style.display === 'none' || targetElement.style.display === '') {
                    targetElement.style.display = 'block';
                } else {
                    targetElement.style.display = 'none';
                }
            }
        });
    });
});

// ===============================
// SECTION: Moteur de recherche Aide (ex-ligne 17437)
// ===============================

/**
 * Groupes de termes similaires pour suggestions de recherche.
 * Chercher un terme d'un groupe propose les autres comme alternatives.
 */
var SYNONYMES_AIDE = [
    ['rai', 'réponse à l\'intervention', 'niveau 1', 'niveau 2', 'niveau 3', 'interventions', 'dépistage'],
    ['difficulté', 'difficulté persistante', 'difficulté émergente', 'difficulté récente', 'défi spécifique', 'score multistructurel', 'pattern', 'suivi', 'ipb', 'fondamentaux', 'plateau'],
    ['performance', 'indice p', 'note', 'artefact', 'portfolio', 'meilleurs artefacts'],
    ['assiduité', 'indice a', 'présence', 'absence', 'taux de présence'],
    ['complétion', 'indice c', 'remise', 'taux de remise'],
    ['mobilisation', 'assiduité et complétion'],
    ['idme', 'insuffisant', 'en développement', 'maîtrise', 'étendu', 'échelle de performance'],
    ['srpnf', 'structure', 'rigueur', 'plausibilité', 'nuance', 'français écrit', 'critères'],
    ['cartouche', 'rétroaction', 'commentaire', 'feedback'],
    ['production', 'artefact', 'travail', 'devoir', 'évaluation'],
    ['pratique', 'notation', 'pan', 'sommative', 'standards', 'spécifications'],
    ['codex', 'usb', 'clé', 'sauvegarde portable', 'zip'],
    ['solo', 'unistructurel', 'multistructurel', 'relationnel', 'abstrait étendu', 'taxonomie']
];

/**
 * Trouve les termes similaires pour une recherche donnée.
 * @param {string} recherche - Terme recherché (lowercase)
 * @returns {Array} Termes similaires (sans le terme lui-même)
 */
function trouverSynonymes(recherche) {
    var resultats = [];
    SYNONYMES_AIDE.forEach(function(groupe) {
        var match = groupe.some(function(terme) {
            return terme.indexOf(recherche) !== -1 || recherche.indexOf(terme) !== -1;
        });
        if (match) {
            groupe.forEach(function(terme) {
                if (terme !== recherche && resultats.indexOf(terme) === -1) {
                    resultats.push(terme);
                }
            });
        }
    });
    return resultats;
}

/**
 * Recherche dans la section Aide en temps réel
 */
function rechercherDansAide() {
    const input = document.getElementById('aide-recherche-input');
    const clearBtn = document.getElementById('aide-recherche-clear');
    const resultatsDiv = document.getElementById('aide-recherche-resultats');
    const recherche = input.value.trim().toLowerCase();

    // Afficher/masquer le bouton X
    clearBtn.style.display = recherche ? 'block' : 'none';

    // Si recherche vide, tout réafficher
    if (!recherche) {
        reafficherToutesLesCartes();
        resultatsDiv.style.display = 'none';
        return;
    }

    // Rechercher dans toutes les cartes
    const cartes = document.querySelectorAll('#section-aide .carte');
    let nbResultats = 0;
    let cartesAvecResultats = [];

    cartes.forEach(carte => {
        // Retirer les surlignages précédents
        retirerSurlignage(carte);

        // Chercher dans le texte de la carte
        const texte = carte.textContent.toLowerCase();

        if (texte.includes(recherche)) {
            carte.style.display = 'block';

            // Extraire le titre de la carte
            var titreCarte = carte.querySelector('.carte-titre-bleu');
            var titreTexte = titreCarte ? titreCarte.textContent.trim().replace(/^[▶▼]\s*/, '').trim() : '';
            cartesAvecResultats.push({ element: carte, titre: titreTexte });

            // Surligner les occurrences
            nbResultats += surlignerTexte(carte, recherche);
        } else {
            carte.style.display = 'none';
        }
    });

    // Afficher les sous-sections contenant des résultats, masquer les autres
    const sousSections = document.querySelectorAll('#section-aide .sous-section');
    sousSections.forEach(section => {
        var aDesResultats = section.querySelectorAll('.carte[style*="display: block"]').length > 0;
        if (aDesResultats) {
            section.classList.add('active');
            var titre = section.querySelector('h2');
            if (titre) titre.style.display = '';
        } else {
            section.classList.remove('active');
        }
    });

    // Construire le HTML des résultats
    resultatsDiv.style.display = 'block';
    var html = '';

    if (cartesAvecResultats.length === 0) {
        html = '<span style="color:#dc3545;">Aucun résultat trouvé pour « ' + recherche + ' »</span>';
    } else {
        html = '<span style="color:#28a745;">' + nbResultats + ' occurrence(s) dans ' + cartesAvecResultats.length + ' carte(s) :</span>';
        html += '<div style="margin-top:6px; display:flex; flex-wrap:wrap; gap:6px; justify-content:center;">';
        cartesAvecResultats.forEach(function(item) {
            var id = item.element.id || '';
            html += '<button class="btn btn-secondaire btn-mini" data-action="allerVersCarte" data-param="' + id + '">' + item.titre + '</button>';
        });
        html += '</div>';
    }

    // Suggestions de synonymes
    var synonymes = trouverSynonymes(recherche);
    if (synonymes.length > 0) {
        html += '<div style="margin-top:8px; font-size:var(--taille-petit); color:var(--texte-secondaire, #8aa);">';
        html += 'Recherches similaires : ';
        html += synonymes.map(function(s) {
            var sEchappe = s.replace(/'/g, "\\'");
            return '<a href="#" data-prevent data-action="lancerRechercheSynonyme" data-param="' + sEchappe + '" style="color:var(--accent-primaire, #6aacb8); text-decoration:underline; cursor:pointer;">' + s + '</a>';
        }).join(' · ');
        html += '</div>';
    }

    resultatsDiv.innerHTML = html;
    resultatsDiv.style.color = '';
}

/**
 * Surligne le texte recherché dans un élément
 */
function surlignerTexte(element, recherche) {
    let nbOccurrences = 0;
    const regex = new RegExp('(' + recherche.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');

    // Parcourir tous les nœuds de texte
    const walker = document.createTreeWalker(
        element,
        NodeFilter.SHOW_TEXT,
        null,
        false
    );

    const nodesATraiter = [];
    let node;
    while (node = walker.nextNode()) {
        if (node.textContent.toLowerCase().includes(recherche)) {
            nodesATraiter.push(node);
        }
    }

    nodesATraiter.forEach(node => {
        const parent = node.parentNode;

        // Ne pas surligner dans les scripts ou styles
        if (parent.nodeName === 'SCRIPT' || parent.nodeName === 'STYLE') {
            return;
        }

        const texte = node.textContent;
        const fragments = texte.split(regex);

        if (fragments.length > 1) {
            const span = document.createElement('span');

            fragments.forEach((fragment, index) => {
                if (fragment.toLowerCase() === recherche.toLowerCase()) {
                    const mark = document.createElement('mark');
                    mark.textContent = fragment;
                    mark.style.backgroundColor = '#ffeb3b';
                    mark.style.padding = '2px 4px';
                    mark.style.borderRadius = '3px';
                    mark.style.fontWeight = 'bold';
                    mark.className = 'aide-surlignage';
                    span.appendChild(mark);
                    nbOccurrences++;
                } else if (fragment) {
                    span.appendChild(document.createTextNode(fragment));
                }
            });

            parent.replaceChild(span, node);
        }
    });

    return nbOccurrences;
}

/**
 * Retire tous les surlignages
 */
function retirerSurlignage(element) {
    const marks = element.querySelectorAll('mark.aide-surlignage');
    marks.forEach(mark => {
        const parent = mark.parentNode;
        parent.replaceChild(document.createTextNode(mark.textContent), mark);
        parent.normalize(); // Fusionner les nœuds de texte adjacents
    });
}

/**
 * Réaffiche toutes les cartes et sous-sections
 */
function reafficherToutesLesCartes() {
    // Réafficher toutes les cartes
    const cartes = document.querySelectorAll('#section-aide .carte');
    cartes.forEach(carte => {
        carte.style.display = '';
        retirerSurlignage(carte);
    });

    // Réafficher tous les titres de sous-sections
    const titres = document.querySelectorAll('#section-aide .sous-section h2');
    titres.forEach(titre => {
        titre.style.display = '';
    });

    // Restaurer la sous-section active originale
    const sousSections = document.querySelectorAll('#section-aide .sous-section');
    sousSections.forEach(ss => ss.classList.remove('active'));
    var idActive = (typeof sousSectionActive === 'string' && sousSectionActive.startsWith('aide-')) ? sousSectionActive : 'aide-commencer';
    var ssActive = document.getElementById(idActive);
    if (ssActive) ssActive.classList.add('active');
}

/**
 * Efface la recherche et réinitialise l'affichage
 */
function effacerRechercheAide() {
    const input = document.getElementById('aide-recherche-input');
    const clearBtn = document.getElementById('aide-recherche-clear');
    const resultatsDiv = document.getElementById('aide-recherche-resultats');

    input.value = '';
    clearBtn.style.display = 'none';
    resultatsDiv.style.display = 'none';
    reafficherToutesLesCartes();

    // Remettre le focus sur le champ
    input.focus();
}

/**
 * Scrolle vers une carte et l'ouvre si fermée
 * @param {string} carteId - ID de la carte (accordeon)
 */
function allerVersCarte(carteId) {
    var carte = document.getElementById(carteId);
    if (!carte) return;

    // Activer la sous-section parente si nécessaire
    var sousSection = carte.closest('.sous-section');
    if (sousSection && !sousSection.classList.contains('active')) {
        sousSection.classList.add('active');
    }

    // Ouvrir l'accordeon si fermé
    if (carte.classList.contains('ferme')) {
        var header = carte.querySelector('.accordeon-header');
        if (header && typeof toggleAccordeonV2 === 'function') {
            toggleAccordeonV2(header);
        }
    }

    // Scroller vers la carte
    carte.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Lance une recherche a partir d'un synonyme cliqué
 * @param {string} terme - Terme a rechercher
 */
function lancerRechercheSynonyme(terme) {
    var input = document.getElementById('aide-recherche-input');
    if (!input) return;
    input.value = terme;
    rechercherDansAide();
    input.focus();
}

// Amélioration UX : Focus sur le champ de recherche avec Ctrl+F ou Cmd+F
document.addEventListener('keydown', function(e) {
    // Vérifier si on est dans la section Aide
    const sectionAide = document.getElementById('section-aide');
    if (!sectionAide || !sectionAide.classList.contains('active')) {
        return;
    }

    // Ctrl+F ou Cmd+F
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        const input = document.getElementById('aide-recherche-input');
        if (input) {
            input.focus();
            input.select();
        }
    }

    // ESC pour effacer
    if (e.key === 'Escape') {
        const input = document.getElementById('aide-recherche-input');
        if (input && document.activeElement === input) {
            effacerRechercheAide();
        }
    }
});

// ===============================
// SECTION: Wrappers Phase 5b — mat-echelle (ex-ligne 17752)
// ===============================

// Wrapper: mat-echelle-id change (afficherPreviewEchelleMat + peuplerDropdownNoteMaximaleMat + sauvegarder)
// #1149, lot 3b (24 oct. 2026) : depuis le lot E1 (« tout s'enregistre au changement de champ »), ce menu
// était le seul de la fiche à ne rien écrire — l'échelle choisie se perdait si aucun autre champ ne
// changeait, et l'étape « Échelle » de la chaîne ne pouvait pas la suivre. Même chemin que ses voisins.
function onMatEchelleIdChange() {
    afficherPreviewEchelleMat();
    peuplerDropdownNoteMaximaleMat();
    sauvegarderConfigPratiqueMat();
}

// 29 nov. 2026 : les trois wrappers des catégories (mat-selection-nombre, mat-selection-ponderation,
// mat-obligatoires-ponderation) sont partis avec leurs fonctions ; les champs des deux cartes passent par
// onReglageDeuxBlocsChangeMat (pratiques-gestion.js).

// Wrapper: questions-filtre-categorie change (this.value -> el.value)
function changerFiltreCategorieFromEl(el) {
    if (typeof changerFiltreCategorie === 'function') {
        changerFiltreCategorie(el.value);
    }
}

// #358 (G4) : fonction de debug morte `debugLocalStorage()` RETIRÉE (zéro référence,
// branches vidées de leurs console.log ; lisait notamment la clé globale héritée
// `grillesTemplates`/`echellesTemplates`, désormais namespacée). Le diagnostic du
// localStorage passe par la skill `debug-localStorage`.

// ========================================
// EXPORT DES GRILLES D'ÉVALUATION
// ========================================
// SUPPRIMÉ : La fonction exporterGrilles() est maintenant dans js/grilles.js avec support CC

// ========================================
// EXPORT DES ÉCHELLES DE PERFORMANCE
// ========================================
// La fonction exporterEchelles() est définie dans js/echelles.js
// Elle exporte les échelles avec métadonnées CC BY-NC-SA 4.0

// ========================================
// EXPORT DES PRODUCTIONS
// ========================================
// La fonction exporterProductions() est définie dans js/productions.js
// Elle exporte toutes les productions avec métadonnées CC BY-NC-SA 4.0

// ========================================
// IMPORT DES GRILLES D'ÉVALUATION
// ========================================
// OBSOLÈTE : Cette fonction a été déplacée vers grilles.js (supporte nouveau format CC)
// La fonction importerGrilles() est maintenant chargée depuis grilles.js

// ========================================
// IMPORT DES ÉCHELLES DE PERFORMANCE
// ========================================
// OBSOLÈTE : Cette fonction a été déplacée vers echelles.js (supporte nouveau format CC)
// La fonction importerEchelles() est maintenant chargée depuis echelles.js

// ========================================
// IMPORT DES PRODUCTIONS
// ========================================
// OBSOLÈTE (8 jan 2026) : Cette fonction a été déplacée vers productions.js (supporte nouveau format CC)
// La fonction importerProductions() est maintenant chargée depuis productions.js
