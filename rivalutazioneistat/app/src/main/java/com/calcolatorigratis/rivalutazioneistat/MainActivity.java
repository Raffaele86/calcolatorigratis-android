// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Raffaele Nocera
package com.calcolatorigratis.rivalutazioneistat;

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
