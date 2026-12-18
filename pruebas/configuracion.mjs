// ¿Están de acuerdo todas las piezas de la app? node pruebas/configuracion.mjs
//
// El identificador vive en cinco sitios y cada tienda lo fija para siempre al
// recibir la primera compilación: uno distinto en un solo sitio es una app
// nueva, no una actualización. Y la web solo se comporta como app (sin
// cobros en iPhone, sin «versión de siempre») si el user agent dice AcuariusApp.
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const leer = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let mal = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) mal++; };
const ID = 'app.acuarius';

const cfg = JSON.parse(leer('capacitor.config.json'));
const gradle = leer('android/app/build.gradle');
const pbx = leer('ios/App/App.xcodeproj/project.pbxproj');
const plist = leer('ios/App/App/Info.plist');
const manifiesto = leer('android/app/src/main/AndroidManifest.xml');
const cm = leer('codemagic.yaml');
const pkg = JSON.parse(leer('package.json'));

console.log('\nIdentificador');
ok(cfg.appId === ID, 'capacitor.config.json');
ok(gradle.includes(`applicationId "${ID}"`) && gradle.includes(`namespace = "${ID}"`), 'Android (applicationId y namespace)');
ok((pbx.match(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g) || []).every(l => l.endsWith(` ${ID};`)), 'iPhone (PRODUCT_BUNDLE_IDENTIFIER)');
ok(cm.includes(`BUNDLE_ID: ${ID}`) && cm.includes(`PAQUETE: ${ID}`), 'codemagic.yaml');

console.log('\nLo que abre la app');
ok(cfg.server?.url === 'https://app.acuarius.app/', 'abre la raíz de app.acuarius.app (nunca /movil.html, que sin sesión muestra datos de ejemplo)');
ok(/^AcuariusApp\//.test(cfg.appendUserAgent || ''), 'el user agent dice AcuariusApp (lo lee movilEnganche.deTienda)');
ok(cfg.appendUserAgent === 'AcuariusApp/' + pkg.version, 'y lleva la versión de package.json');
ok(!cfg.server?.cleartext && cfg.android?.allowMixedContent === false, 'nada por http');
ok(existsSync(new URL('../www/' + cfg.server.errorPath, import.meta.url)), 'sin conexión se ve una página que lo dice, no una pantalla en blanco');

console.log('\niPhone');
ok(plist.includes('<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>'), 'declara que no usa cifrado propio (si no, cada envío se queda esperando la pregunta)');
ok(!plist.includes('armv7'), 'sin armv7 (Apple ya no lo acepta)');
ok(pbx.includes('TARGETED_DEVICE_FAMILY = 1;') && !pbx.includes('TARGETED_DEVICE_FAMILY = "1,2"'), 'solo iPhone (con iPad, Apple exige capturas y diseño de iPad)');

console.log('\nAndroid');
ok(manifiesto.includes('android:screenOrientation="portrait"'), 'vertical, como la versión móvil');
ok(/project\.findProperty\('versionCode'\)/.test(gradle), 'el versionCode lo pone Codemagic');
ok(gradle.includes("System.getenv('CM_KEYSTORE_PATH')"), 'firma con la llave que guarda Codemagic');

console.log('\nÍcono y arranque (herramientas/iconos.mjs)');
{
  // Cabecera PNG: ancho, alto y tipo de color (2 = RGB, 6 = RGBA).
  const png = p => { const b = readFileSync(new URL('../' + p, import.meta.url)); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), tipo: b[25] }; };
  const ic = png('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
  ok(ic.w === 1024 && ic.h === 1024, 'el ícono de iPhone mide 1024×1024');
  ok(ic.tipo === 2, 'y no lleva canal alfa (App Store Connect rechaza la compilación si lo tiene, aunque sea opaco)');
  const ad = leer('android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml');
  ok(ad.includes('@mipmap/ic_launcher_background') && ad.includes('<monochrome'), 'el ícono adaptable de Android lleva el fondo de la marca y su versión monocromática');
  const est = leer('android/app/src/main/res/values/styles.xml');
  ok(est.includes('windowSplashScreenBackground') && est.includes('postSplashScreenTheme'), 'el arranque de Android 12+ usa el azul de la marca');
  ok(!existsSync(new URL('../android/app/src/main/res/drawable-port-xxhdpi/splash.png', import.meta.url)) && leer('android/app/src/main/res/drawable/splash.xml').includes('android:gravity="center"'),
     'y el de Android 11 o anterior no estira una imagen (la marca salía deformada en teléfonos alargados)');
}

console.log('\nNada secreto en el repositorio');
const archivos = execSync('git ls-files --cached --others --exclude-standard', { cwd: new URL('..', import.meta.url) }).toString().split('\n').filter(Boolean);
const sospechosos = archivos.filter(f => /\.(p8|p12|jks|keystore|mobileprovision|pem|key)$/i.test(f) || /google-play.*\.json$|service.?account/i.test(f));
ok(sospechosos.length === 0, 'ni llaves ni certificados' + (sospechosos.length ? ': ' + sospechosos.join(', ') : ''));
const conLlave = archivos.filter(f => !f.startsWith('node_modules/') && existsSync(new URL('../' + f, import.meta.url)) && /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(leer(f)));
ok(conLlave.length === 0, 'ningún archivo trae una llave privada pegada' + (conLlave.length ? ': ' + conLlave.join(', ') : ''));

console.log(mal ? `\n${mal} fallo(s)\n` : '\nTodo en verde\n');
process.exit(mal ? 1 : 0);
