import { webkit } from '@playwright/test';
const b = await webkit.launch(); console.log('SONDE WebKit ' + b.version() + ' ' + process.platform);
for (const o of [{}, { hasTouch: true }, { hasTouch: true, isMobile: true }]) {
    const c = await b.newContext(o), p = await c.newPage(); await p.setContent('<meta name="viewport" content="width=device-width">');
    console.log('SONDE ' + JSON.stringify(o) + ' ' + JSON.stringify(await p.evaluate(() => Object.fromEntries(['(pointer: coarse)', '(any-pointer: coarse)', '(pointer: fine)', '(hover: hover)', '(hover: none)'].map((m) => [m, matchMedia(m).matches]).concat([['points', navigator.maxTouchPoints], ['ontouchstart', 'ontouchstart' in window]])))));
    await c.close();
}
await b.close();
