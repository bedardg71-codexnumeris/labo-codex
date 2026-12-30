/**
 * LES CONSTATS À L'ÉCRAN — dépistage, lot 4 (30 déc. 2026, #1422)
 * Consigne : plans de travail/CONSIGNE-2026-12-29-lot-4-constats.md, § 4 à § 6. Le calcul est dans js/constats.js.
 *
 * Ici, seulement du HTML : la barre au-dessus de la liste (« Défis | Forces », un bouton par constat), la cellule de la liste, la
 * carte du profil. Un seul dessin et une seule couleur par constat ; chaque symbole porte son nom.
 */
(function () {
    'use strict';

    /* Aux normes de icons/luciole/ (grille 24, trait de 2, bouts arrondis, couleur du texte). Dans la page, et non en masque CSS :
       ouvert depuis un fichier, Chrome ne charge pas un masque, et le nombre resterait seul. */
    const DESSINS = Object.freeze({
        D1: '<path d="M14 3H6v18h12V7Z" stroke-dasharray="2.6 3.2"/><path d="M9.3 11.3l5.4 5.4M14.7 11.3l-5.4 5.4"/>',
        D2: '<path d="M3 8h18"/><circle cx="8" cy="16" r="1.6" fill="currentColor"/><circle cx="16" cy="16" r="1.6" fill="currentColor"/>',
        D3: '<path d="M4 6l6 4 9 8"/><path d="M19 11.5V18h-6.5"/>',
        D4: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9.7 13l4.6 4M14.3 13l-4.6 4"/>',
        D5: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2.5"/>',
        F1: '<path d="M14 3H6v18h12V7Z"/><path d="M9 14l2.2 2.2L15.2 12"/>',
        F2: '<path d="M3 16h18"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/><circle cx="16" cy="8" r="1.6" fill="currentColor"/>',
        F3: '<path d="M4 18l6-4 9-8"/><path d="M19 12.5V6h-6.5"/>',
        F5: '<path d="M3 20h5v-5h5v-5h5V5h3"/>',
        F4: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2.2 2.2L15.2 13"/>'
    });
    /** K10. */
    const VIDE = 'Les constats paraissent avec les premiers résultats, les travaux remis et les présences saisies.';
    const COTES = Object.freeze({ defis: 'Défis', forces: 'Forces' });

    /** K11 ; D1 et F1 suivent le mot réglé pour les travaux (S1). */
    function noms() {
        const mots = window.Constats.motsDuCours();
        const nonRemis = mots.nonRemis(2);
        return { D1: nonRemis.charAt(0).toUpperCase() + nonRemis.slice(1), D2: 'Sous le seuil minimal', D3: 'Dernier résultat plus bas', D4: 'Absences récentes',
            D5: 'Aucune trace', F1: mots.tousRemis, F2: 'Au seuil de maîtrise', F3: 'Dernier résultat plus haut', F5: 'En hausse', F4: 'Présence récente' };
    }

    const symbole = (code) => `<svg class="constat-symbole" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${DESSINS[code]}</svg>`;

    /**
     * La barre : le côté, puis « Tout le groupe » et un bouton par constat, avec le nombre d'élèves.
     * @param {{cote:string, choisi:string, total:number, comptes:Object}} etat
     */
    function barre({ cote, choisi, total, comptes }) {
        const nom = noms();
        const radio = (valeur) => `<label><input type="radio" name="constats-cote" value="${valeur}" autocomplete="off" data-on-change="changerCoteDesConstats"${valeur === cote ? ' checked' : ''}>${COTES[valeur]}</label>`;
        const bouton = (code, contenu, nombre) => `<button type="button" class="constats-bouton" data-action="choisirConstat" data-param="${code}" aria-pressed="${code === choisi}">${contenu} <strong>${nombre}</strong></button>`;
        return `
            <div class="constats-cote" role="radiogroup" aria-label="Constats affichés">${radio('defis')}${radio('forces')}</div>
            <div class="constats-boutons" role="group" aria-label="Filtrer par constat">
                ${bouton('', 'Tout le groupe', total)}
                ${window.Constats.CODES[cote].map((code) => bouton(code, symbole(code) + '<span>' + echapperHtml(nom[code]) + '</span>', comptes[code] || 0)).join('')}
            </div>`;
    }

    /** La cellule de la liste : symboles et nombres du côté choisi ; vide sinon. */
    function cellule(constats) {
        if (!constats.length) return '';
        const nom = noms();
        return `<div class="constats-cellule">${constats.map((c) => {
            const titre = echapperHtml(`${nom[c.code]} : ${c.nombre}`);
            return `<span class="constats-cellule-un" role="img" aria-label="${titre}" title="${titre}">${symbole(c.code)}${echapperHtml(c.nombre)}</span>`;
        }).join('')}</div>`;
    }

    /** La carte du profil : les deux côtés, en phrases. Hors des calculs du groupe : pas de carte. */
    function carte(da) {
        const lus = window.Constats.lire(da);
        if (lus.exclu) return '';
        const cote = (quel) => (lus[quel].length === 0 ? '' : `
            <h4>${COTES[quel]}</h4>
            <ul>${lus[quel].flatMap((c) => c.phrases.map((phrase) => `<li>${symbole(c.code)}<span>${echapperHtml(phrase)}</span></li>`)).join('')}</ul>`);
        return `
            <section class="carte constats-carte" aria-label="Constats">
                <h3>Constats</h3>
                ${cote('defis') + cote('forces') || `<p class="text-muted">${VIDE}</p>`}
            </section>`;
    }

    window.ConstatsAffichage = { barre, cellule, carte };
})();
