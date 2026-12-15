import React from 'react';
import {
  Html,
  Head,
  Body,
  Container,
  Section,
  Row,
  Column,
  Heading,
  Text,
  Button,
  Img,
  Hr,
  Link,
  Preview,
} from '@react-email/components';

export type EmailType = 'outbid' | 'ending_soon' | 'won' | 'payment_reminder' | 'payment_success' | 'review_reminder' | 'payment_received_seller' | 'item_shipped_buyer' | 'item_delivered_buyer' | 'item_delivered_seller' | 'shipping_cancelled_buyer' | 'shipping_cancelled_seller' | 'review_received_seller' | 'seller_decision_needed' | 'second_chance_offer' | 'second_chance_failed_seller' | 'shipping_dispute_seller' | 'shipping_reminder_seller' | 'aml_verification_required';

export interface AuctionEmailProps {
  type: EmailType;
  recipientName?: string;
  auctionTitle: string;
  auctionImageUrl?: string;
  currentPrice: number;
  originalPrice?: number;
  endTime?: string;
  paymentDeadline?: string;
  auctionUrl: string;
  paymentUrl?: string;
  settingsUrl?: string;
  bidDifference?: number;
  formattedAmount?: string;
  carrierName?: string;
  trackingNumber?: string;
  // Deutscher Kommentar: Uebergabeart (pickup | post) bestimmt den Text der Verkaeufer-Mail
  deliveryMethod?: string;
}

