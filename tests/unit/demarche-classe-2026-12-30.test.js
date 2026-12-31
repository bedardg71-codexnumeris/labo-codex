import { it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// « METTRE TA CLASSE EN PLACE » (30 déc. 2026, js/demarche-classe.js) : les fonctions pures.
// L'interface a son banc Playwright (integration/demarche-classe-2026-12-30.spec.js).

const fenetre = { addEventListener() {} };
const document = { readyState: 'complete', getElementById: () => null };
for (const f of ['js/demarche-cadre.js', 'js/demarche-classe.js']) chargerScript(f, { echapperHtml: String, document }, fenetre);
const { defaut, lesSeances } = fenetre.DemarcheClasse.pur;
const s = (o) => ({ jour: 'Lundi', heureDebut: '08:00', heureFin: '10:00', nombrePeriodes: 2, local: '', ...o });

it.each([
    ['complet', [s()], null],
    ['sans début', [s(), s({ heureDebut: '' })], { rang: 2, cause: 'incomplete' }],
    ['sans périodes : jamais déduites en silence', [s({ nombrePeriodes: 0 })], { rang: 1, cause: 'incomplete' }],
    ['fin avant le début', [s({ heureFin: '07:00' })], { rang: 1, cause: 'ordre' }],
    ['deux fois le même moment', [s(), s()], { rang: 2, cause: 'doublon' }],
    ['même jour, deux heures', [s(), s({ heureDebut: '13:00', heureFin: '15:00' })], null]
])('l’horaire %s', (_, seances, attendu) => expect(defaut(seances)).toEqual(attendu));

it('une date verrouillée qui n’est pas une séance du groupe ne compte pas', () => {
    expect(lesSeances({ '2026-09-02': [{}], '2026-08-31': [{}], '2026-09-01': [] }, ['2026-08-31', '2026-01-20', '2026-09-01']))
        .toEqual({ dates: ['2026-08-31', '2026-09-02'], verrouillees: ['2026-08-31'] });
    expect(lesSeances(null, null)).toEqual({ dates: [], verrouillees: [] });
});
