/**
 * LE TRI DES PARCOURS (1.320 ; décisions de Grégoire du 31 déc. 2026, 18 h 55 à 18 h 57).
 * Cinq parcours restent au panneau, numérotés de 1 à 5. Cinq le quittent : leur « Je regarde » reste, comme EXEMPLE de la
 * démarche (ou de la fiche d'aide) qui les remplace. Un exemple ne paraît pas au panneau, n'a ni rang ni suite, et ne part
 * que par `Assistance.voirExemple`. Les exemples se suivent dans la démo : celui à qui il manque le précédent l'offre.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chargerScript } from './_helpers/charger-script.js';
import { RACINE } from './_helpers/bac-suivi.js';
import { tranche } from './_helpers/tranche.js';

const lire = (f) => readFileSync(path.join(RACINE, f), 'utf8');
const ORDRE = ['decouvrir', 'classe', 'evaluer', 'recevoir', 'monter', 'donnees', 'lire-ta-classe', 'commentaires'];
const PREALABLES = { evaluer: 'classe', recevoir: 'evaluer', commentaires: 'recevoir', monter: 'evaluer' };

/** Le panneau chargé sans page, les dix parcours inscrits comme dans l'application. `manque` : les modèles refusés. */
function charger(manque = [], reponse = true) {
    const joues = [], ouvertes = [], questions = [];
    const document = { readyState: 'loading', addEventListener() {}, removeEventListener() {}, getElementById: () => null, querySelector: () => null, body: null };
    const win = { addEventListener() {}, removeEventListener() {},
        uiDialogues: { confirmerAction: async (q) => { questions.push(q); return reponse; } },
        AccueilDemarches: { commencer: (id) => ouvertes.push(id) } };
    chargerScript('js/assistance.js', { document, obtenirPreference: () => null, definirPreference() {} }, win);
    const A = win.Assistance;
    const def = (id, plus) => Object.assign({ id, titre: 'T-' + id, total: 3, totalModele: 3, lancer() {}, prealable: PREALABLES[id],
        lancerModele: () => { joues.push(id); }, refusModele: () => (manque.includes(id) ? 'Refus de ' + id : null) }, plus);
    ORDRE.forEach((id) => A.enregistrer(id === 'decouvrir' ? { id, titre: 'T-' + id, total: 3, lancer() {} } : def(id)));
    A.enregistrer(def('cibles', { rang: 9, lancer: undefined }));
    A.enregistrer(def('pratique', { rang: 10, prealable: 'classe' }));
    return { A, joues, ouvertes, questions };
}

describe('le panneau : cinq parcours, de 1 à 5', () => {
    const { A } = charger();
    it('les cinq du tri, dans leur ordre d\'avant', () => {
        expect(A.parcours().map((p) => p.id)).toEqual(['decouvrir', 'monter', 'lire-ta-classe', 'cibles', 'pratique']);
    });
    it('le rang est la place au panneau, pas le numéro d\'inscription', () => {
        expect(A.parcours().map((p) => A.identiteDe(p.id, true).rang)).toEqual([1, 2, 3, 4, 5]);
    });
    it('la suite suggérée est le parcours qui suit au panneau ; rien après le dernier', () => {
        expect(A.suiteDe('cibles')).toMatchObject({ id: 'pratique', rang: 5, libelle: 'Voir le parcours 5', phrase: 'Suite suggérée : le parcours 5, « T-pratique ».' });
        expect(A.suiteDe('decouvrir')).toMatchObject({ id: 'monter', rang: 2 });
        expect(A.suiteDe('pratique')).toBeNull();
    });
});

