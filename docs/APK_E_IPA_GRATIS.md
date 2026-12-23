# Cómo generar el APK (Android) y el IPA (iOS) GRATIS y sin Mac

**RingVora GM** (de **ROMVORA STUDIOS**) está 100 % preparado con **Capacitor 9** y **GitHub Actions** para generar tanto un **`.apk` instalable en Android** como un **`.ipa` sin firma para iPhone/iPad**, **sin Mac, sin Android Studio y sin pagar nada**.

> **Consejo de costo $0:** Cuando subas este proyecto a GitHub, crea el repositorio como **Público (Public)** si quieres minutos **ilimitados y gratis** en GitHub Actions (incluidos los servidores `macos-latest` que compilan el `.ipa`). En repositorios privados también hay minutos gratis mensuales, pero macOS consume minutos más rápido (×10).

---

## Opción 1 — Generar el APK de Android GRATIS

1. Crea una cuenta gratis en [GitHub](https://github.com) (si no tienes una) y sube esta carpeta a un repositorio nuevo.
2. En GitHub, entra a la pestaña **Actions**.
3. En el menú izquierdo selecciona **Build Android APK**.
4. Pulsa el botón **Run workflow** (arriba a la derecha).
5. Deja `build_type` en **`debug`** y pulsa **Run workflow**.
6. Espera ~5–8 minutos a que salga el check verde ✅.
7. Entra a la ejecución terminada y abajo, en **Artifacts**, descarga **`ringvora-gm-android-debug-apk`**.
8. Descomprime el `.zip` → dentro está **`RingVoraGM-debug.apk`**.
9. Pásalo a tu teléfono Android, tócalo para instalar (permite *Instalar apps desconocidas* si Android te lo pide) y ¡listo!

> **¿Publicar en Google Play más adelante?** El mismo workflow soporta `release` (`.apk` y `.aab` firmado) si añades los *Secrets* `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` y `ANDROID_KEY_PASSWORD` en **Settings → Secrets and variables → Actions**.

---

## Opción 2 — Generar el IPA de iOS GRATIS y SIN Mac

1. En el mismo repositorio de GitHub, entra a la pestaña **Actions**.
2. En el menú izquierdo selecciona **Build iOS IPA (Unsigned / Free)**.
3. Pulsa **Run workflow** → **Run workflow**.
4. Un servidor real de **macOS con Xcode** compilará tu proyecto Capacitor 9 (SPM) y empaquetará el archivo sin firma (unos ~8–12 minutos).
5. Cuando termine con check verde ✅, baja a **Artifacts** y descarga **`ringvora-gm-ios-unsigned-ipa`**.
6. Descomprime el `.zip` → dentro está **`RingVoraGM-unsigned.ipa`**.

### Cómo instalar ese `.ipa` gratis en tu iPhone (desde Windows)

Como no tienes cuenta de pago de Apple (\$99/año), el `.ipa` se genera **sin firma** y puedes firmarlo gratis con tu propio **Apple ID normal** usando cualquiera de estas herramientas gratuitas en Windows:

- **Sideloadly (la más fácil en Windows):**
  1. Instala Sideloadly (gratis) y conecta tu iPhone por cable USB.
  2. Arrastra `RingVoraGM-unsigned.ipa` a Sideloadly.
  3. Pon tu Apple ID normal (gratis) y pulsa **Start**.
  4. En el iPhone ve a **Ajustes → General → VPN y gestión de dispositivos** y pulsa **Confiar** en tu perfil.
  5. En iOS 16+ activa **Ajustes → Privacidad y seguridad → Modo de desarrollador**.
  - *Nota honesta de Apple:* con un Apple ID gratis la app dura **7 días**; luego se renueva en 1 clic por USB o Wi-Fi con Sideloadly/AltStore (sin perder tus partidas si reinstalas encima).
- **AltStore** (gratis, renueva automáticamente por Wi-Fi con tu PC Windows).
- **TrollStore** (sin caducidad, solo en versiones de iOS compatibles).

---

## Opción 3 — App instalable GRATIS que NUNCA caduca (PWA)

Si no quieres renovar cada 7 días en iPhone, la **PWA** funciona a pantalla completa, con icono propio y **100 % offline**:

1. Sube el contenido de la carpeta **`dist/`** (generada con `npm run build`) a un hosting gratis con HTTPS: **Netlify Drop**, **Vercel**, **Cloudflare Pages** o **GitHub Pages**.
2. Abre el enlace en tu teléfono:
   - **iPhone (Safari):** pulsa **Compartir → Añadir a pantalla de inicio**.
   - **Android (Chrome):** pulsa **Menú → Instalar aplicación**.
3. Guarda todas tus partidas localmente en `IndexedDB` y funciona incluso en modo avión.

---

## Comandos locales útiles (Windows / Linux / macOS)

```bash
# Instalar dependencias
npm install

# Verificar TypeScript, reglas UI, cero-SVG, renders, 229 tests y build
npm run verify

# Regenerar iconos y pantallas de inicio nativas (#0B0E14)
npm run cap:icons

# Sincronizar build web hacia Android / iOS
npm run cap:sync:android
npm run cap:sync:ios

# Empaquetar HTML5 para itch.io en Windows (PowerShell)
Compress-Archive -Path dist\* -DestinationPath ringvora-gm-1.0.0-beta.1.zip -Force
```

> **Nota sobre `ios/` en Windows:** Windows no permite crear enlaces simbólicos sin privilegios de administrador, por lo que `npx cap sync ios` completa el enlazado SPM (`@capacitor/app` y `@capacitor/status-bar`) automáticamente dentro del runner **`macos-latest`** de GitHub Actions. No hace falta hacer nada manualmente.
