/**
 * LES OBJECTIFS DES CRITÈRES — #1259, étapes 1 et 2 (lot A de la 1.287, 23 déc. 2026)
 *
 * Consigne : plans de travail/CONSIGNE-2026-12-22-reperer-et-accompagner.md (A1, A3) ;
 * plan : plans de travail/PLAN-1259-v2-2026-12-22.md.
 * Décisions de Grégoire : 10 déc. 2026 (un critère vise un objectif de la carte ou un élément du devis ; un critère relié
 * à deux objectifs compte en entier dans chacun) ; 22 déc., 21 h 39 (QE1 : le niveau le plus bas).
 *
 * CE QUE C'EST. La seule règle « critère d'une grille → ce qu'on suit ». Un critère de grille peut porter une liste
 * `objectifs` ; deux critères de noms différents reliés au même objectif sont alors suivis ensemble. Les lecteurs du
 * suivi (`ObjetSuivi`, `calculerIPB`, `calculerMoyennesCriteres`) demandent tous ici la ou les clés suivies d'un critère
 * d'une production évaluée. Ce module ne lit aucun stockage : on lui donne les grilles, les productions, les cartes et
 * les devis qu'on a lus (comme `CriteresDuCours`).
 *
 * LA DONNÉE. `critere.objectifs`, facultatif, une liste de :
 *     { source: 'carte', carteId, noeudId, texte }      un bloc d'une carte d'alignement du trimestre
 *     { source: 'devis', codeDevis, elementId, texte }   un élément de compétence d'un devis rangé
 * `texte` est le libellé au moment du lien : il sert à dire ce qui manque quand l'objectif a disparu.
 *
 * LES RÈGLES (dites au rapport du lot) :
 *   1. SANS LIEN VALIDE, RIEN NE CHANGE : le critère est suivi par son nom (`cleCritere`).
 *   2. AVEC DES LIENS : la clé de chaque objectif retrouvé. Un critère relié à deux objectifs compte dans chacun.
 *   3. OÙ SE LIT LE LIEN : dans la grille de la PRODUCTION ÉVALUÉE (`evaluation.grilleId`, sinon la grille de sa
 *      production), par `critereId`, sinon par nom égal (`cleCritere`). Jamais par le seul nom dans une autre grille.
 *   4. LA CLÉ D'UN OBJECTIF commence par `OBJ:`. `cleCritere` ne rend que des minuscules : aucun nom de critère ne peut
 *      s'y confondre.
 *   5. OBJECTIF INTROUVABLE (bloc supprimé de la carte ou changé en un type non admis, carte supprimée, élément retiré
 *      du devis, devis absent) : le lien est rompu. Un critère dont TOUS les liens sont rompus redevient suivi par son
 *      nom ; s'il lui reste un lien valide, il suit cet objectif.
 *      Un élément de devis se cherche par son identifiant, puis par le libellé du lien (`texte`), s'il n'en désigne
 *      qu'un : une grille reçue d'un·e collègue peut viser un devis rangé ici avec d'autres identifiants, ou sans. La clé
 *      suivie est celle de l'élément trouvé : deux liens vers le même élément sont le même objectif.
 *   6. BLOCS DE CARTE ADMIS : compétence, idée maîtresse, et les quatre connaissances.
 *   7. AU PARTAGE entre collègues, seuls les liens vers un devis partent (`projeterEntite`, partage-format.js).
 *   8. Rien n'est écrit, rien n'est réécrit.
 */
