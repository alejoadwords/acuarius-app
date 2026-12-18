// Pone los dos archivos de Firebase en su sitio, para que funcionen los avisos.
//
//   node herramientas/firebase.mjs <GoogleService-Info.plist> <google-services.json>
//
// Los dos se descargan de la consola de Firebase (proyecto de Acuarius →
// Configuración del proyecto → Tus apps). No son secretos —van dentro de la
// app que se publica— y por eso sí van en el repo, a diferencia de la cuenta
// de servicio, que solo vive en Vercel.
//
// Sin ellos la app arranca igual, pero el complemento de avisos no se
// enciende y la pantalla de Perfil lo dice («No se pudo revisar su estado»).
//
// Lo que hace:
//   1. Comprueba que cada archivo es de app.acuarius. Un archivo de otra app
//      compila igual y los avisos no llegan nunca, sin un solo error.
//   2. Copia el de iPhone a ios/App/App/ y el de Android a android/app/.
//   3. Inscribe el de iPhone en el proyecto de Xcode (en Recursos), una sola
//      vez. Sin eso Xcode no lo mete en la app aunque esté en la carpeta.
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';

const [plist, json] = process.argv.slice(2);
if (!plist || !json) {
  console.error('Uso: node herramientas/firebase.mjs <GoogleService-Info.plist> <google-services.json>');
  process.exit(1);
}
const raiz = new URL('..', import.meta.url);
const ID = 'app.acuarius';

const p = readFileSync(plist, 'utf8');
const bundle = (/<key>BUNDLE_ID<\/key>\s*<string>([^<]+)<\/string>/.exec(p) || [])[1];
if (bundle !== ID) { console.error(`El archivo de iPhone es de «${bundle || '?'}», no de ${ID}.`); process.exit(1); }
if (!/<key>GCM_SENDER_ID<\/key>/.test(p)) { console.error('Al archivo de iPhone le falta GCM_SENDER_ID: ¿es el de Firebase?'); process.exit(1); }

const j = JSON.parse(readFileSync(json, 'utf8'));
const paquetes = (j.client || []).map((c) => c?.client_info?.android_client_info?.package_name);
if (!paquetes.includes(ID)) { console.error(`El archivo de Android es de ${paquetes.join(', ') || '?'}, no de ${ID}.`); process.exit(1); }
const proyIos = (/<key>PROJECT_ID<\/key>\s*<string>([^<]+)<\/string>/.exec(p) || [])[1];
if (proyIos !== j.project_info?.project_id) {
  console.error(`Los dos archivos son de proyectos distintos (${proyIos} y ${j.project_info?.project_id}).`);
  process.exit(1);
}

copyFileSync(plist, new URL('ios/App/App/GoogleService-Info.plist', raiz));
copyFileSync(json, new URL('android/app/google-services.json', raiz));

const ruta = new URL('ios/App/App.xcodeproj/project.pbxproj', raiz);
let x = readFileSync(ruta, 'utf8');
if (x.includes('GoogleService-Info.plist')) {
  console.log('Xcode ya lo tenía inscrito.');
} else {
  const REF = 'AC0F1EBA5E0000000000F001', ARCH = 'AC0F1EBA5E0000000000F002';
  const cambia = (ancla, nuevo) => {
    if (!x.includes(ancla)) { console.error('No encontré en el proyecto de Xcode: ' + ancla); process.exit(1); }
    x = x.replace(ancla, nuevo);
  };
  cambia('/* End PBXBuildFile section */',
    `\t\t${ARCH} /* GoogleService-Info.plist in Resources */ = {isa = PBXBuildFile; fileRef = ${REF} /* GoogleService-Info.plist */; };\n/* End PBXBuildFile section */`);
  cambia('/* End PBXFileReference section */',
    `\t\t${REF} /* GoogleService-Info.plist */ = {isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = "GoogleService-Info.plist"; sourceTree = "<group>"; };\n/* End PBXFileReference section */`);
  // En el grupo App, junto a Assets.xcassets…
  cambia('\t\t\t\t504EC30E1FED79650016851F /* Assets.xcassets */,\n',
    `\t\t\t\t504EC30E1FED79650016851F /* Assets.xcassets */,\n\t\t\t\t${REF} /* GoogleService-Info.plist */,\n`);
  // …y en la fase de Recursos, que es lo que la copia dentro de la app.
  cambia('\t\t\t\t504EC30F1FED79650016851F /* Assets.xcassets in Resources */,\n',
    `\t\t\t\t504EC30F1FED79650016851F /* Assets.xcassets in Resources */,\n\t\t\t\t${ARCH} /* GoogleService-Info.plist in Resources */,\n`);
  writeFileSync(ruta, x);
  console.log('Inscrito en el proyecto de Xcode.');
}
console.log(`Listo: proyecto de Firebase «${proyIos}». Ahora: npm run revisar y commit.`);
