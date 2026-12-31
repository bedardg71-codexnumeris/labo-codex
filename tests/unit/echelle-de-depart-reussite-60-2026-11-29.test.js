/**
 * L'ÉCHELLE DE DÉPART PLACE LA RÉUSSITE À 60 % — décision de Grégoire, 29 nov. 2026, 9 h 34 à 9 h 39
 * (plans de travail/RAPPORT-2026-11-29-echelle-de-depart-reussite-60.md).
 *
 * Le seuil minimal de réussite est de 60 % pour tous les cours ; 65 % était la pratique personnelle de Grégoire.
 *   S — LA SOURCE : une installation neuve sème « I » de 0 à 59,99 (valeur 40) et « D » de 60 à 74,99 (valeur 60) ;
 *       « M » et « E » ne bougent pas ; les deux seuils restent sur D et sur M ; l'enseignant·e lit 60 et 75.
 *   K — LE STOCK : une échelle de départ déjà installée (à 65, avec ou sans ses deux seuils, jamais modifiée) est
 *       intacte après un démarrage, et l'enseignant·e y lit toujours 65. Rien n'est écrit.
 *   L — UN SEUL LECTEUR : `niveauxDefaut` n'est lu, à l'exécution, que par le semis. Un second lecteur en ferait un
 *       repli pour une personne déjà installée, et ce lot aurait changé ses notes.
 *   T — LE TEXTE des deux seuils (accepté par Grégoire à 9 h 38, mot pour mot) paraît en tête du bloc « Seuils de
 *       réussite et de maîtrise », le seul producteur des deux endroits où une personne règle ses seuils : l'éditeur
 *       d'échelle et l'étape des seuils de l'assistant de pratique.
 *   A — L'AIDE : le tableau de l'échelle de départ dit les valeurs semées.
 *
 *   cd tests && npx vitest run unit/echelle-de-depart-reussite-60-2026-11-29.test.js
 *
 * Break-tests (29 nov. 2026) : au rapport du lot, section « Preuve du break-test ». Échelles et groupes FICTIFS.
 */
import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { monter, storeBase, copieSurEchelle, RACINE } from './_helpers/bac-suivi.js';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';

const clone = (x) => JSON.parse(JSON.stringify(x));
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const CLE = 'a2026_echellesTemplates';

/** Un démarrage : le vrai `assurerEchelleIdmeDeDepart`, sur ce que le trimestre porte déjà (`store`). */
async function demarrer(store) {
    const db = { modifier: async (c, m, d = null) => { const r = await m(c in store ? store[c] : d); if (r !== undefined) store[c] = r; return r; },
        getSync: (c, d) => (c in store ? store[c] : d), get: async (c) => store[c] ?? null, set: async (c, v) => { store[c] = v; }, setSync: (c, v) => { store[c] = v; } };
    const win = { cle: (k) => 'a2026_' + k, estRessourceSupprimee: () => false };
    await chargerScript('js/echelles.js', { db, cle: win.cle }, win).assurerEchelleIdmeDeDepart();
    return store;
}
const semee = async () => (await demarrer({}))[CLE].find((e) => e.id === 'ECHELLE_IDME_DEPART');

/**
 * L'échelle de départ telle qu'elle a été semée du 22 au 28 nov. 2026 (js/echelles.js jusqu'au commit `5f8d4b19`), écrite
 * ici en toutes lettres : c'est le STOCK, et il ne doit rien devoir à la source d'aujourd'hui.
 */
