/* ===============================
   MODULE: PAGE D'ACCUEIL
   « L'accueil épuré » (7 nov. 2026, consigne de Grégoire, esquisse 64) :
     - « À propos », repliable, qui porte aussi « Par où commencer ? » (les trois portes) ;
     - « Tâches » : neuf cartes, chacune dit où elle mène ;
     - pied de page à deux moitiés (l'application | Codex Numeris).
   Retirés : « Utilitaires » (Ton codex, Nouveautés) et « Aide » (Assistance, Données démo).
   Historique : V3 du 19 avril 2026 (ebauches-accueil.html), au journal git.

   Exports: afficherAccueil, initialiserAccueil, definirModeExpert
   =============================== */

(function() {
'use strict';

/**
 * Génère et affiche le contenu de la page d'accueil
 */
function afficherAccueil() {
    const conteneur = document.getElementById('accueil-contenu');
    if (!conteneur) return;
    // « Tes outils » (27 déc. 2026) : pendant qu'une carte est tenue ou glissée, le redessin attend le lâcher.
    if (window.AccueilOutils && window.AccueilOutils.remettreLeRedessin(afficherAccueil)) return;

    afficherAccueilContenu(conteneur);
}

/**
 * Génère la bannière de bienvenue, titrée « À propos » (ouverte par « Bienvenue dans Labo Codex ! »).
 *
 * Affichée à TOUS les utilisateurs, en permanence (accueil public par
 * défaut). Elle présente l'application, oriente vers l'onglet Cadre et
 * invite à rejoindre la Communauté de pratique Labo Codex hébergée par
 * l'AQPC.
 *
 * Historique : un encadré d'accès cadré 3-30 juin 2026 (refermage prévu
 * au 1er juillet) y avait été ajouté le 1er juin 2026. Le refermage a été
 * abandonné le 2 juin 2026 (Cloudflare Access désactivé sans date de
 * réactivation) ; l'encadré temporaire — avec sa logique de dates et sa
 * variante d'urgence J-7 — est remplacé par l'invitation permanente à la
 * CoP. Cf. DEPLOY.md v1.4 §3, ADR-008 (révision 2 juin 2026), BACKLOG.md #298.
 *
 * 27 août 2026 (#427/#508) : Cloudflare Access est réactivé le 1er septembre
 * 2026, porte ouverte (`Include → Everyone`) + OTP, session d'un mois — GESTE
 * POSÉ le 31 août 2026 à 08 h 36, la veille, pour être en place avant un cours
 * de 8 h. Le paragraphe ci-dessous est passé au présent le même jour ; il dit
 * le renouvellement du mois, parce que « valable un mois » se lisait comme une
 * date de péremption. La phrase d'avis (4e des 5 blocs du corps, avant
 * l'invitation à la CoP) a été doublée, du 27 au 31 août, d'un bandeau daté
 * (js/transitions.js, entrée `avis-identification-2026-09-01`), parce qu'un avis
 * vivant dans un accordéon repliable n'est pas lu.
 *
 * 31 août 2026 (#639) : le bandeau est RETIRÉ. Sa condition l'éteignait seule à
 * minuit, mais « s'éteint seul » est vrai pour l'écran et faux pour le dépôt —
 * l'entrée serait restée en place, invisible, sous un titre (« À partir du
 * 1ᵉʳ septembre ») qui annonçait au futur un geste déjà posé. Le paragraphe
 * ci-dessous, lui, PORTE SEUL l'information désormais : c'est le seul endroit
 * où le lecteur apprend comment l'accès fonctionne. Textes de référence au §8 de
 * `plans de travail/REFERMAGE-2026-09-01-cloudflare-access.md`.
 * Cf. ADR-008 (révision 27 août 2026), DEPLOY.md (révision v1.6).
 * Source texte d'origine : docs/refonte-textes/textes-manquants-bloc4.md
 * (validé 19 avril 2026).
 *
 * 14 octobre 2026 : texte réécrit par Grégoire (mots arrêtés par lui, recopiés tels
 * quels) ; la barre repliable s'intitule « À propos ». L'amorce « Ton courriel, une
 * fois par mois. » disparaît : le paragraphe d'accès est désormais sans amorce.
 *
 * 28 octobre 2026 : texte remplacé en entier par Grégoire (mots recopiés tels quels ; « 100 % » prend l'insécable (#1137) et les
 * « — » d'incise deviennent « – »). « Par où commencer ? » et la ligne de l'orthopédagogue
 * partent : les trois portes de l'encadré qui suit portent désormais ces entrées.
 *
 * 15 novembre 2026 : les quatre blocs et les deux paragraphes du bas sont remplacés (mots arrêtés avec Grégoire,
 * relayés par Cowork, recopiés tels quels ; insécables devant « : », « ? » et « ! »). Le lien « Tutoriels » part.
 */
// La question de l'orthopédagogue, que dit la porte du milieu : écrite une fois (sentinelle #846, B3).
const QUESTION_SERVICE_AIDE = motsNature('services-aide').question;   // 10 déc. 2026 : « Tu offres un service d’aide ? » (point unique : mots-nature.js)

/**
 * « À propos » se replie (Grégoire, 8 déc. 2026, 19 h 02) : ouvert la première fois, puis il garde le choix
 * de la personne (préférence `banniereAccueilRepliee`, globale, la même dans les trois vues). Remplace la
 * décision du 27 nov. (replié d'office dès qu'un trimestre existe). Aucune préférence n'est réécrite.
 */
function aproposReplie() {
    return (typeof obtenirPreference === 'function') && obtenirPreference('banniereAccueilRepliee') === true;
}

function genererPortesCommencer() {
    return `
                <div class="accueil-section-label">Par où commencer ?</div>
                <div class="accueil-portes" id="accueil-portes">
                    <div class="accueil-porte">
                        <div class="accueil-porte-titre">Tu enseignes ?</div>
                        <div class="accueil-porte-desc">Crée ton trimestre, ton cours et ton groupe, puis apporte ta grille d’évaluation.</div>
                        <button type="button" class="btn btn-principal accueil-porte-bouton" data-action="commencerParLeTrimestre">Commencer</button>
                    </div>
                    <div class="accueil-porte">
                        <div class="accueil-porte-titre">${QUESTION_SERVICE_AIDE}</div>
                        <div class="accueil-porte-desc">Décris ton service : son nom, la liste de tes étudiant·es et les dates de ton trimestre.</div>
                        <button type="button" class="btn btn-principal accueil-porte-bouton" data-action="naviguerAccueilCarte" data-param="suivi|suivi-rencontres">Commencer</button>
                    </div>
                    <div class="accueil-porte">
                        <div class="accueil-porte-titre">Tu es conseiller·ère pédagogique ?</div>
                        <div class="accueil-porte-desc">Explore un cours de démonstration déjà configuré, aux données fictives mais réalistes.</div>
                        <button type="button" class="btn btn-principal accueil-porte-bouton" data-action="explorerDonneesDemo">Explorer</button>
                    </div>
                </div>`;
}

/* « Aujourd'hui » (8 déc. 2026, décisions de Grégoire du 7 déc., 21 h 38, et du 8 déc., 5 h 50 et 8 h 05) :
   « À propos » en bas, en quatre colonnes. ↻ 8 déc., 19 h 13 (Grégoire) : « Par où commencer ? » (les trois métiers)
   toujours en bas de la page, sous « À propos », hors de la carte qui se replie. `portes` ne sert plus qu'à l'accueil
   de secours (sans « Aujourd'hui »).
   8 déc. 2026, 19 h 02 (Grégoire) : le même texte dans les trois vues (étendue, simple, orthopédagogie), écrit
   ici une seule fois ; `id` distingue les cartes, qui peuvent coexister dans la page. Repliable partout. La
   devise part : elle est dans le logo. */
function genererBanniereBienvenue(options) {
    const o = options || {};
    const quatreColonnes = !!o.quatreColonnes;
    const avecPortes = !quatreColonnes || !!o.portes;
    const id = o.id || 'banniere-bienvenue';
    const replie = aproposReplie();

    const html = `
        <div class="banniere-bienvenue carte ${replie ? 'est-replie' : ''}${quatreColonnes ? ' banniere-bienvenue--quatre' : ''}${o.classe ? ` ${o.classe}` : ''}" id="${id}">
            <h2 class="banniere-bienvenue-tete"><button type="button" class="banniere-bienvenue-toggle" data-action="basculerBanniereBienvenue" aria-expanded="${replie ? 'false' : 'true'}" aria-controls="${id}-corps">
                <span class="banniere-bienvenue-titre">À propos</span>
                <span class="banniere-chevron" aria-hidden="true"></span>
            </button></h2>
            <div id="${id}-corps" class="banniere-bienvenue-corps">
            <div class="apropos-colonnes">
                <section>
                    <h3 class="apropos-intertitre">Ce que fait l’application</h3>
                    <p>Tu enseignes et tu prépares tes cours, saisis les présences, évalues les travaux et gères les notes ? Tu accompagnes des étudiant·es dans un centre d’aide et tu planifies tes rencontres, notes leurs besoins et suis leurs progrès d’une session à l’autre ? Tu offres un service adapté et tu ouvres des dossiers, consignes tes interventions et documentes chaque épisode de service ? Luciole <strong>réunit ces gestes dans un seul outil</strong>, les garde en mémoire et tu peux y revenir quand tu veux.</p>
                </section>
                <section>
                    <h3 class="apropos-intertitre">Une intelligence 100 % biologique : la tienne</h3>
                    <p>Luciole a été conçue par un humain avec l’aide d’une intelligence artificielle, comme tu peux le faire pour tes cours, mais il n’y a <strong>aucune IA dans l’application</strong> : aucune décision n’est prise à ta place et tes données ne sont envoyées à aucune IA. Si tu pratiques une <strong>notation alternative</strong>, l’outil convertit tes résultats en note chiffrée finale, sans tableur. Il n’impose aucune pratique : tu le règles selon la tienne. Tes notes finales s’exportent aisément vers le système de gestion scolaire de ton collège.</p>
                </section>
                <section>
                    <h3 class="apropos-intertitre">Un outil indépendant et gratuit</h3>
                    <p>L’application fonctionne sur ton ordinateur, ta tablette et même ton téléphone. Pour passer de l’un à l’autre, tu utilises un fichier (le codex) que tu gardes sur une clé USB ou dans ton nuage personnel. Il n’y a <strong>ni frais, ni abonnement, ni publicité</strong>. Luciole (anciennement Labo Codex) est en bêta publique : ton expérience influence son développement. <button type="button" class="apropos-lien-texte" data-action="ouvrirModalRapportBug">Envoie tes commentaires</button> !</p>
                </section>
                <section>
                    <h3 class="apropos-intertitre">Un accès sécuritaire</h3>
                    <p>Comme Luciole est en développement, son accès est réservé. Tu donnes ton adresse courriel et le service de sécurité Cloudflare t’envoie un code pour entrer. Tes données Luciole ne transitent par <strong>aucun serveur</strong> : elles demeurent localement dans ton navigateur, protégées par ton mot de passe de session et tes sauvegardes. Seul un compteur de pages, sans cookie, relève les pages ouvertes pour voir quoi améliorer. <button type="button" class="apropos-lien-texte" data-action="ouvrirAideCompteur">En savoir plus</button></p>
                </section>
            </div>
            <div class="apropos-colonnes apropos-colonnes--aide apropos-avec-filet">
                <section class="apropos-aide">
                    <h3 class="apropos-intertitre">Besoin d’un coup de main ?</h3>
                    <p>L’aide est accessible dans l’application, sous « Assistance ». Des <strong>parcours assistés</strong> te montrent les gestes un à un. Des guides pédagogiques sont là si tu veux aller plus loin.</p>
                    <ul class="apropos-liens banniere-bienvenue-actions">
                    <li><button type="button" class="apropos-lien" data-action="ouvrirPanneauAssistance">Assistance</button></li>
                    <li><button type="button" class="apropos-lien" data-action="naviguerAccueilCarte" data-param="suivi|suivi-depistage">Guides pédagogiques</button></li>
                </ul>
                </section>
                <section class="apropos-aide">
                    <h3 class="apropos-intertitre">Une communauté de pratique</h3>
                    <p>L’Association québécoise de pédagogie collégiale (AQPC) héberge une communauté de pratique d’utilisateurs de Luciole. Ses membres réfléchissent ensemble à leur <strong>pratique</strong> et construisent du <strong>matériel</strong> didactique et disciplinaire à partager. Ça t’<a class="apropos-lien-texte" href="https://www.aqpc.qc.ca/fr/cop-labocodex" target="_blank" rel="noopener noreferrer">intéresse<span class="u-lecteur-ecran"> (s’ouvre dans un nouvel onglet)</span></a> ?</p>
                </section>
            </div>
            ${avecPortes ? `<div class="apropos-avec-filet">${genererPortesCommencer()}
            </div>` : ''}
            </div>
        </div>
    `;
    // La vue simple n'a pas de présences (Grégoire, 9 déc. 2026, 9 h 25) : la phrase les y tait ; le texte reste écrit une fois.
    return o.vueSimple ? html.replace('saisis les présences, ', '') : html;
}

/**
 * Replie ou déplie « À propos ». L'état (préférence UI globale, non namespacée par trimestre) est
 * mémorisé et appliqué à toutes les cartes « À propos » de la page (une par vue). Le <button> natif
 * gère Entrée/Espace et le focus ; seul le corps se masque, la barre de titre reste visible.
 * Le dispatcher passe le bouton touché ; sans lui, la carte de la vue étendue.
 */
function basculerBanniereBienvenue(bouton) {
    const source = (bouton && bouton.closest && bouton.closest('.banniere-bienvenue')) || document.getElementById('banniere-bienvenue');
    if (!source) return;
    const replie = !source.classList.contains('est-replie');
    document.querySelectorAll('.banniere-bienvenue').forEach((banniere) => {
        banniere.classList.toggle('est-replie', replie);
        const toggle = banniere.querySelector('.banniere-bienvenue-toggle');
        if (toggle) toggle.setAttribute('aria-expanded', replie ? 'false' : 'true');
    });
    if (typeof definirPreference === 'function') {
        definirPreference('banniereAccueilRepliee', replie);
    }
}

/**
 * Les neuf tâches (consigne du 7 nov. 2026) : où chacune mène est écrit en bas de sa carte.
 * Toutes naviguent ; « Adopter ta pratique » ouvre en plus l'assistant de pratique, sur sa page.
 */
const TACHES = [
    // Mène à Conception › Pratiques et y ouvre l'assistant (décision de Cowork, 7 nov. 2026).
    { action: 'ouvrirWizardPratique', icone: 'ico-acc-pratique', titre: 'Adopter ta pratique', desc: 'Construction de la note du cours, cumulative ou alternative.', chemin: 'Conception › Pratiques' },
    { param: 'conception|conception-carte', icone: 'ico-acc-planifier', titre: 'Planifier ton cours', desc: 'Alignement constructif des objectifs, leçons et évaluations.', chemin: 'Conception › Alignement' },
    { param: 'suivi|suivi-saisie', icone: 'ico-acc-presences', titre: 'Saisir les présences', desc: 'Absences, retards et notes de séance.', chemin: 'Suivi › Présences' },
    { param: 'evaluations|evaluations-importer', icone: 'ico-acc-importer', titre: 'Importer les productions reçues', desc: 'Fichiers PDF ou images des travaux d’étudiant·es.', chemin: 'Évaluation › Préparer' },
    { param: 'evaluations|evaluations-annoter', icone: 'ico-acc-annoter', titre: 'Annoter et évaluer', desc: 'Annotation, niveaux ou note par critère, rétroaction automatisée.', chemin: 'Évaluation › Annoter' },
    { param: 'suivi|suivi-groupe', icone: 'ico-acc-observer', titre: 'Observer le groupe', desc: 'Assiduité, complétion, performance et dépistage des difficultés d’apprentissage.', chemin: 'Suivi › Groupe' },
    { param: 'suivi|suivi-profil', icone: 'ico-acc-profil', titre: 'Consulter un profil', desc: 'Engagement, travaux, progression et accompagnement.', chemin: 'Suivi › Profils' },
    { param: 'suivi|suivi-interventions', icone: 'ico-acc-interventions', titre: 'Différencier les interventions', desc: 'Niveaux de besoin, rencontres et bilans.', chemin: 'Suivi › Interventions' },
    { param: 'suivi|suivi-rencontres', icone: 'ico-acc-rencontres', titre: 'Organiser tes rencontres', desc: motNature({ nature: 'service', typeService: 'centre-aide' }) + ' ou ' + motsNature('services-aide').typeAdaptes.toLowerCase() + ' : suivi en petit groupe ou en individuel.', chemin: 'Suivi › ' + motsNature('services-aide').parapluie }   // 2 déc. 2026 : le sous-onglet s'appelle « Orthopédagogie » (point unique : mots-nature.js)
];

function genererTache(t) {
    const action = t.action
        ? `data-action="${t.action}"`
        : `data-action="naviguerAccueilCarte" data-param="${t.param}"`;
    return `
            <div class="accueil-action" role="button" tabindex="0" ${action}>
                <div class="accueil-action-icone"><span class="accueil-icone-mask ${t.icone}"></span></div>
                <div class="accueil-action-titre">${t.titre}</div>
                <div class="accueil-action-desc">${t.desc}</div>
                <div class="accueil-action-chemin">${t.chemin}</div>
            </div>`;
}

/**
 * Contenu de la page d'accueil — « L'accueil épuré » (7 nov. 2026).
 *
 *   - « À propos », repliable : la devise, les quatre paragraphes sous leurs intertitres,
 *     les concepts (trois liens) et la CoP, puis « Par où commencer ? » et les trois portes
 *     (28 oct. 2026 ; la porte de l'orthopédagogie, consigne du 12 sept. — Grégoire : « Je veux
 *     que l'orthopédagogue sente qu'elle entre par la porte principale. »).
 *   - Tâches : neuf cartes.
 *   - Pied de page : l'application et sa version, Nouveautés (et sa pastille, 11 nov.) ; Codex Numeris et le blogue.
 * Retirés le 7 nov. : « Utilitaires » (Ton codex, Nouveautés) et « Aide » (Assistance, Données
 * démo). Ton codex et Assistance sont dans l'en-tête et son menu ; Nouveautés, au pied de page ;
 * la démo s'ouvre par « Explorer » et se quitte par le bandeau vert.
 *
 * Aucun style= inline — tout passe par les classes CSS de index.html.
 */
/**
 * « Clore définitivement » (24 déc. 2026) : un trimestre clos qui porte encore des noms est rappelé en tête de
 * l'accueil (décision de Grégoire, 8 h 41). Luciole ne détruit rien d'elle-même : le rappel offre le geste.
 */
function rappelDeCloture() {
    try {
        return window.ClotureTrimestre ? window.ClotureTrimestre.genererRappel() : '';
    } catch (e) {
        console.warn('[Accueil] rappel de clôture indisponible', e);
        return '';
    }
}

/**
 * Suivi longitudinal, lot C (26 déc. 2026) : tant qu'un suivi est « à fermer », l'accueil le rappelle (reformulation
 * approuvée par Grégoire, 9 h 14). Luciole ne ferme rien d'elle-même : le rappel mène à l'écran du geste.
 */
function rappelDesSuivis() {
    try {
        return window.registreLongitudinal ? window.registreLongitudinal.genererRappel() : '';
    } catch (e) {
        console.warn('[Accueil] rappel des suivis indisponible', e);
        return '';
    }
}

function afficherAccueilContenu(conteneur) {
    const version = window.VERSION_MAJEURE || '';
    // Le build à côté de la version (Grégoire, 11 nov. 2026 : « c'est le lieu le plus rapide pour l'identifier »), lu de
    // version.js (window.BUILD_ID, établi par init-inline.js) : celui du code chargé. Insécable : il ne se coupe pas.
    // « · 1111-1040 », le mot « build » pour le lecteur d'écran seulement : « (build …) » ne tenait pas sur la ligne de
    // « Nouveautés » à 820 et à 390 px (mesuré sous WebKit : 36 px de trop), que Grégoire veut sur une même ligne (10 nov.).
    const build = window.BUILD_ID || '';
    // « Aujourd'hui » (8 déc. 2026) : l'agenda de la
    // semaine, les trois blocs et les huit outils remplacent les tâches ; l'accueil d'avant (bannière, À propos) descend.
    let aujourdhui = '';
    try {
        if (window.AccueilAujourdhui && typeof window.AccueilAujourdhui.generer === 'function') aujourdhui = window.AccueilAujourdhui.generer();
    } catch (e) {
        console.warn('[Accueil] essai « Aujourd’hui » indisponible, retour aux tâches', e);
    }

    // Le passage à app.luciole.education (10 déc. 2026) : à la nouvelle adresse, l'espace vide, « Ouvrir un codex… »
    // vient d'abord. Partout ailleurs, la chaîne est vide (js/adresse-luciole.js décide).
    let arrivee = '';
    try {
        if (window.AdresseLuciole && typeof window.AdresseLuciole.genererArrivee === 'function') arrivee = window.AdresseLuciole.genererArrivee();
    } catch (e) {
        console.warn('[Accueil] bloc d’arrivée indisponible', e);
    }

    const rappelCloture = rappelDeCloture();
    const rappelSuivis = rappelDesSuivis();

    conteneur.innerHTML = `
        ${arrivee}
        ${rappelCloture}
        ${rappelSuivis}
        ${aujourdhui ? aujourdhui : `${genererBanniereBienvenue()}

        <div class="accueil-section-label">Tâches</div>
        <div class="accueil-grille-actions">
            ${TACHES.map(genererTache).join('')}
        </div>`}
        ${aujourdhui ? `${genererBanniereBienvenue({ quatreColonnes: true, portes: false })}
        <section class="accueil-portes-bas">${genererPortesCommencer()}</section>` : ''}

        <footer class="accueil-pied">
            <div class="accueil-pied-luciole">
            <img src="Logo/luciole-point-sur-sombre.svg" alt="" class="accueil-pied-logo accueil-pied-logo--luciole accueil-pied-logo--sombre" width="41" height="41"><img src="Logo/luciole-point-sur-clair.svg" alt="" class="accueil-pied-logo accueil-pied-logo--luciole accueil-pied-logo--clair" width="41" height="41">
            <p class="accueil-pied-ligne">
                <span class="accueil-pied-version">Luciole, bêta publique ${version}${build ? ` <span class="accueil-pied-build">· <span class="u-lecteur-ecran">build </span>${build}</span>` : ''}</span>
                <span class="accueil-pied-version-prete" hidden>– la <span></span> est prête. <button type="button" class="accueil-pied-recharger" data-action="rechargerPage">Recharger</button></span>
                <button type="button" class="accueil-pied-lien" data-action="afficherModalNouveautes">Nouveautés<span class="pastille-nouveautes" data-annonce=" (disponibles)"></span></button>
            </p>
            </div>
            <div class="accueil-pied-codex-numeris">
                <a href="https://codexnumeris.org" target="_blank" rel="noopener noreferrer" class="accueil-pied-logo-link">
                    <img src="img/logo-codex-numeris.svg" alt="Codex Numeris, le blogue (s’ouvre dans un nouvel onglet)" class="accueil-pied-logo">
                </a>
                <span class="accueil-pied-tagline">Réfléchir, expérimenter, partager.</span>
            </div>
        </footer>
    `;

    // 11 nov. 2026 (Grégoire, 7 h 25) : la pastille d'« Accueil » se répète à côté de « Nouveautés »,
    // qui dit pourquoi elle est là. Le pied vient d'être redessiné : l'allumer selon l'état courant.
    if (typeof mettreAJourPastille === 'function') mettreAJourPastille();
    // De même pour « la … est prête. Recharger » (29 déc. 2026) : js/init-inline.js sait si une version attend.
    if (typeof mettreAJourMentionVersionPrete === 'function') mettreAJourMentionVersionPrete();
}

/**
 * Active ou désactive le mode expert (ouvrir direct sur tableau de bord)
 */
function definirModeExpert(actif) {
    definirPreference('modeExpert', !!actif);
}

/**
 * Initialise le module accueil
 * Appelé par main.js au démarrage
 */
function initialiserAccueil() {
    // Charger l'état du checkbox mode expert si la section réglages est présente
    const checkbox = document.getElementById('checkbox-mode-expert');
    if (checkbox) {
        checkbox.checked = !!obtenirPreference('modeExpert');
    }

    // 13 déc. 2026 (Grégoire, 1.273.5 : « En attente » vide alors que des travaux attendent) : l'accueil se dessine
    // au démarrage (main.js), avant `db-ready`. Une clé de plus de 25 Ki (évaluations, productions…) ne vit alors
    // qu'en IndexedDB et `getSync` rend sa valeur par défaut. On redessine l'accueil quand la base est prête, et à
    // chaque `db-ready` qui suit (après un import), s'il est à l'écran.
    if (typeof window.auDbPret === 'function') window.auDbPret(redessinerAccueilSiVisible, { once: false });

    montrerBandeauNavigateurAncien();
}

/**
 * Navigateur trop ancien (23 déc. 2026, lot « machines modestes »). Luciole ne sait pas si le navigateur reçoit
 * encore des mises à jour : elle constate seulement qu'il lui manque `color-mix()` ou `:has()`, le seuil de la
 * mesure du 20 déc. (Chrome et Edge 111, Safari 16.2, Firefox 121). Les couleurs de repli gardent l'écran lisible ;
 * le bandeau le dit avec calme, sur l'accueil, une fois par ouverture.
 * Écrit en syntaxe ancienne (var, function) et sans rien supposer : ce code doit tourner là où le reste peine.
 * @param {Function|undefined} supports - `CSS.supports` du navigateur, ou rien s'il n'existe pas
 * @returns {boolean}
 */
function navigateurTropAncien(supports) {
    if (typeof supports !== 'function') return true;
    try {
        return !supports('color', 'color-mix(in srgb, red, blue)') || !supports('selector(:has(*))');
    } catch (e) {
        return true;
    }
}

var bandeauNavigateurAncienFerme = false;   // le temps de cette ouverture seulement : rien n'est écrit chez la personne

function montrerBandeauNavigateurAncien() {
    var bandeau = document.getElementById('bandeau-navigateur-ancien');
    if (!bandeau || bandeauNavigateurAncienFerme) return;
    var supports = window.CSS && typeof window.CSS.supports === 'function'
        ? function (a, b) { return b === undefined ? window.CSS.supports(a) : window.CSS.supports(a, b); }
        : undefined;
    if (navigateurTropAncien(supports)) bandeau.classList.remove('u-hide');
}

function fermerBandeauNavigateurAncien() {
    var bandeau = document.getElementById('bandeau-navigateur-ancien');
    bandeauNavigateurAncienFerme = true;
    if (bandeau) bandeau.classList.add('u-hide');
}

/** Redessine l'accueil s'il est la section à l'écran ; ne fait rien ailleurs. */
function redessinerAccueilSiVisible() {
    if (typeof sectionActive !== 'undefined' && sectionActive !== 'accueil') return;
    afficherAccueil();
}

/* ===============================
   WRAPPERS DELEGATION (Phase 5)
   =============================== */

/** Navigation accueil : section + sous-section avec délai */
function naviguerAccueilCarte(sectionEtSousSection) {
    var parts = sectionEtSousSection.split('|');
    var section = parts[0];
    var sousSection = parts[1];
    afficherSection(section);
    if (sousSection) {
        setTimeout(function() { afficherSousSection(sousSection); }, 100);
    }
    // Règle SPA (CLAUDE.md) : après le changement de vue, déplacer le focus vers
    // le conteneur de la nouvelle section (utile aux utilisateurs clavier).
    setTimeout(function() { deplacerFocusVersSection(section); }, sousSection ? 150 : 60);
}

/**
 * Déplace le focus clavier vers le conteneur de la section affichée (règle SPA).
 * Échec gracieux si la section est absente. tabindex=-1 rend le conteneur
 * focusable par script sans l'ajouter à l'ordre de tabulation.
 */
function deplacerFocusVersSection(section) {
    var cible = document.getElementById('section-' + section);
    if (!cible) return;
    if (!cible.hasAttribute('tabindex')) cible.setAttribute('tabindex', '-1');
    cible.focus();
}

/**
 * Porte « Tu enseignes ? » : le parcours « Mettre ta classe en place » (js/parcours-classe.js,
 * lot « Les deux parcours », partie 2, 9 nov. 2026). Il ouvre Cadre › Trimestre et ses blocs
 * lui-même, à la première étape non faite ; avant lui, cette porte ouvrait l'accordéon Trimestre.
 */
function commencerParLeTrimestre() {
    const classe = window.Assistance.parcours().find(function(p) { return p.id === 'classe'; });
    if (classe) classe.lancer();
}

/**
 * Porte « Tu es conseiller·ère pédagogique ? » : entre dans la démo. `activerModeDemo` porte
 * la garde de l'import (T7) ; si la démo est déjà active, rien n'est réactivé. On en sort par
 * « Quitter la démo », dans le bandeau vert (la case « Données démo » est retirée le 7 nov.).
 * La ligne « Explorer la démo » du menu de l'en-tête appelle cette même fonction (16 nov. 2026, #1283).
 */
async function explorerDonneesDemo() {
    if (typeof estEnModeDemo === 'function' && estEnModeDemo()) return;
    // 14 déc. 2026 (Grégoire) : depuis la vue d'orthopédagogie, la démo s'ouvre sur SON service d'orthopédagogie fictif,
    // et la vue reste à l'écran. La bulle « Tu es dans la démo » n'y paraît pas : sa visite est celle de l'enseignement.
    var depuisLaVueOrtho = typeof document !== 'undefined' && !!document.body && document.body.classList.contains('vue-ortho');
    if (typeof activerModeDemo === 'function') await activerModeDemo();
    if (depuisLaVueOrtho) { await ouvrirLeServiceDeLaDemo(); return; }
    // La bulle « Tu es dans la démo », à CHAQUE entrée tant que la personne n'a touché aucun de ses deux boutons
    // (`aideDemoVue`, écrite par ces boutons seuls : voir plus bas) ; rien si la démo n'est pas entrée (un import en cours
    // l'empêche). Elle paraît que l'aide dans les pages soit allumée ou non : c'est une information d'entrée, pas une
    // aide de page.
    if (!(typeof estEnModeDemo === 'function' && estEnModeDemo())) return;
    if (typeof obtenirPreference !== 'function' || obtenirPreference('aideDemoVue') === true) return;
    // Un parcours déjà à l'écran garde sa bulle : la lancer le fermerait sans son `surQuitter`. La bulle d'entrée
    // paraîtra à une prochaine entrée.
    var moteur = window.ParcoursMoteur;
    if (!moteur || typeof moteur.lancer !== 'function' || moteur.actif()) return;
    montrerBulleEntreeDemo();
}

/**
 * Le service d'orthopédagogie fictif de la démo devient le contexte actif (14 déc. 2026) : son groupe-cours est celui de la
 * démo dont le cours est un service (js/pack-demo-10.js, `serviceOrthopedagogie`). Rien si la démo n'est pas entrée (un
 * import en cours l'empêche) ou si elle n'a pas de service. La vue d'orthopédagogie se déduit du contexte
 * (js/orthopedagogie/hote-orthopedagogie.js) : rien d'autre à poser.
 */
async function ouvrirLeServiceDeLaDemo() {
    if (!(typeof estEnModeDemo === 'function' && estEnModeDemo())) return;
    var cours = db.getSync('cours', []) || [];
    var estService = function(id) { return cours.some(function(c) { return c && c.id === id && typeof estCoursService === 'function' && estCoursService(c); }); };
    var gc = (db.getSync('demo_groupesCours', []) || []).find(function(g) { return g && g.id && estService(g.coursId); });
    if (!gc || typeof changerGroupeCoursActifV2 !== 'function') return;
    await changerGroupeCoursActifV2(gc.id);
    if (typeof peuplerDropdownGroupeCoursActif === 'function') {
        try { await peuplerDropdownGroupeCoursActif(); } catch (e) { console.warn('[Démo] en-tête non rafraîchi :', e); }
    }
}

/* =================================================================
   LA BULLE D'ENTRÉE DANS LA DÉMO (30 nov. 2026, mandat « L'entrée dans la démo en une bulle » ; audit des fenêtres
   d'aide, plans de travail/AUDIT-2026-11-30-fenetres-aide.md, constats C01 à C03).
   Elle remplace la fenêtre « Données démo » (fiche `accueil-donnees-demo`), qui s'ouvrait par-dessus l'écran à la
   première entrée (Lot 3, 7 nov. 2026) : elle couvrait 40 % de l'iPad en portrait, demandait de toucher « Explorer »,
   geste déjà fait, et ses comptes étaient faux depuis le second groupe de la démo. La fiche reste joignable depuis la
   section Aide (« Prendre en main l'application »).
   UNE bulle du moteur des parcours (js/parcours-moteur.js), dans sa forme de carte (`sansRang`, comme la carte de
   js/materiel-aide.js) : même apparence que les bulles des parcours, sans voile, rien de bloqué derrière, gardée dans
   l'écran par le moteur (son filet, la rotation, le clavier). Elle désigne la bande verte « Mode démonstration », que
   son texte nomme : le moteur l'en tient éloignée et une flèche fait le lien (sa règle, Grégoire, 11 nov. 2026).
   Ni « n sur N », ni lien de sortie, ni croix : ses deux boutons.
   ELLE REVIENT TANT QU'AUCUN BOUTON N'EST TOUCHÉ (Grégoire, 1er déc. 2026, 13 h 04, après son essai sur l'iPad dans
   l'aperçu n° 74 : sortie de la démo sans toucher la bulle, elle ne revenait plus). La bulle paraît à chaque entrée par
   « Explorer » tant que la personne n'a touché ni « Commencer la visite » ni « Explorer seul·e » ; seul ce toucher est
   un choix, et seul il écrit `aideDemoVue` (`choisir`). Ne comptent pas comme un choix, et n'écrivent rien : Échap, qui
   ferme la bulle ; la sortie de la démo pendant qu'elle est à l'écran, qui la ferme (`verifier`) ; un autre parcours
   lancé par-dessus ; un rechargement ; un changement d'écran (la bulle reste alors à l'écran). La clé garde son nom :
   elle disait « la fenêtre « Données démo » a été vue » (jusqu'au 30 nov.), elle dit maintenant « l'entrée dans la
   démo est réglée », et qui la porte déjà (il a vu l'ancienne fenêtre) ne revoit pas la bulle ; rien n'est écrit chez
   lui.
   « Commencer la visite » lance « Découvrir » à sa première bulle. La démo étant ouverte par la personne, le parcours
   le retient (`demoDejaOuverte`, js/parcours-decouvrir.js) : « Quitter le parcours » la laisse ouverte. Quand c'est
   « Découvrir » qui ouvre la démo (par activerModeDemo, pas par cette fonction), la bulle ne paraît pas.
   ================================================================= */

// Textes acceptés par Grégoire le 30 nov. 2026, 16 h 43, posés mot pour mot (ils s'adressent à l'enseignant·e).
// Le moteur pose les insécables (devant « : » et dans « ») à l'affichage. Banc : tests/integration/entree-demo-2026-11-30.spec.js.
var BULLE_ENTREE_DEMO = {
    titre: 'Tu es dans la démo',
    lignes: [
        'La démo contient des cours fictifs, déjà remplis, à part de tes vraies données.',
        'Ce que tu fais dans la démo est provisoire : une nouvelle version de la démo le remplace.',
        'Pour sortir de la démo, touche « Quitter la démo » dans la bande verte, au bas de l\'écran. Tes vraies données reviennent telles quelles.',
        'La visite « Découvrir » te montre, en quelques bulles, ce que l\'application fait d\'une classe.'
    ],
    commencer: 'Commencer la visite',
    seul: 'Explorer seul·e'
};

/** La bande verte « Mode démonstration », par son contenu (le texte et « Quitter la démo ») : la pleine largeur n'est pas une cible. */
function bandeDeLaDemo() {
    var b = document.querySelector('#bandeau-demo .bandeau-demo-contenu');
    return b && b.getClientRects().length ? [b] : [];
}

var DEF_ENTREE_DEMO = {
    id: 'entree-demo',
    sansRang: true,   // une carte, pas un parcours : ni « 1 sur 1 », ni entrée « Parcours N », ni phrase de la poignée
    etapes: [{
        titre: BULLE_ENTREE_DEMO.titre,
        texte: '',
        // La troisième ligne nomme la bande : elle la montre (une flèche y va, la bulle l'évite). Dans une bulle à lignes,
        // le moteur ne trace de flèches que vers ce que ses lignes montrent (`designe`, js/parcours-moteur.js).
        lignes: function () {
            return BULLE_ENTREE_DEMO.lignes.map(function (t, i) { return i === 2 ? { texte: t, montre: bandeDeLaDemo } : { texte: t }; });
        },
        // La page ne défile pas à l'ouverture (`centre`, hors téléphone) : la bande est fixée au bas de l'écran, le moteur
        // ferait défiler la page pour l'« amener » sous l'en-tête, sans la bouger, et l'en-tête sortirait de l'écran.
        centre: true,
        sansSortie: true,
        // Deux boutons de même poids (la règle des fins de parcours, 20 nov. 2026 : rien n'est mis en avant).
        boutons: [
            { libelle: BULLE_ENTREE_DEMO.commencer, action: commencerLaVisiteDeLaDemo },
            { libelle: BULLE_ENTREE_DEMO.seul, action: explorerSeulDansLaDemo }
        ]
    }]
};

function montrerBulleEntreeDemo() {
    var moteur = window.ParcoursMoteur;
    if (!moteur || typeof moteur.lancer !== 'function') return;
    moteur.lancer(DEF_ENTREE_DEMO, {
        surEchap: fermerBulleEntreeDemo,
        verifier: function () { return typeof estEnModeDemo === 'function' && estEnModeDemo(); }
    });
}

/** Ferme la bulle sans rien retenir (Échap) : elle reviendra à la prochaine entrée. */
function fermerBulleEntreeDemo() {
    var moteur = window.ParcoursMoteur;
    if (moteur && moteur.joue(DEF_ENTREE_DEMO)) moteur.fermer();
}

/** Un des deux boutons est touché : c'est un choix, la bulle ne reviendra plus. */
function choisir() {
    if (typeof definirPreference === 'function') definirPreference('aideDemoVue', true);
    fermerBulleEntreeDemo();
}

/** « Explorer seul·e » : la bulle se ferme, et ne reviendra plus ; rien d'autre. */
function explorerSeulDansLaDemo() {
    choisir();
}

/** « Commencer la visite » : la bulle se ferme (et ne reviendra plus), « Découvrir » part de sa première bulle, dans la démo déjà ouverte. */
function commencerLaVisiteDeLaDemo() {
    choisir();
    var a = window.Assistance;
    var decouvrir = a && typeof a.parcours === 'function'
        ? a.parcours().find(function (p) { return p.id === 'decouvrir'; }) : null;
    if (decouvrir) decouvrir.lancer(0);
}

/**
 * « Adopter ta pratique » (décision de Cowork, 7 nov. 2026) : mène à Conception › Pratiques, puis y ouvre
 * l'assistant en fenêtre — en le fermant, on est sur la page que la carte annonce. Le délai suit celui de
 * commencerParLeTrimestre : la sous-section doit être affichée avant l'ouverture.
 */
function ouvrirWizardPratique() {
    naviguerAccueilCarte('conception|conception-pratiques-notation');
    setTimeout(function() {
        if (typeof ouvrirWizardV2 === 'function') ouvrirWizardV2();
    }, 200);
}

// === EXPORTS ===
window.afficherAccueil = afficherAccueil;
window.initialiserAccueil = initialiserAccueil;
window.redessinerAccueilSiVisible = redessinerAccueilSiVisible;
window.definirModeExpert = definirModeExpert;
window.naviguerAccueilCarte = naviguerAccueilCarte;
window.basculerBanniereBienvenue = basculerBanniereBienvenue;
window.genererBanniereBienvenue = genererBanniereBienvenue;   // la vue simple et l'accueil d'orthopédagogie la lisent (8 déc. 2026)
window.ouvrirWizardPratique = ouvrirWizardPratique;
window.fermerBandeauNavigateurAncien = fermerBandeauNavigateurAncien;
window.navigateurTropAncien = navigateurTropAncien;   // fonction pure, lue par son banc
window.commencerParLeTrimestre = commencerParLeTrimestre;
window.explorerDonneesDemo = explorerDonneesDemo;
// Pour les bancs : la bulle d'entrée telle qu'elle est posée (ses textes, sa définition, que `ParcoursMoteur.joue` reconnaît).
window.BulleEntreeDemo = { textes: BULLE_ENTREE_DEMO, definition: DEF_ENTREE_DEMO };

})();
