# Osiedle '95 — aplikacja na telefon

Natywna obudowa gry w Expo (SDK 58): pełny ekran w poziomie, wibracje,
niewygaszany wyświetlacz, pauza przy powiadomieniu. Sama gra siedzi w środku
jako jeden plik, więc działa bez internetu.

`gra.js` powstaje z folderu `../web` i nie trafia do repozytorium. Odświeża się
sam przy `npm install` i `npm start`; ręcznie: `npm run gra`.

## Na swoim iPhonie

### Expo Go — bez konta Apple Developer

Zainstaluj **Expo Go** z App Store i zaloguj się w nim na konto Expo. Potem na
komputerze w tej samej sieci Wi-Fi:

```bash
cd osiedle95/app
npm install
npx expo login    # to samo konto co w Expo Go
npm start         # kod QR zeskanuj aparatem iPhone'a
```

Gra jest taka sama, może tylko zabraknąć wibracji.

### Osobna aplikacja z ikoną

Wymaga płatnego Apple Developer Program. Mac nie jest potrzebny, budują serwery
Expo:

```bash
npx eas-cli@latest login
npx eas-cli@latest init             # raz: zakłada projekt na koncie Expo
npx eas-cli@latest device:create    # raz: link, który rejestruje iPhone'a
npx eas-cli@latest build --platform ios --profile preview
```

Po budowaniu Expo daje link; otwarty na iPhonie instaluje grę. Do TestFlight
i App Store służy profil `production`.
