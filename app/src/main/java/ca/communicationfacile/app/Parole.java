package ca.communicationfacile.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioDeviceInfo;
import android.media.AudioManager;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayDeque;
import java.util.Collections;
import java.util.Deque;
import java.util.Locale;
import java.util.Set;

/**
 * Pont « VoixAndroid » : trouve un moteur vocal qui parle français et dit les phrases.
 * Tout se passe sur le fil principal, sauf les lectures simples demandées par l'écran.
 */
class Parole {
    interface Ecran { void appeler(String javascript); }

    private static final Locale[] FRANCAIS = {Locale.CANADA_FRENCH, Locale.FRANCE, Locale.FRENCH};

    private final Activity act;
    private final Ecran ecran;
    private final AudioManager audio;
    private final Handler principal = new Handler(Looper.getMainLooper());
    private final Deque<String> autresMoteurs = new ArrayDeque<>();

    private volatile TextToSpeech tts;
    /** attente, ok, manque (pas de français) ou aucun (pas de moteur vocal). */
    private volatile String etat = "attente";
    private Locale langue = Locale.CANADA_FRENCH;
    private int essai;
    private boolean moteurTrouve, recharger;
    private String enAttente, nomVoix = "";
    private float vitesse = 0.9f, ton = 1f;

    Parole(Activity act, Ecran ecran) {
        this.act = act;
        this.ecran = ecran;
        this.audio = (AudioManager) act.getSystemService(Context.AUDIO_SERVICE);
    }

    /** À l'ouverture, et au retour des réglages où une voix vient peut-être d'être installée. */
    void demarrerAuBesoin() {
        if (tts == null || recharger || !"ok".equals(etat)) demarrer();
    }

    private void demarrer() {
        recharger = false;
        moteurTrouve = false;
        etat = "attente";
        autresMoteurs.clear();
        essayerMoteur(null);
    }

    /** @param moteur null pour le moteur choisi dans les réglages de la tablette. */
    private void essayerMoteur(String moteur) {
        if (tts != null) tts.shutdown();
        int numero = ++essai;
        // Toujours reporté : Android peut répondre avant même la fin du constructeur.
        tts = new TextToSpeech(act.getApplicationContext(), r -> principal.post(() -> {
            if (numero == essai && tts != null) moteurPret(moteur, r == TextToSpeech.SUCCESS);
        }), moteur);
    }

    private void moteurPret(String moteur, boolean reussi) {
        if (moteur == null) {
            String defaut = tts.getDefaultEngine();
            for (TextToSpeech.EngineInfo e : tts.getEngines()) if (!e.name.equals(defaut) || !reussi) autresMoteurs.add(e.name);
        }
        if (reussi) {
            moteurTrouve = true;
            if (choisirFrancais()) {
                etat = "ok";
                tts.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                tts.setOnUtteranceProgressListener(suivi);
                appliquer();
                ecran.appeler("window.voixPrete && voixPrete()");
                if (enAttente != null) dire(enAttente, true); // une seule relance
                return;
            }
        }
        if (!autresMoteurs.isEmpty()) {
            essayerMoteur(autresMoteurs.poll());
            return;
        }
        etat = moteurTrouve ? "manque" : "aucun";
        ecran.appeler("window.voixPrete && voixPrete()");
        if (enAttente != null) probleme(etat, 0);
        enAttente = null;
    }

    private boolean choisirFrancais() {
        for (Locale l : FRANCAIS) {
            if (tts.setLanguage(l) >= TextToSpeech.LANG_AVAILABLE) {
                langue = l;
                return true;
            }
        }
        return false;
    }

    private void appliquer() {
        tts.setSpeechRate(vitesse);
        tts.setPitch(ton);
        tts.setLanguage(langue);
        Voice secours = null;
        for (Voice v : voix()) {
            if (!utilisable(v)) continue;
            if (v.getName().equals(nomVoix)) {
                tts.setVoice(v);
                return;
            }
            if (secours == null || (pays(v).equals("CA") && !pays(secours).equals("CA"))) secours = v;
        }
        // La voix par défaut peut être une voix Internet ou pas encore téléchargée : on préfère une voix déjà installée.
        Voice actuelle = tts.getVoice();
        if (secours != null && (actuelle == null || !utilisable(actuelle))) tts.setVoice(secours);
    }

