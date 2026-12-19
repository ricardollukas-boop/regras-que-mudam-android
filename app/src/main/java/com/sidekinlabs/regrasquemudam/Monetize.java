package com.sidekinlabs.regrasquemudam;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.android.billingclient.api.*;
import com.google.android.gms.ads.*;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

/** Google AdMob ads and the one-time "Remove ads" purchase. Talks to the game through short text messages. */
final class Monetize implements PurchasesUpdatedListener {
    // Quando o Google não tem anúncio, espera cada vez mais antes de pedir de novo
    // (30 s, 1, 2, 4, 8 min, no máximo 10 min). Pedir sem parar derruba a taxa de preenchimento.
    private int rFails, iFails;
    private long rRetryAt, iRetryAt;
    private static long backoffMs(int fails) { return Math.min(30000L << Math.min(Math.max(fails, 1) - 1, 5), 600000L); }
    interface Out { void send(String message); }

    static final String REWARDED = "ca-app-pub-2430144300919107/7961617895";
    static final String INTERSTITIAL = "ca-app-pub-2430144300919107/1056143242";
    static final String REMOVE_ADS = "regras_remove_ads";

    private final Activity act;
    private final Out out;
    private final SharedPreferences prefs;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final AtomicBoolean started = new AtomicBoolean();
    private boolean adsReady, loadingR, loadingI, noAds, showing;
    private RewardedAd rewarded;
    private InterstitialAd interstitial;
    private long rewardedAt, interstitialAt;
    private int session;
    /** Ads cached longer than this are thrown away and reloaded (stale ads can show blank). */
    private static final long MAX_AGE_MS = 45 * 60 * 1000L;
    /** If the ad never reports a real impression, close it after this long. */
    private static final long NO_IMPRESSION_MS = 10_000L;
    /** Hard limit: no ad may keep the player stuck longer than this. */
    private static final long HARD_LIMIT_MS = 60_000L;
    private BillingClient billing;
    private ProductDetails product;

    Monetize(Activity act, Out out) {
        this.act = act;
        this.out = out;
        prefs = act.getSharedPreferences("store", Activity.MODE_PRIVATE);
        noAds = prefs.getBoolean("noads", false);
        startBilling();
        startAds();
    }

    /* ---------- messages from the game ---------- */
    void handle(String cmd) {
        switch (cmd) {
            case "hello": hello(); break;
            case "rewarded": showRewarded(); break;
            case "inter": showInterstitial(); break;
            case "buy": buy(); break;
            default: break;
        }
    }

    private void hello() {
        out.send("noads:" + (noAds ? 1 : 0));
        String price = price();
        if (price != null) out.send("price:" + price);
    }

    /* ---------- ads ---------- */
    private void startAds() {
        ConsentInformation info = UserMessagingPlatform.getConsentInformation(act);
        ConsentRequestParameters params = new ConsentRequestParameters.Builder().build();
        info.requestConsentInfoUpdate(act, params,
                () -> UserMessagingPlatform.loadAndShowConsentFormIfRequired(act, error -> initAds(info)),
                error -> initAds(info));
        if (info.canRequestAds()) initAds(info);
    }

