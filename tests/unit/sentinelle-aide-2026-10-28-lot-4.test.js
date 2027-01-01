import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { position } from './_helpers/tranche.js';
import { auxLibellesCourts } from './_helpers/titres-longs.js';
import { versProduction } from './_helpers/copie-devient-production.js';   // ↻ 22 déc. 2026 : « copie » devient « production »

// SENTINELLE — #1152, lot 4 de la refonte de l'Aide (29 oct. 2026) : les trous comblés.
// Consigne : plans de travail/CONSIGNE-LOT-2026-10-28-aide-lot-4-les-trous.md (§1, §2). Textes : plans de travail/
// TEXTES-2026-10-28-aide-sept-trous.md, validés par Grégoire un à un (28 oct. ; la réécriture Standards, 29 oct. à 5 h 12).
//
// Ce que le banc confronte, calculé des deux côtés :
//   · chaque texte validé, LU DANS LE FICHIER TEXTES (pas recopié ici) ⟷ le texte de son entrée, mot pour mot ;
//   · le texte Standards du 28 oct., devenu faux ⟷ absent de l'Aide ;
//   · chaque libellé cité entre « » ⟷ l'écran, hors de l'Aide (index.html) ou dans js/ ; les quatre libellés que le code
//     compose (deux boutons de la proposition avant une suppression, le bouton du service, le nom du fichier privé) ⟷ leurs
//     morceaux, lus dans le code.
// Le seul écart toléré entre le texte et l'Aide : l'espace insécable (« &nbsp; » dans index.html) et l'apostrophe (’ ≡ ').
//
// BREAK-TESTS (29 oct. 2026), arbre restauré, sha256 vérifié : un mot changé dans `rencontres` (« provisoire » → « temporaire »)
// → « les quatre trous » rouge ; le texte Standards du 28 oct. remis à la place de la réécriture → « le trou 2 » rouge ;
// « + Nouvelle rencontre » renommé dans js/interventions.js (le bouton ET l’aide de l’écran vide, qui le cite) → « chaque
// libellé » rouge ; le bouton seul reste vert, à juste titre : l’écran porte encore le libellé.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
const html = lire('index.html');
const TEXTES = versProduction(lire('plans de travail', 'TEXTES-2026-10-28-aide-sept-trous.md'));

const net = (s) => s.replace(/ /g, ' ').replace(/’/g, '\'').replace(/\s+/g, ' ').trim();
const sansGras = (s) => s.replace(/\*\*/g, '');

/** Le blockquote qui suit la ligne `apres` du fichier TEXTES : ses paragraphes, chacun la liste de ses lignes. */
function citation(apres) {
    const lignes = TEXTES.slice(position(TEXTES, '\n> ', position(TEXTES, apres)) + 1).split('\n');
    const paras = [];
    let cur = [];
    for (const l of lignes) {
        if (!l.startsWith('>')) break;
        const t = l.slice(1).trim();
        if (t === '') { if (cur.length) paras.push(cur); cur = []; } else cur.push(t);
    }
    if (cur.length) paras.push(cur);
    return paras;
}
const paragraphes = (apres) => citation(apres).map((g) => net(sansGras(g.join(' '))));

const doc = new JSDOM(html).window.document;
const entree = (id) => doc.getElementById(`accordeon-aide-${id}`);
const texteDe = (id) => net(entree(id).querySelector('.accordeon-contenu').textContent);
const titreDe = (id) => net(entree(id).querySelector('h3').textContent).replace(/^▼ /, '');

