import React, { useState } from "react";
import {
  ArrowLeft,
  UserPlus,
  Camera,
  Gavel,
  Trophy,
  CreditCard,
  Truck,
  BadgeCheck,
  ChevronDown,
  Clock,
  Heart,
  MessageSquare,
  Layers,
  Wallet,
  Crown,
  ShieldCheck,
  Mail,
  ArrowRight,
} from "lucide-react";
import { ViewState } from "@/src/types";

type Lang = "SLO" | "EN" | "DE";
type L3 = { SLO: string; EN: string; DE: string };

interface Props {
  language: string;
  isLoggedIn: boolean;
  onNavigate: (view: ViewState) => void;
  onBack: () => void;
}

// Deutscher Kommentar: Alle Texte der Seite liegen dreisprachig hier; die Funktion pick() waehlt die aktuelle Sprache
const pick = (o: L3, lang: string) => o[(lang as Lang)] || o.SLO;

const STEPS: { icon: React.ElementType; title: L3; text: L3 }[] = [
  {
    icon: UserPlus,
    title: { SLO: "Prijava in profil", EN: "Sign up and profile", DE: "Anmeldung und Profil" },
    text: {
      SLO: "Ustvarite račun, potrdite e-pošto in izpolnite profil. Brez tega ni mogoče oddajati ponudb ali objavljati dražb.",
      EN: "Create an account, confirm your email and complete your profile. Without this you cannot bid or publish auctions.",
      DE: "Konto erstellen, E-Mail bestätigen und Profil ausfüllen. Ohne das ist weder Bieten noch Einstellen möglich.",
    },
  },
  {
    icon: Camera,
    title: { SLO: "Objava dražbe", EN: "Publishing an auction", DE: "Auktion einstellen" },
    text: {
      SLO: "Prodajalec doda fotografije in opis, določi izklicno ceno, način predaje (osebni prevzem ali pošiljanje) in čas konca. Za objavo mora imeti urejena izplačila.",
      EN: "The seller adds photos and a description, sets the starting price, the handover method (pick-up or shipping) and the end time. Payouts must be set up first.",
      DE: "Der Verkäufer fügt Fotos und Beschreibung hinzu, legt Startpreis, Übergabeart (Abholung oder Versand) und Endzeit fest. Auszahlungen müssen eingerichtet sein.",
    },
  },
  {
    icon: Gavel,
    title: { SLO: "Ponudbe", EN: "Bidding", DE: "Bieten" },
    text: {
      SLO: "Kupci oddajo ponudbe. Vsaka je zavezujoča. Ponudba v zadnjih 60 sekundah ponastavi odštevanje na 60 sekund, zato so vsi v enakem položaju.",
      EN: "Buyers place bids. Every bid is binding. A bid in the last 60 seconds resets the countdown to 60 seconds, so everyone has an equal chance.",
      DE: "Käufer geben Gebote ab. Jedes Gebot ist verbindlich. Ein Gebot in den letzten 60 Sekunden setzt den Countdown auf 60 Sekunden zurück – gleiche Chancen für alle.",
    },
  },
  {
    icon: Trophy,
    title: { SLO: "Zmaga", EN: "Winning", DE: "Zuschlag" },
    text: {
      SLO: "Zmaga najvišja ponudba ob izteku časa. Zmagovalec prejme obvestilo na platformi in po e-pošti ter ima 48 ur za plačilo.",
      EN: "The highest bid at the end wins. The winner is notified on the platform and by email and has 48 hours to pay.",
      DE: "Das höchste Gebot bei Ablauf gewinnt. Der Gewinner wird auf der Plattform und per E-Mail benachrichtigt und hat 48 Stunden Zeit zur Zahlung.",
    },
  },
  {
    icon: CreditCard,
    title: { SLO: "Varno plačilo", EN: "Secure payment", DE: "Sichere Zahlung" },
    text: {
      SLO: "Kupec plača ceno, provizijo platforme z DDV in morebitno poštnino, s kartico ali bančnim nakazilom. Denar je do prejema predmeta zadržan pri plačilnem partnerju.",
      EN: "The buyer pays the price, the platform commission with VAT and any shipping, by card or bank transfer. The money is held by the payment partner until the item is received.",
      DE: "Der Käufer zahlt Preis, Plattformgebühr mit MwSt. und ggf. Versand per Karte oder Überweisung. Das Geld wird bis zum Erhalt beim Zahlungspartner einbehalten.",
    },
  },
  {
    icon: Truck,
    title: { SLO: "Predaja", EN: "Handover", DE: "Übergabe" },
    text: {
      SLO: "Prodajalec predmet pošlje s sledilno številko ali ga preda osebno; pri osebnem prevzemu kupec pokaže prevzemno kodo šele po pregledu predmeta.",
      EN: "The seller ships the item with a tracking number or hands it over in person; for pick-ups the buyer shows the pick-up code only after inspecting the item.",
      DE: "Der Verkäufer versendet mit Sendungsnummer oder übergibt persönlich; bei Abholung zeigt der Käufer den Abholcode erst nach Prüfung des Artikels.",
    },
  },
  {
    icon: BadgeCheck,
    title: { SLO: "Potrditev in izplačilo", EN: "Confirmation and payout", DE: "Bestätigung und Auszahlung" },
    text: {
      SLO: "Ko kupec potrdi prejem, se denar sprosti prodajalcu. Če je s predmetom težava, spor reši naša ekipa.",
      EN: "Once the buyer confirms receipt, the money is released to the seller. If there is a problem with the item, our team resolves the dispute.",
      DE: "Sobald der Käufer den Erhalt bestätigt, wird das Geld an den Verkäufer freigegeben. Bei Problemen entscheidet unser Team im Streitfall.",
    },
  },
];

