# Acuarius — app de Google Play y App Store

Contenedor nativo (Capacitor 8) que abre **https://app.acuarius.app/**. La app
ES la versión móvil de la web: cada despliegue en Vercel llega a los teléfonos
sin pasar por las tiendas. Solo hay que publicar una versión nueva cuando cambia
el cascarón nativo (plugins, íconos, permisos).

- Identificador en las dos tiendas: **`app.acuarius`** (fijo para siempre).
- Cuenta: AIXION LABS SOLUTIONS LLC. Apple: equipo `9JA2Z8B45Y`, app `6846965613`.
  Google Play: cuenta «Aixion» `5816615947596638210`.
- La web sabe que corre dentro de la app porque el user agent termina en
  `AcuariusApp/<versión>` (`movilEnganche.deTienda()` en el repo de Acuarius).
  En iPhone eso apaga todo lo que cobra (regla 3.1.1 de Apple).

## Qué hay aquí

| | |
|---|---|
| `capacitor.config.json` | qué abre la app, qué dominios navega dentro, el user agent |
| `www/` | lo único local: la página «sin conexión» |
| `ios/`, `android/` | los proyectos nativos (generados por Capacitor y ajustados) |
| `codemagic.yaml` | compilar, firmar y subir a TestFlight y a la prueba interna de Play |
| `pruebas/configuracion.mjs` | `npm run revisar`: que todas las piezas coincidan |

Este equipo no tiene Xcode ni Android Studio: **se compila en Codemagic**.

## Llaves (nunca en este repositorio)

Viven en la carpeta protegida del equipo de Alejandro (`~/.secrets/`) y en
Codemagic. `.gitignore` y `npm run revisar` frenan cualquier llave que se cuele.

| Archivo | Para qué | Dónde va en Codemagic |
|---|---|---|
| `AuthKey_4BJZA93PPM.p8` | API de App Store Connect (la creó AIXION) | grupo `app_store_aixion` → `APP_STORE_CONNECT_PRIVATE_KEY` |
| `apple-certificado-llave.pem` | llave del certificado de distribución de Apple | grupo `app_store_aixion` → `CERTIFICATE_PRIVATE_KEY` |
| `acuarius-subida.jks` + `.txt` | llave de subida a Google Play | Code signing identities → Android keystores, referencia `acuarius_subida` |

Grupo `app_store_aixion` (en Codemagic: la app → *Environment variables*, todas
marcadas *Secret*; cargadas el 14-12-2026 con la API de Codemagic, cuyo token
está en `~/.secrets/codemagic-token.txt`):

- `APP_STORE_CONNECT_ISSUER_ID` = `2af62f82-b104-406a-a352-1a6e46d9b1e7`
- `APP_STORE_CONNECT_KEY_IDENTIFIER` = `4BJZA93PPM`
- `APP_STORE_CONNECT_PRIVATE_KEY` = el contenido completo del `.p8`
- `CERTIFICATE_PRIVATE_KEY` = el contenido completo de `apple-certificado-llave.pem`

Con eso, la primera compilación de iPhone **crea sola** el certificado de
distribución y el perfil de `app.acuarius`. Esa misma llave se sigue usando
después: si se pierde, hay que revocar el certificado y crear otro.

Grupo `google_play_aixion`: `GCLOUD_SERVICE_ACCOUNT_CREDENTIALS` = el JSON de
una cuenta de servicio con permiso de publicar en la app (lo agrega un
administrador de Play en Usuarios y permisos).

## Publicar una versión

1. Subir `version` en `package.json` y `appendUserAgent` en
   `capacitor.config.json` (la prueba avisa si no coinciden).
2. `npm run revisar`.
3. En Codemagic: *Start new build* → `ios-testflight` y/o `android-interna`.
4. iPhone llega a TestFlight; Android, a la prueba interna **en borrador**.
   Enviar a revisión se decide en cada consola, nunca desde aquí.

**Primera vez en Google Play:** Google no deja que la API cree la primera
versión de una app nueva. La primera `.aab` (artefacto de Codemagic) se sube a
mano en Play Console → Probar y lanzar → Prueba interna. Desde la segunda,
Codemagic la sube sola.
