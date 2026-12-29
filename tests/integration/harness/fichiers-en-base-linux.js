// LES FICHIERS EN BASE, SOUS LE WEBKIT DE LINUX (29 déc. 2026).
//
// Le WebKit que Playwright fournit pour Linux refuse un Blob dans IndexedDB (« IndexedDB transaction error ») ; Safari et
// le WebKit du Mac le gardent. Sans ce relais, tout essai qui pose une photo rougit sur GitHub et dans le nuage, sans rien
// dire de l'app. Les octets sont donc rangés à la place du Blob, dans la MÊME base : un rechargement les retrouve.
//
// CE QU'IL NE JUGE PAS : le rangement d'un Blob lui-même. Le Mac le juge, où ce relais ne fait rien.

/** À appeler avant `goto`, sur chaque page (un appareil neuf compris). Sans effet hors du WebKit de Linux. */
export async function fichiersEnBaseSousLinux(page) {
    if (process.platform !== 'linux' || page.context().browser().browserType().name() !== 'webkit') return;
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
