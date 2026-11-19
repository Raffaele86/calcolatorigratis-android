# CalcolatoriGratis per Android

*[English below](#english)*

Tre app Android **offline**, ognuna la versione da telefono di un calcolatore di
[calcolatorigratis.com](https://calcolatorigratis.com/). Interfaccia in italiano.

| App | applicationId | Cartella | Calcolatore gemello sul sito |
|---|---|---|---|
| Calcolatore Metri Quadri | `com.calcolatorigratis.metriquadri` | `metriquadri/` | <https://calcolatorigratis.com/calcolatore-metri-quadri/> |
| Simulatore 730 | `com.calcolatorigratis.simulatore730` | `simulatore730/` | <https://calcolatorigratis.com/simulatore-730-precompilato/> |
| Rivalutazione ISTAT Affitto | `com.calcolatorigratis.rivalutazioneistat` | `rivalutazioneistat/` | <https://calcolatorigratis.com/calcolatore-rivalutazione-istat-affitto/> |

Versione attuale di tutte e tre: **1.1** (versionCode 2). minSdk 26 (Android 8.0), targetSdk 35.

## Come sono fatte

Ogni app ha una sola Activity con una WebView che carica il calcolatore (HTML, CSS e JavaScript)
da `file:///android_asset/`. La WebView rifiuta qualunque navigazione fuori dagli asset; i link
verso l'esterno si aprono nel browser di sistema. Un ponte JavaScript offre una funzione nativa:
**condividere il risultato** con la condivisione di Android. Nessuna libreria esterna, nemmeno
AndroidX: solo il framework Android.

## Perché non chiedono il permesso INTERNET

I calcoli avvengono tutti sul telefono: non c'è niente da scaricare né da inviare. Il manifest non
dichiara **nessun permesso**, e senza `android.permission.INTERNET` Android impedisce all'app
qualunque connessione: niente pubblicità, niente tracciamento, niente invio di dati, per
costruzione. Chiunque può verificarlo sull'APK:

```bash
aapt2 dump permissions app-release-unsigned.apk     # stampa solo il nome del pacchetto
```

## Struttura

```
build.mjs              generatore dei tre progetti Gradle
assets-src/            sorgenti dei calcolatori: <slug>/calculator.{html,css,js} e theme.css
metriquadri/           progetto Gradle generato + fastlane/ (testi e immagini della scheda)
simulatore730/         idem
rivalutazioneistat/    idem
LICENSE                GNU GPL versione 3
```

I progetti Gradle sono **generati** da `build.mjs` e sono nel repository, così si compilano senza
Node. Non vanno modificati a mano: si cambia `build.mjs` o `assets-src/` e si rigenera.
Il generatore non tocca le cartelle `fastlane/`.

`assets-src/` contiene il codice dei calcolatori così come è pubblicato sul sito. `build.mjs`
applica sopra alcune correzioni solo per l'app (`APP_PATCHES`, ognuna con la sua fonte nel
commento) e aggiunge la cornice nativa (barra, pulsante di condivisione, ponte JavaScript).

## Compilare

Servono JDK 17, **Gradle 8.9** e l'Android SDK con la platform `android-35`. Nel repository non c'è
il wrapper binario (`gradle-wrapper.jar`): si usa il Gradle installato, la versione è indicata in
`gradle/wrapper/gradle-wrapper.properties` di ogni app.

```bash
export ANDROID_HOME=/percorso/di/Android/Sdk    # oppure local.properties con sdk.dir=...
cd metriquadri                                   # o simulatore730, rivalutazioneistat
gradle assembleRelease                           # aggiungi --offline se le dipendenze sono in cache
# APK non firmato: app/build/outputs/apk/release/app-release-unsigned.apk
```

Per rigenerare i progetti dagli asset (Node.js, provato con la 22; nessun pacchetto npm):

```bash
node build.mjs
```

`build.mjs` scrive anche `local.properties` con il percorso dell'SDK (da `ANDROID_HOME`,
`ANDROID_SDK_ROOT` o il percorso predefinito di Windows): il file è escluso da git.

Nel repository non ci sono chiavi di firma: chi compila firma l'APK con la propria chiave
(`apksigner`). F-Droid firma con la sua.

## Dipendenze

| Componente | Dove | Licenza |
|---|---|---|
| Nessuna libreria | nell'APK | — |
| Android Gradle Plugin 8.7.3 (Google Maven) | solo build | Apache-2.0 |
| Gradle 8.9 | solo build | Apache-2.0 |
| JDK 17 (OpenJDK) | solo build | GPL-2.0 con Classpath Exception |
| Android SDK, platform android-35 | solo build | componenti AOSP |

Le dipendenze transitive dell'Android Gradle Plugin sono strumenti di compilazione e non finiscono
nell'APK (`gradle :app:dependencies --configuration releaseRuntimeClasspath` → *No dependencies*).

## Licenza

