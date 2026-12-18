// Ícono y pantalla de inicio de las dos apps, desde el isotipo de Acuarius.
//
//   node herramientas/iconos.mjs
//
// Todo sale de UN dibujo (el isotipo, el mismo de public/isotipo-white.svg en
// el repo de Acuarius) y de UN degradado (el del ícono de la web,
// public/icons/icon-512.png): así el ícono de la tienda, el de la pantalla de
// inicio y el que ya tienen instalado como PWA no se ven como tres marcas.
//
// Se renderiza con el Chromium de Playwright, que vive en el repo de Acuarius
// (aquí no hay dependencias de desarrollo a propósito). Otra ruta con
// PLAYWRIGHT_DESDE=/ruta/a/un/package.json.
//
// Lo que escribe (y nada más):
//   iPhone   ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png  1024, opaco
//            ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732*.png   (3)
//   Android  mipmap-*/ic_launcher.png, ic_launcher_round.png,
//            ic_launcher_foreground.png, ic_launcher_background.png
//            (el arranque de Android lo dibuja el sistema con el color de
//            values/ic_launcher_background.xml y este primer plano)
//            drawable/ic_stat_acuarius.xml  el ícono pequeño de los avisos
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';

const raiz = new URL('..', import.meta.url);
const require = createRequire(process.env.PLAYWRIGHT_DESDE || new URL('../../Acuarius/package.json', import.meta.url));
const { chromium } = require('playwright');

// El isotipo, tal cual public/isotipo-white.svg.
const VB = { x: 414.24, y: 433.92, w: 251.52, h: 212.16 };
const MARCA = 'M 540.71 560.97 C 560.72 560.77 575.57 566.77 583.85 570.22 C 586.92 571.50 589.83 572.85 592.58 574.26 C 601.71 578.92 611.68 569.65 607.76 560.18 C 601.29 545.09 594.98 533.07 590.27 524.69 C 568.25 485.42 556.14 480.76 550.95 479.29 C 547.98 478.44 540.89 476.84 532.56 478.69 C 516.42 482.29 507.24 496.30 494.18 516.88 C 489.64 524.03 483.78 534.16 478.14 547.06 L 471.12 563.37 C 466.87 573.23 477.78 582.74 486.97 577.19 L 490.14 575.27 C 499.39 569.83 517.23 561.20 540.71 560.97 M 624.77 645.62 C 615.81 645.62 607.43 642.66 600.52 637.05 L 591.28 629.54 L 572.92 611.53 C 565.02 603.78 554.61 599.83 541.09 599.45 C 540.55 599.44 540.01 599.43 539.47 599.43 C 525.93 599.43 514.39 604.28 504.17 614.27 L 486.46 631.57 C 477.28 640.54 465.94 645.48 454.53 645.48 C 444.95 645.48 435.89 641.98 428.33 635.33 C 417.38 625.72 412.41 610.89 415.66 597.55 C 421.21 574.78 429.76 551.56 442.55 524.48 C 451.89 504.71 463.83 485.38 479.06 465.36 C 493.64 446.21 515.23 434.92 538.30 434.39 C 538.89 434.37 539.46 434.37 540.04 434.37 C 563.01 434.37 584.57 444.87 599.20 463.19 C 627.07 498.08 646.83 537.78 663.27 591.90 C 668.71 609.82 663.12 627.41 648.70 637.81 C 641.61 642.92 633.33 645.62 624.77 645.62';

// Los colores del ícono de la web: fondo #153EB0 → #152062 en diagonal y la
// marca de blanco a lila. FONDO_MEDIO es el color liso del arranque de
// Android 12+ (el sistema no acepta degradados ahí): el punto medio.
const FONDO_A = '#153EB0', FONDO_B = '#152062', MARCA_B = '#C9CCF4';
export const FONDO_MEDIO = '#152F89';

