package ca.communicationfacile.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Locale;
import java.util.Set;

/** Affiche l'application (dossier assets) et la relie à la voix de la tablette. */
public class MainActivity extends Activity {
    private static final int CHOISIR_PHOTO = 1;
    private WebView web;
    private ValueCallback<Uri[]> photoDemandee;
    private TextToSpeech tts;
    private Installateur installateur;
    private volatile String etatVoix = "attente";
    private volatile Locale langue = Locale.CANADA_FRENCH;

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
        web.addJavascriptInterface(new Pont(), "VoixAndroid");
        installateur = new Installateur(this, json -> runOnUiThread(() -> {
            if (!isDestroyed()) web.evaluateJavascript("window.majEtat && majEtat(" + json + ")", null);
        }));
        web.addJavascriptInterface(installateur, "MajAndroid");
        web.loadUrl("file:///android_asset/index.html");
    }

    /** La voix est rechargée au retour, au cas où le parent vient d'installer le français. */
    @Override
    protected void onStart() {
        super.onStart();
        if (tts == null || "manque".equals(etatVoix)) demarrerVoix();
    }

    private void demarrerVoix() {
        if (tts != null) tts.shutdown();
        etatVoix = "attente";
        tts = new TextToSpeech(getApplicationContext(), resultat -> runOnUiThread(() -> {
            etatVoix = "manque";
            if (resultat == TextToSpeech.SUCCESS && tts != null) {
                for (Locale l : new Locale[]{Locale.CANADA_FRENCH, Locale.FRANCE, Locale.FRENCH}) {
                    if (tts.setLanguage(l) >= TextToSpeech.LANG_AVAILABLE) {
                        langue = l;
                        etatVoix = "ok";
                        break;
                    }
                }
            }
            web.evaluateJavascript("window.voixPrete && voixPrete()", null);
        }));
    }

    private class Pont {
        @JavascriptInterface
        public String etat() { return etatVoix; }

        @JavascriptInterface
        public void parler(String texte) {
            if (tts != null) tts.speak(texte, TextToSpeech.QUEUE_FLUSH, null, "picto");
        }

        @JavascriptInterface
        public void regler(String nom, float vitesse, float ton) {
            if (!"ok".equals(etatVoix)) return;
            tts.setSpeechRate(vitesse);
            tts.setPitch(ton);
            tts.setLanguage(langue);
            for (Voice v : voix()) if (v.getName().equals(nom)) tts.setVoice(v);
        }

        /** Voix françaises déjà installées, donc utilisables sans Internet. */
        @JavascriptInterface
        public String lister() {
            JSONArray liste = new JSONArray();
            try {
                for (Voice v : voix()) {
                    Set<String> options = v.getFeatures();
                    boolean absente = options != null && options.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED);
                    if (!"fr".equals(v.getLocale().getLanguage()) && !"fra".equals(v.getLocale().getLanguage())) continue;
                    if (v.isNetworkConnectionRequired() || absente) continue;
                    String pays = v.getLocale().getCountry();
                    if ("CAN".equals(pays)) pays = "CA";
                    if ("FRA".equals(pays)) pays = "FR";
                    liste.put(new JSONObject().put("nom", v.getName()).put("langue", "fr-" + pays));
                }
            } catch (org.json.JSONException e) {
                return "[]";
            }
            return liste.toString();
        }

        @JavascriptInterface
        public void installer() {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA));
                } catch (ActivityNotFoundException e) {
                    startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS));
                }
            });
        }

        private Set<Voice> voix() {
            Set<Voice> v = null;
            try { if (tts != null) v = tts.getVoices(); } catch (RuntimeException e) { /* certains moteurs plantent ici */ }
            return v == null ? java.util.Collections.<Voice>emptySet() : v;
        }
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
        if (tts != null) tts.shutdown();
        tts = null;
        installateur.fermer();
        web.destroy();
        super.onDestroy();
    }
}
