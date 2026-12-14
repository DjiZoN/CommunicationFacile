package ca.communicationfacile.app;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.StringReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;
import java.util.Properties;

/** Lit la dernière version publiée sur GitHub et télécharge l'APK en vérifiant son empreinte SHA-256. */
class MiseAJour {
    static final int MAX_INFO = 20_000, MAX_APK = 50_000_000;

    static class Version {
        int code;
        String nom, sha256, notes;
    }

    /** Le fichier reçu n'est pas celui qui a été publié. */
    static class FichierRefuse extends IOException {
        FichierRefuse(String m) { super(m); }
    }

    private final String base;

    /** @param base par exemple https://github.com/COMPTE/DEPOT/releases */
    MiseAJour(String base) { this.base = base; }

    Version lire() throws IOException {
        return analyser(new String(telecharger(base + "/latest/download/version.txt", MAX_INFO), StandardCharsets.UTF_8));
    }

    static Version analyser(String texte) throws IOException {
        Properties p = new Properties();
        Version v = new Version();
        try {
            p.load(new StringReader(texte));
            v.code = Integer.parseInt(p.getProperty("code", "").trim());
        } catch (IllegalArgumentException e) {
            throw new FichierRefuse("version.txt illisible");
        }
        v.nom = p.getProperty("version", "").trim();
        v.sha256 = p.getProperty("sha256", "").trim().toLowerCase(Locale.ROOT);
        v.notes = p.getProperty("notes", "").trim();
        if (v.code < 1 || !v.nom.matches("[0-9]{1,4}(\\.[0-9]{1,4}){1,3}") || !v.sha256.matches("[0-9a-f]{64}"))
            throw new FichierRefuse("version.txt invalide");
        return v;
    }

    byte[] telechargerApk(Version v) throws IOException {
        byte[] apk = telecharger(base + "/download/v" + v.nom + "/CommunicationFacile.apk", MAX_APK);
        if (!empreinte(apk).equals(v.sha256)) throw new FichierRefuse("empreinte SHA-256 différente");
        return apk;
    }

    static String empreinte(byte[] donnees) {
        try {
            StringBuilder s = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(donnees)) s.append(String.format(Locale.ROOT, "%02x", b));
            return s.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static byte[] telecharger(String adresse, int max) throws IOException {
        URL url = new URL(adresse);
        HttpURLConnection c = (HttpURLConnection) url.openConnection();
        c.setConnectTimeout(15_000);
        c.setReadTimeout(30_000);
        c.setUseCaches(false);
        try {
            if (c.getResponseCode() != 200) throw new IOException("Réponse " + c.getResponseCode());
            if (!c.getURL().getProtocol().equals(url.getProtocol())) throw new FichierRefuse("connexion non sécurisée");
            ByteArrayOutputStream sortie = new ByteArrayOutputStream();
            try (InputStream in = c.getInputStream()) {
                byte[] bloc = new byte[16_384];
                for (int n; (n = in.read(bloc)) > 0; ) {
                    if (sortie.size() + n > max) throw new FichierRefuse("fichier trop gros");
                    sortie.write(bloc, 0, n);
                }
            }
            return sortie.toByteArray();
        } finally {
            c.disconnect();
        }
    }
}
