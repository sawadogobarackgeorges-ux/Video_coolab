package com.kpakpato.jeu;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.MessageDigest;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.Arrays;
import java.util.Properties;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

/**
 * Reçoit les nouveautés du jeu (dessins, voix, niveaux) sans passer par un nouveau fichier Google Play.
 * L'annonce maj.txt : une première ligne = signature en hexadécimal, le reste = version, appli, fichier, taille, sha256.
 * Seul ce qui est signé avec notre clé est accepté. Une nouveauté qui n'arrive pas à démarrer est retirée.
 */
final class MiseAJour {
    static final String CLE = "308201a2300d06092a864886f70d01010105000382018f003082018a0282018100df6dcadb5e7a9620c2cb90e10bfd1193d0df7649ac6c71269e5ccb2baea3fe90f6ca8a4195de6bf229ac6b744a434928a17f396bedf352a24fff59756544c43d7a065e86b1cc7e5f58d4696224d7588405100c4f87e5ba7d0972cc228ca7d10c13e55857052a6a67fd4d14057895ecf10d27d368d6ec11fd7998c911751e3636cfe72b43fe519dc358cb1d68355dda3590584524de9926f16a8417238c2d51e26c4d0355dc9d800050ac1907f4d4b3ce39948ccb781dfd6e6206ddaaae1aa456bca7cd76cbb6d944650da8d3ace612a290cb5f81b532301d4a28e4adc6238d6ca748e1c37b64ab259e589ab3ff992421782cd36adaee9938f55bfead97694212e6f0d62eb21cb4842085543a4c46e99456f25d724854cff9087b53d244f07ce947aeb53b8ebdd017516326f6eb5b1276b1624b3a9b55b15a6c417d7119ccc7fc27a7f3a205c519c10975dc396c65f51b92597d21743159c79cf1d72c14428fb2fcbeaecfd63f40d8f3abb8b852f402d30c6d5b00cfacfe1cfdb29148bbac8e2b0203010001";
    private static final int ESSAIS = 3;
    private static final long PLAFOND = 200L << 20;
    private final File dossier;
    private final int base;
    private final int appli;
    private final String adresse;
    private final String cle;

    /** base = version des fichiers livrés dans l'application ; appli = son versionCode. */
    MiseAJour(File dossier, int base, int appli, String adresse, String cle) {
        this.dossier = dossier;
        this.base = base;
        this.appli = appli;
        this.adresse = adresse;
        this.cle = cle;
    }

    /** Au démarrage : le dossier de la nouveauté à montrer, ou null pour le jeu d'origine. */
    synchronized File choisir() {
        int n = installee();
        if (n == 0) return null;
        int essais = lire("essais_" + n);
        if (essais >= ESSAIS) { // jamais bien démarrée : on revient en arrière et on ne la reprend plus
            ecrire("refusee", n);
            effacer(new File(dossier, "v" + n));
            return choisir();
        }
        if (essais >= 0) ecrire("essais_" + n, essais + 1);
        return new File(dossier, "v" + n);
    }

    /** Le jeu s'est bien affiché : cette version est bonne, les anciennes ne servent plus. */
    synchronized void valider(File active) {
        if (active == null) return;
        int n = Integer.parseInt(active.getName().substring(1));
        ecrire("essais_" + n, -1);
        File[] tout = dossier.listFiles();
        if (tout != null) for (File f : tout) if (f.getName().matches("v\\d+") && Integer.parseInt(f.getName().substring(1)) < n) effacer(f);
    }

    /** La plus récente version complète, ou 0. */
    synchronized int installee() {
        int n = 0;
        File[] tout = dossier.listFiles();
        if (tout != null) for (File f : tout) {
            if (!f.getName().matches("v\\d{1,8}")) continue;
            int v = Integer.parseInt(f.getName().substring(1));
            if (v <= base) effacer(f); // l'application elle-même est plus récente
            else n = Math.max(n, v);
        }
        return n;
    }