    private void dire(String texte, boolean dernierEssai) {
        if (audio.getStreamVolume(AudioManager.STREAM_MUSIC) == 0) {
            enAttente = null;
            probleme("volume", 0);
            return;
        }
        if ("attente".equals(etat)) {
            enAttente = texte;
            return;
        }
        if (!"ok".equals(etat)) {
            probleme(etat, 0);
            return;
        }
        enAttente = null;
        if (tts.speak(texte, TextToSpeech.QUEUE_FLUSH, null, "picto") == TextToSpeech.SUCCESS) return;
        if (dernierEssai) {
            probleme("muette", TextToSpeech.ERROR);
            return;
        }
        // Le moteur s'est déconnecté (mise à jour, mémoire) : on le relance et on redit la phrase une fois.
        demarrer();
        enAttente = texte;
    }

    private final UtteranceProgressListener suivi = new UtteranceProgressListener() {
        @Override public void onStart(String id) { principal.post(() -> ecran.appeler("window.voixDebut && voixDebut()")); }
        @Override public void onDone(String id) { }
        @Override public void onError(String id) { onError(id, TextToSpeech.ERROR); }
        @Override public void onError(String id, int code) { principal.post(() -> probleme("muette", code)); }
    };

    private void probleme(String cause, int code) {
        ecran.appeler("window.voixProbleme && voixProbleme('" + cause + "'," + code + ")");
    }

    void fermer() {
        essai++;
        if (tts != null) tts.shutdown();
        tts = null;
    }

    private Set<Voice> voix() {
        Set<Voice> v = null;
        TextToSpeech t = tts;
        try { if (t != null) v = t.getVoices(); } catch (RuntimeException e) { /* certains moteurs plantent ici */ }
        return v == null ? Collections.<Voice>emptySet() : v;
    }

    /** Voix française déjà installée, donc utilisable sans Internet. */
    private static boolean utilisable(Voice v) {
        String l = v.getLocale().getLanguage();
        Set<String> options = v.getFeatures();
        return (l.equals("fr") || l.equals("fra")) && !v.isNetworkConnectionRequired()
                && (options == null || !options.contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
    }

    private static String pays(Voice v) {
        String p = v.getLocale().getCountry();
        return p.equals("CAN") ? "CA" : p.equals("FRA") ? "FR" : p;
    }

    private void ouvrir(Intent... choix) {
        recharger = true;
        for (Intent i : choix) {
            try {
                act.startActivity(i);
                return;
            } catch (ActivityNotFoundException | SecurityException e) { /* on essaie l'écran suivant */ }
        }
    }

    /* ---------- Appelé par l'écran (app.js) ---------- */

    @JavascriptInterface
    public String etat() { return etat; }

    @JavascriptInterface
    public void parler(String texte) { principal.post(() -> { if (tts != null) dire(texte, false); }); }

    @JavascriptInterface
    public void regler(String nom, float vitesse, float ton) {
        principal.post(() -> {
            this.nomVoix = nom;
            this.vitesse = vitesse;
            this.ton = ton;
            if (tts != null && "ok".equals(etat)) appliquer();
        });
    }

    @JavascriptInterface
    public String lister() {
        JSONArray liste = new JSONArray();
        try {
            for (Voice v : voix()) if (utilisable(v)) liste.put(new JSONObject().put("nom", v.getName()).put("langue", "fr-" + pays(v)));
        } catch (JSONException e) {
            return "[]";
        }
        return liste.toString();
    }

    /** Pour comprendre un silence : moteur, volume et endroit où sort le son. */
    @JavascriptInterface
    public String diagnostic() {
        String bluetooth = "";
        for (AudioDeviceInfo d : audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            int t = d.getType();
            if (t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == 26 || t == 27) bluetooth = String.valueOf(d.getProductName()); // 26, 27 : Bluetooth LE
        }
        TextToSpeech t = tts;
        int max = Math.max(1, audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC));
        try {
            return new JSONObject().put("etat", etat).put("moteur", t == null ? "" : String.valueOf(t.getDefaultEngine()))
                    .put("volume", Math.round(100f * audio.getStreamVolume(AudioManager.STREAM_MUSIC) / max)).put("bluetooth", bluetooth).toString();
        } catch (JSONException e) {
            return "{}";
        }
    }

    @JavascriptInterface
    public void monterVolume() {
        int max = audio.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
        audio.setStreamVolume(AudioManager.STREAM_MUSIC, Math.max(1, max * 6 / 10), AudioManager.FLAG_SHOW_UI);
    }

    @JavascriptInterface
    public void reglagesVoix() {
        principal.post(() -> ouvrir(new Intent("com.android.settings.TTS_SETTINGS"), new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS), new Intent(Settings.ACTION_SETTINGS)));
    }

    @JavascriptInterface
    public void installerMoteur() {
        principal.post(() -> ouvrir(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.tts")), new Intent(Settings.ACTION_SETTINGS)));
    }
}
