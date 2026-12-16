import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JSDOM } from 'jsdom';

// LES MOTS DU COMPTEUR DE PAGES ET DE LA SÉCURITÉ (1.278, 16 déc. 2026) — validés par Grégoire, mot pour mot.
// Sources : plans de travail/CADRAGE-2026-12-16-mesure-usage-plausible.md § 7 (6 h 23, 6 h 33, 6 h 44) ;
// plans de travail/ANALYSE-2026-12-16-acces-tiers-aux-donnees-locales.md § 7 (7 h 13, 7 h 21, 8 h 17).
//
// LE RISQUE : avec le compteur, six phrases de l'application devenaient fausses (« Rien ne quitte ton appareil »,
// « c'est la seule information que tu transmets »…). Elles ne doivent pas revenir, et les mots validés ne doivent pas
// glisser (« compteur » et « page », jamais « écran », « suivi » ni « rien ne sort du navigateur »).

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const lire = (...p) => readFileSync(path.join(racine, ...p), 'utf8');
const html = lire('index.html');
const doc = new JSDOM(html).window.document;
const net = (s) => String(s).replace(/ /g, ' ').replace(/’/g, '\'').replace(/\s+/g, ' ').trim();
const texteDe = (id) => net(doc.getElementById(id).textContent);

const LIEN = '<button type="button" class="apropos-lien-texte" data-action="ouvrirAideCompteur">En savoir plus</button>';

describe('le texte complet du compteur, dans Aide › Codex et archives › « Ce qui sort de l’application »', () => {
    const COMPTEUR = 'Luciole a seulement un compteur, comme celui qui compte les passages à l\'entrée d\'une bibliothèque. Il sert à voir quelles parties de l\'application servent le plus et lesquelles restent dans l\'ombre, pour savoir quoi améliorer. Il reçoit le nom de la page que tu ouvres ou du geste que tu fais, jamais ce qu\'elle contient. Il n\'utilise aucun cookie, ne recueille aucune information personnelle et ne peut pas savoir qui tu es. Tu peux l\'éteindre dans Préférences.';

    it('sous l’intertitre « Le compteur de pages », mot pour mot, après les trois gestes', () => {
        const carte = doc.getElementById('accordeon-aide-ce-qui-sort');
        const titre = carte.querySelector('h4#aide-compteur-de-pages');
        expect(net(titre.textContent)).toBe('Le compteur de pages');
        expect(net(titre.nextElementSibling.textContent)).toBe(COMPTEUR);
        expect(titre.nextElementSibling.nextElementSibling).toBeNull();
        expect(texteDe('accordeon-aide-ce-qui-sort').indexOf('« Signaler »')).toBeLessThan(texteDe('accordeon-aide-ce-qui-sort').indexOf('Le compteur de pages'));
    });

    it('la première phrase de la carte parle des données ; « Rien ne quitte ton appareil » est parti de l’application', () => {
        expect(texteDe('accordeon-aide-ce-qui-sort')).toContain('Tes données ne quittent pas ton appareil sans un geste de ta part. En plus du codex et des archives, trois gestes font sortir des données.');
        expect(net(html)).not.toContain('Rien ne quitte ton appareil');
    });

    it('les mots écartés par Grégoire n’y sont pas', () => {
        const bloc = net(doc.getElementById('aide-compteur-de-pages').nextElementSibling.textContent);
        expect(bloc).not.toMatch(/écran|suivi|surveill|observ|rien ne sort/i);
    });
});

describe('l’À propos de l’accueil : la quatrième colonne', () => {
    const accueil = lire('js', 'accueil.js');

    it('mot pour mot (6 h 44), avec « En savoir plus » après la dernière phrase', () => {
        expect(accueil).toContain('<h3 class="apropos-intertitre">Un accès sécuritaire</h3>\n                    <p>Comme Luciole est en développement, son accès est réservé. Tu donnes ton adresse courriel et le service de sécurité Cloudflare t’envoie un code pour entrer. Tes données Luciole ne transitent par <strong>aucun serveur</strong> : elles demeurent localement dans ton navigateur, protégées par ton mot de passe de session et tes sauvegardes. Seul un compteur de pages, sans cookie, relève les pages ouvertes pour voir quoi améliorer. ' + LIEN + '</p>');
    });

    it('« la seule information que tu transmets » est parti', () => {
        expect(accueil).not.toContain('seule information que tu transmets');
    });
});

