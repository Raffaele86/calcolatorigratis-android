#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Raffaele Nocera
/**
 * Genera i progetti Android dei calcolatori a partire dagli asset esportati da WordPress.
 *
 * Ogni app e' un calcolatore diverso, interamente offline: il markup, il CSS e il JS del
 * calcolatore stanno in assets/ e la WebView li carica da file:///android_asset/.
 * L'app NON dichiara il permesso INTERNET — e' la prova piu' diretta che non e' il mirror
 * di un sito (policy 4.3 Minimum Functionality).
 *
 * Rigenerare: node build.mjs
 * Asset sorgente: assets-src/theme.css e assets-src/<slug>/calculator.{html,css,js}
 * (vedi README.md). Le cartelle fastlane/ delle app non vengono toccate.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'assets-src');
const OUT = ROOT;
const GRADLE_VERSION = '8.9';
const SPDX = 'SPDX-License-Identifier: GPL-3.0-or-later';

const AGP = '8.7.3';
const COMPILE_SDK = 35;
// 26 = Android 8.0: le icone esistono solo come adaptive icon (mipmap-anydpi-v26), quindi
// sotto questa soglia il launcher non avrebbe nessuna icona da mostrare.
const MIN_SDK = 26;

// 1 / "1.0" = AAB firmati del 24-set-2026 (Play, mai caricati).
// 2 / "1.1" = APK per Uptodown del 18-nov-2026: asset riallineati al sito + correzioni qui sotto.
// Ogni nuova versione pubblicata deve avere un versionCode piu' alto della precedente.
const VERSION_CODE = 2;
const VERSION_NAME = '1.1';

/**
 * Correzioni applicate SOLO all'app, sopra gli asset esportati dal sito.
 * Ognuna deve trovare il suo aggancio una volta sola, altrimenti la build si ferma.
 * `skipIf`: se il sito ha gia' la correzione (asset riesportati), la patch non serve e si salta.
 * Quando il sito viene allineato, queste voci si possono togliere.
 */
const APP_PATCHES = [
  {
    // 18-nov-2026. Redditi 2025 (730/2026): art. 1, comma 6, L. 30-12-2024 n. 207 (testo vigente
    // al 31-12-2025, Normattiva). Il simulatore del sito non la applica: per un dipendente fra
    // 20.000 e 40.000 euro mostrava fino a 1.000 euro di debito IRPEF inesistente.
    slug: 'simulatore-730-precompilato', field: 'js',
    skipIf: /ulterioreDetrazione/,
    find: '  /* ---- Detrazione coniuge a carico ---- */',
    replace: `  /* ---- Ulteriore detrazione lavoro dipendente (art. 1, c. 6, L. 207/2024, redditi 2025) ----
     1.000 euro se il reddito complessivo supera 20.000 ma non 32.000 euro; poi
     1.000 x (40.000 - reddito) / 8.000 fino a 40.000. Non spetta ai pensionati. */
  function ulterioreDetrazione(reddito) {
    if (reddito <= 20000 || reddito > 40000) return 0;
    if (reddito <= 32000) return 1000;
    return 1000 * ((40000 - reddito) / 8000);
  }

  /* ---- Detrazione coniuge a carico ---- */`,
  },
  {
    slug: 'simulatore-730-precompilato', field: 'js',
    skipIf: /ulterioreDetrazione\(redditoTotale\)/,
    find: `      detrazioni['Lavoro dipendente'] = Math.round((detrazioneLavoroDip(redditoTotale) + maggiorazione65(redditoTotale)) * 100) / 100;
    }`,
    replace: `      detrazioni['Lavoro dipendente'] = Math.round((detrazioneLavoroDip(redditoTotale) + maggiorazione65(redditoTotale)) * 100) / 100;
      var ulteriore = ulterioreDetrazione(redditoTotale);
      if (ulteriore > 0) {
        detrazioni['Ulteriore detrazione (L. 207/2024)'] = Math.round(ulteriore * 100) / 100;
      }
    }`,
  },
  {
    // 18-nov-2026. FOI senza tabacchi, variazione tendenziale di ottobre 2026: +5,4%
    // (API SDMX ISTAT 169_748_DF_DCSP_FOI1B2025_1 e pagina istat.it «Indice dei prezzi per le
    // rivalutazioni monetarie», lette il 18-nov-2026). Il sito si fermava a settembre.
    slug: 'calcolatore-rivalutazione-istat-affitto', field: 'js',
    skipIf: /Ottobre 2026/,
    find: '            9: 4.0    // Settembre 2026',
    replace: `            9: 4.0,   // Settembre 2026
            10: 5.4   // Ottobre 2026`,
  },
  {
    // L'app non si aggiorna da sola: dal 2027 serve poter scegliere l'anno, poi l'indice si
    // inserisce a mano nelle opzioni avanzate (per i mesi senza dato il calcolatore lo chiede).
    slug: 'calcolatore-rivalutazione-istat-affitto', field: 'html',
    skipIf: /value="2027"/,
    find: '<option value="2026" selected>2026</option>',
    replace: `<option value="2027">2027</option>
                        <option value="2026" selected>2026</option>`,
  },
];

