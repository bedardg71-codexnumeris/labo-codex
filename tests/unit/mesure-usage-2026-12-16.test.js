import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// LE COMPTEUR DE PAGES (1.278, 16 déc. 2026) — js/mesure-usage.js.
// Cadrage : plans de travail/CADRAGE-2026-12-16-mesure-usage-plausible.md, § 3 (montage) et § 7 (décisions de Grégoire).
//
// CE QUI EST VERROUILLÉ ICI : rien ne part ailleurs qu'à app.luciole.education ; rien ne part case cochée ; un écran hors
// table et un geste hors liste ne partent pas ; ce qui part ne porte que trois champs, et jamais un chiffre d'identifiant ;
// la démonstration est comptée à part ; un geste répété sur le même objet ne compte qu'une fois.
//
// BREAK-TESTS (16 déc. 2026), arbre restauré après chacun : la garde d'adresse retirée de `peutEnvoyer` → « ailleurs qu'à
// l'adresse déclarée » rouge ; `compteurEteint()` rendu toujours faux → « case cochée » rouge ; `gesteConnu` rendu toujours
// vrai → « un geste hors liste » rouge ; le `hasOwnProperty` de `adresseDeLEcran` remplacé par une adresse fabriquée
// → « un écran hors table » rouge.

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const source = readFileSync(path.join(racine, 'js', 'mesure-usage.js'), 'utf8');

const BONNE = 'app.luciole.education';

function charger({ hote = BONNE, eteint = false, demo = false, code = source, sansFetch = false } = {}) {
    const envois = [];
    const stock = new Map(eteint ? [['laboCodex.compteurEteint', 'true']] : []);
    const etat = { demo };
    const window = {};
    const location = { hostname: hote };
    const localStorage = {
        getItem: (k) => (stock.has(k) ? stock.get(k) : null),
        setItem: (k, v) => stock.set(k, String(v)),
        removeItem: (k) => stock.delete(k)
    };
    const fetch = sansFetch ? undefined : (url, options) => { envois.push({ url, options, corps: JSON.parse(options.body) }); return Promise.resolve({ ok: true }); };
    const consoleMuette = { warn: () => {}, error: () => {} };
    new Function('window', 'location', 'localStorage', 'fetch', 'document', 'estEnModeDemo', 'console', code)(
        window, location, localStorage, fetch, undefined, () => etat.demo, consoleMuette);
    return { M: window.MesureUsage, window, envois, stock, etat };
}

describe('la garde d’adresse : seule app.luciole.education envoie', () => {
    it('à l’adresse déclarée, une page connue part', () => {
        const { M, envois } = charger();
        expect(M.pageOuverte('vue étendue › suivi › suivi-groupe')).toBe(true);
        expect(envois).toHaveLength(1);
    });

    it('ailleurs qu’à l’adresse déclarée, rien ne part : file://, localhost, aperçu de PR, ancienne adresse, sous-domaine voisin', () => {
        for (const hote of ['', 'localhost', '127.0.0.1', 'deploy-preview-156--codexnumeris-051225.netlify.app', 'app.codexnumeris.org',
            'luciole.education', 'app.luciole.education.exemple.org', 'xapp.luciole.education']) {
            const { M, envois } = charger({ hote });
            expect(M.pageOuverte('vue étendue › accueil'), hote).toBe(false);
            expect(M.mesurerGeste('Codex ouvert'), hote).toBe(false);
            expect(M.mesurerParcours('decouvrir', 'lance'), hote).toBe(false);
            expect(envois, hote).toEqual([]);
        }
    });

    it('la casse de l’hôte ne compte pas', () => {
        expect(charger().M.hoteQuiEnvoie('APP.Luciole.Education')).toBe(true);
    });

    it('sans fetch (un vieux navigateur), rien ne casse et rien ne part', () => {
        const { M } = charger({ sansFetch: true });
        expect(M.pageOuverte('vue étendue › accueil')).toBe(false);
        expect(M.mesurerGeste('Codex ouvert')).toBe(false);
    });
});

