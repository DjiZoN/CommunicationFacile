package ca.communicationfacile.app;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.Arrays;
import java.util.HashSet;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Pont « MajAndroid » : cherche une mise à jour, la vérifie, puis laisse Android demander la confirmation. */
class Installateur {
    static final int AUTORISER = 2;
    private static final String RESULTAT = "ca.communicationfacile.app.RESULTAT_INSTALLATION";

    interface Ecran { void dire(String json); }

    private final Activity act;
    private final Ecran ecran;
    private final MiseAJour maj;
    private final ExecutorService fil = Executors.newSingleThreadExecutor();
    private volatile MiseAJour.Version offerte;

    private final BroadcastReceiver recepteur = new BroadcastReceiver() {
        @Override
        @SuppressWarnings("deprecation")
        public void onReceive(Context c, Intent i) {
            int statut = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
            if (statut == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                Intent confirmer = i.getParcelableExtra(Intent.EXTRA_INTENT);
                if (confirmer != null) act.startActivity(confirmer);
            } else if (statut == PackageInstaller.STATUS_FAILURE_ABORTED) {
                envoyer("dispo", "La mise à jour a été annulée. Tu peux réessayer.");
            } else if (statut != PackageInstaller.STATUS_SUCCESS) {
                envoyer("dispo", "Android n'a pas pu installer la mise à jour. L'application actuelle n'a pas changé.");
            }
        }
    };

    Installateur(Activity act, Ecran ecran) {
        this.act = act;
        this.ecran = ecran;
        this.maj = new MiseAJour("https://github.com/" + act.getString(R.string.depot_github) + "/releases");
        IntentFilter f = new IntentFilter(RESULTAT);
        if (Build.VERSION.SDK_INT >= 33) act.registerReceiver(recepteur, f, Context.RECEIVER_NOT_EXPORTED);
        else act.registerReceiver(recepteur, f);
    }

    void fermer() {
        act.unregisterReceiver(recepteur);
        fil.shutdownNow();
    }

    @JavascriptInterface
    public String version() {
        try { return infoInstallee(0).versionName; } catch (PackageManager.NameNotFoundException e) { return ""; }
    }

    @JavascriptInterface
    public void verifier() {
        fil.execute(() -> {
            try {
                MiseAJour.Version v = maj.lire();
                offerte = v.code > infoInstallee(0).versionCode ? v : null;
                envoyer(offerte == null ? "ajour" : "dispo", "");
            } catch (IOException | PackageManager.NameNotFoundException e) {
                envoyer("erreur", "Impossible de vérifier. Regarde si la tablette est connectée à Internet, puis réessaie.");
            }
        });
    }

    @JavascriptInterface
    public void installer() {
        act.runOnUiThread(() -> {
            if (offerte == null) return;
            if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
                envoyer("permission", "");
                act.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName())), AUTORISER);
            } else {
                continuer();
            }
        });
    }

    /** Au retour de l'écran d'autorisation d'Android. */
    void retourAutorisation() {
        if (Build.VERSION.SDK_INT >= 26 && act.getPackageManager().canRequestPackageInstalls()) continuer();
        else envoyer("dispo", "Il faut activer « Autoriser cette source » pour installer la mise à jour.");
    }

    private void continuer() {
        MiseAJour.Version v = offerte;
        if (v == null) return;
        envoyer("telecharge", "");
        fil.execute(() -> {
            try {
                byte[] apk = maj.telechargerApk(v);
                verifierApk(apk, v);
                envoyer("confirme", "");
                soumettre(apk);
            } catch (MiseAJour.FichierRefuse e) {
                envoyer("refus", "Ce fichier n'est pas celui attendu (" + e.getMessage() + "). Rien n'a été installé.");
            } catch (IOException | RuntimeException | PackageManager.NameNotFoundException e) {
                envoyer("dispo", "Le téléchargement n'a pas fonctionné. Réessaie plus tard.");
            }
        });
    }

    /** Même application, plus récente et signée avec la même clé. Android revérifie la signature à l'installation. */
    private void verifierApk(byte[] apk, MiseAJour.Version v) throws IOException, PackageManager.NameNotFoundException {
        File f = new File(act.getCacheDir(), "maj.apk");
        try {
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(apk); }
            PackageInfo recu = act.getPackageManager().getPackageArchiveInfo(f.getPath(), drapeauSignature());
            PackageInfo actuel = infoInstallee(drapeauSignature());
            if (recu == null || !act.getPackageName().equals(recu.packageName)) throw new MiseAJour.FichierRefuse("autre application");
            if (recu.versionCode != v.code || recu.versionCode <= actuel.versionCode) throw new MiseAJour.FichierRefuse("mauvaise version");
            Signature[] a = signatures(recu), b = signatures(actuel);
            // Certains Android ne savent pas lire la signature d'un fichier : Android la refusera lui-même si elle diffère.
            if (a != null && b != null && !new HashSet<>(Arrays.asList(a)).equals(new HashSet<>(Arrays.asList(b))))
                throw new MiseAJour.FichierRefuse("signature différente");
        } finally {
            f.delete();
        }
    }

    private void soumettre(byte[] apk) throws IOException {
        PackageInstaller pi = act.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(act.getPackageName());
        int id = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(id)) {
            try (OutputStream o = s.openWrite("maj", 0, apk.length)) {
                o.write(apk);
                s.fsync(o);
            }
            int drapeaux = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            Intent i = new Intent(RESULTAT).setPackage(act.getPackageName());
            s.commit(PendingIntent.getBroadcast(act, id, i, drapeaux).getIntentSender());
        }
    }

    private PackageInfo infoInstallee(int drapeaux) throws PackageManager.NameNotFoundException {
        return act.getPackageManager().getPackageInfo(act.getPackageName(), drapeaux);
    }

    private static int drapeauSignature() {
        return Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
    }

    private static Signature[] signatures(PackageInfo i) {
        if (Build.VERSION.SDK_INT >= 28) return i.signingInfo == null ? null : i.signingInfo.getApkContentsSigners();
        return i.signatures;
    }

    private void envoyer(String etat, String message) {
        MiseAJour.Version v = offerte;
        try {
            ecran.dire(new JSONObject().put("etat", etat).put("message", message)
                    .put("version", v == null ? "" : v.nom).put("notes", v == null ? "" : v.notes).toString());
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }
}
