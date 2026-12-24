/**
 * Le mois des séances (1.290, lot D, 23 déc. 2026) : dans l'Accueil de la vue des services d'aide, le choix « Mois ».
 *
 * Demande de Grégoire (23 déc. 2026, 14 h 35) ; emplacement tranché sur la carte (14 h 36) : dans l'Accueil, par un choix
 * « Semaine » / « Mois », sans onglet de plus. LECTURE SEULE : rien ne s'inscrit depuis le mois (supposition SD2).
 *
 * Ce module ne lit AUCUNE donnée : `accueil-ortho.js` lui donne des entrées déjà prêtes à montrer
 * (`{ date, nom, sous, dossierId }` : le nom et le texte sont ceux de l'écran, anonymisation comprise), et il rend la
 * grille. La grille est une fonction pure (`grille`). Il ne reprend pas `genererHtmlMois` (calendrier scolaire, présences,
 * échéances : une autre donnée, une autre page) et ne touche ni à `calendrier-vue.js`, ni à la navigation.
 *
 * Les mots sont PROPOSÉS (plans de travail/TEXTES-2026-12-23-dossiers-d-aide-lot-d.md, D1 à D9). Tout texte passe par `esc`.
 */
(function () {
    'use strict';

    const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
    const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    const MAX_NOMS = 2;   // les noms montrés dans une case, avant « et N autres »

    const MOTS = Object.freeze({
        semaine: 'Semaine',
        mois: 'Mois',
        choix: 'Affichage de l’agenda',
        precedent: 'Mois précédent',
        suivant: 'Mois suivant',
        aujourdhui: 'aujourd’hui',
        voirLeDossier: 'Voir le dossier',
        autres: (n) => (n > 1 ? `et ${n} autres` : 'et 1 autre')
    });

    const pad = (n) => String(n).padStart(2, '0');
    const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const dateDe = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
    const majuscule = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const jourDuMois = (d) => (window.dateEnLettres ? window.dateEnLettres.jourEnLettres(d.getDate()) : String(d.getDate()));

    /** Le mois affiché : celui d'aujourd'hui, décalé de `decalage` mois (décembre + 1 = janvier de l'année suivante). */
    function moisAffiche(aujourdhui, decalage) {
        const d = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth() + (Number(decalage) || 0), 1);
        return { annee: d.getFullYear(), mois: d.getMonth() };
    }

    /**
     * La grille d'un mois (fonction pure) : des semaines entières, de dimanche à samedi, de la semaine du 1er à celle du
     * dernier jour. Les jours des mois voisins qui complètent une semaine portent `duMois: false`.
     * @param {number} annee
     * @param {number} mois - 0 (janvier) à 11
     * @param {string} [isoAujourdhui] - AAAA-MM-JJ
     * @returns {Array<Array<{iso: string, jour: number, duMois: boolean, aujourdhui: boolean}>>}
     */
    function grille(annee, mois, isoAujourdhui) {
        const premier = new Date(annee, mois, 1);
        const dernier = new Date(annee, mois + 1, 0);
        const debut = new Date(annee, mois, 1 - premier.getDay());
        const jours = premier.getDay() + dernier.getDate() + (6 - dernier.getDay());
        const semaines = [];
        for (let i = 0; i < jours; i++) {
            const d = new Date(debut.getFullYear(), debut.getMonth(), debut.getDate() + i);
            if (i % 7 === 0) semaines.push([]);
            semaines[semaines.length - 1].push({ iso: iso(d), jour: d.getDate(), duMois: d.getMonth() === mois, aujourdhui: iso(d) === isoAujourdhui });
        }
        return semaines;
    }

    /** Les entrées rangées par jour : `Map<AAAA-MM-JJ, entrées>`, dans l'ordre reçu. */
    function parJour(entrees) {
        const jours = new Map();
        (entrees || []).forEach((e) => {
            if (!e || !dateDe(e.date)) return;
            if (!jours.has(e.date)) jours.set(e.date, []);
            jours.get(e.date).push(e);
        });
        return jours;
    }

    /** Le choix « Semaine » / « Mois », au-dessus de l'agenda. Rien n'est enregistré : il vaut pour la visite. */
    function choixHTML(o, mode) {
        const bouton = (valeur, mot) => `<button type="button" class="btn btn-neutre auj-choix-bouton" data-action="VueOrthopedagogie.agenda" data-param="${valeur}" aria-pressed="${mode === valeur ? 'true' : 'false'}">${o.esc(mot)}</button>`;
        return `<div class="auj-choix" role="group" aria-label="${o.esc(MOTS.choix)}">${bouton('semaine', MOTS.semaine)}${bouton('mois', MOTS.mois)}</div>`;
    }

    /** Une case : un jour sans séance ne réagit pas ; un jour qui en a est un bouton, qui donne sa liste sous le mois. */
    function caseHTML(o, jour, duJour, choisi) {
        const classes = 'auj-mois-case' + (jour.duMois ? '' : ' auj-mois-case--hors') + (jour.aujourdhui ? ' auj-mois-case--aujourdhui' : '');
        const numero = `<span class="auj-mois-numero">${o.esc(jour.jour)}${jour.aujourdhui ? ` <span class="auj-mois-auj">· ${o.esc(MOTS.aujourdhui)}</span>` : ''}</span>`;
        const courant = jour.aujourdhui ? ' aria-current="date"' : '';
        if (!duJour.length) return `<td${courant}><div class="${classes}">${numero}</div></td>`;
        const noms = duJour.slice(0, MAX_NOMS).map((e) => `<span class="auj-mois-nom">${o.esc(e.nom)}</span>`).join('');
        const reste = duJour.length > MAX_NOMS ? `<span class="auj-mois-reste">${o.esc(MOTS.autres(duJour.length - MAX_NOMS))}</span>` : '';
        return `<td${courant}><button type="button" class="${classes}" data-action="VueOrthopedagogie.jourDuMois" data-param="${o.esc(jour.iso)}" aria-pressed="${choisi ? 'true' : 'false'}">${numero}${noms}${reste}</button></td>`;
    }

    /** La liste d'un jour, sous le mois : chaque séance avec « Voir le dossier » ; une rencontre ponctuelle n'a pas de dossier. */
    function listeDuJourHTML(o, isoJour, duJour) {
        const d = dateDe(isoJour);
        if (!d || !duJour.length) return '';
        const ligne = (e) => `<li class="auj-ligne"><div class="auj-ligne-texte"><div class="auj-ligne-titre">${o.esc(e.nom)}</div><div class="auj-attenue">${o.esc(e.sous)}</div></div>${
            e.dossierId ? `<button type="button" class="btn btn-neutre auj-ligne-bouton" data-action="VueOrthopedagogie.relire" data-param="${o.esc(e.dossierId)}">${o.esc(MOTS.voirLeDossier)}</button>` : ''}</li>`;
        return `<section class="auj-mois-jour" id="ortho-auj-jour" aria-labelledby="ortho-auj-jour-titre">
            <h3 class="auj-bloc-titre" id="ortho-auj-jour-titre">${o.esc(majuscule(JOURS[d.getDay()]))} ${o.esc(jourDuMois(d))} ${o.esc(MOIS[d.getMonth()])}</h3>
            <ul class="auj-liste">${duJour.map(ligne).join('')}</ul></section>`;
    }

    /**
     * Le mois, ses flèches, et la liste du jour choisi.
     * @param {Object} o - `esc`, `decalageMois`, `jour` (le jour choisi, AAAA-MM-JJ, ou rien)
     * @param {Array<{date, nom, sous, dossierId}>} entrees - ce qui paraît, déjà dans les mots de l'écran
     * @param {Date} aujourdhui
     * @param {string} sousTitre - ce qui suit le nom du mois (« · 3 élèves suivi·es »)
     */
    function construire(o, entrees, aujourdhui, sousTitre) {
        const m = moisAffiche(aujourdhui, o.decalageMois);
        const jours = parJour(entrees);
        const tete = JOURS.map((j) => `<th scope="col"><abbr title="${o.esc(j)}">${o.esc(j.slice(0, 3))}.</abbr></th>`).join('');
        const corps = grille(m.annee, m.mois, iso(aujourdhui)).map((semaine) => '<tr>'
            + semaine.map((j) => caseHTML(o, j, jours.get(j.iso) || [], o.jour === j.iso)).join('') + '</tr>').join('');
        return `<section class="auj-agenda" aria-labelledby="ortho-auj-semaine">
            <h2 id="ortho-auj-semaine" class="auj-semaine"><strong>${o.esc(majuscule(MOIS[m.mois]))} ${o.esc(m.annee)}</strong> <span class="auj-attenue">${o.esc(sousTitre || '')}</span></h2>
            <div class="auj-agenda-rangee">
                <button type="button" class="auj-fleche" data-action="VueOrthopedagogie.mois" data-param="-1" aria-label="${o.esc(MOTS.precedent)}">‹</button>
                <table class="auj-mois"><thead><tr>${tete}</tr></thead><tbody>${corps}</tbody></table>
                <button type="button" class="auj-fleche" data-action="VueOrthopedagogie.mois" data-param="1" aria-label="${o.esc(MOTS.suivant)}">›</button>
            </div>
            ${listeDuJourHTML(o, o.jour, jours.get(o.jour) || [])}
        </section>`;
    }

    window.MoisSeances = Object.freeze({ MOTS, MAX_NOMS, moisAffiche, grille, parJour, choixHTML, construire });
})();