// Deutscher Kommentar: Detailpunkte je Schritt, gleiche Reihenfolge wie STEPS und wie im Erklaervideo
const POINTS: L3[][] = [
  [
    { SLO: "Registrirajte se z e-pošto in geslom ter potrdite povezavo v prejetem sporočilu.", EN: "Register with your email and a password and confirm the link in the message you receive.", DE: "Mit E-Mail und Passwort registrieren und den Link in der erhaltenen Nachricht bestätigen." },
    { SLO: "Izpolnite profil: ime, naslov, datum rojstva in telefonsko številko.", EN: "Complete your profile: name, address, date of birth and phone number.", DE: "Profil ausfüllen: Name, Adresse, Geburtsdatum und Telefonnummer." },
    { SLO: "Po tem lahko oddajate ponudbe. Za objavo dražb uredite še izplačila pri plačilnem partnerju Stripe.", EN: "After that you can bid. To publish auctions, also set up payouts with the payment partner Stripe.", DE: "Danach können Sie bieten. Für das Einstellen von Auktionen richten Sie zusätzlich die Auszahlungen beim Zahlungspartner Stripe ein." },
  ],
  [
    { SLO: "Dodajte fotografije, naslov in podroben opis z vsemi znanimi napakami predmeta.", EN: "Add photos, a title and a detailed description including all known defects.", DE: "Fotos, Titel und eine ausführliche Beschreibung mit allen bekannten Mängeln hinzufügen." },
    { SLO: "Določite izklicno ceno, čas konca in način predaje: osebni prevzem, pošiljanje ali oboje.", EN: "Set the starting price, the end time and the handover method: pick-up, shipping or both.", DE: "Startpreis, Endzeit und Übergabeart festlegen: Abholung, Versand oder beides." },
    { SLO: "Pri pošiljanju vnesete znesek poštnine. Več predmetov lahko združite v zbirko.", EN: "For shipping you enter the shipping cost. Several items can be combined in a collection.", DE: "Bei Versand geben Sie die Versandkosten an. Mehrere Artikel lassen sich in einer Sammlung bündeln." },
  ],
  [
    { SLO: "Kupec vnese znesek in ga potrdi. Vsaka ponudba je zavezujoča in je ni mogoče umakniti.", EN: "The buyer enters an amount and confirms it. Every bid is binding and cannot be withdrawn.", DE: "Der Käufer gibt einen Betrag ein und bestätigt ihn. Jedes Gebot ist verbindlich und kann nicht zurückgezogen werden." },
    { SLO: "Če vas kdo preseže, dobite obvestilo. Dražbe, ki vas zanimajo, shranite na seznam želja.", EN: "If someone outbids you, you get a notification. Save auctions you like on your watchlist.", DE: "Werden Sie überboten, erhalten Sie eine Benachrichtigung. Interessante Auktionen speichern Sie in der Beobachtungsliste." },
    { SLO: "Ponudba v zadnjih 60 sekundah ponastavi odštevanje na 60 sekund.", EN: "A bid in the last 60 seconds resets the countdown to 60 seconds.", DE: "Ein Gebot in den letzten 60 Sekunden setzt den Countdown auf 60 Sekunden zurück." },
  ],
  [
    { SLO: "Ko čas poteče, zmaga najvišja ponudba.", EN: "When the time runs out, the highest bid wins.", DE: "Läuft die Zeit ab, gewinnt das höchste Gebot." },
    { SLO: "Zmagovalec prejme obvestilo na platformi in e-pošto s povezavo za plačilo.", EN: "The winner receives a notification on the platform and an email with a payment link.", DE: "Der Gewinner erhält eine Benachrichtigung auf der Plattform und eine E-Mail mit Zahlungslink." },
    { SLO: "Za plačilo ima 48 ur. Če ne plača, odloča prodajalec (drugi ponudnik, ponovna objava ali izbris), neplačnik pa prejme opomin.", EN: "There are 48 hours to pay. If the winner does not pay, the seller decides (second bidder, republish or delete) and the non-payer receives a warning.", DE: "Zur Zahlung bleiben 48 Stunden. Zahlt der Gewinner nicht, entscheidet der Verkäufer (zweiter Bieter, erneut einstellen oder löschen); der Nichtzahler erhält eine Verwarnung." },
  ],
  [
    { SLO: "Izberite kartico (do 500 €) ali bančno nakazilo.", EN: "Choose card (up to EUR 500) or bank transfer.", DE: "Karte (bis 500 €) oder Banküberweisung wählen." },
    { SLO: "Plačate ceno predmeta, provizijo platforme z DDV in poštnino, če je izbrano pošiljanje.", EN: "You pay the item price, the platform commission with VAT and shipping if shipping is chosen.", DE: "Sie zahlen den Artikelpreis, die Plattformgebühr mit MwSt. und bei Versand die Versandkosten." },
    { SLO: "Denar do potrditve prejema zadrži plačilni partner. Prodajalec vidi, da je plačano, in lahko predmet pošlje.", EN: "The payment partner holds the money until receipt is confirmed. The seller sees that it is paid and can ship the item.", DE: "Der Zahlungspartner hält das Geld bis zur Empfangsbestätigung zurück. Der Verkäufer sieht die Zahlung und kann den Artikel versenden." },
  ],
  [
    { SLO: "Pošiljanje: prodajalec vnese sledilno številko (nad 20 € je pošiljka s sledenjem obvezna).", EN: "Shipping: the seller enters a tracking number (tracked shipping is required above EUR 20).", DE: "Versand: Der Verkäufer gibt eine Sendungsnummer ein (über 20 € ist Versand mit Sendungsverfolgung Pflicht)." },
    { SLO: "Osebni prevzem: kupec pokaže prevzemno kodo šele po pregledu predmeta.", EN: "Pick-up: the buyer shows the pick-up code only after inspecting the item.", DE: "Abholung: Der Käufer zeigt den Abholcode erst nach Prüfung des Artikels." },
    { SLO: "Če pošiljka ne prispe ali je predmet poškodovan, kupec to prijavi na platformi.", EN: "If the parcel does not arrive or the item is damaged, the buyer reports it on the platform.", DE: "Kommt die Sendung nicht an oder ist der Artikel beschädigt, meldet der Käufer das auf der Plattform." },
  ],
  [
    { SLO: "Ko kupec potrdi prejem, se denar takoj sprosti prodajalcu. Brez potrditve in pritožbe se sprosti samodejno po 7 dneh (v tujino 14).", EN: "When the buyer confirms receipt, the money is released to the seller at once. Without confirmation or complaint it is released automatically after 7 days (14 abroad).", DE: "Bestätigt der Käufer den Erhalt, wird das Geld sofort an den Verkäufer freigegeben. Ohne Bestätigung und Beschwerde erfolgt die Freigabe automatisch nach 7 Tagen (Ausland 14)." },
    { SLO: "Ob težavi odloči naša ekipa: denar gre prodajalcu ali se vrne kupcu skupaj s provizijo.", EN: "If there is a problem, our team decides: the money goes to the seller or back to the buyer together with the commission.", DE: "Bei Problemen entscheidet unser Team: Das Geld geht an den Verkäufer oder samt Gebühr zurück an den Käufer." },
    { SLO: "Prodajalec sproščena sredstva izplača na bančni račun (najmanj 10 €), kupec pa lahko prodajalca oceni.", EN: "The seller pays out released funds to their bank account (minimum EUR 10), and the buyer can rate the seller.", DE: "Der Verkäufer zahlt freigegebene Beträge auf sein Bankkonto aus (mindestens 10 €); der Käufer kann den Verkäufer bewerten." },
  ],
];

