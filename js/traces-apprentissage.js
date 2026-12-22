/**
 * LES TRACES D'APPRENTISSAGE — lot A de la 1.275 (14 déc. 2026)
 *
 * Cadrage : /mnt/project-files/plan-1.275/CADRAGE-profil-categorie-suivie.md (version 2, 14 déc. 2026 ; décisions de
 * Grégoire du 14 déc., 8 h 46 à 9 h 14). Remplace le profil « Gestes cognitifs » (actions-rlo.js, retiré : six
 * identifiants fixes, un relevé figé à l'enregistrement, un interrupteur « Observation des actions »).
 *
 * CE QUE C'EST. Une section du profil, dans TOUTES les pratiques, qui compte les tampons des catégories d'observation
 * (le réglage qui existait déjà, lu par travaux-outils.js : Annotation › Tampons, case « D'observation ») :
 *   - posés sur les copies de l'étudiant·e (origine « production ») : par production, et sur le trimestre ;
 *   - inscrits en « Par standards » à l'écran Observer (origines « observation » et « conversation ») : sur le trimestre.
 * Rangés par critère quand le tampon en déclare un (`personnalisationObservations[id].critere`). Rien en dur : les
 * tampons, leurs noms, leurs catégories et leurs critères sont ceux de l'enseignant·e.
 *
 * LECTURE SEULE, et EN DIRECT. Rien n'est écrit à l'enregistrement d'une évaluation (l'ancien relevé `actionsRLO`
 * l'était) : les tampons se comptent sur l'annotation telle qu'elle est. Les relevés `actionsRLO` déjà écrits restent
 * dans les évaluations, ni lus ni effacés (décision Q5 du 14 déc., 9 h 12).
 *
 * QUATRE RÈGLES DE COMPTE (suppositions nommées au rapport du lot) :
 *   1. Un tampon compte s'il est d'une catégorie d'observation MAINTENANT (`travauxOutils.tamponSuivi`, lu au présent).
 *      Un tampon à soi supprimé compte sous son dernier nom (Q3), tant que sa catégorie est d'observation.
 *   2. Les copies : celles du groupe-cours actif (`obtenirFichiersGroupeActif`), hors corbeille, rattachées à une
 *      production. Une copie annotée qui n'est pas encore évaluée compte : la trace est sur la copie.
 *   3. Une inscription d'origine « production » ne compte pas une seconde fois : ses tampons sont COPIÉS de la copie,
 *      déjà comptée. Une inscription annulée ne compte pas. Une inscription compte chacun de ses tampons une fois.
 *   4. Une inscription se nomme par le nom ACTUEL du tampon quand il existe encore ; sinon, par le nom copié.
 *
 * Mots de l'écran : VALIDÉS le 14 déc. 2026 (plans de travail/TEXTES-2026-12-14-traces-apprentissage.md).
 *
 * LOT B, 1.277 (15 déc. 2026) — LES OBSERVATIONS SUR UN CRITÈRE, ET LES NOTES ÉCRITES (consigne
 * plans de travail/CONSIGNE-2026-12-15-traces-lot-B-observer-criteres-1.277.md, § B4 ; QB3 de Grégoire, 11 h 41).
 * Mots neufs VALIDÉS (15 déc. 2026, 12 h 33) : plans de travail/TEXTES-2026-12-15-traces-lot-B.md.
 *   5. LE RANGEMENT. Un tampon posé sur une COPIE se range sous le critère qu'il DÉCLARE. Une observation ou une
 *      conversation faite hors de « Par standards » (pseudo-ensemble `criteres:<groupe-cours>`) se range sous le critère
 *      CHOISI à l'écran (`cibleId`), quel que soit le critère que ses tampons déclarent. Les inscriptions « Par
 *      standards » gardent le rangement du lot A (le critère déclaré par le tampon). Deux noms qui ne diffèrent que par
 *      les majuscules, les accents ou les espaces sont UN critère (`cleCritere`).
 *   6. LE NOM D'UN CRITÈRE : celui du cours aujourd'hui (`CriteresDuCours`) ; sinon celui que l'observation a gardé
 *      (`cibleNom`, le plus récent) ; sinon celui que le tampon déclare.
 *   7. UNE NOTE ÉCRITE (QB3) : une observation ou une conversation qui porte un texte compte une « note écrite » sous son
 *      critère, même sans tampon, et son texte se lit avec sa date (« Ce que tu as écrit »). La règle vaut aussi pour les
 *      inscriptions « Par standards » : elles n'ont pas de critère choisi, leur note se compte « sans critère » et se lit
 *      sous le nom de sa cible. Une inscription d'origine « production » n'y entre pas (règle 3).
 *   8. Seuls les pseudo-ensembles reçus (`ensemblesCriteres` : ceux du cours actif) sont lus : l'observation d'un autre
 *      cours du même trimestre ne paraît pas ici.
 *   9. La section se montre dès qu'il y a une catégorie d'observation OU une observation sur un critère du cours.
 */
