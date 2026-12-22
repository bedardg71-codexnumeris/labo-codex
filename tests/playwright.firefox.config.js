// Config FIREFOX (20 déc. 2026, verdict Firefox dans le nuage ; versée au dépôt le 22 déc.).
//
// Copie de playwright.chromium.config.js pour Firefox. Comme elle, c'est un OUTIL DE
// REPRODUCTION CIBLÉE : la cible de production reste Safari WebKit (playwright.config.js,
// sur le Mac), et la baseline de `scripts/verifier-playwright.mjs` ne se réécrit que
// depuis une passe WebKit réelle. Un vert Firefox est un indice, pas un verdict.
//
//     npx playwright install firefox
//     LANG=C.UTF-8 npx playwright test -c playwright.firefox.config.js <fichier>
//
// ⚠ AUCUNE préférence d'invite ici, exprès : `navigator.storage.persist()` y garde le
// comportement d'un vrai Firefox sans réponse (promesse en attente). Les préférences
// dom.storageManager.prompt.testing / .allow, qui acceptent l'invite d'office, masquent
// le défaut corrigé le 22 déc. 2026 (persist() n'est plus attendu) : ne pas les ajouter.
//
// Limites connues (verdict du 20 déc.) : Playwright ne simule pas le tactile (isMobile)
// sous Firefox ; les motifs d'« erreurs attendues » des specs sont rédigés pour WebKit.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
    testDir: './integration',
    testMatch: '**/*.spec.js',
    fullyParallel: false,
    workers: 1,
    reporter: 'list',
    use: { trace: 'off' },
    projects: [
        {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] }
        }
    ]
});