const applyPatches = (slug, calc) => {
  const out = { ...calc };
  for (const p of APP_PATCHES.filter((x) => x.slug === slug)) {
    if (p.skipIf.test(out[p.field])) { console.log(`  patch saltata (gia' sul sito): ${slug} ${p.field}`); continue; }
    const n = out[p.field].split(p.find).length - 1;
    if (n !== 1) throw new Error(`patch ${slug}/${p.field}: aggancio trovato ${n} volte invece di 1 — riesportati gli asset? rivedi APP_PATCHES`);
    out[p.field] = out[p.field].replace(p.find, () => p.replace);
  }
  return out;
};

/** Path dell'Android SDK, sempre con forward slash (vedi nota su local.properties). */
const sdkDir = (
  process.env.ANDROID_HOME ||
  process.env.ANDROID_SDK_ROOT ||
  path.join(process.env.LOCALAPPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Local'), 'Android', 'Sdk')
).replace(/\\/g, '/');

/** I tre bersagli: pagine che Google ha crawlato e NON indicizzato, e che non sono
 *  candidate al consolidamento (quindi l'URL non cambiera' sotto i piedi dell'app). */
const APPS = [
  {
    dir: 'simulatore730',
    slug: 'simulatore-730-precompilato',
    pkg: 'com.calcolatorigratis.simulatore730',
    appName: 'Simulatore 730',
    listingName: 'Simulatore 730 Precompilato 2026',
    accent: '#8E2A2B',
    shareIntro: 'Stima 730 calcolata con Simulatore 730',
  },
  {
    dir: 'metriquadri',
    slug: 'calcolatore-metri-quadri',
    pkg: 'com.calcolatorigratis.metriquadri',
    appName: 'Metri Quadri',
    listingName: 'Calcolatore Metri Quadri',
    accent: '#1F5673',
    shareIntro: 'Superficie calcolata con Calcolatore Metri Quadri',
  },
  {
    dir: 'rivalutazioneistat',
    slug: 'calcolatore-rivalutazione-istat-affitto',
    pkg: 'com.calcolatorigratis.rivalutazioneistat',
    appName: 'Rivalutazione ISTAT',
    listingName: 'Rivalutazione ISTAT Affitto',
    accent: '#2E5E3A',
    shareIntro: 'Rivalutazione calcolata con Rivalutazione ISTAT Affitto',
  },
];

const read = (...p) => fs.readFileSync(path.join(SRC, ...p), 'utf8');
const loadCalculator = (slug) => {
  if (!fs.existsSync(path.join(SRC, slug))) return null;
  return { html: read(slug, 'calculator.html'), css: read(slug, 'calculator.css'), js: read(slug, 'calculator.js') };
};
const themeCss = read('theme.css');

const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
};

// ---------------------------------------------------------------- app chrome