const FEATURES: { icon: React.ElementType; view: ViewState; needsLogin: boolean; title: L3; text: L3; cta: L3 }[] = [
  {
    icon: Clock,
    view: "lastChance",
    needsLogin: false,
    title: { SLO: "Zadnja priložnost", EN: "Last chance", DE: "Letzte Chance" },
    text: {
      SLO: "Dražbe, ki se kmalu iztečejo, urejene po času izteka.",
      EN: "Auctions ending soon, sorted by end time.",
      DE: "Bald endende Auktionen, nach Endzeit sortiert.",
    },
    cta: { SLO: "Odpri", EN: "Open", DE: "Öffnen" },
  },
  {
    icon: Heart,
    view: "watchlist",
    needsLogin: true,
    title: { SLO: "Seznam želja", EN: "Watchlist", DE: "Beobachtungsliste" },
    text: {
      SLO: "Shranite dražbe, ki vas zanimajo, in jih hitro najdete.",
      EN: "Save auctions you like and find them again quickly.",
      DE: "Speichern Sie interessante Auktionen und finden Sie sie schnell wieder.",
    },
    cta: { SLO: "Odpri", EN: "Open", DE: "Öffnen" },
  },
  {
    icon: MessageSquare,
    view: "messages",
    needsLogin: true,
    title: { SLO: "Sporočila in podpora", EN: "Messages and support", DE: "Nachrichten und Support" },
    text: {
      SLO: "Dogovor s prodajalcem ali kupcem ter stik z našo ekipo na enem mestu.",
      EN: "Talk to the seller or buyer and reach our team in one place.",
      DE: "Austausch mit Verkäufer oder Käufer und Kontakt zu unserem Team an einem Ort.",
    },
    cta: { SLO: "Odpri", EN: "Open", DE: "Öffnen" },
  },
  {
    icon: Layers,
    view: "createAuction",
    needsLogin: true,
    title: { SLO: "Zbirke predmetov", EN: "Item collections", DE: "Artikelsammlungen" },
    text: {
      SLO: "Več predmetov v eni zbirki: kupec plača vse skupaj, z eno provizijo in enim računom.",
      EN: "Several items in one collection: the buyer pays for all together, with one commission and one invoice.",
      DE: "Mehrere Artikel in einer Sammlung: Der Käufer zahlt alles zusammen, mit einer Gebühr und einer Rechnung.",
    },
    cta: { SLO: "Ustvari", EN: "Create", DE: "Erstellen" },
  },
  {
    icon: Wallet,
    view: "payoutSetup",
    needsLogin: true,
    title: { SLO: "Izplačila", EN: "Payouts", DE: "Auszahlungen" },
    text: {
      SLO: "Uredite izplačila in oglejte si, koliko je na voljo za dvig na vaš bančni račun.",
      EN: "Set up payouts and see how much is available to withdraw to your bank account.",
      DE: "Auszahlungen einrichten und sehen, wie viel auf Ihr Bankkonto ausgezahlt werden kann.",
    },
    cta: { SLO: "Uredi", EN: "Set up", DE: "Einrichten" },
  },
  {
    icon: Crown,
    view: "subscriptions",
    needsLogin: false,
    title: { SLO: "Naročnine", EN: "Subscriptions", DE: "Abonnements" },
    text: {
      SLO: "Paketa Basic in Pro znižata provizijo, ki jo plača kupec.",
      EN: "The Basic and Pro plans reduce the commission paid by the buyer.",
      DE: "Die Pakete Basic und Pro senken die vom Käufer zu zahlende Gebühr.",
    },
    cta: { SLO: "Poglej", EN: "View", DE: "Ansehen" },
  },
  {
    icon: ShieldCheck,
    view: "verification",
    needsLogin: true,
    title: { SLO: "Profil in verifikacija", EN: "Profile and verification", DE: "Profil und Verifizierung" },
    text: {
      SLO: "Izpolnite profil, da lahko oddajate ponudbe in objavljate dražbe.",
      EN: "Complete your profile so you can bid and publish auctions.",
      DE: "Vervollständigen Sie Ihr Profil, um bieten und Auktionen einstellen zu können.",
    },
    cta: { SLO: "Uredi", EN: "Complete", DE: "Ausfüllen" },
  },
];

