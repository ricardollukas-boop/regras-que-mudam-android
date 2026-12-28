package com.sidekinlabs.regrasquemudam;

import android.app.Activity;
import android.content.pm.ApplicationInfo;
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
import java.util.ArrayDeque;

/** Google AdMob ads and the one-time "Remove ads" purchase. Talks to the game through short text messages. */
final class Monetize implements PurchasesUpdatedListener {
    // Quando o Google não tem anúncio, espera cada vez mais antes de pedir de novo
    // (30 s, 1, 2, 4, 8 min, no máximo 10 min). Pedir sem parar derruba a taxa de preenchimento.
    private static long backoffMs(int fails) { return Math.min(30000L << Math.min(Math.max(fails, 1) - 1, 5), 600000L); }
    interface Out { void send(String message); }

    static final String REWARDED = "ca-app-pub-2430144300919107/7961617895";
    static final String INTERSTITIAL = "ca-app-pub-2430144300919107/1056143242";
    static final String REMOVE_ADS = "regras_remove_ads";

    private final Activity act;
    private final Out out;
    private final SharedPreferences prefs;
    private final Handler main = new Handler(Looper.getMainLooper());
    // As respostas só avançam o jogo com a Activity em primeiro plano.
    private final ArrayDeque<String> deferred = new ArrayDeque<>();
    private boolean consentChecked, updating, webReady, initializing, purchasing, connecting, pending, pricing;
    private int consentVersion, initVersion, priceVersion, connectionVersion, ackVersion;
    private long retryConsent, retryInit;
    private Runnable consentLimit, initLimit;
    private final Runnable tryInit = this::pump;
    private boolean lastSignal;
    private volatile long rewardExpiry;
    private final Runnable expireReward = () -> { updateReward(false); pump(); };
    private final Runnable reconcile = this::reconcilePurchase;
    private static final long START_LIMIT = 60_000L, LOAD_LIMIT = 90_000L;
    private static final boolean GRANT_OWNER_REVIVE = false;
    private static final boolean SIGNAL_REWARD = false;
    private static final String DEMO_R = "ca-app-pub-3940256099942544/5224354917";
    private static final String DEMO_I = "ca-app-pub-3940256099942544/1033173712";
    private static final long MAX_AGE_MS = 45 * 60 * 1000L;

    private ConsentInformation consent;
    private final boolean demo;
    private boolean active, destroyed, noAds, adsReady, formVisible, checkForm, ownershipChecked, restoringPurchase;
    private int restoreGeneration;
    private Presentation current;
    private BillingClient billing;
    private ProductDetails product;

