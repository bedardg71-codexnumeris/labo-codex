import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// LE PASSAGE À app.luciole.education (consigne du 8 déc. 2026, jour J le 14 déc.) — le choix d'adresse.
// Ancienne adresse : le bandeau. Nouvelle adresse, l'espace vide : « Ouvrir un codex… » d'abord.
// Aperçu de PR et localhost : ni l'un ni l'autre, sauf forçage par `?adresse=`.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sourceLivree = readFileSync(path.join(racine, 'js', 'adresse-luciole.js'), 'utf8');
// 10 déc. 2026 : luciole.org était pris ; l'adresse est app.luciole.education. Éteint à la 1.271.1, le passage est
// rallumé après l'essai aller de Grégoire (11 h 47). Les bancs éprouvent le passage ALLUMÉ, quel que soit l'état livré ;
// le bloc « l'état livré » dit lequel part.
const source = sourceLivree.replace(/(\n\s+)migrationEnCours: false/, '$1migrationEnCours: true');
const sourceEteinte = sourceLivree.replace(/(\n\s+)migrationEnCours: true/, '$1migrationEnCours: false');

function charger({ hote = 'localhost', recherche = '', trimestres = [], demo = false, code = source } = {}) {
    const window = { location: { hostname: hote, search: recherche } };
    const db = { getSync: (k, d) => (k === 'trimestres' ? trimestres : k === 'demo-actif' ? (demo ? 'true' : null) : d) };
    new Function('window', 'db', 'document', code)(window, db, undefined);
    return window;
}

const A = charger().AdresseLuciole;
const APERCU = 'deploy-preview-101--labo-codex.netlify.app';

describe('quelle adresse', () => {
    it('reconnaît l’ancienne et la nouvelle', () => {
        expect(A.quelleAdresse('app.codexnumeris.org', '')).toBe('ancienne');
        expect(A.quelleAdresse('app.luciole.education', '')).toBe('nouvelle');
    });
    it('aperçu de PR et localhost : ni l’une ni l’autre', () => {
        expect(A.quelleAdresse(APERCU, '')).toBe('autre');
        expect(A.quelleAdresse('localhost', '')).toBe('autre');
        expect(A.quelleAdresse('127.0.0.1', '')).toBe('autre');
    });
    it('le forçage vaut sur un aperçu, jamais sur les deux vraies adresses', () => {
        expect(A.quelleAdresse(APERCU, '?adresse=ancienne')).toBe('ancienne');
        expect(A.quelleAdresse(APERCU, '?x=1&adresse=nouvelle')).toBe('nouvelle');
        expect(A.quelleAdresse(APERCU, '?adresse=autrechose')).toBe('autre');
        expect(A.quelleAdresse('app.luciole.education', '?adresse=ancienne')).toBe('nouvelle');
        expect(A.quelleAdresse('app.codexnumeris.org', '?adresse=nouvelle')).toBe('ancienne');
    });
    it('un seul geste éteint tout : migrationEnCours à false', () => {
        const fini = { ...A.ADRESSES, migrationEnCours: false };
        expect(A.quelleAdresse('app.codexnumeris.org', '', fini)).toBe('autre');
        expect(A.quelleAdresse('app.luciole.education', '', fini)).toBe('autre');
        expect(A.quelleAdresse(APERCU, '?adresse=ancienne', fini)).toBe('autre');
    });
    it('les deux adresses ne sont écrites qu’à un seul endroit du code', () => {
        expect(A.ADRESSES.ancienne).toBe('app.codexnumeris.org');
        expect(A.ADRESSES.nouvelle).toBe('app.luciole.education');
        expect(source.match(/'app\.luciole\.education'/g)).toHaveLength(1);
        expect(source.match(/'app\.codexnumeris\.org'/g)).toHaveLength(1);
    });
});

describe('espace vide', () => {
    it('aucun trimestre, ou le démo seul : vide', () => {
        expect(A.espaceVide([])).toBe(true);
        expect(A.espaceVide(null)).toBe(true);
        expect(A.espaceVide([{ id: 'demo', isDemo: true }])).toBe(true);
        expect(A.espaceVide([{ nom: 'sans id' }])).toBe(true);
    });
    it('un trimestre réel : pas vide', () => {
        expect(A.espaceVide([{ id: 'a2026' }])).toBe(false);
        expect(A.espaceVide([{ id: 'demo' }, { id: 'h2027' }])).toBe(false);
    });
    it('la démo ouverte : on ne parle pas du codex par-dessus elle', () => {
        expect(A.espaceVide([], true)).toBe(false);
    });
});