const FAQ: { q: L3; a: L3 }[] = [
  {
    q: { SLO: "Je registracija brezplačna?", EN: "Is registration free?", DE: "Ist die Registrierung kostenlos?" },
    a: {
      SLO: "Da. Račun je brezplačen. Za oddajo ponudb morate potrditi e-pošto in izpolniti profil; za objavo dražb morate imeti urejena še izplačila.",
      EN: "Yes. The account is free. To bid you must confirm your email and complete your profile; to publish auctions you also need payouts set up.",
      DE: "Ja. Das Konto ist kostenlos. Zum Bieten müssen Sie die E-Mail bestätigen und das Profil ausfüllen; zum Einstellen von Auktionen müssen zusätzlich die Auszahlungen eingerichtet sein.",
    },
  },
  {
    q: { SLO: "Kdo lahko sodeluje?", EN: "Who can take part?", DE: "Wer kann teilnehmen?" },
    a: {
      SLO: "Uporabniki od 16. leta starosti. Mladoletniki med 16. in 18. letom potrebujejo privolitev staršev ali zakonitega zastopnika.",
      EN: "Users aged 16 and over. Minors between 16 and 18 need the consent of a parent or legal guardian.",
      DE: "Nutzer ab 16 Jahren. Minderjährige zwischen 16 und 18 benötigen die Einwilligung eines Elternteils oder gesetzlichen Vertreters.",
    },
  },
  {
    q: { SLO: "Ali je ponudbo mogoče umakniti?", EN: "Can a bid be withdrawn?", DE: "Kann ein Gebot zurückgezogen werden?" },
    a: {
      SLO: "Ne. Vsaka oddana ponudba je zavezujoča, zato jo pred potrditvijo skrbno preverite.",
      EN: "No. Every bid is binding, so check it carefully before confirming.",
      DE: "Nein. Jedes abgegebene Gebot ist verbindlich – prüfen Sie es vor der Bestätigung sorgfältig.",
    },
  },
  {
    q: { SLO: "Kaj pomeni podaljšanje v zadnjih 60 sekundah?", EN: "What is the 60-second extension?", DE: "Was bedeutet die Verlängerung in den letzten 60 Sekunden?" },
    a: {
      SLO: "Če nekdo odda višjo ponudbo v zadnjih 60 sekundah, se odštevanje ponastavi na 60 sekund. Tako se prepreči oddaja ponudbe v zadnjem trenutku in vsi imajo enake možnosti.",
      EN: "If someone places a higher bid in the last 60 seconds, the countdown resets to 60 seconds. This prevents last-second sniping and gives everyone an equal chance.",
      DE: "Wird in den letzten 60 Sekunden ein höheres Gebot abgegeben, springt der Countdown auf 60 Sekunden zurück. So wird Last-Second-Sniping verhindert und alle haben gleiche Chancen.",
    },
  },
  {
    q: { SLO: "Koliko znaša provizija in kdo jo plača?", EN: "How high is the commission and who pays it?", DE: "Wie hoch ist die Gebühr und wer zahlt sie?" },
    a: {
      SLO: "Provizijo plača kupec; prodajalec prejme polno ceno, doseženo na dražbi. Višina je odvisna od paketa in cene predmeta (glejte preglednico zgoraj), najmanj pa je 1,00 €. Na provizijo se obračuna DDV, ki je skupaj s provizijo prikazan pred ponudbo in pred plačilom.",
      EN: "The buyer pays the commission; the seller receives the full price reached at auction. The amount depends on the plan and the item price (see the table above), with a minimum of EUR 1.00. VAT is added to the commission, and both are shown before bidding and before payment.",
      DE: "Die Gebühr zahlt der Käufer; der Verkäufer erhält den vollen erzielten Preis. Die Höhe hängt vom Paket und vom Artikelpreis ab (siehe Tabelle oben), mindestens jedoch 1,00 €. Auf die Gebühr kommt MwSt.; beides wird vor dem Gebot und vor der Zahlung angezeigt.",
    },
  },
  {
    q: { SLO: "Kako dolgo imam časa za plačilo?", EN: "How long do I have to pay?", DE: "Wie lange habe ich Zeit zur Zahlung?" },
    a: {
      SLO: "Zmagovalec ima 48 ur. Če ne plača, o nadaljevanju odloča prodajalec: dražbo lahko ponudi drugemu najvišjemu ponudniku, jo objavi ponovno ali izbriše. Neplačnik prejme opomin.",
      EN: "The winner has 48 hours. If they do not pay, the seller decides what happens next: offer the item to the second-highest bidder, republish or delete. Non-payers receive a warning.",
      DE: "Der Gewinner hat 48 Stunden. Zahlt er nicht, entscheidet der Verkäufer: dem zweithöchsten Bieter anbieten, erneut einstellen oder löschen. Nichtzahler erhalten eine Verwarnung.",
    },
  },
  {
    q: { SLO: "Kako lahko plačam?", EN: "How can I pay?", DE: "Wie kann ich zahlen?" },
    a: {
      SLO: "S kartico do skupnega zneska 500 € ali z bančnim nakazilom. Nad 500 € je mogoče plačati samo z bančnim nakazilom. Plačila obdeluje plačilni partner Stripe.",
      EN: "By card up to a total of EUR 500, or by bank transfer. Above EUR 500 only bank transfer is possible. Payments are processed by our payment partner Stripe.",
      DE: "Per Karte bis zu einem Gesamtbetrag von 500 € oder per Banküberweisung. Über 500 € ist nur Überweisung möglich. Zahlungen verarbeitet unser Zahlungspartner Stripe.",
    },
  },
  {
    q: { SLO: "Kdaj prodajalec dobi denar?", EN: "When does the seller get the money?", DE: "Wann erhält der Verkäufer das Geld?" },
    a: {
      SLO: "Takoj, ko kupec potrdi prejem ali ko prodajalec vnese prevzemno kodo pri osebnem prevzemu. Če kupec ne potrdi in ne vloži pritožbe, se denar sprosti samodejno: 7 dni po odpremi (v tujino 14 dni) oziroma 7 dni po plačilu pri osebnem prevzemu. Sproščena sredstva prodajalec izplača na bančni račun (najmanj 10 €).",
      EN: "As soon as the buyer confirms receipt or the seller enters the pick-up code at a personal handover. If the buyer neither confirms nor complains, the money is released automatically: 7 days after shipping (14 days abroad) or 7 days after payment for pick-ups. The seller pays out released funds to their bank account (minimum EUR 10).",
      DE: "Sobald der Käufer den Erhalt bestätigt oder der Verkäufer bei persönlicher Übergabe den Abholcode eingibt. Bestätigt der Käufer nicht und beschwert sich nicht, wird automatisch freigegeben: 7 Tage nach Versand (Ausland 14 Tage) bzw. 7 Tage nach Zahlung bei Abholung. Freigegebene Beträge zahlt der Verkäufer auf sein Bankkonto aus (mindestens 10 €).",
    },
  },
  {
    q: { SLO: "Kaj, če predmet ne prispe ali je poškodovan?", EN: "What if the item does not arrive or is damaged?", DE: "Was, wenn der Artikel nicht ankommt oder beschädigt ist?" },
    a: {
      SLO: "Neprispelo pošiljko lahko prijavite 5 dni po odpremi (v tujino po 8 dneh); prodajalec mora v 48 urah predložiti dokaz o oddaji. Poškodovan ali neskladen predmet prijavite z ločenim gumbom, z opisom težave in fotografijami. Do odločitve naše ekipe je izplačilo zadržano; ob vračilu dobite nazaj tudi provizijo z DDV.",
      EN: "You can report an item that has not arrived 5 days after shipping (8 days abroad); the seller must provide proof of postage within 48 hours. Report a damaged or non-matching item with the separate button, a description and photos. The payout is held until our team decides; with a refund you also get the commission with VAT back.",
      DE: "Eine nicht angekommene Sendung können Sie 5 Tage nach Versand melden (Ausland 8 Tage); der Verkäufer muss binnen 48 Stunden einen Versandnachweis vorlegen. Beschädigte oder abweichende Artikel melden Sie über die separate Schaltfläche mit Beschreibung und Fotos. Bis zur Entscheidung unseres Teams bleibt die Auszahlung gesperrt; bei Erstattung erhalten Sie auch die Gebühr samt MwSt. zurück.",
    },
  },
  {
    q: { SLO: "Kako deluje poštnina in prevzem?", EN: "How do shipping and pick-up work?", DE: "Wie funktionieren Versand und Abholung?" },
    a: {
      SLO: "Način predaje in poštnino določi prodajalec. Če ponuja oboje, kupec izbere pred ponudbo in lahko izbiro do plačila spremeni. Poštnina v celoti pripada prodajalcu. Pri prodaji nad 20 € je pošiljka s sledenjem obvezna.",
      EN: "The seller sets the handover method and the shipping cost. If both are offered, the buyer chooses before bidding and can change the choice until payment. Shipping goes entirely to the seller. For sales above EUR 20, tracked shipping is required.",
      DE: "Übergabeart und Versandkosten legt der Verkäufer fest. Werden beide angeboten, wählt der Käufer vor dem Gebot und kann bis zur Zahlung wechseln. Der Versand geht vollständig an den Verkäufer. Bei Verkäufen über 20 € ist versicherter Versand mit Sendungsverfolgung Pflicht.",
    },
  },
  {
    q: { SLO: "Kaj je zbirka predmetov?", EN: "What is an item collection?", DE: "Was ist eine Artikelsammlung?" },
    a: {
      SLO: "Prodajalec lahko več predmetov objavi v zbirki. Kupec, ki zmaga na več predmetih iste zbirke, vse plača skupaj: ena transakcija, ena provizija, en račun in ena prevzemna koda. Pred plačilom lahko prodajalca zaprosi za nižjo skupno poštnino.",
      EN: "A seller can publish several items in a collection. A buyer who wins several items of the same collection pays for them together: one transaction, one commission, one invoice and one pick-up code. Before paying, the buyer can ask the seller for a lower total shipping cost.",
      DE: "Ein Verkäufer kann mehrere Artikel in einer Sammlung einstellen. Wer mehrere Artikel derselben Sammlung gewinnt, zahlt alles gemeinsam: eine Transaktion, eine Gebühr, eine Rechnung, ein Abholcode. Vor der Zahlung kann der Käufer den Verkäufer um niedrigere Gesamtversandkosten bitten.",
    },
  },
  {
    q: { SLO: "Ali lahko prodam vozilo ali nepremičnino?", EN: "Can I sell a vehicle or real estate?", DE: "Kann ich ein Fahrzeug oder eine Immobilie verkaufen?" },
    a: {
      SLO: "Vozila se prodajajo samo z osebnim prevzemom in prevzemno kodo, denar se sprosti šele po vnosu kode ali razrešitvi spora. Nepremičnin ni mogoče objaviti kot dražbo; zanje je na voljo samo povpraševanje prek upravljavca.",
      EN: "Vehicles are sold by personal pick-up only with a pick-up code; the money is released only after the code is entered or a dispute is resolved. Real estate cannot be published as an auction; only an inquiry through the operator is available.",
      DE: "Fahrzeuge werden nur bei persönlicher Abholung mit Abholcode verkauft; das Geld wird erst nach Eingabe des Codes oder Klärung eines Streits freigegeben. Immobilien können nicht als Auktion eingestellt werden; es gibt nur eine Anfrage über den Betreiber.",
    },
  },
  {
    q: { SLO: "Kako bom obveščen o dogajanju?", EN: "How will I be notified?", DE: "Wie werde ich benachrichtigt?" },
    a: {
      SLO: "Obvestila prejmete na platformi (zvonec v glavi strani) in po e-pošti, na primer ob zmagi, plačilu, odpremi ali odločitvi v sporu. Dražbe, ki vas zanimajo, lahko shranite na seznam želja.",
      EN: "You get notifications on the platform (bell in the header) and by email, for example on winning, payment, shipping or a dispute decision. You can save interesting auctions on your watchlist.",
      DE: "Benachrichtigungen erhalten Sie auf der Plattform (Glocke in der Kopfzeile) und per E-Mail, z. B. bei Zuschlag, Zahlung, Versand oder Streitentscheidung. Interessante Auktionen können Sie in der Beobachtungsliste speichern.",
    },
  },
  {
    q: { SLO: "Kako stopim v stik s podporo?", EN: "How do I contact support?", DE: "Wie erreiche ich den Support?" },
    a: {
      SLO: "Pišite na info@drazbenik.si ali nam sporočilo pošljite prek razdelka Sporočila, ko ste prijavljeni.",
      EN: "Write to info@drazbenik.si or send us a message through the Messages section when logged in.",
      DE: "Schreiben Sie an info@drazbenik.si oder senden Sie uns eine Nachricht über den Bereich Nachrichten, wenn Sie angemeldet sind.",
    },
  },
];

