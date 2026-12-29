// =======================================================================
// LE JOURNAL D'UN ÉCHEC (29 DÉCEMBRE 2026)
// =======================================================================
// Trois essais rougissent rarement, sans cause établie (#1344, #1296, #1357), et leur message ne disait que « reçu : 0 ».
// Quand le passage enveloppé échoue, l'erreur garde son texte et reçoit, à la suite, ce que la page montrait à ce moment.
// Rien d'autre ne change : ni la condition, ni son délai ; l'échec reste un échec.

/** Ce que la page montrait : le focus, le défilement, la bulle, les avis, les champs nommés, ce qui est sous leur centre. */
function relever(selecteurs) {
    const court = (t) => (t || '').replace(/\s+/g, ' ').trim().slice(0, 120);
    const nom = (e) => (e ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).join('.') : '') : 'rien');
    const cadre = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round).join(', '); };
    const bulle = document.getElementById('parcours-bulle');
    const m = window.ParcoursMoteur;
    const contour = m && m.actif && m.actif() && m.placement ? (m.placement() || {}).contour : null;
    return {
        fenetre: innerWidth + ' × ' + innerHeight,
        defilement: Math.round(scrollY) + ' sur ' + (document.documentElement.scrollHeight - innerHeight),
        focus: nom(document.activeElement),
        bulle: bulle && bulle.getClientRects().length ? cadre(bulle) + ' : ' + court(bulle.textContent) : 'aucune',
        designe: contour ? nom(contour) + ' (' + cadre(contour) + ')' : 'rien',
        avis: [...document.querySelectorAll('.notifications-pile > *')].map((n) => court(n.textContent)),
        cibles: Object.fromEntries(selecteurs.map((s) => {
            const e = document.querySelector(s);
            if (!e) return [s, 'absent'];
            const r = e.getBoundingClientRect();
            const dessus = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
            return [s, { cadre: cadre(e), valeur: 'value' in e ? court(String(e.value)) : undefined, inactif: !!e.disabled,
                recouvertPar: dessus && dessus !== e && !e.contains(dessus) ? nom(dessus) : undefined }];
        }))
    };
}

/** Joue `passage` ; s'il échoue, la même erreur, suivie de ce que la page montrait (et de `enPlus`, s'il est donné). */
export async function avecJournal(page, selecteurs, passage, enPlus) {
    try {
        return await passage();
    } catch (erreur) {
        let vu;
        try {
            vu = await page.evaluate(relever, selecteurs);
            if (enPlus) vu.enPlus = await enPlus();
        } catch (e) { vu = 'la page ne répond plus : ' + e.message; }
        const suite = '\n\nCE QUE LA PAGE MONTRAIT À L\'ÉCHEC\n' + JSON.stringify(vu, null, 2);
        erreur.message += suite;
        // Playwright affiche la pile, qui commence par une copie du message : la suite y va aussi.
        if (erreur.stack) erreur.stack = erreur.stack.replace(/\n\s+at /, (debut) => suite + '\n' + debut);
        throw erreur;
    }
}