const appChromeCss = (accent) => `
/* Cornice nativa dell'app — non viene dal tema del sito */
:root { --cg-accent: ${accent}; }
html, body { margin:0; padding:0; background:#F5F1E8; }
body { -webkit-tap-highlight-color: transparent; }
.cg-app { display:flex; flex-direction:column; min-height:100vh; }
.cg-app__bar {
  background: var(--cg-accent); color:#fff;
  padding: calc(env(safe-area-inset-top) + 14px) 16px 14px;
  box-shadow: 0 1px 4px rgba(0,0,0,.18);
}
.cg-app__bar h1 { margin:0; font-size:1.05rem; font-weight:600; letter-spacing:.01em; }
.cg-app__body { flex:1 0 auto; padding:16px; }
.cg-app__foot {
  flex-shrink:0; padding:20px 16px calc(env(safe-area-inset-bottom) + 20px);
  border-top:1px solid rgba(0,0,0,.08); text-align:center;
}
.cg-share {
  display:inline-flex; align-items:center; gap:8px;
  background:var(--cg-accent); color:#fff; border:0; border-radius:8px;
  padding:12px 20px; font-size:.95rem; font-weight:600; cursor:pointer;
  font-family:inherit;
}
.cg-share:active { opacity:.85; }
.cg-share[hidden] { display:none; }
.cg-app__note { margin:14px 0 0; font-size:.78rem; color:#6b6459; line-height:1.5; }
.cg-app__note a { color:var(--cg-accent); }
.cg-offline { margin:10px 0 0; font-size:.72rem; color:#8a8378; }

/* Correzioni ai calcolatori dentro l'app. Il tema forza "input { padding: 8px 0 !important }"
   e "h2, p { color: var(--ink) !important }": qui si ripristina solo il necessario, per
   selettore mirato, senza toccare le regole globali del tema. */
/* Rivalutazione ISTAT: il simbolo € (assoluto, left 1rem) copriva le cifre del canone. */
.calc3-calculator-main .calc-istat-affitto__input-wrap input { padding-left: 2.5rem !important; }
/* Metri Quadri: margin-left:10px inline su due bottoni li spostava fuori colonna. */
.calc3-calculator-main #mq-calculator button { margin-left: 0 !important; }
/* Metri Quadri: "Esporta CSV" scarica un blob, e la WebView senza DownloadListener lo ignora:
   nell'app era un pulsante morto (provato sull'emulatore il 18-nov-2026). Il risultato si
   manda con "Condividi risultato". */
.calc3-calculator-main button[onclick="exportCSV()"] { display: none !important; }
/* Simulatore 730: titolo e sottotitolo scuri sul riquadro blu, il CSS del calcolatore li vuole bianchi. */
.calc3-calculator-main .f730-calc__header .f730-calc__title,
.calc3-calculator-main .f730-calc__header .f730-calc__subtitle { color: #ffffff !important; }
`;

const appChromeJs = (shareIntro) => `
/* Ponte verso il nativo. Android e' iniettato da MainActivity (@JavascriptInterface). */
(function () {
  'use strict';
  var hasNative = typeof Android !== 'undefined';

  // Ogni link verso l'esterno esce nel browser di sistema: l'app non naviga il web.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (/^https?:/i.test(href)) {
      e.preventDefault();
      if (hasNative) Android.openExternal(href);
    }
  });

  // Il risultato del calcolatore e' condivisibile con la share sheet di Android.
  var btn = document.getElementById('cg-share');
  if (btn) {
    if (!hasNative) btn.hidden = true;
    btn.addEventListener('click', function () {
      var text = collectResult();
      if (!text) {
        btn.textContent = 'Prima esegui un calcolo';
        setTimeout(function () { btn.textContent = 'Condividi risultato'; }, 1800);
        return;
      }
      Android.share(${JSON.stringify(shareIntro)} + ':\\n\\n' + text);
    });
  }

  // I calcolatori non espongono un'API comune: si legge il testo dei blocchi di risultato
  // che il tema marca con una di queste classi. Metri Quadri non ha classi: il suo
  // risultato e' <div id="result">, per questo si guarda anche l'id.
  function collectResult() {
    var sel = '.calc3-result, .calc-result, [class*="result"]:not(script):not(style), [id*="result"]:not(script):not(style)';
    var nodes = document.querySelectorAll(sel);
    var parts = [];
    for (var i = 0; i < nodes.length; i++) {
      if (nodes[i].offsetParent === null) continue;      // non visibile
      var t = (nodes[i].innerText || '').trim();
      if (t && parts.indexOf(t) === -1) parts.push(t);
    }
    return parts.join('\\n').slice(0, 1200);
  }
})();
`;