describe('« Éteindre le compteur »', () => {
    it('case cochée sur cet appareil : rien ne part', () => {
        const { M, envois } = charger({ eteint: true });
        expect(M.pageOuverte('vue étendue › accueil')).toBe(false);
        expect(M.mesurerGeste('Codex mis à jour')).toBe(false);
        expect(M.mesurerParcours('classe', 'termine')).toBe(false);
        expect(envois).toEqual([]);
    });

    it('la case écrit et efface la clé de l’appareil, et le compteur la relit avant chaque envoi', () => {
        const { M, window, envois, stock } = charger();
        window.basculerCompteurDePages({ checked: true });
        expect(stock.get(M.CLE_ETEINT)).toBe('true');
        expect(M.mesurerGeste('Codex ouvert')).toBe(false);
        window.basculerCompteurDePages({ checked: false });
        expect(stock.has(M.CLE_ETEINT)).toBe(false);
        expect(M.mesurerGeste('Codex ouvert')).toBe(true);
        expect(envois).toHaveLength(1);
    });

    it('l’interrupteur de sûreté : MESURE_ACTIVE à false éteint tout', () => {
        expect(source).toMatch(/const MESURE_ACTIVE = true;/);
        const { M, envois } = charger({ code: source.replace('const MESURE_ACTIVE = true;', 'const MESURE_ACTIVE = false;') });
        expect(M.pageOuverte('vue étendue › accueil')).toBe(false);
        expect(M.mesurerGeste('Codex ouvert')).toBe(false);
        expect(envois).toEqual([]);
    });
});

describe('les pages : une table fermée', () => {
    const { M } = charger();

    it('les trois vues se traduisent', () => {
        expect(M.adresseDeLEcran('vue étendue › accueil')).toBe('/etendue/accueil');
        expect(M.adresseDeLEcran('vue étendue › suivi › suivi-rencontres')).toBe('/etendue/suivi/services-d-aide');
        expect(M.adresseDeLEcran('vue étendue › evaluations › evaluations-importer')).toBe('/etendue/evaluation/preparer');
        expect(M.adresseDeLEcran('vue simple › resultats')).toBe('/simple/resultats');
        expect(M.adresseDeLEcran('vue d’orthopédagogie › dossiers')).toBe('/ortho/dossiers');
        expect(M.adresseDeLEcran('vue du service › un dossier')).toBe('/ortho/dossier');
    });

    it('le formulaire ouvert dans un dossier du service reste hors adresse', () => {
        expect(M.adresseDeLEcran('vue d’orthopédagogie › un dossier › formulaire séance')).toBe('/ortho/dossier');
    });

    it('un écran hors table ne part pas', () => {
        const { M: m, envois } = charger();
        for (const ecran of ['', 'vue étendue', 'vue étendue › suivi', 'vue étendue › suivi › suivi-inconnu', 'vue étendue › nouvelle-section › nouvelle-sous-section',
            'vue simple › inconnu', 'vue d’orthopédagogie', 'vue d’orthopédagogie › reglages', 'autre chose › accueil', 'vue étendue › toString', 'vue simple › constructor']) {
            expect(m.adresseDeLEcran(ecran), ecran).toBe('');
            expect(m.pageOuverte(ecran), ecran).toBe(false);
        }
        expect(envois).toEqual([]);
    });

    it('aucune adresse ne porte un chiffre, une majuscule, un accent ou une espace', () => {
        const adresses = Object.values(M.PAGES);
        expect(adresses.length).toBeGreaterThan(50);
        for (const a of adresses) expect(a, a).toMatch(/^\/(etendue|simple|ortho|demarche)(\/[a-z]+(-[a-z]+)*){1,2}$/);
        expect(new Set(adresses).size).toBe(adresses.length);
    });

    it('la même page deux fois de suite ne compte qu’une fois ; une autre page, puis le retour, comptent', () => {
        const { M: m, envois } = charger();
        m.pageOuverte('vue étendue › accueil');
        m.pageOuverte('vue étendue › accueil');
        m.pageOuverte('vue étendue › suivi › suivi-groupe');
        m.pageOuverte('vue étendue › accueil');
        expect(envois.map((e) => e.corps.url)).toEqual([
            'https://app.luciole.education/etendue/accueil', 'https://app.luciole.education/etendue/suivi/groupe', 'https://app.luciole.education/etendue/accueil']);
    });

    it('le formulaire d’un dossier qui s’ouvre ne recompte pas la page du dossier', () => {
        const { M: m, envois } = charger();
        m.pageOuverte('vue d’orthopédagogie › un dossier');
        m.pageOuverte('vue d’orthopédagogie › un dossier › formulaire séance');
        expect(envois).toHaveLength(1);
    });
});

