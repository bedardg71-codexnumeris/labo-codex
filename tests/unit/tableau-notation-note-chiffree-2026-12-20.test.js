import { describe, it, expect } from 'vitest';
import { chargerScript } from './_helpers/charger-script.js';

// TABLEAU DE NOTATION, « AFFICHER : NIVEAU | NOTE CHIFFRÉE » (20 déc. 2026).
//
// Grégoire, ses notes finales faites, recopie dans Léa la note chiffrée de chaque production ; le tableau n'en montrait
// que le niveau (8 h 57 : « une simple option d'affichage : niveau ou note chiffrée » ; 8 h 58 : la note exacte de la
// grille, pas une valeur fixe par niveau ; 9 h 00 : « le dixième suffit » ; 9 h 03 : un niveau est aussi une note, il
// n'est simplement pas chiffré). Ce banc éprouve :
//   A · la bascule : ses mots, où elle s'offre (par niveaux, vue étendue), où elle ne s'offre pas ;
//   B · la case : la note que la copie PORTE (jamais la valeur du niveau à sa place), au dixième, couleur et forme gardées ;
//   C · la préférence : retenue sur l'appareil, jamais dans la démo, et rien d'autre n'est écrit.
// Noms fictifs.

const registre = chargerScript('js/pratiques/pratique-registre.js', {}, {});
const notes = chargerScript('js/note-pourcentage.js', {}, {});
const ECHELLE = { id: 'E0', echelle_id: 'E0', nom: 'IDME', niveaux: [
    { code: 'I', nom: 'Incomplet', valeurCalcul: 40 },
    { code: 'D', nom: 'Développement', valeurCalcul: 65, couleur: '#aa8800' },
    { code: 'M', nom: 'Maîtrise', valeurCalcul: 75 },
    { code: 'E', nom: 'Étendu', valeurCalcul: 100 }
] };
const valeurNumeriqueDuNiveau = (n) => (n && n.valeurCalcul != null && !isNaN(Number(n.valeurCalcul)) ? Number(n.valeurCalcul) : null);
const donnees = chargerScript('js/tableau-notation-donnees.js', {}, { valeurNumeriqueDuNiveau }).TableauNotationDonnees;
const echapper = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function fauxStockage(depart) {
    const contenu = Object.assign({}, depart || {});
    return { contenu, ecritures: [], getItem: (k) => (k in contenu ? contenu[k] : null), setItem(k, v) { this.ecritures.push([k, v]); contenu[k] = String(v); } };
}
const CLE = 'laboCodex.tableauNotationAffichage';
/** Le tableau, chargé à neuf sur un stockage donné (le choix se lit une fois par chargement). */
function ecranSur(stockage, plus, plusWindow) {
    return chargerScript('js/tableau-notation.js', Object.assign({ db: { getSync: (k, d) => (d !== undefined ? d : null) }, echapperHtml: echapper,
        formaterNoteNombre: notes.formaterNoteNombre, arrondirNoteAuDixieme: notes.arrondirNoteAuDixieme }, plus || {}),
        Object.assign({ lireModeleDeuxBlocs: registre.lireModeleDeuxBlocs, TableauNotationDonnees: donnees, localStorage: stockage,
            ponderationSansValeur: () => false }, plusWindow || {})).TableauNotation;
}
const ALICE = { da: '2000001', prenom: 'Alice', nom: 'Fictive' };
const BRUNO = { da: '2000002', prenom: 'Bruno', nom: 'Fictif' };
// Deux copies au même niveau D, deux notes de grille différentes (le cas de la capture : 72 et 75 pour un même D).
const AVEC_GRILLE = (id, da, note) => ({ id, etudiantDA: da, productionId: 'P1', grilleId: 'G1', noteFinale: note, niveauFinal: 'D', echelleId: 'E0', verrouillee: true, criteres: [{ critereId: 'c', niveauSelectionne: 'D' }] });
const ctxStd = (extra) => Object.assign({ etat: 'ok', famille: 'STD', pratiqueId: 'p', pratiqueNom: 'Pratique fictive', config: { portfolio: { nombreARetenir: 4, methodeSelection: 'meilleurs' } },
    echelle: ECHELLE, etudiants: [ALICE, BRUNO], productions: [{ id: 'P1', titre: 'Production fictive' }, { id: 'P2', titre: 'Autre production' }],
    evaluations: [AVEC_GRILLE('EV1', ALICE.da, 72.41379310344827), AVEC_GRILLE('EV2', BRUNO.da, 75)], terminalId: null }, extra || {});