const indexHtml = (app, calc) => `<!DOCTYPE html>
<!-- ${SPDX} -->
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${app.listingName}</title>
<link rel="stylesheet" href="app.css">
</head>
<body>
<div class="cg-app">
  <header class="cg-app__bar"><h1>${app.listingName}</h1></header>
  <div class="cg-app__body">
    <div class="calc3-calculator-main">
${calc.html}
    </div>
  </div>
  <footer class="cg-app__foot">
    <button type="button" id="cg-share" class="cg-share">Condividi risultato</button>
    <p class="cg-app__note">
      Versione web e approfondimenti su
      <a href="https://calcolatorigratis.com/${app.slug}/">calcolatorigratis.com</a>
    </p>
    <p class="cg-offline">Funziona senza connessione: tutti i calcoli avvengono sul dispositivo.</p>
  </footer>
</div>
<script src="app.js"></script>
</body>
</html>
`;

// ---------------------------------------------------------------- sorgenti Android

const manifest = (app) => `<?xml version="1.0" encoding="utf-8"?>
<!-- ${SPDX} -->
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <!-- Nessun permesso INTERNET: l'app e' interamente offline e non puo' caricare
         contenuti remoti. Vedi policy 4.3 Minimum Functionality. -->

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:supportsRtl="false"
        android:theme="@style/Theme.Cg">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:configChanges="orientation|screenSize|keyboardHidden|uiMode"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`;

const mainActivity = (app) => `// ${SPDX}
// Copyright (C) 2026 Raffaele Nocera
package ${app.pkg};

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

/**
 * Unica schermata dell'app: una WebView che carica il calcolatore da assets/.
 *
 * Non c'e' accesso alla rete (il manifest non chiede INTERNET) e la WebView rifiuta
 * qualunque navigazione fuori da file:///android_asset/. I link esterni vengono
 * passati al browser di sistema.
 */
public class MainActivity extends Activity {

    private static final String START_URL = "file:///android_asset/index.html";
    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);

        web = new WebView(this);
        web.setBackgroundColor(getResources().getColor(R.color.cg_surface, getTheme())); // niente lampo bianco sullo splash
        web.getSettings().setJavaScriptEnabled(true);   // il calcolatore e' JS
        web.getSettings().setDomStorageEnabled(true);   // storico calcoli lato pagina
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setGeolocationEnabled(false);
        web.setWebViewClient(new LocalOnlyClient());
        web.addJavascriptInterface(new Bridge(), "Android");
        setContentView(web);

        if (state != null) {
            web.restoreState(state);
        } else {
            web.loadUrl(START_URL);
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }

    /** Tiene la WebView dentro gli asset locali. Tutto il resto esce nel browser. */
    private class LocalOnlyClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            String url = req.getUrl().toString();
            if (url.startsWith("file:///android_asset/")) return false;
            openExternally(url);
            return true;
        }
    }

    private void openExternally(String url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, R.string.no_browser, Toast.LENGTH_SHORT).show();
        }
    }

    /** Funzioni native offerte alla pagina. */
    public class Bridge {
        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("text/plain");
            i.putExtra(Intent.EXTRA_TEXT, text);
            startActivity(Intent.createChooser(i, getString(R.string.share_title)));
        }

        @JavascriptInterface
        public void openExternal(String url) {
            runOnUiThread(() -> openExternally(url));
        }
    }
}
`;

const stringsXml = (app) => `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${app.appName}</string>
    <string name="share_title">Condividi il risultato</string>
    <string name="no_browser">Nessun browser disponibile sul dispositivo</string>
</resources>
`;

const themesXml = (app) => `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="cg_accent">${app.accent}</color>
    <color name="cg_surface">#F5F1E8</color>

    <style name="Theme.Cg" parent="@android:style/Theme.Material.Light.NoActionBar">
        <item name="android:statusBarColor">@color/cg_accent</item>
        <item name="android:navigationBarColor">@color/cg_surface</item>
        <item name="android:windowBackground">@drawable/splash</item>
    </style>
</resources>
`;

