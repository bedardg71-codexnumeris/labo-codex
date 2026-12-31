import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tranche } from './_helpers/tranche.js';

// SENTINELLE — #1152, lot 2a de la refonte de l'Aide (27 oct. 2026) : Commencer et Cadre disent l'écran
// d'aujourd'hui, en moins de mots.
// Audit : plans de travail/audit-aide-2026-10-24/AUDIT-AIDE-2026-10-24.md ; remesure du 27 oct.
// (REMESURE-2026-10-27.md) ; consigne CONSIGNE-LOT-2026-10-27-aide-lot-2a-commencer-cadre.md (§2, §4).
//
// Ce que le banc confronte, calculé des deux côtés :
//   · les quatre listes de l'entrée « La bibliothèque » ⟷ le texte validé par Grégoire le 25 oct. (16 h 53),
//     figé dans ce banc depuis le retrait de la fiche « i » 'bibliotheque-fonctionnement' (2 déc. 2026) ;
//   · le texte visible de Commencer et du Cadre ⟷ les mots de l'ancien écran ou du jargon (barre latérale,
//     dropdown, Workflow, modal) ;
//   · les entrées des deux parties ⟷ la décision (§2 de la consigne), dans l'ordre ; les quatre absorbées absentes.

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const html = readFileSync(path.join(racine, 'index.html'), 'utf8');

const DEB = html.indexOf('<section id="section-aide"');
const FIN = html.indexOf('fin section-aide');
if (DEB === -1 || FIN === -1) throw new Error('bornes de la section Aide introuvables');
const AIDE = html.slice(DEB, FIN).replace(/<!--[\s\S]*?-->/g, '');

