/* ===============================
   LA DEUXIÈME BARRE EN MODE ÉVALUER (1.276, lot B)
   =============================== */

// Consigne du 14 déc. 2026 (maquette `MAQUETTE-deux-barres`, mode Évaluer). La colonne « Paramètres » disparaît : ses
// commandes montent dans la deuxième barre, à droite du bouton de mode. De gauche à droite : Verrouiller, « Effacer la
// saisie », Intégrité (menu), Incomplet (case), Jeton (menu), Paramètres (menu : grille, échelle, cartouche).
//
// ⚠ LES NŒUDS SONT DÉPLACÉS, JAMAIS RECRÉÉS : `evaluation*.js` les retrouve par leurs ids (`btnVerrouillerEvaluation`,
// `travailEnCours`, `optionsJetons`, `selectGrille1`…). Chacun retient sa place d'origine (`_origines`) et y retourne
// quand le mode Évaluer se ferme (`demonter`) : le formulaire SANS copie (#868) garde son panneau « Paramètres » entier.
// Le menu Intégrité, lui, ne déplace pas `#statutIntegrite` : il en liste les options en boutons (un toucher au lieu
// de deux) et écrit dans le menu d'origine, avec son `change`. Les mots des options sont lus dans le menu : aucune
// liste à tenir ici.
//
// Les faces des boutons (le statut d'intégrité, le jeton appliqué, la grille et l'échelle) suivent l'évaluation
// affichée : `rafraichir` est rappelée à chaque `change` du formulaire, et quand la liste des critères ou celle des
// jetons est réécrite (un chargement pose des valeurs sans émettre de `change`).
(function() {
    'use strict';

    const ID_ZONE = 'travaux-barre2-evaluer';
    const TEXTE_AUCUN_JETON = 'Aucun';
    const TEXTE_PARAMETRES_A_CHOISIR = 'À choisir';

    /** @type {Array<{noeud: Node, parent: Node, suivant: Node|null}>} */
    let _origines = [];
    let _observateur = null;
    let _rafraichissementPrevu = false;

    function _el(id) { return document.getElementById(id); }

    /** Déplace un nœud dans `cible` en retenant d'où il vient. Rien si l'un des deux manque. */
    function _deplacer(noeud, cible) {
        if (!noeud || !cible) return;
        _origines.push({ noeud: noeud, parent: noeud.parentNode, suivant: noeud.nextSibling });
        cible.appendChild(noeud);
    }

    /** Un bouton à menu : son nom en petit, le choix courant dessous, et le menu qu'il ouvre. */
    function _htmlBoutonMenu(nom, etiquette, titre) {
        return '<div class="barre2-ancre">'
            + '<button class="barre2-btn barre2-choix" id="travaux-barre2-' + nom + '" data-action="travauxOutils.basculerMenuBarre" data-param="' + nom + '"'
            + ' aria-haspopup="true" aria-expanded="false" title="' + titre + '">'
            + '<small class="barre2-choix-nom">' + etiquette + '</small><span class="barre2-choix-valeur" id="travaux-barre2-' + nom + '-valeur"></span>'
            + '<span class="barre2-fleche" aria-hidden="true">\u25BE</span></button>'
            + '<div class="barre2-pop barre2-pop-eval" id="travaux-barre2-pop-' + nom + '" data-menu="' + nom + '"></div></div>';
    }

    /** Le squelette de la zone : des places vides, que `monter` remplit avec les nœuds du panneau. */
    function _htmlZone() {
        // Le dessin de la barre d'Annoter (Grégoire, 15 déc.) : les boutons semblables soudés dans une bande arrondie,
        // un triangle sur chacun de ceux qui ouvrent un choix. Les trois menus font la série ; la case « Incomplet »
        // passe devant eux pour ne pas la couper.
        return '<span class="barre2-verrou" id="travaux-barre2-eval-verrou"></span>'
            + '<span class="barre2-place" id="travaux-barre2-eval-effacer"></span>'
            + '<span class="barre2-place" id="travaux-barre2-eval-incomplet"></span>'
            + '<div class="barre2-bande">' + _htmlBoutonMenu('integrite', 'Intégrité', 'Intégrité académique')
            + _htmlBoutonMenu('jeton', 'Jeton', 'Appliquer un jeton')
            + _htmlBoutonMenu('parametres', 'Paramètres', 'Paramètres') + '</div>'
            + '<span class="barre2-libre" id="travaux-barre2-eval-libre" aria-hidden="true"></span>';
    }

    /** Les options de `#statutIntegrite`, en boutons : lues dans le menu d'origine, jamais recopiées. */
    function _remplirListeIntegrite() {
        const liste = _el('travaux-barre2-liste-integrite');
        const select = _el('statutIntegrite');
        if (!liste || !select) return;
        liste.textContent = '';
        Array.from(select.options).forEach(function(option) {
            const bouton = document.createElement('button');
            bouton.type = 'button';
            bouton.className = 'barre2-option';
            bouton.setAttribute('role', 'option');
            bouton.setAttribute('data-action', 'travauxBarreEvaluer.choisirIntegrite');
            bouton.setAttribute('data-param', option.value);
            bouton.textContent = option.textContent;
            liste.appendChild(bouton);
        });
    }

    /** Le geste d'une option du menu Intégrité : écrit dans le menu d'origine, qui porte la règle (`changerStatutIntegrite`). */
    function choisirIntegrite(valeur) {
        const select = _el('statutIntegrite');
        if (!select || select.disabled || select.value === valeur) return;
        select.value = valeur;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        // « Recevable » n'a rien d'autre à régler ; les autres ouvrent les notes (et le sort d'une non recevable).
        if (valeur === 'recevable' && window.travauxOutils) window.travauxOutils.fermerMenusBarre();
    }

    function _texteOption(select) {
        const option = select && select.value ? select.options[select.selectedIndex] : null;
        return option ? option.textContent.trim() : '';
    }

    /** Les jetons cochés, par leur nom à l'écran ; « Aucun » sinon. */
    function _texteJeton() {
        const noms = Array.from(document.querySelectorAll('#optionsJetonsContenu input[type="checkbox"]:checked')).map(function(c) {
            const rangee = c.closest('div');
            const titre = rangee ? rangee.querySelector('.badge-jeton-titre') : null;
            return titre ? titre.textContent.trim() : '';
        }).filter(Boolean);
        return noms.length ? noms.join(', ') : TEXTE_AUCUN_JETON;
    }

    function _ecrire(id, texte) {
        const el = _el(id);
        if (el && el.textContent !== texte) el.textContent = texte;
    }

    /** Les faces des boutons disent l'évaluation affichée. Sans effet si la barre n'est pas montée. */
    function rafraichir() {
        if (!estMontee()) return;
        const integrite = _el('statutIntegrite');
        const btnIntegrite = _el('travaux-barre2-integrite');
        if (integrite && btnIntegrite) {
            _ecrire('travaux-barre2-integrite-valeur', _texteOption(integrite));
            btnIntegrite.classList.toggle('barre2-choix-alerte', integrite.value !== 'recevable');
            document.querySelectorAll('#travaux-barre2-liste-integrite .barre2-option').forEach(function(b) {
                const choisi = b.getAttribute('data-param') === integrite.value;
                b.classList.toggle('actif', choisi);
                b.setAttribute('aria-selected', choisi ? 'true' : 'false');
                b.disabled = integrite.disabled;
            });
        }
        _ecrire('travaux-barre2-jeton-valeur', _texteJeton());
        const grille = _texteOption(_el('selectGrille1'));
        const echelle = _texteOption(_el('selectEchelle1'));
        _ecrire('travaux-barre2-parametres-valeur', grille ? grille + (echelle ? ' · ' + echelle : '') : TEXTE_PARAMETRES_A_CHOISIR);
    }

    function _prevoirRafraichissement() {
        if (_rafraichissementPrevu) return;
        _rafraichissementPrevu = true;
        requestAnimationFrame(function() { _rafraichissementPrevu = false; rafraichir(); });
    }

    function _surveiller() {
        _observateur = new MutationObserver(_prevoirRafraichissement);
        ['listeCriteresGrille1', 'optionsJetonsContenu'].forEach(function(id) {
            const el = _el(id);
            if (el) _observateur.observe(el, { childList: true, subtree: true });
        });
        // Le gel d'une évaluation verrouillée passe par `disabled` : les options du menu Intégrité le suivent.
        const integrite = _el('statutIntegrite');
        if (integrite) _observateur.observe(integrite, { attributes: true, attributeFilter: ['disabled'] });
    }

    function estMontee() {
        const zone = _el(ID_ZONE);
        return !!zone && !!zone.firstElementChild;
    }

    /**
     * Monte les commandes de « Paramètres » dans la deuxième barre. Rend false si la barre n'est pas à l'écran (le
     * formulaire sans copie n'a pas de visionneuse) ou si elle est déjà montée.
     */
    function monter() {
        const zone = _el(ID_ZONE);
        if (!zone || estMontee()) return false;
        zone.innerHTML = _htmlZone(); // security-ok: HTML de l'application, constantes seulement, aucune donnée

        _deplacer(_el('btnVerrouillerEvaluation'), _el('travaux-barre2-eval-verrou'));
        _deplacer(_el('btnEffacerSaisie'), _el('travaux-barre2-eval-effacer'));
        _deplacer(_el('caseTravailEnCours'), _el('travaux-barre2-eval-incomplet'));

        const popIntegrite = _el('travaux-barre2-pop-integrite');
        popIntegrite.innerHTML = '<div class="travaux-palette-label">Intégrité académique</div>' // security-ok: constante
            + '<div class="barre2-liste" id="travaux-barre2-liste-integrite" role="listbox" aria-label="Intégrité académique"></div>';
        _remplirListeIntegrite();
        _deplacer(_el('divSortNonRecevable'), popIntegrite);
        _deplacer(_el('divNotesIntegrite'), popIntegrite);

        _deplacer(_el('optionsJetons'), _el('travaux-barre2-pop-jeton'));

        const popParametres = _el('travaux-barre2-pop-parametres');
        popParametres.innerHTML = '<div class="travaux-palette-label">Paramètres</div>'; // security-ok: constante
        // `travaux-eval-correction` : les menus du groupe, de l'élève et de la production, cachés ; `travauxUI` les montre
        // quand une copie n'a pas de production, et ouvre alors ce menu.
        ['travaux-eval-correction', 'groupeGrilleEval','groupeEchelleEval', 'groupeCartoucheEval', 'groupeStatutRemiseEval'].forEach(function(id) {
            _deplacer(_el(id), popParametres);
        });

        // #1010 — le signal « consignes non transmises » vivait dans la colonne : il passe en tête de l'Évaluation.
        const corpsEvaluation = document.querySelector('#travaux-eval-droite .travaux-panneau-corps');
        const signal = _el('travaux-eval-signal-consignes');
        if (signal && corpsEvaluation) {
            _origines.push({ noeud: signal, parent: signal.parentNode, suivant: signal.nextSibling });
            corpsEvaluation.insertBefore(signal, corpsEvaluation.firstChild);
        }

        _surveiller();
        rafraichir();
        return true;
    }

    /** Rend chaque nœud à sa place d'origine, dans l'ordre inverse, et vide la zone. */
    function demonter() {
        if (_observateur) { _observateur.disconnect(); _observateur = null; }
        if (window.travauxOutils && window.travauxOutils.fermerMenusBarre) window.travauxOutils.fermerMenusBarre();
        for (let i = _origines.length - 1; i >= 0; i--) {
            const o = _origines[i];
            if (!o.parent) continue;
            o.parent.insertBefore(o.noeud, o.suivant && o.suivant.parentNode === o.parent ? o.suivant : null);
        }
        _origines = [];
        const zone = _el(ID_ZONE);
        if (zone) zone.textContent = '';
    }

    /** La zone se montre en Évaluer et se cache en Annoter (ses nœuds y restent : l'évaluation garde son état). */
    function afficher(visible) {
        const zone = _el(ID_ZONE);
        if (zone) zone.classList.toggle('u-hide', !visible);
    }

    /** La place libre de la barre d'Évaluer, en px (le rapport et le banc la lisent). */
    function mesurerPlaceLibre() {
        const libre = _el('travaux-barre2-eval-libre');
        return libre ? Math.round(libre.getBoundingClientRect().width) : 0;
    }

    // Tout `change` du formulaire d'évaluation (menus, cases, jetons) : après que son geste a écrit.
    document.addEventListener('change', function() { if (estMontee()) _prevoirRafraichissement(); });

    window.travauxBarreEvaluer = {
        monter: monter,
        demonter: demonter,
        afficher: afficher,
        estMontee: estMontee,
        rafraichir: rafraichir,
        choisirIntegrite: choisirIntegrite,
        mesurerPlaceLibre: mesurerPlaceLibre
    };
})();
