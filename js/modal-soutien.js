/**
 * modal-soutien.js — Modale « Soutenir Labo Codex »
 *
 * Ouverte depuis le bouton cœur de l'entête (et l'item du popover mobile) via
 * data-action="ouvrirModalSoutien". Décrit les façons de contribuer au projet.
 *
 * Accessibilité : focus déplacé dans la modale à l'ouverture, restauré à la
 * fermeture ; fermeture à Échap et au clic sur l'arrière-plan (data-close-on-bg) ;
 * focus piégé (Tab/Shift+Tab cyclent dans la modale). CSP : zéro handler inline,
 * data-action uniquement. Aucune couleur en dur (classes/variables du design system).
 *
 * Liens externes en target="_blank" rel="noopener noreferrer".
 */
(function () {
    'use strict';

    let _elementFocusAvant = null;
    let _gestionnaireClavier = null;

    function _contenuHTML() {
        // Contenu statique (aucune donnée utilisateur → pas d'échappement requis).
        // Liens financiers : portail Codex Numeris (page durable /#/portal/support pour
        // le don ; signup yearly pour l'abonnement ; gift pour l'offrir).
        // CoP : la « CoP » du projet est un LIEN EXTERNE AQPC (pas une section interne),
        // donc l'item pointe directement vers l'inscription AQPC — destination réelle de
        // l'onglet CoP. Décision Grégoire (8 juin) : on garde ce lien tel quel ; pas de
        // bouton réciproque, faute de section CoP interne (§4 clos ainsi).
        //
        // LE BLOGUE D'ABORD (30 déc. 2026, texte de Grégoire, validé à 10 h 43) : son logo quitte le bas de l'accueil et le
        // blogue est présenté ici, sur toute la largeur. Il reste AVANT « Avec tes moyens » (10 sept. 2026) : les deux
        // abonnements sont deux niveaux du même abonnement au blogue, et ce bloc leur donne l'objet auquel se rattacher.
        return `
        <div id="modalSoutien" class="modal-overlay actif" style="z-index: 10000;" data-close-on-bg="fermerModalSoutien">
            <div class="modal-contenu modal-soutien" role="dialog" aria-modal="true" aria-labelledby="modalSoutien-titre">
                <button class="modal-fermer" data-action="fermerModalSoutien" aria-label="Fermer"><img src="icons/icon-close-window.svg" alt="" class="modal-close-icon"></button>
                <h3 class="modal-titre" id="modalSoutien-titre">Soutenir Luciole</h3>

                <p class="soutien-intro">Voici plusieurs façons de contribuer, selon ton temps, ta voix et tes moyens.</p>

                <section class="soutien-bloc soutien-blogue">
                    <img src="img/logo-codex-numeris.svg" alt="" class="soutien-blogue-logo" width="88" height="88">
                    <div class="soutien-blogue-corps">
                        <h4 class="soutien-bloc-titre">Le blogue Codex Numeris</h4>
                        <p class="soutien-blogue-devise">Réfléchir, expérimenter, partager.</p>
                        <p class="soutien-detail">Sur le blogue Codex Numeris, le développeur de Luciole documente et partage ses expérimentations, en classe et avec l'outil qu'il a créé. Il y aborde l'enseignement explicite, la notation alternative, la réponse à l'intervention, l'usage raisonné de l'intelligence artificielle et les enjeux technopolitiques. Tu y trouveras aussi des procédures et des astuces pour Luciole.</p>
                        <p class="soutien-detail">Grégoire Bédard enseigne la littérature au cégep depuis 1995. Il travaille sur le projet Luciole depuis l'hiver 2024.</p>
                        <div class="soutien-blogue-liens">
                            <a class="soutien-action" href="https://codexnumeris.org" target="_blank" rel="noopener noreferrer">Visiter le blogue</a>
                            <a class="soutien-action" href="https://codexnumeris.org/apropos/" target="_blank" rel="noopener noreferrer">En savoir plus sur la démarche</a>
                            <a class="soutien-action" href="https://codexnumeris.org/#/portal/signup/free" target="_blank" rel="noopener noreferrer">T'abonner gratuitement</a>
                        </div>
                    </div>
                </section>

                <div class="soutien-colonnes">
                    <div class="soutien-colonne">
                        <section class="soutien-bloc">
                            <h4 class="soutien-bloc-titre">Avec ton temps</h4>
                            <ul class="soutien-liste">
                                <li>
                                    <span class="soutien-action">Expérimenter l'application et en parler à tes collègues</span>
                                    <span class="soutien-detail">Les accompagner dans leurs propres essais.</span>
                                </li>
                                <li>
                                    <span class="soutien-action">Devenir un point de relais dans ton institution</span>
                                    <span class="soutien-detail">Faire connaître le projet dans d'autres départements ou établissements.</span>
                                </li>
                            </ul>
                        </section>
                    </div>

                    <div class="soutien-colonne">
                        <section class="soutien-bloc">
                            <h4 class="soutien-bloc-titre">Avec tes moyens</h4>
                            <p class="soutien-detail soutien-precision">L'abonnement gratuit et l'abonnement de soutien sont deux niveaux du même abonnement au blogue Codex Numeris.</p>
                            <ul class="soutien-liste">
                                <li>
                                    <a class="soutien-action" href="https://codexnumeris.org/#/portal/signup/68d7cf7691267900011c2b4c/yearly" target="_blank" rel="noopener noreferrer">Souscrire un abonnement de soutien au blogue</a>
                                    <span class="soutien-detail">24 $ par année. C'est cet abonnement qui finance Luciole.</span>
                                </li>
                                <li>
                                    <a class="soutien-action" href="https://codexnumeris.org/#/portal/gift" target="_blank" rel="noopener noreferrer">Offrir un abonnement de soutien au blogue</a>
                                    <span class="soutien-detail">À un·e collègue.</span>
                                </li>
                                <li>
                                    <a class="soutien-action" href="https://codexnumeris.org/#/portal/support" target="_blank" rel="noopener noreferrer">Faire un don</a>
                                </li>
                            </ul>
                        </section>
                    </div>
                </div>

                <p class="soutien-pied">Un commentaire, une question, ou une demande de présentation de l'application&nbsp;? Écris-nous à <a href="mailto:labo@codexnumeris.org">labo@codexnumeris.org</a>.</p>
            </div>
        </div>`;
    }

    function ouvrirModalSoutien() {
        if (document.getElementById('modalSoutien')) return; // déjà ouverte
        // (Le popover mobile se referme seul au clic sur un item — chrome-unifie.js.)

        _elementFocusAvant = document.activeElement;

        const container = document.createElement('div');
        container.innerHTML = _contenuHTML();
        document.body.appendChild(container);

        const overlay = document.getElementById('modalSoutien');
        if (!overlay) return;

        // Échap + piège du focus (Tab/Shift+Tab cyclent dans la modale).
        _gestionnaireClavier = function (event) {
            if (event.key === 'Escape') { fermerModalSoutien(); return; }
            if (event.key === 'Tab') {
                const focusables = overlay.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])');
                if (focusables.length === 0) return;
                const premier = focusables[0];
                const dernier = focusables[focusables.length - 1];
                if (event.shiftKey && document.activeElement === premier) {
                    event.preventDefault();
                    dernier.focus();
                } else if (!event.shiftKey && document.activeElement === dernier) {
                    event.preventDefault();
                    premier.focus();
                }
            }
        };
        document.addEventListener('keydown', _gestionnaireClavier);

        // Focus initial : le bouton de fermeture (premier élément focalisable).
        const fermer = overlay.querySelector('.modal-fermer');
        if (fermer) fermer.focus();
    }

    function fermerModalSoutien() {
        const overlay = document.getElementById('modalSoutien');
        if (overlay && overlay.parentElement) {
            overlay.parentElement.remove();
        }
        if (_gestionnaireClavier) {
            document.removeEventListener('keydown', _gestionnaireClavier);
            _gestionnaireClavier = null;
        }
        if (_elementFocusAvant && typeof _elementFocusAvant.focus === 'function') {
            _elementFocusAvant.focus();
        }
        _elementFocusAvant = null;
    }

    window.ouvrirModalSoutien = ouvrirModalSoutien;
    window.fermerModalSoutien = fermerModalSoutien;
})();
