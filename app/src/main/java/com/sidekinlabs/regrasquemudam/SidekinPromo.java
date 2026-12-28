package com.sidekinlabs.regrasquemudam;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.webkit.JavascriptInterface;

import com.google.android.play.core.review.ReviewInfo;
import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

/** Sidekin Labs · "Mais jogos" (página da Sidekin Labs na Play Store) e avaliação oficial dentro do jogo. */
public final class SidekinPromo {
    private static final String DEV = "https://play.google.com/store/apps/developer?id=Sidekin+Labs";
    private final Activity activity;
    private boolean asking;

    public SidekinPromo(Activity activity) { this.activity = activity; }

    @JavascriptInterface
    public void moreGames() {
        activity.runOnUiThread(() -> {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(DEV)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                activity.startActivity(new Intent(i).setPackage("com.android.vending"));
            } catch (Exception e) {
                try { activity.startActivity(i); } catch (Exception ignored) { }
            }
        });
    }

    @JavascriptInterface
    public String pkg() { return activity.getPackageName(); }

    /** Abre na Play Store a página de um jogo da Sidekin Labs. Só aceita os nossos pacotes. */
    @JavascriptInterface
    public void openGame(String pkg) {
        if (pkg == null || !pkg.matches("com\\.sidekin(labs)?\\.[a-z0-9]{3,40}")) return;
        activity.runOnUiThread(() -> {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + pkg)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            try {
                activity.startActivity(new Intent(i).setPackage("com.android.vending"));
            } catch (Exception e) {
                try { activity.startActivity(i); } catch (Exception ignored) { }
            }
        });
    }

    @JavascriptInterface
    public void review() {
        activity.runOnUiThread(() -> {
            if (asking || activity.isFinishing()) return;
            asking = true;
            try {
                ReviewManager manager = ReviewManagerFactory.create(activity);
                manager.requestReviewFlow().addOnCompleteListener(task -> {
                    if (!task.isSuccessful() || activity.isFinishing()) { asking = false; return; }
                    ReviewInfo info = task.getResult();
                    manager.launchReviewFlow(activity, info).addOnCompleteListener(done -> asking = false);
                });
            } catch (Throwable t) {
                asking = false;
            }
        });
    }
}
