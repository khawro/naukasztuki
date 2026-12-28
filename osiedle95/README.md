# Osiedle '95 🪀

Ośmiobitowa platformówka na telefon, trzymany poziomo. Dwie krótkie,
dopracowane plansze z jednego blokowiska:

1. **Dobranocka.** Wrzesień 1995, zmierzcha, mama woła z okna. Kuba ma cztery
   minuty, żeby zdążyć na dobranockę — przez podwórko, garaże, budowę, bazar
   i dachy bloków.
2. **Pierwsza Gwiazdka.** Wigilia, wszystko w śniegu, a Kuba niesie z targu
   żywego karpia. Musi być w domu, zanim na niebie pokaże się pierwsza gwiazdka
   — pod soplami, przez zamarznięty staw i kotłownię, a na koniec na sankach.

Każda to ok. 40 sekund biegiem i kilka minut, jeśli szukasz wszystkiego.
Obie są otwarte od początku, a rekordy zapisują się osobno.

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

## Co jest na planszach

Na obu zbiera się drobiazgi i **trzy skarby**, a wszystko liczy się do oceny
w dzienniczku (1–6). **Budka telefoniczna** zapisuje postęp.

**Dobranocka**

* **Kapsle**, a skarby to składanka disco polo, kartridż 99 w 1 i dyskietka
  z grą.
* **Dresy** — na głowę dwa razy albo jojem. **Osy** i **gołębie**.
  **Babcie** zrzucają doniczki, ale najpierw krzyczą.
* **Opony** i **markizy** podbijają, **płyta na dźwigu** i **gondola malarzy**
  wożą, **oranżada** leczy.

**Pierwsza Gwiazdka**

* **Pierniki**, a skarby to gra w jajka, film na święta i walkman.
* **Lód** ślizga, ale z rozpędu niesie dalej. **Sople** spadają, gdy ktoś pod
  nimi przejdzie. **Kra** tonie pod nogami. **Para** z kratki ciepłowniczej
  unosi aż na rury.
* **Chłopaki za murkiem** rzucają śnieżkami, które można zbić jojem.
  **Bałwana** da się rozbić albo przeskoczyć. Leczy **barszczyk**.
* **Sanki** jadą same: skok przeskakuje bałwany i wąwozy, w lewo hamuje.
  Kto woli, zejdzie z górki na piechotę.

Pora dnia zależy od tego, jak daleko dobiegniesz: słońce zachodzi, a w oknach
zapalają się światła.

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

## Jak wystawić

Gra jest wystawiana tylko na Vercelu (projekt `osiedle95`, katalog
`osiedle95/web`). Projekt nie jest podpięty do Gita, więc po zmianach trzeba ją
wystawić ponownie, a wcześniej wpisać nowy numer wersji:

```bash
node tools/wersja.js           # numer do web/sw.js, liczony z treści plików
```

Telefon z zapisaną grą pobiera nową wersję w tle, zawsze w komplecie,
i przechodzi na nią na ekranie tytułowym. Bez nowego numeru zostanie przy
poprzedniej.

W `app/` leży natywna obudowa w Expo z czasów pierwszej planszy. Nie jest
używana, a z drugą planszą nie była sprawdzana.

## Narzędzia

```bash
node tools/bot.js              # bot przechodzi obie plansze prawdziwymi przyciskami
node tools/bot.js zima         # tylko trasy o takiej nazwie lub początku nazwy
node tools/jeden-plik.js gra.html   # cała gra w jednym pliku HTML
node tools/ikony.js            # ikony z tych samych sprite'ów
```

Bot jest testem plansz: jeśli po zmianie poziomu albo fizyki nie da się
gdzieś doskoczyć, zatrzyma się w tym miejscu i zwróci błąd.

## Jak to jest zbudowane

| Plik | Rola |
| --- | --- |
| `js/gfx.js` | paleta 58 kolorów i bitmapy indeksowane |
| `js/font.js`, `sprites.js`, `props.js` | font, postacie, rekwizyty osiedla |
| `js/scenery.js` | niebo i trzy plany bloków w paralaksie |
| `js/level.js` | wspólne klocki plansz i malowanie |
| `js/plansza1.js`, `plansza2.js` | plansze: kształt, przedmioty, teksty |
| `js/zima.js`, `zima-sprite.js`, `zima-widok.js` | śnieg, zimowe rekwizyty i postacie |
| `js/sceny.js` | sceny na początku i na końcu |
| `js/world.js` | fizyka i zasady; bez rysowania i dźwięku, powtarzalne co do klatki |
| `js/audio.js` | układ dźwiękowy, sześć melodii, efekty |
| `js/stage.js`, `input.js` | skala, obrót, dotyk |
| `js/view.js`, `fx.js`, `ui.js` | kamera, cząsteczki, ekrany |
| `js/game.js` | skleja całość |

Zmierzch to podmiana palety, tak jak na prawdziwych konsolach — nic nie jest
przyciemniane półprzezroczystą warstwą. Tak samo zima: śnieg kładzie się
kodem na każdej krawędzi, która patrzy w górę, więc letni rekwizyt sam robi się
zimowy. `world.js` nie wie nic o ekranie, dzięki czemu bot gra w dokładnie tę
samą grę co człowiek.

Na sankach gra „Jingle Bells” (1857), a w finale zimy „Cicha noc” (1818), obie
w domenie publicznej. Pozostałe melodie powstały do tej gry.
