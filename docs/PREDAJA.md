# Predaja seje – dražbenik.si

Povzetek dosedanjega dela s Claude in trenutne naloge. Namenjen je novi seji v Claude Code, da lahko delo nadaljuje brez izgube konteksta. Zadnja posodobitev: 24. 11. 2026.

---

## 1. Projekt in pravila sodelovanja

- **Platforma:** dražbenik.si (Dizain d.o.o., Maribor), slovenska spletna dražbena platforma. Testna stran: https://www.drazbe.eu. Projekt je v **testni fazi**, ni javen; pred prehodom v živo se vsi podatki pobrišejo.
- **Repozitorij:** `github.com/kevin17kmetec-creator/Drazbe.si-Novi-` (zaseben), veja `main`. Vercel ob vsakem pushu na `main` objavi drazbe.eu.
- **Drugi repozitorij** `Drazbenik.si_Claude` (javen) vsebuje kopijo in poskusni redizajn. Uporabnik se o njem še odloča – **ne dotikaj se ga**, dokler ne reče drugače. Priporočeno mu je bilo, da ga nastavi kot zasebnega.
- **Jezik:**
  - Odgovori uporabniku: **slovensko**.
  - Komentarji v kodi: **izključno nemško** (stil `// Deutscher Kommentar: ...`).
  - Pozivi za Gemini: angleško, Gemini ne sme vračati kode.
- **Potek vsake naloge:**
  1. Spremembe v kodi.
  2. `npx tsc --noEmit`
  3. `npx vite build`
  4. Preverjanje strežnika: `npx esbuild src/server/app.ts --bundle --platform=node --packages=external --outfile=<scratch>/app.js`
  5. `rm -rf dist`
  6. Commit (nemško sporočilo) in push na `main`.
  7. Kratek slovenski povzetek; vedno povej, kaj ni bilo preizkušeno v živo.
- **Pogoji uporabe:** v testni fazi ni treba višati verzije pogojev.
- `AGENTS.md`: testni kotiček in poti `/api/test/*` so odstranjeni; omejitev trajanja dražb je začasno izklopljena (iskati `TESTPHASE`).

## 2. Tehnični pregled

- React 18 + Vite + TypeScript + Tailwind v4. Express strežnik v `src/server/app.ts` (zelo velika datoteka, ~13.000 vrstic), na Vercelu prek `api/`.
- Firebase: Firestore, Auth, Storage, Admin SDK (`src/lib/firebase-admin.ts`, ključ iz `FIREBASE_SERVICE_ACCOUNT` kot JSON ali base64). Odjemalska konfiguracija je v `src/lib/firebase.ts` (projekt `drazbesi`).
- Stripe Connect (destination charges, Checkout Sessions, SEPA prek `customer_balance`) – **testni način**.
- E-pošta: Resend + react-email (`src/emails/AuctionEmailTemplate.tsx`). Vse ostale HTML e-maile `src/server/localizedResend.ts` ob pošiljanju samodejno ovije v okvir platforme (`src/server/emailShell.ts`).
- Cron: `src/server/cronProcessor.ts` (zaključevanje dražb, opomniki, sprostitev sredstev), zaščiten s `CRON_SECRET`.
- CSP: `src/server/csp.ts` in `vercel.json` morata biti usklajena.

**Pasti, na katere smo že naleteli:**
- `safeGetDoc()` vrne ovoj, pri katerem je `exists` **funkcija** (`snap.exists()`). Pri surovih snapshotih iz `.get()` je `exists` lastnost. Zamenjava je povzročila, da se arhiv provizijskih računov nikoli ni zapisal (popravljeno na 28 mestih).
- Inline skripte blokira CSP (zato `public/stripe-callback.js`); za predogled PDF je potreben `blob:` v `frame-src` in `object-src`.
- Usmerjanje je stanje `activeView` s sinhronizacijo URL (`localizedPaths`). Nov zavihek je včasih vedno odprl začetno stran; zdaj `isFreshDeepLink` spoštuje povezave.