const PRESENCES = paragraphes('## Trou 3');
// ↻ 23 déc. 2026 (1.286, #1020 et #1077 ; ajouts approuvés par Grégoire à 7 h 15) : deux passages s'ajoutent au paragraphe
// « Avant une suppression ». Le fichier TEXTES reste intact : les retouches s'appliquent ici, et chacune doit s'appliquer.
const RETOUCHES_1286 = [
    ['que tes prochaines mises à jour ne touchent pas. Si tu annules,',
        'que tes prochaines mises à jour ne touchent pas. Si tu le rouvres un jour, tes mises à jour suivantes reprennent le nom habituel de ton codex. Si tu annules,'],
    ['et le trimestre actif ne se supprime pas.', 'et le trimestre actif ne se supprime pas ; les fichiers de ses productions partent avec lui.']
];
const SUPPRIMER_DU_28_OCT = paragraphes('## Trou 1');
const SUPPRIMER = SUPPRIMER_DU_28_OCT.map((t) => RETOUCHES_1286.reduce((u, [avant, apres]) => u.replace(avant, apres), t));
// ↻ 11 déc. 2026 (services d'aide, mots de Grégoire, 7 h 11) : le bouton des trois questions dit « Créer mon service » pour les
// deux types ; l'Aide, qui le cite, le suit. Le fichier TEXTES reste intact : la retouche s'applique ici, et elle doit s'appliquer.
const RETOUCHE_BOUTON_SERVICE = ['« Créer mon service d\'orthopédagogie » crée le tout', '« Créer mon service » crée le tout'];
const retoucherBouton = (t) => (typeof t === 'string' ? t.replace(...RETOUCHE_BOUTON_SERVICE) : t.map(retoucherBouton));
const RENCONTRES = retoucherBouton(citation('## Trou 5'));
it('services d\'aide : la retouche du 11 déc. s\'applique au texte de l\'Aide', () => {
    expect(citation('## Trou 5').flat(Infinity).some((t) => t.includes(RETOUCHE_BOUTON_SERVICE[0]))).toBe(true);
});
// ↻ 8 déc. 2026 (#1060, décision de Grégoire) : la table de correspondance ne se télécharge plus avec l'export, mais à
// part, par « Télécharger la table de correspondance ». Le fichier TEXTES reste intact ; la retouche doit s'appliquer.
const RETOUCHE_1060 = ['deux fichiers. Le premier ne porte ni nom ni DA ; chaque DA y devient un code tiré d\'une clé secrète. Le second, la table de correspondance (« …_PRIVE_… »), garde cette clé et le DA de chaque code : il est nominatif et ne se partage pas.',
    'un fichier qui ne porte ni nom ni DA ; chaque DA y devient un code tiré d\'une clé secrète. La table de correspondance (« …_PRIVE_… »), qui garde cette clé et le DA de chaque code, reste dans l\'application : « Télécharger la table de correspondance » la donne à part. Elle est nominative : ne l\'envoie jamais avec l\'export.'];
const CE_QUI_SORT = paragraphes('## Trou 6').map((p) => p.replace(...RETOUCHE_1060));
it('#1060 : la retouche du 8 déc. s\'applique au texte de l\'Aide', () => {
    expect(paragraphes('## Trou 6').some((p) => p.includes(RETOUCHE_1060[0]))).toBe(true);
});
// ↻ 27 nov. 2026 (trois familles, mandat du lot `lot/familles-cum-hyb-2026-11-27`, texte 25) : les titres « Cumulative. » et
// « Hybride. » ; dans le paragraphe hybride, le mode « Hybride » s'appelle « Deux blocs » (texte 12, porté à l'Aide pour
// qu'elle ne nomme pas un choix disparu du menu). Les fichiers TEXTES restent intacts : les retouches s'appliquent ici.
// ↻ 1er déc. 2026 (retouches de la 1.262, nom accepté par Grégoire le 29 nov. à 17 h 04) : la case « Notes finalisées »
// s'appelle « Notes finales ».
const RETOUCHES_27_NOV = [['Sommative. La note est', 'Cumulative. La note est'], ['Par sélection de productions. Si ta pratique', 'Hybride. Si ta pratique'],
    ['ou, en « Hybride », les N meilleures', 'ou, en « Deux blocs », les N meilleures'], ['En hybride, une obligatoire', 'En deux blocs, une obligatoire'],
    ['une fois « Notes finalisées » cochée', 'une fois « Notes finales » cochée']];
