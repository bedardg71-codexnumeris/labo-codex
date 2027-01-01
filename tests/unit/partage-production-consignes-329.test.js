import { describe, it, expect, beforeEach } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';
import { tranche } from './_helpers/tranche.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racineProjet = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// #329 (décision de Grégoire du 10 déc. 2026) — UNE PRODUCTION PARTAGÉE EMPORTE SES BLOCS DE CONSIGNES.
//
// Mesuré le 31 déc. 2026 avant d'écrire : le fichier de partage d'une production fictive portant un
// bloc « Remise du travail », un titre réécrit et un ordre posé ne contenait que `id`, `titre`,
// `grilleId`, `description`, `objectif` et `tache`. Le détail de la tâche, les blocs nommés, les
// titres et l'ordre restaient chez l'émettrice : `projeterEntite` élague ce que le schéma fermé ne
// déclare pas. Le format reste `labo-codex-partage-v1`, élargi de champs facultatifs.
//
// Ce que ce banc tient :
//   E — l'émission : les consignes entières partent ; une production sans rien de posé part comme avant.
//   R — la réception : elles arrivent, jusque dans la copie faite par « Dupliquer vers mes documents ».
//   A — l'avant : un fichier sans ces champs passe toujours.
//   G — les garde-fous du schéma mordent sur les nouveaux champs.
//   C — la couture : tout champ connu d'une production est partagé, interdit, ou exclu avec sa raison.

let w;
beforeEach(() => {
    w = chargerScript('js/partage-schemas.js');
    chargerScript('js/partage-format.js', {}, w);
    chargerScript('js/partage-validation.js', {}, w);
});

// Production fictive, forme réelle de ce qu'écrit `construireProductionData` (productions.js).
const PRODUCTION = {
    id: 'PROD_329', titre: 'Analyse fictive', grilleId: '',
    activiteApprentissage: 'Atelier d\'analyse', description: 'Atelier d\'analyse',
    type: 'analyse', ponderation: 20,
    objectif: 'Dégager le propos', tache: 'Rédiger 500 mots',
    detailTache: '1. Lire l\'extrait.\n2. Rédiger.',
    champsPersonnalises: [
        { id: 'CHP_1', titre: 'Format et mise en page', contenu: 'Interligne double' },
        { id: 'CHP_2', titre: 'Remise du travail', contenu: '' }
    ],
    titresBlocs: { objectif: 'Ce que tu vas apprendre' },
    ordreBlocs: ['CHP_1', 'objectif', 'tache', 'detailTache', 'CHP_2'],
    // États LOCAUX de l'émettrice : ne voyagent pas.
    echelleId: 'ECH_LOCALE', cartoucheId: 'CART_LOCALE', coursId: 'COURS_1', dateEcheance: '2026-12-01',
    echeancesParGroupe: { GC_1: { assignee: true, date: '2026-12-01' } },
    diagnostique: true, categorie: 'Bloc 1', ciblesRenseignees: ['CIB_1'], dansBibliotheque: true
};

// La même, telle que la fiche l'enregistre quand rien n'a été posé (tableaux et objets vides, ordre d'origine).
const SANS_RIEN_DE_POSE = {
    ...PRODUCTION, id: 'PROD_NUE', detailTache: '',
    champsPersonnalises: [], titresBlocs: {}, ordreBlocs: ['objectif', 'tache', 'detailTache']
};

const CHAMPS_CONSIGNES = ['detailTache', 'champsPersonnalises', 'titresBlocs', 'ordreBlocs'];

function paquet(production) {
    return w.partageFormat.construirePackage(production, { type: 'production', identiteAuteur: 'Émettrice fictive' });
}