// Deutscher Kommentar: Gebuehrenstufen entsprechen src/lib/feeCalculator.ts (Prozent je Preisstufe)
const FEE_ROWS: { plan: string; price: L3; b1: string; b2: string; b3: string }[] = [
  { plan: "Free", price: { SLO: "0 €", EN: "EUR 0", DE: "0 €" }, b1: "10 %", b2: "6 %", b3: "4,5 %" },
  { plan: "Basic", price: { SLO: "20 € / mesec", EN: "EUR 20 / month", DE: "20 € / Monat" }, b1: "7 %", b2: "5 %", b3: "4 %" },
  { plan: "Pro", price: { SLO: "50 € / mesec", EN: "EUR 50 / month", DE: "50 € / Monat" }, b1: "5 %", b2: "4 %", b3: "3,2 %" },
];

const UI = {
  back: { SLO: "Nazaj", EN: "Back", DE: "Zurück" } as L3,
  title: { SLO: "Kako deluje Dražbenik.si", EN: "How Dražbenik.si works", DE: "So funktioniert Dražbenik.si" } as L3,
  subtitle: {
    SLO: "Od prijave do predaje predmeta: preprosta in varna dražba v nekaj korakih.",
    EN: "From sign-up to item handover: a simple and secure auction in a few steps.",
    DE: "Von der Anmeldung bis zur Übergabe: eine einfache und sichere Auktion in wenigen Schritten.",
  } as L3,
  videoNote: {
    SLO: "Ilustrativen prikaz postopka. Video je brez zvoka, besedilo spremljate v napisih.",
    EN: "Illustrative overview of the process. The video has no sound; follow the captions.",
    DE: "Illustrative Darstellung des Ablaufs. Das Video hat keinen Ton; folgen Sie den Untertiteln.",
  } as L3,
  stepsTitle: { SLO: "Postopek po korakih", EN: "The process step by step", DE: "Der Ablauf Schritt für Schritt" } as L3,
  stepWord: { SLO: "Korak", EN: "Step", DE: "Schritt" } as L3,
  featuresTitle: { SLO: "Funkcije platforme", EN: "Platform features", DE: "Funktionen der Plattform" } as L3,
  feesTitle: { SLO: "Provizija in paketi", EN: "Commission and plans", DE: "Gebühren und Pakete" } as L3,
  feesText: {
    SLO: "Provizijo plača kupec, prodajalec prejme polno ceno z dražbe. Odstotek velja za del cene v posameznem razponu; najmanjša provizija je 1,00 €, na provizijo se obračuna DDV.",
    EN: "The buyer pays the commission; the seller receives the full auction price. The percentage applies to the part of the price in each range; the minimum commission is EUR 1.00, and VAT is added to the commission.",
    DE: "Die Gebühr zahlt der Käufer, der Verkäufer erhält den vollen Auktionspreis. Der Prozentsatz gilt für den Preisanteil im jeweiligen Bereich; die Mindestgebühr beträgt 1,00 €, auf die Gebühr kommt MwSt.",
  } as L3,
  planCol: { SLO: "Paket", EN: "Plan", DE: "Paket" } as L3,
  r1: { SLO: "do 1.000 €", EN: "up to EUR 1,000", DE: "bis 1.000 €" } as L3,
  r2: { SLO: "1.000 – 5.000 €", EN: "EUR 1,000 – 5,000", DE: "1.000 – 5.000 €" } as L3,
  r3: { SLO: "nad 5.000 €", EN: "above EUR 5,000", DE: "über 5.000 €" } as L3,
  faqTitle: { SLO: "Pogosta vprašanja", EN: "Frequently asked questions", DE: "Häufige Fragen" } as L3,
  readyTitle: { SLO: "Pripravljeni?", EN: "Ready?", DE: "Bereit?" } as L3,
  browse: { SLO: "Oglej si dražbe", EN: "Browse auctions", DE: "Auktionen ansehen" } as L3,
  register: { SLO: "Ustvari račun", EN: "Create account", DE: "Konto erstellen" } as L3,
  sell: { SLO: "Objavi dražbo", EN: "Publish an auction", DE: "Auktion einstellen" } as L3,
  contact: {
    SLO: "Imate še vprašanje? Pišite nam na",
    EN: "Still have a question? Write to us at",
    DE: "Noch eine Frage? Schreiben Sie uns an",
  } as L3,
};

