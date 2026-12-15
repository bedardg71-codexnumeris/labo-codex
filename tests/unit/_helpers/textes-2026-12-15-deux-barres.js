// =======================================================================
// LES RETOUCHES DU LOT C DE LA 1.276 (15 DÉC. 2026) : TROIS PHRASES DE PARCOURS SUIVENT LA DEUXIÈME BARRE
// =======================================================================
// Les sentinelles des parcours exigent les mots des consignes de novembre, mot pour mot. Le lot C en réécrit trois : la
// palette « Paramètres » n'existe plus avec une copie ouverte, son verrou et ses menus sont dans la deuxième barre. Les
// phrases neuves sont au tableau du lot C de `plans de travail/TEXTES-2026-12-15-deux-barres.md` (D36 à D38, VALIDÉES
// par Grégoire le 14 déc. à 22 h 08). Elles sont RECOPIÉES ici, pas lues dans ce tableau : `plans de travail/**` est un chemin que la CI ignore
// (`sentinelle-ci-paths-ignore`), un test qui le lirait ne serait pas rejoué quand il change. Si Grégoire retouche une
// de ces phrases, elle change ici, au tableau et dans le parcours, ensemble.
const VERROU = "Touche le cadenas « Verrouiller », dans la barre, à côté d'« Évaluer ▾ »";
export const RETOUCHES_LOT_C = {
    D36: { avant: 'Touche le cadenas « Verrouiller », en haut de la palette « Paramètres »', apres: VERROU },
    D37: { avant: 'Dans la palette « Paramètres », ce que porte', apres: 'Dans le menu « Paramètres » de la barre, ce que porte' },
    D38: { avant: 'Touche le cadenas « Verrouiller », en haut de « Paramètres »', apres: VERROU }
};

/**
 * Ce que la consigne de novembre attend, une fois la retouche `numero` posée : chaque chaîne qui porte la phrase d'avant
 * porte celle d'après. `fois` : le nombre de remplacements attendus (une retouche qui ne trouve pas sa ligne rougit).
 */
export function retoucherLotC(attendu, numero, fois) {
    const r = RETOUCHES_LOT_C[numero];
    let faites = 0;
    const poser = (v) => {
        if (typeof v === 'string') { if (v.includes(r.avant)) { faites++; return v.replace(r.avant, r.apres); } return v; }
        if (Array.isArray(v)) return v.map(poser);
        if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, poser(x)]));
        return v;
    };
    const out = poser(attendu);
    if (faites !== fois) throw new Error('retouche ' + numero + ' du lot C : ' + faites + ' ligne(s) trouvée(s), ' + fois + ' attendue(s)');
    return out;
}
