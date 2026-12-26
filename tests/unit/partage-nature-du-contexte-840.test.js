import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chargerScript } from './_helpers/charger-script.js';

// #840 (1.296, lot C) — LE FICHIER PARTAGÉ DIT DE QUELLE NATURE DE CONTEXTE IL VIENT.
//
// Consigne du 23 déc. 2026 : le manifeste porte la nature du contexte actif au moment du partage
// (enseignement, orthopédagogie, centre d'aide). Les mots viennent de js/mots-nature.js, jamais recopiés.
// Aucune écriture dans le matériel lui-même. Un fichier sans nature s'ouvre et ne montre rien. Un document
// reçu puis repartagé garde sa nature d'origine. Pas de filtre : la nature s'AFFICHE.
//
// Ce que ce banc tient :
//   E — l'émission : le code part d'après le contexte actif, et seulement s'il y en a un.
//   M — les mots : lus au point unique ; aucun des trois mots n'est écrit dans les modules de partage.
//   R — la réception : l'aperçu rend le code ; un fichier sans le champ, ou d'une valeur hors liste.
//   G — le registre : la nature y est mémorisée, pas dans les items ; elle s'affiche dans « Partagés ».
//   X — le ré-export : la nature d'origine repart, jamais celle du contexte de qui retransmet.

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (rel) => readFileSync(path.join(RACINE, rel), 'utf8');

// `typeServiceDe` RÉEL, par tranche de modes.js (même procédé que centre-d-aide-lots-a-c-d).
const srcModes = lire('js/modes.js');
const debutType = srcModes.indexOf('function typeServiceDe(cours) {');
const typeServiceDe = new Function('estCoursService',
    srcModes.slice(debutType, srcModes.indexOf('\n}', debutType) + 2) + '\nreturn typeServiceDe;')((c) => !!c && c.nature === 'service');

const COURS = { id: 'C-ENS', nature: 'cours', nom: 'Cours fictif' };
const ORTHO = { id: 'C-ORTHO', nature: 'service', nom: 'Service fictif' };
const CENTRE = { id: 'C-AIDE', nature: 'service', typeService: 'centre-aide', nom: 'Centre fictif' };
const GRILLE = { id: 'G840', nom: 'Grille fictive', criteres: [{ id: 'c1', nom: 'Structure', ponderation: 100 }] };

let w;
let stock;
let contexte;
function fauxDb() {
    return {
        getSync: (k, d) => (k in stock ? JSON.parse(JSON.stringify(stock[k])) : d),
        setSync: (k, v) => { stock[k] = JSON.parse(JSON.stringify(v)); }
    };
}
function monter() {
    stock = {};
    contexte = COURS;
    const db = fauxDb();
    w = chargerScript('js/mots-nature.js', {}, { addEventListener() {} });
    chargerScript('js/partage-schemas.js', { db }, w);
    chargerScript('js/partage-format.js', { db }, w);
    chargerScript('js/partage-validation.js', { db }, w);
    w.coursDuContexteActif = () => contexte;
    w.typeServiceDe = typeServiceDe;
    w.cle = (b) => 'h2027_' + b;
    w.toutesGrillesTravail = () => [GRILLE];
}
beforeEach(() => monter());

const paquet = (options = {}) =>
    w.partageFormat.construirePackage(GRILLE, { type: 'grille', identiteAuteur: 'Émettrice fictive', ...options });

