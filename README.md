# Rules That Change / Regras que Mudam (Android)

Sidekin Labs game. The game itself (HTML/JS) is in `app/src/main/assets/www/`; the app is a WebView with Google AdMob ads (rewarded video to continue a run, a full-screen ad every few runs) and a one-time "Remove ads" purchase (`regras_remove_ads`).

- Package: `com.sidekinlabs.regrasquemudam`, target SDK 36
- Language: English by default, Portuguese on phones set to Portuguese (`i18n.js`)
- Build: GitHub Actions builds an unsigned AAB on every push (see the `builds` branch). It is signed with the upload key before going to Google Play.
- Store material: `loja/`