describe('ce qui part : trois champs, à la même origine', () => {
    it('une page : POST text/plain à /lc/e, « pageview », l’adresse inventée, le site déclaré', () => {
        const { M, envois } = charger();
        M.pageOuverte('vue étendue › labo › labo-comparateur');
        expect(envois[0].url).toBe('/lc/e');
        expect(envois[0].options.method).toBe('POST');
        expect(envois[0].options.headers).toEqual({ 'Content-Type': 'text/plain' });
        expect(envois[0].options.keepalive).toBe(true);
        expect(envois[0].corps).toEqual({ name: 'pageview', url: 'https://app.luciole.education/etendue/labo/exploration', domain: 'app.luciole.education' });
    });

    it('un geste porte l’adresse de la page où il est fait, et rien de plus', () => {
        const { M, envois } = charger();
        M.pageOuverte('vue étendue › evaluations › evaluations-annoter');
        M.mesurerGeste('Évaluation verrouillée');
        expect(envois[1].corps).toEqual({ name: 'Évaluation verrouillée', url: 'https://app.luciole.education/etendue/evaluation/annoter', domain: 'app.luciole.education' });
        expect(Object.keys(envois[1].corps)).toEqual(['name', 'url', 'domain']);
    });

    it('un geste fait avant toute page connue part sous « /autre »', () => {
        const { M, envois } = charger();
        M.mesurerGeste('Nouvelles ouvertes');
        expect(envois[0].corps.url).toBe('https://app.luciole.education/autre');
    });

    it('un envoi qui échoue ne dit rien et ne casse rien', async () => {
        const window = {};
        new Function('window', 'location', 'localStorage', 'fetch', 'document', 'estEnModeDemo', 'console', source)(
            window, { hostname: BONNE }, { getItem: () => null }, () => Promise.reject(new Error('hors ligne')), undefined, () => false, { warn: () => {} });
        expect(window.MesureUsage.mesurerGeste('Codex ouvert')).toBe(true);
        await new Promise((r) => setTimeout(r, 0));   // le refus est avalé : pas de rejet non géré
        const window2 = {};
        new Function('window', 'location', 'localStorage', 'fetch', 'document', 'estEnModeDemo', 'console', source)(
            window2, { hostname: BONNE }, { getItem: () => null }, () => { throw new Error('fetch refusé'); }, undefined, () => false, { warn: () => {} });
        expect(window2.MesureUsage.mesurerGeste('Codex ouvert')).toBe(false);
    });

    it('un stockage qui refuse la lecture n’éteint pas le compteur et ne casse rien', () => {
        const envois = [];
        const window = {};
        new Function('window', 'location', 'localStorage', 'fetch', 'document', 'estEnModeDemo', 'console', source)(
            window, { hostname: BONNE }, { getItem: () => { throw new Error('refusé'); } }, (u, o) => { envois.push(o); return Promise.resolve(); }, undefined, () => false, { warn: () => {} });
        expect(window.MesureUsage.mesurerGeste('Codex ouvert')).toBe(true);
        expect(envois).toHaveLength(1);
    });
});

describe('la démonstration est comptée à part', () => {
    it('ses pages et ses gestes commencent par /demo', () => {
        const { M, envois } = charger({ demo: true });
        M.pageOuverte('vue étendue › suivi › suivi-groupe');
        M.mesurerGeste('Présences saisies');
        M.mesurerParcours('evaluer', 'lance');
        expect(envois.map((e) => e.corps.url)).toEqual([
            'https://app.luciole.education/demo/etendue/suivi/groupe', 'https://app.luciole.education/demo/etendue/suivi/groupe',
            'https://app.luciole.education/demo/parcours/evaluer/lance', 'https://app.luciole.education/demo/parcours/evaluer/lance']);
    });

    it('la démo ouverte sur la même page compte une page neuve', () => {
        const { M, envois, etat } = charger();
        M.pageOuverte('vue étendue › accueil');
        etat.demo = true;
        M.pageOuverte('vue étendue › accueil');
        expect(envois.map((e) => e.corps.url)).toEqual(['https://app.luciole.education/etendue/accueil', 'https://app.luciole.education/demo/etendue/accueil']);
    });
});

