# Rehohub apps

_Last updated: 14 December 2026, 11:03 WAT_

Rehohub Suite and the AiPay, AiMove, GreenFed and AiRise apps for Android and iPhone, built with
[Capacitor](https://capacitorjs.com). Like Microsoft 365 on phones, each product is its own app, and **Rehohub Suite**
holds all four. All five use the same Rehohub account and the same server (`https://rehohub.com/api/`), so
everything people do in an app is the same as on the website.

| App           | App ID                 | Opens on                         |
| ------------- | ---------------------- | -------------------------------- |
| Rehohub Suite | `com.rehohub.suite`    | Home screen with all four        |
| AiPay         | `com.rehohub.aipay`    | `products/aipay.html`            |
| AiMove        | `com.rehohub.aimove`   | `products/aimove.html`           |
| GreenFed      | `com.rehohub.greenfed` | `products/greenfed.html`         |
| AiRise        | `com.rehohub.airise`   | `products/airise/dashboard.html` |

## How it fits together

```
apps.json            the five apps: ID, name, start screen, products
web/                 copy of the website's screens (from the second-landing-page repo)
shared/app-shell.js  phone behaviour: back button, outside links, Flutterwave, refresh on return
shared/home.html     the Rehohub Suite home screen
scripts/sync-web.mjs copies the website's screens into web/
scripts/build.mjs    builds apps/<name>/www from web/ for one app (or all)
apps/<name>/         one Capacitor project per app: android/, ios/, assets/ (icon and splash sources)
```

- The screens are the website's own pages, so a change on the website reaches the apps with
  `npm run sync` and a new build.
- A single-product app only carries its own screens and the account pages; links to the other products open
  `rehohub.com` in the phone's browser.
- The apps sign in with a token instead of the website's cookie. The server side of this is
  `api/lib/app_clients.php` in the website repo, which must be on rehohub.com.
- The tour videos stay on rehohub.com and stream from there, which keeps each app around 6 MB.

## What you need

- **Node.js 24** or newer (the Capacitor command-line tool needs it).
- **Android:** Android Studio (any computer).
- **iPhone:** a Mac with Xcode 16 or newer, or a cloud build service such as Codemagic.
- Store accounts, registered to **Rehohub Ltd**: Google Play Console ($25 once) and Apple Developer Program
  ($99 a year; Apple asks for the company's D-U-N-S number).

## Build and run

```bash
npm install
npm run sync -- ../second-landing-page   # only when the website changed (the copy in web/ is already here)
npm run build:all                         # or: npm run build -- aipay
cd apps/suite                             # or aipay, aimove, greenfed, airise
npx cap sync                              # copies the screens into android/ and ios/
npx cap open android                      # Android Studio: press Run with a phone plugged in, or an emulator
npx cap open ios                          # Xcode (Mac): choose your team under Signing, then Run
```

Every time the screens change: `npm run build -- <app>`, then `npx cap sync` in that app's folder.

To change an app's icon or splash screen, replace the pictures in `apps/<name>/assets/` (icon-only.png 1024×1024,
icon-foreground.png and icon-background.png for Android, splash.png 2732×2732) and run
`npm run icons` in that app's folder (it fetches the icon tool just for that run).

## Before the first store release

1. **Server:** the website repo's app sign-in (`api/lib/app_clients.php`, see its DEPLOY.md) must be live on
   rehohub.com.
2. **Google Maps (AiMove):** in Google Cloud → Credentials, add `https://localhost/*` and `capacitor://localhost/*`
   to the Maps key's allowed websites, or the map won't load in the app.
3. **Signing:** in Android Studio, Build → Generate Signed App Bundle creates the upload key. Keep the `.jks` file
   and its passwords safe and outside this repo; losing them means you can't update the app. On iPhone, Xcode
   manages signing with your Apple team.
4. **Version numbers:** raise `versionCode`/`versionName` (`android/app/build.gradle`) and the Version/Build in Xcode
   for every release.
5. **Store listings:** for each app, a name, short and full description, screenshots, the privacy policy link
   (`https://rehohub.com/privacy.html`), the data-safety form (Google) and privacy labels (Apple), and a test account
   the reviewers can sign in with.
6. **Digital items:** Apple and Google require their own in-app payment for digital items bought in an app (paid
   AiRise courses, AiPay e-books, AiRise recruiting packs). Sell those on the website and show what people bought
   in the apps, or add in-app payments before release. Goods, deliveries and meal plans can keep using Flutterwave.
7. **Testing:** Google Play internal testing, then closed testing (Google asks new developer accounts for 12
   testers over 14 days), and Apple TestFlight, before public release.

## Known limits in this first version

- **Google and Facebook sign-in** are hidden in the apps (email and password work). They finish in the phone's
  browser, which can't hand the sign-in back to the app yet; adding app links (`rehohub://`) fixes that.
- **Flutterwave** opens in the phone's browser. When the person comes back to the app, the screen refreshes and
  shows the payment.
- **Push notifications** (order updates, rider jobs) aren't set up yet; they need a Firebase project.
