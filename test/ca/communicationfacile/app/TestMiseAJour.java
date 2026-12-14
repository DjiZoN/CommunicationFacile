package ca.communicationfacile.app;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Map;

/** Essais sans tablette : un faux GitHub local sert de bons et de mauvais fichiers. */
public class TestMiseAJour {
    static final Map<String, byte[]> pages = new HashMap<>();
    static int echecs;
    interface Action { void faire() throws Exception; }

    static void refuse(String nom, Class<?> attendu, Action a) {
        try { a.faire(); verifier(nom, false); } catch (Exception e) { verifier(nom + " -> " + e.getMessage(), attendu.isInstance(e)); }
    }
    static void verifier(String nom, boolean ok) { if (!ok) echecs++; System.out.println((ok ? "OK     " : "ECHEC  ") + nom); }
    static void info(String code, String v, String sha) {
        pages.put("/latest/download/version.txt", ("code=" + code + "\nversion=" + v + "\nsha256=" + sha + "\nnotes=Été : œuf ajouté\n").getBytes(StandardCharsets.UTF_8));
    }

    public static void main(String[] x) throws Exception {
        HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        s.createContext("/", e -> {
            byte[] b = pages.get(e.getRequestURI().getPath());
            e.sendResponseHeaders(b == null ? 404 : 200, b == null ? -1 : b.length);
            if (b != null) e.getResponseBody().write(b);
            e.close();
        });
        s.start();
        try {
            MiseAJour m = new MiseAJour("http://127.0.0.1:" + s.getAddress().getPort());
            byte[] apk = "bon fichier".getBytes(StandardCharsets.UTF_8);
            String sha = MiseAJour.empreinte(apk);
            verifier("empreinte connue", MiseAJour.empreinte("abc".getBytes()).equals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"));
            info("3", "1.2", sha);
            pages.put("/download/v1.2/CommunicationFacile.apk", apk);
            MiseAJour.Version v = m.lire();
            verifier("lecture et accents", v.code == 3 && v.nom.equals("1.2") && v.notes.equals("Été : œuf ajouté"));
            verifier("bon fichier accepté", new String(m.telechargerApk(v)).equals("bon fichier"));
            pages.put("/download/v1.2/CommunicationFacile.apk", "fichier piégé".getBytes());
            refuse("fichier modifié refusé", MiseAJour.FichierRefuse.class, () -> m.telechargerApk(v));
            pages.put("/download/v1.2/CommunicationFacile.apk", "bon fich".getBytes());
            refuse("téléchargement coupé refusé", MiseAJour.FichierRefuse.class, () -> m.telechargerApk(v));
            info("3", "../../autre", sha);
            refuse("faux nom de version refusé", MiseAJour.FichierRefuse.class, m::lire);
            info("3", "1.2", "");
            refuse("empreinte absente refusée", MiseAJour.FichierRefuse.class, m::lire);
            info("abc", "1.2", sha);
            refuse("faux code refusé", MiseAJour.FichierRefuse.class, m::lire);
            pages.put("/latest/download/version.txt", new byte[MiseAJour.MAX_INFO + 1]);
            refuse("fichier trop gros refusé", MiseAJour.FichierRefuse.class, m::lire);
            pages.clear();
            refuse("page absente", java.io.IOException.class, m::lire);
        } finally { s.stop(0); }
        if (echecs > 0) System.exit(1);
    }
}