    private void initAds(ConsentInformation info) {
        if (!info.canRequestAds() || !started.compareAndSet(false, true)) return;
        MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
                .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_PG).build());
        new Thread(() -> MobileAds.initialize(act, status -> main.post(() -> {
            adsReady = true;
            loadRewarded();
            loadInterstitial();
        }))).start();
    }


    private void loadRewarded() {
        if (SystemClock.elapsedRealtime() < rRetryAt) return;
        if (!adsReady || rewarded != null || loadingR || act.isFinishing()) return;
        loadingR = true;
        RewardedAd.load(act, REWARDED, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override public void onAdLoaded(RewardedAd ad) { rewarded = ad; rFails = 0; rewardedAt = SystemClock.elapsedRealtime(); loadingR = false; }
            @Override public void onAdFailedToLoad(LoadAdError e) { loadingR = false; rFails++; long d = backoffMs(rFails); rRetryAt = SystemClock.elapsedRealtime() + d; main.postDelayed(Monetize.this::loadRewarded, d); }
        });
    }

    private void loadInterstitial() {
        if (SystemClock.elapsedRealtime() < iRetryAt) return;
        if (!adsReady || noAds || interstitial != null || loadingI || act.isFinishing()) return;
        loadingI = true;
        InterstitialAd.load(act, INTERSTITIAL, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
            @Override public void onAdLoaded(InterstitialAd ad) { interstitial = ad; iFails = 0; interstitialAt = SystemClock.elapsedRealtime(); loadingI = false; }
            @Override public void onAdFailedToLoad(LoadAdError e) { loadingI = false; iFails++; long d = backoffMs(iFails); iRetryAt = SystemClock.elapsedRealtime() + d; main.postDelayed(Monetize.this::loadInterstitial, d); }
        });
    }

    private static boolean stale(long at) { return SystemClock.elapsedRealtime() - at > MAX_AGE_MS; }

    /**
     * Watchdog for ads that freeze (black screen, no close button). If no impression is
     * reported soon, or the ad is still up after the hard limit, bring the game activity back
     * to the front, which closes the stuck ad activity above it.
     */
    private void watch(int s, boolean[] impression, Runnable finish) {
        main.postDelayed(() -> { if (s == session && showing && !impression[0]) rescue(finish); }, NO_IMPRESSION_MS);
        main.postDelayed(() -> { if (s == session && showing) rescue(finish); }, HARD_LIMIT_MS);
    }

    private void rescue(Runnable finish) {
        session++;
        Intent back = new Intent(act, act.getClass())
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        try { act.startActivity(back); } catch (RuntimeException ignored) { }
        finish.run();
    }

    private void showRewarded() {
        if (rewarded != null && stale(rewardedAt)) rewarded = null;
        if (rewarded == null || showing) { out.send("rewarded:na"); loadRewarded(); return; }
        RewardedAd ad = rewarded;
        rewarded = null;
        showing = true;
        final int s = ++session;
        final boolean[] earned = {false};
        final boolean[] impression = {false};
        final boolean[] done = {false};
        final Runnable finish = () -> {
            if (done[0]) return;
            done[0] = true; showing = false; out.send("rewarded:" + (earned[0] ? "ok" : "no")); loadRewarded();
        };
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdImpression() { impression[0] = true; }
            @Override public void onAdDismissedFullScreenContent() { finish.run(); }
            @Override public void onAdFailedToShowFullScreenContent(AdError e) {
                if (done[0]) return;
                done[0] = true; showing = false; out.send("rewarded:na"); loadRewarded();
            }
        });
        watch(s, impression, finish);
        ad.show(act, item -> earned[0] = true);
    }

    private void showInterstitial() {
        if (interstitial != null && stale(interstitialAt)) interstitial = null;
        if (noAds || interstitial == null || showing) { out.send("inter:done"); loadInterstitial(); return; }
        InterstitialAd ad = interstitial;
        interstitial = null;
        showing = true;
        final int s = ++session;
        final boolean[] impression = {false};
        final boolean[] done = {false};
        final Runnable finish = () -> {
            if (done[0]) return;
            done[0] = true; showing = false; out.send("inter:done"); loadInterstitial();
        };
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override public void onAdImpression() { impression[0] = true; }
            @Override public void onAdDismissedFullScreenContent() { finish.run(); }
            @Override public void onAdFailedToShowFullScreenContent(AdError e) { finish.run(); }
        });
        watch(s, impression, finish);
        ad.show(act);
    }

    /* ---------- "Remove ads" purchase ---------- */
    private void startBilling() {
        billing = BillingClient.newBuilder(act)
                .setListener(this)
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                .enableAutoServiceReconnection()
                .build();
        billing.startConnection(new BillingClientStateListener() {
            @Override public void onBillingSetupFinished(BillingResult r) {
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) return;
                queryProduct();
                restore();
            }
            @Override public void onBillingServiceDisconnected() { }
        });
    }

    private void queryProduct() {
        QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(Collections.singletonList(QueryProductDetailsParams.Product.newBuilder()
                        .setProductId(REMOVE_ADS).setProductType(BillingClient.ProductType.INAPP).build()))
                .build();
        billing.queryProductDetailsAsync(params, (r, result) -> {
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK || result == null) return;
            List<ProductDetails> list = result.getProductDetailsList();
            if (list == null || list.isEmpty()) return;
            main.post(() -> {
                product = list.get(0);
                String price = price();
                if (price != null) out.send("price:" + price);
            });
        });
    }

    private String price() {
        if (product == null || product.getOneTimePurchaseOfferDetails() == null) return null;
        return product.getOneTimePurchaseOfferDetails().getFormattedPrice();
    }

    private void restore() {
        billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder()
                .setProductType(BillingClient.ProductType.INAPP).build(), (r, purchases) -> {
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) return;
            boolean owned = false;
            for (Purchase p : purchases) {
                if (p.getProducts().contains(REMOVE_ADS) && p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                    owned = true;
                    acknowledge(p);
                }
            }
            final boolean has = owned;
            main.post(() -> setNoAds(has, false));
        });
    }

    private void buy() {
        if (noAds) { out.send("noads:1"); out.send("buy:ok"); return; }
        if (product == null || !billing.isReady()) { out.send("buy:fail"); queryProduct(); return; }
        BillingFlowParams params = BillingFlowParams.newBuilder()
                .setProductDetailsParamsList(Collections.singletonList(
                        BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product).build()))
                .build();
        BillingResult r = billing.launchBillingFlow(act, params);
        if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) out.send("buy:fail");
    }

    @Override public void onPurchasesUpdated(BillingResult r, List<Purchase> purchases) {
        int code = r.getResponseCode();
        main.post(() -> {
            if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
                for (Purchase p : purchases) {
                    if (!p.getProducts().contains(REMOVE_ADS)) continue;
                    if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) { acknowledge(p); setNoAds(true, true); }
                    else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) out.send("buy:pending");
                }
            } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
                setNoAds(true, true);
            } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
                out.send("buy:cancel");
            } else {
                out.send("buy:fail");
            }
        });
    }

    private void acknowledge(Purchase p) {
        if (p.isAcknowledged()) return;
        billing.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder()
                .setPurchaseToken(p.getPurchaseToken()).build(), r -> { });
    }

    private void setNoAds(boolean value, boolean justBought) {
        boolean changed = value != noAds;
        noAds = value;
        prefs.edit().putBoolean("noads", value).apply();
        if (value) interstitial = null; else loadInterstitial();
        if (changed || justBought) out.send("noads:" + (value ? 1 : 0));
        if (justBought) out.send("buy:ok");
    }

    void destroy() {
        main.removeCallbacksAndMessages(null);
        if (billing != null) billing.endConnection();
    }
}