const retoucher27 = (p) => RETOUCHES_27_NOV.reduce((t, [avant, apres]) => t.replace(avant, apres), p);
const INTRO_SOMMATIVE = paragraphes('✅ **Introduction et Sommative').map(retoucher27);
// ↻ 3 déc. 2026 (décisions de Grégoire) : « ensemble » remplace « forfait », et les familles n'ont qu'une liste de noms
// (« Par spécifications », « Dénotation »). Le fichier TEXTES reste intact ; chaque retouche doit s'appliquer.
const RETOUCHES_3_DEC = [['PAN – Spécifications. ', 'Par spécifications. '], ['retient le forfait le plus haut', 'retient l\'ensemble le plus haut'],
    ['un forfait à 100 qui demande', 'un ensemble à 100 qui demande'], ['tombe au forfait suivant', 'tombe à l\'ensemble suivant'],
    ['Si aucun forfait n\'est atteint, c\'est le forfait d\'échec que tu as prévu (un forfait sans requis)', 'Si aucun ensemble n\'est atteint, c\'est l\'ensemble d\'échec que tu as prévu (un ensemble sans requis)'],
    ['PAN – Dénotation. ', 'Dénotation. ']];
const retoucher3Dec = (paras, n) => {
    const faites = RETOUCHES_3_DEC.filter(([avant]) => paras.some((p) => p.includes(avant)));
    expect(faites, 'les retouches du 3 déc.').toHaveLength(n);
    return paras.map((p) => faites.reduce((t, [avant, apres]) => t.replace(avant, apres), p));
};
const SPECIFICATIONS = retoucher3Dec(paragraphes('✅ **Spécifications'), 5);
// Le lot 5 des standards sans portfolio retouche ce paragraphe (textes 8, 11 et 12, validés le 29 oct., 21 h 43 à 21 h 47) :
// chaque paire « aujourd'hui → nouveau » est lue dans son fichier TEXTES, et chacune doit s'appliquer.
const TEXTES_LOT_5 = versProduction(lire('plans de travail', 'TEXTES-2026-10-29-standards-lot-5.md'));
const SANS_PAN = versProduction(lire('plans de travail', 'TEXTES-2026-11-21-selection-sans-PAN.md'));
const RETOUCHES_LOT_5 = [...TEXTES_LOT_5.matchAll(/ujourd'hui : « (.+) »\n> (.+)/g)].map((m) => [net(m[1]), net(m[2])]);
const STANDARDS = paragraphes('✅ **Standards, réécriture').map((p) => {
    const faites = RETOUCHES_LOT_5.filter(([avant]) => p.includes(avant));
    expect(faites, 'les retouches 8, 11 (deux phrases) et 12').toHaveLength(4);
    // ↻ 21 nov. 2026, 7 h 44 (choix de Grégoire ; les sources ne tranchent pas) : le titre du bloc ne dit plus « PAN ». Il se
    // lit dans le fichier du 21 nov. (repère H2), qui le remplace pour ce bloc ; le fichier du 28 oct. reste intact.
    const titre = SANS_PAN.split(/^## /m).find((s) => s.startsWith('H2 ·')).split('\n').find((l) => l.startsWith('> ')).slice(2).trim();
    expect(p.startsWith('PAN – Standards. ')).toBe(true);
    return retoucher27(faites.reduce((t, [avant, apres]) => t.replace(avant, apres), p).replace(/^PAN – Standards\. /, titre + ' '));
});
const STANDARDS_DU_28 = paragraphes('✅ **Standards : validées');
const DENOTATION = retoucher3Dec(paragraphes('✅ **Dénotation'), 1);

// L'écran, hors de l'Aide : le texte rendu, la source (attributs compris) et le code de js/.
const { pageHorsAide, sourceHorsAide } = (() => {
    const d = new JSDOM(html).window.document;
    d.getElementById('section-aide').remove();
    return { pageHorsAide: net(d.body.textContent), sourceHorsAide: net(d.body.innerHTML.replace(/&nbsp;/g, ' ')) };
})();
const fichiersJs = (d) => readdirSync(path.join(racine, d)).flatMap((n) => {
    const r = path.join(d, n);
    return statSync(path.join(racine, r)).isDirectory() ? fichiersJs(r) : (r.endsWith('.js') ? [r] : []);
});
const codeJs = net(fichiersJs('js').map((f) => lire(f)).join('\n')
    .replace(/\\'/g, '\'')
    .replace(/&nbsp;/g, ' ')
    .replace(/<\/?(em|strong)>/g, ''));
const aLEcran = (libelle) => pageHorsAide.includes(libelle) || sourceHorsAide.includes(libelle) || codeJs.includes(libelle);

describe('#1152 lot 4 · les textes validés, mot pour mot, lus dans le fichier TEXTES', () => {
    it('les trous 3, 1, 5 et 6 : chaque paragraphe paraît dans son entrée', () => {
        expect(PRESENCES).toHaveLength(1);
        expect(texteDe('saisie-presences')).toContain(PRESENCES[0]);
        expect(SUPPRIMER).toHaveLength(1);
        for (const [avant, apres] of RETOUCHES_1286) {   // chaque retouche s'applique : le texte du 28 oct. porte l'avant, l'Aide l'après
            expect(SUPPRIMER_DU_28_OCT[0]).toContain(avant);
            expect(SUPPRIMER[0]).toContain(apres);
        }
        expect(texteDe('codex')).toContain(SUPPRIMER[0]);

        // Les rencontres : le titre, la ligne de navigation, puis deux paragraphes.
        const [[titre, navigation], ...corps] = RENCONTRES;
        expect(titreDe('rencontres')).toBe(net(sansGras(titre)));
        // ↻ 2 déc. 2026 (orthopédagogie, lot 1) : le sous-onglet « Rencontres » s'appelle « Orthopédagogie » (décision de Grégoire) ; la
        // ligne de navigation de l'Aide le suit. Le fichier TEXTES reste intact : la retouche s'applique ici, et elle doit s'appliquer.
        expect(net(navigation)).toContain('Suivi → Rencontres');   // le fichier TEXTES du 28 oct. garde sa flèche ; l'Aide porte « › » (#1189)
        // ↻ 10 déc. 2026 (services d'aide, Grégoire, 15 h 40) : le sous-onglet s'appelle « Services d’aide » et la porte de l'accueil
        // demande « Tu offres un service d’aide ? ». Le texte validé du 2 déc. : plans de travail/TEXTES-2026-12-02-ortho-lot-1.md, n° 104.
        // ↻ 1er janv. 2027 (Grégoire, 8 h 46) : la page n'est plus dans la barre d'un groupe-cours ; l'entrée mène à l'espace, par le menu.
        expect(texteDe('rencontres')).toContain(net('Navigation : « Espace services d’aide », dans le menu en haut à droite, ou « Tu offres un service d’aide ? » sur la page d\'accueil'));
        expect(corps).toHaveLength(2);
        // ↻ 1er janv. 2027 : la dernière phrase (ce que proposait l'onglet d'un groupe-cours) part avec l'onglet ; « l'onglet » se nomme.
        const retouche = (t) => t.replace('Quand le service est actif, l\'onglet liste', 'Quand le service est actif, Suivi › Services d\'aide liste')
            .replace(/ Sur un groupe-cours ordinaire, l'onglet propose plutôt [^.]*\./, '');
        for (const g of corps) expect(texteDe('rencontres')).toContain(retouche(net(sansGras(g.join(' ')))));

        const [titre6, ...corps6] = CE_QUI_SORT;
        expect(titreDe('ce-qui-sort')).toBe(titre6);
        expect(corps6).toHaveLength(4);
        // Phrase 7 du lot 3, approuvée par Grégoire le 7 nov. : « Signaler », dans le menu de l'en-tête.
        for (const p of corps6) expect(texteDe('ce-qui-sort')).toContain(auxLibellesCourts(p)
            .replace('« Signaler un bug ou donner ton avis », dans l\'en-tête', '« Signaler », dans le menu de l\'en-tête')
            // ↻ 1.278 (16 déc. 2026, Grégoire, 6 h 33) : avec le compteur de pages, « Rien ne quitte » serait faux ; la première phrase parle des données.
            .replace('Rien ne quitte ton appareil sans un geste de ta part.', 'Tes données ne quittent pas ton appareil sans un geste de ta part.'));   // ↻ Lot 3 « Les pages sans doublons » (7 nov. 2026) : l'Aide nomme les onglets par leur libellé court.
    });

    it('le trou 2 : l\'introduction, Sommative, Spécifications, la réécriture Standards du 29 oct. et Dénotation, dans cet ordre ; le texte Standards du 28 oct. n\'y est pas', () => {
        expect(titreDe('construction-note')).toBe('Comment ta pratique construit la note');
        const attendus = [...INTRO_SOMMATIVE, ...SPECIFICATIONS, ...STANDARDS, ...DENOTATION];
        expect(attendus).toHaveLength(5);
        const rendus = [...entree('construction-note').querySelectorAll('.accordeon-contenu > p')].map((p) => net(p.textContent));
        expect(rendus).toEqual(attendus);
        expect(STANDARDS_DU_28[0]).toContain('à partir de deux types de production seulement');
        const aide = net(doc.getElementById('section-aide').textContent);
        expect(aide).not.toContain('à partir de deux types de production seulement');
        expect(aide).not.toContain(STANDARDS_DU_28[0]);
    });

    // ↻ 23 déc. 2026 (#1237) : `tirage-sort` a suivi la page Animation dans l'Aide du Labo ; `rencontres` ferme maintenant l'Aide du Suivi.
    it('les entrées neuves sont à leur place : après `pratique`, après `planifier-rai` (la dernière du Suivi), après `export-import`', () => {
        const suivante = (id) => entree(id).nextElementSibling.id.replace('accordeon-aide-', '');
        expect(suivante('pratique')).toBe('construction-note');
        expect(suivante('planifier-rai')).toBe('rencontres');
        // ↻ 1.288, lot D (23 déc. 2026) : `rai-solo` et `grille-depistage` ont suivi la page « Dépistage », dernier sous-onglet de Suivi ;
        // `rencontres` reste juste après `planifier-rai`, et c'est `rai-solo` qui la suit.
        expect(entree('rencontres').nextElementSibling.id).toBe('accordeon-aide-rai-solo');
        expect(suivante('export-import')).toBe('ce-qui-sort');
    });
});

describe('#1152 lot 4 · chaque libellé cité entre « » existe à l\'écran', () => {
    // Composés par le code : lus dans leurs morceaux.
    const codex = lire('js', 'codex.js');
    const COMPOSES = {
        'Mettre à jour, puis supprimer': () => codex.includes('\'Mettre à jour, puis \' + verbe') && codex.includes('.infinitif || \'supprimer\''),
        'Supprimer sans mettre à jour': () => codex.includes('Verbe + \' sans mettre à jour\'') && codex.includes('verbe.charAt(0).toUpperCase() + verbe.slice(1)'),
        // ↻ 11 déc. 2026 : le bouton dit « Créer mon service » pour les deux types (mots de Grégoire, 7 h 11).
        'Créer mon service': () => lire('js', 'rencontres.js').includes('Créer mon ${mots.objet}</button>')
            && lire('js', 'mots-nature.js').includes('objet: \'service\''),
        '…_PRIVE_…': () => lire('js', 'trimestres.js').includes('table_correspondance_${trimestre.id}_PRIVE_${dateStr}.json')
    };

    it('dans les sept textes du lot', () => {
        const textes = [...PRESENCES, ...SUPPRIMER, ...RENCONTRES.flat(), ...CE_QUI_SORT, ...INTRO_SOMMATIVE, ...SPECIFICATIONS, ...STANDARDS, ...DENOTATION];
        const libelles = [...new Set(textes.flatMap((t) => [...net(t).matchAll(/« ([^»]+?) »/g)].map((m) => m[1])))];
        expect(libelles.length).toBeGreaterThan(30);
        const absents = libelles.filter((l) => (COMPOSES[l] ? !COMPOSES[l]() : !aLEcran(l)));
        expect(absents).toEqual([]);
        // Chaque composé est bien cité : la liste ne garde pas de morceau mort.
        for (const l of Object.keys(COMPOSES)) expect(libelles, l).toContain(l);
    });
});