function installeeA65(seuils) {
    return Object.assign({
        id: 'ECHELLE_IDME_DEPART',
        nom: 'Échelle de départ (IDME)',
        description: 'Cinq niveaux : Aucun, Incomplet, Développement, Maîtrise, Étendu. Les valeurs ponctuelles sont un point de départ : '
            + 'modifie-les, ou remplace l\'échelle entière. Rien ici n\'est une norme du projet.',
        niveaux: [
            { code: '0', nom: 'Aucun', min: 0, max: 0, valeurCalcul: 0, couleur: 'var(--gris-moyen)' },
            { code: 'I', nom: 'Incomplet', description: 'Préstructurel, unistructurel', niveauSOLO: 'unistructurel', min: 0, max: 64.99, valeurCalcul: 40, couleur: 'var(--niveau-attention-critique)' },
            { code: 'D', nom: 'Développement', description: 'Multistructurel', niveauSOLO: 'multistructurel', min: 65, max: 74.99, valeurCalcul: 65, couleur: 'var(--niveau-attention-modere)' },
            { code: 'M', nom: 'Maîtrise', description: 'Relationnel', niveauSOLO: 'relationnel', min: 75, max: 84.99, valeurCalcul: 75, couleur: 'var(--niveau-attention-minimal)' },
            { code: 'E', nom: 'Étendu', description: 'Abstrait étendu', niveauSOLO: 'abstrait_etendu', min: 85, max: 100, valeurCalcul: 100, couleur: 'var(--niveau-attention-nul)' }
        ],
        verrouille: false,
        dansBibliotheque: true
    }, seuils || {});
}
const SEUILS = { seuilSuffisance: 'D', seuilMaitrise: 'M' };

/** Ce que l'enseignant·e lit des deux seuils d'un groupe évalué sur `echelle` (la vraie source de la famille P). */
function seuilsLus(echelle) {
    const store = storeBase();
    store.test_echellesTemplates = [echelle];
    store.test_evaluationsSauvegardees = [copieSurEchelle(echelle)];
    const avant = clone(store.test_echellesTemplates);
    const b = monter(store, { modules: ['js/contexte-qualification.js', 'js/profil-etudiant-calculs.js'],
        globaux: { designerPratiqueActive: () => ({ etat: 'ok', famille: 'standards' }), formaterPourcentage: (v) => v + ' %' } });
    const r = b.win.reperesPerformance();
    return { lus: [r.suffisance, r.maitrise], intacte: JSON.stringify(store.test_echellesTemplates) === JSON.stringify(avant),
        ecritures: b.journal.filter((j) => /echellesTemplates/.test(j.k)) };
}

describe('S — la source : une installation neuve place le premier niveau réussi à 60 %', () => {
    it('S1 « I » de 0 à 59,99 (valeur 40) ; « D » de 60 à 74,99 (valeur 60) ; « M » 75 et « E » 85 inchangés', async () => {
        const e = await semee();
        expect(e.niveaux.map((n) => [n.code, n.min, n.max, n.valeurCalcul])).toEqual([
            ['0', 0, 0, 0], ['I', 0, 59.99, 40], ['D', 60, 74.99, 60], ['M', 75, 84.99, 75], ['E', 85, 100, 100]]);
    });

    it('S2 la borne et la valeur de « D » sont liées, et valent la note de passage du collégial', async () => {
        const d = (await semee()).niveaux.find((n) => n.code === 'D');
        const win = chargerScript('js/interpretation-config.js', { db: { getSync: (k, x) => x, setSync() {}, get: async () => null, set: async () => {} }, cle: (k) => k });
        expect(d.min).toBe(d.valeurCalcul);
        expect(d.min).toBe(Math.round(win.NOTE_DE_PASSAGE * 100));
    });

    it('S3 ni les noms, ni les couleurs, ni les paliers SOLO, ni le nom de l\'échelle, ni ses deux seuils ne changent', async () => {
        const e = await semee();
        const stock = installeeA65(SEUILS);
        expect(e.niveaux.map((n) => [n.code, n.nom, n.description, n.niveauSOLO, n.couleur]))
            .toEqual(stock.niveaux.map((n) => [n.code, n.nom, n.description, n.niveauSOLO, n.couleur]));
        expect([e.id, e.nom, e.description, e.seuilSuffisance, e.seuilMaitrise])
            .toEqual([stock.id, stock.nom, stock.description, 'D', 'M']);
    });

    it('S4 l\'enseignant·e d\'une installation neuve lit 60 et 75', async () => {
        expect(seuilsLus(await semee()).lus).toEqual([60, 75]);
    });
});

