import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// SENTINELLE #1362 — LA DESCRIPTION D'UN NIVEAU SE LIT ET SE CORRIGE DANS LE FORMULAIRE.
//
// VÉCU par Grégoire le 21 déc. 2026 : une échelle importée (écrite avec le skill
// « construire-echelle-de-performance ») gardait la description de ses niveaux, que
// le PDF de l'élève imprime, mais aucun des deux éditeurs de Conception › Échelles
// ne la montrait : impossible de la relire ou de la corriger.
//
// ⮕ CE QUE CE BANC PROUVE, EN EXÉCUTANT LE VRAI `echelles.js` :
//   · les DEUX éditeurs (échelle enregistrée, échelle neuve) rendent un champ
//     « Description du niveau » par niveau, rempli, échappé, borné à 500 ;
//   · le champ écrit par le handler de son éditeur, dans le bon niveau ;
//   · le texte est rogné à 500 caractères ; effacé, il s'écrit vide ;
//   · modifier un AUTRE champ du niveau ne touche pas à sa description.
//
// Montage repris du banc #555 (e).

/** Le VRAI `ordonnerNiveauxParPlage` (#575) et le VRAI `zoneDuCodeDansNiveaux` (#555 lot 2 (b)). */
function vraisLecteurs() {
    const w = chargerScript('js/profil-etudiant-calculs.js', {
        db: { getSync: (k, d) => (d !== undefined ? d : null), get: async () => null, set: async () => {}, setSync: () => {} },
        cle: (k) => 'test_' + k,
        obtenirDonneesSelonMode: () => [],
        obtenirPreference: () => null, obtenirSeuil: () => null,
        obtenirPratiqueParId: () => null, obtenirTypePratiqueActive: () => 'standards'
    });
    return { ordonnerNiveauxParPlage: w.ordonnerNiveauxParPlage, zoneDuCodeDansNiveaux: w.zoneDuCodeDansNiveaux };
}

const NIVEAUX = () => [
    { code: 'Y', nom: 'Consolidé', min: 70, max: 89, valeurCalcul: 80, couleur: '#333333', description: 'Tu relies <tes> idées entre elles.' },
    { code: 'W', nom: 'Amorce',    min: 0,  max: 49, valeurCalcul: 30, couleur: '#111111' },
    { code: 'Z', nom: 'Transféré', min: 90, max: 100, valeurCalcul: 95, couleur: '#444444' },
    { code: 'X', nom: 'En chemin', min: 50, max: 69, valeurCalcul: 60, couleur: '#222222' }
];

const ECHELLE_IMPORTEE = () => ({ id: 'ECH_IMPORTEE', nom: 'Échelle importée', niveaux: NIVEAUX() });

function monter() {
    const store = { 'a2026_echellesTemplates': [ECHELLE_IMPORTEE()] };
    // Un DOM minimal mais PERSISTANT : chaque id rend toujours le même objet,
    // pour lire ensuite ce que le rendu y a écrit.
    const elements = {};
    const element = (id) => {
        if (!elements[id]) elements[id] = { id, value: '', innerHTML: '', classList: { add() {}, remove() {}, contains: () => false } };   // contains : #1147, le menu lit si la fiche est ouverte
        return elements[id];
    };
    const lecteurs = vraisLecteurs();
    const globaux = {
        db: {
            get: async (k) => (k in store ? JSON.parse(JSON.stringify(store[k])) : null),
            getSync: (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : (d !== undefined ? d : null)),
            set: async (k, v) => { store[k] = v; }, setSync: (k, v) => { store[k] = v; },
            modifier: async (k, mutateur, defaut) => {
                const valeur = (k in store ? JSON.parse(JSON.stringify(store[k])) : defaut);
                const resultat = await mutateur(valeur);
                if (resultat === undefined) return undefined;
                store[k] = resultat;
                return resultat;
            }
        },
        cle: (k) => 'a2026_' + k,
        echapperHtml: (t) => String(t == null ? '' : t)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
        alert: (m) => { globaux.alertes.push(m); }, confirm: () => true,
        alertes: [],
        prompt: (_q, defaut) => defaut || 'Copie',
        genererIdUnique: (p) => p + 'NEUVE',
        nommerCopie: (nom) => nom + ' (copie)',
        obtenirIdentiteCCUtilisateur: () => 'test',
        // #1147 : les filtres rendent la liste (le menu la parcourt) ; le reste, du vide.
        BibliothequeUI: new Proxy({}, { get: (_, nom) => (String(nom).startsWith('filtrer') ? (l) => l : () => '') }),
        notifications: { succes: () => {}, info: () => {}, avertissement: () => {}, erreur: () => {} },
        echelleTemplateActuelle: null,
        travauxOutils: { renderPickerCouleur: () => '' },
        document: {
            getElementById: element,
            querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
            createElement: () => ({ style: {}, classList: { add() {}, remove() {} } })
        },
        ordonnerNiveauxParPlage: lecteurs.ordonnerNiveauxParPlage,
        zoneDuCodeDansNiveaux: lecteurs.zoneDuCodeDansNiveaux
    };
    const win = chargerScript('js/ui-blocs.js', globaux);
    win.travauxOutils = { renderPickerCouleur: () => '' };
    win.ordonnerNiveauxParPlage = globaux.ordonnerNiveauxParPlage;
    win.zoneDuCodeDansNiveaux = globaux.zoneDuCodeDansNiveaux;
    chargerScript('js/echelles.js', globaux, win);

    // L'état d'un éditeur d'échelle neuve, niveaux saisis, aucun repère.
    win._niveauxNouvelleEchelle = NIVEAUX();
    win._reperesNouvelleEchelle = {};
    return { win, store, element, alertes: globaux.alertes };
}

