import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FICHIERS_RACINE, DOSSIERS, LOGO } from '../../scripts/construire-publication.mjs';

// SENTINELLE #799 (1.294, 23 déc. 2026) — LA PAGE D'UNE MAUVAISE ADRESSE, EN FRANÇAIS.
//
// Netlify sert `404.html`, statut 404, pour tout chemin absent de la publication ; sans ce fichier, c'est sa page
// à lui qui sort, en anglais (« Page not found »). Ce banc garde ce qui ferait retomber le défaut sans bruit :
//   1. la page sort de la liste blanche (sinon elle n'est jamais publiée) ;
//   2. ses chemins sont ABSOLUS et pointent sur du publié (elle répond aussi à /a/b/c, où un chemin relatif casse) ;
//   3. elle ne charge aucun script, et rien dans l'application ne la nomme (un service worker qui la garderait en
//      réserve la servirait à la place de l'application, ou masquerait une vraie adresse absente) ;
//   4. aucune règle de Netlify ne répond à sa place à toutes les adresses ;
//   5. son texte est celui que Grégoire a validé le 23 déc. 2026.
// Le navigateur lui-même (statut, police, bouton) : tests/integration/page-mauvaise-adresse-799.spec.js.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
const PAGE = lire('404.html');
const sansCommentairesHtml = (html) => html.replace(/<!--[\s\S]*?-->/g, '');
const VISIBLE = sansCommentairesHtml(PAGE);

function estPublie(chemin) {
    const [tete, ...reste] = chemin.split('/');
    if (reste.length === 0) return FICHIERS_RACINE.includes(tete);
    if (tete === LOGO.dossier) return reste.length === 1 && LOGO.motif.test(reste[0]) && existsSync(path.join(racine, chemin));
    return DOSSIERS.includes(tete) && existsSync(path.join(racine, chemin));
}

describe('#799 — la page est publiée', () => {
    it('404.html est dans la liste blanche de la publication', () => {
        expect(FICHIERS_RACINE).toContain('404.html');
    });
});

describe('#799 — elle tient à une adresse profonde', () => {
    const refs = [
        ...[...VISIBLE.matchAll(/\b(?:src|href)="([^"]+)"/g)].map((m) => m[1]),
        ...[...VISIBLE.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)].map((m) => m[1]),
    ];

    it('trouve bien ses références (sinon le banc ne prouve rien)', () => {
        expect(refs.length).toBeGreaterThanOrEqual(6);
        expect(refs).toContain('/');
    });

    it('chaque chemin est absolu', () => {
        expect(refs.filter((r) => !r.startsWith('/') || r.startsWith('//'))).toEqual([]);
    });

    it('chaque fichier nommé existe dans la publication', () => {
        const fichiers = refs.filter((r) => r !== '/').map((r) => decodeURI(r.slice(1).split(/[?#]/)[0]));
        expect(fichiers.length).toBeGreaterThanOrEqual(5);
        expect(fichiers.filter((f) => !estPublie(f))).toEqual([]);
    });

    it('le bouton mène à la racine, pas à un fichier relatif', () => {
        expect(VISIBLE).toMatch(/<a class="bouton" href="\/">Ouvrir Luciole<\/a>/);
    });
});

describe('#799 — elle n\'est pas une page de l\'application', () => {
    it('aucun script, aucun gestionnaire en ligne, aucune redirection automatique', () => {
        expect(VISIBLE).not.toMatch(/<script\b/i);
        expect(VISIBLE).not.toMatch(/\son[a-z]+\s*=/i);
        expect(VISIBLE).not.toMatch(/http-equiv="refresh"/i);
        expect(VISIBLE).toContain("script-src 'none';");
    });

    it('aucun script de l\'application ne la nomme (ni réserve d\'un service worker, ni lien)', () => {
        const coupables = [];
        const visiter = (dossier) => {
            for (const nom of readdirSync(path.join(racine, dossier), { withFileTypes: true })) {
                const relatif = `${dossier}/${nom.name}`;
                if (nom.isDirectory()) visiter(relatif);
                else if (/\.m?js$/.test(nom.name) && /404\.html/.test(lire(relatif))) coupables.push(relatif);
            }
        };
        visiter('js');
        for (const f of readdirSync(racine)) {
            if (/\.m?js$/.test(f) && /404\.html/.test(lire(f))) coupables.push(f);
        }
        expect(coupables).toEqual([]);
        expect(lire('index.html')).not.toMatch(/404\.html/);
    });
});

describe('#799 — Netlify la laisse répondre', () => {
    const toml = lire('netlify.toml');
    const redirections = toml.split(/^\[\[redirects\]\]$/m).slice(1).map((bloc) => bloc.split(/^\[/m)[0])
        .map((bloc) => bloc.split('\n').filter((l) => !/^\s*#/.test(l)).join('\n'));

    it('lit bien les redirections (sinon le banc ne prouve rien)', () => {
        expect(redirections.length).toBeGreaterThanOrEqual(3);
    });

    it('aucune règle ne répond à toutes les adresses de l\'application', () => {
        // Un « /* vers /index.html » (repli d'application à page unique) servirait l'application, statut 200, à
        // n'importe quelle adresse : la page 404 ne sortirait plus jamais. Les redirections d'HÔTE (https://…) restent.
        const attrapeTout = redirections.filter((b) => /^\s*from\s*=\s*"\/\*"/m.test(b));
        expect(attrapeTout).toEqual([]);
    });
});

describe('#799 — le texte validé par Grégoire (23 déc. 2026)', () => {
    const texte = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
    const corps = texte(VISIBLE.split('<body>')[1]);

    it('titre, phrase et bouton, mot pour mot', () => {
        expect(corps).toBe("Cette page n'existe pas "
            + "L'adresse est inexacte ou la page a été déplacée. Tes données ne sont pas touchées : "
            + "elles sont enregistrées dans ton navigateur, pas dans cette page. "
            + 'Ouvrir Luciole');
        expect(VISIBLE).toContain("<title>Cette page n'existe pas</title>");
        expect(VISIBLE).toContain('<html lang="fr-CA">');
    });
});
