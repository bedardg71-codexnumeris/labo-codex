/**
 * BANC (2 déc. 2026) — LE RAPPORT « SIGNALER » : CENT ACTIONS, L'ÉCRAN AFFICHÉ, LA FENÊTRE.
 *
 * Deux orthopédagogues essaient le service sous Windows, que personne n'a essayé : leur rapport doit dire le chemin.
 * Sur le module RÉEL (`js/rapport-bug.js`), dans une page jsdom :
 *   R1  le journal garde 100 actions (il en gardait 20), et quand il déborde, ce sont les plus ANCIENNES qui sortent ;
 *   R2  « Copier le rapport » et « Enregistrer » portent les 100 lignes ;
 *   R3  la voie courriel : avec presse-papiers, le rapport entier y est copié ; sans, le corps ne garde que les 20 actions
 *       les plus RÉCENTES, et le dit ; le rapport archivé reste entier ;
 *   R4  l'écran affiché entre au journal quand la vue, la section, la sous-section ou l'écran de la vue d'orthopédagogie
 *       change ; une fois par changement ; par l'observation de la page, aucune fonction interceptée (#587) ;
 *   R5  le TYPE d'écran seulement (#1075) : ni nom d'élève, ni texte saisi, ni identifiant de dossier ;
 *   R6  la fenêtre et le zoom sont dans les infos système, à côté de l'écran, qui y était déjà ;
 *   R7  les clics faits dans la fenêtre du rapport n'entrent toujours pas au journal (#1280).
 *
 * Données fictives. BREAK-TEST : journal en fin de fichier.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js/rapport-bug.js'), 'utf8');

const PAGE = `<!doctype html><html><body class="mode-clair">
    <button id="btn-hors">hors</button>
    <section id="section-accueil" class="section active"></section>
    <section id="section-suivi" class="section">
        <div id="suivi-groupe" class="sous-section"></div>
        <div id="suivi-rencontres" class="sous-section"></div>
    </section>
    <section id="section-simple-resultats" class="section"></section>
    <section id="section-orthopedagogie" class="section"><div id="orthopedagogie-hote"></div></section>
    <section id="section-aide" class="section"></section>
    <div id="modalRapportBug"><textarea id="descriptionBug">Un défaut fictif</textarea><input id="prenomTesteur" value="Testeur"><button id="btn-dedans">dedans</button></div>
</body></html>`;

let w, magasin, copie, mailto;
function monter({ pressePapiers = true } = {}) {
    const dom = new JSDOM(PAGE, { runScripts: 'outside-only', url: 'https://exemple.test/' });
    w = dom.window;
    magasin = {}; copie = null; mailto = null;
    w.db = { getSync: (k, d) => (k in magasin ? magasin[k] : d), setSync: (k, v) => { magasin[k] = v; } };
    w.genererIdUnique = (p) => p + '1';
    w.motNature = () => 'Orthopédagogie';
    w.notifications = { erreur() {}, succes() {} };
    w.URL.createObjectURL = () => 'blob:fictif';
    w.URL.revokeObjectURL = () => {};
    w.HTMLAnchorElement.prototype.click = function () {};
    if (pressePapiers) Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: async (t) => { copie = t; } }, configurable: true });
    // Le tampon et la navigation vers `mailto:` sortent par deux lignes glissées avant la fermeture de l'IIFE (patron de #1280).
    const instrumente = source.replace(/\}\)\(\);\s*$/, 'window.__journalDuBanc = dernieresActions;\n})();')
        .replace(/window\.location\.href = /g, 'window.__mailto = ');
    if (!instrumente.includes('__journalDuBanc') || !instrumente.includes('__mailto')) throw new Error('rapport-bug.js a changé de forme : ce banc ne mesure plus rien');
    w.eval(instrumente);
}
const journal = () => w.__journalDuBanc.map(a => `${a.type}: ${a.details}`);
const ecrans = () => w.__journalDuBanc.filter(a => a.type === 'écran').map(a => a.details);
const apresObservation = () => new Promise(r => setTimeout(r, 0));   // l'observateur parle au tour suivant
const actions = (rapport) => rapport.split('\n').filter(l => /^\[.*\] action-fictive: /.test(l)).map(l => l.replace(/^.*: /, ''));
/** Affiche une section (ce que fait `afficherSection`, navigation.js) : « active » retirée partout, posée sur une. */
function afficher(idSection, idSous) {
    w.document.querySelectorAll('.section, .sous-section').forEach(s => s.classList.remove('active'));
    w.document.getElementById('section-' + idSection).classList.add('active');
    if (idSous) w.document.getElementById(idSous).classList.add('active');
}