export const HowItWorksView: React.FC<Props> = ({ language, isLoggedIn, onNavigate, onBack }) => {
  const [open, setOpen] = useState<number | null>(0);
  const go = (view: ViewState, needsLogin: boolean) => onNavigate(needsLogin && !isLoggedIn ? "login" : view);

  return (
    <div className="max-w-6xl mx-auto w-full px-3 sm:px-5 py-6 sm:py-10 animate-in">
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-slate-400 mb-5 font-black uppercase text-[10px] tracking-widest hover:text-[#0A1128] transition-colors"
      >
        <ArrowLeft size={16} /> {pick(UI.back, language)}
      </button>

      <header className="mb-10 sm:mb-14 text-center rounded-[2.5rem] bg-gradient-to-b from-[#FFF3DC] to-transparent px-4 pt-10 pb-6 sm:pt-14">
        <h1 className="text-4xl sm:text-6xl font-black text-[#0A1128] tracking-tight">{pick(UI.title, language)}</h1>
        <p className="mt-4 text-stone-600 font-medium text-base sm:text-xl max-w-2xl mx-auto">{pick(UI.subtitle, language)}</p>
      </header>

      {/* Deutscher Kommentar: Erklaerungsvideo ganz oben, laedt erst beim Abspielen (preload none) */}
      <section className="mb-10 sm:mb-14">
        <div className="rounded-3xl overflow-hidden bg-[#0A1128] shadow-2xl border border-slate-200">
          <video
            className="w-full aspect-video block"
            controls
            playsInline
            preload="none"
            poster="/video/drazbenik-razlaga-poster.jpg"
            src="/video/drazbenik-razlaga.mp4"
          />
        </div>
        <p className="mt-2 text-xs font-bold text-slate-400">{pick(UI.videoNote, language)}</p>
      </section>

      <section className="mb-10 sm:mb-14">
        <h2 className="text-xl sm:text-3xl font-black text-[#0A1128] tracking-tight mb-5">{pick(UI.stepsTitle, language)}</h2>
        <ol className="relative grid md:grid-cols-2 gap-4 sm:gap-6">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={i} className="bg-white border border-stone-200 rounded-[2rem] p-6 sm:p-8 flex gap-4 sm:gap-6 shadow-[0_2px_14px_rgba(60,40,10,0.06)] hover:shadow-[0_18px_40px_rgba(60,40,10,0.12)] transition-shadow">
                <div className="shrink-0 flex flex-col items-center">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#FEBA4F] text-[#0A1128] flex items-center justify-center">
                    <Icon size={26} />
                  </div>
                  <span className="mt-2 text-2xl font-black text-slate-200 leading-none">{i + 1}</span>
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {pick(UI.stepWord, language)} {i + 1}
                  </div>
                  <h3 className="font-black text-[#0A1128] text-xl sm:text-2xl leading-tight">{pick(s.title, language)}</h3>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 font-semibold leading-relaxed">{pick(s.text, language)}</p>
                  <ul className="mt-3 space-y-2">
                    {POINTS[i].map((pt, j) => (
                      <li key={j} className="flex gap-2.5 text-sm text-slate-700 font-semibold leading-relaxed">
                        <span className="mt-2 shrink-0 w-1.5 h-1.5 rounded-full bg-[#FEBA4F]" />
                        <span>{pick(pt, language)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="mb-10 sm:mb-14">
        <h2 className="text-xl sm:text-3xl font-black text-[#0A1128] tracking-tight mb-5">{pick(UI.featuresTitle, language)}</h2>
        <div className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <button
                key={i}
                onClick={() => go(f.view, f.needsLogin)}
                className="group text-left bg-white border border-stone-200 text-[#0A1128] rounded-[2rem] p-6 hover:-translate-y-1 hover:border-amber-400 hover:shadow-[0_18px_40px_rgba(60,40,10,0.12)] transition-all"
              >
                <span className="inline-flex w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 items-center justify-center"><Icon size={24} /></span>
                <h3 className="mt-3 font-black text-lg leading-tight">{pick(f.title, language)}</h3>
                <p className="mt-1.5 text-sm text-stone-600 font-medium leading-relaxed">{pick(f.text, language)}</p>
                <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-700">
                  {pick(f.cta, language)} <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mb-10 sm:mb-14">
        <h2 className="text-xl sm:text-3xl font-black text-[#0A1128] tracking-tight mb-3">{pick(UI.feesTitle, language)}</h2>
        <p className="text-sm text-slate-600 font-semibold max-w-3xl mb-4">{pick(UI.feesText, language)}</p>
        <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="bg-slate-50 text-left text-[10px] font-black uppercase tracking-widest text-slate-500">
                <th className="px-4 py-3">{pick(UI.planCol, language)}</th>
                <th className="px-4 py-3">{pick(UI.r1, language)}</th>
                <th className="px-4 py-3">{pick(UI.r2, language)}</th>
                <th className="px-4 py-3">{pick(UI.r3, language)}</th>
              </tr>
            </thead>
            <tbody>
              {FEE_ROWS.map((r) => (
                <tr key={r.plan} className="border-t border-slate-100 font-bold text-[#0A1128]">
                  <td className="px-4 py-3">
                    {r.plan} <span className="block text-xs font-semibold text-slate-400">{pick(r.price, language)}</span>
                  </td>
                  <td className="px-4 py-3">{r.b1}</td>
                  <td className="px-4 py-3">{r.b2}</td>
                  <td className="px-4 py-3">{r.b3}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button
          onClick={() => onNavigate("subscriptions")}
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#0A1128] hover:text-[#FEBA4F] transition-colors"
        >
          {pick({ SLO: "Podrobnosti o naročninah", EN: "Subscription details", DE: "Details zu den Abonnements" }, language)} <ArrowRight size={14} />
        </button>
      </section>

      <section className="mb-10 sm:mb-14">
        <h2 className="text-xl sm:text-3xl font-black text-[#0A1128] tracking-tight mb-5">{pick(UI.faqTitle, language)}</h2>
        <div className="space-y-2.5">
          {FAQ.map((f, i) => {
            const isOpen = open === i;
            return (
              <div key={i} className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-4 text-left px-5 py-4 font-black text-[#0A1128]"
                >
                  <span>{pick(f.q, language)}</span>
                  <ChevronDown size={20} className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <p className="px-5 pb-5 -mt-1 text-sm text-slate-600 font-semibold leading-relaxed">{pick(f.a, language)}</p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-3xl bg-[#FEBA4F] p-6 sm:p-10 text-[#0A1128]">
        <h2 className="text-2xl sm:text-4xl font-black tracking-tighter">{pick(UI.readyTitle, language)}</h2>
        <div className="mt-5 flex flex-wrap gap-3">
          <button
            onClick={() => onNavigate("grid")}
            className="bg-[#0A1128] text-white px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs hover:opacity-90 transition-opacity"
          >
            {pick(UI.browse, language)}
          </button>
          {!isLoggedIn && (
            <button
              onClick={() => onNavigate("login")}
              className="bg-white text-[#0A1128] px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-50 transition-colors"
            >
              {pick(UI.register, language)}
            </button>
          )}
          <button
            onClick={() => go("createAuction", true)}
            className="bg-white/60 text-[#0A1128] px-6 py-3 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-white transition-colors"
          >
            {pick(UI.sell, language)}
          </button>
        </div>
        <p className="mt-6 text-sm font-bold flex items-center gap-2 flex-wrap">
          <Mail size={16} /> {pick(UI.contact, language)}{" "}
          <a href="mailto:info@drazbenik.si" className="underline">
            info@drazbenik.si
          </a>
        </p>
      </section>
    </div>
  );
};