    Monetize(Activity act, Out out) {
        this.act = act;
        this.out = out;
        demo = (act.getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        prefs = act.getSharedPreferences("store", Activity.MODE_PRIVATE);
        noAds = prefs.getBoolean("noads", false);

        // Ask Play before loading an ad on a fresh installation. A failed
        // restore must never erase a locally confirmed ad-free purchase.
        main.postDelayed(this::ownershipReady, 10000);
        startBilling();
        startAds();
    }

    private boolean alive() { return !destroyed && !act.isFinishing() && !act.isDestroyed(); }
    private boolean foreground() { return active && alive(); }
    private void send(String value) {
        if (!alive() || !webReady) return;
        if (!active || current != null || !act.hasWindowFocus()) deferred.addLast(value);
        else out.send(value);
    }

    private void flush() {
        while (foreground() && act.hasWindowFocus() && current == null && !deferred.isEmpty()) out.send(deferred.removeFirst());
    }

    // Only Pulso's WebView reads this snapshot off the main thread.
    boolean rewardedReady() { return SystemClock.elapsedRealtime() < rewardExpiry; }
    private void updateReward(boolean force) {
        if (!SIGNAL_REWARD) return;
        long expiry = permitted() && reward.wanted && reward.ad != null ? reward.loadedAt + MAX_AGE_MS : 0;
        main.removeCallbacks(expireReward);
        long left = expiry - SystemClock.elapsedRealtime();
        boolean ready = left > 0;
        rewardExpiry = ready ? expiry : 0;
        if (ready) main.postDelayed(expireReward, left);
        if (webReady && (force || ready != lastSignal)) {
            lastSignal = ready;
            send("rewardedReady:" + (ready ? 1 : 0));
        }
    }

    void handle(String cmd) {
        if (!alive() || cmd == null) return;
        switch (cmd) {
            case "hello":
                webReady = true;
                send("noads:" + (noAds ? 1 : 0));
                String price = price();
                if (price != null) send("price:" + price);
                privacyStatus();
                updateReward(true);
                break;
            case "privacyOptions": showPrivacy(); break;
            case "prepR": if (!reward.blocked()) reward.want(); break;
            case "prepI": if (!noAds) inter.want(); break;
            case "idleAds": reward.pauseDemand(); inter.pauseDemand(); updateReward(false); break;
            case "rewarded": show(true); break;
            case "inter": show(false); break;
            case "buy": buy(); break;
            default: break;
        }
    }

    void pause() {
        active = false;
        main.removeCallbacks(tryInit);
        main.removeCallbacks(reconcile);
        reward.unschedule();
        inter.unschedule();
        updateReward(false);
    }

    void resume() {
        if (!alive()) return;
        active = true;
        flush();
        if (purchasing) {
            main.removeCallbacks(reconcile);
            main.postDelayed(reconcile, 3000);
        } else if (!billingReady()) startBilling();
        else {
            if (ownershipChecked && !restoringPurchase) restore(false);
            if (product == null && !noAds) queryProduct();
        }
        if (retryConsent != 0 && SystemClock.elapsedRealtime() >= retryConsent &&
                !formVisible && !checkForm && current == null && !purchasing) startAds();
        checkConsentForm();
        pump();
        if (current != null) current.onReturn();
    }

    void focused() {
        if (!foreground()) return;
        flush();
        checkConsentForm();
        if (current != null) current.onReturn();
    }

    private void ownershipReady() {
        if (!alive()) return;
        ownershipChecked = true;
        pump();
    }

    private void resetAds() {
        reward.clear();
        inter.clear();
        updateReward(false);
    }

    // Do not reuse the previous session's permission while the current UMP request is in flight.
    private void startAds() {
        if (!alive() || updating || formVisible) return;
        consentChecked = false;
        retryConsent = 0;
        updating = true;
        resetAds();
        int id = ++consentVersion;
        consentLimit = () -> consentUpdated(id, false);
        main.postDelayed(consentLimit, START_LIMIT);
        try {
            consent = UserMessagingPlatform.getConsentInformation(act);
            consent.requestConsentInfoUpdate(act, new ConsentRequestParameters.Builder().build(),
                () -> consentUpdated(id, true), error -> consentUpdated(id, false));
        } catch (RuntimeException failure) { consentUpdated(id, false); }
    }

    private void consentUpdated(int id, boolean success) {
        if (!alive() || !updating || id != consentVersion) return;
        main.removeCallbacks(consentLimit);
        updating = false;
        checkForm = success;
        if (!success) retryConsent = SystemClock.elapsedRealtime() + START_LIMIT;
        privacyStatus();
        checkConsentForm();
    }

    private void checkConsentForm() {
        if (!checkForm || !foreground() || current != null || formVisible || purchasing) return;
        checkForm = false;
        formVisible = true;
        int id = ++consentVersion;
        try {
            UserMessagingPlatform.loadAndShowConsentFormIfRequired(act,
                error -> consentChanged(id, error != null, false));
        } catch (RuntimeException failure) { consentChanged(id, true, false); }
    }

    private boolean privacyRequired() {
        return consent != null && consent.getPrivacyOptionsRequirementStatus() ==
                ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }

    private void privacyStatus() { send("privacy:" + (privacyRequired() ? 1 : 0)); }

    private void showPrivacy() {
        if (!foreground() || current != null || formVisible || purchasing || !privacyRequired()) return;
        if (updating || checkForm) { send("privacyError:1"); return; }
        formVisible = true;
        int id = ++consentVersion;
        resetAds();
        try {
            UserMessagingPlatform.showPrivacyOptionsForm(act, error -> consentChanged(id, error != null, true));
        } catch (RuntimeException failure) { consentChanged(id, true, true); }
    }

    private void consentChanged(int id, boolean failed, boolean privacy) {
        // Never time out or dismiss a player's consent form.
        if (!alive() || id != consentVersion || !formVisible) return;
        formVisible = false;
        if (!privacy || failed) consentChecked = !failed;
        if (failed) retryConsent = SystemClock.elapsedRealtime() + START_LIMIT;
        privacyStatus();
        if (failed && privacy) send("privacyError:1");
        if (!consentChecked || !consent.canRequestAds()) { resetAds(); return; }
        pump();
    }

    private boolean permitted() {
        return webReady && foreground() && consentChecked && !updating && ownershipChecked &&
                current == null && !purchasing && !restoringPurchase && !formVisible && !checkForm &&
                consent != null && consent.canRequestAds();
    }

    private void pump() {
        updateReward(false);
        if (!permitted() || (!reward.wanted && !inter.wanted)) return;
        if (adsReady) {
            reward.load();
            inter.load();
            return;
        }
        if (initializing) return;
        main.removeCallbacks(tryInit);
        long wait = retryInit - SystemClock.elapsedRealtime();
        if (wait > 0) { main.postDelayed(tryInit, wait); return; }
        initializing = true;
        int id = ++initVersion;
        initLimit = () -> initialized(id, false);
        main.postDelayed(initLimit, START_LIMIT);
        try {
            MobileAds.setRequestConfiguration(new RequestConfiguration.Builder()
                .setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_PG).build());
            final android.content.Context context = act.getApplicationContext();
            new Thread(() -> {
                try {
                    MobileAds.initialize(context, status -> main.post(() -> initialized(id, true)));
                } catch (RuntimeException failure) { main.post(() -> initialized(id, false)); }
            }, "Regras-ads").start();
        } catch (RuntimeException failure) { initialized(id, false); }
    }