const caseDe = (html, da, production) => {
    const m = html.match(new RegExp(`<button type="button" class="([^"]*tn-case[^"]*)"([^>]*data-da="${da}" data-production="${production}"[^>]*)>([^<]*)`));
    return m ? { classes: m[1], attributs: m[2], libelle: m[3] } : null;
};

describe('A · la bascule « Afficher : Niveau | Note chiffrée »', () => {
    it('A1 par niveaux, en vue étendue : les mots de Grégoire, « Niveau » enfoncé au départ', () => {
        const html = ecranSur(fauxStockage()).construireHTML(ctxStd());
        expect(html).toContain('>Afficher :</span>');
        expect(html).toMatch(/data-action="TableauNotation\.afficherEn" data-param="niveau" aria-pressed="true">Niveau<\/button>/);
        expect(html).toMatch(/data-action="TableauNotation\.afficherEn" data-param="chiffree" aria-pressed="false">Note chiffrée<\/button>/);
    });
    it('A2 elle ne s\'offre ni en points, ni en spécifications : la case y montre déjà un nombre, ou un résultat non chiffré', () => {
        const ecran = ecranSur(fauxStockage({ [CLE]: 'chiffree' }));
        const enPoints = ecran.construireHTML(ctxStd({ famille: 'SOM', points: true, evaluations: [] }));
        const enSpe = ecran.construireHTML(ctxStd({ famille: 'SPE', types: [], bundles: [], evaluations: [] }));
        for (const html of [enPoints, enSpe]) {
            expect(html).not.toContain('tn-affichage');
            expect(html).not.toContain('tn-case--chiffree');
        }
    });
    it('A3 un choix inconnu dans le stockage vaut « Niveau », et un stockage refusé aussi', () => {
        expect(ecranSur(fauxStockage({ [CLE]: '<b>x</b>' })).construireHTML(ctxStd())).toMatch(/data-param="niveau" aria-pressed="true"/);
        const refuse = { getItem() { throw new Error('refusé'); }, setItem() { throw new Error('refusé'); } };
        const ecran = ecranSur(refuse);
        expect(ecran.construireHTML(ctxStd())).toMatch(/data-param="niveau" aria-pressed="true"/);
        expect(() => ecran.afficherEn('chiffree')).not.toThrow();
        expect(ecran.construireHTML(ctxStd())).toMatch(/data-param="chiffree" aria-pressed="true"/);   // le choix vaut pour la page
    });
});

