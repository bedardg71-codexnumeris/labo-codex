/**
 * #1078 (lot B de janvier, 28 déc. 2026) — deux phrases qui manquaient.
 *   · L'Aide (« Personnaliser les préférences ») ne décrivait pas « Masquer les notes par travail ».
 *   · La fenêtre « Soutenir Luciole » ne disait pas que l'abonnement gratuit et l'abonnement de soutien sont deux
 *     niveaux du même abonnement au blogue (le commentaire du code le disait depuis le 10 sept. 2026, pas l'écran).
 *
 *   cd tests && npx vitest run unit/sentinelle-lot-b-janvier-1078.test.js
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { tranche } from './_helpers/tranche.js';

const lire = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf-8');
const net = (t) => t.replace(/&nbsp;/g, ' ').replace(/\u00a0/g, ' ');

describe('#1078 — l\'Aide décrit « Masquer les notes par travail »', () => {
    const html = lire('index.html');
    const aide = net(tranche(html, 'id="accordeon-aide-preferences"', '</div>\n                    </div>', { longueurMin: 400 }));
    it('la case est nommée comme à l\'écran, là où elle se trouve', () => {
        const libelle = /<span class="u-texte-gras">(Masquer les notes par travail[^<]*)<\/span>/.exec(html)[1];
        expect(aide).toContain('« ' + libelle + ' »');
        expect(aide.indexOf('Suivi › Dépistage')).toBeLessThan(aide.indexOf(libelle));
    });
    it('elle dit ce qui est remplacé, et que rien n\'est recalculé', () => {
        expect(aide).toContain('repère « note différée »');
        expect(aide).toContain('aucun calcul ne change');
    });
});

describe('#1078 — la fenêtre de soutien dit que les deux abonnements sont deux niveaux du même', () => {
    const js = lire('js/modal-soutien.js');
    it('la phrase est à l\'écran, sous « Avec tes moyens », avant les liens', () => {
        const bloc = tranche(js, '<h4 class="soutien-bloc-titre">Avec tes moyens</h4>', '</section>', { longueurMin: 200 });
        const phrase = 'L\'abonnement gratuit et l\'abonnement de soutien sont deux niveaux du même abonnement au blogue Codex Numeris.';
        expect(bloc).toContain(phrase);
        expect(bloc.indexOf(phrase)).toBeLessThan(bloc.indexOf('<ul class="soutien-liste">'));
    });
    it('sa classe a une règle', () => {
        expect(lire('styles.css')).toMatch(/\.soutien-precision\s*\{/);
    });
});