**Pomembni pojmi in mesta v kodi:**
- Stanja po dražbi: `post_auction_status` (`awaiting_payment`, `failed_1st`, `awaiting_payment_2nd`, `paid`, `refunded` ...), `payment_status`.
- Stanje prodajalca: `src/lib/sellerAuctionState.ts`.
- Poštnina: `resolveBuyerShipping`, `POST /api/auctions/delivery-choice`, `/api/fees/preview`. Poštnina gre prodajalcu, brez provizije, kupec lahko spremeni izbiro do plačila.
- Spori: `deriveDisputeState(tx)` → `awaiting_seller_proof | under_review | info_requested | resolved_refund | resolved_seller`; `GET /api/orders/my-dispute-states`; odjemalec `src/lib/disputeStates.ts`, `DisputeStatusBanner`. Reklamacija »ni prispelo« je mogoča 5 dni po oddaji; samodejna sprostitev sredstev po 7 dneh.
- Podporni klepet: pogovor `support_<auctionId>_<userId>`, pošiljatelj `'platform'` (prikazan kot »Dražbenik.si«), `POST /api/admin/orders/:id/request-info`.
- Obvestila na platformi: `src/server/notifications.ts` (`createNotification`); adminom gre `notifyAdmins()` (vloga `admin` v `users` + `ADMIN_UIDS`).
- Povezave v e-mailih: `?drazba=<id>`, `/moje-zmage?status=<id>`, `/prodano?status=<id>`, `/prodano?dokaz=<id>`; neprijavljen → prijava in vrnitev prek `post_login_route`.

## 3. Kaj je bilo narejeno (novejše najprej)

| Commit | Vsebina |
|---|---|
| 0cf36a5 | Enoten okvir vseh e-mailov; obvestila adminu (odgovor v podpori, dokaz prodajalca, nova pritožba); lepši vnos v klepetu; po vračilu kupcu ni več »Čaka na plačilo« ali »Plačaj zdaj« |
| 37bcd94 | Vse povezave v e-mailih odprejo pravo vsebino |
| b6431d4 | Status spora na karticah kupca in prodajalca; admin zahteva dodatne informacije prek klepeta |
| 3d36c8a | UX »Pošiljka ni prispela« (5 dni) |
| 1f71cae | Prodajalec ne izbira načina predaje po dražbi; e-maili s prvo sliko dražbe |
| 15114ae | Podvojeno obvestilo o plačilu; napaka SEPA `customer_balance` |
| 602f53f / ed4766c | Izbira predaje pred ponudbo, poštnina v plačilu in pogodbi; »Drugo« pri lastnostih |
| a66e8af / 70caf98 / eb45dd3 | Meni za deljenje, popravek zrušitve, bližnjica »Povabi prijatelja« |
| 776448e | Provizijski računi (napaka `exists`), pogodba obema, račun za provizijo samo kupcu |
| 45f5fda / 44daf29 | Manj praznega prostora; osvežitev ohrani stran |
| fa2d426 / 874f043 | Plačilo po sprejeti 2. priložnosti; ponudba 2. ponudniku v paketu |
| 4bfb993 / 042a64f / f6ccb07 | Obvestila in značke; pogled paketa za prodajalca; ponovna objava neprodanih |
| f5e97a2 | Stripe okno, predogled računov, pogodba brez »račun«, admin pregled provizijskih računov |

**Odprto ali ponujeno, a ne naročeno:**
- Samodejna sprostitev sredstev je po 7 dneh, reklamacija pa od 5. dne; ponujeno je bilo podaljšanje na 10 dni.
- E-mail prodajalcu po plačilu še vedno piše »odposlati ali predati« ne glede na način predaje.
- Ponujeno obvestilo prodajalcu ob prvi ponudbi in gumb »Prijavi težavo«.
- Neskladje omejitve paketa Basic (vmesnik 20, strežnik 50) še ni razrešeno.
- Pravila Firestore za podporne pogovore niso v repozitoriju, zato niso preverjena.
- Status spora na karticah se naloži ob odprtju strani, ni v živo.

## 4. Trenutna naloga: celoten test delovanja

Uporabnik želi, da se **preveri prav vsak potek** – pravilno delovanje in pravilen prikaz pri prodajalcu, kupcu in adminu. Razlog: pri dosedanjem delu se je pojavilo več napak, ki jih ni bilo mogoče ujeti brez testa v živo.

