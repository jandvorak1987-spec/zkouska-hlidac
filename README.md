# MyShop PWA — Nasazení na GitHub & Vercel (PC + Mobil)

## Obsah balíčku
- `index.html` — Finální aplikace MyShop (objednávky, zásilky, PINy, hlídač cen, záruky, analytika, ČNB kurzy, Firebase synchronizace).
- `manifest.json` & `sw.js` & `icon.svg` — PWA konfigurace pro instalaci na plochu PC i telefonu a offline cache.
- `myshop_gmail_sync.gs` — Google Apps Script pro automatické vytěžování objednávek a PINů z Gmailu do Firebase.

## Nasazení přes GitHub + Vercel (3 minuty)
1. Vytvořte nový repozitář na **GitHubu** (např. `myshop-pwa`) a nahrajte do něj všechny 4 webové soubory (`index.html`, `manifest.json`, `sw.js`, `icon.svg`).
2. Na **Vercel.com** klikněte na **Add New → Project**, vyberte repozitář `myshop-pwa` a klikněte na **Deploy**.
3. Otevřete vygenerovanou HTTPS adresu na PC (Chrome/Edge) nebo mobilu (Chrome / Safari) a zvolte **Nainstalovat aplikaci / Přidat na plochu**.