describe('ce que montre chaque adresse', () => {
    const cas = [
        // hote, recherche, trimestres, bandeau, arrivée
        ['app.codexnumeris.org', '', [], true, false],
        ['app.codexnumeris.org', '', [{ id: 'a2026' }], true, false],
        ['app.luciole.education', '', [], false, true],
        ['app.luciole.education', '', [{ id: 'a2026' }], false, false],
        [APERCU, '', [], false, false],
        ['localhost', '', [], false, false],
        [APERCU, '?adresse=ancienne', [], true, false],
        [APERCU, '?adresse=nouvelle', [], false, true]
    ];
    it.each(cas)('%s %s', (hote, recherche, trimestres, bandeau, arrivee) => {
        const w = charger({ hote, recherche, trimestres });
        expect(w.AdresseLuciole.bandeauVisible(w.AdresseLuciole.adresseCourante())).toBe(bandeau);
        const html = w.AdresseLuciole.genererArrivee();
        expect(html !== '').toBe(arrivee);
        if (arrivee) {
            expect(html).toContain('data-action="Codex.actionOuvrir"');
            expect(html).toContain('Ouvrir un codex…');
        }
    });
    it('à la nouvelle adresse, la démo ouverte : pas de bloc d’arrivée', () => {
        const w = charger({ hote: 'app.luciole.education', trimestres: [{ id: 'demo', isDemo: true }], demo: true });
        expect(w.AdresseLuciole.genererArrivee()).toBe('');
    });
});

describe('l’état livré : allumé', () => {
    it('le fichier livré porte l’interrupteur à true', () => {
        expect(sourceLivree).toMatch(/\n\s+migrationEnCours: true/);
        const w = charger({ hote: 'app.codexnumeris.org', code: sourceLivree });
        expect(w.AdresseLuciole.bandeauVisible(w.AdresseLuciole.adresseCourante())).toBe(true);
        const n = charger({ hote: 'app.luciole.education', code: sourceLivree });
        expect(n.AdresseLuciole.genererArrivee()).toContain('Ouvrir un codex…');
    });
    it('éteint (interrupteur à false) : ni bandeau ni accueil d’arrivée, à aucune adresse, même forcée', () => {
        expect(sourceEteinte).not.toBe(sourceLivree);
        for (const [hote, recherche] of [['app.codexnumeris.org', ''], ['app.luciole.education', ''], [APERCU, '?adresse=ancienne'], [APERCU, '?adresse=nouvelle']]) {
            const w = charger({ hote, recherche, code: sourceEteinte });
            expect(w.AdresseLuciole.adresseCourante()).toBe('autre');
            expect(w.AdresseLuciole.bandeauVisible(w.AdresseLuciole.adresseCourante())).toBe(false);
            expect(w.AdresseLuciole.genererArrivee()).toBe('');
        }
    });
});

describe('la page', () => {
    const html = readFileSync(path.join(racine, 'index.html'), 'utf8');
    it('le bandeau est caché d’office et porte les deux gestes', () => {
        const m = html.match(/<div id="bandeau-demenagement"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/);
        expect(m).not.toBeNull();
        expect(m[0]).toMatch(/class="bandeau-demenagement u-hide"/);
        expect(m[0]).toContain('data-action="Codex.actionEnregistrer"');
        expect(m[0]).toContain('href="https://app.luciole.education"');
        expect(m[0]).toContain('data-action="basculerBandeauDemenagement"');
    });
    it('aucune redirection vers la nouvelle adresse dans netlify.toml', () => {
        const toml = readFileSync(path.join(racine, 'netlify.toml'), 'utf8');
        expect(toml).not.toMatch(/luciole\./);
    });
    it('le bandeau ne nomme plus app.luciole.org (le domaine était pris)', () => {
        const m = html.match(/<div id="bandeau-demenagement"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/);
        expect(m[0]).not.toMatch(/luciole\.org/);
        expect(m[0]).toContain('Luciole déménage à app.luciole.education.');
    });
    it('le module est chargé avant l’accueil', () => {
        expect(html.indexOf('js/adresse-luciole.js')).toBeGreaterThan(-1);
        expect(html.indexOf('<script src="js/adresse-luciole.js')).toBeLessThan(html.indexOf('<script src="js/accueil.js'));
    });
});