beforeEach(() => monter());

describe('R1 · le journal garde 100 actions, et perd les plus anciennes', () => {
    it('120 actions : les 100 dernières restent, dans l\'ordre', () => {
        w.__journalDuBanc.length = 0;
        for (let i = 1; i <= 120; i++) w.enregistrerAction('action-fictive', 'n' + i);
        expect(w.__journalDuBanc).toHaveLength(100);
        expect(w.__journalDuBanc[0].details).toBe('n21');
        expect(w.__journalDuBanc[99].details).toBe('n120');
    });
});

describe('R2 · « Copier le rapport » et « Enregistrer » portent les 100 lignes', () => {
    it('le rapport copié et le rapport enregistré listent les 100 actions, de la plus ancienne à la plus récente', async () => {
        w.__journalDuBanc.length = 0;
        for (let i = 1; i <= 100; i++) w.enregistrerAction('action-fictive', 'n' + i);
        await w.copierRapportBug(null);
        expect(copie).toContain('--- DERNIÈRES ACTIONS (100) ---');
        expect(actions(copie)).toEqual(Array.from({ length: 100 }, (_, i) => 'n' + (i + 1)));
        await w.telechargerRapportTxt(null);
        const enregistre = magasin.rapportsBugArchives[0].rapport;
        expect(actions(enregistre)).toHaveLength(100);
        expect(actions(enregistre)[99]).toBe('n100');
    });
});

describe('R3 · la voie courriel', () => {
    it('avec le presse-papiers : le rapport ENTIER y est copié, et le courriel dit de le coller', async () => {
        w.__journalDuBanc.length = 0;
        for (let i = 1; i <= 100; i++) w.enregistrerAction('action-fictive', 'n' + i);
        w.envoyerRapportParCourriel(null);
        await apresObservation();
        expect(actions(copie)).toHaveLength(100);
        expect(decodeURIComponent(w.__mailto)).toContain('Le rapport complet a été copié');
    });
    it('sans presse-papiers : le corps garde les 20 actions les plus RÉCENTES, le dit, et le rapport archivé reste entier', () => {
        monter({ pressePapiers: false });
        w.__journalDuBanc.length = 0;
        for (let i = 1; i <= 100; i++) w.enregistrerAction('action-fictive', 'n' + i);
        w.envoyerRapportParCourriel(null);
        const corps = decodeURIComponent(w.__mailto);
        expect(corps).toContain('--- DERNIÈRES ACTIONS (20 sur 100, les plus récentes) ---');
        expect(actions(corps)).toEqual(Array.from({ length: 20 }, (_, i) => 'n' + (81 + i)));
        expect(corps).toContain('Un défaut fictif');
        expect(actions(magasin.rapportsBugArchives[0].rapport)).toHaveLength(100);
    });
});