(function () {
    'use strict';

    const PREFIXE = 'OBJ:';
    const SOURCES = Object.freeze({ CARTE: 'carte', DEVIS: 'devis' });
    const BLOCS_ADMIS = Object.freeze(['competence', 'idee-maitresse', 'factuelle', 'conceptuelle', 'procedurale', 'metacognitive']);

    function _texte(v) { return (typeof v === 'string') ? v.replace(/\s+/g, ' ').trim() : ''; }

    /** La règle de la clé d'un nom : celle qu'on reçoit, sinon `cleCritere` (profil-etudiant-helpers.js). */
    function _cleDe(option) {
        if (typeof option === 'function') return option;
        if (typeof window !== 'undefined' && typeof window.cleCritere === 'function') return window.cleCritere;
        return null;
    }

    /**
     * Un lien tel qu'on peut s'y fier (une grille voyage : bibliothèque, codex, partage), ou null. Pure.
     * @param {*} lien
     * @returns {({source:'carte', carteId:string, noeudId:string, texte:string}|{source:'devis', codeDevis:string, elementId:string, texte:string}|null)}
     */
    function lienSur(lien) {
        if (!lien || typeof lien !== 'object' || Array.isArray(lien)) return null;
        if (lien.source === SOURCES.CARTE) {
            const carteId = _texte(lien.carteId), noeudId = _texte(lien.noeudId);
            return (carteId && noeudId) ? { source: SOURCES.CARTE, carteId, noeudId, texte: _texte(lien.texte) } : null;
        }
        if (lien.source === SOURCES.DEVIS) {
            const codeDevis = _texte(lien.codeDevis).toUpperCase(), elementId = _texte(lien.elementId);
            return (codeDevis && elementId) ? { source: SOURCES.DEVIS, codeDevis, elementId, texte: _texte(lien.texte) } : null;
        }
        return null;
    }

    /** La clé suivie d'un lien, ou null s'il est mal formé. Pure. */
    function cleObjectif(lien) {
        const l = lienSur(lien);
        if (!l) return null;
        return l.source === SOURCES.CARTE
            ? PREFIXE + 'carte:' + l.carteId + ':' + l.noeudId
            : PREFIXE + 'devis:' + l.codeDevis + ':' + l.elementId;
    }

    /** Cette clé suivie est-elle celle d'un objectif (et non le nom d'un critère) ? */
    function estCleObjectif(cleSuivie) { return typeof cleSuivie === 'string' && cleSuivie.indexOf(PREFIXE) === 0; }

    /** Les liens bien formés d'un critère de grille, sans doublon (même clé). Pure. */
    function liensDuCritere(critere) {
        const vus = new Set();
        return ((critere && Array.isArray(critere.objectifs)) ? critere.objectifs : []).map(lienSur).filter((l) => {
            if (!l) return false;
            const k = cleObjectif(l);
            if (vus.has(k)) return false;
            vus.add(k);
            return true;
        });
    }

    /** Un libellé réduit à ses lettres et chiffres, pour comparer deux textes d'élément. */
    function _lettres(v) { return _texte(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ''); }

    /** L'élément du devis que vise un lien : par identifiant, sinon par son libellé quand un seul élément le porte. */
    function _elementVise(devis, lien) {
        const elements = ((devis && Array.isArray(devis.elements)) ? devis.elements : []).filter(Boolean);
        const parId = elements.find((el) => typeof el.id === 'string' && el.id === lien.elementId);
        if (parId) return parId;
        const voulu = _lettres(lien.texte);
        const memes = voulu ? elements.filter((el) => _lettres(el.texte) === voulu) : [];
        return memes.length === 1 ? memes[0] : null;
    }

    /**
     * L'index des objectifs qu'on peut viser aujourd'hui.
     * @param {Object} o
     * @param {Object<string, {noeuds:Array}>} [o.cartes] - le contenu des cartes du trimestre, par identifiant
     * @param {Array<{code:string, elements:Array<{id?:string, texte:string}>}>} [o.devis] - les devis rangés
     * @returns {function(Object): ({cle:string, source:string, etiquette:string, type:(string|null)}|null)} le lecteur d'un lien
     */
    function _indexer(o) {
        const cartes = (o && o.cartes && typeof o.cartes === 'object') ? o.cartes : {};
        const devisParCode = new Map();
        ((o && Array.isArray(o.devis)) ? o.devis : []).forEach((d) => {
            const code = d ? _texte(d.code).toUpperCase() : '';
            if (code && !devisParCode.has(code)) devisParCode.set(code, d);
        });
        const lus = new Map();
        return function trouver(lien) {
            const l = lienSur(lien);
            if (!l) return null;
            const k = cleObjectif(l);
            const lu = k + '\n' + l.texte;   // le libellé compte : il retrouve un élément dont l'identifiant a changé
            if (lus.has(lu)) return lus.get(lu);
            let objectif = null;
            if (l.source === SOURCES.CARTE) {
                const carte = Object.prototype.hasOwnProperty.call(cartes, l.carteId) ? cartes[l.carteId] : null;
                const noeud = (carte && Array.isArray(carte.noeuds)) ? carte.noeuds.find((n) => n && String(n.id) === l.noeudId) : null;
                if (noeud && BLOCS_ADMIS.indexOf(noeud.type) !== -1) {
                    objectif = { cle: k, source: SOURCES.CARTE, etiquette: _texte(noeud.titre) || l.texte, type: noeud.type };
                }
            } else {
                const devis = devisParCode.get(l.codeDevis);
                const element = _elementVise(devis, l);
                if (element) {
                    const cleDeLElement = cleObjectif({ source: SOURCES.DEVIS, codeDevis: l.codeDevis, elementId: element.id || l.elementId });
                    objectif = { cle: cleDeLElement, source: SOURCES.DEVIS, etiquette: _texte(element.texte) || l.texte, type: null };
                }
            }
            lus.set(lu, objectif);
            return objectif;
        };
    }

    /**
     * La correspondance « critère d'une grille → ce qu'on suit », pour un lot de lectures. Pure.
     * @param {Object} o
     * @param {Array} [o.grilles] - les grilles du trimestre (`{ id, criteres: [{ id, nom, objectifs }] }`)
     * @param {Array} [o.productions] - `{ id, grilleId }`
     * @param {Object} [o.cartes] - voir `_indexer`
     * @param {Array} [o.devis] - voir `_indexer`
     * @param {function(string): string} [o.cleDe] - absente : `cleCritere`
     * @returns {{aDesLiens:boolean, grilleDe:function, critereDeGrille:function, suivis:function, suivisDuCritere:function, liensRompus:function}|null}
     *   null sans règle de clé
     */
    function creer(o) {
        const q = o || {};
        const cleDe = _cleDe(q.cleDe);
        if (!cleDe) return null;
        const cleDuNom = (nom) => { const t = _texte(nom == null ? '' : String(nom)); return t ? cleDe(t) : ''; };
        const grilles = new Map();
        (Array.isArray(q.grilles) ? q.grilles : []).forEach((g) => { if (g && g.id != null && !grilles.has(String(g.id))) grilles.set(String(g.id), g); });
        const productions = new Map();
        (Array.isArray(q.productions) ? q.productions : []).forEach((p) => { if (p && p.id != null) productions.set(String(p.id), p); });
        const trouver = _indexer(q);

        let aDesLiens = false;
        grilles.forEach((g) => { if (!aDesLiens && Array.isArray(g.criteres) && g.criteres.some((c) => liensDuCritere(c).length > 0)) aDesLiens = true; });

        /** La grille d'une copie : celle qu'elle nomme, sinon celle de sa production. */
        function grilleDe(evaluation) {
            if (!evaluation) return null;
            const production = productions.get(String(evaluation.productionId));
            return grilles.get(String(evaluation.grilleId || '')) || (production ? grilles.get(String(production.grilleId || '')) : null) || null;
        }

        /** Le critère de CETTE grille que désigne l'entrée d'une copie : par `critereId`, sinon par nom égal. */
        function _critereDans(grille, entree) {
            if (!grille || !Array.isArray(grille.criteres) || !entree) return null;
            const id = entree.critereId;
            const parId = (id != null && id !== '') ? grille.criteres.find((c) => c && c.id != null && String(c.id) === String(id)) : null;
            if (parId) return parId;
            const k = cleDuNom(entree.critereNom);
            return k ? (grille.criteres.find((c) => c && cleDuNom(c.nom) === k) || null) : null;
        }

        function critereDeGrille(evaluation, entree) { return _critereDans(grilleDe(evaluation), entree); }

        const parCritere = new WeakMap();
        /** Ce que suit un critère de grille : ses objectifs retrouvés ; à défaut, son nom. */
        function suivisDuCritere(critere, nomDeRepli) {
            const k = cleDuNom((critere && critere.nom) || nomDeRepli);
            const parNom = k ? [{ cle: k, objectif: null }] : [];
            if (!critere || typeof critere !== 'object') return parNom;
            if (parCritere.has(critere)) return parCritere.get(critere) || parNom;
            const objectifs = liensDuCritere(critere).map(trouver)
                .filter((obj, i, tous) => obj && tous.findIndex((x) => x && x.cle === obj.cle) === i)   // deux liens, un même élément
                .map((obj) => ({ cle: obj.cle, objectif: obj }));
            parCritere.set(critere, objectifs.length ? objectifs : null);
            return objectifs.length ? objectifs : parNom;
        }

        /**
         * Ce que suit l'entrée d'une copie (`evaluation.criteres[i]`).
         * @returns {Array<{cle:string, objectif:(Object|null)}>} vide seulement pour une entrée sans nom ni lien
         */
        function suivis(evaluation, entree) {
            if (!entree) return [];
            if (!aDesLiens) { const k = cleDuNom(entree.critereNom); return k ? [{ cle: k, objectif: null }] : []; }
            const critere = critereDeGrille(evaluation, entree);
            if (!critere) { const k = cleDuNom(entree.critereNom); return k ? [{ cle: k, objectif: null }] : []; }
            // Le nom suivi reste celui que la copie a enregistré (une grille renommée depuis ne déplace pas ses copies).
            const lus = suivisDuCritere(critere, entree.critereNom);
            if (lus.length && lus[0].objectif) return lus;
            const k = cleDuNom(entree.critereNom);
            return k ? [{ cle: k, objectif: null }] : lus;
        }

        /** Les liens d'un critère de grille dont l'objectif n'existe plus (pour le dire à l'écran, lot B). */
        function liensRompus(critere) { return liensDuCritere(critere).filter((l) => !trouver(l)); }

        return { aDesLiens, cleDuNom, grilleDe, critereDeGrille, suivis, suivisDuCritere, liensRompus, objectifDuLien: trouver };
    }

    /**
     * CE QU'ON SUIT DANS UN COURS : la liste des critères du cours (`CriteresDuCours.lister`), où chaque critère relié
     * laisse sa place à son ou ses objectifs. Un critère garde sa ligne tant qu'une grille employée ou une copie le suit
     * encore par son nom. Pure.
     * @param {Object} o
     * @param {Array<{id:string, etiquette:string}>} o.criteres - `CriteresDuCours.lister(...)`
     * @param {Object|null} o.correspondance - `creer(...)`
     * @param {Array} [o.productions] - les productions du groupe-cours
     * @param {Array} [o.grilles]
     * @param {Array} [o.evaluations] - les évaluations du groupe-cours
     * @returns {Array<{id:string, etiquette:string, criteres:Array, objectif?:Object, sources?:Array<{cle:string, nom:string, critere:Object}>}>}
     *   `sources` : les critères de grille qui nourrissent l'objectif (un par nom), pour la complexité SOLO et la pondération
     */
    function listerSuivis(o) {
        const q = o || {};
        const criteres = (Array.isArray(q.criteres) ? q.criteres : []).filter((c) => c && c.id);
        const corr = q.correspondance;
        if (!corr || !corr.aDesLiens) return criteres;

        const parNom = new Set();          // les clés de nom encore suivies par leur nom, quelque part
        const objectifs = new Map();       // clé d'objectif → { objectif, sources: Map(cleNom → { cle, nom, critere }), rang }
        let rang = 0;
        const rangDuNom = new Map();
        criteres.forEach((c, i) => rangDuNom.set(c.id, i));
        const poser = (suivis, cleNom, nom, critere) => {
            suivis.forEach((s) => {
                if (!s.objectif) { parNom.add(s.cle); return; }
                if (!objectifs.has(s.cle)) objectifs.set(s.cle, { objectif: s.objectif, sources: new Map(), rang: rangDuNom.has(cleNom) ? rangDuNom.get(cleNom) : (1e6 + rang++) });
                const e = objectifs.get(s.cle);
                if (cleNom && critere && !e.sources.has(cleNom)) e.sources.set(cleNom, { cle: cleNom, nom: _texte(nom), critere });
                if (rangDuNom.has(cleNom) && rangDuNom.get(cleNom) < e.rang) e.rang = rangDuNom.get(cleNom);
            });
        };

        const grilles = new Map();
        (Array.isArray(q.grilles) ? q.grilles : []).forEach((g) => { if (g && g.id != null && !grilles.has(String(g.id))) grilles.set(String(g.id), g); });
        const vues = new Set();
        (Array.isArray(q.productions) ? q.productions : []).forEach((p) => {
            const g = (p && p.grilleId) ? grilles.get(String(p.grilleId)) : null;
            if (!g || vues.has(g) || !Array.isArray(g.criteres)) return;
            vues.add(g);
            g.criteres.forEach((c) => { if (c && c.nom) poser(corr.suivisDuCritere(c), corr.cleDuNom(c.nom), c.nom, c); });
        });
        (Array.isArray(q.evaluations) ? q.evaluations : []).forEach((e) => {
            if (!e || !Array.isArray(e.criteres)) return;
            e.criteres.forEach((x) => {
                if (!x || !x.critereNom) return;
                poser(corr.suivis(e, x), corr.cleDuNom(x.critereNom), x.critereNom, corr.critereDeGrille(e, x));
            });
        });
        if (objectifs.size === 0) return criteres;

        const lignes = criteres.filter((c) => parNom.has(c.id)).map((c, i) => ({ rang: rangDuNom.get(c.id), ordre: i, ligne: c }));
        Array.from(objectifs.values()).forEach((e, i) => lignes.push({
            rang: e.rang, ordre: -1 - (objectifs.size - i),   // à rang égal, l'objectif passe avant le critère resté par son nom
            ligne: { id: e.objectif.cle, etiquette: e.objectif.etiquette, criteres: [], objectif: e.objectif, sources: Array.from(e.sources.values()) }
        }));
        return lignes.sort((a, b) => (a.rang - b.rang) || (a.ordre - b.ordre)).map((l) => l.ligne);
    }

    window.ObjectifsDesCriteres = { PREFIXE, SOURCES, BLOCS_ADMIS, lienSur, cleObjectif, estCleObjectif, liensDuCritere, creer, listerSuivis };
})();