describe('les cinq exemples', () => {
    it('hors du panneau, sans rang ni suite ; leur première bulle dit « Exemple » et le nom de la démarche', () => {
        const { A } = charger();
        for (const id of ['classe', 'evaluer', 'recevoir', 'commentaires', 'donnees']) {
            expect([id, A.estExemple(id), A.estOuvert(id), A.suiteDe(id)]).toEqual([id, true, false, null]);
            expect(A.identiteDe(id, true)).toMatchObject({ rang: null, exemple: true, temps: '' });
        }
        expect(A.identiteDe('classe', true).titre).toBe('Mettre ta classe en place');
        expect(A.estExemple('monter')).toBe(false);
        expect(lire('js/parcours-moteur.js')).toContain("if (f && f.exemple) return 'Exemple · ' + f.titre;");
    });
    it('« Voir un exemple » joue le « Je regarde » ; un identifiant inconnu ne joue rien', async () => {
        const { A, joues } = charger();
        expect(await A.voirExemple('classe')).toBe(true);
        expect(await A.voirExemple('inconnu')).toBe(false);
        expect(joues).toEqual(['classe']);
    });
    it('il lui manque l\'exemple d\'avant : il le dit et l\'offre ; accepté, c\'est celui d\'avant qui part', async () => {
        const { A, joues, questions } = charger(['recevoir']);
        expect(await A.voirExemple('recevoir')).toBe(true);
        expect(questions.map((q) => [q.message, q.texteConfirmer])).toEqual([['Refus de recevoir', 'Voir cet exemple']]);
        expect(joues).toEqual(['evaluer']);
    });
    it('la chaîne se remonte, une question à la fois ; refusée, rien ne part', async () => {
        const deux = charger(['recevoir', 'evaluer']);
        await deux.A.voirExemple('recevoir');
        expect([deux.questions.length, deux.joues]).toEqual([2, ['classe']]);
        const non = charger(['recevoir'], false);
        expect(await non.A.voirExemple('recevoir')).toBe(false);
        expect(non.joues).toEqual([]);
    });
    it('« Le refaire avec ma classe » mène à la démarche ; la fiche d\'aide n\'en a pas', () => {
        const { A, ouvertes } = charger();
        expect(['classe', 'evaluer', 'recevoir', 'commentaires', 'donnees'].map((id) => A.lancerParcours(id))).toEqual([true, true, true, true, false]);
        expect(ouvertes).toEqual(['mettre-ta-classe-en-place', 'preparer-une-production', 'recevoir-les-productions', 'automatiser-tes-commentaires']);
        expect(lire('js/parcours-classe.js')).toContain('var suites = ex && !ex.demarche ? [] :');
    });
});

describe('les bancs gardent leurs jeux de parcours', () => {
    it('tout ouvert : dix parcours, de 1 à 10, aucun exemple ; tout fermé : ni parcours ni exemple', () => {
        const { A } = charger();
        A.ouvrirLesParcours(true);
        expect(A.parcours().map((p) => A.identiteDe(p.id, true).rang)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        expect(A.estExemple('classe')).toBe(false);
        A.ouvrirLesParcours(false);
        expect([A.parcours().length, A.estExemple('classe')]).toEqual([0, false]);
    });
});

describe('les démarches et la fiche d\'aide offrent l\'exemple', () => {
    const demarches = lire('js/accueil-demarches.js');
    it('chaque démarche nomme un exemple que le panneau connaît', () => {
        const nommes = [...demarches.matchAll(/^\s+exemple: '([a-z-]+)',$/gm)].map((m) => m[1]);
        expect(nommes).toEqual(['classe', 'evaluer', 'evaluer', 'evaluer', 'recevoir']);   // la classe ; la grille, la cartouche et la production ; recevoir
        const { A } = charger();
        for (const id of nommes) expect(A.estExemple(id), id).toBe(true);
    });
    it('le bouton porte le mot de Grégoire et passe par le dispatcher', () => {
        expect(demarches).toContain("exemple: 'Voir un exemple'");
        expect(demarches).toContain('data-action="AccueilDemarches.voirExemple"');
    });
    it('la fiche « Mettre tes données à l\'abri » lance la visite, et ne nomme plus de parcours', () => {
        const html = lire('index.html');
        const fiche = tranche(html, 'id="accordeon-aide-donnees-abri"', 'Pour le détail du menu');
        expect(fiche).toContain('data-action="Assistance.voirExemple" data-param="donnees">Voir la visite guidée</button>');
        expect(fiche).not.toMatch(/le parcours «/);
    });
});

describe('« Construire une note » mène au parcours (Grégoire, 31 déc. 2026, 19 h 10)', () => {
    it('sous les trois familles, un bouton ouvre le panneau devant « Choisir ta pratique de notation », sans rien lancer', () => {
        const vue = lire('js/vue-simple.js');
        expect(vue).toContain('data-action="Assistance.voirParcours" data-param="pratique"');
        expect(vue).toMatch(/<p class="vs-note vs-familles-production">[^\n]*\$\{_versLeParcoursHTML\(\)\}/);
        expect(lire('js/assistance.js')).toContain("voirParcours: function (id) { if (estOuvert(id)) ouvrirPanneau({ sur: id }); },");
    });
});
