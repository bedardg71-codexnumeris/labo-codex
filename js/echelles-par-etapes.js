/* ===============================
   MODULE ECHELLES-PAR-ETAPES : les règles et les gestes de la démarche « Construire une échelle » (31 déc. 2026, js/demarche-echelle.js)

   Une échelle s'y prépare hors de la fiche de Conception › Échelles de performance. Elle n'entre en base que complète (#574) : chaque
   niveau a son code, son nom, sa plage et sa valeur. Les plages se déduisent des débuts, ou des valeurs en « Par standards ».

   ON NE REMPLACE JAMAIS ICI une échelle qui a servi : `ouElleSert`, `blocageDe` et `inscritsDeLaPratique` le disent, et chaque
   écriture le revérifie dans la file de sa clé.
   =============================== */
(function () {
    'use strict';

    const vide = (v) => v === '' || v === null || v === undefined;
    const rempli = (t) => !!String(vide(t) ? '' : t).trim();
    const memeCode = (a, b) => String(a).trim().toUpperCase() === String(b).trim().toUpperCase();
    const COULEURS = ['critique', 'modere', 'minimal', 'nul'];

    /* ============================ Fonctions pures (éprouvées par Vitest) ============================ */

    /** « 74,5 % » donne 74.5 ; hors de 0 à 100 ou illisible : null ; vide : ''. Deux décimales au plus. */
    function lireNombre(texte) {
        const t = String(vide(texte) ? '' : texte).replace('%', '').replace(',', '.').trim();
        if (!t) return '';
        const n = Number(t);
        return Number.isFinite(n) && n >= 0 && n <= 100 ? Math.round(n * 100) / 100 : null;
    }

    /** « A : Atteint », « A - Atteint », « A Atteint » : le code, puis le nom. Une ligne sans code (« Non atteint ») est un nom. */
    const FORMES = [/^([^\s:;,=]{1,20})\s*[:;,=]\s*(.+)$/, /^(\S{1,20})\s*(?:\t|\s[-\u2013\u2014]\s)\s*(.+)$/, /^([A-Z\d][A-Z\d+-]{0,3})\s+(.+)$/];
    function lireLignes(texte) {
        return String(texte || '').normalize('NFC').split(/\r?\n/).map((l) => l.trim().replace(/^[-•*]\s+/, '')).filter(Boolean).map((ligne) => {
            const lu = FORMES.map((forme) => forme.exec(ligne)).find(Boolean);
            return lu ? { code: lu[1], nom: lu[2].trim() } : { code: '', nom: ligne };
        });
    }

    /** Un niveau, avec ce qui lui manque laissé vide. Les autres champs (palier SOLO, couleur) suivent. */
    function niveau(n) {
        const lu = n && typeof n === 'object' ? n : {};
        const texte = (v) => (vide(v) ? '' : String(v));
        const nombre = (v) => { const x = lireNombre(v); return x === null ? '' : x; };
        return Object.assign({}, lu, { code: texte(lu.code).trim().slice(0, 20), nom: texte(lu.nom).trim(), description: texte(lu.description).slice(0, 500),
            min: nombre(lu.min), max: nombre(lu.max), valeurCalcul: nombre(vide(lu.valeurCalcul) ? lu.valeur : lu.valeurCalcul) });
    }

    /** Hors « Par standards », aucun pourcentage ne donne le code « 0 » (`niveauDuPourcentage`). */
    const estLeZero = (n, parStandards) => !parStandards && String(n.code).trim() === '0';

    const arrondi = (x) => Math.round(x * 100) / 100;

    /**
     * Les niveaux avec leurs plages. Le début du premier est 0 ; la fin d'un niveau touche le début du suivant ; le dernier va à 100.
     * En « Par standards », les débuts sont à mi-chemin entre deux valeurs, comme dans l'échelle de départ de Luciole.
     */
    function poserLesPlages(niveaux, parStandards) {
        const tous = niveaux.map((n) => Object.assign({}, n));
        tous.filter((n) => estLeZero(n, parStandards)).forEach((n) => { n.min = 0; n.max = 0; });
        const suite = tous.filter((n) => !estLeZero(n, parStandards));
        suite.forEach((n, i) => {
            if (!i) n.min = 0;
            else if (parStandards) n.min = vide(n.valeurCalcul) || vide(suite[i - 1].valeurCalcul) ? '' : arrondi((n.valeurCalcul + suite[i - 1].valeurCalcul) / 2);
        });
        suite.forEach((n, i) => { const apres = suite[i + 1]; n.max = !apres ? 100 : vide(apres.min) || vide(n.min) ? '' : Math.max(n.min, arrondi(apres.min - 0.01)); });
        return tous;
    }

    /** Au moins deux niveaux, chacun avec un code différent et un nom : la règle de la fiche. */
    function niveauxNommes(niveaux) {
        const codes = niveaux.map((n) => String(n.code).trim().toUpperCase());
        return niveaux.length > 1 && niveaux.every((n) => rempli(n.code) && rempli(n.nom)) && new Set(codes).size === codes.length;
    }

    /** Ce qui manque à l'échelle elle-même pour entrer en base : des clés, dites par la démarche. */
    function manquesDeLEchelle(e, parStandards) {
        const manques = [];
        const suite = e.niveaux.filter((n) => !estLeZero(n, parStandards));
        const monte = (champ, strict) => suite.every((n, i) => !i || (strict ? n[champ] > suite[i - 1][champ] : n[champ] >= suite[i - 1][champ]));
        const valeurs = e.niveaux.every((n) => !vide(n.valeurCalcul));
        if (!parStandards && suite.some((n) => vide(n.min))) manques.push('debuts');
        else if (!parStandards && !monte('min', true)) manques.push('debutsQuiMontent');
        if (!valeurs) manques.push('valeurs');
        else if (parStandards && !monte('valeurCalcul', false)) manques.push('valeursQuiMontent');
        const rang = (code) => (rempli(code) ? e.niveaux.findIndex((n) => memeCode(n.code, code)) : -1);
        const [s, m] = [rang(e.seuilSuffisance), rang(e.seuilMaitrise)];
        if (s < 0) manques.push('suffisance');
        if (m < 0) manques.push('maitrise');
        if (s >= 0 && m >= 0 && s > m) manques.push('ordreDesSeuils');
        return manques;
    }

    /** Ce que la pratique « Par standards » exige de plus (`EnsemblesCibles.motifsRefusEchelle`) : un niveau « sans donnée », qui vaut 0 %. */
    function manqueDuSansDonnee(niveaux, code) {
        if (!rempli(code)) return 'sansDonnee';
        const designe = niveaux.find((n) => memeCode(n.code, code));
        return designe && designe.valeurCalcul === 0 ? '' : 'sansDonneeAZero';
    }

    /** Les échelles d'un fichier exporté par Luciole ou remis par l'IA, dans les formes que lit déjà l'import de la fiche. */
    function echellesDuFichier(donnees) {
        const d = donnees && typeof donnees === 'object' ? donnees : {};
        const contenu = d.contenu && typeof d.contenu === 'object' ? d.contenu : d;
        const liste = Array.isArray(contenu.echelles) ? contenu.echelles : [contenu.metadata_cc || !d.metadata ? contenu : Object.assign({}, contenu, { metadata_cc: d.metadata })];
        return liste.filter((e) => e && Array.isArray(e.niveaux) && e.niveaux.length);
    }

    /** Du plus faible au plus fort, quand chaque niveau dit où il commence ; sinon l'ordre reçu. */
    function duPlusFaible(niveaux) {
        return niveaux.some((n) => vide(n.min)) ? niveaux : niveaux.slice().sort((a, b) => a.min - b.min || (vide(a.max) ? 100 : a.max) - (vide(b.max) ? 100 : b.max));
    }

    /** Une production peut-elle prendre ou rendre cette échelle ici ? Rend ce qui l'empêche, ou null. */
    function blocageDe(production, echelleId, evaluations, cartouche) {
        const siennes = evaluations.filter((e) => e && String(e.productionId) === String(production.id));
        const autres = production.echelleId === echelleId ? siennes : siennes.filter((e) => e.echelleId !== echelleId);
        if (autres.length) return { evaluations: autres.length, echelleId: production.echelleId || (autres.find((e) => e.echelleId) || {}).echelleId || '' };
        if (cartouche && (production.echelleId === echelleId || cartouche.echelleId !== echelleId)) return { cartouche: cartouche.nom || '', echelleId: cartouche.echelleId || production.echelleId || '' };
        return null;
    }

    /* ============================ Lecture ============================ */

    const collection = (nom) => { const lue = db.getSync(cle(nom), []); return (Array.isArray(lue) ? lue : []).filter((x) => x && x.id); };
    const toutes = () => collection('echellesTemplates');

    /** Les deux échelles de départ, telles que Luciole les sème, qu'on ait modifié ou supprimé la sienne ou non. */
    const deLuciole = () => ({
        idme: { id: 'ECHELLE_IDME_DEPART', nom: 'Échelle de départ (IDME)', niveaux: window.niveauxIdmeDeDepart(), seuilSuffisance: 'D', seuilMaitrise: 'M' },
        standards: window.EnsemblesCibles.echelleDeDepart('ECHELLE_DEPART_STANDARDS')
    });

    /** La pratique du groupe actif, si elle est « Par standards ». */
    function pratiqueParStandards() {
        const d = window.designerPratiqueActive();
        return d.etat === 'ok' && d.famille === 'cibles' && d.donnees && d.donnees.configuration ? d.donnees : null;
    }

    const poseUnNiveau = (annulees) => (e) => e && e.id && !annulees.has(e.id) && !vide(e.niveau);
    function inscriptions() {
        const I = window.InscriptionsCibles;
        const liste = I.lireToutes();
        return liste.filter(poseUnNiveau(I.annulationsParInscription(liste)));
    }

    /** Combien d'étudiant·es ont un niveau inscrit sur les cibles de cette pratique. */
    const inscritsDeLaPratique = (pratique) => new Set(inscriptions().filter((e) => String(e.ensembleId) === String(pratique.configuration.ensembleCiblesId)).map((e) => String(e.da))).size;

    /** L'échelle a-t-elle déjà servi à juger ou à écrire des commentaires ? Ses niveaux ne se changent plus ici. */
    function ouElleSert(id) {
        if (!id) return false;
        const lie = (x) => x && x.echelleId === id;
        const active = pratiqueParStandards();
        return collection('evaluationsSauvegardees').some(lie) || inscriptions().some(lie)
            || collection('grillesTemplates').some((g) => lie(g) || collection(`cartouches_${g.id}`).some(lie))
            || collection('pratiquesConfigurables').some((p) => p.configuration && lie(p.configuration) && !(active && active.id === p.id));
    }

    const cartoucheDe = (production) => (production.grilleId && production.cartoucheId ? collection(`cartouches_${production.grilleId}`).find((c) => c.id === production.cartoucheId) || null : null);
    const blocage = (production, echelleId) => blocageDe(production, echelleId, collection('evaluationsSauvegardees'), cartoucheDe(production));

    /* ============================ Écriture ============================ */

    /** La fiche ouverte sur cette échelle la suit : sinon son prochain enregistrement réécrirait l'ancienne. */
    async function suivreLaFiche(id) {
        const ouverte = window.echelleOuverte();
        if (ouverte && ouverte.id === id) await window.chargerEchellePourModif(id);
        else await window.afficherListeEchelles();
    }

    function refusDuNom(nom, idActuel) {
        const n = String(nom || '').trim();
        return !n ? 'vide' : toutes().some((e) => e.id !== idActuel && String(e.nom || '').trim() === n) ? 'pris' : '';
    }

    function couleurDe(n, i, total) {
        if (n.couleur) return n.couleur;
        return `var(--niveau-attention-${COULEURS[total > 1 ? Math.round(i * (COULEURS.length - 1) / (total - 1)) : 0]})`;
    }

    /** Un niveau tel qu'il se range : sans champ vide. */
    function aRanger(n, i, tous) {
        const range = Object.assign({}, n, { couleur: couleurDe(n, i, tous.length) });
        ['description', 'niveauSOLO'].forEach((champ) => { if (!rempli(range[champ])) delete range[champ]; });
        return range;
    }

    /**
     * Range l'échelle complète : elle naît, ou celle de la démarche est mise à jour. Rend son identifiant, ou null (écriture refusée).
     * @param {{id, nom, niveaux, seuilSuffisance, seuilMaitrise, ajouts}} e
     */
    async function ranger(e) {
        const maintenant = new Date().toISOString();
        const change = { niveaux: e.niveaux.map(aRanger), seuilSuffisance: e.seuilSuffisance.toUpperCase(), seuilMaitrise: e.seuilMaitrise.toUpperCase(), dateModification: maintenant };
        let id = null;
        await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
            const liste = lues || [];
            const la = liste.find((x) => x && x.id === e.id);
            if (la) { Object.assign(la, change); id = la.id; return liste; }
            const infoCours = db.getSync('infoCours', {}) || {};
            id = genererIdUnique('ECH_');
            return liste.concat([Object.assign({ id, nom: e.nom, description: '', discipline: infoCours.discipline || '', dansBibliotheque: true, dateCreation: maintenant,
                metadata_cc: { auteur_original: obtenirIdentiteCCUtilisateur(), date_creation: maintenant.split('T')[0], contributeurs: [] } }, e.ajouts, change)]);
        }, [], { geste: e.id ? 'Modifier l’échelle' : 'Créer l’échelle' });
        if (!id || !toutes().some((x) => x.id === id)) return null;   // relue : un trimestre clos ne laisse rien
        await suivreLaFiche(id);
        return id;
    }

    async function renommer(id, nom) {
        const n = String(nom).trim();
        await modifierEtAnnoncer(cle('echellesTemplates'), (lues) => {
            const la = (lues || []).find((x) => x && x.id === id);
            if (!la || la.nom === n) return undefined;
            la.nom = n;
            la.dateModification = new Date().toISOString();
            return lues;
        }, [], { geste: 'Renommer l’échelle' });
        await suivreLaFiche(id);
    }

    /** La production prend l'échelle, ou reprend celle d'avant. Une production où une autre échelle a servi n'est pas touchée. */
    async function associer(productionId, echelleId, associee, avant) {
        await modifierEtAnnoncer(cle('productions'), (lues) => {
            const p = (lues || []).find((x) => x && x.id === productionId);
            if (!p || blocage(p, echelleId)) return undefined;
            p.echelleId = associee ? echelleId : avant || '';
            return lues;
        }, [], { geste: 'Associer l’échelle à la production' });
    }

    /** La pratique « Par standards » du groupe adopte l'échelle pour toutes ses cibles, sauf si des niveaux y sont déjà inscrits. */
    async function adopter(echelle, codeSansDonnee) {
        const pratique = pratiqueParStandards();
        if (!pratique || window.EnsemblesCibles.motifsRefusEchelle(echelle, codeSansDonnee).length) return;
        await modifierEtAnnoncer(cle('pratiquesConfigurables'), (lues) => {
            const p = (lues || []).find((x) => x && x.id === pratique.id);
            if (!p || inscritsDeLaPratique(p)) return undefined;
            p.configuration.echelleId = echelle.id;
            p.configuration.niveauSansDonnee = codeSansDonnee;
            return lues;
        }, [], { geste: 'Adopter l’échelle' });
        if (window.invaliderCachePratique) window.invaliderCachePratique();
        if (typeof window.calculerEtStockerIndicesCP === 'function') window.calculerEtStockerIndicesCP();
    }

    window.EchelleParEtapes = {
        lireNombre, lireLignes, niveau, estLeZero, memeCode, poserLesPlages, niveauxNommes, manquesDeLEchelle, manqueDuSansDonnee, echellesDuFichier, duPlusFaible, blocageDe,
        toutes, deLuciole, pratiqueParStandards, inscritsDeLaPratique, ouElleSert, blocage, refusDuNom, ranger, renommer, associer, adopter
    };
})();
