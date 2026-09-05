# Nauka sztuki 🖼️

Aplikacja do nauki historii malarstwa. Baza zawiera **100 najbardziej
ikonicznych obrazów świata** — od *Opłakiwania Chrystusa* Giotta (ok. 1305)
po *Whaam!* Lichtensteina (1963). Pytania są zamknięte, z odpowiedziami
**A / B / C / D**.

## Tryby nauki

| Tryb | Pytanie | Czego uczy |
| --- | --- | --- |
| 🎨 **Wybór autora** | „Kto jest autorem tego obrazu?” | rozpoznawania ręki malarza |
| 🏛️ **Wybór stylu** | „Do jakiego kierunku należy ten obraz?” | przypisywania dzieł do kierunków |

Przed startem wybierasz też długość rundy: 10, 20, 50 albo 100 pytań.

## Jak uruchomić

Aplikacja to czysty HTML, CSS i JavaScript — bez frameworków i bez kroku
budowania. Wystarczy lokalny serwer:

```bash
python3 -m http.server 8000
# następnie otwórz http://localhost:8000
```

Można też otworzyć `index.html` bezpośrednio z dysku, ale część przeglądarek
blokuje wtedy pobieranie reprodukcji (ograniczenia CORS dla adresów `file://`).

Do działania wystarczy jakikolwiek hosting plików statycznych
(GitHub Pages, Vercel, Netlify).

## Co potrafi

* **Sensowne dystraktory** — trzy błędne odpowiedzi losowane są przede
  wszystkim spośród artystów i kierunków z tej samej epoki, więc pytania
  uczą rozróżnień (barok kontra rokoko), zamiast dawać się rozwiązać na oko.
* **Natychmiastowa informacja zwrotna** — po odpowiedzi widzisz pełną
  metrykę dzieła: tytuł polski i oryginalny, autora, datowanie, kierunek
  i miejsce, w którym obraz można zobaczyć.
* **Powtórka błędów** — po rundzie jednym kliknięciem powtarzasz tylko te
  obrazy, na których się pomyliłeś.
* **Obsługa klawiatury** — <kbd>A</kbd>–<kbd>D</kbd> lub <kbd>1</kbd>–<kbd>4</kbd>
  wybierają odpowiedź, <kbd>Enter</kbd> przechodzi dalej, <kbd>Esc</kbd>
  wraca do menu.
* **Rekordy i seria poprawnych odpowiedzi** zapisywane w `localStorage`.
* **Komentarze o niuansach** — tam, gdzie przypisanie stylu bywa sporne
  (Manet, *Krzyk*, okres błękitny Picassa), pod odpowiedzią pojawia się
  wyjaśnienie.

## Reprodukcje

W repozytorium nie ma plików graficznych. Adresy reprodukcji są pobierane
z API Wikipedii przy pierwszym wyświetleniu obrazu i zapamiętywane
w `localStorage` na 30 dni, więc kolejne rundy ruszają od razu.

Dla każdego dzieła aplikacja próbuje kolejno: dokładnego tytułu artykułu,
wyszukiwarki Wikipedii w tym samym języku, wyszukiwarki w drugim języku
(polski ↔ angielski). Jeśli wszystko zawiedzie — na przykład przy braku
internetu — zamiast obrazu pokazuje się tytuł dzieła, żeby na pytanie
wciąż dało się odpowiedzieć.

## Struktura

```
index.html      – widoki: menu, quiz, wynik
css/style.css   – warstwa wizualna
js/data.js      – baza 100 obrazów + przypisanie stylów do epok
js/images.js    – pobieranie i cache reprodukcji z Wikipedii
js/app.js       – logika quizu: losowanie pytań, punktacja, powtórki
```

## Dodawanie obrazów

Wystarczy dopisać wpis do tablicy `PAINTINGS` w `js/data.js`:

```js
{ pl: "Nokturn", orig: "Nocturne", artist: "James McNeill Whistler",
  year: "1872", style: "Realizm", place: "Tate Britain, Londyn",
  wiki: "Nocturne: Blue and Gold – Old Battersea Bridge" },
```

Identyfikatory nadawane są automatycznie. Nowy kierunek trzeba jeszcze
przypisać do epoki w mapie `STYLE_GROUPS` w tym samym pliku — inaczej
dystraktory będą losowane z całej bazy.
