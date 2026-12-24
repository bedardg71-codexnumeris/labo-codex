/**
 * SENTINELLE — #439, les deux guides pédagogiques manquants (lot D de la 1.301, 24 déc. 2026).
 *
 * `GUIDES_PEDAGOGIQUES` passe de cinq à sept guides : « pan-rrec » (cadre réglementaire, 4 pages) et
 * « enseignement-explicite » (4 pages). Les deux étaient rédigés depuis mai ; l'application a changé depuis.
 * Ce que le banc tient, sur le guide OUVERT (le module joué dans un vrai DOM, page par page) :
 *   1. les sept guides s'ouvrent ; les deux neufs comptent quatre pages titrées ;
 *   2. RREC — la phrase de l'art. 27 est citée mot pour mot (vérifiée le 24 déc. 2026 sur le règlement déposé
 *      par Grégoire, à jour au 1er septembre 2026 ; l'officiel écrit « 60% », le guide « 60 % ») ;
 *   3. RREC — le REGISTRE (décision de Grégoire, 29 mai 2026) : jamais « garantir » ; « certifier » n'a pour
 *      sujet que la PAN, ou l'application À LA NÉGATIVE ;
 *   4. les deux guides décrivent l'application d'aujourd'hui : ni « Labo Codex », ni « Plan de la leçon », ni
 *      préférence par défaut, ni « Modelage » ; les cinq étapes portent les noms des blocs de la palette ; les
 *      pratiques nommées existent au registre des familles ;
 *   5. les portes : un bouton dans Conception › Pratiques de notation (RREC), la fiche du glossaire (Enseignement
 *      explicite) ; « som » et « pan » restent sans porte (décision du 21 nov. 2026, sentinelle 302).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';
import { tranche } from './_helpers/tranche.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const racine = path.resolve(__dirname, '..', '..');
const lire = (f) => readFileSync(path.join(racine, f), 'utf8');
const indexHtml = lire('index.html');

/** Ouvre un guide dans un vrai DOM et rend ses pages : { surtitre, pages: [{ titre, html, texte }] }, ou null. */
function ouvrir(id) {
    const dom = new JSDOM('<body><div id="guide-pedagogique-panel" style="display:none"></div></body>');
    const { window } = dom;
    window.console = { warn() {}, error() {} };
    // eslint-disable-next-line no-new-func
    new Function('window', 'document', 'console', 'setTimeout', lire('js/guides-pedagogiques.js'))(window, window.document, window.console, () => 0);
    window.ouvrirGuidePedagogique(id);
    const panel = window.document.getElementById('guide-pedagogique-panel');
    if (!panel.querySelector('.guide-pedagogique-contenu')) return null;
    const pages = [];
    const total = panel.querySelectorAll('.guide-pedagogique-dot').length;
    for (let i = 0; i < total; i++) {
        const corps = panel.querySelector('.guide-pedagogique-corps');
        pages.push({ titre: panel.querySelector('.guide-pedagogique-titre').textContent, html: corps.innerHTML, texte: corps.textContent.replace(/\u00a0/g, ' ') });
        if (i < total - 1) panel.querySelector('.guide-pedagogique-suiv').click();
    }
    return { surtitre: panel.querySelector('.guide-pedagogique-surtitre').textContent, pages };
}
const toutLeTexte = (guide) => guide.pages.map((p) => p.titre + '\n' + p.texte).join('\n');