describe('#1362 · la description d\'un niveau dans les deux éditeurs d\'échelle', () => {

    it('échelle ENREGISTRÉE : un champ par niveau, rempli, échappé, borné à 500', () => {
        const { win, store, element } = monter();
        win.afficherNiveauxEchelle(store['a2026_echellesTemplates'][0]);
        const html = element('tableauNiveauxEchelle').innerHTML;
        expect(html.match(/data-champ="description"/g).length).toBe(4);
        expect(html).toContain('Description du niveau');
        expect(html).toContain('maxlength="500"');
        expect(html).toMatch(/data-on-change="modifierNiveauEchelleHandler" data-echelle-id="ECH_IMPORTEE" data-niveau-index="0" data-champ="description">Tu relies &lt;tes&gt; idées entre elles\.<\/textarea>/);
    });

    it('échelle NEUVE : le même champ, branché sur le tampon', () => {
        const { win, element } = monter();
        win.afficherNiveauxNouvelleEchelle();
        const html = element('tableauNiveauxEchelle').innerHTML;
        expect(html.match(/data-champ="description"/g).length).toBe(4);
        expect(html).toMatch(/data-on-change="modifierNiveauTempHandler" data-niveau-index="0" data-champ="description">Tu relies &lt;tes&gt; idées/);
    });

    it('échelle ENREGISTRÉE : la description s\'écrit en base, rognée à 500', async () => {
        const { win, store } = monter();
        const r = await win.modifierNiveauEchelle('ECH_IMPORTEE', 1, 'description', '  ' + 'a'.repeat(600) + '  ');
        expect(r).toEqual({ ok: true });
        const niveaux = store['a2026_echellesTemplates'][0].niveaux;
        expect(niveaux[1].description).toBe('a'.repeat(500));
        expect(niveaux[0].description).toBe('Tu relies <tes> idées entre elles.');
    });

    it('échelle ENREGISTRÉE : effacée, elle s\'écrit vide', async () => {
        const { win, store } = monter();
        await win.modifierNiveauEchelle('ECH_IMPORTEE', 0, 'description', '   ');
        expect(store['a2026_echellesTemplates'][0].niveaux[0].description).toBe('');
    });

    it('échelle ENREGISTRÉE : modifier le nom d\'un niveau garde sa description', async () => {
        const { win, store } = monter();
        await win.modifierNiveauEchelle('ECH_IMPORTEE', 0, 'nom', 'Solide');
        const n = store['a2026_echellesTemplates'][0].niveaux[0];
        expect(n.nom).toBe('Solide');
        expect(n.description).toBe('Tu relies <tes> idées entre elles.');
    });

    it('échelle NEUVE : la description va dans le tampon, et s\'y efface', () => {
        const { win } = monter();
        expect(win.modifierNiveauTemp(2, 'description', ' Tu transfères. ')).toEqual({ ok: true });
        expect(win._niveauxNouvelleEchelle[2].description).toBe('Tu transfères.');
        win.modifierNiveauTemp(2, 'description', '');
        expect(win._niveauxNouvelleEchelle[2].description).toBe('');
    });

    it('niveau EN ATTENTE : sa description le suit quand il rejoint l\'échelle', async () => {
        const { win, store } = monter();
        win.echelleTemplateActuelle = store['a2026_echellesTemplates'][0];
        await win.ajouterNiveauEchelle('ECH_IMPORTEE');
        await win.modifierNiveauEnAttente('ECH_IMPORTEE', 'description', 'En attente.');
        for (const [champ, valeur] of [['code', 'V'], ['nom', 'Vide'], ['min', 0], ['max', 0], ['valeurCalcul', 0]]) {
            await win.modifierNiveauEnAttente('ECH_IMPORTEE', champ, valeur);
        }
        const niveaux = store['a2026_echellesTemplates'][0].niveaux;
        expect(niveaux.length).toBe(5);
        expect(niveaux[4].description).toBe('En attente.');
    });
});
