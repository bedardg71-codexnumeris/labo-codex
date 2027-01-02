/* ===============================
   MODULE DEMARCHE-CADRE : ce que les démarches par objet de l'accueil ont en commun
   Date : 30 décembre 2026 (tiré de demarche-grille.js quand la deuxième, « Construire une cartouche », est née)

   Vocation
     `DemarcheCadre.creer(…)` donne à une démarche son écran (`#<section>-contenu`), sa tête (nom et chaîne d'étapes), le passage
     par un écran complet, la chaîne en tête tant qu'on y est, et le suivi des données enregistrées ailleurs.
     Ni lecture ni écriture de données ici, sauf la liste des productions du cours actif.

   Sécurité : toute valeur interpolée passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne (dispatcher de main.js).
   =============================== */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        suivante: 'Étape suivante :', accueil: 'Revenir à l’accueil', sansListeLien: 'Coller ma liste', sansTitre: 'Production sans titre',
        nomDuCours: 'Nom du cours', continuer: 'Continuer', coursVide: 'Donne un nom à ton cours.', coursEchec: 'Le cours n’a pas pu être créé.',
        tonCours: 'Ton cours', nouveauCours: 'Nouveau cours', trimestre: 'Trimestre'   // VALIDÉ par Grégoire (2 janv. 2027, 16 h 21)
    });
    const suivis = [];   // le suivi de l'en-tête de chaque démarche créée
    const esc = (t) => echapperHtml(t == null ? '' : String(t));

    /**
     * Un champ s'enregistre quand on le quitte, souvent en appuyant sur un bouton. Redessiner ou déplacer ce bouton avant la fin de
     * l'appui perd le clic (Safari, à chaque fois) : ce qui suit une écriture attend ici. Sans appui en cours, rien n'attend.
     */
    let _appui = null, _finir = null, _minuterie = 0;
    const clicFini = () => _appui || Promise.resolve();
    /** L'appui est tenu encore `ms` ; un nouvel appui repousse la fin, sinon son clic se perdrait dans le redessin du précédent. */
    const tenirLAppui = (ms) => {
        clearTimeout(_minuterie);
        _minuterie = setTimeout(() => { _appui = null; _finir(); }, ms);
    };
    window.addEventListener('pointerdown', () => {
        if (!_appui) _appui = new Promise((resoudre) => { _finir = resoudre; });
        tenirLAppui(2050);   // un lever jamais annoncé ne retient rien
    }, true);
    ['pointerup', 'pointercancel'].forEach((n) => window.addEventListener(n, () => { if (_appui) tenirLAppui(50); }, true));   // le clic part juste après le lever

    const nomDeLaProduction = (p) => String(p.titre || p.description || '').trim() || MOTS.sansTitre;

    /** Les productions du cours actif, comme le tableau de notation : une production sans cours en est. */
    function productionsDuCours() {
        const actif = db.getSync('groupeCoursActif', null);
        const groupe = actif && (db.getSync(cle('groupesCours'), []) || []).find((g) => g && g.id === actif.id);
        return productionsVisiblesPourLaChaine().filter((p) => p.id && p.type !== 'portfolio' && (!p.coursId || !groupe || p.coursId === groupe.coursId));
    }

    /* ---------- Le cours, demandé là où un groupe va naître (2 janv. 2027, demande de Grégoire) ----------
       Une seule banque : la clé `cours`, commune à tous les trimestres, celle du menu de la vue détaillée (js/trimestre-v2-cours.js).
       Un cours d'un trimestre passé s'offre ; un nom neuf y entre à la création du cours, donc s'offrira la prochaine fois. */

    /** Les cours à offrir, comme le menu de la vue détaillée les écrit ; ni un service, ni un nom donné d'office (« Mon cours 2 »). */
    function coursOfferts() {
        return (db.getSync('cours', []) || [])
            .filter((c) => c && c.id && c.nature !== 'service' && !window.VueSimple.nomDOffice(c.nomCours))
            .map((c) => ({ id: c.id, texte: `${c.codeCours || ''} ${c.nomCours || ''}`.trim() }))
            .filter((c) => c.texte)
            .sort((a, b) => a.texte.localeCompare(b.texte, 'fr', { numeric: true }));
    }

    /** Le trimestre où naîtra le groupe, quand aucun n'est actif : préparer l'hiver en décembre ne le range pas à l'automne (Grégoire, 2 janv. 2027, 13 h 26). */
    function champDuTrimestreHTML(id) {
        const trimestres = db.getSync('trimestres', []) || [];
        if (trimestres.some((t) => t && t.actif)) return '';
        const options = window.VueSimpleDonnees.trimestresOfferts(new Date(), trimestres)
            .map((t) => `<option value="${esc(t.id)}">${esc(`${window.nomSession(t.session)} ${t.annee}`)}</option>`).join('');
        return `<div class="groupe-form"><label for="${esc(id)}-trimestre">${esc(MOTS.trimestre)}</label>
                <select id="${esc(id)}-trimestre" class="controle-form vs-select">${options}</select></div>`;
    }

    /** Le champ du nom, sous le menu des cours déjà connus ; sans aucun cours connu, le nom seul. */
    function champDuCoursHTML(id, mot) {
        const offerts = coursOfferts();
        const menu = !offerts.length ? '' : `<div class="groupe-form"><label for="${esc(id)}-choix">${esc(MOTS.tonCours)}</label>
                <select id="${esc(id)}-choix" class="controle-form vs-select" data-on-change="DemarcheCadre.coursChoisi"><option value="">${esc(MOTS.nouveauCours)}</option>${offerts.map((c) => `<option value="${esc(c.id)}">${esc(c.texte)}</option>`).join('')}</select></div>`;
        return `${menu}<div class="groupe-form"><label for="${esc(id)}">${esc(mot || MOTS.nomDuCours)}</label>
                <input type="text" id="${esc(id)}" class="controle-form" maxlength="80" autocomplete="off"></div>`;
    }

    /** Un cours connu est choisi : son nom n'est plus à taper. */
    function coursChoisi(menu) {
        const champ = document.getElementById(menu.id.replace(/-choix$/, ''));
        if (champ) champ.closest('.groupe-form').classList.toggle('u-hide', !!menu.value);
    }

    /** Ce que disent les champs : { coursId } d'un cours connu, ou { nom } tapé ('' s'il est vide) ; { trimestreId } s'il est demandé. */
    function coursSaisi(id) {
        const menu = document.getElementById(`${id}-choix`);
        const champ = document.getElementById(id);
        const trimestreId = (document.getElementById(`${id}-trimestre`) || {}).value || '';
        return menu && menu.value ? { coursId: menu.value, nom: '', trimestreId } : { coursId: '', nom: champ ? champ.value.trim() : '', trimestreId };
    }

    const etapeSuivante = (etape) => `${MOTS.suivante} ${etape.titre.charAt(0).toLowerCase()}${etape.titre.slice(1)}`;

    /**
     * @param {Object} o - module : le nom global de la démarche (ses gestes) ; section : son écran ; mots : titre, chaine, sansTrimestre ;
     *   cles : les données qui touchent la chaîne ; suite : le bouton de l'étape suivante sous la chaîne ; aUnTrimestre() ;
     *   manqueLaListe() : la démarche a besoin des étudiant·es, et il n'y en a pas (sinon, sans trimestre, le nom du cours suffit) ;
     *   objet() : le nom de ce qui est en chantier ; etapes() ; rendus : { etape: () => html }, la première d'abord ;
     *   arrivee() : à l'ouverture d'une étape ; apresDonnees() : une donnée vient de changer, l'écran est visible
     */
    function creer(o) {
        const premiere = Object.keys(o.rendus)[0];
        let _ecran = premiere;
        let _passage = null;      // { cible, etape, atteinte } : l'écran complet ouvert depuis la démarche
        let _enCours = false;

        const hote = () => document.getElementById(`${o.section}-contenu`);
        const visible = () => { const s = document.getElementById('section-' + o.section); return !!s && s.classList.contains('active'); };

        /** Le seul point d'écriture de HTML : les chaînes sont bâties par la démarche, où toute valeur passe par `esc`. */
        const poser = (noeud, html) => { if (noeud) noeud.innerHTML = html; };
        const bouton = (action, mot, options) => {
            const b = options || {};
            const param = b.param === undefined ? '' : ` data-param="${esc(b.param)}"`;
            return `<button type="button" class="btn ${b.plein ? 'btn-principal' : 'btn-neutre'}${b.petit ? ' vs-petit' : ''}" data-action="${esc(o.module)}.${esc(action)}"${param}${b.aria ? ` aria-label="${esc(b.aria)}"` : ''}>${esc(mot)}</button>`;
        };

        /** La tête : le nom de la démarche et de l'objet, puis la chaîne ; la même au-dessus d'un écran complet. */
        function teteHTML() {
            const nom = o.objet();
            return `<p class="dg-nom">${esc(o.mots.titre)}${nom ? ` · <strong>${esc(nom)}</strong>` : ''}</p>
            <nav class="vs-chaine vs-chaine--ecran" data-dg-chaine></nav>${o.suite ? '<p class="vs-gestes vs-suite" data-dg-suite></p>' : ''}`;
        }

        function suivreLaTete(racine, ici) {
            const etapes = o.etapes();
            const nav = racine.querySelector('[data-dg-chaine]');
            if (!nav) return;
            window.ChaineEtapes.dessiner(nav, etapes.map((e, i) => ({
                id: e.id, libelle: e.titre, info: e.etat, reglee: e.faite, ton: e.ton || 'neutre', ouverte: e.id === ici, arrivee: i === etapes.length - 1
            })), { libelle: o.mots.chaine, surClic: (id) => window[o.module].aller(id) });
            if (!o.suite) return;
            const rang = etapes.findIndex((e) => e.id === ici);
            const suivante = etapes[rang + 1];
            const html = !etapes[rang].faite ? '' : suivante ? bouton('aller', etapeSuivante(suivante), { param: suivante.id, plein: true }) : bouton('accueil', MOTS.accueil, { plein: true });
            const suite = racine.querySelector('[data-dg-suite]');
            if (suite.dataset.dgSuite === html) return;   // le même bouton reste en place, avec son focus
            suite.dataset.dgSuite = html;
            poser(suite, html);
        }

        /** Ce qu'il faut avant la première étape, ou '' : la liste si la démarche en a besoin, sinon le nom du cours, demandé sur place. */
        function porteHTML() {
            if (o.manqueLaListe && o.manqueLaListe()) return `<p class="vs-gestes">${bouton('versLaListe', MOTS.sansListeLien, { plein: true })}</p>`;
            if (o.aUnTrimestre()) return '';
            return `<div class="vs-bloc">${champDuCoursHTML(`${o.section}-cours`)}${champDuTrimestreHTML(`${o.section}-cours`)}
                <div id="${o.section}-cours-retour"></div><p class="vs-gestes">${bouton('nommerLeCours', MOTS.continuer, { plein: true })}</p></div>`;
        }

        function rendre() {
            const n = hote();
            if (!n) return;
            const porte = porteHTML();
            if (porte) { poser(n, `<h2 class="vs-titre">${esc(o.mots.titre)}</h2><p class="vs-intro">${esc(o.mots.sansTrimestre)}</p>${porte}`); return; }
            poser(n, teteHTML() + o.rendus[_ecran]());
            suivreLaTete(n, _ecran);
        }

        function dire(id, mot, erreur) {
            poser(document.getElementById(id), mot ? `<p class="${erreur ? 'vs-erreur' : 'vs-succes'}" role="${erreur ? 'alert' : 'status'}">${esc(mot)}</p>` : '');
        }

        /** L'écran d'une étape. « Accueil » reste marqué : la démarche s'y trouve. */
        function aller(etape) {
            _ecran = o.rendus[etape] ? etape : premiere;
            if (o.arrivee) o.arrivee();
            oublierLePassage();
            afficherSection(o.section);
            rendre();
            document.querySelectorAll('.navigation-principale button[data-onglet="accueil"]').forEach((b) => b.classList.add('actif'));
            window.scrollTo(0, 0);
        }

        const focus = (selecteur) => { const n = hote().querySelector(selecteur); if (n) n.focus(); };

        /** Un geste d'écriture à la fois : un double clic ne crée pas deux objets. */
        const unALaFois = (geste) => async function () {
            if (_enCours) return;
            _enCours = true;
            try { await geste.apply(null, arguments); } finally { _enCours = false; }
        };

        /** Le trimestre, le cours et son groupe, encore sans étudiant·e, naissent du nom seul ; la démarche s'ouvre à sa place. */
        const nommerLeCours = unALaFois(async () => {
            const champ = document.getElementById(`${o.section}-cours`);
            const saisi = coursSaisi(`${o.section}-cours`);
            if (!saisi.nom && !saisi.coursId) { dire(`${o.section}-cours-retour`, MOTS.coursVide, true); if (champ) champ.focus(); return; }
            if (!(await window.VueSimple.creerLeCours(saisi))) { dire(`${o.section}-cours-retour`, MOTS.coursEchec, true); return; }
            rendre();
            window.scrollTo(0, 0);
        });

        /* ---------- Le passage par un écran complet : la chaîne en tête ramène à l'étape ---------- */

        /** `ouvrir` : le geste qui mène à l'écran, quand ce n'est pas la navigation seule (évaluer une production). */
        function ouvrirComplet(section, sousSection, etape, ouvrir) {
            _passage = { section: `section-${section}`, cible: `${section}-${sousSection}`, etape, atteinte: false };
            if (ouvrir) ouvrir(); else naviguerVers(section, sousSection);
            window.scrollTo(0, 0);
        }

        /** Un écran complet est ouvert depuis la démarche ; avec `cible`, celui-là. */
        const passeParLa = (cible) => !!_passage && (!cible || _passage.cible === cible);

        function oublierLePassage() {
            if (_passage) document.querySelectorAll('.dg-tete').forEach((n) => n.remove());
            _passage = null;
        }

        function suivreLaNavigation(id) {
            if (!_passage) return;
            if (id !== _passage.cible) { if (_passage.atteinte) oublierLePassage(); return; }
            _passage.atteinte = true;
            const cible = document.getElementById(id);
            cible.querySelectorAll(':scope > .dg-tete').forEach((n) => n.remove());
            const tete = document.createElement('div');
            tete.className = 'dg-tete section-vue-simple';
            poser(tete, teteHTML());
            cible.prepend(tete);
            suivreLaTete(tete, _passage.etape);
        }

        /** Une donnée vient d'être enregistrée : les chaînes à l'écran la suivent, sans redessiner les champs. */
        async function suivreLesDonnees(e) {
            if (!o.cles.test(String((e && e.detail && e.detail.cle) || ''))) return;
            await clicFini();
            const tete = document.querySelector('.dg-tete');
            if (tete && _passage) suivreLaTete(tete, _passage.etape);
            if (!visible()) return;
            suivreLaTete(hote(), _ecran);
            if (o.apresDonnees) o.apresDonnees();
        }

        /** Le groupe, le trimestre ou le mode a changé : l'étape affichée suit. */
        function suivreLEntete() { if (!_enCours && visible()) rendre(); }

        suivis.push(suivreLEntete);
        function initialiser() {
            window.addEventListener('sectionAffichee', (e) => suivreLaNavigation(e && e.detail ? e.detail.idSousSection : ''));
            window.addEventListener('donnees-enregistrees', suivreLesDonnees);
            window.addEventListener('modeChanged', suivreLEntete);
            ['section-calendrier', 'section-conception', 'section-evaluations', 'section-suivi'].map((id) => document.getElementById(id)).forEach((complet) => {
                if (!complet || typeof MutationObserver !== 'function') return;   // l'accueil s'ouvre sans annoncer de sous-section
                new MutationObserver(() => { if (_passage && _passage.atteinte && _passage.section === complet.id && !complet.classList.contains('active')) oublierLePassage(); })
                    .observe(complet, { attributes: true, attributeFilter: ['class'] });
            });
        }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialiser);
        else initialiser();

        return {
            suivreLaChaine: () => suivreLaTete(hote(), _ecran), hote, poser, bouton, rendre, dire, aller, focus, unALaFois, ouvrirComplet, passeParLa,
            accueil: () => afficherSection('accueil'), nommerLeCours, versLaListe: () => window.DemarcheClasse.aller('classe')
        };
    }

    window.DemarcheCadre = { MOTS, creer, champDuCoursHTML, champDuTrimestreHTML, coursChoisi, coursSaisi, clicFini, productionsDuCours, nomDeLaProduction, etapeSuivante, suivreLEntete: () => suivis.forEach((suivre) => suivre()) };
})();