    /** Cherche une nouveauté et l'installe. Renvoie true s'il y en a une nouvelle, montrée au prochain démarrage. */
    boolean chercher(long limite) throws Exception {
        byte[] a = lireTout(ouvrir("maj.txt"), 1 << 16);
        int fin = 0;
        while (fin < a.length && a[fin] != '\n') fin++;
        if (fin >= a.length) throw new IOException("annonce vide");
        byte[] corps = Arrays.copyOfRange(a, fin + 1, a.length);
        Signature s = Signature.getInstance("SHA256withRSA");
        s.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(octets(cle))));
        s.update(corps);
        if (!s.verify(octets(new String(a, 0, fin, StandardCharsets.US_ASCII).trim()))) throw new IOException("signature refusée");
        Properties p = new Properties();
        p.load(new ByteArrayInputStream(corps));
        int n = Integer.parseInt(p.getProperty("version"));
        long taille = Long.parseLong(p.getProperty("taille"));
        if (n <= Math.max(base, installee()) || n == lire("refusee") || Integer.parseInt(p.getProperty("appli")) > appli) return false;
        if (taille > limite || taille > PLAFOND) return false;
        if (!dossier.isDirectory() && !dossier.mkdirs()) throw new IOException("dossier");
        File zip = new File(dossier, "recu.zip"), prov = new File(dossier, "prov");
        try {
            MessageDigest h = MessageDigest.getInstance("SHA-256");
            try (InputStream e = ouvrir(p.getProperty("fichier")); OutputStream o = new FileOutputStream(zip)) {
                byte[] b = new byte[1 << 16];
                long t = 0;
                for (int k; (k = e.read(b)) > 0; ) {
                    if ((t += k) > taille) throw new IOException("trop long");
                    h.update(b, 0, k);
                    o.write(b, 0, k);
                }
            }
            if (!Arrays.equals(h.digest(), octets(p.getProperty("sha256")))) throw new IOException("fichier abîmé");
            effacer(prov);
            deplier(zip, prov);
            synchronized (this) {
                ecrire("essais_" + n, 0);
                if (!prov.renameTo(new File(dossier, "v" + n))) throw new IOException("rangement");
            }
            return true;
        } finally {
            effacer(zip);
            effacer(prov);
        }
    }

    private static void deplier(File zip, File vers) throws IOException {
        String racine = vers.getCanonicalPath() + File.separator;
        long total = 0;
        try (ZipInputStream z = new ZipInputStream(new FileInputStream(zip))) {
            byte[] b = new byte[1 << 16];
            for (ZipEntry e; (e = z.getNextEntry()) != null; ) {
                if (e.isDirectory()) continue;
                File f = new File(vers, e.getName());
                if (!f.getCanonicalPath().startsWith(racine)) throw new IOException("chemin interdit");
                File d = f.getParentFile();
                if (d == null || !d.isDirectory() && !d.mkdirs()) throw new IOException("dossier");
                try (OutputStream o = new FileOutputStream(f)) {
                    for (int k; (k = z.read(b)) > 0; ) {
                        if ((total += k) > PLAFOND) throw new IOException("trop gros");
                        o.write(b, 0, k);
                    }
                }
            }
        }
        if (total == 0) throw new IOException("vide");
    }

    private InputStream ouvrir(String nom) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(adresse + nom).openConnection();
        c.setConnectTimeout(15000);
        c.setReadTimeout(30000);
        c.setUseCaches(false);
        if (c.getResponseCode() != 200) {
            c.disconnect();
            throw new IOException("réponse " + c.getResponseCode());
        }
        return c.getInputStream();
    }

    private static byte[] lireTout(InputStream e, int max) throws IOException {
        try (InputStream i = e) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            for (int k; (k = i.read(b)) > 0; ) {
                o.write(b, 0, k);
                if (o.size() > max) throw new IOException("trop long");
            }
            return o.toByteArray();
        }
    }

    private static byte[] octets(String hexa) {
        byte[] r = new byte[hexa.length() / 2];
        for (int i = 0; i < r.length; i++) r[i] = (byte) Integer.parseInt(hexa.substring(2 * i, 2 * i + 2), 16);
        return r;
    }

    private int lire(String nom) {
        try {
            return Integer.parseInt(new String(lireTout(new FileInputStream(new File(dossier, nom)), 64), StandardCharsets.US_ASCII).trim());
        } catch (IOException | NumberFormatException e) {
            return 0;
        }
    }

    private void ecrire(String nom, int n) {
        try (OutputStream o = new FileOutputStream(new File(dossier, nom))) {
            o.write(String.valueOf(n).getBytes(StandardCharsets.US_ASCII));
        } catch (IOException e) {
            // plus de place : le jeu d'origine marche toujours
        }
    }

    private static void effacer(File f) {
        File[] d = f.listFiles();
        if (d != null) for (File x : d) effacer(x);
        if (f.exists() && !f.delete()) f.deleteOnExit();
    }
}
