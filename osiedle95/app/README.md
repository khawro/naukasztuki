# Osiedle '95 — aplikacja na telefon

Natywna obudowa gry w Expo (SDK 58): pełny ekran w poziomie, wibracje,
niewygaszany wyświetlacz, pauza przy powiadomieniu. Sama gra siedzi w środku
jako jeden plik, więc działa bez internetu.

`gra.js` powstaje z folderu `../web` i nie trafia do repozytorium. Odświeża się
sam przy `npm install` i `npm start`; ręcznie: `npm run gra`.

## Na swoim iPhonie

| Co masz | Droga |
| --- | --- |
| płatny Apple Developer Program | [TestFlight](#testflight), Mac niepotrzebny |
| Maca z Xcode i kabel | [prosto na telefon](#mac-z-xcode), wystarczy zwykłe Apple ID |
| komputer w tej samej sieci Wi-Fi | [Expo Go](#expo-go) |
| sam telefon | strona [osiedle95.vercel.app](https://osiedle95.vercel.app) dodana do ekranu początkowego |

### TestFlight

Budują serwery Expo, więc wystarczy dowolny komputer z aktualnym Node.js (LTS):

```bash
cd osiedle95/app
npm install
npx eas-cli@latest login      # otwiera przeglądarkę
npx eas-cli@latest build --platform ios --auto-submit
```

Drugie polecenie prosi o zalogowanie do Apple, a potem samo zakłada projekt,
certyfikaty i wpis w App Store Connect, buduje grę i zaprasza do testów. Na
iPhonie zainstaluj **TestFlight** z App Store i zaloguj się tym samym Apple ID.

Pierwsze budowanie musi przejść w terminalu, bo pyta o logowanie do Apple.
Bez TestFlight, z linkiem instalującym grę na zarejestrowanym telefonie:

```bash
npx eas-cli@latest build --platform ios --profile preview
```

### Mac z Xcode

W Xcode dodaj swoje Apple ID (Settings → Accounts) i certyfikat Apple Development
(Manage Certificates → +), podłącz iPhone'a kablem i:

```bash
cd osiedle95/app
npm install
npx expo run:ios --device --configuration Release
```

Z darmowym kontem Apple aplikacja działa 7 dni, potem trzeba powtórzyć.

### Expo Go

Zainstaluj **Expo Go** z App Store i zaloguj się w nim na konto Expo. Potem na
komputerze w tej samej sieci Wi-Fi:

```bash
cd osiedle95/app
npm install
npx expo login    # to samo konto co w Expo Go
npm start         # kod QR zeskanuj aparatem iPhone'a
```

Gra jest taka sama, może tylko zabraknąć wibracji.
