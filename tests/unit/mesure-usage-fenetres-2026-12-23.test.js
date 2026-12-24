import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// LE COMPTEUR DE PAGES ET LES FENÊTRES (23 déc. 2026) — js/mesure-usage.js, liste FENETRES.
// Demande de Grégoire (23 déc.) : compter les fenêtres qui ne sont pas des onglets. Liste validée le même jour.
//
// LE RISQUE. Le lecteur d'écran (`ecranAffiche`, js/rapport-bug.js) ne voit que les onglets : une fenêtre s'annonce
// elle-même. Deux façons de casser : un appel qui fabrique un nom, ou une fenêtre de la liste que plus rien n'annonce
// (elle se lirait « jamais ouverte » au tableau de bord).
//
// CE QUI EST VERROUILLÉ ICI : une fenêtre de la liste part comme une page sous /fenetre/… ; une fenêtre hors liste ne
// part pas ; les mêmes gardes que les pages (adresse, case) ; la page d'en dessous reste la page des gestes ; tout appel
// de js/ porte un nom écrit en dur pris dans la liste, et chaque fenêtre de la liste a un point d'appel.
//
// BREAK-TESTS (23 déc. 2026), arbre restauré après chacun : le `hasOwnProperty` de `adresseDeLaFenetre` remplacé par
// `'/fenetre/' + nom` → « hors liste » rouge ; l'appel de js/effacer-appareil.js retiré → « chaque fenêtre a un point
// d'appel » rouge ; un appel `fenetreOuverte('fiche-' + id)` ajouté dans js/accueil.js → « nom écrit en dur » rouge.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js', 'mesure-usage.js'), 'utf8');

function charger({ hote = 'app.luciole.education', eteint = false, demo = false } = {}) {
    const envois = [];
    const window = {};
    const fetch = (url, options) => { envois.push(JSON.parse(options.body)); return Promise.resolve({ ok: true }); };
    new Function('window', 'location', 'localStorage', 'fetch', 'document', 'estEnModeDemo', 'console', source)(
        window, { hostname: hote }, { getItem: () => (eteint ? 'true' : null) }, fetch, undefined, () => demo, { warn: () => {} });
    return { M: window.MesureUsage, envois };
}

describe('une fenêtre de la liste compte comme une page, à part des onglets', () => {
    it('les six fenêtres validées, et leurs adresses', () => {
        const { M } = charger();
        expect(M.FENETRES).toEqual({
            'bibliotheque-ia': '/fenetre/bibliotheque-ia',
            'photographier-une-production': '/fenetre/photographier-une-production',
            'envoyer-les-productions': '/fenetre/envoyer-les-productions',
            'releve-par-cible': '/fenetre/releve-par-cible',
            'importer-une-cartouche': '/fenetre/importer-une-cartouche',
            'effacer-luciole': '/fenetre/effacer-luciole'
        });
        expect(Object.isFrozen(M.FENETRES)).toBe(true);
        for (const a of Object.values(M.FENETRES)) expect(a, a).toMatch(/^\/fenetre\/[a-z]+(-[a-z]+)*$/);
        expect(Object.values(M.PAGES).filter((a) => a.startsWith('/fenetre'))).toEqual([]);
    });

    it('chaque ouverture part, en « pageview », avec les trois champs seulement', () => {
        const { M, envois } = charger();
        expect(M.fenetreOuverte('bibliotheque-ia')).toBe(true);
        expect(M.fenetreOuverte('bibliotheque-ia')).toBe(true);   // rouverte : comptée de nouveau
        expect(envois).toEqual(Array(2).fill({ name: 'pageview', url: 'https://app.luciole.education/fenetre/bibliotheque-ia', domain: 'app.luciole.education' }));
    });

    it('une fenêtre hors liste ne part pas, même si son nom ressemble à une adresse', () => {
        const { M, envois } = charger();
        for (const nom of ['fiche-de-leleve', 'bibliotheque-ia/123', '', undefined, 'toString', 'constructor']) expect(M.fenetreOuverte(nom), String(nom)).toBe(false);
        expect(envois).toEqual([]);
    });

    it('`fenetreOuverteSi` : seulement si la condition tient', () => {
        const { M, envois } = charger();
        expect(M.fenetreOuverteSi(false, 'bibliotheque-ia')).toBe(false);
        expect(M.fenetreOuverteSi(true, 'bibliotheque-ia')).toBe(true);
        expect(M.fenetreOuverteSi(true, 'inconnue')).toBe(false);
        expect(envois).toHaveLength(1);
    });

    it('les mêmes gardes que les pages : ailleurs qu’à l’adresse déclarée, ou case cochée, rien ne part', () => {
        for (const options of [{ hote: 'localhost' }, { hote: 'deploy-preview-1--x.netlify.app' }, { eteint: true }]) {
            const { M, envois } = charger(options);
            expect(M.fenetreOuverte('effacer-luciole')).toBe(false);
            expect(envois).toEqual([]);
        }
    });

    it('en démonstration, la fenêtre est comptée sous /demo', () => {
        const { M, envois } = charger({ demo: true });
        M.fenetreOuverte('releve-par-cible');
        expect(envois[0].url).toBe('https://app.luciole.education/demo/fenetre/releve-par-cible');
    });

    it('la page d’en dessous reste la page des gestes, et le retour à l’onglet ne recompte rien', () => {
        const { M, envois } = charger();
        M.pageOuverte('vue étendue › evaluations › evaluations-liste');
        M.fenetreOuverte('photographier-une-production');
        M.mesurerGeste('Copies importées');
        M.pageOuverte('vue étendue › evaluations › evaluations-liste');
        expect(envois.map((e) => e.name + ' ' + e.url.replace('https://app.luciole.education', ''))).toEqual([
            'pageview /etendue/evaluation/liste', 'pageview /fenetre/photographier-une-production', 'Copies importées /etendue/evaluation/liste']);
    });
});