Il codice (generatore, sorgenti Android e calcolatori) è dell'autore ed è distribuito con licenza
**GNU General Public License versione 3 o successiva** (`GPL-3.0-or-later`), testo completo in
[`LICENSE`](LICENSE).

**Grafica.** Le icone sono disegnate come vector drawable dentro `build.mjs`. L'icona 512, l'immagine
in evidenza e gli screenshot in `fastlane/` sono generati da script dell'autore a partire dall'icona
dell'app, dai testi della scheda e dalle schermate dell'app stessa. Nessuna immagine di terzi; sono
distribuite con la stessa licenza del codice.

**Marchi.** Il nome «CalcolatoriGratis» / «calcolatorigratis.com» e il logo del sito sono marchi
dell'autore e non sono concessi dalla licenza del codice: chi distribuisce una versione modificata
deve usare un altro nome e non presentarla come app di calcolatorigratis.com.

## Collegamenti

- Sito: <https://calcolatorigratis.com/>
- Informativa privacy delle app: <https://calcolatorigratis.com/privacy-app/>
- Calcolatori gemelli: [metri quadri](https://calcolatorigratis.com/calcolatore-metri-quadri/),
  [simulatore 730](https://calcolatorigratis.com/simulatore-730-precompilato/),
  [rivalutazione ISTAT](https://calcolatorigratis.com/calcolatore-rivalutazione-istat-affitto/)

---

<a id="english"></a>

# CalcolatoriGratis for Android (English)

Three **offline** Android apps, each the phone version of a calculator from
[calcolatorigratis.com](https://calcolatorigratis.com/). The user interface is in Italian.

| App | applicationId | Folder | Twin calculator on the website |
|---|---|---|---|
| Calcolatore Metri Quadri (room area) | `com.calcolatorigratis.metriquadri` | `metriquadri/` | <https://calcolatorigratis.com/calcolatore-metri-quadri/> |
| Simulatore 730 (Italian tax return estimate) | `com.calcolatorigratis.simulatore730` | `simulatore730/` | <https://calcolatorigratis.com/simulatore-730-precompilato/> |
| Rivalutazione ISTAT Affitto (rent indexation) | `com.calcolatorigratis.rivalutazioneistat` | `rivalutazioneistat/` | <https://calcolatorigratis.com/calcolatore-rivalutazione-istat-affitto/> |

Current version of all three: **1.1** (versionCode 2). minSdk 26 (Android 8.0), targetSdk 35.

## How they work

Each app has a single Activity with a WebView that loads the calculator (HTML, CSS and JavaScript)
from `file:///android_asset/`. The WebView refuses any navigation outside the bundled assets;
external links open in the system browser. A JavaScript bridge provides one native feature:
**sharing the result** through Android's share sheet. No external libraries, not even AndroidX.

## Why they do not request INTERNET

All calculations run on the device, so there is nothing to download or upload. The manifest
declares **no permissions at all**; without `android.permission.INTERNET` Android blocks every
network connection, so ads, tracking and data collection are impossible by design. Anyone can
check the APK with `aapt2 dump permissions app-release-unsigned.apk`.

## Layout

`build.mjs` generates the three Gradle projects from `assets-src/` (the calculators' HTML, CSS
and JS as published on the website, plus the theme CSS), applies a few app-only fixes
(`APP_PATCHES`, each with its source) and adds the native frame. The generated projects are
committed, so building does not need Node. Do not edit them by hand: change `build.mjs` or
`assets-src/` and regenerate. The `fastlane/` folders are not touched by the generator.

## Building

Requirements: JDK 17, **Gradle 8.9**, Android SDK with platform `android-35`. There is no binary
wrapper in the repository; the Gradle version is in each app's
`gradle/wrapper/gradle-wrapper.properties`.

```bash
export ANDROID_HOME=/path/to/Android/Sdk    # or local.properties with sdk.dir=...
cd metriquadri                               # or simulatore730, rivalutazioneistat
gradle assembleRelease                       # add --offline when dependencies are cached
# unsigned APK: app/build/outputs/apk/release/app-release-unsigned.apk
node build.mjs                               # regenerate the projects (Node.js, no npm packages)
```

No signing keys are stored in the repository.

## Dependencies

None in the APK. Build only: Android Gradle Plugin 8.7.3 (Apache-2.0), Gradle 8.9 (Apache-2.0),
JDK 17 (GPL-2.0 with Classpath Exception), Android SDK platform android-35.

## Licence

All code is by the author and released under the **GNU General Public License v3.0 or later**
(`GPL-3.0-or-later`), see [`LICENSE`](LICENSE). Icons are vector drawables written in `build.mjs`;
the store icon, feature graphic and screenshots in `fastlane/` are produced by the author's own
scripts from the app icon, the listing texts and the app's own screens, and are released under the
same licence. The names «CalcolatoriGratis» / «calcolatorigratis.com» and the website logo are the
author's trademarks and are not licensed under the GPL: modified versions must use a different name.

Website: <https://calcolatorigratis.com/> · App privacy policy: <https://calcolatorigratis.com/privacy-app/>
