import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — #1152, lot 2b de la refonte de l'Aide (27 oct. 2026) : la Conception dit l'écran d'aujourd'hui, en
// moins de mots.
// Audit : plans de travail/audit-aide-2026-10-24/AUDIT-AIDE-2026-10-24.md ; remesure du 27 oct.
// (REMESURE-2026-10-27.md) ; consigne CONSIGNE-LOT-2026-10-27-aide-lot-2b-conception.md (§2, §4).
//
// Ce que le banc confronte, calculé des deux côtés :
//   · les entrées de la Conception ⟷ la décision (§2), dans l'ordre ; `idme`, absorbée par `solo`, absente ;
//   · le texte visible de la Conception ⟷ les mots de l'ancien écran ou du jargon ;
//   · chaque libellé cité entre « » dans les entrées des productions, des grilles, des échelles et des cartouches ⟷
//     l'écran, LU dans index.html (hors de l'Aide) et dans js/ — jamais recopié ici ;
//   · le tableau de l'« Échelle de départ (IDME) » ⟷ l'échelle que sème js/echelles.js ;
//   · la règle d'une copie déjà évaluée ⟷ la phrase de l'étape « Note calculée » (js/grilles.js), une seule règle.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
const html = lire('index.html');
const doc = new JSDOM(html).window.document;

const net = (s) => String(s).replace(/[’‘]/g, '\'').replace(/\s+/g, ' ').trim();
const aide = doc.getElementById('section-aide');
const conception = doc.getElementById('aide-conception');
const entree = (id) => doc.getElementById(`accordeon-aide-${id}`);
const texteDe = (id) => net(entree(id).textContent);

// Côté écran : la page sans la section Aide (texte rendu, entités décodées) et le code de js/ (apostrophes échappées
// ramenées), d'où l'on cherche chaque libellé.
const pageHorsAide = (() => {
    const d = new JSDOM(html).window.document;
    d.getElementById('section-aide').remove();
    return net(d.body.textContent);
})();
const fichiersJs = (d) => readdirSync(path.join(racine, d)).flatMap((n) => {
    const r = path.join(d, n);
    return statSync(path.join(racine, r)).isDirectory() ? fichiersJs(r) : (r.endsWith('.js') ? [r] : []);
});
const codeJs = net(fichiersJs('js').map((f) => lire(f)).join('\n').replace(/\\'/g, '\'').replace(/&nbsp;/g, ' ').replace(/\\u00a0/g, ' '));

// ↻ #1152, lot 4 (29 oct. 2026) : `construction-note`, neuve, après `pratique` (consigne CONSIGNE-LOT-2026-10-28-aide-lot-4-les-trous.md, §1, trou 2).
// ↻ 1.291, lot C (24 déc. 2026) : `materiel-ia`, neuve, après `construction-note`.
const CONCEPTION = ['pratique', 'construction-note', 'materiel-ia', 'creer-productions', 'lecons', 'creer-grilles', 'apporter-grille', 'bareme',
    'sous-criteres', 'creer-echelles', 'solo', 'creer-cartouches'];

describe('#1152 lot 2b · la Conception', () => {
    it('la Conception a les entrées de la décision (§2), dans cet ordre ; `idme` n\'existe plus nulle part', () => {
        expect([...conception.querySelectorAll(':scope > .carte.accordeon')].map((c) => c.id.replace('accordeon-aide-', ''))).toEqual(CONCEPTION);
        expect(html).not.toContain('id="accordeon-aide-idme"');
        expect(net(entree('solo').querySelector('h3').textContent).replace(/^▼ /, '')).toBe('SOLO et l\'échelle de départ (IDME)');
    });

    it('aucune entrée de la Conception ne parle de l\'ancien écran ni en jargon', () => {
        const interdits = /sidebar|barre latérale|layout|dropdown|workflow|aperçu aléatoire/i;
        const fautives = CONCEPTION.map((id) => [id, texteDe(id)])
            .filter(([, t]) => interdits.test(t))
            .map(([id, t]) => `${id} : ${t.match(interdits)[0]}`);
        expect(fautives).toEqual([]);
    });

    it('chaque libellé cité entre « » (productions, grilles, échelles, cartouches) existe à l\'écran, hors de l\'Aide', () => {
        // Un renvoi à une autre entrée de l'Aide (« La bibliothèque ») n'est pas un libellé d'écran : les titres des
        // entrées sont lus dans la page, pas listés ici.
        const titresAide = new Set([...aide.querySelectorAll('.carte.accordeon h3')].map((h) => net(h.textContent).replace(/^▼ /, '')));
        const absents = [];
        let cites = 0;
        // ↻ Retouche du 27 oct. (VERDICT-RELECTURE-2026-10-27-aide-lot-2b.md, § 1.1) : les « À régler » de `pratique` ne
        // nomment que ce qu'un champ règle ; leurs libellés passent au même contrôle.
        for (const id of ['pratique', 'creer-productions', 'creer-grilles', 'creer-echelles', 'creer-cartouches']) {
            for (const m of texteDe(id).matchAll(/« ([^»]+?) »/g)) {
                const libelle = m[1];
                if (titresAide.has(libelle)) continue;
                cites++;
                if (!pageHorsAide.includes(libelle) && !codeJs.includes(libelle)) absents.push(`${id} : ${libelle}`);
            }
        }
        expect(cites).toBeGreaterThan(20);
        expect(absents).toEqual([]);
    });
});