/** Schermata di avvio: sfondo pieno + glifo al centro. Niente Activity dedicata.
 *  Il glifo e' un VectorDrawable: va messo direttamente nell'<item> (width/height/gravity,
 *  API 23+), non dentro un <bitmap>, che accetta solo immagini raster e fa fallire l'inflate. */
const splashXml = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/cg_surface" />
    <item android:gravity="center" android:width="96dp" android:height="96dp"
        android:drawable="@drawable/ic_glyph" />
</layer-list>
`;

/** Glifo "calcolatrice": vettoriale, cosi' non servono PNG in nessuna densita'.
 *  fillType evenOdd: i tasti sono sottotracciati nello stesso verso del corpo, con il nonZero
 *  di default verrebbero riempiti e l'icona sarebbe una tavoletta piena. */
const glyphVector = (accent) => `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="96dp" android:height="96dp"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="${accent}" android:fillType="evenOdd"
        android:pathData="M6,2h12c1.1,0 2,0.9 2,2v16c0,1.1 -0.9,2 -2,2H6c-1.1,0 -2,-0.9 -2,-2V4C4,2.9 4.9,2 6,2zM7,5v3h10V5H7zM7.5,10.5h2v2h-2zM11,10.5h2v2h-2zM14.5,10.5h2v2h-2zM7.5,14h2v2h-2zM11,14h2v2h-2zM14.5,14h2v5.5h-2zM7.5,17.5h5.5v2H7.5z" />
</vector>
`;

const adaptiveIcon = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/cg_surface" />
    <foreground android:drawable="@drawable/ic_launcher_fg" />
</adaptive-icon>
`;

/** Foreground dell'icona adattiva: il glifo rientrato nella safe zone (66/108). */
const launcherFg = (accent) => `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp"
    android:viewportWidth="108" android:viewportHeight="108">
    <group android:scaleX="2.75" android:scaleY="2.75"
           android:translateX="21" android:translateY="21">
        <path android:fillColor="${accent}" android:fillType="evenOdd"
            android:pathData="M6,2h12c1.1,0 2,0.9 2,2v16c0,1.1 -0.9,2 -2,2H6c-1.1,0 -2,-0.9 -2,-2V4C4,2.9 4.9,2 6,2zM7,5v3h10V5H7zM7.5,10.5h2v2h-2zM11,10.5h2v2h-2zM14.5,10.5h2v2h-2zM7.5,14h2v2h-2zM11,14h2v2h-2zM14.5,14h2v5.5h-2zM7.5,17.5h5.5v2H7.5z" />
    </group>
</vector>
`;

const rootGradle = `plugins {
    id("com.android.application") version "${AGP}" apply false
}
`;

const settingsGradle = (app) => `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "${app.appName}"
include(":app")
`;

const appGradle = (app) => `plugins {
    id("com.android.application")
}

android {
    namespace = "${app.pkg}"
    compileSdk = ${COMPILE_SDK}

    defaultConfig {
        applicationId = "${app.pkg}"
        minSdk = ${MIN_SDK}
        targetSdk = ${COMPILE_SDK}
        versionCode = ${VERSION_CODE}
        versionName = "${VERSION_NAME}"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    // Niente blocco "dependency metadata" cifrato con la chiave di Google nell'APK/AAB
    // (lo chiede F-Droid: e' un blob opaco, e l'app comunque non ha dipendenze).
    dependenciesInfo {
        includeInApk = false
        includeInBundle = false
    }
}
`;

/** Solo la versione di Gradle: niente gradle-wrapper.jar binario nel repository
 *  (F-Droid usa il suo Gradle e legge la versione da qui). */
const wrapperProps = `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-${GRADLE_VERSION}-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`;

const gradleProps = `org.gradle.jvmargs=-Xmx2048m
android.useAndroidX=false
org.gradle.caching=true
`;

const proguard = `# L'interfaccia JS e' chiamata per nome dalla pagina: non rinominarla.
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
`;

// ---------------------------------------------------------------- generazione