const decoder = (s) => s.replace(/&nbsp;/g, ' ').replace(/&eacute;/g, 'é').replace(/&rsquo;/g, '’').replace(/&amp;/g, '&');
const texte = (s) => decoder(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

function blocDiv(source, debut) {
    const re = /<div\b|<\/div>/g;
    re.lastIndex = debut;
    let profondeur = 0;
    let m;
    while ((m = re.exec(source))) {
        profondeur += m[0] === '</div>' ? -1 : 1;
        if (profondeur === 0) return source.slice(debut, re.lastIndex);
    }
    throw new Error('div non fermé');
}
function blocParId(id) {
    const i = AIDE.indexOf(`id="${id}"`);
    if (i === -1) return null;
    return blocDiv(AIDE, AIDE.lastIndexOf('<div', i));
}
const entreesDe = (bloc) => [...bloc.matchAll(/id="accordeon-aide-([a-z0-9-]+)"/g)].map((m) => m[1]);

const COMMENCER = ['presentation', 'prise-en-main', 'demo', 'modes', 'bibliotheque', 'chaines-etapes', 'deux-vues', 'preferences'];
// ↻ 1.303 (25 déc. 2026) : `noms-des-eleves`, neuve, après `archivage`.
const CADRE = ['etapes-config', 'cours', 'horaire', 'etudiants', 'presences-calendrier', 'archivage', 'noms-des-eleves'];
const ABSORBEES = ['modes-formation', 'trimestre', 'groupe-cours', 'groupe'];

describe('#1152 lot 2a · Commencer et Cadre', () => {
    const commencer = blocParId('aide-commencer');
    const cadre = blocParId('aide-cadre');

    it('les deux parties se découpent', () => {
        expect(commencer).toBeTruthy();
        expect(cadre).toBeTruthy();
        expect(texte(commencer).length).toBeGreaterThan(2000);
        expect(texte(cadre).length).toBeGreaterThan(2000);
    });

    it('Commencer et le Cadre ont les entrées de la décision (§2), dans cet ordre', () => {
        expect(entreesDe(commencer)).toEqual(COMMENCER);
        expect(entreesDe(cadre)).toEqual(CADRE);
    });

    it('les quatre entrées absorbées n\'existent plus nulle part dans la page', () => {
        expect(ABSORBEES.filter((id) => html.includes(`id="accordeon-aide-${id}"`))).toEqual([]);
    });

    it('aucune entrée de Commencer ni du Cadre ne parle de l\'ancien écran ni en jargon', () => {
        const interdits = /sidebar|barre latérale|colonne de gauche|dropdown|workflow|\bmodal(e|es|s)?\b/i;
        const fautives = [...COMMENCER, ...CADRE]
            .map((id) => [id, texte(blocParId(`accordeon-aide-${id}`) || '')])
            .filter(([, t]) => interdits.test(t))
            .map(([id, t]) => `${id} : ${t.match(interdits)[0]}`);
        expect(fautives).toEqual([]);
    });
});

// ↻ Lot « points i » (2 déc. 2026) : la fiche « i » `bibliotheque-fonctionnement` est partie de l'écran (décision de Grégoire) ; l'Aide reste
// seule à dire ce texte. Ses quatre listes, validées le 25 oct. (16 h 53), sont figées ici telles que la fiche les portait
// à son retrait : l'entrée de l'Aide doit toujours les dire mot pour mot.
const LISTES_VALIDEES = [
    {
        "titre": "Deux colonnes",
        "items": [
            "« Dans ce trimestre » : ce que le menu de l'écran te propose pendant ce trimestre.",
            "« Dans ta bibliothèque » : ce que tu gardes pour tous tes trimestres."
        ]
    },
    {
        "titre": "Passer d'une colonne à l'autre",
        "items": [
            "« Garder dans ma bibliothèque → » copie un élément de ce trimestre dans ta bibliothèque.",
            "« ← Utiliser dans ce trimestre » copie un élément de ta bibliothèque dans ce trimestre.",
            "Chaque colonne garde son propre exemplaire : ce que tu modifies dans ce trimestre ne change pas celui de ta bibliothèque."
        ]
    },
    {
        "titre": "Retirer ou supprimer (dans le menu ⋮)",
        "items": [
            "« Retirer de ce trimestre » : l'élément quitte le menu de l'écran, ses données restent. S'il est dans ta bibliothèque, « ← Utiliser dans ce trimestre » le ramène. Une grille, une échelle ou une pratique qui n'y est pas encore y est d'abord copiée.",
            "« Supprimer définitivement » : l'élément est effacé de ce trimestre. Son exemplaire de ta bibliothèque reste.",
            "« Supprimer de ma bibliothèque » : l'exemplaire de ta bibliothèque est effacé ; ce trimestre n'est pas touché."
        ]
    },
    {
        "titre": "Les dossiers",
        "items": [
            "Au-dessus de ta bibliothèque, le menu « Tous les dossiers » n'en montre qu'un à la fois ; « Gérer les dossiers… » les crée et les renomme ; dans ⋮, « Classer dans » y range un élément."
        ]
    }
];

describe('#1152 lot 2a · « La bibliothèque » dit le texte validé le 25 oct., mot pour mot', () => {
    it('les quatre listes de l\'entrée égalent le texte validé', () => {
        expect(LISTES_VALIDEES).toHaveLength(4);
        const listes = blocParId('aide-bibliotheque-listes');
        expect(listes).toBeTruthy();
        expect(blocParId('accordeon-aide-bibliotheque')).toContain(listes);
        const lu = [...listes.matchAll(/<h4[^>]*>([\s\S]*?)<\/h4>\s*<ul>([\s\S]*?)<\/ul>/g)].map((m) => ({
            titre: texte(m[1]),
            items: [...m[2].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((li) => texte(li[1])),
        }));
        expect(lu).toEqual(LISTES_VALIDEES);
    });
});

// Retouche du 27 oct. (VERDICT-RELECTURE-2026-10-27-aide-lot-2a.md, § 1 ; réponses de Grégoire au § 2) : chaque
// entrée reprend le mot de l'écran, lu dans son fichier source, et lâche la phrase qui le débordait.
describe('#1152 lot 2a, retouche · les entrées disent le mot de l\'écran', () => {
    const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
    const entree = (id) => texte(blocParId(`accordeon-aide-${id}`) || '');

    it('presentation : le refus d\'un fichier non signé est borné au geste qui vérifie la signature', () => {
        const libelle = 'Importer le partage d\'une ou d\'un collègue';
        expect(lire('js', 'grilles.js')).toContain(libelle.replace(/'/g, '\\\''));
        expect(entree('presentation')).toContain(`« ${libelle} » refuse un fichier non signé`);
        expect(entree('presentation')).not.toContain('l\'application refuse d\'importer');
    });

    it('prise-en-main : « Parcours assistés » ne règle pas la visite guidée ; « Étapes de configuration » est une entrée de l\'Aide', () => {
        const t = entree('prise-en-main');
        const assistance = tranche(t, 'Parcours assistés', 'Pour configurer');
        // ↻ Lot « Les deux parcours », partie 1 (9 nov. 2026) : une seule ligne « Assistance », texte validé par Grégoire.
        // ↻ 30 déc. 2026 : l'aide dans les pages a sa propre ligne, dans le menu.
        expect(assistance).toContain('les parcours où tu fais les gestes toi-même');
        expect(assistance).toContain('les info-bulles, l\'aide à l\'écran et les flèches');
        expect(assistance).not.toMatch(/visite guidée/i);
        expect(t).toContain('l\'entrée « Étapes de configuration », dans la partie Cadre de cette Aide');
    });

    it('bibliotheque : la phrase des gestes manquants (#1160 à #1167) suit les listes', () => {
        const listes = blocParId('aide-bibliotheque-listes');
        const apres = texte(tranche(blocParId('accordeon-aide-bibliotheque'), listes).substring(listes.length));
        expect(apres.startsWith('Pour l\'instant, les cartouches et les pratiques ne se gardent pas encore dans ta bibliothèque, une carte d\'alignement ne se retire pas de ce trimestre, et seuls les grilles, les échelles, les productions et les pratiques ont des dossiers.')).toBe(true);
    });

    it('chaines-etapes : c\'est la case décochée qui masque (elle est cochée par défaut)', () => {
        expect(html).toMatch(/id="v2-pref-chaines-etapes" checked/);
        expect(entree('chaines-etapes')).toContain('Décocher « Afficher les chaînes d\'étapes »');
        expect(entree('chaines-etapes')).toContain('les étapes qui rendent cet outil prêt à servir');
    });

    it('preferences : la carte Sécurité est nommée par son libellé', () => {
        const libelle = texte(html.match(/id="pref-fsapi-persistance"[^>]*>\s*<strong[^>]*>([\s\S]*?)<\/strong>/)[1]);
        expect(libelle).toBe('Mémoriser le dossier Travaux et les Archives entre les sessions');
        expect(entree('preferences')).toContain(`« ${libelle} »`);
    });

    it('etapes-config : plus de résumés redits ; la question #1038 vient avant d\'enregistrer', () => {
        const t = entree('etapes-config');
        expect(t).not.toMatch(/résumés|n\/5 configurés/);
        expect(t).toContain('avant d\'enregistrer le groupe-cours');
    });

    it('cours : la nature dit les mots du menu, lus dans js/mots-nature.js', () => {
        const mots = [...lire('js', 'mots-nature.js').matchAll(/^\s*nature: '([^']+)'/gm)].map((m) => m[1]);
        expect(mots).toEqual(['Enseignement', 'Orthopédagogie', 'Centre d’aide']);   // ↻ 10 déc. 2026, lot A du centre d'aide : un troisième mot au menu
        const t = entree('cours');
        // ↻ 10 déc. 2026 (services d'aide) : le menu où l'on choisit dit le TYPE, « Services adaptés », dont l'orthopédagogie est la spécialité.
        const typeAdaptes = lire('js', 'mots-nature.js').match(/typeAdaptes: '([^']+)'/)[1];
        for (const mot of mots.map((m) => (m === 'Orthopédagogie' ? typeAdaptes : m))) expect(t).toContain(`« ${mot} »`);
        expect(t).not.toContain('cours ou service');
        expect(t).toContain('les autres champs sont facultatifs');
    });

    it('presences-calendrier : le clic vaut pour le « jour de cours régulier » de la légende', () => {
        const legende = lire('js', 'calendrier-vue.js').match(/<strong>(Jour de cours [^<]+)<\/strong>/)[1];
        expect(legende).toBe('Jour de cours régulier');
        expect(entree('presences-calendrier')).toContain(`Un clic sur un ${legende.toLowerCase()} ouvre`);
    });

    it('archivage : ni la première phrase ni « Quand clore ? » ne disent qu\'on commence un nouveau trimestre après', () => {
        expect(entree('archivage')).not.toMatch(/commencer un nouveau/);
    });
});
