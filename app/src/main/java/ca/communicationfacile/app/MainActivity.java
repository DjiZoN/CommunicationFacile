package ca.communicationfacile.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Affiche l'application (dossier assets) et la relie à la voix de la tablette. */
public class MainActivity extends Activity {
    private static final int CHOISIR_PHOTO = 1;
    private WebView web;
    private ValueCallback<Uri[]> photoDemandee;
    private Parole parole;
    private Installateur installateur;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        web = new WebView(this);
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setTextZoom(100);
        s.setBlockNetworkLoads(true); // les pictogrammes et photos ne peuvent pas sortir de la tablette
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; } // aucune autre page
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> retour, FileChooserParams p) {
                if (photoDemandee != null) photoDemandee.onReceiveValue(null);
                photoDemandee = retour;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*");
                try {
                    startActivityForResult(i, CHOISIR_PHOTO);
                } catch (ActivityNotFoundException e) {
                    photoDemandee = null;
                    return false;
                }
                return true;
            }
        });
        parole = new Parole(this, js -> {
            if (!isDestroyed()) web.evaluateJavascript(js, null);
        });
        web.addJavascriptInterface(parole, "VoixAndroid");
        installateur = new Installateur(this, json -> runOnUiThread(() -> {
            if (!isDestroyed()) web.evaluateJavascript("window.majEtat && majEtat(" + json + ")", null);
        }));
        web.addJavascriptInterface(installateur, "MajAndroid");
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    protected void onStart() {
        super.onStart();
        parole.demarrerAuBesoin();
    }

    @Override
    protected void onActivityResult(int demande, int resultat, Intent donnees) {
        if (demande == Installateur.AUTORISER) installateur.retourAutorisation();
        if (demande != CHOISIR_PHOTO || photoDemandee == null) return;
        Uri u = resultat == RESULT_OK && donnees != null ? donnees.getData() : null;
        photoDemandee.onReceiveValue(u == null ? null : new Uri[]{u});
        photoDemandee = null;
    }

    /** Le bouton retour ferme la fenêtre ouverte, sans jamais quitter l'application par erreur. */
    @Override
    public void onBackPressed() { web.evaluateJavascript("retour()", null); }

    @Override
    protected void onDestroy() {
        parole.fermer();
        installateur.fermer();
        web.destroy();
        super.onDestroy();
    }
}