describe('#329 · E — l\'émission', () => {
    it('E.a LE CAS QUI PORTE LE SENS : les blocs nommés, les titres, l\'ordre et le détail partent', () => {
        const emise = paquet(PRODUCTION).entites.productions[0];
        expect(emise.detailTache).toBe(PRODUCTION.detailTache);
        expect(emise.champsPersonnalises).toEqual(PRODUCTION.champsPersonnalises);
        expect(emise.titresBlocs).toEqual(PRODUCTION.titresBlocs);
        expect(emise.ordreBlocs).toEqual(PRODUCTION.ordreBlocs);
    });

    it('E.b un bloc nommé mais vide part aussi (une section qu\'on prépare)', () => {
        const emise = paquet(PRODUCTION).entites.productions[0];
        expect(emise.champsPersonnalises[1]).toEqual({ id: 'CHP_2', titre: 'Remise du travail', contenu: '' });
    });

    it('E.c les états locaux de l\'émettrice restent chez elle', () => {
        const emise = paquet(PRODUCTION).entites.productions[0];
        ['echelleId', 'cartoucheId', 'coursId', 'dateEcheance', 'echeancesParGroupe', 'diagnostique',
            'categorie', 'ciblesRenseignees', 'activiteApprentissage']
            .forEach(c => expect(emise, c).not.toHaveProperty(c));
        expect(emise.description).toBe('Atelier d\'analyse');
    });

    it('E.d une production où rien n\'a été posé part comme avant : une Luciole plus ancienne la lit encore', () => {
        const emise = paquet(SANS_RIEN_DE_POSE).entites.productions[0];
        CHAMPS_CONSIGNES.forEach(c => expect(emise, c).not.toHaveProperty(c));
    });

    it('E.e un ordre posé sur les seuls blocs ancrés part, lui', () => {
        const emise = paquet({ ...SANS_RIEN_DE_POSE, ordreBlocs: ['tache', 'objectif', 'detailTache'] }).entites.productions[0];
        expect(emise.ordreBlocs).toEqual(['tache', 'objectif', 'detailTache']);
        expect(emise).not.toHaveProperty('champsPersonnalises');
    });

    it('E.f l\'émission ne touche pas la production source', () => {
        const source = JSON.parse(JSON.stringify(SANS_RIEN_DE_POSE));
        paquet(source);
        expect(source).toEqual(SANS_RIEN_DE_POSE);
    });

    it('E.g l\'ordre d\'origine connu de l\'émission est celui de la fiche (BLOCS_ANCRES, productions.js)', () => {
        const source = readFileSync(path.join(racineProjet, 'js', 'productions.js'), 'utf8');
        const bloc = tranche(source, 'const BLOCS_ANCRES = [', '\n];');
        const cles = [...bloc.matchAll(/cle:\s*'(\w+)'/g)].map(m => m[1]);
        expect(cles).toHaveLength(3);
        // Dans cet ordre-là, rien ne part ; dans tout autre, l'ordre part (E.e).
        expect(paquet({ ...SANS_RIEN_DE_POSE, ordreBlocs: cles }).entites.productions[0]).not.toHaveProperty('ordreBlocs');
        expect(paquet({ ...SANS_RIEN_DE_POSE, ordreBlocs: cles.slice().reverse() }).entites.productions[0]).toHaveProperty('ordreBlocs');
    });
});

describe('#329 · R — la réception', () => {
    it('R.a le paquet émis se valide, et les consignes arrivent entières', () => {
        const verdict = w.partageValidation.validerPackage(paquet(PRODUCTION));
        expect(verdict.erreurs).toEqual([]);
        const recue = verdict.packageNettoye.entites.productions[0];
        CHAMPS_CONSIGNES.forEach(c => expect(recue[c], c).toEqual(PRODUCTION[c]));
    });

    it('R.b « Dupliquer vers mes documents » rend une production qui porte ses blocs, dans leur ordre', () => {
        const donnees = {};
        const db = {
            getSync: (nom, d = null) => (nom in donnees ? JSON.parse(JSON.stringify(donnees[nom])) : d),
            setSync: (nom, v) => { donnees[nom] = JSON.parse(JSON.stringify(v)); }
        };
        let n = 0;
        chargerScript('js/partage-import.js', { db }, w);
        chargerScript('js/partage-section.js', {
            db, genererIdUnique: (p) => p + 'NEUF_' + (++n), getCleProductions: () => 'h2026_productions', alert: () => {}
        }, w);
        w.cle = (k) => 'h2026_' + k;

        const verdict = w.partageValidation.validerPackage(paquet(PRODUCTION));
        const prefixe = w.partageImport.prefixerEntites(verdict.packageNettoye, 'IMP_abc');
        db.setSync('partage_productions', prefixe.parType.production);

        w.partageSection.dupliquerVersMesDocuments('production', prefixe.idsParType.production[0]);
        const miennes = db.getSync('h2026_productions', []);
        expect(miennes).toHaveLength(1);
        CHAMPS_CONSIGNES.forEach(c => expect(miennes[0][c], c).toEqual(PRODUCTION[c]));
        expect(miennes[0].id).not.toBe(PRODUCTION.id);
    });
});

describe('#329 · A — l\'avant', () => {
    it('A.a un fichier d\'avant ce lot (sans aucun des quatre champs) passe toujours', () => {
        const pkg = paquet(PRODUCTION);
        CHAMPS_CONSIGNES.forEach(c => delete pkg.entites.productions[0][c]);
        const verdict = w.partageValidation.validerPackage(pkg);
        expect(verdict.erreurs).toEqual([]);
        CHAMPS_CONSIGNES.forEach(c => expect(verdict.packageNettoye.entites.productions[0], c).not.toHaveProperty(c));
    });
});