describe('les points d’appel : un nom écrit en dur, pris dans la liste, et chaque fenêtre annoncée', () => {
    function fichiersJs(dossier) {
        return readdirSync(dossier).flatMap((nom) => {
            const chemin = path.join(dossier, nom);
            if (statSync(chemin).isDirectory()) return fichiersJs(chemin);
            return nom.endsWith('.js') ? [chemin] : [];
        });
    }
    const AUTRES = fichiersJs(path.join(racine, 'js')).filter((c) => !c.endsWith(path.join('js', 'mesure-usage.js')))
        .map((c) => ({ nom: path.relative(racine, c).split(path.sep).join('/'), texte: readFileSync(c, 'utf8') }));
    // Deux formes : `fenetreOuverte('nom')` et `fenetreOuverteSi(condition, 'nom')` ; la condition, qui ne part pas, est retirée.
    const APPELS = AUTRES.flatMap((s) => [...s.texte.matchAll(/\bfenetreOuverte(Si)?\(([^;\n]*)/g)].map((m) => {
        const dernier = m[1] ? m[2].slice(m[2].lastIndexOf(', ') + 2) : m[2];
        return { fichier: s.nom, arg: dernier };
    }));
    const EN_DUR = /^'([a-z-]+)'\)$/;
    const { M } = charger();

    it('chaque appel : une chaîne en dur, prise dans la liste', () => {
        expect(APPELS.length).toBeGreaterThanOrEqual(6);
        const fautes = APPELS.filter((a) => { const m = EN_DUR.exec(a.arg); return !m || !Object.prototype.hasOwnProperty.call(M.FENETRES, m[1]); });
        expect(fautes).toEqual([]);
    });

    it('chaque fenêtre de la liste a un point d’appel, dans le fichier qui l’ouvre', () => {
        const ou = {};
        for (const a of APPELS) ou[EN_DUR.exec(a.arg)[1]] = a.fichier;
        expect(ou).toEqual({
            'bibliotheque-ia': 'js/skills/bibliotheque-ia.js',
            'photographier-une-production': 'js/photo-copie.js',
            'envoyer-les-productions': 'js/photo-copie.js',
            'releve-par-cible': 'js/pratiques/releve-cibles.js',
            'importer-une-cartouche': 'js/cartouches-import-texte.js',
            'effacer-luciole': 'js/effacer-appareil.js'
        });
    });

    it('la page à part d’« Effacer Luciole » ne charge toujours aucun script de l’application : elle n’est pas comptée', () => {
        const page = readFileSync(path.join(racine, 'effacer.html'), 'utf8');
        expect(page).not.toMatch(/mesure-usage/);
        expect(readFileSync(path.join(racine, 'js', 'effacer-appareil-page.js'), 'utf8')).not.toMatch(/MesureUsage|fenetreOuverte/);
    });
});