describe('#840 · E — l\'émission', () => {
    it('E.a un cours d\'enseignement actif : le manifeste porte « cours »', () => {
        expect(paquet().manifest.natureContexte).toBe('cours');
    });

    it('E.b un service d\'orthopédagogie actif : « service »', () => {
        contexte = ORTHO;
        expect(paquet().manifest.natureContexte).toBe('service');
    });

    it('E.c un centre d\'aide actif : « centre-aide »', () => {
        contexte = CENTRE;
        expect(paquet().manifest.natureContexte).toBe('centre-aide');
    });

    it('E.d sans cours actif, le fichier part sans nature (rien n\'est deviné)', () => {
        contexte = null;
        expect(paquet().manifest).not.toHaveProperty('natureContexte');
    });

    it('E.e le paquet émis passe l\'auto-contrôle dans les trois natures', () => {
        [COURS, ORTHO, CENTRE].forEach((c) => {
            contexte = c;
            expect(w.partageValidation.validerPackage(paquet()).erreurs).toEqual([]);
        });
    });

    it('E.f AUCUNE ÉCRITURE DANS LE MATÉRIEL : la grille source et la grille du fichier ne portent pas la nature', () => {
        contexte = ORTHO;
        const avant = JSON.stringify(GRILLE);
        const pkg = paquet();
        expect(JSON.stringify(GRILLE)).toBe(avant);
        expect(JSON.stringify(pkg.entites)).not.toContain('natureContexte');
        expect(stock).toEqual({});
    });
});