describe('#329 · G — les garde-fous mordent sur les nouveaux champs', () => {
    function refuse(muter) {
        const pkg = paquet(PRODUCTION);
        muter(pkg.entites.productions[0]);
        const verdict = w.partageValidation.validerPackage(pkg);
        return verdict.valide === false && verdict.erreurs.length > 0;
    }

    it('G.a un bloc sans identifiant est refusé', () => {
        expect(refuse(p => { delete p.champsPersonnalises[0].id; })).toBe(true);
    });
    it('G.b un bloc qui porte un champ inconnu est refusé (schéma fermé)', () => {
        expect(refuse(p => { p.champsPersonnalises[0].html = '<b>x</b>'; })).toBe(true);
    });
    it('G.c un contenu qui n\'est pas une chaîne est refusé', () => {
        expect(refuse(p => { p.champsPersonnalises[0].contenu = { toString: () => 'x' }; })).toBe(true);
    });
    it('G.d un contenu au-delà de la borne est refusé', () => {
        expect(refuse(p => { p.champsPersonnalises[0].contenu = 'x'.repeat(20001); })).toBe(true);
    });
    it('G.e un titre de bloc ancré qui n\'est pas une chaîne est refusé', () => {
        expect(refuse(p => { p.titresBlocs.objectif = 12; })).toBe(true);
    });
    it('G.f un ordre qui n\'est pas une liste de chaînes est refusé', () => {
        expect(refuse(p => { p.ordreBlocs = ['objectif', { id: 'CHP_1' }]; })).toBe(true);
    });
    it('G.g la production de référence, elle, passe (sans quoi G ne prouverait rien)', () => {
        expect(refuse(() => {})).toBe(false);
    });
});

/* ------------------------------------------------------------ C — la couture, en ratchet */

/** Les clés que `construireProductionData` pose (même relevé que la sentinelle #511, AA). */
function clesEcritesParLeGabarit() {
    const source = readFileSync(path.join(racineProjet, 'js', 'productions.js'), 'utf8');
    const corps = tranche(source, 'function construireProductionData(', '\nasync function ');
    const litteral = tranche(corps, 'const productionData = {', '\n    };');
    const cles = new Set();
    litteral.split('\n').forEach(ligne => {
        const m = ligne.match(/^\s{8}([A-Za-z_$][\w$]*)\s*(:|,\s*(\/\/.*)?$)/);
        if (m) cles.add(m[1]);
    });
    let m;
    const affectation = /productionData\.([A-Za-z_$][\w$]*)\s*=/g;
    while ((m = affectation.exec(corps)) !== null) cles.add(m[1]);
    return cles;
}

describe('#329 · C — le partage ne perd aucun champ de production en silence', () => {
    let ie;
    beforeEach(() => { ie = chargerScript('js/import-export.js'); });

    function clesConnues() {
        return new Set([
            ...clesEcritesParLeGabarit(),
            ...Object.keys(ie.SCHEMAS_IMPORT.production),
            ...Object.keys(ie.CLES_PRODUCTION_NON_TRANSPORTEES)
        ]);
    }

    it('C.a le banc voit bien les champs (garde de validité)', () => {
        const cles = clesConnues();
        expect(cles.size).toBeGreaterThan(30);
        ['detailTache', 'champsPersonnalises', 'titresBlocs', 'ordreBlocs', 'echeancesParGroupe', 'coursId', 'ciblesRenseignees']
            .forEach(c => expect(cles, `« ${c} » doit être vu par le banc`).toContain(c));
    });

    it('C.b LE CAS QUI PORTE LE SENS : chaque champ connu est partagé, interdit, ou exclu avec sa raison', () => {
        const schema = w.partageSchemas.SCHEMA_ENTITE.production;
        const decides = [
            ...Object.keys(schema.champs), ...schema.champsInterdits,
            ...Object.keys(w.partageSchemas.CHAMPS_PRODUCTION_NON_PARTAGES)
        ];
        const orphelins = [...clesConnues()].filter(c => !decides.includes(c));
        expect(orphelins,
            'champs de production ni partagés ni exclus : les ajouter à SCHEMA_ENTITE.production '
            + '(partage-schemas.js), ou à CHAMPS_PRODUCTION_NON_PARTAGES avec leur raison'
        ).toEqual([]);
    });

    it('C.c les consignes sont DÉCLARÉES (pas exclues)', () => {
        const partages = Object.keys(w.partageSchemas.SCHEMA_ENTITE.production.champs);
        ['objectif', 'tache', ...CHAMPS_CONSIGNES].forEach(c => expect(partages, `« ${c} » doit voyager`).toContain(c));
    });

    it('C.d un bloc nommé voyage entier : toute clé de bloc connue de l\'import sélectif est déclarée', () => {
        const partages = Object.keys(w.partageSchemas.SCHEMA_ENTITE.production.champs.champsPersonnalises.schema);
        expect(Object.keys(ie.SCHEMAS_IMPORT.production.champsPersonnalises.schema).filter(c => !partages.includes(c))).toEqual([]);
    });

    it('C.e une exclusion porte sa raison, et ne contredit ni le schéma ni les interdits', () => {
        const schema = w.partageSchemas.SCHEMA_ENTITE.production;
        Object.entries(w.partageSchemas.CHAMPS_PRODUCTION_NON_PARTAGES).forEach(([cle, raison]) => {
            expect(typeof raison, `« ${cle} » doit porter sa raison`).toBe('string');
            expect(raison.length, `la raison de « ${cle} » est trop courte pour en être une`).toBeGreaterThan(20);
            expect(Object.keys(schema.champs), `« ${cle} » est à la fois exclu et déclaré`).not.toContain(cle);
            expect(schema.champsInterdits, `« ${cle} » est à la fois exclu et interdit`).not.toContain(cle);
        });
    });
});