describe('les autres phrases corrigées', () => {
    it('Réglages › À propos : « Aucune donnée d’étudiant·e ne quitte ton appareil »', () => {
        expect(texteDe('reglages-a-propos')).toContain('Aucune donnée d\'étudiant·e ne quitte ton appareil');
        expect(texteDe('reglages-a-propos')).not.toContain('Aucune donnée ne quitte ton appareil');
    });

    it('Aide › Commencer : la réponse à « Où vont tes données ? » nomme l’exception et y mène', () => {
        expect(html).toContain('aucun serveur ne les reçoit. Seul un compteur de pages, sans cookie, fait exception. ' + LIEN + ' Une fois la page ouverte,');
    });

    it('Réglages › Données et son infobulle : « envoyées nulle part », plus « Aucune donnée envoyée sur internet »', () => {
        expect(texteDe('reglages-donnees')).toContain('Sécurité : Tes données ne sont envoyées nulle part');
        expect(net(html)).not.toMatch(/Aucune donnée (n'est )?envoyée sur internet/);
        const infobulles = lire('js', 'accompagnement-contenu-hover.js');
        expect(infobulles).toContain('\'Tes données restent sur ton appareil (stockage local) : elles ne sont envoyées nulle part.\'');
        expect(infobulles).not.toMatch(/envoyée sur internet/);
    });
});

describe('« Éteindre le compteur », dans Réglages › Préférences', () => {
    it('une case décochée d’office, au libellé validé, branchée sur le module', () => {
        const caseEteindre = doc.querySelector('#reglages-preferences input#pref-compteur-eteint');
        expect(caseEteindre.type).toBe('checkbox');
        expect(caseEteindre.hasAttribute('checked')).toBe(false);
        expect(caseEteindre.getAttribute('data-on-change')).toBe('basculerCompteurDePages');
        expect(net(caseEteindre.closest('label').textContent)).toBe('Éteindre le compteur');
        expect(net(caseEteindre.closest('.carte').querySelector('h3').textContent)).toBe('Compteur de pages');
        expect(lire('js', 'mesure-usage.js')).toMatch(/window\.basculerCompteurDePages = basculerCompteurDePages;/);
    });

    it('les trois « En savoir plus » mènent à la carte de l’Aide, qui existe', () => {
        expect((html.split(LIEN).length - 1) + (lire('js', 'accueil.js').split(LIEN).length - 1)).toBe(3);
        const module = lire('js', 'mesure-usage.js');
        expect(module).toMatch(/window\.ouvrirAideCompteur = ouvrirAideCompteur;/);
        expect(module).toMatch(/afficherSousSection\('aide-codex-archives'\)/);
        expect(module).toMatch(/getElementById\('accordeon-aide-ce-qui-sort'\)/);
        expect(module).toMatch(/getElementById\('aide-compteur-de-pages'\)/);
        expect(doc.querySelector('#aide-codex-archives #accordeon-aide-ce-qui-sort #aide-compteur-de-pages')).not.toBeNull();
    });
});

describe('les textes de sécurité (16 déc. 2026)', () => {
    it('« Qui est responsable des données de mes étudiant·es ? » : une entrée de l’Aide, quatre paragraphes, mot pour mot', () => {
        const carte = doc.getElementById('accordeon-aide-qui-est-responsable');
        expect(net(carte.querySelector('h3').textContent).replace(/^▼ /, '')).toBe('Qui est responsable des données de mes étudiant·es ?');
        expect([...carte.querySelectorAll('.accordeon-contenu > p')].map((p) => net(p.textContent))).toEqual([
            'Toi, comme pour le reste de ton travail d\'enseignant·e. Le tableur où tu calcules tes notes est sous ta responsabilité ; les copies de travaux que tu ramènes à la maison aussi. Les données que tu recueilles, traites et gardes dans Luciole sont de même nature : des renseignements personnels et confidentiels, qui demandent le même soin.',
            'Luciole les garde sur ton appareil et ne les envoie à personne. Elle ne peut donc ni les voir, ni les récupérer, ni les protéger à ta place. Comme pour ton tableur : appareil verrouillé par un mot de passe, disque chiffré, codex rangés en lieu sûr, et aucune extension ni aucun assistant IA dans le navigateur où tu ouvres Luciole, sauf en mode anonymisé.',
            'En cas de perte ou de fuite (appareil volé, codex envoyé à la mauvaise personne), fais comme pour un tableur égaré : préviens le responsable de la protection des renseignements personnels de ton cégep.',
            'Fais aussi le ménage : supprime les codex dont tu n\'as plus besoin, et garde assez d\'espace libre pour que ton navigateur puisse travailler.'
        ]);
        expect(net(carte.textContent)).not.toMatch(/documents personnels/);
    });

    it('la fenêtre du codex à part dit quoi faire de cette copie', () => {
        expect(lire('js', 'codex.js')).toContain('\'Quand tu n\\\'en as plus besoin, mets ce codex à la corbeille : garder toutes les copies encombre ton disque et multiplie les risques de fuite.\'');
    });
});