    private void initialized(int id, boolean success) {
        if (!alive() || !initializing || id != initVersion) return;
        main.removeCallbacks(initLimit);
        initializing = false;
        adsReady = success;
        if (!success) retryInit = SystemClock.elapsedRealtime() + START_LIMIT;
        pump();
    }

    // Only a level eligible for this format asks for a preload.
    // Keep one in-flight load and at most one delayed retry per format.
    private abstract class Slot<T> {
        private final Runnable retry = this::load;
        private Runnable loadLimit;
        private int fails, epoch;
        private long retryAt, loadedAt;
        private T ad;
        private boolean loading, wanted;

        boolean blocked() { return GRANT_OWNER_REVIVE && noAds; }
        abstract void begin(int ticket);
        void want() { wanted = true; pump(); }
        void unschedule() { main.removeCallbacks(retry); }
        void pauseDemand() { wanted = false; unschedule(); }
        void clear() {
            if (loadLimit != null) main.removeCallbacks(loadLimit);
            epoch++; ad = null; loading = false; fails = 0; retryAt = 0;
            unschedule();
        }
        void loaded(int ticket, T value) {
            if (!alive() || ticket != epoch || !loading) return;
            main.removeCallbacks(loadLimit);
            loading = false;
            if (blocked() || formVisible || !consentChecked || !consent.canRequestAds()) return;
            ad = value; loadedAt = SystemClock.elapsedRealtime(); fails = 0; retryAt = 0;
            updateReward(false);
        }
        void failed(int ticket) {
            if (!alive() || ticket != epoch || !loading) return;
            main.removeCallbacks(loadLimit);
            loading = false;
            retryAt = SystemClock.elapsedRealtime() + backoffMs(++fails);
            load();
        }
        void expire() {
            if (ad != null && SystemClock.elapsedRealtime() - loadedAt >= MAX_AGE_MS) ad = null;
        }
        void load() {
            unschedule();
            expire();
            if (blocked() || !wanted || !adsReady || !permitted() || ad != null || loading) return;
            long left = retryAt - SystemClock.elapsedRealtime();
            if (left > 0) { main.postDelayed(retry, left); return; }
            loading = true;
            int ticket = ++epoch;
            loadLimit = () -> failed(ticket);
            main.postDelayed(loadLimit, LOAD_LIMIT);
            try { begin(ticket); } catch (RuntimeException failure) { failed(ticket); }
        }
        T take() {
            expire();
            if (blocked() || !wanted || !permitted() || ad == null || !act.hasWindowFocus()) return null;
            T value = ad;
            ad = null;
            pauseDemand();
            return value;
        }
    }

