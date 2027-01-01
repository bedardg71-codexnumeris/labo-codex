import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// Le dixième parcours, « Choisir ta pratique de notation » (js/parcours-pratique.js, 30 déc. 2026) : ses règles d'écriture,
// sa place au panneau, ses citations, et la fiche d'aide « Mettre tes données à l'abri ». Ce qui se joue : le banc du même nom, au navigateur.
const RACINE = path.resolve(import.meta.dirname, '..', '..');
const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');

const charger = () => {
    let def = null;
    const w = { Assistance: { enregistrer: (d) => { def = d; } }, ParcoursEvaluer: { gestesDePratique: {} } };
    new Function('window', 'document', lire('js/parcours-pratique.js'))(w, {});
    return { def, P: w.ParcoursPratique };
};
const { def, P } = charger();
const phrases = (x) => (typeof x === 'string' ? [x] : typeof x === 'function' ? [x('Hybride')] : x && typeof x === 'object' ? Object.values(x).flatMap(phrases) : []);
const textes = [P.titre, P.ligne, P.objectif, P.objectifAtteint, P.refusSansClasse, ...phrases(P.textes), ...phrases(P.nous)].filter((t) => t !== 'n' && t !== 'c');
const html = lire('index.html');
const fiche = /id="accordeon-aide-donnees-abri">([\s\S]*?)<!-- Carte:/.exec(html)[1].replace(/&nbsp;/g, '\u00a0').replace(/<[^>]+>/g, ' ');

describe('« Choisir ta pratique de notation » au panneau', () => {
    it('le dernier du panneau (son ordre : 10 ; 1.320 : aucune suite nommée), deux temps, ouvert, compté', () => {
        expect([def.id, def.rang, def.suite, def.prealable]).toEqual(['pratique', 10, undefined, 'classe']);
        expect([def.totalModele, def.total]).toEqual([P.etapesModele.length, P.etapes.length]);
        expect(lire('js/mesure-usage.js')).toMatch(/const PARCOURS = [^;]*'pratique'/);
        expect(html.indexOf('js/parcours-evaluer.js')).toBeLessThan(html.indexOf('js/parcours-pratique.js'));
    });
});

describe('Les textes suivent les règles d\'écriture de Grégoire', () => {
    it('le relevé lit bien les textes', () => { expect(textes.length).toBeGreaterThan(50); expect(fiche).toContain('Range-le'); });
    it.each([
        ['tiret cadratin', /—/], ['virgule devant « et »', /, et\b/], ['emoji', /\p{Extended_Pictographic}/u], ['guillemets droits', /"/],
        ['un « commun » ou une communauté', /commun[s ]|communauté/i], ['« copie » pour une production', /\bcopies? (de|des) (tes|l')étudiant/i],
        ['« sommative traditionnelle »', /traditionnel/i], ['« seul » à le faire', /Luciole est (le|la) seule?/i], ['espace sécable devant %', /\d %/], ['vouvoiement', /\b(vous|votre|vos)\b/i]
    ])('aucun : %s', (_n, re) => {
        expect(textes.filter((t) => re.test(t))).toEqual([]);
        // La fiche nomme une fiche voisine, dont le titre porte son tiret.
        expect(fiche.replace('Le Codex — Espace de travail portable', '')).not.toMatch(re);
    });
    it('les deux citations du Conseil sont celles du guide de la cumulative, mot pour mot, avec leur page', () => {
        const guide = lire('js/guides-pedagogiques.js');
        const bulle = P.textes[5].lignes.map((l) => l[1]).join(' ');
        for (const c of ["prudent de fonder le jugement évaluatif sur plusieurs traces d'apprentissage", 'en cumulant les étapes au bulletin […], on garde aussi la trace des premières erreurs dans le résultat final']) {
            expect(bulle).toContain(c); expect(guide).toContain(c);
        }
        expect(bulle).toContain('2018, p. 10');
    });
});
