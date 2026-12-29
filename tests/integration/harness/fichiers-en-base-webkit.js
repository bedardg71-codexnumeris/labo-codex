// LES FICHIERS EN BASE, SOUS LE WEBKIT DE PLAYWRIGHT (29 déc. 2026).
//
// Playwright ouvre des fenêtres éphémères et WebKit y refuse un Blob dans IndexedDB (« Error preparing Blob/File data to be
// stored in object store »), sous Linux comme sur le Mac : c'est la « famille A » de la base des rouges connus. Le même WebKit
// avec un profil permanent garde le fichier (mesuré sur le Mac). Sans ce relais, tout essai qui pose une photo rougit sans
// rien dire de l'app. Les octets sont donc rangés à la place du Blob, dans la MÊME base : un rechargement les retrouve.
//
// CE QU'IL NE JUGE PAS : le rangement d'un Blob lui-même. Il se vérifie à part, sur le Mac, avec un profil permanent.

/** À appeler avant `goto`, sur chaque page (un appareil neuf compris). Sans effet hors de WebKit. */
export async function fichiersEnBaseSousWebkit(page) {
    if (page.context().browser().browserType().name() !== 'webkit') return;
    await page.addInitScript(() => {
        let laBase;
        Object.defineProperty(window, 'db', {
            configurable: true,
            get: () => laBase,
            set: (base) => {
                laBase = base;
                if (!base || typeof base.storeBlob !== 'function' || base.__enOctets) return;
                base.__enOctets = true;
                const ranger = base.storeBlob, lire = base.getBlob;
                base.storeBlob = async function (e) {
                    if (!(e.blob instanceof Blob)) return ranger.call(this, e);
                    return ranger.call(this, Object.assign({}, e, { blob: null, __octets: await e.blob.arrayBuffer(), __type: e.blob.type }));
                };
                base.getBlob = async function (id) {
                    const e = await lire.call(this, id);
                    if (!e || !e.__octets) return e;
                    const { __octets, __type, ...reste } = e;
                    return Object.assign(reste, { blob: new Blob([__octets], { type: __type }) });
                };
            }
        });
    });
}
