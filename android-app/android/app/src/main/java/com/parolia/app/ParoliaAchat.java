package com.parolia.app;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Collections;
import java.util.List;

/**
 * Abonnement Parolia Pro avec Google Play.
 * Dans la Play Console : un abonnement « parolia_pro » avec deux forfaits de base, « mensuel » et « annuel ».
 */
@CapacitorPlugin(name = "ParoliaAchat")
public class ParoliaAchat extends Plugin {

    private static final String PRODUIT = "parolia_pro";

    private BillingClient google;
    private PluginCall achatEnCours;

    /** Lance l'action une fois Google Play connecté, sinon refuse l'appel. */
    private void avecGoogle(PluginCall call, Runnable action) {
        getActivity().runOnUiThread(() -> {
            if (google == null) {
                google = BillingClient.newBuilder(getContext())
                    .setListener(this::achatMisAJour)
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                    .enableAutoServiceReconnection()
                    .build();
            }
            if (google.isReady()) {
                action.run();
                return;
            }
            google.startConnection(new BillingClientStateListener() {
                private boolean repondu;

                @Override
                public void onBillingSetupFinished(BillingResult r) {
                    if (repondu) return;
                    repondu = true;
                    if (r.getResponseCode() == BillingResponseCode.OK) getActivity().runOnUiThread(action);
                    else call.reject("indisponible");
                }

                @Override
                public void onBillingServiceDisconnected() {}
            });
        });
    }

    private interface Produit {
        void recu(ProductDetails produit);
    }

    private void chercherProduit(PluginCall call, Produit suite) {
        QueryProductDetailsParams demande = QueryProductDetailsParams.newBuilder()
            .setProductList(Collections.singletonList(QueryProductDetailsParams.Product.newBuilder()
                .setProductId(PRODUIT)
                .setProductType(ProductType.SUBS)
                .build()))
            .build();
        google.queryProductDetailsAsync(demande, (r, resultat) -> {
            List<ProductDetails> produits = resultat.getProductDetailsList();
            if (r.getResponseCode() != BillingResponseCode.OK || produits.isEmpty()) {
                getActivity().runOnUiThread(() -> {
                    if (achatEnCours == call) achatEnCours = null;
                    call.reject("indisponible");
                });
                return;
            }
            getActivity().runOnUiThread(() -> suite.recu(produits.get(0)));
        });
    }

    /** Les forfaits en vente, avec le prix écrit par Google dans la monnaie de la personne. */
    @PluginMethod
    public void forfaits(PluginCall call) {
        avecGoogle(call, () -> chercherProduit(call, produit -> {
            JSArray liste = new JSArray();
            List<ProductDetails.SubscriptionOfferDetails> offres = produit.getSubscriptionOfferDetails();
            if (offres != null) {
                for (ProductDetails.SubscriptionOfferDetails o : offres) {
                    if (o.getOfferId() != null) continue; // seulement les forfaits de base, sans promotion
                    List<ProductDetails.PricingPhase> phases = o.getPricingPhases().getPricingPhaseList();
                    ProductDetails.PricingPhase prix = phases.get(phases.size() - 1);
                    JSObject f = new JSObject();
                    f.put("plan", o.getBasePlanId());
                    f.put("prix", prix.getFormattedPrice());
                    f.put("micros", prix.getPriceAmountMicros());
                    f.put("monnaie", prix.getPriceCurrencyCode());
                    liste.put(f);
                }
            }
            JSObject r = new JSObject();
            r.put("forfaits", liste);
            call.resolve(r);
        }));
    }

    @PluginMethod
    public void acheter(PluginCall call) {
        String plan = call.getString("plan", "");
        avecGoogle(call, () -> {
            if (achatEnCours != null) {
                call.reject("occupe");
                return;
            }
            achatEnCours = call;
            chercherProduit(call, produit -> ouvrirPaiement(call, produit, plan));
        });
    }

    private void ouvrirPaiement(PluginCall call, ProductDetails produit, String plan) {
        String jeton = null;
        List<ProductDetails.SubscriptionOfferDetails> offres = produit.getSubscriptionOfferDetails();
        if (offres != null) {
            for (ProductDetails.SubscriptionOfferDetails o : offres) {
                if (o.getOfferId() == null && o.getBasePlanId().equals(plan)) jeton = o.getOfferToken();
            }
        }
        if (jeton == null) {
            finirAchat("indisponible", null);
            return;
        }
        BillingResult r = google.launchBillingFlow(getActivity(), BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(Collections.singletonList(
                BillingFlowParams.ProductDetailsParams.newBuilder()
                    .setProductDetails(produit)
                    .setOfferToken(jeton)
                    .build()))
            .build());
        if (r.getResponseCode() != BillingResponseCode.OK) finirAchat(erreur(r), null);
    }

    private static String erreur(BillingResult r) {
        switch (r.getResponseCode()) {
            case BillingResponseCode.USER_CANCELED:
                return "annule";
            case BillingResponseCode.ITEM_ALREADY_OWNED:
                return "deja";
            default:
                return "erreur";
        }
    }

    /** Google Play répond ici après la fenêtre de paiement. */
    private void achatMisAJour(BillingResult r, List<Purchase> achats) {
        getActivity().runOnUiThread(() -> {
            if (r.getResponseCode() != BillingResponseCode.OK || achats == null) {
                finirAchat(erreur(r), null);
                return;
            }
            JSObject etat = lireAchats(achats);
            finirAchat(null, etat);
            notifyListeners("achat", etat, true); // aussi pour un paiement accepté plus tard
        });
    }

    private void finirAchat(String erreur, JSObject etat) {
        PluginCall call = achatEnCours;
        achatEnCours = null;
        if (call == null) return;
        if (erreur == null) call.resolve(etat);
        else call.reject(erreur);
    }

    /** L'abonnement en cours sur ce compte Google Play. */
    @PluginMethod
    public void etat(PluginCall call) {
        avecGoogle(call, () -> google.queryPurchasesAsync(
            QueryPurchasesParams.newBuilder().setProductType(ProductType.SUBS).build(),
            (r, achats) -> {
                if (r.getResponseCode() == BillingResponseCode.OK) call.resolve(lireAchats(achats));
                else call.reject("indisponible");
            }));
    }

    private JSObject lireAchats(List<Purchase> achats) {
        JSObject etat = new JSObject();
        etat.put("pro", false);
        etat.put("attente", false);
        for (Purchase a : achats) {
            if (!a.getProducts().contains(PRODUIT)) continue;
            if (a.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                etat.put("attente", true);
            } else if (a.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                etat.put("pro", true);
                etat.put("jeton", a.getPurchaseToken());
                // Sans cette confirmation, Google rembourse l'achat au bout de trois jours.
                // En cas d'échec, elle est refaite à la prochaine ouverture (etat).
                if (!a.isAcknowledged()) {
                    google.acknowledgePurchase(
                        AcknowledgePurchaseParams.newBuilder().setPurchaseToken(a.getPurchaseToken()).build(),
                        r -> {});
                }
            }
        }
        return etat;
    }

    @Override
    protected void handleOnDestroy() {
        if (google != null) google.endConnection();
        google = null;
    }
}
