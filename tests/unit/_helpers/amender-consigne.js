// =======================================================================
// UNE CONSIGNE AMENDÉE PAR UNE VERSION ULTÉRIEURE (1.291, 24 déc. 2026)
// =======================================================================
// Les sentinelles des parcours lisent la consigne d'origine, mot pour mot. Quand une version ultérieure change une
// phrase validée, la consigne d'origine n'est pas réécrite (elle reste la trace de ce qui a été validé ce jour-là) :
// la sentinelle lui applique la liste des amendements, datés et sourcés, puis compare comme avant, dans les deux sens.
//
// Chaque amendement est { avant, apres, fois? } : `avant` doit se trouver EXACTEMENT `fois` fois (une, par défaut) dans
// le texte, sinon l'amendement rougit : un amendement qui ne mord plus est une vérification perdue, pas un détail.
// `avant` peut être une expression régulière globale (alors `fois` est exigé).
export function amender(texte, amendements) {
    let t = texte;
    for (const a of amendements) {
        const fois = a.fois === undefined ? 1 : a.fois;
        let vues;
        if (a.avant instanceof RegExp) {
            if (!a.avant.global) throw new Error('amendement : une expression régulière doit être globale');
            if (a.fois === undefined) throw new Error('amendement : `fois` est exigé avec une expression régulière');
            vues = (t.match(a.avant) || []).length;
        } else {
            vues = t.split(a.avant).length - 1;
        }
        if (vues !== fois) throw new Error(`amendement « ${String(a.avant).slice(0, 60)}… » : attendu ${fois} fois, trouvé ${vues}`);
        t = a.avant instanceof RegExp ? t.replace(a.avant, a.apres) : t.split(a.avant).join(a.apres);
    }
    return t;
}
