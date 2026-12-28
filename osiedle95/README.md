# Osiedle '95 🪀

Ośmiobitowa platformówka na telefon, trzymany poziomo. Jest wrzesień 1995,
zmierzcha, mama woła z okna. **Kuba ma cztery minuty, żeby zdążyć do domu
na dobranockę** — przez podwórko, garaże, budowę, bazar i dachy bloków.

Jedna krótka, dopracowana plansza: ok. 40 sekund biegiem, kilka minut,
jeśli szukasz wszystkiego.

**Zagraj: [osiedle95.vercel.app](https://osiedle95.vercel.app)**

## Sterowanie

| | Telefon | Klawiatura | Pad |
| --- | --- | --- | --- |
| Bieg | lewy kciuk | strzałki albo <kbd>A</kbd> <kbd>D</kbd> | krzyżak, gałka |
| Skok (dłużej = wyżej) | prawy kciuk, turkusowy | <kbd>Spacja</kbd> | A |
| Jojo | prawy kciuk, różowy | <kbd>X</kbd> | B |
| Pauza | róg ekranu | <kbd>Esc</kbd> | Start |

Na dotyku liczą się całe połówki ekranu, a nie same guziki, więc nie trzeba
na nie patrzeć. Kciuk może się między nimi ślizgać.

## Co jest na planszy

* **Kapsle** i **trzy skarby**: składanka disco polo, kartridż 99 w 1
  i dyskietka z grą. Wszystko liczy się do oceny w dzienniczku (1–6).
* **Dresy** — na głowę dwa razy albo jojem. **Osy** i **gołębie**.
  **Babcie** zrzucają doniczki, ale najpierw krzyczą.
* **Opony** i **markizy** podbijają, **płyta na dźwigu** i **gondola malarzy**
  wożą, **budka telefoniczna** zapisuje postęp, **oranżada** leczy.
* Pora dnia zależy od tego, jak daleko dobiegniesz: słońce zachodzi,
  a w oknach zapalają się światła.

## Jak uruchomić

Czysty HTML, CSS i JavaScript, bez bibliotek i bez budowania. Grafika powstaje
z rysunków znakowych i kodu, muzyka i efekty z oscylatorów — w folderze gry
nie ma ani jednego pliku graficznego (poza ikonami) i ani jednego dźwiękowego.

```bash
cd osiedle95/web && python3 -m http.server 8000
# http://localhost:8000
```

Wystawiona po HTTPS gra działa jak aplikacja: w Safari **Udostępnij → Do ekranu
początkowego**, potem pełny ekran, własna ikona i gra bez internetu.

Strona stoi na Vercelu (projekt `osiedle95`, katalog `osiedle95/web`). Projekt
nie jest podpięty do Gita, więc po zmianach w grze trzeba ją wystawić ponownie.

## Aplikacja na iPhone'a

W `app/` jest natywna obudowa w Expo: gra na pełnym ekranie, wibracje
i blokada wygaszania. Szczegóły w [`app/README.md`](app/README.md).

## Narzędzia

```bash
node tools/bot.js              # bot przechodzi planszę prawdziwymi przyciskami
node tools/bot.js skarb-2      # jeden odcinek; nazwy tras są w pliku
node tools/jeden-plik.js gra.html   # cała gra w jednym pliku HTML
node tools/ikony.js            # ikony z tych samych sprite'ów
```

Bot jest testem planszy: jeśli po zmianie poziomu albo fizyki nie da się
gdzieś doskoczyć, zatrzyma się w tym miejscu i zwróci błąd.

## Jak to jest zbudowane

| Plik | Rola |
| --- | --- |
| `js/gfx.js` | paleta 54 kolorów i bitmapy indeksowane |
| `js/font.js`, `sprites.js`, `props.js` | font, postacie, rekwizyty osiedla |
| `js/scenery.js` | niebo i trzy plany bloków w paralaksie |
| `js/level.js` | plansza: kształt, przedmioty, malowanie |
| `js/world.js` | fizyka i zasady; bez rysowania i dźwięku, powtarzalne co do klatki |
| `js/audio.js` | układ dźwiękowy, trzy melodie, efekty |
| `js/stage.js`, `input.js` | skala, obrót, dotyk |
| `js/view.js`, `fx.js`, `ui.js` | kamera, cząsteczki, ekrany |
| `js/game.js` | skleja całość |

Zmierzch to podmiana palety, tak jak na prawdziwych konsolach — nic nie jest
przyciemniane półprzezroczystą warstwą. `world.js` nie wie nic o ekranie,
dzięki czemu bot gra w dokładnie tę samą grę co człowiek.
