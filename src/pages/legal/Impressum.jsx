import React from "react";
import { LegalPage, Todo } from "./LegalPage";
import { useLanguage } from "../../i18n/useLanguage";

const ImpressumDe = () => (
  <LegalPage title="Impressum">
    <h2>Angaben gemäß § 5 DDG</h2>
    <p>
      Goldener Kegel
      <br />
      Inhaber: Aggelos Roumpas
      <br />
      Balthasarstraße 53
      <br />
      50670 Köln
      <br />
      Deutschland
    </p>

    <h2>Kontakt</h2>
    <p>
      Telefon: <a href="tel:+4922116943399">0221 16943399</a>
      <br />
      E-Mail: <a href="mailto:goldenerkegel@gmail.com">goldenerkegel@gmail.com</a>
    </p>

    <h2>Registereintrag</h2>
    <p>
      <Todo>Falls im Handelsregister eingetragen: Registergericht und Registernummer – sonst diesen Abschnitt löschen</Todo>
    </p>

    <h2>Umsatzsteuer-ID</h2>
    <p>
      Umsatzsteuer-Identifikationsnummer gemäß § 27a Umsatzsteuergesetz:{" "}
      <Todo>USt-IdNr., falls vorhanden – sonst diesen Abschnitt löschen</Todo>
    </p>

    <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
    <p>
      Aggelos Roumpas
      <br />
      Balthasarstraße 53, 50670 Köln
    </p>

    <h2>Verbraucherstreitbeilegung</h2>
    <p>
      Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren
      vor einer Verbraucherschlichtungsstelle teilzunehmen.
    </p>
  </LegalPage>
);

const ImpressumEn = () => (
  <LegalPage title="Legal notice (Impressum)">
    <h2>Information pursuant to § 5 DDG</h2>
    <p>
      Goldener Kegel
      <br />
      Owner: Aggelos Roumpas
      <br />
      Balthasarstraße 53
      <br />
      50670 Cologne
      <br />
      Germany
    </p>

    <h2>Contact</h2>
    <p>
      Phone: <a href="tel:+4922116943399">0221 16943399</a>
      <br />
      E-mail: <a href="mailto:goldenerkegel@gmail.com">goldenerkegel@gmail.com</a>
    </p>

    <h2>Commercial register</h2>
    <p>
      <Todo>If entered in the commercial register: registry court and registration number – otherwise delete this section</Todo>
    </p>

    <h2>VAT ID</h2>
    <p>
      VAT identification number pursuant to § 27a of the German VAT Act:{" "}
      <Todo>VAT ID, if available – otherwise delete this section</Todo>
    </p>

    <h2>Responsible for content pursuant to § 18 (2) MStV</h2>
    <p>
      Aggelos Roumpas
      <br />
      Balthasarstraße 53, 50670 Cologne
    </p>

    <h2>Consumer dispute resolution</h2>
    <p>
      We are neither willing nor obliged to take part in dispute resolution
      proceedings before a consumer arbitration board.
    </p>
  </LegalPage>
);

const Impressum = () => {
  const { lang } = useLanguage();
  return lang === "en" ? <ImpressumEn /> : <ImpressumDe />;
};

export default Impressum;