// Svuota le cartelle delle sole app lasciandole in piedi: su Windows una cartella che e' la
// directory corrente di un altro processo (terminale, IDE) non si puo' rimuovere (EBUSY).
// fastlane/ (testi e immagini per F-Droid) non e' generata: resta com'e'.
for (const app of APPS) {
  const p = path.join(OUT, app.dir);
  if (!fs.existsSync(p)) continue;
  for (const f of fs.readdirSync(p)) {
    if (f !== 'fastlane') fs.rmSync(path.join(p, f), { recursive: true, force: true });
  }
}

const summary = [];

for (const app of APPS) {
  const loaded = loadCalculator(app.slug);
  if (!loaded) throw new Error(`asset mancanti per ${app.slug} in assets-src/ — rilancia l'export`);
  const calc = applyPatches(app.slug, loaded);

  const base = path.join(OUT, app.dir);
  const main = path.join(base, 'app', 'src', 'main');
  const javaDir = path.join(main, 'java', ...app.pkg.split('.'));

  // assets bundle: cascata del tema + CSS del calcolatore + cornice app
  const css = [
    `/* ${SPDX} */`,
    '/* ---- CSS del tema calc3-quotidiano (stessa cascata del sito) ---- */',
    themeCss,
    '/* ---- CSS specifico del calcolatore (_custom_css) ---- */',
    calc.css,
    '/* ---- cornice nativa dell app ---- */',
    appChromeCss(app.accent),
  ].join('\n');

  const js = [
    `/* ${SPDX} */`,
    '/* ---- JS del calcolatore (_custom_js) ---- */',
    calc.js,
    '/* ---- ponte nativo ---- */',
    appChromeJs(app.shareIntro),
  ].join('\n');

  write(path.join(main, 'assets', 'index.html'), indexHtml(app, calc));
  write(path.join(main, 'assets', 'app.css'), css);
  write(path.join(main, 'assets', 'app.js'), js);

  write(path.join(main, 'AndroidManifest.xml'), manifest(app));
  write(path.join(javaDir, 'MainActivity.java'), mainActivity(app));

  write(path.join(main, 'res', 'values', 'strings.xml'), stringsXml(app));
  write(path.join(main, 'res', 'values', 'themes.xml'), themesXml(app));
  write(path.join(main, 'res', 'drawable', 'splash.xml'), splashXml);
  write(path.join(main, 'res', 'drawable', 'ic_glyph.xml'), glyphVector(app.accent));
  write(path.join(main, 'res', 'drawable', 'ic_launcher_fg.xml'), launcherFg(app.accent));
  write(path.join(main, 'res', 'mipmap-anydpi-v26', 'ic_launcher.xml'), adaptiveIcon);
  write(path.join(main, 'res', 'mipmap-anydpi-v26', 'ic_launcher_round.xml'), adaptiveIcon);

  write(path.join(base, 'build.gradle.kts'), rootGradle);
  write(path.join(base, 'settings.gradle.kts'), settingsGradle(app));
  write(path.join(base, 'gradle.properties'), gradleProps);
  write(path.join(base, 'gradle', 'wrapper', 'gradle-wrapper.properties'), wrapperProps);
  // In un .properties il backslash e' un escape: il path dell'SDK va con forward slash,
  // altrimenti "C:\Users\..." arriva a Gradle come "C:Users..." e la build fallisce.
  write(path.join(base, 'local.properties'), `sdk.dir=${sdkDir}\n`);
  write(path.join(base, 'app', 'build.gradle.kts'), appGradle(app));
  write(path.join(base, 'app', 'proguard-rules.pro'), proguard);

  summary.push({
    app: app.appName,
    pkg: app.pkg,
    assetKB: Math.round((css.length + js.length + calc.html.length) / 1024),
    url: `https://calcolatorigratis.com/${app.slug}/`,
  });
}

console.log(`Progetti generati in ${APPS.map((a) => a.dir + '/').join(', ')}\n`);
for (const s of summary) {
  console.log(`  ${s.app.padEnd(22)} ${s.pkg.padEnd(42)} ${String(s.assetKB).padStart(4)} KB  →  ${s.url}`);
}
