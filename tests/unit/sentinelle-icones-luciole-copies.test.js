import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// SENTINELLE — les icônes de Luciole (dessins arrêtés avec Grégoire le 11 déc. 2026,
// intégrés le 12 déc. ; processus et echelle ajoutés le 12 déc. pour l'accueil de
// l'orthopédagogie, décision 3.1). Trois gardes :
// 16 déc. 2026 : cinq dessins s'ajoutent pour remplacer des emoji (document, image, cible,
// lecture, pause), validés par Grégoire le 16 déc. à 9 h 57.
//   1. les 68 fichiers de icons/luciole/ suivent les normes arrêtées : grille 24 × 24,
//      trait de 2, bouts et angles arrondis, aucune couleur dans le fichier (currentColor) ;
//   2. chaque copie base64 d'un masque (accueil, en-tête, aide) est le fichier source à
//      l'octet près : une copie retouchée à la main dériverait sans que rien ne le dise ;
//   3. aucun chemin vers icons/ cité par l'application ne mène à un fichier absent
//      (une icône rangée dans icons/inutilisees/ alors qu'elle sert encore).
// La sentinelle voisine (sentinelle-icones-suivies-git) ne voit que les <img src="icons/…">
// de index.html et js/*.js : ni les masques url(…) de styles.css, ni ICONS_DIR + '…'.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const dossierLuciole = path.join(racine, 'icons', 'luciole');

const lire = (rel) => readFileSync(path.join(racine, rel), 'utf8');

function fichiersJs(dossier) {
    const rendu = [];
    for (const entree of readdirSync(path.join(racine, dossier), { withFileTypes: true })) {
        const rel = dossier + '/' + entree.name;
        if (entree.isDirectory()) rendu.push(...fichiersJs(rel));
        else if (entree.name.endsWith('.js')) rendu.push(rel);
    }
    return rendu;
}

const CSS = ['styles.css', ...readdirSync(path.join(racine, 'css')).filter((n) => n.endsWith('.css')).map((n) => 'css/' + n)];
const SOURCES_APPLI = ['index.html', 'design-system.html', ...CSS, ...fichiersJs('js')];

/** Les deux déclarations (-webkit-mask-image puis mask-image) du bloc d'un sélecteur, décodées. */
function copiesDuBloc(contenu, selecteur) {
    const i = contenu.indexOf(selecteur);
    if (i < 0) return null;
    const fin = contenu.indexOf('}', i);
    const bloc = contenu.slice(i, fin);
    return [...bloc.matchAll(/data:image\/svg\+xml;base64,([A-Za-z0-9+/=]+)/g)]
        .map((m) => Buffer.from(m[1], 'base64').toString('utf8'));
}

// sélecteur → fichier de icons/luciole/, par fichier hôte
const COPIES = {
    'index.html': {
        '.ico-acc-planifier ': 'planifier', '.ico-acc-groupe ': 'groupe', '.ico-acc-presences ': 'presences',
        '.ico-acc-pratique ': 'pratique', '.ico-acc-resultats ': 'resultats', '.ico-acc-importer ': 'importer',
        '.ico-acc-annoter ': 'annoter', '.ico-acc-observer ': 'observer', '.ico-acc-profil ': 'profil',
        '.ico-acc-interventions ': 'interventions', '.ico-acc-rencontres ': 'rencontres',
        '.ico-acc-processus ': 'processus', '.ico-acc-echelle ': 'echelle',
        '.ico-acc-image ': 'image'   // 21 déc. 2026 : la carte « Captation » de l'accueil
    },
    'styles.css': {
        '\n.ico-bug {': 'signaler', '\n.ico-coeur {': 'soutenir', '\n.ico-mask-anon {': 'confidentialite',
        '\n.ico-theme {': 'theme', '\n.ico-assistance {': 'assistance', '\n.ico-aide-cercle {': 'aide',
        '\n.ico-tune {': 'reglages', '\n.ico-demo {': 'demo', '\n.ico-menu {': 'menu'
    },
    'css/accompagnement.css': { '\n.icone-info-aide {': 'information' }
};