describe('#1152 lot 2b · ce que les entrées affirment, lu dans le code', () => {
    it('solo : le tableau de l\'« Échelle de départ (IDME) » est l\'échelle que sème js/echelles.js', () => {
        const echelles = lire('js', 'echelles.js');
        expect(echelles).toContain('nom: \'Échelle de départ (IDME)\'');
        // ↻ Retouche (§ 4.3-4.4 du verdict) : le niveau « PS – Préstructurel » en tête ; le code se lit tel quel (1 à 3 caractères).
        // ↻ 22 nov. 2026 : « 0 – Aucun » en tête, le non recevable (aucun palier SOLO, aucune plage : « — ») ; en face, le
        // texte B2, validé par Grégoire, mot pour mot. « I » commence à 0 %.
        const source = tranche(echelles, 'const niveauxDefaut = [', '];');
        const zero = source.match(/code: '0',\s*nom: '([^']+)',\s*min: ([\d.]+),\s*max: ([\d.]+),\s*valeurCalcul: ([\d.]+)/);
        expect(zero, 'le « 0 » en tête de niveauxDefaut').not.toBeNull();
        // ↻ 22 nov. 2026, 15 h (3.1) : la colonne « Palier SOLO » dit la DESCRIPTION de chaque niveau semé (« I » :
        // « Préstructurel, unistructurel » ; D, M, E : leur palier), lue à la source.
        const niveaux = [...source.matchAll(/code: '([A-Z]{1,3})',\s*nom: '([^']+)',[\s\S]*?description: '([^']+)',\s*niveauSOLO: '([a-z_]+)',\s*min: ([\d.]+),\s*max: ([\d.]+),\s*valeurCalcul: ([\d.]+)/g)]
            .map((m) => ({ code: m[1], nom: m[2], description: m[3], solo: m[4], min: Number(m[5]), max: Number(m[6]), valeur: Number(m[7]) }));
        expect(niveaux.map((n) => n.code)).toEqual(['I', 'D', 'M', 'E']);
        const fr = (n) => String(n).replace('.', ',');
        const SOLO = { prestructurel: 'Préstructurel', unistructurel: 'Unistructurel', multistructurel: 'Multistructurel', relationnel: 'Relationnel', abstrait_etendu: 'Abstrait étendu' };
        const attendu = [[`0 – ${zero[1]}`, 'Il n\'y a rien à juger pour ce critère. Un travail non recevable se marque dans « Intégrité académique ».', '—', fr(zero[4])]]
            .concat(niveaux.map((n, i) => [
                `${n.code} – ${n.nom}`,
                n.description,
                n.max === 100 ? `${fr(n.min)} % et plus` : `${fr(n.min)} à ${fr(n.max)} %`,
                fr(n.valeur)
            ]));
        const tableaux = entree('solo').querySelectorAll('table');
        expect(tableaux).toHaveLength(2);
        const lu = [...tableaux[1].querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map((td) => net(td.textContent)));
        expect(lu).toEqual(attendu);
    });

    it('pratique : plus de « travail non remis » ni d\'« occasions de reprise », qu\'aucun champ ne règle (verdict, § 1.1)', () => {
        const t = texteDe('pratique');
        expect(t).not.toMatch(/travail non remis|occasions de reprise/);
        expect(t).toContain('est fixe : aucun champ ne la règle');
    });

    it('solo : chaque niveau SOLO porte son icône, dans les deux tableaux ; décorative, le nom la suit (verdict, § 4.2)', () => {
        const ICONES = { Préstructurel: 'solo-pre-couleur.svg', Unistructurel: 'solo-uni-couleur.svg', Multistructurel: 'solo-multi-couleur.svg',
            Relationnel: 'solo-relationnel-couleur.svg', 'Abstrait étendu': 'solo-etendu-couleur.svg' };
        const tableaux = [...entree('solo').querySelectorAll('table')];
        // ↻ 22 nov. 2026 (B2) : la rangée « 0 – Aucun » du second tableau n'a pas de palier SOLO ni d'icône : en face, ce qu'il
        // veut dire. Le premier tableau (les paliers eux-mêmes) garde ses cinq rangées, Préstructurel compris.
        const rangeeZero = tableaux[1].querySelector('tbody tr td:nth-child(2)');
        expect(net(rangeeZero.textContent)).toBe('Il n\'y a rien à juger pour ce critère. Un travail non recevable se marque dans « Intégrité académique ».');
        expect(rangeeZero.querySelector('img'), 'aucune icône SOLO en face de « 0 – Aucun »').toBeNull();
        const cellules = [...tableaux[0].querySelectorAll('tbody tr td:first-child'), ...[...tableaux[1].querySelectorAll('tbody tr td:nth-child(2)')].slice(1)];
        expect(cellules).toHaveLength(9);   // ↻ § 4.3-4.4 : Préstructurel dans les deux tableaux ; ↻ 22 nov. : dans le premier seulement
        for (const td of cellules) {
            // ↻ 22 nov. 2026, 15 h (3.1) : la rangée « I » dit « Préstructurel, unistructurel » ; son icône reste celle de son
            // palier, unistructurel (son `niveauSOLO`).
            const nom = net(td.textContent) === 'Préstructurel, unistructurel' ? 'Unistructurel' : net(td.textContent);
            const img = td.querySelector('img.aide-icone-solo');
            expect(img, nom).toBeTruthy();
            expect(img.getAttribute('src'), nom).toBe(`icons/${ICONES[nom]}`);
            expect(img.getAttribute('alt'), nom).toBe('');
            expect(td.firstChild, nom + ' : l’icône vient avant le nom').toBe(img);   // le premier NŒUD, texte compris
            expect(statSync(path.join(racine, 'icons', ICONES[nom])).size, nom).toBeGreaterThan(0);
        }
        expect(lire('styles.css')).toMatch(/\.aide-icone-solo \{[^}]*height: 1\.1em;[^}]*width: auto;/);
    });

    it('sous-criteres : la règle d\'une copie déjà évaluée est la phrase de l\'étape « Note calculée », mot pour mot', () => {
        const ecran = lire('js', 'grilles.js').match(/<p class="calc-legende">(Une production déjà évaluée garde sa note\.[^<]+)<\/p>/);
        expect(ecran).toBeTruthy();
        expect(net(entree('sous-criteres').querySelector('.alerte-attention').textContent)).toContain(net(ecran[1]));
    });

    it('sous-criteres : les gestes de l\'atelier cités existent dans son code', () => {
        const t = texteDe('sous-criteres');
        const gestes = ['Note calculée', 'Cas d\'interprétation', 'Retoucher ce calcul', 'Composer ton propre calcul',
            'Ce calcul sert', 'Quand une donnée de la production vaut 0', 'Le calcul, en blocs', 'Fixer une limite',
            'Retirer la limite', '+ Ajouter une table de cas', 'Simulation de ce que l\'étudiant·e lirait'];
        for (const g of gestes) {
            expect(t, g).toContain(`« ${g} »`);
            expect(codeJs, g).toContain(g);
        }
    });

    it('creer-grilles : le sous-critère s\'y définit (D5 de l\'audit), et le total dit ses trois couleurs, comme le code', () => {
        const t = texteDe('creer-grilles');
        expect(t).toContain('« + Ajouter un sous-critère » en ajoute un : un élément observable du critère');
        const regle = lire('js', 'grilles.js').match(/La couleur du total : (orange sous 100 %, rouge au-dessus, vert à 100 %)/);
        expect(regle).toBeTruthy();
        expect(t).toContain(regle[1]);
    });

    it('apporter-grille : le retour à l\'étiquetage est décrit sans citer son bouton, posé à côté de « Coller une autre grille »', () => {
        const materiel = lire('js', 'materiel.js');
        expect(materiel).toContain('e(\'Coller une autre grille\')');
        // Le bouton a reçu son nom le 28 oct. (texte n° 12 de plans de travail/TEXTES-2026-10-28-textes-d-ecran.md,
        // #1152 lot 5) : l'entrée le cite désormais.
        expect(texteDe('apporter-grille')).toContain('« Revenir à mon étiquetage », à côté de « Coller une autre grille », te ramène à ton étiquetage');
        expect(texteDe('apporter-grille')).toContain('« Ajouter ces codes »');
        expect(lire('js', 'materiel-dissection.js')).toContain('bouton: \'Ajouter ces codes\'');
    });
});