**Scenariji:**
1. Objava posamezne in večpredmetne (paketne) dražbe.
2. Ponujanje dveh kupcev na obeh vrstah dražb (preseganje, izbira predaje pred ponudbo).
3. Prodano / neprodano / ponovna objava (posamezno, ves paket, posamezen predmet iz paketa).
4. Neplačano → ponudba 2. ponudniku → sprejem ali zavrnitev → plačilo 2. ponudnika (`awaiting_payment_2nd`).
5. Plačilo: kartica (Checkout) in SEPA nakazilo (`customer_balance`, Stripe testna simulacija nakazila); podvojeno plačilo.
6. Osebni prevzem: PIN, odklenjen klepet, potrditev prevzema.
7. Pošiljanje po pošti: poštnina, podatki kupca, oddaja, potrditev prejema.
8. Spori: »ni prispelo« (po 5 dneh), dokaz prodajalca, admin zahteva dodatne informacije (podporni klepet), odločitev v korist kupca (vračilo) ali prodajalca; samodejno vračilo, če prodajalec ne odda dokaza.
9. Računi, kupoprodajna pogodba, provizijski račun, sprostitev sredstev in izplačilo.
10. Vsa obvestila na platformi, značke v meniju in vsi e-maili (vsebina in povezave).

**Dogovorjen pristop:**
- Strežnik in odjemalca poganjaš **lokalno v tem delovnem prostoru**, povezano na pravi Firebase projekt `drazbesi` in Stripe **testni način**. Vercela ne spreminjaj.
- Uporabnik je potrdil: Firebase projekt bo kasneje uporabljen za živo stran, vendar so vsi trenutni podatki nepomembni in bodo pred zagonom pobrisani. Stripe je v testnem načinu.
- **Brez `RESEND_API_KEY`**: e-maili se ne pošiljajo; prestrezi jih in izriši.
- Testni uporabniki (ustvari jih prek Admin SDK): prodajalec fizična oseba, prodajalec podjetje, kupec 1, kupec 2, admin; prodajalcu Stripe Connect testni račun.
- Vse testne podatke označi z enotno predpono (npr. `e2e_`) in jih **na koncu pobriši**, tudi v Stripe. Med testom so vidni na drazbe.eu.
- Za hiter potek časa dodaj **testni način**, ki ga vklopi samo lokalna spremenljivka (npr. `E2E_TIME_TRAVEL=1`) in na Vercelu nikoli ni aktiven. Z njim premikaš konec dražbe, rok plačila, 5 dni za reklamacijo in 7 dni za sprostitev; cron poženeš ročno s `CRON_SECRET`.
- V `tests/e2e/` že obstaja `disputes.ts` (emulator + Stripe test) in konfiguracija emulatorja; uporabi ali razširi.
- Uporabi Playwright (že nameščen v okolju) za zaslone vseh treh vlog; posnetke shrani.
- **Rezultat:** poročilo za uporabnika (kaj deluje, kaj ne, s posnetki), popravki napak po običajnem postopku, testi ostanejo v repozitoriju za ponovni zagon.

## 5. Stanje dostopa (24. 11. 2026)

V prejšnji seji so bili **vsi** naslovi blokirani (Firestore, Auth, Storage, Stripe, drazbe.eu) in spremenljivk okolja še ni bilo. Najprej preveri:

```bash
for h in https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://oauth2.googleapis.com https://api.stripe.com https://www.drazbe.eu; do printf "%s " $h; curl -s -o /dev/null -w "%{http_code}\n" --max-time 8 $h; done
env | grep -E "FIREBASE_SERVICE_ACCOUNT|STRIPE_|CRON_SECRET" | sed 's/=.*/=<set>/'
```

Če je kaj še blokirano ali manjka, to uporabniku jasno povej (slovensko) in ne poskušaj obiti omejitev.

**Spremenljivke, ki jih je uporabnik prosil vnesti v nastavitve okolja:**

```
FIREBASE_SERVICE_ACCOUNT=   (JSON v eni vrstici ali base64)
STRIPE_SECRET_KEY=          (sk_test_...)
VITE_STRIPE_PUBLIC_KEY=     (pk_test_...)
STRIPE_WEBHOOK_SECRET=
STRIPE_CONNECT_WEBHOOK_SECRET=
CRON_SECRET=
IDENTITY_LOCK_SECRET=
REFERRAL_HASH_SALT=
ADMIN_UIDS=
APP_URL=http://localhost:3000
```

Neobvezno: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `RECAPTCHA_SECRET_KEY`, `ADMIN_EMAIL`. Ne: `RESEND_API_KEY`.

Stripe webhooki ne morejo doseči lokalnega strežnika. Dogodke sproži s Stripe CLI (`stripe listen --forward-to`), če je dosegljiv, ali pa končno obdelavo plačila pokliči neposredno in to v poročilu jasno navedi.