describe('K — le stock : une échelle de départ déjà installée garde 65', () => {
    it('K1 avec ses deux seuils, sans eux, ou accompagnée d\'une autre échelle : identique après deux démarrages', async () => {
        for (const stock of [[installeeA65(SEUILS)], [installeeA65()], [{ id: 'ECH_FICTIVE', nom: 'Échelle fictive', niveaux: [] }, installeeA65(SEUILS)]]) {
            const store = { [CLE]: clone(stock) };
            await demarrer(store);
            await demarrer(store);
            expect(store[CLE]).toEqual(stock);
        }
    });

    it('K2 l\'enseignant·e d\'une installation existante lit toujours 65 et 75, seuils posés ou non ; rien n\'est écrit', () => {
        for (const echelle of [installeeA65(SEUILS), installeeA65()]) {
            const r = seuilsLus(echelle);
            expect(r.lus).toEqual([65, 75]);
            expect(r.intacte).toBe(true);
            expect(r.ecritures).toEqual([]);
        }
    });
});

describe('L — `niveauxDefaut` n\'a qu\'un lecteur à l\'exécution : le semis', () => {
    /** Tous les .js de `js/`, sans les lignes de commentaire. */
    function lignesDeCode() {
        const sorties = [];
        const parcourir = (dossier) => readdirSync(dossier).forEach((nom) => {
            const chemin = path.join(dossier, nom);
            if (statSync(chemin).isDirectory()) return parcourir(chemin);
            if (!nom.endsWith('.js')) return;
            readFileSync(chemin, 'utf8').split('\n').forEach((ligne, i) => {
                if (/^\s*(\/\/|\*|\/\*)/.test(ligne)) return;
                if (/\bniveauxDefaut\b/.test(ligne.replace(/\/\/.*$/, ''))) sorties.push(path.relative(RACINE, chemin) + ':' + (i + 1) + ':' + ligne.trim());
            });
        });
        parcourir(path.join(RACINE, 'js'));
        return sorties;
    }

    it('L1 trois lignes de code le nomment, dans `echelles.js` : sa déclaration, la copie profonde du semis et celle que prend « Construire une échelle »', () => {
        const lignes = lignesDeCode();
        expect(lignes.map((l) => l.replace(/:\d+:/, ':'))).toEqual([
            'js/echelles.js:const niveauxDefaut = [',
            'js/echelles.js:niveaux: JSON.parse(JSON.stringify(niveauxDefaut)),',
            // 31 déc. 2026 : la démarche en remet une COPIE à l'enseignant·e ; la liste d'origine reste hors d'atteinte.
            expect.stringMatching(/^js\/echelles\.js:window\.niveauxIdmeDeDepart = \(\) => JSON\.parse\(JSON\.stringify\(niveauxDefaut\)\);/)
        ]);
    });

    it('L2 la copie profonde vit dans `assurerEchelleIdmeDeDepart`, qui n\'écrit pas si l\'échelle de départ est déjà là', () => {
        const corps = tranche(lire('js/echelles.js'), 'async function assurerEchelleIdmeDeDepart(', '\n}\n');
        expect(corps).toContain('JSON.parse(JSON.stringify(niveauxDefaut))');
        expect(corps).toMatch(/echelles\.some\(e => e && e\.id === 'ECHELLE_IDME_DEPART'\)\) return undefined;/);
    });
});