describe('R4 · l\'écran affiché entre au journal', () => {
    it('au chargement, l\'écran de départ ; puis une ligne par changement de section, de sous-section, de vue', async () => {
        expect(ecrans()).toEqual(['vue étendue › accueil']);
        afficher('suivi', 'suivi-groupe');
        await apresObservation();
        afficher('suivi', 'suivi-rencontres');
        await apresObservation();
        w.document.body.classList.add('vue-simple');
        afficher('simple-resultats');
        await apresObservation();
        expect(ecrans()).toEqual(['vue étendue › accueil', 'vue étendue › suivi › suivi-groupe', 'vue étendue › suivi › suivi-rencontres', 'vue simple › resultats']);
    });
    it('la vue d\'orthopédagogie : ses écrans et ses formulaires, à chaque rendu de son hôte ; un rendu sans changement n\'ajoute rien', async () => {
        const hote = w.document.getElementById('orthopedagogie-hote');
        const rendre = (ecran, formulaire) => { hote.innerHTML = `<div class="ortho-page" data-ortho-ecran="${ecran}" data-ortho-formulaire="${formulaire || ''}"><p>Zoé Tremblay-Fictif</p></div>`; };   // security-ok: page fictive du banc (jsdom), valeurs littérales passées par le banc lui-même
        w.document.body.classList.add('vue-ortho');
        afficher('orthopedagogie');
        rendre('creation');   // les trois questions, ouvertes par le menu quand aucun service n'existe
        await apresObservation();
        rendre('dossiers');
        await apresObservation();
        rendre('dossier');
        await apresObservation();
        rendre('dossier');   // un geste dans le même écran
        await apresObservation();
        rendre('dossier', 'seance');
        await apresObservation();
        rendre('dossier', 'intervention');
        await apresObservation();
        // Lot 3 (7 déc. 2026) : trois écrans sous « Réglages du service », le formulaire qui corrige un nom, et l'Aide
        // ouverte depuis le menu de la vue (la vue reste posée).
        rendre('processus');
        await apresObservation();
        rendre('echelle');
        await apresObservation();
        rendre('interventions', 'nom');
        await apresObservation();
        afficher('aide');
        await apresObservation();
        expect(ecrans().slice(1)).toEqual(['vue d’orthopédagogie › création du service', 'vue d’orthopédagogie › dossiers', 'vue d’orthopédagogie › un dossier', 'vue d’orthopédagogie › un dossier › formulaire séance',
            'vue d’orthopédagogie › un dossier › formulaire intervention', 'vue d’orthopédagogie › processus', 'vue d’orthopédagogie › échelle',
            'vue d’orthopédagogie › interventions › formulaire nom d\'intervention', 'vue d’orthopédagogie › aide']);
    });
    it('aucune fonction n\'est interceptée (#587) : un observateur de la page, et la vraie vue pose le type de son écran', () => {
        const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
        expect(code).toMatch(/new MutationObserver\(noterEcran\)/);
        expect(code).not.toMatch(/afficherSection|afficherSousSection|naviguerVers/);   // le module ne nomme même pas ces fonctions
        const vue = readFileSync(path.join(racine, 'js/orthopedagogie/vue-orthopedagogie.js'), 'utf8');
        expect(vue).toContain('data-ortho-ecran="${esc(_ecran)}" data-ortho-formulaire="${esc(_formulaire ? _formulaire.type : \'\')}"');
    });
});

describe('R5 · le type d\'écran seulement (#1075)', () => {
    it('ni le contenu de l\'écran, ni un type inconnu, ni une suite de chiffres n\'entrent au journal', async () => {
        const hote = w.document.getElementById('orthopedagogie-hote');
        w.document.body.classList.add('vue-ortho');
        afficher('orthopedagogie');
        hote.innerHTML = '<div class="ortho-page" data-ortho-ecran="DOS_9000001_Tremblay" data-ortho-formulaire="Zoé Tremblay-Fictif"><h3>Zoé Tremblay-Fictif</h3><textarea>Un texte saisi</textarea></div>';
        await apresObservation();
        expect(ecrans().slice(1)).toEqual(['vue d’orthopédagogie']);
        expect(journal().join('\n')).not.toMatch(/Zoé|Tremblay|DOS_|9000001|Un texte saisi/);
        w.document.body.classList.remove('vue-ortho');
        w.document.getElementById('section-suivi').id = 'section-eleve-2612345';
        w.document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        w.document.getElementById('section-eleve-2612345').classList.add('active');
        expect(w.ecranAffiche()).toBe('vue étendue › eleve-#');
    });
    it('`ecranAffiche` sans section affichée ne dit rien', () => {
        w.document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
        expect(w.ecranAffiche()).toBe('');
    });
});

describe('R6 · la fenêtre et le zoom dans les infos système', () => {
    it('la ligne « Fenêtre » suit la ligne « Écran » : la zone d\'affichage, la fenêtre entière, le zoom tactile', async () => {
        await w.copierRapportBug(null);
        const lignes = copie.split('\n');
        const i = lignes.findIndex(l => l.startsWith('Écran: '));
        expect(lignes[i]).toMatch(/^Écran: \d+x\d+ \([\d.]+x\)$/);   // l'écran et le rapport de pixels y étaient déjà
        expect(lignes[i + 1]).toBe(`Fenêtre: ${w.innerWidth}x${w.innerHeight} (fenêtre entière ${w.outerWidth}x${w.outerHeight}, zoom tactile 1x)`);
    });
});

describe('R7 · #1280 tient : un clic dans la fenêtre du rapport n\'entre pas au journal', () => {
    it('un clic hors de la fenêtre entre ; un clic dedans, non', () => {
        const avant = w.__journalDuBanc.length;
        w.document.getElementById('btn-hors').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
        w.document.getElementById('btn-dedans').dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
        expect(journal().slice(avant)).toEqual(['clic: #btn-hors']);
    });
});

/*
 * BREAK-TEST (2 déc. 2026) — chaque altération faite dans js/rapport-bug.js, le banc lancé, le rouge constaté, puis défaite :
 * journal dans plans de travail/RAPPORT-2026-12-03-ortho-lot-2.md, § « Amendement du 2 déc. ».
 */
