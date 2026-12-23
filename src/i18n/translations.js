import booking from "./bookingTranslations.js";
import admin from "./adminTranslations.js";

// All visible texts of the site, German (default) and English.
// Legal pages have their own DE/EN text; the German text is the legally binding one.
const base = {
  de: {
    "lang.buttonText": "EN",
    "lang.switchLabel": "Switch to English",

    "nav.logoAlt": "Goldener Kegel Logo",
    "nav.home": "Startseite",
    "nav.book": "Kegelbahnen",
    "nav.reserve": "Reservieren",
    "nav.aria": "Hauptnavigation",
    "nav.gallery": "Galerie",
    "nav.contact": "Kontakt",
    "nav.menuOpen": "Menü öffnen",
    "nav.menuClose": "Menü schließen",

    "home.title": "Goldener Kegel – Bar & Kegelbahnen in Köln",
    "home.description":
      "Goldener Kegel in Köln: Bar mit zwei Kegelbahnen, frisch gezapftem Bier, Gin Tonics und saisonalen Cocktails. Jetzt reservieren unter 0221 16943399.",

    "hero.eyebrow": "Bar & Kegelbahnen in Köln",
    "hero.title": "Willkommen beim Goldenen Kegel!",
    "hero.text":
      "Tauche ein in die gemütliche Atmosphäre unserer Bar, wo klassische Pub-Vibes auf modernen Charme treffen. Genieße die besten Whiskeys, frisch gezapfte Biere und erfrischende Gin Tonics - verfeinert mit einer Vielfalt an handverlesenen Botanicals. Unsere saisonalen Cocktails bringen zu jeder Jahreszeit das gewisse Etwas ins Glas.",
    "hero.book": "Jetzt reservieren",
    "hero.fact1": "2 Kegelbahnen",
    "hero.fact2": "Live-Musik",
    "hero.fact3": "Live-Fußball",
    "hero.menu": "Menu",

    "alleys.logoAlt": "Goldener Kegel Logo",
    "alleys.heading": "Wo Spaß und Genuss aufeinandertreffen",
    "alleys.p1":
      "Unser Name ist Programm: Im Goldenen Kegel erwarten dich nicht nur erstklassige Getränke und eine entspannte Atmosphäre, sondern auch zwei Kegelbahnen, die für Spiel und Spaß sorgen.",
    "alleys.reserve": "Jetzt reservieren:",
    "alleys.p2":
      "Egal ob mit Freunden, Familie oder Kollegen - ein Abend auf der Kegelbahn ist immer ein Volltreffer. Kombiniere das Kegeln mit einem frisch gezapften Bier, einem unserer kreativen Cocktails oder einer Runde Gin Tonics mit besonderen Botanicals.",
    "alleys.p3":
      "Hier trifft Geselligkeit auf gute Unterhaltung - willkommen im Goldenen Kegel!",
    "alleys.alt1": "Moderne Kegelbahn im Pub",
    "alleys.termsLink": "Bedingungen & Preise ansehen",

    "terms.eyebrow": "Gut zu wissen",
    "terms.heading": "Unsere Kegelbahn-Bedingungen",
    "terms.min.title": "Mindestanzahl",
    "terms.min.weekend": "Freitag & Samstag: Buchung ab mindestens 8 Keglern",
    "terms.min.week": "Sonntag–Donnerstag: keine Mindestanzahl",
    "terms.slots.title": "Buchungszeiten",
    "terms.slots.intro": "Die Kegelbahnen werden grundsätzlich in 2-Stunden-Slots gebucht:",
    "terms.slots.unit": "Uhr",
    "terms.slots.double": "Du kannst natürlich auch 2 Slots hintereinander buchen, also insgesamt 4 Stunden kegeln.",
    "terms.slots.last": "Beim letzten Slot 22:00–24:00 Uhr besteht außerdem die Möglichkeit, spontan vor Ort zu verlängern, sofern die Bahn weiterhin verfügbar ist, da es sich um die letzte Kegelgruppe des Abends handelt.",
    "terms.price.title": "Preise",
    "terms.price.rate.value": "20 €",
    "terms.price.rate.label": "pro Kegelbahn / Stunde",
    "terms.price.min.value": "50 €",
    "terms.price.min.label": "Mindestverzehr pro Kegelbahn / 2 Stunden",
    "terms.deposit.title": "Anzahlung",
    "terms.deposit.value": "90 €",
    "terms.deposit.p1": "Zur verbindlichen Reservierung ist eine Anzahlung von 90 € in bar erforderlich. Diese muss innerhalb von 5 Tagen direkt bei uns im Goldenen Kegel ab 16:00 Uhr geleistet werden.",
    "terms.deposit.p2": "Sobald die Anzahlung erfolgt ist, ist die Buchung verbindlich reserviert.",
    "terms.cta": "Jetzt reservieren:",
    "alleys.alt2": "Gemütlicher Kegelbereich mit Bar",

    "sections.1.title": "Live-Fußball & Genuss",
    "sections.1.text":
      "Live-Musik, die bewegt - Soul, Funk & Jazz-Abende Tauche ein in die Welt der Musik! Bei unseren Live-Events bringen talentierte Künstler die Bühne zum Leben. Von mitreißenden Soul-Klängen über groovige Funk-Beats bis hin zu entspannenden Jazz-Melodien - hier wird jeder Abend zu einem unvergesslichen Erlebnis.",
    "sections.1.alt":
      "Fußballübertragung auf einem großen Fernseher in der Bar, daneben gerahmte Whisky- und Gin-Spiegel",
    "sections.2.title": "Mitten im Geschehen!",
    "sections.2.text":
      "Ergänzt wird das Erlebnis durch regelmäßige Live-Musik, die den Puls der Nacht einfängt. Ob nach Feierabend, zum Feiern oder einfach, um den Moment zu genießen - du bist hier genau richtig.",
    "sections.2.alt":
      "Gastraum mit Musik-Fotografien an der blauen Wand, Geige, altem Radio und Neon-Schriftzug",

    "gallery.eyebrow": "Impressionen",
    "gallery.heading": "Unsere Galerie",
    "gallery.open": "Bild vergrößern",
    "gallery.prev": "Zurück",
    "gallery.next": "Weiter",
    "gallery.close": "Schließen",
    "gallery.alt1": "Leuchtschriftzug „Goldener Kegel“ an der Wand zwischen zwei Wandlampen",
    "gallery.alt2": "Barkeeper am Zapfhahn, darüber hängende Gläser",
    "gallery.alt3": "Sitzecke mit Neon-Schriftzug, grüner Bankerlampe und Schwarz-Weiß-Porträts",
    "gallery.alt4": "Goldener-Kegel-Logo in Gold vor unscharfem Hintergrund",
    "gallery.alt5": "Wand mit Aperol-Spritz-Leuchtschrift, Trompeten und goldenen Spiegeln",
    "gallery.alt6": "Außenschild des Goldenen Kegels mit Hinweis auf zwei Bundeskegelbahnen",
    "gallery.alt7": "Kegelbahn mit Holzbahn, grüner Kugel, Kegeln und Anzeigetafel",
    "gallery.alt8":
      "Fußballübertragung auf einem großen Fernseher, darunter gerahmte Whisky- und Gin-Spiegel",
    "gallery.alt9": "Gastraum mit blauer Wand, Schwarz-Weiß-Fotos, altem Radio und Sitzbänken",
    "gallery.alt10": "Zwei Gäste stoßen an der Theke mit Kölsch an",
    "gallery.alt11": "Gin-Flaschen auf einem Holzregal an der Bar",
    "gallery.alt12": "Weihnachtlich dekorierter Gastraum mit roten Christbaumkugeln, leuchtenden roten Schleifen und Neon-Schriftzug",
    "gallery.alt13": "Alte Schreibmaschine auf der Fensterbank neben einem geschmückten Weihnachtsbaum",
    "gallery.alt14": "Regal mit alten Büchern und Lichterkette, dazu Gitarre und rote Weihnachtskugeln",

    "contact.eyebrow": "Besuchen Sie uns",
    "contact.heading": "Kontaktieren Sie uns",
    "contact.phone": "Telefon",
    "contact.email": "E-Mail",
    "contact.address": "Adresse",

    "map.iframeTitle": "Google Maps: Standort Goldener Kegel",
    "map.text":
      "Beim Laden der Karte werden Daten (z. B. Ihre IP-Adresse) an Google übertragen. Mehr dazu in unserer",
    "map.privacy": "Datenschutzerklärung",
    "map.load": "Karte laden",
    "map.open": "In Google Maps öffnen",

    "footer.legalLabel": "Rechtliches",
    "footer.imprint": "Impressum",
    "footer.privacy": "Datenschutz",
    "footer.cookieSettings": "Cookie-Einstellungen",

    "cookie.text":
      "Mit Ihrer Zustimmung verwenden wir Google Analytics, um zu verstehen, wie unsere Website genutzt wird. Dabei werden Cookies gesetzt und Daten (z. B. Ihre IP-Adresse) an Google übertragen, ggf. auch in die USA. Sie können Ihre Entscheidung jederzeit über „Cookie-Einstellungen“ unten auf der Seite ändern.",
    "cookie.privacy": "Datenschutzerklärung",
    "cookie.accept": "Akzeptieren",
    "cookie.decline": "Ablehnen",
  },

  en: {
    "lang.buttonText": "DE",
    "lang.switchLabel": "Auf Deutsch wechseln",

    "nav.logoAlt": "Goldener Kegel logo",
    "nav.home": "Home",
    "nav.book": "Bowling alleys",
    "nav.reserve": "Reserve",
    "nav.aria": "Main navigation",
    "nav.gallery": "Gallery",
    "nav.contact": "Contact",
    "nav.menuOpen": "Open menu",
    "nav.menuClose": "Close menu",

    "home.title": "Goldener Kegel – Bar & Bowling Alleys in Cologne",
    "home.description":
      "Goldener Kegel in Cologne: a bar with two bowling alleys (Kegelbahnen), freshly tapped beer, gin & tonics and seasonal cocktails. Reserve now on +49 221 16943399.",

    "hero.eyebrow": "Bar & bowling alleys in Cologne",
    "hero.title": "Welcome to the Goldener Kegel!",
    "hero.text":
      "Dive into the cozy atmosphere of our bar, where classic pub vibes meet modern charm. Enjoy the finest whiskeys, freshly tapped beers and refreshing gin & tonics – refined with a variety of hand-picked botanicals. Our seasonal cocktails bring something special to your glass in every season.",
    "hero.book": "Reserve now",
    "hero.fact1": "2 bowling alleys",
    "hero.fact2": "Live music",
    "hero.fact3": "Live football",
    "hero.menu": "Menu",

    "alleys.logoAlt": "Goldener Kegel logo",
    "alleys.heading": "Where fun and indulgence meet",
    "alleys.p1":
      "Our name says it all: at the Goldener Kegel you'll find not only first-class drinks and a relaxed atmosphere, but also two bowling alleys (Kegelbahnen) for games and fun.",
    "alleys.reserve": "Reserve now:",
    "alleys.p2":
      "Whether with friends, family or colleagues – an evening at the Kegelbahn is always a hit. Combine bowling with a freshly tapped beer, one of our creative cocktails or a round of gin & tonics with special botanicals.",
    "alleys.p3":
      "Sociability meets great entertainment – welcome to the Goldener Kegel!",
    "alleys.alt1": "Modern bowling alley in the pub",
    "alleys.termsLink": "View terms & prices",

    "terms.eyebrow": "Good to know",
    "terms.heading": "Our bowling alley terms",
    "terms.min.title": "Minimum group size",
    "terms.min.weekend": "Friday & Saturday: bookings from at least 8 bowlers",
    "terms.min.week": "Sunday–Thursday: no minimum group size",
    "terms.slots.title": "Booking times",
    "terms.slots.intro": "The bowling alleys are generally booked in 2-hour slots:",
    "terms.slots.unit": "",
    "terms.slots.double": "Of course you can also book 2 slots in a row, so you can bowl for 4 hours in total.",
    "terms.slots.last": "For the last slot, 22:00–24:00, you can also extend spontaneously on site, provided the alley is still available, as it is the last bowling group of the evening.",
    "terms.price.title": "Prices",
    "terms.price.rate.value": "€20",
    "terms.price.rate.label": "per alley / hour",
    "terms.price.min.value": "€50",
    "terms.price.min.label": "minimum spend per alley / 2 hours",
    "terms.deposit.title": "Deposit",
    "terms.deposit.value": "€90",
    "terms.deposit.p1": "A cash deposit of €90 is required for a binding reservation. It must be paid within 5 days directly at the Goldener Kegel from 16:00.",
    "terms.deposit.p2": "As soon as the deposit has been paid, the booking is binding.",
    "terms.cta": "Reserve now:",
    "alleys.alt2": "Cozy bowling area with bar",

    "sections.1.title": "Live football & indulgence",
    "sections.1.text":
      "Live music that moves you – soul, funk & jazz nights. Dive into the world of music! At our live events, talented artists bring the stage to life. From stirring soul sounds and groovy funk beats to relaxing jazz melodies – every evening becomes an unforgettable experience.",
    "sections.1.alt":
      "Football match on a large TV in the bar, with framed whisky and gin mirrors next to it",
    "sections.2.title": "Right in the middle of it!",
    "sections.2.text":
      "Regular live music completes the experience and captures the pulse of the night. Whether after work, for a night out or simply to enjoy the moment – you're in exactly the right place.",
    "sections.2.alt":
      "Bar room with music photographs on the blue wall, a violin, an old radio and a neon sign",

    "gallery.eyebrow": "Impressions",
    "gallery.heading": "Our gallery",
    "gallery.open": "Enlarge image",
    "gallery.prev": "Previous",
    "gallery.next": "Next",
    "gallery.close": "Close",
    "gallery.alt1": "Neon sign “Goldener Kegel” on the wall between two wall lamps",
    "gallery.alt2": "Bartender at the tap, glasses hanging above",
    "gallery.alt3": "Seating area with neon sign, green banker's lamp and black-and-white portraits",
    "gallery.alt4": "Goldener Kegel logo in gold against a blurred background",
    "gallery.alt5": "Wall with an Aperol Spritz light sign, trumpets and golden mirrors",
    "gallery.alt6": "Outside sign of the Goldener Kegel advertising two bowling alleys",
    "gallery.alt7": "Bowling alley with wooden lane, green ball, pins and scoreboard",
    "gallery.alt8":
      "Football match on a large TV, with framed whisky and gin mirrors below",
    "gallery.alt9": "Bar room with a blue wall, black-and-white photos, an old radio and bench seating",
    "gallery.alt10": "Two guests toasting with Kölsch at the bar",
    "gallery.alt11": "Gin bottles on a wooden shelf at the bar",
    "gallery.alt12": "Bar room decorated for Christmas with red baubles, glowing red bows and the neon sign",
    "gallery.alt13": "Old typewriter on the windowsill next to a decorated Christmas tree",
    "gallery.alt14": "Shelf with old books and fairy lights, with a guitar and red Christmas baubles",

    "contact.eyebrow": "Come and visit us",
    "contact.heading": "Contact us",
    "contact.phone": "Phone",
    "contact.email": "Email",
    "contact.address": "Address",

    "map.iframeTitle": "Google Maps: location of Goldener Kegel",
    "map.text":
      "Loading the map transfers data (e.g. your IP address) to Google. More in our",
    "map.privacy": "privacy policy",
    "map.load": "Load map",
    "map.open": "Open in Google Maps",

    "footer.legalLabel": "Legal",
    "footer.imprint": "Legal notice (Impressum)",
    "footer.privacy": "Privacy policy",
    "footer.cookieSettings": "Cookie settings",

    "cookie.text":
      "With your consent we use Google Analytics to understand how our website is used. Cookies are set and data (e.g. your IP address) is transferred to Google, possibly also to the USA. You can change your decision at any time via “Cookie settings” at the bottom of the page.",
    "cookie.privacy": "Privacy policy",
    "cookie.accept": "Accept",
    "cookie.decline": "Decline",
  },
};

const translations = {
  de: { ...base.de, ...booking.de, ...admin.de },
  en: { ...base.en, ...booking.en, ...admin.en },
};

export default translations;