describe('T — le texte des deux seuils, là où une personne les règle', () => {
    const TEXTE = 'Le seuil minimal de réussite est de 60 % pour tous les cours. Près de ce seuil, les résultats d\'un·e étudiant·e '
        + 'fluctuent encore : ils montent, redescendent ou plafonnent, ce qui montre que l\'apprentissage est en développement. '
        + 'Le seuil de maîtrise est plus élevé. Il marque le point où la qualité des résultats devient stable d\'une production à '
        + 'l\'autre. C\'est toi qui fixes ce seuil de maîtrise : 75 % est une valeur de départ, que tu peux changer.';
    const E = chargerScript('js/echelles.js', {
        db: { getSync: (k, d) => d, get: async () => null, modifier: async () => {} }, cle: (k) => 'a2026_' + k,
        document: new JSDOM('<!doctype html><html><body></body></html>').window.document, echapperHtml: (s) => String(s == null ? '' : s)
    }, { ordonnerNiveauxParPlage: (n) => n.filter((x) => x && x.code).map((x) => ({ ...x, code: String(x.code).toUpperCase() }))
        .sort((a, b) => a.min - b.min).map((x, rang) => ({ ...x, rang })) });
    const bloc = (echelle, options) => new JSDOM(`<div>${E.blocReperesEchelle(echelle, options)}</div>`).window.document.querySelector('div');

    it('T1 mot pour mot, premier paragraphe du bloc, sous le titre et avant les deux menus', () => {
        const div = bloc(installeeA65(SEUILS));
        const p = div.querySelector('p');
        expect(p.textContent).toBe(TEXTE);
        expect(p.previousElementSibling.textContent).toBe('Seuils de réussite et de maîtrise');
        expect(p.compareDocumentPosition(div.querySelector('select')) & 4, 'le texte précède les menus').toBe(4);
    });

    it('T2 le même texte sur une échelle neuve, sur une échelle d\'une autre personne, et dans le bloc que rend l\'assistant', () => {
        const autre = { id: 'ECH_FICTIVE', nom: 'Échelle fictive', niveaux: [{ code: 'A', nom: 'Fictif bas', min: 0, max: 49 }, { code: 'B', nom: 'Fictif haut', min: 50, max: 100 }] };
        for (const div of [bloc(Object.assign({}, installeeA65(), { id: undefined })), bloc(autre), bloc(autre, { handler: 'wizardV2ModifierRepereEchelle' })]) {
            expect(div.querySelector('[data-role="texte-seuils-echelle"]').textContent).toBe(TEXTE);
        }
    });

    it('T3 l\'étape des seuils de l\'assistant de pratique rend ce bloc-là, et l\'éditeur d\'échelle aussi : un seul producteur', () => {
        expect(tranche(lire('js/wizard-pratique-v2.js'), 'function genererReperesEchelle(', '\n}\n'))
            .toContain('window.blocReperesEchelle(echelle, { handler: \'wizardV2ModifierRepereEchelle\' })');
        const source = lire('js/echelles.js');
        expect(source.match(/TEXTE_SEUILS_ECHELLE/g)).toHaveLength(2);   // sa déclaration, son seul emploi
        expect(tranche(source, 'function blocReperesEchelle(', '\n}\n')).toContain('${echapperHtml(TEXTE_SEUILS_ECHELLE)}');
    });

    // Amendement du 29 nov. 2026 : le second paragraphe du bloc, accepté par Grégoire au mot près ; le premier ne bouge pas.
    it('T5 le second paragraphe du bloc, mot pour mot, sous le texte des deux seuils', () => {
        const paragraphes = [...bloc(installeeA65(SEUILS)).querySelectorAll('p')].map((p) => p.textContent.replace(/\s+/g, ' ').trim());
        expect(paragraphes).toEqual([TEXTE.replace(/\s+/g, ' '), 'L\'application se sert de ces deux seuils pour choisir les critères qu\'elle présente à l\'étudiant·e '
            + 'comme des priorités. Si tu poses les deux seuils sur le même niveau, l\'application n\'en voit qu\'un.']);
    });

    it('T4 aucun document remis à l\'élève ne porte ce texte', () => {
        for (const f of ['js/export-pdf.js', 'js/evaluation-retroaction.js', 'js/synthese-retroaction-data.js', 'js/cartouches.js']) {
            expect(lire(f), f).not.toMatch(/TEXTE_SEUILS_ECHELLE|blocReperesEchelle/);
        }
    });
});

