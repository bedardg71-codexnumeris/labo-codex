/* ===============================
   MODULE PRATIQUE-RESUME : « Remplir ma pratique avec un résumé », dans « Construire une note » (31 déc. 2026)

   Le skill de la pratique remet un résumé au gabarit fixe (COURS, ÉCHELLE, CIBLE n, CRITÈRE, FAMILLE CHOISIE…). Ce module le lit, montre
   ce que Luciole en a compris, laisse corriger, puis demande à la vue simple de créer la pratique (`VueSimple.creerDepuisResume`).

   RIEN N'EST ÉCRIT ICI, et rien avant « Créer ma pratique ». Les reprises et la sélection (« À régler dans l'assistant ») sont une phrase
   libre : elle est montrée en rappel, jamais interprétée. Le texte collé reste en mémoire vive.

   Sécurité : tout ce qui vient du résumé passe par `esc` (`echapperHtml`) ; aucun gestionnaire en ligne (dispatcher de main.js).
   =============================== */
(function () {
    'use strict';

    const esc = (t) => echapperHtml(t == null ? '' : String(t));
    const LONGUEUR_CIBLE = 80;
    const LONGUEUR_CRITERE = 200;
    const TAILLE_MAX = 200 * 1024;

    const MOTS = Object.freeze({
        offre: 'Ton IA t’a remis un résumé ? Colle-le ici : Luciole remplit ce qu’elle peut et te le montre avant de créer quoi que ce soit.',
        coller: 'Remplir ma pratique avec un résumé',
        collerTitre: 'Colle ton résumé',
        champ: 'Le résumé remis par ton IA',
        champAide: 'Colle-le en entier, de « COURS » à « À DÉCIDER ».',
        lire: 'Lire mon résumé',
        retour: 'Revenir aux trois familles de pratiques',
        illisible: 'Luciole ne reconnaît pas ce texte. Il doit contenir au moins une ligne « FAMILLE CHOISIE » ou « CIBLE 1 ».',
        luTitre: 'Voici ce que Luciole a compris',
        luIntro: 'Rien n’est encore créé. Corrige ce qui ne va pas, puis confirme.',
        pratique: 'Ta pratique',
        familles: { cumulative: 'Cumulative', hybride: 'Hybride', standards: 'Par standards', specifications: 'Par spécifications' },
        sansFamille: 'Ton résumé ne nomme aucune pratique offerte ici. Choisis-en une.',
        rappel: 'Dans ton résumé',
        rappelAide: 'Luciole n’applique pas cette phrase d’elle-même : choisis ce qui y correspond.',
        cibles: 'Tes cibles et leurs critères',
        cible: (n) => `Cible ${n}`,
        criteres: 'Critères, un par ligne',
        coupee: 'L’énoncé complet est gardé. Raccourcis ce nom, qui paraîtra dans ton tableau.',
        sansCible: 'Ton résumé ne contient aucune cible. Tu pourras les écrire à l’étape suivante.',
        descriptions: 'Les descriptions de tes niveaux ne sont pas reprises ici : elles serviront à ta grille.',
        ciblesAilleurs: (n) => `Ton résumé en contient ${n}. Cette pratique ne calcule pas la note par cible : Luciole ne les crée pas ici. Leurs critères te serviront pour ta grille.`,
        ciblesTitre: 'Tes cibles',
        echelle: 'Ton échelle',
        reussite: 'Réussite', maitrise: 'Maîtrise',
        echelleReconnue: (nom) => `Tu as déjà une échelle avec ces niveaux : « ${nom} ».`,
        echelleEmployee: 'Luciole l’emploiera. Vérifie que ses pourcentages te conviennent.',
        echelleDeDepart: 'Ce sont les niveaux de l’échelle de départ « Par standards ». Luciole l’emploiera.',
        echelleProduction: 'Tu la choisiras en préparant tes productions.',
        echelleInconnue: 'Aucune de tes échelles n’a ces niveaux et ces seuils. Tu peux créer ta pratique maintenant et construire l’échelle ensuite.',
        echelleRemplacee: 'D’ici là, choisis plus bas celle que ta pratique emploiera.',
        echelleSansZero: (nom) => `Ton échelle « ${nom} » a ces niveaux, mais aucun ne vaut 0\u00a0%. « Par standards » en a besoin d’un pour dire « sans donnée ».`,
        construire: 'Construire une échelle',
        decider: 'Encore à décider',
        creer: 'Créer ma pratique',
        revenirTexte: 'Revenir au texte',
        nombreManque: 'Il manque le nombre de productions retenues.'
    });

    /* ============================ La lecture (pure) ============================ */

    /** Une IA rend parfois le gabarit en gras, dans un bloc de code ou en liste : ces signes ne sont pas du contenu. */
    const nettes = (texte) => String(texte || '').slice(0, TAILLE_MAX).normalize('NFC').replace(/[\u00a0\u202f]/g, ' ').split(/\r?\n/)
        .map((l) => l.replace(/\*\*|__|`/g, '').replace(/^\s*(?:[>#]+|[-•*](?=\s))\s*/, '').trim());

    const majeure = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’]/g, '\'').toUpperCase();

    /** « ÉTIQUETTE : valeur » : l'étiquette sans accents, et la valeur ; sinon null. */
    function ligneLue(ligne) {
        const i = ligne.indexOf(':');
        return i > 0 ? { nom: majeure(ligne.slice(0, i)).trim(), valeur: ligne.slice(i + 1).trim() } : null;
    }

    const FAMILLES = [['standards', /STANDARD/], ['specifications', /SPECIFICATION/], ['hybride', /HYBRIDE/], ['cumulative', /CUMULATIVE/]];
    /** La famille nommée, si une seule l'est : « Alternative, Par standards ». Deux noms, ou aucun : à choisir à l'écran. */
    function familleDe(valeur) {
        const t = majeure(String(valeur || '').split('|')[0]);
        const vues = FAMILLES.filter(([, forme]) => forme.test(t));
        return vues.length === 1 ? vues[0][0] : '';
    }

    /** « RÉUSSITE : D (60 %) » : le code et la valeur. */
    function seuilDe(morceaux, nom) {
        const lu = morceaux.map(ligneLue).find((m) => m && m.nom === nom);
        const m = lu && /^(.*?)\s*(?:\((.*)\))?$/.exec(lu.valeur);
        return m ? { code: m[1].trim(), valeur: (m[2] || '').trim() } : { code: '', valeur: '' };
    }

    function echelleDe(valeur) {
        const morceaux = String(valeur || '').split('|').map((m) => m.trim());
        const codes = morceaux[0].split(/\s*[-\u2013\u2014]\s*/).map((c) => c.trim()).filter(Boolean);
        return codes.length < 2 ? null : { codes, reussite: seuilDe(morceaux, 'REUSSITE'), maitrise: seuilDe(morceaux, 'MAITRISE') };
    }

    /** Un énoncé long devient l'énoncé de la cible ; son nom est coupé à un mot, à raccourcir à l'écran. */
    function cibleDe(valeur) {
        if (valeur.length <= LONGUEUR_CIBLE) return { etiquette: valeur, enonce: '', criteres: [] };
        const coupe = valeur.slice(0, LONGUEUR_CIBLE);
        return { etiquette: coupe.slice(0, Math.max(coupe.lastIndexOf(' '), 40)).trim(), enonce: valeur, criteres: [] };
    }

    /** « 1.2 Nom court : description | TYPE : holistique | SOMMATIF » : le nom et sa description. */
    function critereDe(valeur) {
        const morceaux = valeur.split('|').map((m) => m.trim());
        const texte = morceaux[0].replace(/^\d+(?:\.\d+)*[.)]?\s+/, '').replace(/\s*:\s*$/, '').slice(0, LONGUEUR_CRITERE);
        return texte && morceaux.slice(1).some((m) => majeure(m) === 'FORMATIF') ? `${texte.slice(0, LONGUEUR_CRITERE - 12)} (formatif)` : texte;
    }

    const vraie = (t) => (/^(?:<.*>|AUCUN[E]?|RIEN|N\/A|-)?\.?$/.test(majeure(t || '')) ? '' : t);

    const SIMPLES = { 'FAMILLE CHOISIE': (r, v) => { r.famille = familleDe(v); r.nommee = true; }, 'ECHELLE': (r, v) => { r.echelle = echelleDe(v); },
        'A REGLER DANS L\'ASSISTANT DE LUCIOLE': (r, v) => { r.regler = vraie(v); }, 'A DECIDER': (r, v) => { r.decider = vraie(v); } };

    function poserLaLigne(r, { nom, valeur }) {
        const derniere = r.cibles[r.cibles.length - 1];
        if (SIMPLES[nom]) SIMPLES[nom](r, valeur);
        else if (/^CIBLE \d+$/.test(nom)) { if (valeur) r.cibles.push(cibleDe(valeur)); }
        else if (nom === 'CRITERE') { const texte = critereDe(valeur); if (derniere && texte) derniere.criteres.push(texte); }
        else if (/^NIVEAU \S+$/.test(nom) || nom === 'COMPTE') r.descriptions = true;
    }

    /** Le résumé lu, ou null si rien n'y est reconnu. */
    function lire(texte) {
        const r = { famille: '', nommee: false, echelle: null, cibles: [], regler: '', decider: '', descriptions: false };
        nettes(texte).map(ligneLue).filter(Boolean).forEach((ligne) => poserLaLigne(r, ligne));
        return r.nommee || r.cibles.length ? r : null;
    }

    const codesDe = (codes) => codes.map((c) => String(c).trim().toUpperCase()).filter((c, i, tous) => !(c === '0' && tous.length > 1 && !/^\d+$/.test(tous[1]))).join('|');
    const pareil = (a, b) => !a || !b || String(a).trim().toUpperCase() === String(b).trim().toUpperCase();

    /** L'échelle de la personne qui a ces niveaux, dans cet ordre, et ces seuils quand elle en dit. Le « 0 » de l'IDME (rien à juger) n'est pas
     *  toujours écrit dans un résumé : il ne départage pas. */
    function echelleReconnue(lue, echelles) {
        if (!lue) return null;
        return (echelles || []).find((e) => e && Array.isArray(e.niveaux) && codesDe(e.niveaux.map((n) => n.code)) === codesDe(lue.codes)
            && pareil(e.seuilSuffisance, lue.reussite.code) && pareil(e.seuilMaitrise, lue.maitrise.code)) || null;
    }

    const estCelleDeDepart = (lue) => !!lue && codesDe(lue.codes) === '0|1|2|3|4';

    /* ============================ L'écran ============================ */

    let _ouvert = false;
    let _etape = 'coller';     // 'coller' | 'lu'
    let _texte = '';
    let _lu = null;            // le résumé lu, avec ce qui a été corrigé à l'écran
    let _choix = null;         // l'hybride : { reprise, methode, nombre }
    let _questionsDe = '';     // la pratique dont les questions sont ouvertes
    let _rappel = null;        // { pratiqueId, texte } : gardé après la création, le temps de régler les jetons

    const $ = (id) => document.getElementById(id);
    const V = () => window.VueSimple;
    const QE = () => window.QuestionsPratiqueEcran;
    const bouton = (geste, mot, principal, reste) => `<button type="button" class="btn ${principal ? 'btn-principal' : 'btn-neutre'}" data-action="ResumePratique.${geste}"${reste || ''}>${esc(mot)}</button>`;
    const bloc = (titre, html) => `<div class="vs-bloc"><h3 class="vs-sous-titre">${esc(titre)}</h3>${html}</div>`;
    const note = (t) => `<p class="vs-note">${esc(t)}</p>`;
    const phrase = (t) => t.charAt(0).toUpperCase() + t.slice(1);

    const offreHTML = () => `<div class="vs-bloc" id="vs-resume-offre">${note(MOTS.offre)}<p class="vs-gestes">${bouton('ouvrir', MOTS.coller)}</p></div>`;
    const encadreHTML = (texte) => (texte ? `<p class="vs-rappel"><strong>${esc(MOTS.rappel)}</strong><br>${esc(phrase(texte))}</p>` : '');
    const rappelHTML = (pratiqueId) => (_rappel && _rappel.pratiqueId === pratiqueId ? encadreHTML(_rappel.texte) : '');

    const collerHTML = () => `<div class="vs-bloc"><div class="groupe-form"><label for="vs-resume-texte">${esc(MOTS.champ)}</label>
            <p class="vs-note" id="vs-resume-aide">${esc(MOTS.champAide)}</p>
            <textarea id="vs-resume-texte" class="controle-form vs-liste" rows="12" spellcheck="false" aria-describedby="vs-resume-aide">${esc(_texte)}</textarea></div>
        <div id="vs-resume-retour"></div>
        <p class="vs-gestes">${bouton('lireLeTexte', MOTS.lire, true)}${bouton('quitter', MOTS.retour)}</p></div>`;

    const familleHTML = () => bloc(MOTS.pratique, `<fieldset class="vs-regle"><legend class="u-lecteur-ecran">${esc(MOTS.pratique)}</legend>${Object.keys(MOTS.familles).map((f) => `<label class="vs-choix"><input type="radio" name="vs-resume-famille" value="${f}" data-on-change="ResumePratique.changer"${_lu.famille === f ? ' checked' : ''}> ${esc(MOTS.familles[f])}</label>`).join('')}</fieldset>${_lu.famille ? '' : note(MOTS.sansFamille)}`);

    function hybrideHTML() {
        const H = V().MOTS.hybride;
        const nombre = !_choix.methode || _choix.methode === 'tous' ? '' : `<div class="groupe-form vs-nombre vs-sous-choix"><label for="vs-resume-nombre">${esc(V().MOTS.regleNombre)}</label>
            <input type="number" id="vs-resume-nombre" class="controle-form" min="1" max="99" step="1" inputmode="numeric" data-on-input="ResumePratique.suivre" value="${esc(_choix.nombre)}"></div>`;
        return bloc(H.titre, `
            <label class="vs-choix"><input type="checkbox" id="vs-resume-reprise" data-on-change="ResumePratique.changer"${_choix.reprise ? ' checked' : ''}> ${esc(H.reprise)}</label>
            <fieldset class="vs-regle"><legend class="u-lecteur-ecran">${esc(H.titre)}</legend>${H.selections.map((x) => `<label class="vs-choix"><input type="radio" name="vs-resume-selection" value="${esc(x.methode)}" data-on-change="ResumePratique.changer"${_choix.methode === x.methode ? ' checked' : ''}> ${esc(x.mot)}</label>`).join('')}</fieldset>${nombre}
            <p class="vs-note" id="vs-resume-manque" role="status">${esc(motDuManque())}</p>`);
    }

    /** Les questions communes (js/questions-pratique.js), sous ce que le résumé dit des réglages. */
    const reglagesHTML = () => (_lu.famille ? bloc(V().MOTS.reglages.titre, `${encadreHTML(_lu.regler)}${_lu.regler ? note(MOTS.rappelAide) : ''}${QE().html()}${_lu.famille === 'specifications' ? note(V().MOTS.reglages.types) : ''}`) : '');

    /** La pratique choisie ouvre ses questions ; en changer les reprend du début. L'échelle que le résumé désigne est déjà choisie, et se change. */
    function ouvrirLesQuestions() {
        if (!_lu.famille || _questionsDe === _lu.famille) return;
        _questionsDe = _lu.famille;
        const employee = _lu.famille === 'standards' ? echelleEmployee() : null;
        const echelle = employee ? employee.id : (_lu.famille === 'standards' && estCelleDeDepart(_lu.echelle) ? QE().DEPART : '');
        V().ouvrirLesQuestions(_lu.famille, () => (_lu.famille === 'hybride' ? { reponses: { repriseOfferte: _choix.reprise ? 'oui' : 'non', resultatsQuiComptent: _choix.methode, nbArtefactsRetenus: _choix.nombre } }
            : { cibles: _lu.cibles.filter((c) => c.etiquette).map((c) => c.etiquette) }), echelle ? { echelleId: echelle } : {});
    }

    function ciblesHTML() {
        if (_lu.famille !== 'standards') return _lu.cibles.length ? bloc(MOTS.ciblesTitre, note(MOTS.ciblesAilleurs(_lu.cibles.length))) : '';
        if (!_lu.cibles.length) return bloc(MOTS.ciblesTitre, note(MOTS.sansCible));
        return bloc(MOTS.cibles, _lu.cibles.map((c, i) => `<div class="vs-resume-cible"><div class="groupe-form"><label for="vs-resume-cible-${i}">${esc(MOTS.cible(i + 1))}</label>
                <input type="text" id="vs-resume-cible-${i}" class="controle-form" maxlength="${LONGUEUR_CIBLE}" value="${esc(c.etiquette)}">${c.enonce ? note(MOTS.coupee) : ''}</div>
            <div class="groupe-form"><label for="vs-resume-criteres-${i}">${esc(MOTS.criteres)}</label>
                <textarea id="vs-resume-criteres-${i}" class="controle-form vs-resume-criteres" rows="2">${esc(c.criteres.join('\n'))}</textarea></div></div>`).join('') + (_lu.descriptions ? note(MOTS.descriptions) : ''));
    }

    const lesEchelles = () => (db.getSync(cle('echellesTemplates'), []) || []).filter((e) => e && e.id);

    /** L'échelle que la pratique « Par standards » emploiera : la sienne si un niveau y vaut 0 %, sinon celle de départ (null). */
    function echelleEmployee() {
        const reconnue = echelleReconnue(_lu.echelle, lesEchelles());
        const zero = reconnue && window.EnsemblesCibles ? window.EnsemblesCibles.niveauxSansDonneePossibles(reconnue)[0] : null;
        return zero ? { id: reconnue.id } : null;
    }

    /** @returns {{mots: string[], construire: boolean}} */
    function motsDeLEchelle() {
        const standards = _lu.famille === 'standards';
        const reconnue = echelleReconnue(_lu.echelle, lesEchelles());
        if (reconnue && !standards) return { mots: [MOTS.echelleReconnue(reconnue.nom), MOTS.echelleProduction], construire: false };
        if (reconnue && echelleEmployee()) return { mots: [MOTS.echelleReconnue(reconnue.nom), MOTS.echelleEmployee], construire: false };
        if (standards && estCelleDeDepart(_lu.echelle)) return { mots: [MOTS.echelleDeDepart], construire: false };
        const manque = reconnue ? MOTS.echelleSansZero(reconnue.nom) : MOTS.echelleInconnue;
        return { mots: standards ? [manque, MOTS.echelleRemplacee] : [manque], construire: true };
    }

    function echelleHTML() {
        const e = _lu.echelle;
        if (!e || !_lu.famille || _lu.famille === 'specifications') return '';
        const seuil = (nom, s) => (s.code ? `${nom} : ${s.code}${s.valeur ? ` (${s.valeur})` : ''}` : '');
        const { mots, construire } = motsDeLEchelle();
        const geste = construire && window.DemarcheEchelle ? `<p class="vs-gestes">${bouton('construireLEchelle', MOTS.construire)}</p>` : '';
        return bloc(MOTS.echelle, `<p class="vs-valeur">${esc(e.codes.join(' · '))}</p>${[seuil(MOTS.reussite, e.reussite), seuil(MOTS.maitrise, e.maitrise)].filter(Boolean).map(note).join('')}${mots.map(note).join('')}${geste}`);
    }

    function motDuManque() {
        if (!_choix.methode) return _choix.reprise ? '' : V().MOTS.hybride.cumulative;
        if (_choix.methode !== 'tous') return window.VueSimpleDonnees.nombreRetenuValide(_choix.nombre) ? '' : MOTS.nombreManque;
        return V().seraitHybride(_choix) ? '' : V().MOTS.hybride.cumulative;
    }

    /** « Créer » attend une pratique choisie et, pour l'hybride, ce qui la rend hybride. */
    const increable = () => !_lu || !_lu.famille || (_lu.famille === 'hybride' && !!motDuManque()) || !(sansCible() || QE().pretes());
    /** « Par standards » sans cible dans le résumé : elles s'écrivent à l'étape suivante, avec les questions. */
    const sansCible = () => _lu.famille === 'standards' && !_lu.cibles.some((c) => c.etiquette);

    const luHTML = () => `<p class="vs-intro">${esc(MOTS.luIntro)}</p>${familleHTML()}${_lu.famille === 'hybride' ? hybrideHTML() : ''}${ciblesHTML()}${echelleHTML()}${sansCible() ? '' : reglagesHTML()}
        ${_lu.decider ? bloc(MOTS.decider, note(phrase(_lu.decider))) : ''}<div id="vs-resume-retour"></div>
        <p class="vs-gestes">${bouton('creer', MOTS.creer, true, ` id="vs-resume-creer"${increable() ? ' disabled' : ''}`)}${bouton('revenirAuTexte', MOTS.revenirTexte)}</p>`;

    const html = () => (_etape === 'lu' && _lu ? luHTML() : collerHTML());
    const titre = () => (_etape === 'lu' && _lu ? MOTS.luTitre : MOTS.collerTitre);

    /* ============================ Les gestes ============================ */

    function direLErreur(texte) {
        const place = $('vs-resume-retour');
        if (place) place.innerHTML = `<p class="vs-erreur" role="alert">${esc(texte)}</p>`;
    }

    function allerA(etape) {
        _etape = etape;
        _ouvert = true;
        V().redessinerLaPratique();
        window.scrollTo(0, 0);
    }

    function ouvrir() {
        allerA(_lu ? 'lu' : 'coller');
        const champ = $('vs-resume-texte');
        if (champ) champ.focus();
    }

    /** Le résumé quitte l'écran ; le texte et les corrections restent, pour qui revient. */
    function fermer() {
        if (_ouvert) { noterLeTexte(); noterLesChamps(); }
        _ouvert = false;
    }

    function noterLeTexte() { const champ = $('vs-resume-texte'); if (champ) _texte = champ.value; }

    function lireLeTexte() {
        noterLeTexte();
        const lu = lire(_texte);
        if (!lu) { direLErreur(MOTS.illisible); $('vs-resume-texte').focus(); return; }
        _lu = lu;
        _choix = { reprise: false, methode: '', nombre: '' };
        _questionsDe = '';
        ouvrirLesQuestions();
        allerA('lu');
    }

    function noterLHybride() {
        const reprise = $('vs-resume-reprise'), nombre = $('vs-resume-nombre');
        const selection = document.querySelector('input[name="vs-resume-selection"]:checked');
        if (reprise) _choix = { reprise: reprise.checked, methode: selection ? selection.value : _choix.methode, nombre: nombre ? nombre.value : _choix.nombre };
    }

    /** Ce que les champs disent, reporté dans le résumé lu. */
    function noterLesChamps() {
        if (!_lu) return;
        const famille = document.querySelector('input[name="vs-resume-famille"]:checked');
        if (famille) _lu.famille = famille.value;
        _lu.cibles.forEach((c, i) => {
            const nom = $(`vs-resume-cible-${i}`), criteres = $(`vs-resume-criteres-${i}`);
            if (!nom || !criteres) return;
            c.etiquette = nom.value.trim();
            c.criteres = criteres.value.split(/\r?\n/).map((l) => l.trim().slice(0, LONGUEUR_CRITERE)).filter(Boolean);
        });
        noterLHybride();
        ouvrirLesQuestions();
    }

    function changer(el) {
        if (QE().ouverte()) QE().noter();
        noterLesChamps();
        V().redessinerLaPratique();
        const memes = el && el.name ? Array.from(document.querySelectorAll(`input[name="${el.name}"]`)).find((x) => x.value === el.value) : (el && $(el.id));
        if (memes) memes.focus();
    }

    /** Le nombre s'écrit : seuls le bouton et sa raison suivent. */
    function suivre() {
        noterLHybride();
        $('vs-resume-manque').textContent = motDuManque();
        QE().suivre();
    }

    async function creer() {
        QE().noter();
        noterLesChamps();
        if (increable()) return;
        const standards = _lu.famille === 'standards';
        // Une cible vidée à l'écran est retirée ; ses critères partent avec elle.
        const cibles = _lu.cibles.filter((c) => c.etiquette);
        const refus = standards ? window.VueSimpleDonnees.refusDesCibles(cibles.map((c) => c.etiquette)) : null;
        if (refus && refus.refus === 'aucuneCible') { _ouvert = false; await V().choisirModele('par-standards'); return; }
        if (refus) { direLErreur(V().MOTS.refus[refus.refus](refus)); return; }
        const { regler, famille } = _lu;
        _ouvert = false;
        const id = await V().creerDepuisResume({ famille, cibles, reponses: QE().reponses() });
        if (!id) { _ouvert = true; return; }
        _rappel = regler ? { pratiqueId: id, texte: regler } : null;
        _lu = null;
        _texte = '';
        _etape = 'coller';
    }

    let _enCours = false;
    /** Un double clic ne crée pas deux pratiques. */
    const creerUneFois = async () => {
        if (_enCours) return;
        _enCours = true;
        try { await creer(); } finally { _enCours = false; }
    };

    window.ResumePratique = {
        MOTS, ouvert: () => _ouvert, titre, html, offreHTML, rappelHTML, ouvrir, fermer, lireLeTexte, changer, suivre, noter: noterLesChamps, increable, creer: creerUneFois,
        quitter: () => { fermer(); V().retourFamilles(); }, revenirAuTexte: () => { noterLesChamps(); allerA('coller'); },
        construireLEchelle: () => { fermer(); window.DemarcheEchelle.aller(); },
        pur: { lire, echelleReconnue }
    };
})();
