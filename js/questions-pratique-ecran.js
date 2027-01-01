/**
 * LES QUESTIONS D'UNE PRATIQUE, À L'ÉCRAN DE « CONSTRUIRE UNE NOTE » (31 déc. 2026). Le catalogue vit dans
 * js/questions-pratique.js ; ici, l'état des réponses, les champs et la phrase qui nomme ce qui manque.
 * Rien n'est écrit : js/vue-simple.js et js/pratique-resume.js lisent `reponses()` quand la personne crée ou enregistre.
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        manque: (noms) => `Il te reste à répondre : ${noms.join(', ')}.`,
        suite: 'D’autres questions paraîtront ici : elles dépendent de tes réponses.',
        choisir: 'Choisis une échelle', designer: 'Désigne le niveau', sansGrille: 'Aucune grille pour l’instant',
        depart: 'L’échelle de départ de Luciole, à régler ensuite',
        departStandards: 'L’échelle de départ « Par standards » (de 0 à 4)',
        poidsDe: (nom) => `Poids de « ${nom} »`,
        ecrisTesCibles: 'Écris d’abord tes cibles : un champ paraîtra pour chacune.',
        sansReponse: 'aucune réponse'
    });
    const DEPART = 'depart';
    const ID_DEPART = 'ECHELLE_IDME_DEPART';

    const esc = (t) => echapperHtml(String(t == null ? '' : t));
    const Q = () => window.QuestionsPratique;
    const $ = (id) => document.getElementById(id);
    const note = (t, id) => (t ? `<p class="vs-note"${id ? ` id="${id}"` : ''}>${esc(t)}</p>` : '');

    /** { famille, type, cles, reponses, hote } : la création (`famille`) ou un réglage (`type` et `cles`) ; null : aucune question ouverte. */
    let _etat = null;

    const lesEchelles = () => (db.getSync(cle('echellesTemplates'), []) || []).filter((e) => e && e.id && (e.dansBibliotheque !== false || e.id === _etat.reponses.echelleId) && Array.isArray(e.niveaux) && e.niveaux.length);
    const parStandards = () => _etat.famille === 'standards' || _etat.type === 'cibles';

    /** L'échelle désignée par la réponse ; celle de départ n'existe pas encore : elle naît avec la pratique. */
    function echelleDe(id) {
        if (id === DEPART) return parStandards() ? window.EnsemblesCibles.echelleDeDepart(DEPART) : null;
        return lesEchelles().find((e) => e.id === id) || null;
    }

    /** Un seul niveau à 0 % : il n'y a rien à choisir. Plusieurs : la personne désigne. */
    function niveauxAZero() {
        const e = echelleDe(_etat.reponses.echelleId);
        return e ? window.EnsemblesCibles.niveauxSansDonneePossibles(e) : [];
    }

    /** Ce que l'écran hôte sait déjà (la reprise, la règle, les noms des cibles). */
    const contexte = () => (_etat.hote ? _etat.hote() : {});
    const toutes = () => Object.assign({}, _etat.reponses, contexte().reponses || {});
    const type = () => _etat.type || Q().typeDe(_etat.famille, toutes());

    /** Les clés posées ICI : l'écran hôte montre lui-même celles qu'il nomme dans `reponses`. */
    function clesPosees() {
        const r = toutes();
        if (_etat.type) return _etat.cles(r);
        const deLHote = Object.keys(contexte().reponses || {});
        return Q().aPoser(_etat.famille, r).filter((c) => deLHote.indexOf(c) < 0);
    }

    function lesManquantes() {
        const cles = _etat.type ? clesPosees() : Q().aPoser(_etat.famille, toutes());
        const inchangee = (c) => !!_etat.ouverture && String(_etat.ouverture[c]) === String(_etat.reponses[c]);   // ce que la pratique porte déjà ne se refuse pas
        return Q().manquantes(cles, toutes(), type(), contexte()).filter((q) => !inchangee(q.cle));
    }

    /* ============================ Les champs ============================ */

    const nomDuChamp = (c) => `vs-q-${c}`;

    function choixHTML(q, v) {
        const lignes = q.choix.map((c, i) => `<label class="vs-choix"><input type="radio" name="${nomDuChamp(q.cle)}" value="${esc(c.valeur)}" data-on-change="QuestionsPratiqueEcran.changer"${v === c.valeur ? ' checked' : ''}${c.description ? ` aria-describedby="${nomDuChamp(q.cle)}-${i}"` : ''}> ${esc(c.libelle)}</label>`
            + (c.description ? `<p class="vs-note vs-sous-choix" id="${nomDuChamp(q.cle)}-${i}">${esc(c.description)}</p>` : '')).join('');
        return `<fieldset class="vs-regle"><legend class="vs-libelle">${esc(q.question)}</legend>${lignes}</fieldset>`;
    }

    const champHTML = (q, champ) => `<div class="groupe-form vs-q-champ"><label class="vs-libelle" for="${nomDuChamp(q.cle)}">${esc(q.question)}</label>${champ}${note(q.aide, `${nomDuChamp(q.cle)}-aide`)}</div>`;
    const decritPar = (q) => (q.aide ? ` aria-describedby="${nomDuChamp(q.cle)}-aide"` : '');
    const saisieHTML = (q, v, nombre) => champHTML(q, `<input type="text" id="${nomDuChamp(q.cle)}" class="controle-form${nombre ? ' vs-q-nombre' : ''}"${nombre ? ' inputmode="numeric" maxlength="3"' : ' maxlength="120"'} autocomplete="off" data-on-input="QuestionsPratiqueEcran.suivre" value="${esc(v)}"${decritPar(q)}>`);
    const menuHTML = (q, v, vide, options) => champHTML(q, `<select id="${nomDuChamp(q.cle)}" class="controle-form" data-on-change="QuestionsPratiqueEcran.changer"${decritPar(q)}><option value="">${esc(vide)}</option>${options.map(([id, nom]) => `<option value="${esc(id)}"${String(v) === String(id) ? ' selected' : ''}>${esc(nom)}</option>`).join('')}</select>`);

    function optionsDesEchelles() {
        const siennes = lesEchelles().filter((e) => parStandards() || e.id !== ID_DEPART).map((e) => [e.id, `${e.nom || ''} (${e.niveaux.map((n) => n.code).join(', ')})`]);
        return siennes.concat([[DEPART, parStandards() ? MOTS.departStandards : MOTS.depart]]);
    }

    function sansDonneeHTML(q, v) {
        const possibles = niveauxAZero();
        if (!possibles.length) return `<p class="vs-erreur">${esc(window.EnsemblesCibles.MOTIFS.ECHELLE_SANS_ZERO)}</p>`;
        return menuHTML(q, v, MOTS.designer, possibles.map((n) => [n.code, `${n.code} – ${n.nom || ''}`]));
    }

    function poidsHTML(q, v) {
        const cibles = contexte().cibles || [];
        if (!cibles.length) return note(MOTS.ecrisTesCibles);
        return `<div>${cibles.map((nom, i) => `<div class="groupe-form vs-q-champ"><label for="${nomDuChamp(q.cle)}-${i}">${esc(MOTS.poidsDe(nom))}</label>
            <input type="text" id="${nomDuChamp(q.cle)}-${i}" class="controle-form vs-q-nombre" data-champ="un-poids" inputmode="decimal" maxlength="6" autocomplete="off" data-on-input="QuestionsPratiqueEcran.suivre" value="${esc((v || [])[i])}"></div>`).join('')}</div>`;
    }

    const RENDUS = {
        'choix': choixHTML,
        'nombre': (q, v) => saisieHTML(q, v, true),
        'texte': (q, v) => saisieHTML(q, v, false),
        'echelle': (q, v) => menuHTML(q, v, MOTS.choisir, optionsDesEchelles()),
        'sans-donnee': sansDonneeHTML,
        'poids': poidsHTML,
        'grille': (q, v) => menuHTML(q, v, MOTS.sansGrille, (db.getSync(cle('grillesTemplates'), []) || []).filter((g) => g && g.id).map((g) => [g.id, g.nom || '']))
    };

    const phraseDuManque = () => { const m = lesManquantes(); return m.length ? MOTS.manque(m.map((q) => q.court)) : ''; };

    /** Les questions ouvertes, puis ce qui attend une réponse. */
    function html() {
        if (!_etat) return '';
        if (_etat.reponses.echelleId && clesPosees().indexOf('niveauSansDonnee') >= 0) {
            const possibles = niveauxAZero();
            if (possibles.length === 1) _etat.reponses.niveauSansDonnee = String(possibles[0].code);
        }
        const blocs = clesPosees().map((c) => { const q = Q().question(c, type()); return `<div class="vs-q" data-question="${esc(c)}">${RENDUS[q.type](q, _etat.reponses[c])}</div>`; }).join('');
        const suite = !_etat.type && type() === null ? note(MOTS.suite) : '';
        return `<div class="vs-questions">${blocs}${suite}</div><p class="vs-note vs-q-manque" id="vs-q-manque" role="status">${esc(phraseDuManque())}</p>`;
    }

    /* ============================ Lire l'écran ============================ */

    function valeurALEcran(c, t) {
        if (t === 'choix') { const coche = document.querySelector(`input[name="${nomDuChamp(c)}"]:checked`); return coche ? coche.value : undefined; }
        if (t === 'poids') { const champs = Array.from(document.querySelectorAll('[data-champ="un-poids"]')); return champs.length ? champs.map((x) => x.value) : undefined; }
        const champ = $(nomDuChamp(c));
        return champ ? champ.value : undefined;
    }

    function noter() {
        if (!_etat) return;
        const echelle = _etat.reponses.echelleId;
        clesPosees().forEach((c) => { const v = valeurALEcran(c, Q().question(c, type()).type); if (v !== undefined) _etat.reponses[c] = v; });
        if (_etat.reponses.echelleId !== echelle) delete _etat.reponses.niveauSansDonnee;   // le niveau désigné était celui de l'autre échelle
    }

    /** Une réponse a changé : l'écran se redessine (d'autres questions peuvent paraître) et le curseur revient à sa place. */
    function changer(el) {
        noter();
        window.VueSimple.noterEtRedessiner();
        const champ = el && el.type === 'radio' ? Array.from(document.querySelectorAll(`input[name="${el.name}"]`)).find((x) => x.value === el.value) : (el && $(el.id));
        if (champ) champ.focus();
    }

    /** On écrit : seuls la phrase et le bouton suivent. */
    function suivre() {
        noter();
        const place = $('vs-q-manque');
        if (place) place.textContent = phraseDuManque();
        window.VueSimple.suivreLeBouton();
    }

    /* ============================ Dire une réponse ============================ */

    /** La réponse d'une pratique à une question, en mots. */
    function dire(c, r, t) {
        const q = Q().question(c, t), v = r[c];
        if (q.type === 'choix') return (q.choix.find((x) => x.valeur === v) || { libelle: MOTS.sansReponse }).libelle;
        if (q.type === 'nombre') return `${v}\u00a0%`;
        if (q.type === 'grille') return ((db.getSync(cle('grillesTemplates'), []) || []).find((g) => g && g.id === v) || { nom: MOTS.sansGrille }).nom;
        return String(v || MOTS.sansReponse);
    }

    /** « Seuil minimum requis (%) » : l'unité est déjà dans la réponse. */
    const lectureHTML = (cles, r, t) => cles.map((c) => `<p class="vs-valeur" data-question="${esc(c)}"><span class="vs-libelle">${esc(Q().question(c, t).titre.replace(/ \((?:%|facultatif)\)$/, ''))}</span> ${esc(dire(c, r, t))}</p>`).join('');

    window.QuestionsPratiqueEcran = {
        MOTS, DEPART, html, noter, changer, suivre, lectureHTML,
        /** Les questions d'une pratique à créer. `hote()` rend `{ reponses, cibles }` : ce que l'écran qui les accueille montre lui-même. */
        commencer: (famille, hote, reponses) => { _etat = { famille, hote, reponses: Object.assign({}, reponses) }; },
        /** Les questions d'un réglage : `cles(reponses)` dit lesquelles. */
        regler: (t, cles, reponses) => { _etat = { type: t, cles, ouverture: Object.assign({}, reponses), reponses: Object.assign({}, reponses) }; },
        fermer: () => { _etat = null; },
        ouverte: () => (_etat ? _etat.famille || null : null),
        pretes: () => !!_etat && !lesManquantes().length,
        manque: () => (_etat ? phraseDuManque() : ''),
        /** Les réponses aux seules questions posées : une réponse devenue sans objet n'est pas rendue. */
        reponses: () => { const r = toutes(), rendues = {}; (_etat.type ? clesPosees() : Q().aPoser(_etat.famille, r)).forEach((c) => { if (r[c] !== undefined) rendues[c] = r[c]; }); return rendues; }
    };
})();