describe('A — l\'Aide dit les valeurs semées', () => {
    // Second amendement du 29 nov. 2026 (regard de Grégoire sur l'iPad) : UNE SEULE icône « i », UNE SEULE fenêtre sur l'écran
    // Conception › Échelles de performance. Le texte de l'ancienne carte « Note » est le premier des trois textes de la fenêtre.
    // ↻ Lot « points i » (2 déc. 2026) : la fenêtre d'aide « Les échelles de performance » est partie. Sa définition vit dans
    // l'infobulle du titre et au glossaire ; ce qu'elle seule disait (l'alerte sur les notes déjà calculées, le conseil des
    // quatre niveaux) vit dans l'infobulle `cn-echelle-modifier`. Retouche du 3 déc. : elle parle de l'échelle entière, pas du code d'un niveau ;
    // elle est posée sur l'étiquette « Nom de l'échelle », et plus rien ne la porte sur « Code ». Texte
    // PROPOSÉ (plans de travail/TEXTES-2026-12-02-infobulles.md, n° 2), à relire par Grégoire.
    // Break-test (3 déc. 2026) : l'attendu altéré d'un mot → rouge ; (4 déc.) la clé remise sur « Code » → rouge.
    it('A2 l\'infobulle de l\'échelle entière : l\'alerte sur les notes déjà calculées, sans l\'ancienne description', () => {
        const win = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'outside-only' }).window;
        win.console.warn = () => {};
        ['js/mots-nature.js', 'js/accompagnement.js', 'js/accompagnement-contenu-hover.js', 'js/accompagnement-contenu-popup.js',
            'js/accompagnement-contenu-terme.js'].forEach((f) => win.eval(lire(f)));
        const cat = win.accompagnement.catalogue;
        expect(cat['construction-echelles'], 'la fiche est partie').toBeUndefined();
        const bulle = cat['cn-echelle-modifier'].hover;
        expect(bulle).toContain('Modifier une échelle déjà utilisée dans des évaluations peut changer des notes déjà calculées');
        expect(bulle).toContain('crée plutôt une nouvelle échelle');
        expect(bulle).not.toMatch(/prédéfinies|Pourcentage \(5|Lettres \(5|exemplaire|Note optionnelle|Structure of Observed|65/);
        // Le repère : l'étiquette « Nom de l'échelle » ; l'étiquette « Code » des niveaux ne porte plus d'infobulle.
        expect(lire('index.html')).toContain('<label for="nomEchelleTemplate" data-tooltip="cn-echelle-modifier">Nom de l\'échelle ');
        expect(lire('js/echelles.js')).not.toContain('cn-echelle-modifier');
        expect(lire('js/echelles.js').match(/<label class="echelle-texte-detail">Code /g)).toHaveLength(2);
    });

    it('A3 l\'écran des échelles n\'a plus d\'icône d\'aide ; la carte « Note » est partie', () => {
        const html = lire('index.html');
        const entete = tranche(html, '<div id="conception-echelle-performance"', '</h2>');
        expect(entete).not.toContain('icone-info-aide');
        expect(entete).not.toContain('primo-aide');
        expect(html).not.toMatch(/id="note-echelle"|data-target="note-echelle"/);
        expect(html).not.toContain('data-aide="construction-echelles"');
    });

    it('A1 le tableau de l\'échelle de départ : « I » 0 à 59,99 % (40), « D » 60 à 74,99 % (60), « M » 75 à 84,99 % (75)', () => {
        const html = lire('index.html');
        const corps = tranche(tranche(html, 'L\'«&nbsp;Échelle de départ (IDME)&nbsp;», que l\'application installe', '</table>'), '<tbody>', '</tbody>');
        const rangees = [...new JSDOM(`<table>${corps}</tbody></table>`).window.document.querySelectorAll('tr')]
            .map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent.replace(/ /g, ' ').trim()));
        const parCode = Object.fromEntries(rangees.map((r) => [r[0].charAt(0), r.slice(2)]));
        expect(parCode.I).toEqual(['0 à 59,99 %', '40']);
        expect(parCode.D).toEqual(['60 à 74,99 %', '60']);
        expect(parCode.M).toEqual(['75 à 84,99 %', '75']);
    });
});