    private final Slot<RewardedAd> reward = new Slot<RewardedAd>() {
        @Override void begin(final int ticket) {
            RewardedAd.load(act, demo ? DEMO_R : REWARDED, new AdRequest.Builder().build(),
                    new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(RewardedAd ad) { loaded(ticket, ad); }
                @Override public void onAdFailedToLoad(LoadAdError e) { failed(ticket); }
            });
        }
    };

    private final Slot<InterstitialAd> inter = new Slot<InterstitialAd>() {
        @Override boolean blocked() { return noAds; }
        @Override void begin(final int ticket) {
            InterstitialAd.load(act, demo ? DEMO_I : INTERSTITIAL, new AdRequest.Builder().build(),
                    new InterstitialAdLoadCallback() {
                @Override public void onAdLoaded(InterstitialAd ad) { loaded(ticket, ad); }
                @Override public void onAdFailedToLoad(LoadAdError e) { failed(ticket); }
            });
        }
    };

    private void show(boolean rewarded) {
        if (current != null) return;
        if (rewarded && GRANT_OWNER_REVIVE && noAds) { send("rewarded:ok"); return; }
        if (!rewarded && noAds) { send("inter:skip"); return; }
        RewardedAd r = rewarded ? reward.take() : null;
        InterstitialAd i = rewarded ? null : inter.take();
        if (r == null && i == null) {
            send(rewarded ? "rewarded:na" : "inter:skip");
            if (rewarded) reward.want();
            else inter.pauseDemand();
            return;
        }
        final Presentation p = new Presentation(rewarded);
        current = p;
        updateReward(false);
        try {
            if (r != null) {
                r.setFullScreenContentCallback(p);
                r.show(act, item -> p.earn());
            } else {
                i.setFullScreenContentCallback(p);
                i.show(act);
            }
            if (current == p) main.postDelayed(p.checkReturn, 10000);
        } catch (RuntimeException failure) { p.finish(true); }
    }

    // The SDK owns its own Activity. Never relaunch the game or close an ad
    // because a timer elapsed. Recover a lost callback only with the game in focus.
    private final class Presentation extends FullScreenContentCallback {
        final boolean rewarded;
        boolean earned, visible, dismissed;
        final Runnable checkReturn = () -> {
            if (this == current && foreground() && act.hasWindowFocus()) finish(!visible);
        };
        Presentation(boolean rewarded) { this.rewarded = rewarded; }
        void onReturn() {
            main.removeCallbacks(checkReturn);
            main.postDelayed(checkReturn, 1800);
        }
        void earn() {
            if (this != current) return;
            earned = true;
            if (dismissed) finish(false);
        }
        @Override public void onAdShowedFullScreenContent() { visible = true; }
        @Override public void onAdImpression() { visible = true; }
        @Override public void onAdDismissedFullScreenContent() {
            if (this != current || dismissed) return;
            dismissed = true;
            visible = true;
            if (rewarded && !earned) main.postDelayed(() -> finish(false), 700);
            else finish(false);
        }
        @Override public void onAdFailedToShowFullScreenContent(AdError e) { finish(true); }
        void finish(boolean failed) {
            if (this != current || !alive()) return;
            current = null;
            main.removeCallbacks(checkReturn);
            flush();
            if (rewarded) {
                send(failed ? "rewarded:na" : earned ? "rewarded:ok" : "rewarded:no");
                if ((failed || !earned) && !reward.blocked()) reward.want();
            } else send(failed ? "inter:skip" : "inter:done");
            checkConsentForm();
            pump();
        }
    }

    /* ---------- "Remove ads" purchase ---------- */
    private boolean billingReady() {
        try { return billing != null && billing.isReady(); }
        catch (RuntimeException e) { return false; }
    }

    private void closeBilling() {
        ++connectionVersion;
        ++priceVersion;
        ++restoreGeneration;
        pricing = connecting = false;
        product = null;
        BillingClient old = billing;
        billing = null;
        if (old != null) {
            try { old.endConnection(); } catch (RuntimeException ignored) { }
        }
    }

    private void unavailable(int id) {
        if (!alive() || id != connectionVersion) return;
        closeBilling();
        if (purchasing || restoringPurchase) send("buy:fail");
        purchasing = restoringPurchase = false;
        main.removeCallbacks(reconcile);
        send("price:");
        ownershipReady();
        checkConsentForm();
    }

    private void startBilling() {
        if (!alive() || connecting || billingReady()) return;
        connecting = true;
        int id = ++connectionVersion;
        try {
            billing = BillingClient.newBuilder(act)
                    .setListener(this)
                    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
                    .enableAutoServiceReconnection()
                    .build();
            billing.startConnection(new BillingClientStateListener() {
                @Override public void onBillingSetupFinished(BillingResult r) {
                    main.post(() -> {
                        if (!alive() || id != connectionVersion || !connecting) return;
                        if (r.getResponseCode() != BillingClient.BillingResponseCode.OK || !billingReady()) {
                            unavailable(id); return;
                        }
                        connecting = false;
                        queryProduct();
                        if (!restoringPurchase && !purchasing) restore(false);
                    });
                }
                @Override public void onBillingServiceDisconnected() {
                    main.post(() -> { if (!billingReady()) unavailable(id); });
                }
            });
            main.postDelayed(() -> { if (connecting) unavailable(id); }, 15000);
        } catch (RuntimeException failure) { unavailable(id); }
    }

    private void queryProduct() {
        if (pricing || !billingReady()) return;
        int id = ++priceVersion;
        pricing = true;
        try {
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                    .setProductList(Collections.singletonList(QueryProductDetailsParams.Product.newBuilder()
                            .setProductId(REMOVE_ADS).setProductType(BillingClient.ProductType.INAPP).build()))
                    .build();
            billing.queryProductDetailsAsync(params, (r, result) -> main.post(() -> {
                if (!alive() || id != priceVersion || !pricing) return;
                pricing = false;
                if (r.getResponseCode() != BillingClient.BillingResponseCode.OK || result == null ||
                        result.getProductDetailsList() == null) return;
                for (ProductDetails item : result.getProductDetailsList()) {
                    if (REMOVE_ADS.equals(item.getProductId())) {
                        product = item;
                        String label = price();
                        if (label != null) send("price:" + label);
                        return;
                    }
                }
            }));
            main.postDelayed(() -> { if (id == priceVersion) pricing = false; }, 15000);
        } catch (RuntimeException failure) { pricing = false; }
    }

    private String price() {
        if (product == null || product.getOneTimePurchaseOfferDetails() == null) return null;
        return product.getOneTimePurchaseOfferDetails().getFormattedPrice();
    }

    private void failedRestore(int ticket) {
        if (!alive() || ticket != restoreGeneration) return;
        ++restoreGeneration;
        if (restoringPurchase) send("buy:fail");
        restoringPurchase = false;
        ownershipReady();
    }

    private void restore(boolean purchaseResponse) {
        final int ticket = ++restoreGeneration;
        restoringPurchase = purchaseResponse;
        updateReward(false);
        if (!billingReady()) { failedRestore(ticket); return; }
        main.postDelayed(() -> failedRestore(ticket), 20000);
        try {
            billing.queryPurchasesAsync(QueryPurchasesParams.newBuilder()
                    .setProductType(BillingClient.ProductType.INAPP).build(), (r, purchases) -> main.post(() -> {
                if (!alive() || ticket != restoreGeneration) return;
                if (!billingReady() || r.getResponseCode() != BillingClient.BillingResponseCode.OK || purchases == null) {
                    failedRestore(ticket); return;
                }
                Purchase confirmed = null;
                boolean waiting = false;
                for (Purchase p : purchases) {
                    if (p == null || p.getProducts() == null) { failedRestore(ticket); return; }
                    if (!p.getProducts().contains(REMOVE_ADS)) continue;
                    if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) confirmed = p;
                    else if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) waiting = true;
                    else { failedRestore(ticket); return; }
                }
                ++restoreGeneration;
                restoringPurchase = false;
                pending = confirmed == null && waiting;
                if (!pending) setNoAds(confirmed != null, purchaseResponse && confirmed != null);
                else ownershipReady();
                if (confirmed != null) acknowledge(confirmed);
                if (purchaseResponse && confirmed == null) send(pending ? "buy:pending" : "buy:fail");
            }));
        } catch (RuntimeException failure) { failedRestore(ticket); }
    }

    private void reconcilePurchase() {
        if (!purchasing || !foreground()) return;
        purchasing = false;
        restore(true);
        checkConsentForm();
    }

    private void buy() {
        if (purchasing || restoringPurchase) return;
        if (!foreground() || formVisible || current != null) { send("buy:fail"); return; }
        if (noAds) { send("noads:1"); send("buy:ok"); return; }
        if (!billingReady()) { send("buy:fail"); startBilling(); return; }
        if (pending) { restore(true); return; }
        if (price() == null) { send("buy:fail"); queryProduct(); return; }
        ++restoreGeneration;
        purchasing = true;
        updateReward(false);
        try {
            BillingFlowParams params = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(Collections.singletonList(
                            BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(product).build()))
                    .build();
            BillingResult r = billing.launchBillingFlow(act, params);
            if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                if (foreground()) main.postDelayed(reconcile, 90000);
                return;
            }
            purchasing = false;
            if (r.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) restore(true);
            else send("buy:fail");
        } catch (RuntimeException failure) { purchasing = false; send("buy:fail"); }
        checkConsentForm();
        pump();
    }

    @Override public void onPurchasesUpdated(BillingResult r, List<Purchase> purchases) {
        int code = r.getResponseCode();
        main.post(() -> {
            if (!alive()) return;
            purchasing = false;
            main.removeCallbacks(reconcile);
            checkConsentForm();
            if (code == BillingClient.BillingResponseCode.OK && purchases != null) {
                for (Purchase p : purchases) {
                    if (p == null || p.getProducts() == null || !p.getProducts().contains(REMOVE_ADS)) continue;
                    if (p.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                        ++restoreGeneration;
                        restoringPurchase = pending = false;
                        setNoAds(true, true);
                        acknowledge(p);
                        return;
                    }
                    if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) {
                        ++restoreGeneration;
                        restoringPurchase = false;
                        pending = true;
                        send("buy:pending");
                        pump();
                        return;
                    }
                }
                send("buy:fail");
            } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
                restore(true);
            } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
                send("buy:cancel");
            } else send("buy:fail");
            pump();
        });
    }

    private String acknowledging;
    private int ackRetries;
    private final Runnable retryAck = () -> {
        if (!foreground() || !noAds || purchasing || restoringPurchase) return;
        if (billingReady()) restore(false);
        else startBilling();
    };

    private void ackDone(int id, boolean ok) {
        if (!alive() || id != ackVersion || acknowledging == null) return;
        acknowledging = null;
        main.removeCallbacks(retryAck);
        if (ok) ackRetries = 0;
        else if (noAds && ackRetries < 4) main.postDelayed(retryAck, 30000L << ackRetries++);
    }

    private void acknowledge(Purchase p) {
        if (p.isAcknowledged()) {
            ++ackVersion;
            acknowledging = null;
            ackRetries = 0;
            main.removeCallbacks(retryAck);
            return;
        }
        String token = p.getPurchaseToken();
        if (token == null || token.isEmpty() || token.equals(acknowledging)) return;
        acknowledging = token;
        int id = ++ackVersion;
        main.postDelayed(() -> ackDone(id, false), 20000);
        try {
            billing.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder()
                    .setPurchaseToken(token).build(), r -> main.post(() ->
                    ackDone(id, r.getResponseCode() == BillingClient.BillingResponseCode.OK)));
        } catch (RuntimeException failure) { ackDone(id, false); }
    }

    private void setNoAds(boolean value, boolean justBought) {
        boolean changed = value != noAds;
        noAds = value;
        prefs.edit().putBoolean("noads", value).apply();
        if (value) {
            inter.clear();
            inter.pauseDemand();
            if (GRANT_OWNER_REVIVE) { reward.clear(); reward.pauseDemand(); }
        } else {
            ++ackVersion;
            acknowledging = null;
            ackRetries = 0;
            main.removeCallbacks(retryAck);
        }
        ownershipReady();
        if (changed || justBought) send("noads:" + (value ? 1 : 0));
        if (justBought) send("buy:ok");
    }

    void destroy() {
        if (destroyed) return;
        destroyed = true; active = false; current = null; rewardExpiry = 0;
        deferred.clear();
        reward.clear(); inter.clear();
        main.removeCallbacksAndMessages(null);
        closeBilling();
    }
}
