import React from "react";
import { Link } from "react-router-dom";
import { LegalPage, Todo } from "./LegalPage";
import { resetConsent } from "../../utils/consent";
import { useLanguage } from "../../i18n/useLanguage";

const linkButton = {
  background: "none",
  border: "none",
  padding: 0,
  font: "inherit",
  color: "inherit",
  textDecoration: "underline",
  cursor: "pointer",
};

const DatenschutzDe = () => (
  <LegalPage title="Datenschutzerklärung">
    <h2>1. Verantwortlicher</h2>
    <p>
      Verantwortlich für die Datenverarbeitung auf dieser Website ist:
      <br />
      Aggelos Roumpas
      <br />
      Goldener Kegel, Balthasarstraße 53, 50670 Köln
      <br />
      Telefon: 0221 16943399 · E-Mail: goldenerkegel@gmail.com
    </p>
    <p>
      Weitere Angaben finden Sie im <Link to="/impressum">Impressum</Link>.
    </p>

    <h2>2. Hosting und Server-Logfiles</h2>
    <p>
      Diese Website wird bei der Railway Corporation (USA) gehostet. Beim Aufruf
      der Website werden automatisch technische Daten verarbeitet, die Ihr
      Browser übermittelt: IP-Adresse, Datum und Uhrzeit des Zugriffs,
      aufgerufene Seite, Referrer-URL sowie Browser- und Betriebssystemangaben.
      Dies ist erforderlich, um die Website auszuliefern und ihren sicheren
      Betrieb zu gewährleisten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO
      (berechtigtes Interesse an einem stabilen und sicheren Betrieb).
    </p>
    <p>
      Dabei können Daten in die USA übermittelt werden. Die Übermittlung erfolgt
      auf Grundlage{" "}
      <Todo>
        im Railway-Konto prüfen: abgeschlossener Auftragsverarbeitungsvertrag
        (DPA) mit EU-Standardvertragsklauseln bzw. Zertifizierung nach dem
        EU-US Data Privacy Framework
      </Todo>
      .
    </p>

    <h2>3. Schriftarten</h2>
    <p>
      Alle Schriftarten werden direkt von unserem Server geladen. Es besteht
      dabei keine Verbindung zu Servern Dritter (z. B. Google Fonts).
    </p>

    <h2>4. Cookies und Einwilligung</h2>
    <p>
      Beim ersten Besuch fragen wir Sie, ob Sie der Nutzung von Google Analytics
      zustimmen. Ihre Entscheidung („akzeptiert“ oder „abgelehnt“) speichern wir
      in dem Cookie <code>goldenerKegelCookieConsent</code> für 150 Tage, damit
      wir Sie nicht bei jedem Besuch erneut fragen müssen. Dieses Cookie ist
      technisch erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG; Art. 6 Abs. 1 lit. c
      DSGVO i. V. m. Art. 7 Abs. 1 DSGVO).
    </p>
    <p>
      Sie können Ihre Einwilligung jederzeit mit Wirkung für die Zukunft
      widerrufen bzw. Ihre Auswahl ändern:{" "}
      <button type="button" onClick={resetConsent} style={linkButton}>
        Cookie-Einstellungen öffnen
      </button>
      . Auch über den Link „Cookie-Einstellungen“ am Ende jeder Seite ist das
      möglich.
    </p>

    <h2>5. Google Analytics</h2>
    <p>
      Nur wenn Sie eingewilligt haben, nutzen wir Google Analytics 4, einen
      Webanalysedienst der Google Ireland Limited, Gordon House, Barrow Street,
      Dublin 4, Irland („Google“). Google Analytics hilft uns zu verstehen, wie
      Besucher unsere Website nutzen (z. B. aufgerufene Seiten, Verweildauer,
      Geräte- und Browsertyp, ungefährer Standort), damit wir unser Angebot
      verbessern können.
    </p>
    <p>
      Dazu werden Cookies (<code>_ga</code>, <code>_ga_*</code>) auf Ihrem Gerät
      gespeichert, die bis zu 2 Jahre gültig sind. Ihre IP-Adresse wird von
      Google Analytics 4 nicht gespeichert. Die erhobenen Daten werden nach{" "}
      <Todo>Aufbewahrungsdauer aus Google Analytics: Verwaltung → Datenerfassung und -änderung → Datenaufbewahrung (2 oder 14 Monate)</Todo>{" "}
      gelöscht.
    </p>
    <p>
      Rechtsgrundlage ist Ihre Einwilligung (Art. 6 Abs. 1 lit. a DSGVO,
      § 25 Abs. 1 TDDDG). Dabei können Daten an die Google LLC in den USA
      übermittelt werden. Google LLC ist nach dem EU-US Data Privacy Framework
      zertifiziert, für die USA besteht insoweit ein Angemessenheitsbeschluss
      der EU-Kommission. Weitere Informationen:{" "}
      <a
        href="https://policies.google.com/privacy?hl=de"
        target="_blank"
        rel="noopener noreferrer"
      >
        Datenschutzerklärung von Google
      </a>
      .
    </p>

    <h2>6. Google Maps</h2>
    <p>
      Auf unserer Website können Sie eine Karte von Google Maps (Google Ireland
      Limited, siehe oben) anzeigen lassen. Die Karte wird erst geladen, wenn
      Sie auf „Karte laden“ klicken. Erst dann werden Daten wie Ihre
      IP-Adresse an Google übertragen, ggf. auch an die Google LLC in den USA
      (zertifiziert nach dem EU-US Data Privacy Framework). Google kann dabei
      Cookies setzen. Rechtsgrundlage ist Ihre Einwilligung durch den Klick
      (Art. 6 Abs. 1 lit. a DSGVO, § 25 Abs. 1 TDDDG).
    </p>

    <h2>7. Kontakt per E-Mail oder Telefon</h2>
    <p>
      Wenn Sie uns per E-Mail oder Telefon kontaktieren, z. B. für eine
      Reservierung, verarbeiten wir Ihre Angaben (Name, Kontaktdaten, Inhalt der
      Anfrage), um Ihre Anfrage zu bearbeiten. Rechtsgrundlage ist Art. 6 Abs. 1
      lit. b DSGVO, wenn die Anfrage einen Vertrag oder eine Reservierung
      betrifft, ansonsten Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an
      der Beantwortung von Anfragen). Wir löschen die Daten, sobald sie nicht
      mehr benötigt werden, sofern keine gesetzlichen Aufbewahrungspflichten
      bestehen.
    </p>
    <p>
      Für E-Mails nutzen wir den Dienst Gmail der Google Ireland Limited. Dabei
      können Daten auch an die Google LLC in den USA übermittelt werden
      (zertifiziert nach dem EU-US Data Privacy Framework).
    </p>

    <h2>8. Lokale Speicherung im Browser</h2>
    <p>
      Wir speichern die von Ihnen gewählte Sprache der Website (Deutsch/Englisch)
      im lokalen Speicher Ihres Browsers (<code>localStorage</code>, Schlüssel{" "}
      <code>gk-lang</code>). Diese Information verlässt Ihr Gerät nicht und wird
      nicht an uns oder Dritte übertragen (§ 25 Abs. 2 Nr. 2 TDDDG).
    </p>

    <h2>9. Ihre Rechte</h2>
    <p>Sie haben das Recht auf:</p>
    <ul>
      <li>Auskunft über Ihre gespeicherten Daten (Art. 15 DSGVO)</li>
      <li>Berichtigung unrichtiger Daten (Art. 16 DSGVO)</li>
      <li>Löschung (Art. 17 DSGVO)</li>
      <li>Einschränkung der Verarbeitung (Art. 18 DSGVO)</li>
      <li>Datenübertragbarkeit (Art. 20 DSGVO)</li>
      <li>
        Widerspruch gegen Verarbeitungen auf Grundlage von Art. 6 Abs. 1 lit. f
        DSGVO (Art. 21 DSGVO)
      </li>
      <li>
        Widerruf einer erteilten Einwilligung mit Wirkung für die Zukunft
        (Art. 7 Abs. 3 DSGVO)
      </li>
    </ul>
    <p>
      Wenden Sie sich dazu einfach an die oben genannten Kontaktdaten. Außerdem
      haben Sie das Recht, sich bei einer Datenschutz-Aufsichtsbehörde zu
      beschweren (Art. 77 DSGVO). Für uns zuständig ist die Landesbeauftragte
      für Datenschutz und Informationsfreiheit Nordrhein-Westfalen (LDI NRW).
    </p>

    <h2>10. Pflicht zur Bereitstellung, automatisierte Entscheidungen</h2>
    <p>
      Sie sind nicht verpflichtet, uns personenbezogene Daten bereitzustellen.
      Eine automatisierte Entscheidungsfindung einschließlich Profiling findet
      nicht statt.
    </p>

    <p>
      <em>Stand: November 2026</em>
    </p>
  </LegalPage>
);