// Un SVG de `ancho`×`alto` con la marca centrada, de `anchoMarca` px.
// forma: 'cuadro' (lleno), 'redondo' (círculo), 'esquinas' (cuadrado de
// esquinas redondas, el ícono de Android viejo) o 'nada' (transparente).
function svg({ ancho, alto = ancho, anchoMarca, forma = 'cuadro', marcaLisa = false }) {
  const altoMarca = anchoMarca * VB.h / VB.w;
  const x = (ancho - anchoMarca) / 2, y = (alto - altoMarca) / 2;
  const fondo = forma === 'nada' ? ''
    : forma === 'redondo' ? `<circle cx="${ancho / 2}" cy="${alto / 2}" r="${ancho / 2}" fill="url(#f)"/>`
    : forma === 'esquinas' ? `<rect x="${ancho * 0.04}" y="${alto * 0.04}" width="${ancho * 0.92}" height="${alto * 0.92}" rx="${ancho * 0.18}" fill="url(#f)"/>`
    : `<rect width="${ancho}" height="${alto}" fill="url(#f)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}">
<defs>
<linearGradient id="f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${FONDO_A}"/><stop offset="1" stop-color="${FONDO_B}"/></linearGradient>
<linearGradient id="m" x1="0.25" y1="0.2" x2="0.95" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="${marcaLisa ? '#FFFFFF' : MARCA_B}"/></linearGradient>
</defs>
${fondo}
<svg x="${x}" y="${y}" width="${anchoMarca}" height="${altoMarca}" viewBox="${VB.x} ${VB.y} ${VB.w} ${VB.h}"><path fill="url(#m)" d="${MARCA}"/></svg>
</svg>`;
}

const DENS = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const RES = 'android/app/src/main/res/';
const trabajos = [];
const pon = (ruta, opciones) => trabajos.push({ ruta, ...opciones });

// iPhone: 1024 opaco (Apple rechaza un ícono con transparencia). Apple pone
// las esquinas; la marca, a la mitad del ancho, como en el ícono de la web.
pon('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png', { ancho: 1024, anchoMarca: 512 });
// Arranque del iPhone: el storyboard lo estira con «aspect fill», así que de
// este cuadrado solo se ve la franja central. La marca, chica y al centro.
for (const n of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'])
  pon('ios/App/App/Assets.xcassets/Splash.imageset/' + n, { ancho: 2732, anchoMarca: 340, marcaLisa: true });

for (const [d, f] of Object.entries(DENS)) {
  // Ícono adaptable (Android 8+): 108 dp, de los que se ven los 72 del
  // centro. La marca ocupa 36 dp: la mitad de lo visible, como en iPhone.
  pon(`${RES}mipmap-${d}/ic_launcher_foreground.png`, { ancho: 108 * f, anchoMarca: 36 * f, forma: 'nada' });
  pon(`${RES}mipmap-${d}/ic_launcher_background.png`, { ancho: 108 * f, anchoMarca: 0 });
  // Los de Android 7 o anterior.
  pon(`${RES}mipmap-${d}/ic_launcher.png`, { ancho: 48 * f, anchoMarca: 22 * f, forma: 'esquinas' });
  pon(`${RES}mipmap-${d}/ic_launcher_round.png`, { ancho: 48 * f, anchoMarca: 22 * f, forma: 'redondo' });
}
// El arranque de Android 11 o anterior ya no es una imagen: lo arma
// drawable/splash.xml con el color y el primer plano del ícono.

// El ícono pequeño de los avisos de Android: vectorial, blanco y sin fondo
// (Android lo pinta del color que mande el aviso). Con el ícono de la app en
// su lugar, la barra de estado muestra un cuadrado blanco.
{
  const lado = VB.w / 0.84;   // el isotipo ocupa el 84 % del ancho
  const dx = (lado - VB.w) / 2 - VB.x, dy = (lado - VB.h) / 2 - VB.y;
  const r = (n) => Math.round(n * 100) / 100;
  writeFileSync(new URL(RES + 'drawable/ic_stat_acuarius.xml', raiz), `<?xml version="1.0" encoding="utf-8"?>
<!-- Generado por herramientas/iconos.mjs: no editar a mano. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="24dp" android:height="24dp"
    android:viewportWidth="${r(lado)}" android:viewportHeight="${r(lado)}">
    <group android:translateX="${r(dx)}" android:translateY="${r(dy)}">
        <path android:fillColor="#FFFFFFFF" android:pathData="${MARCA}"/>
    </group>
</vector>
`);
}

const nav = await chromium.launch();
const pag = await nav.newPage();
for (const t of trabajos) {
  const ancho = Math.round(t.ancho), alto = Math.round(t.alto || t.ancho);
  await pag.setViewportSize({ width: ancho, height: alto });
  const dibujo = t.anchoMarca ? svg({ ...t, ancho, alto }) : svg({ ancho, alto, anchoMarca: 0.0001 });
  await pag.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}svg{display:block}</style>${dibujo}`);
  const png = await pag.screenshot({ type: 'png', omitBackground: t.forma !== undefined && t.forma !== 'cuadro', clip: { x: 0, y: 0, width: ancho, height: alto } });
  writeFileSync(new URL(t.ruta, raiz), png);
}
await nav.close();
console.log(trabajos.length + ' imágenes escritas');