describe('#439 · sept guides, dont deux neufs de quatre pages', () => {
    it('les sept guides s\'ouvrent, et un identifiant inconnu n\'ouvre rien', () => {
        ['solo', 'acp', 'rai', 'som', 'pan', 'pan-rrec', 'enseignement-explicite'].forEach((id) => expect(ouvrir(id), id).toBeTruthy());
        expect(ouvrir('guide-qui-n-existe-pas')).toBeNull();
    });

    it('« pan-rrec » et « enseignement-explicite » : quatre pages, chacune titrée et pleine', () => {
        for (const id of ['pan-rrec', 'enseignement-explicite']) {
            const guide = ouvrir(id);
            expect(guide.pages, id).toHaveLength(4);
            guide.pages.forEach((p, i) => {
                expect(p.titre.length, id + ' p. ' + (i + 1)).toBeGreaterThan(10);
                expect(p.texte.length, id + ' p. ' + (i + 1)).toBeGreaterThan(400);
            });
        }
        expect(ouvrir('pan-rrec').surtitre).toBe('Cadre réglementaire (RREC)');
        expect(ouvrir('enseignement-explicite').surtitre).toBe('Guide Enseignement explicite');
    });
});

describe('#439 · le guide du cadre réglementaire (RREC)', () => {
    const guide = ouvrir('pan-rrec');
    const texte = toutLeTexte(guide);

    // 24 déc. 2026, 10 h 31 (Grégoire) : chaque renvoi vérifié sur le règlement qu'il a déposé (C-29, r. 4, à jour
    // au 1er septembre 2026) et précisé à l'alinéa. Les citations entre guillemets sont celles du règlement.
    it('cite les art. 27, 20 et 1 mot pour mot, à l\'alinéa près, et date le texte en référence', () => {
        expect(texte).toContain('« La note traduisant l\'atteinte minimale des objectifs d\'un cours est de 60 % » (art. 27, 2e alinéa)');
        expect(texte).toContain('« L\'apprentissage est évalué pour chaque cours et pour l\'ensemble du programme » (art. 27, 1er alinéa)');
        expect(texte).toContain('« les modalités d\'évaluation des apprentissages »');
        expect(texte).toContain('« compétence, habileté ou connaissance, à acquérir ou à maîtriser »');
        expect(texte).toContain('« niveau de performance considéré comme le seuil à partir duquel on reconnaît qu\'un objectif est atteint » (art. 1)');
        expect(texte).toContain('Politique institutionnelle d\'évaluation des apprentissages (art. 25, 1er alinéa)');
        expect(texte).toContain('(art. 21 à 23.1)');
        expect(guide.pages[0].texte).toContain('(RLRQ, chapitre C-29, r. 4), à jour au 1er septembre 2026, art. 1, 20, 25, 27, 28, 30 et 32');
    });

    it('nomme la « pratique cumulative habituelle », sans la juger (Grégoire, 24 déc. 2026)', () => {
        expect(guide.pages[0].texte).toContain('La pratique cumulative habituelle additionne les résultats pondérés');
        expect(texte).not.toMatch(/traditionnel|sommative (traditionnelle|classique)|moyenner|réellement atteinte|mesure mieux|tirée vers le bas|pèse autant|faciliter la transition/i);
        expect(texte).toContain('tout comme la pratique cumulative');
    });

    it('les guides « som » et « pan » disent aussi « cumulative habituelle », et ne jugent hors citation du Conseil', () => {
        const som = toutLeTexte(ouvrir('som'));
        const pan = toutLeTexte(ouvrir('pan'));
        expect(som).toContain('La pratique cumulative habituelle calcule une moyenne pondérée');
        expect(pan).toContain('La pratique cumulative habituelle calcule une moyenne pondérée');
        [som, pan].forEach((t) => {
            expect(t).not.toMatch(/traditionnel|sommative classique|punit|moyenner tout le parcours|facilite la transition/i);
        });
        expect(pan).toContain('Ce que le Conseil écrit du cumul');
    });

    // Grégoire, 24 déc. 2026, 11 h 08 : on ne juge pas la pratique cumulative, on RÉFÈRE au rapport du Conseil
    // (Évaluer pour que ça compte vraiment, 2018), qu'il a déposé. Chaque citation est vérifiée sur ce fichier et
    // porte sa page (folio imprimé).
    it('les citations du Conseil portent leur page, et les jugements non attribués sont partis', () => {
        const som = toutLeTexte(ouvrir('som'));
        const pan = toutLeTexte(ouvrir('pan'));
        expect(som).toContain('particulièrement pénalisés par le cumul de points » (p. 10)');
        expect(som).toContain('C\'est ce qui explique en partie pourquoi la tradition du cumul de points s\'est perpétuée » (p. 10)');
        expect(som).toContain('« ne témoigne pas fidèlement des acquis d\'une personne qui a connu un début difficile »');
        expect(som).toContain('(Scallon, 2015, cité dans CSE, 2018, p. 10)');
        expect(pan).toContain('sont les deux finalités essentielles que nos travaux ont permis de dégager » (p. 6)');
        expect(pan).toContain('est une condition essentielle à son efficacité » (p. 8)');
        expect(pan).toContain('(Astolfi, 1997, cité p. 7)');
        expect(pan).toContain('correspond à des niveaux de maîtrise » (p. 20)');
        expect(pan).toContain('Lafortune et Allal (2008)');
        expect(pan).toContain('les plus récentes » (p. 19)');
        [som, pan].forEach((t) => {
            expect(t).not.toMatch(/irritant|sans détour|tire vers le bas|quel problème|remet en cause|faute à pénaliser|te gêne|sortir du cumul/i);
        });
    });

    it('REGISTRE — jamais « garantir », à aucune forme', () => {
        expect(texte).not.toMatch(/garanti/i);
    });

    it('REGISTRE — « certifier » n\'a pour sujet que la PAN, ou l\'application à la négative', () => {
        const permises = [
            'certifier la maîtrise démontrée',                     // ce que propose une PAN (p. 1)
            'L\'application cadre, elle ne certifie pas.',          // l'application, à la négative (p. 3)
            'elle certifie la maîtrise atteinte',                    // une PAN bien tenue (p. 4)
            'la note certificative s\'établit à la fin'             // la Dénotation (p. 4)
        ];
        let reste = texte;
        permises.forEach((phrase) => {
            expect(reste, phrase).toContain(phrase);
            reste = reste.split(phrase).join('');
        });
        expect(reste).not.toMatch(/certifi/i);
        // Et l'application ne « déclare » rien conforme, ne « vérifie » rien à la place de l'enseignant·e.
        expect(texte).toContain('elle ne déclare pas ta pratique « conforme »');
        expect(texte).toContain('L\'application ne le vérifie pas à ta place.');
        expect(texte).not.toMatch(/(l'application|Luciole)[^.]{0,80}(assure|certifie) (ta|la) conformité/i);
    });

    it('les verbes du registre sont là : aider, cadrer, aligner', () => {
        expect(texte).toMatch(/Luciole t'aide à rester dans le cadre/);
        expect(texte).toMatch(/comment Luciole te cadre/);
        expect(texte).toMatch(/alignée d'emblée sur le 2e alinéa de l'art\. 27/);
    });

    it('les pratiques nommées à la page 4 existent au registre des familles', () => {
        const registre = lire('js/pratiques/pratique-registre.js') + lire('js/pratiques/construction-attributs.js') + lire('js/pratiques/pratiques-predefines.js');
        const nommees = Array.from(guide.pages[3].html.matchAll(/<li><strong>([^<]+)<\/strong>/g)).map((m) => m[1]);
        expect(nommees).toEqual(['Par standards', 'Par spécifications', 'Dénotation', 'Hybride', 'Cumulative']);
        nommees.forEach((nom) => expect(registre, nom).toContain(nom));
        // Les noms de mai, que l'écran ne montre plus.
        ['PAN-Standards', 'PAN-Spécifications', 'PAN-Maîtrise', 'PAN-Portfolio', 'Sommative classique'].forEach((vieux) => expect(texte, vieux).not.toContain(vieux));
    });

    it('le « Seuil minimal de réussite » est bien le mot de l\'échelle, et la note de passage vaut 60 %', () => {
        expect(texte).toContain('« Seuil minimal de réussite »');
        expect(lire('js/echelles.js')).toContain('Seuil minimal de réussite');
        expect(lire('js/interpretation-config.js')).toMatch(/const NOTE_DE_PASSAGE = 0\.60;/);
    });
});

describe('#439 · le guide Enseignement explicite', () => {
    const guide = ouvrir('enseignement-explicite');
    const texte = toutLeTexte(guide);

    it('les cinq étapes portent les noms des blocs de la palette d\'Alignement, dans l\'ordre', () => {
        const zone = tranche(indexHtml, 'data-zone="explicite"', 'planif-palette-memo-zone');
        const blocs = Array.from(zone.matchAll(/class="planif-palette-btn"[^>]*>\s*<span[^>]*><\/span>([^<]+)<\/button>/g)).map((m) => m[1].trim());
        expect(blocs).toEqual(['Ouverture', 'Modélisation', 'Pratique guidée', 'Pratique autonome', 'Clôture']);
        const etapes = Array.from(guide.pages[1].html.matchAll(/<h4>\d\. ([^<]+)<\/h4>/g)).map((m) => m[1]);
        expect(etapes).toEqual(blocs);
        expect(guide.pages[3].texte).toContain('Ouverture, Modélisation, Pratique guidée, Pratique autonome, Clôture');
    });

    it('il ne décrit plus la case, la page ni la préférence disparues', () => {
        ['Plan de la leçon', 'par défaut', 'Réglages', 'coche', 'automatiquement', 'Modelage'].forEach((mort) => expect(texte, mort).not.toContain(mort));
        // S2 de la consigne : aucune préférence créée.
        expect(lire('js/preferences.js')).not.toContain('enseignementExpliciteDefaut');
        expect(indexHtml).not.toContain('v2-pref-ee-defaut');
    });

    it('la référence est celle du plan', () => {
        expect(guide.pages[0].texte).toContain('Gauthier, C., Bissonnette, S., & Richard, M.');
        expect(guide.pages[0].texte).toContain('Enseignement explicite et réussite des élèves : la gestion des apprentissages');
    });
});

describe('#439 · les deux guides parlent l\'application d\'aujourd\'hui', () => {
    it('ni l\'ancien nom, ni la flèche de chemin, ni « élève », ni « tableau de bord »', () => {
        for (const id of ['pan-rrec', 'enseignement-explicite']) {
            const guide = ouvrir(id);
            const texte = guide.pages.map((p) => p.titre + '\n' + p.texte.replace(/Enseignement explicite et réussite des élèves/, '')).join('\n');
            expect(texte, id).not.toContain('Labo Codex');
            expect(texte, id).not.toContain('→');
            expect(texte, id).not.toMatch(/élève/i);
            expect(texte, id).not.toMatch(/tableau de bord/i);
            expect(texte, id).not.toMatch(/\bl'app\b/);
            expect(texte, id).toContain('Luciole');
        }
    });

    it('les chemins nommés sont ceux des onglets : Conception › Pratiques, Conception › Alignement', () => {
        expect(ouvrir('pan-rrec').pages[3].texte).toContain('Va dans Conception › Pratiques.');
        expect(ouvrir('enseignement-explicite').pages[3].texte).toContain('Va dans Conception › Alignement.');
        const config = lire('js/config.js');
        expect(config).toContain("label: 'Conception'");
        expect(config).toContain("label: 'Pratiques'");
        expect(config).toMatch(/label: 'Alignement'/);
    });
});

describe('#439 · les portes', () => {
    it('Conception › Pratiques de notation porte le bouton du guide RREC, et lui seul', () => {
        const page = tranche(indexHtml, '<div id="conception-pratiques-notation"', 12000);
        const dom = new JSDOM('<body>' + page + '</body>').window.document;
        const boutons = Array.from(dom.querySelectorAll('[data-action="ouvrirGuidePedagogique"]'));
        expect(boutons.map((b) => b.dataset.param)).toEqual(['pan-rrec']);
        expect(boutons[0].textContent.trim()).toBe('Cadre réglementaire');
        expect(boutons[0].classList.contains('option-accompagnement-guide-btn')).toBe(true);
        expect(boutons[0].querySelector('img').getAttribute('src')).toBe('icons/luciole/guide.svg');
    });

    it('chaque porte d\'index.html et chaque fiche du glossaire mène à un guide qui s\'ouvre', () => {
        const dIndex = Array.from(indexHtml.matchAll(/data-action="ouvrirGuidePedagogique" data-param="([^"]+)"/g)).map((m) => m[1]);
        const dGlossaire = Array.from(lire('js/accompagnement-contenu-terme.js').matchAll(/^\s+guide: '([^']+)'/gm)).map((m) => m[1]);
        expect(dIndex).toContain('pan-rrec');
        expect(dGlossaire).toContain('enseignement-explicite');
        Array.from(new Set([...dIndex, ...dGlossaire])).forEach((id) => expect(ouvrir(id), id).toBeTruthy());
    });

    it('la fiche « Enseignement explicite (5 phases) » du glossaire ouvre le guide', () => {
        const fiche = tranche(lire('js/accompagnement-contenu-terme.js'), "'enseignement-explicite-5-phases': {", "'som-sommative': {");
        expect(fiche).toMatch(/guide: 'enseignement-explicite'/);
    });
});

describe('#439 · zéro-dette : le plan maître ne porte plus les pages PAN remplacées', () => {
    it('le § 5.2 renvoie au plan RREC et au module, sans les quatre pages de mai', () => {
        const plan = lire('Plan Accompagnement/PLAN_guides_pedagogiques.md');
        const s52 = tranche(plan, '### 5.2 Contenu des 4 pages', '## 6. Points d\'accès aux nouveaux guides');
        expect(s52).toContain('PLAN_guide_PAN_refonte_RREC.md');
        expect(s52).toContain('js/guides-pedagogiques.js');
        ['PAN-Maîtrise', 'PAN-Portfolio', 'inertie négative', 'Jeton de plagiat'].forEach((vieux) => expect(s52, vieux).not.toContain(vieux));
        expect(s52.length).toBeLessThan(1500);
    });
});

// Grégoire, 24 déc. 2026, 11 h 17 : les textes de référence (RREC, Loi sur l'accès, Loi 25, règlement sur
// l'anonymisation, rapport du Conseil) entrent dans la bibliographie de l'Aide, avec leur lien officiel. Chaque
// lien a été ouvert le 24 déc. avant d'être écrit.
describe('Aide › Ressources · la bibliographie porte les textes officiels et leurs liens', () => {
    const biblio = tranche(lire('index.html'), 'id="accordeon-aide-ressources"', 'fin accordeon-contenu ressources');

    it.each([
        ['Règlement sur le régime des études collégiales', 'https://www.legisquebec.gouv.qc.ca/fr/document/rc/C-29,%20r.%204'],
        ['Loi sur l\'accès aux documents des organismes publics et sur la protection des renseignements personnels', 'https://www.legisquebec.gouv.qc.ca/fr/document/lc/A-2.1'],
        ['Règlement sur l\'anonymisation des renseignements personnels', 'https://www.legisquebec.gouv.qc.ca/fr/document/rc/A-2.1,%20r.%200.1'],
        ['Loi modernisant des dispositions législatives en matière de protection des renseignements personnels', 'https://www.publicationsduquebec.gouv.qc.ca/fileadmin/Fichiers_client/lois_et_reglements/LoisAnnuelles/fr/2021/2021C25F.PDF'],
        ['Évaluer pour que ça compte vraiment', 'https://www.cse.gouv.qc.ca/publications/evaluer-compte-vraiment-rebe-16-18-50-0508/']
    ])('%s', (titre, lien) => {
        expect(biblio).toContain(titre);
        expect(biblio).toContain('<a href="' + lien + '" target="_blank" rel="noopener noreferrer"');
    });
});