describe('B · la case en note chiffrée', () => {
    it('B1 TÉMOIN : en « Niveau », la case dit la lettre, comme avant', () => {
        const html = ecranSur(fauxStockage()).construireHTML(ctxStd());
        expect(caseDe(html, ALICE.da, 'P1').libelle).toBe('D');
        expect(html).not.toContain('tn-case--chiffree');
    });
    it('B2 la note que la copie porte, au dixième et à la virgule : deux « D » ne donnent pas le même nombre', () => {
        const html = ecranSur(fauxStockage({ [CLE]: 'chiffree' })).construireHTML(ctxStd());
        const alice = caseDe(html, ALICE.da, 'P1');
        const bruno = caseDe(html, BRUNO.da, 'P1');
        expect(alice.libelle).toBe('72,4');   // 72,4137… : la note de la grille, pas 65 (la valeur du niveau D)
        expect(bruno.libelle).toBe('75');
        expect(alice.classes).toContain('tn-case--chiffree');
        expect(alice.attributs).toContain('aria-label="Alice Fictive, Production fictive : Développement, 72,4 sur 100');
    });
    it('B3 la couleur et la forme du niveau sont gardées ; la case vide reste « + »', () => {
        const niveau = caseDe(ecranSur(fauxStockage()).construireHTML(ctxStd()), ALICE.da, 'P1');
        const html = ecranSur(fauxStockage({ [CLE]: 'chiffree' })).construireHTML(ctxStd());
        const chiffree = caseDe(html, ALICE.da, 'P1');
        expect(chiffree.attributs).toContain('--tn-couleur: #aa8800');
        expect(chiffree.classes.replace(' tn-case--chiffree', '')).toBe(niveau.classes);
        const vide = caseDe(html, ALICE.da, 'P2');
        expect(vide.libelle).toBe('+');
        expect(vide.classes).not.toContain('tn-case--chiffree');
    });
    it('B4 un niveau saisi au tableau (sans grille) : sa valeur écrite ; une copie sans note chiffrée garde sa lettre', () => {
        const saisie = { id: 'SG', etudiantDA: ALICE.da, productionId: 'P1', sansGrille: true, criteres: [], niveauFinal: 'M', noteFinale: 75, echelleId: 'E0', verrouillee: true };
        const sansNote = { id: 'SN', etudiantDA: BRUNO.da, productionId: 'P1', grilleId: 'G1', noteFinale: null, niveauFinal: 'D', echelleId: 'E0', criteres: [{ critereId: 'c', niveauSelectionne: 'D' }] };
        const html = ecranSur(fauxStockage({ [CLE]: 'chiffree' })).construireHTML(ctxStd({ evaluations: [saisie, sansNote] }));
        expect(caseDe(html, ALICE.da, 'P1').libelle).toBe('75');
        expect(caseDe(html, BRUNO.da, 'P1').libelle).toBe('D');
    });
    it('B5 une copie non recevable dit « -- » dans les deux affichages', () => {
        const html = ecranSur(fauxStockage({ [CLE]: 'chiffree' }), null, { libelleCopieNonRecevable: () => 'Plagiat' }).construireHTML(ctxStd());
        expect(caseDe(html, ALICE.da, 'P1').libelle).toBe('--');
    });
});

describe('C · la préférence de l\'appareil', () => {
    it('C1 le geste écrit le choix, une seule clé, et le rendu suivant le prend', () => {
        const stockage = fauxStockage();
        const ecran = ecranSur(stockage);
        ecran.afficherEn('chiffree');
        expect(stockage.ecritures).toEqual([[CLE, 'chiffree']]);
        expect(caseDe(ecran.construireHTML(ctxStd()), ALICE.da, 'P1').libelle).toBe('72,4');
        ecran.afficherEn('chiffree');   // le même choix : rien ne se réécrit
        expect(stockage.ecritures).toHaveLength(1);
        ecran.afficherEn('n\'importe quoi');   // toute autre valeur vaut « Niveau »
        expect(stockage.ecritures[1]).toEqual([CLE, 'niveau']);
        expect(caseDe(ecran.construireHTML(ctxStd()), ALICE.da, 'P1').libelle).toBe('D');
    });
    it('C2 le choix est relu au chargement suivant', () => {
        const stockage = fauxStockage();
        ecranSur(stockage).afficherEn('chiffree');
        expect(ecranSur(stockage).construireHTML(ctxStd())).toMatch(/data-param="chiffree" aria-pressed="true"/);
    });
    it('C3 dans la démo, rien ne se retient hors de la visite', () => {
        const stockage = fauxStockage();
        const ecran = ecranSur(stockage, { estEnModeDemo: () => true });
        ecran.afficherEn('chiffree');
        expect(stockage.ecritures).toEqual([]);
        expect(caseDe(ecran.construireHTML(ctxStd()), ALICE.da, 'P1').libelle).toBe('72,4');   // le choix vaut pour la visite
    });
});