describe('#840 · M — les mots viennent du point unique', () => {
    it('M.a les trois codes rendent le mot de js/mots-nature.js', () => {
        expect(w.partageFormat.motNatureContexte('cours')).toBe(w.MOTS_NATURE.cours.nature);
        expect(w.partageFormat.motNatureContexte('service')).toBe(w.MOTS_NATURE.service.nature);
        expect(w.partageFormat.motNatureContexte('centre-aide')).toBe(w.MOTS_NATURE.centreAide.nature);
    });

    it('M.b la ligne affichée : « Provenance : » suivi du mot ; rien pour un code absent ou inconnu', () => {
        expect(w.partageFormat.ligneProvenance('service')).toBe('Provenance : ' + w.MOTS_NATURE.service.nature);
        expect(w.partageFormat.ligneProvenance('')).toBe('');
        expect(w.partageFormat.ligneProvenance(null)).toBe('');
        expect(w.partageFormat.ligneProvenance('tutorat')).toBe('');
    });

    it('M.c aucun module de partage ne recopie un mot de nature', () => {
        ['js/partage-format.js', 'js/partage-export.js', 'js/partage-import.js', 'js/partage-section.js', 'js/partage-validation.js']
            .forEach((f) => {
                // Le code seul : les commentaires peuvent nommer les mots.
                const code = lire(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
                expect(code, f).not.toMatch(/Orthopédagogie|Enseignement|Centre d[’']aide/);
            });
    });
});

describe('#840 · R — la réception', () => {
    it('R.a l\'aperçu rend le code de la nature', () => {
        contexte = CENTRE;
        expect(w.partageValidation.validerPackage(paquet()).preview.natureContexte).toBe('centre-aide');
    });

    it('R.b un fichier SANS nature (émis avant ce lot) s\'ouvre et ne fait rien dire', () => {
        const pkg = paquet();
        delete pkg.manifest.natureContexte;
        const verdict = w.partageValidation.validerPackage(pkg);
        expect(verdict.valide).toBe(true);
        expect(verdict.preview.natureContexte).toBe('');
        expect(w.partageFormat.ligneProvenance(verdict.preview.natureContexte)).toBe('');
    });

    it('R.c une nature hors liste est refusée (liste fermée), pas affichée telle quelle', () => {
        const pkg = paquet();
        pkg.manifest.natureContexte = '<b>Tutorat</b>';
        expect(w.partageValidation.validerPackage(pkg).valide).toBe(false);
    });
});

describe('#840 · G — le registre garde la nature, « Partagés » l\'affiche', () => {
    function recevoir(pkg) {
        const db = fauxDb();
        chargerScript('js/trust-tofu.js', { db }, w);
        chargerScript('js/partage-import.js', { db }, w);
        const verdict = w.partageValidation.validerPackage(pkg);
        expect(verdict.valide).toBe(true);
        return w.partageImport.integrerPackage(verdict.packageNettoye, {});
    }
    function monterSection() {
        chargerScript('js/partage-section.js', { db: fauxDb(), genererIdUnique: (p) => p + 'N', alert() {}, confirm: () => true }, w);
        w.BibliothequeUI = { obtenirAuteurActif: () => 'Receveuse fictive', formaterTitre: (n) => n };
    }

    it('G.a l\'entrée du registre porte la nature ; les items reçus, non', () => {
        contexte = ORTHO;
        const entree = recevoir(paquet());
        expect(entree.natureContexte).toBe('service');
        expect(stock.partage_packagesImportes[0].natureContexte).toBe('service');
        expect(JSON.stringify(stock.partage_grilles)).not.toContain('natureContexte');
    });

    it('G.b un fichier sans nature : `null` au registre', () => {
        contexte = null;
        expect(recevoir(paquet()).natureContexte).toBe(null);
    });

    it('G.c la rangée de « Partagés » dit l\'auteur·e, puis la provenance', () => {
        contexte = ORTHO;
        recevoir(paquet());
        monterSection();
        const rangee = w.partageSection.rangeesDeuxColonnes('grille').rangees[0];
        expect(rangee.ligne).toBe('par Émettrice fictive · Provenance : ' + w.MOTS_NATURE.service.nature);
    });

    it('G.d sans nature, la rangée ne dit que l\'auteur·e (comme avant ce lot)', () => {
        contexte = null;
        recevoir(paquet());
        monterSection();
        expect(w.partageSection.rangeesDeuxColonnes('grille').rangees[0].ligne).toBe('par Émettrice fictive');
    });

    it('X.a LE RÉ-EXPORT garde la nature d\'ORIGINE, même depuis un autre contexte', async () => {
        contexte = ORTHO;
        recevoir(paquet());
        monterSection();
        contexte = COURS;   // la personne qui retransmet est en enseignement
        const appels = [];
        w.partageExport = { exporterEntite: (e, t, o) => { appels.push(o); return Promise.resolve(true); } };
        await w.partageSection.exporterPourPartager('grille', stock.partage_grilles[0].id);
        expect(appels[0].natureContexte).toBe('service');
        const repart = w.partageFormat.construirePackage(stock.partage_grilles[0],
            { type: 'grille', identiteAuteur: 'Receveuse fictive', lecteurs: appels[0].lecteurs, natureContexte: appels[0].natureContexte });
        expect(repart.manifest.natureContexte).toBe('service');
    });

    it('X.b le ré-export d\'un document reçu SANS nature n\'emprunte pas celle du contexte actif', async () => {
        contexte = null;
        recevoir(paquet());
        monterSection();
        contexte = CENTRE;
        const appels = [];
        w.partageExport = { exporterEntite: (e, t, o) => { appels.push(o); return Promise.resolve(true); } };
        await w.partageSection.exporterPourPartager('grille', stock.partage_grilles[0].id);
        expect(appels[0].natureContexte).toBe(null);
        const repart = w.partageFormat.construirePackage(stock.partage_grilles[0],
            { type: 'grille', identiteAuteur: 'Receveuse fictive', lecteurs: appels[0].lecteurs, natureContexte: null });
        expect(repart.manifest).not.toHaveProperty('natureContexte');
    });

    it('X.c des lecteurs injectés sans nature donnée : rien n\'est deviné non plus', () => {
        contexte = CENTRE;
        const lecteurs = { cartouchesDeGrille: () => [], grilleParId: () => GRILLE };
        expect(paquet({ lecteurs }).manifest).not.toHaveProperty('natureContexte');
    });
});

describe('#840 · T — le transport', () => {
    it('T.a l\'export passe la nature donnée par « Partagés » au paquet (y compris `null`)', () => {
        const src = lire('js/partage-export.js');
        expect(src).toMatch(/if \(options\.natureContexte !== undefined\) optionsPackage\.natureContexte = options\.natureContexte;/);
    });

    it('T.b le champ est déclaré au manifeste fermé, sur la liste des natures', () => {
        const champ = w.partageSchemas.SCHEMA_MANIFESTE.champs.natureContexte;
        expect(champ.valeurs).toEqual(['cours', 'service', 'centre-aide']);
        expect(champ.requis).toBeFalsy();
    });
});