describe('les gestes : une liste fermée de 26 noms', () => {
    const { M } = charger();
    // La liste validée par Grégoire le 16 déc. 2026 (6 h 06), et les deux gestes des démarches (31 déc. 2026, 9 h 18), tels que déclarés dans
    // Plausible (accents et majuscules comptent).
    const VALIDES = ['Assistance ouverte', 'Parcours lancé', 'Parcours terminé', 'Guide pédagogique ouvert', 'Nouvelles ouvertes', 'Signalement envoyé',
        'Production créée', 'Grille créée', 'Pratique configurée', 'Matériel apporté', 'Copies importées',
        'Évaluation enregistrée', 'Évaluation verrouillée', 'Copie annotée', 'Rétroaction exportée en PDF',
        'Présences saisies', 'Observation notée', 'Intervention ajoutée', 'Rencontre de service notée',
        'Codex mis à jour', 'Codex ouvert', 'Synthèse CSV exportée', 'Ressource partagée', 'Partage importé',
        'Démarche ouverte', 'Démarche ajoutée'];

    it('la liste livrée est la liste validée, au caractère près', () => {
        expect([...M.GESTES]).toEqual(VALIDES);
        expect(Object.isFrozen(M.GESTES)).toBe(true);
    });

    it('un geste hors liste ne part pas', () => {
        const { M: m, envois } = charger();
        for (const nom of ['', 'codex ouvert', 'Codex ouvert ', 'Élève fictif évalué', 'pageview', undefined, null, 42]) {
            expect(m.mesurerGeste(nom), String(nom)).toBe(false);
        }
        expect(envois).toEqual([]);
    });

    it('avec une clé locale, le geste ne compte qu’une fois par objet ; la clé ne part pas', () => {
        const { M: m, envois } = charger();
        expect(m.mesurerGeste('Copie annotée', 'FICHIER_1234567')).toBe(true);
        expect(m.mesurerGeste('Copie annotée', 'FICHIER_1234567')).toBe(false);
        expect(m.mesurerGeste('Copie annotée', 'FICHIER_7654321')).toBe(true);
        expect(m.mesurerGeste('Présences saisies', 'FICHIER_1234567')).toBe(true);   // une clé vaut pour son geste
        expect(envois).toHaveLength(3);
        expect(JSON.stringify(envois)).not.toMatch(/FICHIER|1234567|7654321/);
    });

    it('`mesurerGesteSi` : le même geste, seulement si la condition tient ; la liste fermée vaut toujours', () => {
        const { M: m, window, envois } = charger();
        expect(window.mesurerGesteSi(false, 'Grille créée')).toBe(false);
        expect(window.mesurerGesteSi(true, 'Grille créée')).toBe(true);
        expect(window.mesurerGesteSi(true, 'Grille fictive créée')).toBe(false);
        expect(m.mesurerGesteSi(true, 'Copie annotée', 'F1')).toBe(true);
        expect(m.mesurerGesteSi(true, 'Copie annotée', 'F1')).toBe(false);
        expect(envois.map((e) => e.corps.name)).toEqual(['Grille créée', 'Copie annotée']);
    });

    it('sans clé locale, chaque geste compte', () => {
        const { M: m, envois } = charger();
        m.mesurerGeste('Codex mis à jour');
        m.mesurerGeste('Codex mis à jour');
        expect(envois).toHaveLength(2);
    });
});

describe('les parcours : la page inventée dit lequel', () => {
    it('lancé, puis terminé : une page et un geste chaque fois, à la même adresse', () => {
        const { M, envois } = charger();
        expect(M.mesurerParcours('lire-ta-classe', 'lance')).toBe(true);
        expect(M.mesurerParcours('lire-ta-classe', 'termine')).toBe(true);
        expect(envois.map((e) => [e.corps.name, e.corps.url])).toEqual([
            ['pageview', 'https://app.luciole.education/parcours/lire-ta-classe/lance'], ['Parcours lancé', 'https://app.luciole.education/parcours/lire-ta-classe/lance'],
            ['pageview', 'https://app.luciole.education/parcours/lire-ta-classe/termine'], ['Parcours terminé', 'https://app.luciole.education/parcours/lire-ta-classe/termine']]);
    });

    it('un parcours ou un moment hors liste ne part pas', () => {
        const { M, envois } = charger();
        expect(M.mesurerParcours('inconnu', 'lance')).toBe(false);
        expect(M.mesurerParcours('classe', 'en-cours')).toBe(false);
        expect(M.mesurerParcours('../etendue/accueil', 'lance')).toBe(false);
        expect(M.mesurerParcours('', 'termine')).toBe(false);
        expect(envois).toEqual([]);
    });
});