describe('icônes de Luciole — normes, copies base64, chemins', () => {
    const fichiers = readdirSync(dossierLuciole).filter((n) => n.endsWith('.svg')).sort();

    it('les 68 dessins sont rangés dans icons/luciole/', () => {
        expect(fichiers.length).toBe(68);
    });

    it('chaque dessin suit les normes : 24 × 24, trait de 2, arrondi, currentColor seulement, un titre', () => {
        const ecarts = [];
        for (const nom of fichiers) {
            const svg = readFileSync(path.join(dossierLuciole, nom), 'utf8');
            const racineSvg = svg.slice(0, svg.indexOf('>') + 1);
            for (const attendu of ['viewBox="0 0 24 24"', 'fill="none"', 'stroke="currentColor"', 'stroke-width="2"',
                'stroke-linecap="round"', 'stroke-linejoin="round"']) {
                if (!racineSvg.includes(attendu)) ecarts.push(`${nom} : ${attendu} absent de <svg>`);
            }
            // aucune couleur : toute valeur de fill/stroke est none ou currentColor
            for (const m of svg.matchAll(/\b(fill|stroke)="([^"]*)"/g)) {
                if (m[2] !== 'none' && m[2] !== 'currentColor') ecarts.push(`${nom} : ${m[1]}="${m[2]}"`);
            }
            if (/#[0-9a-f]{3,8}\b|rgb\(|style=/i.test(svg)) ecarts.push(`${nom} : couleur ou style en dur`);
            if (!/<title>[^<]+<\/title>/.test(svg)) ecarts.push(`${nom} : pas de <title>`);
        }
        expect(ecarts).toEqual([]);
    });

    for (const [hote, table] of Object.entries(COPIES)) {
        it(`${hote} : chaque copie base64 est le fichier source à l'octet près`, () => {
            const contenu = lire(hote);
            const ecarts = [];
            for (const [selecteur, nom] of Object.entries(table)) {
                const source = readFileSync(path.join(dossierLuciole, nom + '.svg'), 'utf8');
                const copies = copiesDuBloc(contenu, selecteur);
                if (!copies) { ecarts.push(`${selecteur.trim()} : sélecteur introuvable`); continue; }
                if (copies.length !== 2) ecarts.push(`${selecteur.trim()} : ${copies.length} copie(s) au lieu de 2`);
                copies.forEach((c, k) => { if (c !== source) ecarts.push(`${selecteur.trim()} : copie ${k + 1} ≠ icons/luciole/${nom}.svg`); });
            }
            expect(ecarts).toEqual([]);
        });
    }

    it('toute classe ico-acc-* citée dans js/ a sa copie vérifiée dans index.html', () => {
        // Une classe sans masque rend une case vide, sans erreur nulle part (accueil de l'orthopédagogie).
        const verifiees = new Set(Object.keys(COPIES['index.html']).map((s) => s.trim().slice(1)));
        const orphelines = [];
        for (const rel of fichiersJs('js')) {
            for (const m of lire(rel).matchAll(/\bico-acc-[a-z]+\b/g)) {
                if (!verifiees.has(m[0])) orphelines.push(`${rel} → ${m[0]}`);
            }
        }
        expect(orphelines).toEqual([]);
    });

    it('aucun chemin icons/… cité par l’application ne mène à un fichier absent', () => {
        const absents = [];
        for (const rel of SOURCES_APPLI) {
            const contenu = lire(rel);
            // icons/x.svg, icons/luciole/x.svg (src, url(), chaînes) ; ICONS_DIR + 'luciole/x.svg'
            const chemins = [
                ...[...contenu.matchAll(/(?<![\w./-])icons\/([\w./-]+\.(?:svg|png))/g)].map((m) => m[1]),
                ...[...contenu.matchAll(/'(luciole\/[\w-]+\.svg)/g)].map((m) => m[1])
            ];
            for (const c of new Set(chemins)) {
                if (!existsSync(path.join(racine, 'icons', c))) absents.push(`${rel} → icons/${c}`);
            }
        }
        expect(absents).toEqual([]);
    });

    it('l’application ne cite aucun fichier rangé dans icons/inutilisees/', () => {
        const ranges = readdirSync(path.join(racine, 'icons', 'inutilisees'));
        const cites = [];
        for (const rel of SOURCES_APPLI) {
            const contenu = lire(rel);
            for (const nom of ranges) {
                if (contenu.includes('icons/' + nom) || contenu.includes("'" + nom + "'")) cites.push(`${rel} → ${nom}`);
            }
        }
        expect(cites).toEqual([]);
    });
});