const DatenschutzEn = () => (
  <LegalPage title="Privacy policy">
    <h2>1. Controller</h2>
    <p>
      The controller responsible for data processing on this website is:
      <br />
      Aggelos Roumpas
      <br />
      Goldener Kegel, Balthasarstraße 53, 50670 Cologne, Germany
      <br />
      Phone: 0221 16943399 · E-mail: goldenerkegel@gmail.com
    </p>
    <p>
      Further details can be found in the <Link to="/impressum">legal notice (Impressum)</Link>.
    </p>

    <h2>2. Hosting and server log files</h2>
    <p>
      This website is hosted by Railway Corporation (USA). When you visit the
      website, technical data transmitted by your browser is processed
      automatically: IP address, date and time of access, page requested,
      referrer URL, and browser and operating system information. This is
      necessary to deliver the website and to keep it secure. The legal basis is
      Art. 6(1)(f) GDPR (legitimate interest in stable and secure operation).
    </p>
    <p>
      Data may be transferred to the USA in this process. The transfer is based
      on{" "}
      <Todo>
        check in the Railway account: concluded data processing agreement (DPA)
        with EU Standard Contractual Clauses or certification under the EU-US
        Data Privacy Framework
      </Todo>
      .
    </p>

    <h2>3. Fonts</h2>
    <p>
      All fonts are loaded directly from our own server. No connection to
      third-party servers (e.g. Google Fonts) is established.
    </p>

    <h2>4. Cookies and consent</h2>
    <p>
      On your first visit we ask whether you agree to the use of Google
      Analytics. We store your decision (“accepted” or “declined”) in the cookie{" "}
      <code>goldenerKegelCookieConsent</code> for 150 days so that we do not have
      to ask you again on every visit. This cookie is technically necessary
      (§ 25(2) no. 2 TDDDG; Art. 6(1)(c) GDPR in conjunction with Art. 7(1)
      GDPR).
    </p>
    <p>
      You can withdraw your consent or change your choice at any time with effect
      for the future:{" "}
      <button type="button" onClick={resetConsent} style={linkButton}>
        open cookie settings
      </button>
      . This is also possible via the “Cookie settings” link at the bottom of
      every page.
    </p>

    <h2>5. Google Analytics</h2>
    <p>
      Only if you have given your consent do we use Google Analytics 4, a web
      analytics service of Google Ireland Limited, Gordon House, Barrow Street,
      Dublin 4, Ireland (“Google”). Google Analytics helps us understand how
      visitors use our website (e.g. pages viewed, time spent, device and
      browser type, approximate location) so that we can improve our offering.
    </p>
    <p>
      For this purpose cookies (<code>_ga</code>, <code>_ga_*</code>) are stored
      on your device, valid for up to 2 years. Your IP address is not stored by
      Google Analytics 4. The data collected is deleted after{" "}
      <Todo>retention period from Google Analytics: Admin → Data collection and modification → Data retention (2 or 14 months)</Todo>.
    </p>
    <p>
      The legal basis is your consent (Art. 6(1)(a) GDPR, § 25(1) TDDDG). Data
      may be transferred to Google LLC in the USA. Google LLC is certified under
      the EU-US Data Privacy Framework, for which an adequacy decision of the
      European Commission exists. More information:{" "}
      <a
        href="https://policies.google.com/privacy?hl=en"
        target="_blank"
        rel="noopener noreferrer"
      >
        Google’s privacy policy
      </a>
      .
    </p>

    <h2>6. Google Maps</h2>
    <p>
      On our website you can display a map from Google Maps (Google Ireland
      Limited, see above). The map is only loaded once you click “Load map”.
      Only then is data such as your IP address transmitted to Google, possibly
      also to Google LLC in the USA (certified under the EU-US Data Privacy
      Framework). Google may set cookies in the process. The legal basis is your
      consent by clicking (Art. 6(1)(a) GDPR, § 25(1) TDDDG).
    </p>

    <h2>7. Contact by e-mail or phone</h2>
    <p>
      If you contact us by e-mail or phone, e.g. for a reservation, we process
      your details (name, contact data, content of the enquiry) to handle your
      request. The legal basis is Art. 6(1)(b) GDPR if the enquiry concerns a
      contract or reservation, otherwise Art. 6(1)(f) GDPR (legitimate interest
      in answering enquiries). We delete the data as soon as it is no longer
      needed, unless statutory retention obligations apply.
    </p>
    <p>
      For e-mails we use the Gmail service of Google Ireland Limited. Data may
      also be transferred to Google LLC in the USA (certified under the EU-US
      Data Privacy Framework).
    </p>

    <h2>8. Local storage in your browser</h2>
    <p>
      We store the language you have chosen for the website (German/English) in
      your browser’s local storage (<code>localStorage</code>, key{" "}
      <code>gk-lang</code>). This information does not leave your device and is
      not transmitted to us or to third parties (§ 25(2) no. 2 TDDDG).
    </p>

    <h2>9. Your rights</h2>
    <p>You have the right to:</p>
    <ul>
      <li>access to your stored data (Art. 15 GDPR)</li>
      <li>rectification of inaccurate data (Art. 16 GDPR)</li>
      <li>erasure (Art. 17 GDPR)</li>
      <li>restriction of processing (Art. 18 GDPR)</li>
      <li>data portability (Art. 20 GDPR)</li>
      <li>
        object to processing based on Art. 6(1)(f) GDPR (Art. 21 GDPR)
      </li>
      <li>
        withdraw a given consent with effect for the future (Art. 7(3) GDPR)
      </li>
    </ul>
    <p>
      Simply contact us using the details above. You also have the right to lodge
      a complaint with a data protection supervisory authority (Art. 77 GDPR).
      The authority responsible for us is the State Commissioner for Data
      Protection and Freedom of Information of North Rhine-Westphalia (LDI NRW).
    </p>

    <h2>10. Obligation to provide data, automated decisions</h2>
    <p>
      You are not obliged to provide us with personal data. No automated
      decision-making, including profiling, takes place.
    </p>

    <p>
      <em>Last updated: November 2026</em>
    </p>
  </LegalPage>
);

const Datenschutz = () => {
  const { lang } = useLanguage();
  return lang === "en" ? <DatenschutzEn /> : <DatenschutzDe />;
};

export default Datenschutz;