export const AuctionEmailTemplate: React.FC<AuctionEmailProps> = ({
  type = 'outbid',
  deliveryMethod,
  recipientName = 'Uporabnik',
  auctionTitle = 'Predmet dražbe',
  auctionImageUrl,
  currentPrice = 0,
  originalPrice,
  endTime,
  paymentDeadline,
  auctionUrl = 'https://drazbe.eu',
  paymentUrl,
  settingsUrl = 'https://drazbe.eu/?tab=settings',
  bidDifference,
  formattedAmount,
  carrierName,
  trackingNumber,
}) => {
  const formattedPrice = formattedAmount || `€${Number(currentPrice || 0).toLocaleString('sl-SI', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  // Determine subject/badge/text per type
  let previewText = '';
  let badgeText = '';
  let badgeBg = '#FEBA4F';
  let badgeColor = '#0A1128';
  let headline = '';
  let subheadline = '';
  let ctaText = 'Ogled dražbe';
  let ctaUrl = auctionUrl;
  let priceLabel = 'Trenutna cena:';
  let highlightNote = '';

  switch (type) {
    case 'outbid':
      previewText = `Vaša ponudba za "${auctionTitle}" je bila presežena!`;
      badgeText = 'PRESEŽENA PONUDBA';
      badgeBg = '#EF4444';
      badgeColor = '#FFFFFF';
      headline = 'Vaša ponudba je bila presežena!';
      subheadline = `Drug uporabnik je pravkar oddal višjo ponudbo za artikel "${auctionTitle}". Še vedno imate priložnost za zmago!`;
      ctaText = 'Oddaj novo ponudbo';
      ctaUrl = auctionUrl;
      priceLabel = 'Nova najvišja ponudba:';
      highlightNote = 'Dražba še traja. Ne dovolite, da vam izdelek uide!';
      break;

    case 'ending_soon':
      previewText = `Dražba "${auctionTitle}" se kmalu izteče (manj kot 30 min)!`;
      badgeText = 'ZADNJA PRILOŽNOST';
      badgeBg = '#FEBA4F';
      badgeColor = '#0A1128';
      headline = 'Dražba se kmalu izteče!';
      subheadline = `Dražba za "${auctionTitle}", ki jo spremljate, se bo zaključila v manj kot 30 minutah.`;
      ctaText = 'Sodeluj v zaključku';
      ctaUrl = auctionUrl;
      priceLabel = 'Trenutna cena:';
      highlightNote = 'Pripravite svojo ponudbo pred iztekom časa!';
      break;

    case 'won':
      previewText = `Čestitamo! Zmagali ste na dražbi za "${auctionTitle}"`;
      badgeText = 'ZMAGA NA DRAŽBI';
      badgeBg = '#10B981';
      badgeColor = '#FFFFFF';
      headline = 'Čestitamo, zmagali ste!';
      subheadline = `Uspešno ste zmagali na dražbi za "${auctionTitle}". Za dokončanje nakupa in prevzem prosimo poravnajte račun v roku 48 ur.`;
      ctaText = 'Odpri dražbo in plačaj';
      ctaUrl = paymentUrl || `${auctionUrl}?tab=winnings`;
      priceLabel = 'Končna zmagovalna cena:';
      highlightNote = 'Rok za plačilo je 48 ur po zaključku dražbe.';
      break;

    case 'payment_reminder':
      previewText = `Pomemben opomnik: plačilo za "${auctionTitle}" poteče čez 2 uri!`;
      badgeText = 'OPOMNIK ZA PLAČILO';
      badgeBg = '#F59E0B';
      badgeColor = '#FFFFFF';
      headline = 'Rok za plačilo se kmalu izteče!';
      subheadline = `Obveščamo vas, da se rok za plačilo zmagovalne dražbe "${auctionTitle}" izteče v manj kot 2 urah.`;
      ctaText = 'Plačaj zdaj';
      ctaUrl = paymentUrl || `${auctionUrl}?tab=winnings`;
      priceLabel = 'Znesek za plačilo:';
      highlightNote = 'Po izteku roka se artikel lahko ponudi drugemu ponudniku, račun pa prejme opomin.';
      break;

    case 'payment_success':
      previewText = `Plačilo za "${auctionTitle}" je bilo uspešno obdelano.`;
      badgeText = 'PLAČILO USPEŠNO';
      badgeBg = '#10B981'; // Green
      badgeColor = '#FFFFFF';
      headline = 'Vaše plačilo je bilo uspešno!';
      subheadline = `Plačilo za dražbo "${auctionTitle}" je bilo uspešno obdelano. V priponki tega sporočila sta kupoprodajna pogodba in račun za provizijo platforme.`;
      ctaText = 'Status naročila';
      ctaUrl = auctionUrl || 'https://drazbe.eu';
      priceLabel = 'Plačan znesek:';
      highlightNote = 'Dokumenti so priloženi k temu sporočilu v PDF obliki.';
      break;

    case 'payment_received_seller':
      previewText = `Prejeto plačilo za vašo dražbo "${auctionTitle}"!`;
      badgeText = 'PREJETO PLAČILO';
      badgeBg = '#10B981';
      badgeColor = '#FFFFFF';
      headline = 'Imate novo plačilo!';
      if (deliveryMethod === 'pickup') {
        subheadline = `Kupec je uspešno plačal za artikel "${auctionTitle}". Predmet predajte kupcu osebno. Za dogovor o terminu in kraju prevzema uporabite klepet na platformi. Sredstva so varno shranjena in se sprostijo, ko vnesete prevzemno kodo, ki vam jo kupec pokaže po pregledu predmeta (ali ko kupec potrdi prevzem v aplikaciji). V priponki je kupoprodajna pogodba.`;
        ctaText = 'Status naročila';
        ctaUrl = auctionUrl || 'https://drazbe.eu';
        priceLabel = 'Prejeti znesek:';
        highlightNote = 'Osebni prevzem: kodo (PIN) vnesete v razdelku Prodane dražbe. Pošiljanje po pošti pri tem naročilu ni potrebno.';
      } else {
        subheadline = `Kupec je uspešno plačal za artikel "${auctionTitle}". Predmet morate odposlati po pošti v roku 7 dni. Sredstva so varno shranjena do potrditve prejema. V priponki je kupoprodajna pogodba.`;
        ctaText = 'Status naročila';
        ctaUrl = auctionUrl || 'https://drazbe.eu';
        priceLabel = 'Prejeti znesek:';
        highlightNote = `Rok za odpremo: ${paymentDeadline || '7 dni'}.${Number(currentPrice) > 20 ? ' Ker je znesek nad 20 €, pošljite predmet s sledenjem (paket ali priporočena pošiljka), še preden ga odnesete na pošto, in shranite potrdilo o oddaji. Sledilno številko vpišete pri označbi pošiljke.' : ' Pošiljka brez sledenja je dovoljena samo do 20 €; tveganje izgube nosite sami. Shranite potrdilo o oddaji.'}`;
      }
      break;

    case 'aml_verification_required':
      previewText = `Za plačilo dražbe "${auctionTitle}" je potrebna verifikacija z osebnim dokumentom.`;
      badgeText = 'POTREBNA VERIFIKACIJA';
      badgeBg = '#F59E0B';
      badgeColor = '#FFFFFF';
      headline = 'Potrebna je verifikacija identitete';
      subheadline = `Z zmago na dražbi "${auctionTitle}" ste presegli letno mejo nakupov 10.000 € brez identifikacije (zakonodaja EU o preprečevanju pranja denarja, ZPPDFT-2). Da lahko dražbo plačate in oddajate nove ponudbe, opravite kratko verifikacijo z osebnim dokumentom.`;
      ctaText = 'Opravi verifikacijo';
      ctaUrl = paymentUrl || auctionUrl;
      priceLabel = 'Zmagovalna cena:';
      highlightNote = 'Do verifikacije oddajanje novih ponudb ni mogoče. Rok za plačilo dražbe je 48 ur po koncu dražbe.';
      break;

    case 'shipping_reminder_seller':
      previewText = `Opomnik: predmet "${auctionTitle}" še ni poslan.`;
      badgeText = 'OPOMNIK ZA ODPREMO';
      badgeBg = '#F59E0B';
      badgeColor = '#FFFFFF';
      headline = 'Predmet še ni označen kot poslan';
      subheadline = `Kupec je za predmet "${auctionTitle}" že plačal. Pošljite ga in v razdelku Prodane dražbe označite odpremo. ${paymentDeadline ? `Rok za odpremo: ${paymentDeadline}.` : ''} Če predmet ne bo poslan v roku, se naročilo prekliče, kupcu se vrne celoten znesek, prodajalec pa prejme opomin.`;
      ctaText = 'Označi kot poslano';
      ctaUrl = auctionUrl || 'https://drazbe.eu';
      priceLabel = 'Znesek:';
      highlightNote = `${Number(currentPrice) > 20 ? 'Znesek je nad 20 €: pošljite s sledenjem in vnesite sledilno številko. ' : ''}Opomnik prejemate vsak dan, dokler odprema ni označena.`;
      break;

    case 'shipping_dispute_seller':
      previewText = `Spor glede naročila "${auctionTitle}".`;
      badgeText = 'SPOR GLEDE NAROČILA';
      badgeBg = '#EF4444';
      badgeColor = '#FFFFFF';
      headline = 'Kupec je prijavil, da pošiljka ni prispela';
      subheadline = `Kupec je za predmet "${auctionTitle}" prijavil, da pošiljka ni prispela. Izplačilo je zadržano. V 48 urah v razdelku Prodane dražbe oddajte dokaz o oddaji pošiljke (potrdilo o oddaji, sledenje). Če dokaza ne oddate, sledi vračilo kupcu (pri pošiljki s sledenjem tudi opomin). Če dokaz oddate, o sporu odloči upravljavec.`;
      ctaText = 'Oddaj dokaz o oddaji';
      priceLabel = 'Predmet:';
      highlightNote = 'Hranite potrdilo o oddaji pošiljke.';
      break;

    case 'item_shipped_buyer':
      previewText = `Vaš predmet "${auctionTitle}" je bil poslan!`;
      badgeText = 'PREDMET POSLAN';
      badgeBg = '#3B82F6'; // Blue
      badgeColor = '#FFFFFF';
      headline = 'Vaš predmet je na poti!';
      subheadline = `Prodajalec je označil, da je predmet "${auctionTitle}" oddan na pošto. ${carrierName ? `Prevoznik: ${carrierName}.` : ''} ${trackingNumber ? `Sledilna številka: ${trackingNumber}.` : 'Pošiljka je poslana brez sledenja.'}`;
      ctaText = 'Status naročila';
      ctaUrl = auctionUrl || 'https://drazbe.eu';
      priceLabel = 'Artikel:';
      highlightNote = 'Ko predmet prejmete, prosimo potrdite prejem na platformi.';
      break;

    case 'item_delivered_buyer':
      previewText = `Ste prejeli predmet "${auctionTitle}"? Potrdite prejem!`;
      badgeText = 'POTRDITE PREJEM';
      badgeBg = '#FEBA4F';
      badgeColor = '#0A1128';
      headline = 'Je predmet prispel?';
      subheadline = `Predmet "${auctionTitle}" bi moral biti že pri vas. Prosimo, da na platformi potrdite prejem, da lahko sprostimo izplačilo prodajalcu. V primeru težav lahko odprete spor.`;
      ctaText = 'Potrdi prejem';
      ctaUrl = auctionUrl || 'https://drazbe.eu';
      priceLabel = 'Artikel:';
      highlightNote = 'Če prejema ne potrdite ročno, se bo po določenem času potrdil samodejno.';
      break;

    case 'item_delivered_seller':
      previewText = `Prejem predmeta "${auctionTitle}" je bil potrjen!`;
      badgeText = 'PREJEM POTRJEN';
      badgeBg = '#10B981';
      badgeColor = '#FFFFFF';
      headline = 'Kupec je potrdil prejem!';
      // Freigabe des Guthabens fuer den Verkaeufer
      subheadline = `Kupec je potrdil prejem predmeta "${auctionTitle}". Sredstva so sproščena in na voljo za izplačilo v nastavitvah (Plačila in izplačila).`;
      ctaText = 'Status naročila';
      ctaUrl = auctionUrl || 'https://drazbe.eu';
      priceLabel = 'Znesek izplačila:';
      highlightNote = 'Sredstva bodo kmalu na vašem računu.';
      break;

    case 'review_reminder':
      previewText = `Kako ste zadovoljni z nakupom predmeta "${auctionTitle}"? Oddajte oceno!`;
      badgeText = 'OCENITE PRODAJALCA';
      badgeBg = '#FEBA4F';
      badgeColor = '#0A1128';
      headline = 'Kako ste zadovoljni z nakupom?';
      subheadline = `Minilo je 24 ur od potrditve prejema predmeta "${auctionTitle}". Vaša ocena in mnenje o prodajalcu sta izjemno pomembna za transparentnost in varnost celotne skupnosti.`;
      ctaText = 'Oddaj oceno prodajalca';
      ctaUrl = paymentUrl || `${auctionUrl}?tab=winnings`;
      priceLabel = 'Kupljen artikel:';
      highlightNote = 'Oddaja ocene vzame manj kot minuto (1–5 zvezdic ter po želji kratek komentar).';
      break;

    case 'shipping_cancelled_buyer':
      previewText = `Naročilo za "${auctionTitle}" je bilo preklicano.`;
      badgeText = 'NAROČILO PREKLICANO';
      badgeBg = '#EF4444';
      badgeColor = '#FFFFFF';
      headline = 'Naročilo preklicano';
      subheadline = `Naročilo je bilo preklicano, ker prodajalec predmeta ni poslal v roku. Znesek vam vrnemo v celoti, vključno s provizijo.`;
      ctaText = 'Moje zmage';
      priceLabel = 'Vrnjeni znesek:';
      highlightNote = 'Sredstva bodo vrnjena na vaš plačilni račun.';
      break;

    case 'review_received_seller':
      previewText = `Prejeli ste novo oceno za "${auctionTitle}".`;
      badgeText = 'NOVA OCENA';
      badgeBg = '#FEBA4F';
      badgeColor = '#0A1128';
      headline = 'Prejeli ste novo oceno';
      subheadline = `Kupec je oddal oceno za predmet "${auctionTitle}". Ocena je dokončna in je kupec po oddaji ne more več spremeniti. Če menite, da ocena krši pravila (npr. žaljivost, neresnične trditve), jo lahko prijavite na svojem profilu.`;
      ctaText = 'Ogled ocen';
      priceLabel = 'Predmet:';
      highlightNote = 'Prijava ocene: na profilu odprite zavihek Ocene in izberite "Prijavi oceno".';
      break;

    case 'seller_decision_needed':
      previewText = `Zmagovalec dražbe "${auctionTitle}" ni plačal. Čaka na vašo odločitev.`;
      badgeText = 'ČAKA NA VAŠO ODLOČITEV';
      badgeBg = '#EF4444';
      badgeColor = '#FFFFFF';
      headline = 'Zmagovalec ni plačal';
      subheadline = `Zmagovalec dražbe "${auctionTitle}" ni plačal v roku in je prejel opomin. Dražba čaka na vašo odločitev: predmet lahko ponudite 2. najvišjemu ponudniku (po njegovi ponudbi), dražbo izbrišete ali jo ponovno objavite. Dokler ne odločite, se z dražbo ne zgodi nič.`;
      ctaText = 'Odločite o dražbi';
      priceLabel = 'Končna cena:';
      highlightNote = 'Odločitev sprejmete v razdelku "Neprodane dražbe".';
      break;

    case 'second_chance_offer':
      previewText = `Prodajalec vam ponuja predmet "${auctionTitle}".`;
      badgeText = 'PONUDBA ZA VAS';
      badgeBg = '#10B981';
      badgeColor = '#FFFFFF';
      headline = 'Predmet vam je ponujen';
      subheadline = `Prvi zmagovalec dražbe "${auctionTitle}" ni plačal, zato vam prodajalec ponuja predmet po vaši najvišji ponudbi. Ponudbe niste dolžni sprejeti. Ponudbo sprejmite ali zavrnite v 24 urah. Ko jo sprejmete, imate za plačilo še 24 ur; če po sprejemu ne plačate, prejmete opomin.`;
      ctaText = 'Ogled ponudbe in plačilo';
      ctaUrl = paymentUrl || auctionUrl;
      priceLabel = 'Vaša cena:';
      highlightNote = 'Ponudbo lahko tudi zavrnete, brez posledic.';
      break;

    case 'second_chance_failed_seller':
      previewText = `Dražba "${auctionTitle}" je bila premaknjena med neprodane.`;
      badgeText = 'DRAŽBA NEPRODANA';
      badgeBg = '#64748B';
      badgeColor = '#FFFFFF';
      headline = 'Dražba je premaknjena med neprodane';
      subheadline = `Tudi 2. ponudnik dražbe "${auctionTitle}" ni plačal oz. ponudbe ni sprejel. Dražba je zdaj med neprodanimi, kjer jo lahko ponovno objavite ali izbrišete.`;
      ctaText = 'Neprodane dražbe';
      priceLabel = 'Predmet:';
      highlightNote = 'Predmet lahko ponovno objavite z nekaj kliki.';
      break;

    case 'shipping_cancelled_seller':
      previewText = `Vaša prodaja za "${auctionTitle}" je bila preklicana.`;
      badgeText = 'PRODAJA PREKLICANA';
      badgeBg = '#EF4444';
      badgeColor = '#FFFFFF';
      headline = 'Prodaja preklicana';
      subheadline = `Naročilo za "${auctionTitle}" je bilo preklicano, ker predmeta niste odposlali v predvidenem roku. Zaradi kršitve pogojev uporabe vam je bil dodeljen opomin (strike).`;
      ctaText = 'Prodane dražbe';
      priceLabel = 'Artikel:';
      highlightNote = 'Prosimo, da v prihodnje predmete odpošljete pravočasno.';
      break;
  }

  // Deutscher Kommentar: Ziel der Schaltflaeche passend zum Inhalt der E-Mail (zentrale Zuordnung fuer alle Absender).
  // Die Auktions-ID steckt im Link ?drazba=<id>; daraus entstehen die Seiten "Moje zmage", "Prodano", "Neprodano" samt Status- bzw. Nachweis-Fenster.
  const linkMatch = /^(https?:\/\/[^/?#]+)[\s\S]*?[?&]drazba=([^&#]+)/.exec(auctionUrl || '');
  const linkBase = linkMatch?.[1] || /^(https?:\/\/[^/?#]+)/.exec(auctionUrl || '')?.[1] || 'https://drazbe.eu';
  const linkAuctionId = linkMatch?.[2];
  const withAuction = (path: string, key: string) => (linkAuctionId ? `${linkBase}${path}?${key}=${linkAuctionId}` : `${linkBase}${path}`);
  const sellerIdMatch = /[?&]prodajalec=([^&#]+)/.exec(paymentUrl || '');
  const ctaTargets: Partial<Record<EmailType, string>> = {
    won: auctionUrl,
    payment_reminder: auctionUrl,
    payment_success: withAuction('/moje-zmage', 'status'),
    payment_received_seller: withAuction('/prodano', 'status'),
    shipping_reminder_seller: `${linkBase}/prodano`,
    shipping_dispute_seller: withAuction('/prodano', 'dokaz'),
    item_shipped_buyer: withAuction('/moje-zmage', 'status'),
    item_delivered_buyer: `${linkBase}/moje-zmage`,
    item_delivered_seller: withAuction('/prodano', 'status'),
    review_reminder: `${linkBase}/moje-zmage`,
    shipping_cancelled_buyer: `${linkBase}/moje-zmage`,
    review_received_seller: sellerIdMatch ? `${linkBase}/prodajalec?id=${sellerIdMatch[1]}` : `${linkBase}/nastavitve`,
    seller_decision_needed: `${linkBase}/neprodano`,
    second_chance_offer: `${linkBase}/moje-zmage`,
    second_chance_failed_seller: `${linkBase}/neprodano`,
    shipping_cancelled_seller: `${linkBase}/prodano`
  };
  if (ctaTargets[type]) ctaUrl = ctaTargets[type] as string;
  const footerSettingsUrl = !settingsUrl || /[?&]tab=settings/.test(settingsUrl) ? `${linkBase}/nastavitve` : settingsUrl;

  // Deutscher Kommentar: Nur das echte erste Foto der Auktion zeigen; ohne Foto bleibt der Bildbereich weg (kein Symbolbild)
  const displayImage = auctionImageUrl || '';

  return (
    <Html>
      <Head />
      <Preview>{previewText}</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header & Logo */}
          <Section style={headerSection}>
            <Row>
              <Column align="center">
                <Text style={logoText}>
                  dražbenik<span style={logoAccent}>.si</span>
                </Text>
                <Text style={taglineText}>Slovenska dražbena platforma</Text>
              </Column>
            </Row>
          </Section>

          {/* Main Card */}
          <Section style={cardSection}>
            {/* Status Badge */}
            <Row>
              <Column align="center" style={{ paddingTop: '16px' }}>
                <span
                  style={{
                    ...badgeStyle,
                    backgroundColor: badgeBg,
                    color: badgeColor,
                  }}
                >
                  {badgeText}
                </span>
              </Column>
            </Row>

            {/* Headline */}
            <Heading style={headingStyle}>{headline}</Heading>
            <Text style={greetingText}>Pozdravljeni, {recipientName},</Text>
            <Text style={paragraphStyle}>{subheadline}</Text>

            {/* Auction Item Preview Card */}
            <Section style={itemCardStyle}>
              {displayImage && (
                <Img
                  src={displayImage}
                  alt={auctionTitle}
                  width="100%"
                  style={itemImageStyle}
                />
              )}

              <Section style={{ padding: '20px' }}>
                <Text style={itemTitleStyle}>{auctionTitle}</Text>

                <Hr style={dividerStyle} />

                <Row style={{ marginTop: '12px' }}>
                  <Column>
                    <Text style={priceLabelStyle}>{priceLabel}</Text>
                    <Text style={priceValueStyle}>{formattedPrice}</Text>
                  </Column>
                  {endTime && (
                    <Column align="right">
                      <Text style={priceLabelStyle}>Čas do konca:</Text>
                      <Text style={endTimeValueStyle}>{endTime}</Text>
                    </Column>
                  )}
                  {paymentDeadline && (
                    <Column align="right">
                      <Text style={priceLabelStyle}>{type === 'payment_received_seller' ? 'Rok za predajo:' : 'Rok za plačilo:'}</Text>
                      <Text style={deadlineValueStyle}>{paymentDeadline}</Text>
                    </Column>
                  )}
                </Row>
              </Section>
            </Section>

            {/* Notice / Highlight box */}
            {highlightNote && (
              <Section style={noticeBoxStyle}>
                <Text style={noticeTextStyle}>{highlightNote}</Text>
              </Section>
            )}

            {/* Call to Action Button */}
            <Section style={{ textAlign: 'center', marginTop: '28px', marginBottom: '24px' }}>
              <Button
                href={ctaUrl}
                target="_blank"
                style={ctaButtonStyle}
              >
                {ctaText} →
              </Button>
            </Section>

            <Text style={securityNoticeStyle}>
              Če gumb ne deluje, kopirajte naslednjo povezavo v brskalnik:
              <br />
              <Link href={ctaUrl} target="_blank" style={linkStyle}>
                {ctaUrl}
              </Link>
            </Text>
          </Section>

          {/* Footer */}
          <Section style={footerSection}>
            <Text style={footerText}>
              To je samodejno sistemsko obvestilo spletne platforme{' '}
              <Link href="https://drazbe.eu" target="_blank" style={footerLink}>
                dražbenik.si
              </Link>
              .
            </Text>
            <Text style={footerSubText}>
              Nastavitve prejemanja e-poštnih obvestil lahko kadar koli uredite v svojem{' '}
              <Link href={footerSettingsUrl} target="_blank" style={footerLink}>
                uporabniškem profilu
              </Link>
              .
            </Text>
            <Text style={copyrightText}>
              © {new Date().getFullYear()} dražbenik.si. Vse pravice pridržane.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
};

export default AuctionEmailTemplate;

// STYLES
const main: React.CSSProperties = {
  backgroundColor: '#050914',
  fontFamily:
    '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif',
  margin: '0 auto',
  padding: '40px 10px',
};

const container: React.CSSProperties = {
  maxWidth: '580px',
  margin: '0 auto',
};

const headerSection: React.CSSProperties = {
  textAlign: 'center',
  paddingBottom: '24px',
};

const logoText: React.CSSProperties = {
  fontSize: '28px',
  fontWeight: '900',
  color: '#FFFFFF',
  letterSpacing: '-0.5px',
  margin: '0',
  textTransform: 'lowercase',
};

const logoAccent: React.CSSProperties = {
  color: '#FEBA4F',
};

const taglineText: React.CSSProperties = {
  fontSize: '11px',
  fontWeight: '700',
  color: '#94A3B8',
  letterSpacing: '1px',
  textTransform: 'uppercase',
  margin: '4px 0 0 0',
};

const cardSection: React.CSSProperties = {
  backgroundColor: '#0A1128',
  borderRadius: '24px',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  padding: '24px 28px',
  boxShadow: '0 20px 40px rgba(0, 0, 0, 0.5)',
};

const badgeStyle: React.CSSProperties = {
  display: 'inline-block',
  padding: '6px 14px',
  borderRadius: '9999px',
  fontSize: '11px',
  fontWeight: '900',
  letterSpacing: '1px',
  textTransform: 'uppercase',
};

const headingStyle: React.CSSProperties = {
  color: '#FFFFFF',
  fontSize: '22px',
  fontWeight: '800',
  textAlign: 'center',
  margin: '16px 0 8px 0',
  letterSpacing: '-0.5px',
};

const greetingText: React.CSSProperties = {
  color: '#FEBA4F',
  fontSize: '14px',
  fontWeight: '700',
  margin: '16px 0 6px 0',
};

const paragraphStyle: React.CSSProperties = {
  color: '#CBD5E1',
  fontSize: '14px',
  lineHeight: '1.6',
  margin: '0 0 20px 0',
};

const itemCardStyle: React.CSSProperties = {
  backgroundColor: '#111C3D',
  borderRadius: '18px',
  border: '1px solid rgba(255, 255, 255, 0.08)',
  overflow: 'hidden',
  margin: '16px 0',
};

const itemImageStyle: React.CSSProperties = {
  width: '100%',
  maxHeight: '220px',
  objectFit: 'cover',
  display: 'block',
  borderTopLeftRadius: '18px',
  borderTopRightRadius: '18px',
};

const itemTitleStyle: React.CSSProperties = {
  color: '#FFFFFF',
  fontSize: '16px',
  fontWeight: '800',
  margin: '0 0 8px 0',
  lineHeight: '1.4',
};

const dividerStyle: React.CSSProperties = {
  borderColor: 'rgba(255, 255, 255, 0.08)',
  margin: '12px 0',
};

const priceLabelStyle: React.CSSProperties = {
  color: '#94A3B8',
  fontSize: '11px',
  fontWeight: '700',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  margin: '0 0 2px 0',
};

const priceValueStyle: React.CSSProperties = {
  color: '#FEBA4F',
  fontSize: '22px',
  fontWeight: '900',
  margin: '0',
};

const endTimeValueStyle: React.CSSProperties = {
  color: '#F87171',
  fontSize: '14px',
  fontWeight: '800',
  margin: '0',
};

const deadlineValueStyle: React.CSSProperties = {
  color: '#FBBF24',
  fontSize: '14px',
  fontWeight: '800',
  margin: '0',
};

const noticeBoxStyle: React.CSSProperties = {
  backgroundColor: 'rgba(254, 186, 79, 0.08)',
  borderRadius: '12px',
  border: '1px solid rgba(254, 186, 79, 0.25)',
  padding: '12px 16px',
  margin: '16px 0',
};

const noticeTextStyle: React.CSSProperties = {
  color: '#FEBA4F',
  fontSize: '12px',
  fontWeight: '600',
  margin: '0',
  textAlign: 'center',
};

const ctaButtonStyle: React.CSSProperties = {
  backgroundColor: '#FEBA4F',
  color: '#0A1128',
  padding: '16px 36px',
  borderRadius: '14px',
  fontSize: '14px',
  fontWeight: '900',
  textTransform: 'uppercase',
  letterSpacing: '1px',
  textDecoration: 'none',
  display: 'inline-block',
  boxShadow: '0 8px 24px rgba(254, 186, 79, 0.35)',
};

const securityNoticeStyle: React.CSSProperties = {
  color: '#64748B',
  fontSize: '11px',
  textAlign: 'center',
  margin: '16px 0 0 0',
  lineHeight: '1.5',
};

const linkStyle: React.CSSProperties = {
  color: '#FEBA4F',
  textDecoration: 'underline',
  wordBreak: 'break-all',
};

const footerSection: React.CSSProperties = {
  textAlign: 'center',
  paddingTop: '24px',
};

const footerText: React.CSSProperties = {
  color: '#64748B',
  fontSize: '12px',
  margin: '0 0 6px 0',
};

const footerSubText: React.CSSProperties = {
  color: '#475569',
  fontSize: '11px',
  margin: '0 0 12px 0',
};

const footerLink: React.CSSProperties = {
  color: '#94A3B8',
  textDecoration: 'underline',
};

const copyrightText: React.CSSProperties = {
  color: '#334155',
  fontSize: '11px',
  margin: '0',
};
