// L'ENTRÉE DANS LA DÉMO, POUR LES BANCS — 2 déc. 2026 (assemblage 1.263.0).
// Depuis le 30 nov. 2026, la première entrée dans la démo ne montre plus la fenêtre « Données démo » mais UNE bulle du
// moteur des parcours, « Tu es dans la démo » (js/accueil.js ; jugée par entree-demo-2026-11-30.spec.js). Elle ne bloque
// rien, mais elle revient à chaque entrée tant qu'aucun de ses deux boutons n'est touché. Un banc qui entre dans la démo
// pour juger autre chose la ferme ici, par le geste de la personne : « Explorer seul·e ». Un seul geste, un seul endroit :
// si la bulle change encore, c'est ce fichier qui suit, pas chaque banc.
import { expect } from '@playwright/test';

/** Touche « Explorer seul·e » dans la bulle d'entrée de la démo, et attend qu'elle soit partie. */
export async function explorerSeul(page) {
    const bulle = page.locator('#parcours-bulle');
    await bulle.getByRole('button', { name: 'Explorer seul·e' }).click({ timeout: 30000 });
    await expect(bulle).toHaveCount(0);
}