(function () {
    'use strict';

    const MOTS = Object.freeze({
        titre: 'Traces d’apprentissage',
        // Lot B (15 déc. 2026) : Observer existe hors de « Par standards » ; la phrase validée le 14 déc. le disait
        // réservé à « Par standards ». VALIDÉ (B-T17) le 15 déc. 2026.
        aide: (categories) => `Les tampons de ${categories} que tu as posés pour cet·te étudiant·e, sur ses productions et à l’écran Observer, et ce que tu y as écrit. Tu choisis tes catégories d’observation dans Annotation › Tampons.`,
        aideSansCategorie: 'Ce que tu as noté pour cet·te étudiant·e à l’écran Observer. Pour y compter aussi des tampons, choisis tes catégories d’observation dans Annotation › Tampons.',
        categories: (noms) => noms.length === 1 ? `ta catégorie « ${noms[0]} »`
            : `tes catégories ${noms.slice(0, -1).map(n => `« ${n} »`).join(', ')} et « ${noms[noms.length - 1]} »`,
        titreTrimestre: 'Sur le trimestre',
        titreProductions: 'Par production',
        colTampon: 'Tampon',
        colCopies: 'Sur ses productions',
        colObservation: 'En observation',
        colConversation: 'En conversation',
        colTotal: 'Total',
        colProduction: 'Production',
        sansCritere: 'Sans critère',
        critere: (texte) => `Critère : ${texte}`,
        retire: 'supprimé',
        productionInconnue: 'Production retirée',
        aucuneTrace: 'Aucun tampon d’observation pour l’instant, ni sur ses productions ni à l’écran Observer.',
        aucuneCopie: 'Aucun tampon d’observation sur ses productions pour l’instant.',
        // Lot B (15 déc. 2026), mots VALIDÉS (TEXTES-2026-12-15-traces-lot-B.md).
        notesEcrites: 'Notes écrites',
        titreNotes: 'Ce que tu as écrit',
        cible: (texte) => `Cible : ${texte}`,
        cibleInconnue: 'En « Par standards »',
        observation: 'Observation',
        conversation: 'Conversation',
        note: 'Ces comptes disent ce que tu as noté en annotant et en observant. Ils ne relèvent pas tout ce que l’étudiant·e a fait.'
    });

    const esc = (t) => echapperHtml(t == null ? '' : String(t));   // la règle 1 de sécurité : aucun repli sans échappement

    /* ------------------------------------------------------------------ Le compte (fonctions pures) */

    /**
     * Les tampons suivis posés sur UNE annotation : `Map(id → { tampon, n })`. `lireTampon(id)` rend la forme de
     * `travauxOutils.tamponSuivi`, ou null (le tampon ne compte pas).
     */
    function compterAnnotation(annotation, lireTampon) {
        const comptes = new Map();
        const pages = (annotation && annotation.pages && typeof annotation.pages === 'object') ? annotation.pages : {};
        Object.keys(pages).forEach(rang => {
            const page = pages[rang];
            (page && Array.isArray(page.stickers) ? page.stickers : []).forEach(pose => {
                const id = pose && pose.autocollantId != null ? String(pose.autocollantId) : '';
                if (!id) return;
                const tampon = lireTampon(id);
                if (!tampon) return;
                const c = comptes.get(id) || { tampon, n: 0 };
                c.n++;
                comptes.set(id, c);
            });
        });
        return comptes;
    }

    /** Un lecteur de tampon qui ne lit chaque identifiant qu'une fois. */
    function _memoriser(lireTampon) {
        const lus = new Map();
        const lire = typeof lireTampon === 'function' ? lireTampon : () => null;
        return (id) => { if (!lus.has(id)) lus.set(id, lire(id) || null); return lus.get(id); };
    }

    /**
     * LES TRACES D'UN·E ÉTUDIANT·E.
     * @param {Object} o
     * @param {Array} o.fichiers - les copies (`{ id, etudiantDA, productionId, statut }`)
     * @param {Array} o.annotations - `{ fichierId, pages }`
     * @param {Array} [o.inscriptions] - la liste `inscriptionsCibles` (inscriptions et annulations)
     * @param {Array} [o.productions] - pour l'ordre et le titre des productions
     * @param {string} o.da
     * @param {function(string): ?Object} o.lireTampon - `travauxOutils.tamponSuivi`
     * @param {Array<string>} [o.categories] - les catégories d'observation, dans l'ordre de la palette (pour ranger)
     * @param {Array<string>} [o.ordre] - les identifiants des tampons dans l'ordre de la palette ; les autres (masqués,
     *   retirés) viennent après, par nom
     * @param {Object} [o.inscrits] - `InscriptionsCibles` (pour l'origine et les annulations) ; absent : aucune inscription lue
     * @param {Array<{id, etiquette}>} [o.criteres] - lot B : les critères du cours (`CriteresDuCours.lister`), pour le nom et l'ordre
     * @param {Array<string>|boolean} [o.ensemblesCriteres] - lot B : les pseudo-ensembles à lire (`true` : tous ; absent : aucun)
     * @param {function(string): string} [o.cleDe] - lot B : la règle de la clé d'un nom de critère (absente : `cleCritere`)
     * @returns {{ tampons: Array, productions: Array, total: number, groupes: Array, notes: Array, totalNotes: number, observations: Array }}
     *   tampons : `{ id, nom, categorieId, categorieNom, critere, emoji, retire, copies, observation, conversation, total }`
     *   productions : `{ productionId, titre, comptes: { [id]: n } }`, dans l'ordre des productions
     *   groupes (lot B) : le trimestre rangé par critère, « sans critère » à la fin :
     *     `{ cle, critere, tampons: [la forme ci-dessus, comptée dans CE critère], notes: { observation, conversation } }`
     *   notes (lot B) : les textes écrits, le plus récent d'abord :
     *     `{ id, date, origine, texte, cle, critere, deCritere, ensembleId, cibleId }`
     *   observations (lot B) : par critère OBSERVÉ hors de « Par standards », pour l'export :
     *     `{ cle, critere, observation: { [tamponId]: n }, conversation: { [tamponId]: n }, notes: { observation, conversation } }`
     */
    function calculer(o) {
        const q = o || {};
        const da = String(q.da);
        const lire = _memoriser(q.lireTampon);
        const cleDe = _regleDeCle(q.cleDe);
        const parTampon = new Map();
        const forme = (t) => ({ id: t.id, nom: t.nom || t.id, categorieId: t.categorieId || '', categorieNom: t.categorieNom || '',
            critere: t.critere || '', emoji: t.emoji || '', retire: !!t.retire, copies: 0, observation: 0, conversation: 0, total: 0 });
        const ligne = (t) => {
            if (!parTampon.has(t.id)) parTampon.set(t.id, forme(t));
            return parTampon.get(t.id);
        };
        // Lot B : le même compte, rangé par critère. `nomVu` : le nom sous lequel ce critère arrive (tampon ou observation).
        const groupes = new Map();
        const groupe = (cleNom, nomVu, deLObservation) => {
            if (!groupes.has(cleNom)) groupes.set(cleNom, { cle: cleNom, nomTampon: '', nomObserve: '', lignes: new Map(), notes: { observation: 0, conversation: 0 } });
            const g = groupes.get(cleNom);
            if (nomVu && deLObservation) g.nomObserve = nomVu;          // la plus récente lue l'emporte (les entrées s'ajoutent au bout)
            else if (nomVu && !g.nomTampon) g.nomTampon = nomVu;         // le premier nom déclaré, comme au lot A
            return g;
        };
        const ligneDuGroupe = (g, t) => {
            if (!g.lignes.has(t.id)) g.lignes.set(t.id, forme(t));
            return g.lignes.get(t.id);
        };
        const groupeDeclare = (t) => groupe(t.critere ? cleDe(t.critere) : '', t.critere || '', false);
        const notes = [];
        const observes = new Map();
        const observe = (cleNom) => {
            if (!observes.has(cleNom)) observes.set(cleNom, { cle: cleNom, observation: {}, conversation: {}, notes: { observation: 0, conversation: 0 } });
            return observes.get(cleNom);
        };

        // 1. Les copies (origine « production »).
        const annotationDe = new Map();
        (Array.isArray(q.annotations) ? q.annotations : []).forEach(a => { if (a && a.fichierId && !annotationDe.has(a.fichierId)) annotationDe.set(a.fichierId, a); });
        const parProduction = new Map();
        (Array.isArray(q.fichiers) ? q.fichiers : [])
            .filter(f => f && f.productionId && String(f.etudiantDA) === da && f.statut !== 'corbeille')
            .forEach(f => {
                const comptes = compterAnnotation(annotationDe.get(f.id), lire);
                if (comptes.size === 0) return;
                const pid = String(f.productionId);
                const cumul = parProduction.get(pid) || {};
                comptes.forEach(({ tampon, n }) => {
                    const l = ligne(tampon);
                    l.copies += n;
                    l.total += n;
                    const lg = ligneDuGroupe(groupeDeclare(tampon), tampon);   // sous le critère que le tampon déclare
                    lg.copies += n;
                    lg.total += n;
                    cumul[tampon.id] = (cumul[tampon.id] || 0) + n;
                });
                parProduction.set(pid, cumul);
            });

        // 2. Les inscriptions d'observation et de conversation (écran Observer : « Par standards », ou un critère du cours).
        const I = q.inscrits;
        const categories = Array.isArray(q.categories) ? q.categories : null;
        // Un tampon inscrit compte s'il est suivi : au présent, ou retiré d'une catégorie encore d'observation ; sinon, la
        // copie n'entre que si sa catégorie copiée est d'observation (un tampon jamais connu de ce poste).
        const tamponSuiviDe = (copie) => {
            const id = String(copie.id);
            const present = lire(id);
            if (present) return present;
            if (!categories || categories.indexOf(copie.categorieId) === -1) return null;
            return { id, nom: copie.nom, categorieId: copie.categorieId, categorieNom: copie.categorieNom, critere: copie.critere, emoji: copie.emoji, retire: true };
        };
        // QB3 : la note écrite compte sous son critère (ou « sans critère » en « Par standards ») et se lit avec sa date.
        const noterLeTexte = (e, origine, cleChoisie) => {
            const deCritere = cleChoisie !== null;
            const texte = String(e.noteBreve == null ? '' : e.noteBreve).trim();
            if (!texte) return;
            const g = deCritere ? groupe(cleChoisie, e.cibleNom || '', true) : groupe('', '', false);
            g.notes[origine]++;
            if (deCritere) observe(cleChoisie).notes[origine]++;
            notes.push({ id: String(e.id), date: String(e.date || ''), horodatage: String(e.horodatage || ''), origine, texte, cle: g.cle,
                deCritere, ensembleId: String(e.ensembleId || ''), cibleId: String(e.cibleId || '') });
        };
        // Sous le critère CHOISI à l'écran (lot B) ; en « Par standards », sous celui que le tampon déclare (lot A).
        const compterLesTampons = (e, origine, cleChoisie) => {
            I.lireTampons(e).forEach(copie => {
                const tampon = tamponSuiviDe(copie);
                if (!tampon) return;
                const l = ligne(tampon);
                l[origine]++;
                l.total++;
                const lg = ligneDuGroupe(cleChoisie !== null ? groupe(cleChoisie, e.cibleNom || '', true) : groupeDeclare(tampon), tampon);
                lg[origine]++;
                lg.total++;
                if (cleChoisie === null) return;
                const ob = observe(cleChoisie)[origine];
                ob[tampon.id] = (ob[tampon.id] || 0) + 1;
            });
        };
        if (I && Array.isArray(q.inscriptions)) {
            const annulees = I.annulationsParInscription(q.inscriptions);
            const lue = _lecteurDesEnsembles(I, q.ensemblesCriteres);
            q.inscriptions.forEach(e => {
                if (!e || e.type !== 'inscription' || !e.id || String(e.da) !== da || annulees.has(e.id)) return;
                const origine = I.lireOrigine(e);
                if (origine !== I.ORIGINES.OBSERVATION && origine !== I.ORIGINES.CONVERSATION) return;
                // Lot B : une observation sur un critère ne se lit que dans les pseudo-ensembles reçus (ceux du cours actif).
                const ou = lue(e);
                if (ou.ecartee) return;
                const cleChoisie = ou.deCritere ? String(e.cibleId || '') : null;
                if (cleChoisie !== null) groupe(cleChoisie, e.cibleNom || '', true);   // le nom gardé, même si aucun tampon n'est suivi
                noterLeTexte(e, origine, cleChoisie);
                compterLesTampons(e, origine, cleChoisie);
            });
        }

        // 3. L'ordre : celui de la palette (catégories, puis tampons) ; ce qu'elle n'offre pas, après, par nom.
        const rang = (liste, id) => { const i = (Array.isArray(liste) ? liste : []).indexOf(id); return i === -1 ? 1e6 : i; };
        const parPalette = (a, b) => (rang(q.categories, a.categorieId) - rang(q.categories, b.categorieId))
            || (rang(q.ordre, a.id) - rang(q.ordre, b.id)) || String(a.nom).localeCompare(String(b.nom), 'fr');
        const tampons = Array.from(parTampon.values()).sort(parPalette);
        const productions = Array.isArray(q.productions) ? q.productions : [];
        const rangProduction = (pid) => { const i = productions.findIndex(p => p && String(p.id) === pid); return i === -1 ? 1e6 : i; };
        const lignesProductions = Array.from(parProduction.keys()).sort((a, b) => rangProduction(a) - rangProduction(b)).map(pid => {
            const p = productions.find(x => x && String(x.id) === pid);
            return { productionId: pid, titre: p ? (p.titre || p.nom || '') : '', connue: !!p, comptes: parProduction.get(pid) };
        });

        // 4. Lot B : les critères. Le nom (règle 6), l'ordre (celui du cours, puis l'ordre d'arrivée ; « sans critère » à la fin).
        const duCours = (Array.isArray(q.criteres) ? q.criteres : []).filter(c => c && c.id);
        const nomDuCours = new Map(duCours.map(c => [String(c.id), String(c.etiquette || '')]));
        const nomDe = (g) => (g.cle === '' ? '' : (nomDuCours.get(g.cle) || g.nomObserve || g.nomTampon || g.cle));
        const rangCours = (cleNom) => { const i = duCours.findIndex(c => String(c.id) === cleNom); return i === -1 ? 1e6 : i; };
        const arrives = Array.from(groupes.values());
        const listeGroupes = arrives.filter(g => g.cle !== '')
            .map((g, i) => ({ g, i })).sort((a, b) => (rangCours(a.g.cle) - rangCours(b.g.cle)) || (a.i - b.i)).map(x => x.g)
            .concat(arrives.filter(g => g.cle === ''))
            .map(g => ({ cle: g.cle, critere: nomDe(g), tampons: Array.from(g.lignes.values()).sort(parPalette), notes: g.notes }))
            .filter(g => g.tampons.length > 0 || g.notes.observation + g.notes.conversation > 0);
        const nomParCle = new Map(arrives.map(g => [g.cle, nomDe(g)]));
        notes.forEach(n => { n.critere = nomParCle.get(n.cle) || ''; });
        notes.sort((a, b) => String(b.date).localeCompare(String(a.date)) || String(b.horodatage).localeCompare(String(a.horodatage)));
        notes.forEach(n => { delete n.horodatage; });
        const observations = Array.from(observes.values())
            .map((ob, i) => ({ ob, i })).sort((a, b) => (rangCours(a.ob.cle) - rangCours(b.ob.cle)) || (a.i - b.i))
            .map(({ ob }) => Object.assign({ critere: nomParCle.get(ob.cle) || ob.cle }, ob));
        return { tampons, productions: lignesProductions, total: tampons.reduce((s, t) => s + t.total, 0),
            groupes: listeGroupes, notes, totalNotes: notes.length, observations };
    }

    /**
     * Où lire une inscription (lot B) : `{ deCritere, ecartee }`. Une observation sur un critère (pseudo-ensemble) n'est
     * lue que si son ensemble est de ceux qu'on reçoit (`true` : tous) ; une inscription « Par standards » l'est toujours.
     */
    function _lecteurDesEnsembles(I, ensemblesCriteres) {
        const tous = ensemblesCriteres === true;
        const recus = new Set(Array.isArray(ensemblesCriteres) ? ensemblesCriteres : []);
        const estDeCritere = typeof I.estEnsembleDeCriteres === 'function' ? I.estEnsembleDeCriteres : () => false;
        return (e) => {
            const deCritere = estDeCritere(e.ensembleId);
            return { deCritere, ecartee: deCritere && !tous && !recus.has(e.ensembleId) };
        };
    }

    /** La règle de la clé d'un nom de critère : celle qu'on reçoit, sinon `cleCritere` (profil-etudiant-helpers.js) ;
     *  sans elle (un banc qui ne la charge pas), le repli du lot A : sans égard à la casse. */
    function _regleDeCle(option) {
        if (typeof option === 'function') return option;
        if (typeof window.cleCritere === 'function') return window.cleCritere;
        return (nom) => String(nom || '').toLocaleLowerCase('fr');
    }

    /* ------------------------------------------------------------------ Lire ce qui est en mémoire */

    function _aDesCategories() {
        const outils = window.travauxOutils;
        return !!(outils && typeof outils.nomsCategoriesObservation === 'function' && outils.nomsCategoriesObservation().length > 0);
    }

    /** Les pseudo-ensembles de critères du cours actif (lot B) ; `[]` quand la porte n'est pas chargée. */
    function _ensemblesDuCours() {
        const porte = window.ObserverCriteres;
        return (porte && typeof porte.ensemblesDuCours === 'function') ? porte.ensemblesDuCours() : [];
    }

    /** Vrai quand le cours actif porte au moins une observation ou une conversation non annulée sur un critère (lot B). */
    function _aDesObservationsSurCritere() {
        const I = window.InscriptionsCibles;
        const ensembles = _ensemblesDuCours();
        if (!I || typeof I.lireToutes !== 'function' || ensembles.length === 0) return false;
        const liste = I.lireToutes();
        const annulees = I.annulationsParInscription(liste);
        return liste.some(e => e && e.type === 'inscription' && e.id && !annulees.has(e.id) && ensembles.indexOf(e.ensembleId) !== -1);
    }

    /** Vrai quand la section se montre : au moins une catégorie d'observation (la démo coche « Opérations »), ou, depuis
     *  le lot B, au moins une observation sur un critère du cours (une note écrite se lit sans catégorie). */
    function estActive() {
        return _aDesCategories() || _aDesObservationsSurCritere();
    }

    /** Les traces de l'étudiant·e, lues sur ce qui est en mémoire. Rien n'est écrit. */
    function tracesDe(da) {
        const outils = window.travauxOutils, stockage = window.travauxStockage;
        if (!outils || typeof outils.tamponSuivi !== 'function' || !stockage) return { tampons: [], productions: [], total: 0, groupes: [], notes: [], totalNotes: 0, observations: [] };
        const I = window.InscriptionsCibles;
        const porte = window.ObserverCriteres;
        return calculer({
            da,
            fichiers: stockage.obtenirFichiersGroupeActif(),
            annotations: stockage.obtenirAnnotations(),
            inscriptions: I && typeof I.lireToutes === 'function' ? I.lireToutes() : [],
            inscrits: I || null,
            productions: (typeof window.obtenirDonneesSelonMode === 'function') ? (window.obtenirDonneesSelonMode('productions') || []) : [],
            lireTampon: outils.tamponSuivi,
            categories: outils.nomsCategoriesObservation().map(c => c.id),
            ordre: (typeof outils.tamponsDObservation === 'function' ? outils.tamponsDObservation() : []).map(t => t.id),
            // Lot B : les critères du cours actif et ses pseudo-ensembles.
            criteres: (porte && typeof porte.criteres === 'function') ? porte.criteres() : [],
            ensemblesCriteres: _ensemblesDuCours()
        });
    }

    /* ------------------------------------------------------------------ L'écran */

    function _tamponHTML(t) {
        const outils = window.travauxOutils;
        const image = (outils && typeof outils.imageDuTampon === 'function') ? outils.imageDuTampon(t.id) : null;
        const dessin = image ? `<img class="tc-tampon-image${image.emoji ? ' tc-tampon-image--emoji' : ''}" src="${esc(image.src)}" alt="">`
            : (t.emoji ? `<span class="tc-tampon-emoji" aria-hidden="true">${esc(t.emoji)}</span>` : '');
        return `<span class="tc-tampon" data-tampon="${esc(t.id)}">${dessin}<span class="tc-tampon-nom">${esc(t.nom)}</span>`
            + `${t.retire ? ` <span class="ta-retire">(${esc(MOTS.retire)})</span>` : ''}</span>`;
    }

    function _aideHTML() {
        const noms = _aDesCategories() ? window.travauxOutils.nomsCategoriesObservation().map(c => c.nom) : [];
        return `<p class="tc-aide">${esc(noms.length ? MOTS.aide(MOTS.categories(noms)) : MOTS.aideSansCategorie)}</p>`;
    }

    function _carteTrimestreHTML(traces) {
        const avecInscriptions = traces.tampons.some(t => t.observation > 0 || t.conversation > 0) || traces.totalNotes > 0;
        const entete = `<tr><th scope="col">${esc(MOTS.colTampon)}</th><th scope="col" class="ta-nombre">${esc(MOTS.colCopies)}</th>`
            + (avecInscriptions ? `<th scope="col" class="ta-nombre">${esc(MOTS.colObservation)}</th><th scope="col" class="ta-nombre">${esc(MOTS.colConversation)}</th>`
                + `<th scope="col" class="ta-nombre">${esc(MOTS.colTotal)}</th>` : '') + '</tr>';
        const colonnes = avecInscriptions ? 5 : 2;
        const corps = traces.groupes.map(g => {
            const titre = `<tr class="ta-critere"><th scope="colgroup" colspan="${colonnes}">${esc(g.critere ? MOTS.critere(g.critere) : MOTS.sansCritere)}</th></tr>`;
            const ecrites = g.notes.observation + g.notes.conversation;
            // QB3 : les notes écrites comptent sous leur critère ; aucune n'est sur une copie.
            const rangeeNotes = ecrites > 0 ? `<tr class="ta-notes-compte"><th scope="row">${esc(MOTS.notesEcrites)}</th><td class="ta-nombre ta-zero">0</td>`
                + `<td class="ta-nombre">${g.notes.observation}</td><td class="ta-nombre">${g.notes.conversation}</td><td class="ta-nombre"><strong>${ecrites}</strong></td></tr>` : '';
            return titre + g.tampons.map(t => `<tr><th scope="row">${_tamponHTML(t)}</th><td class="ta-nombre">${t.copies}</td>`
                + (avecInscriptions ? `<td class="ta-nombre">${t.observation}</td><td class="ta-nombre">${t.conversation}</td><td class="ta-nombre"><strong>${t.total}</strong></td>` : '')
                + '</tr>').join('') + rangeeNotes;
        }).join('');
        return `<div class="profil-carte"><h4 class="ta-sous-titre">${esc(MOTS.titreTrimestre)}</h4>`
            + `<div class="pc-defilement"><table class="tableau ta-tableau"><thead>${entete}</thead><tbody>${corps}</tbody></table></div></div>`;
    }

    function _carteProductionsHTML(traces) {
        if (traces.productions.length === 0) return `<div class="profil-carte"><h4 class="ta-sous-titre">${esc(MOTS.titreProductions)}</h4><p class="tc-aide">${esc(MOTS.aucuneCopie)}</p></div>`;
        const tampons = traces.tampons.filter(t => t.copies > 0);
        const entete = `<tr><th scope="col">${esc(MOTS.colProduction)}</th>${tampons.map(t => `<th scope="col" class="ta-nombre">${_tamponHTML(t)}</th>`).join('')}</tr>`;
        const corps = traces.productions.map(p => `<tr><th scope="row">${esc(p.connue ? (p.titre || p.productionId) : MOTS.productionInconnue)}</th>`
            + tampons.map(t => `<td class="ta-nombre${p.comptes[t.id] ? '' : ' ta-zero'}">${p.comptes[t.id] || 0}</td>`).join('') + '</tr>').join('');
        return `<div class="profil-carte"><h4 class="ta-sous-titre">${esc(MOTS.titreProductions)}</h4>`
            + `<div class="pc-defilement"><table class="tableau ta-tableau ta-tableau--productions"><thead>${entete}</thead><tbody>${corps}</tbody></table></div></div>`;
    }

    /** « 3 décembre 2026 » pour une date 'AAAA-MM-JJ' (la règle du tableau des cibles) ; sinon la date telle quelle. */
    function _dateLisible(iso) {
        const T = window.TableauCibles;
        return (T && typeof T.dateLisible === 'function') ? T.dateLisible(iso) : String(iso || '');
    }

    /** Le nom de la cible d'une inscription « Par standards », lu de son ensemble ; '' quand il ne se retrouve pas. */
    function _nomDeLaCible(note) {
        const E = window.EnsemblesCibles;
        const ensemble = (E && typeof E.lireParId === 'function') ? E.lireParId(note.ensembleId) : null;
        const cible = ensemble && Array.isArray(ensemble.cibles) ? ensemble.cibles.find(c => c && String(c.id) === note.cibleId) : null;
        return cible ? String(cible.etiquette || '') : '';
    }

    /**
     * « CE QUE TU AS ÉCRIT » (lot B, QB3) : les notes écrites à l'écran Observer, datées, sous leur critère (ou sous leur
     * cible en « Par standards »), la plus récente d'abord. Une liste visible, sans rien à déplier : un iPad n'a pas de survol.
     */
    function _carteNotesHTML(traces) {
        if (!traces.notes.length) return '';
        const blocs = [];   // dans l'ordre des critères du trimestre, puis les cibles
        const bloc = (titre) => { let b = blocs.find(x => x.titre === titre); if (!b) { b = { titre, notes: [] }; blocs.push(b); } return b; };
        traces.groupes.filter(g => g.cle !== '').forEach(g => { if (traces.notes.some(n => n.deCritere && n.cle === g.cle)) bloc(MOTS.critere(g.critere)); });
        traces.notes.forEach(n => {
            if (n.deCritere) { bloc(MOTS.critere(n.critere || n.cle)).notes.push(n); return; }
            const cible = _nomDeLaCible(n);
            bloc(cible ? MOTS.cible(cible) : MOTS.cibleInconnue).notes.push(n);
        });
        const corps = blocs.filter(b => b.notes.length).map(b => `<h5 class="ta-notes-critere">${esc(b.titre)}</h5><ul class="ta-notes">`
            + b.notes.map(n => `<li class="ta-note-ecrite"><span class="ta-note-tete"><span class="ta-note-date">${esc(_dateLisible(n.date))}</span>`
                + ` <span class="ta-note-origine">${esc(n.origine === 'conversation' ? MOTS.conversation : MOTS.observation)}</span></span>`
                + `<span class="ta-note-texte">${esc(n.texte)}</span></li>`).join('') + '</ul>').join('');
        // Repliable (Grégoire, 15 déc. 2026, 13 h 19) : un <details> natif, sans script. Dépliée d'office (SUPPOSÉ) : QB3 veut
        // le texte lisible ; le nombre de notes reste au titre quand la carte est repliée.
        return `<details class="profil-carte ta-notes-carte" open><summary class="ta-sous-titre ta-notes-resume">${esc(MOTS.titreNotes)}`
            + ` <span class="ta-notes-nombre">(${traces.notes.length})</span></summary>${corps}</details>`;
    }

    /**
     * La section, pour un·e étudiant·e. Lecture seule ; tout texte de l'enseignant·e passe par `echapperHtml`.
     * @param {string} da
     * @returns {string}
     */
    function panneau(da) {
        if (!estActive()) return '';
        const traces = tracesDe(da);
        const tete = `<h3 class="pc-titre">${esc(MOTS.titre)}</h3>${_aideHTML()}`;
        if (traces.total === 0 && !traces.totalNotes) return `<div class="ta-panneau">${tete}<p class="tc-aide">${esc(MOTS.aucuneTrace)}</p></div>`;
        return `<div class="ta-panneau">${tete}${_carteTrimestreHTML(traces)}${_carteNotesHTML(traces)}${_carteProductionsHTML(traces)}`
            + `<p class="ta-note">${esc(MOTS.note)}</p></div>`;
    }

    window.TracesApprentissage = { MOTS, compterAnnotation, calculer, estActive, tracesDe, panneau };
})();
