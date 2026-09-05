/*
 * Baza 100 najbardziej ikonicznych obrazow w historii sztuki.
 *
 * Pola:
 *   pl     - tytul polski
 *   orig   - tytul oryginalny (jesli inny niz polski)
 *   artist - autor
 *   year   - datowanie
 *   style  - kierunek / styl w sztuce
 *   place  - gdzie mozna zobaczyc dzielo
 *   wiki   - tytul artykulu w Wikipedii (zrodlo reprodukcji)
 *   lang   - jezyk Wikipedii dla pola `wiki` (domyslnie "en")
 *   note   - opcjonalny komentarz o niuansie stylistycznym
 */

const PAINTINGS = [
  // --- Protorenesans, renesans, manieryzm -------------------------------
  { pl: "Mona Lisa", orig: "La Gioconda", artist: "Leonardo da Vinci", year: "1503–1506", style: "Renesans", place: "Luwr, Paryż", wiki: "Mona Lisa" },
  { pl: "Ostatnia Wieczerza", orig: "Il Cenacolo", artist: "Leonardo da Vinci", year: "1495–1498", style: "Renesans", place: "Santa Maria delle Grazie, Mediolan", wiki: "The Last Supper (Leonardo)" },
  { pl: "Dama z gronostajem", orig: "Dama con l'ermellino", artist: "Leonardo da Vinci", year: "ok. 1489–1490", style: "Renesans", place: "Muzeum Narodowe w Krakowie", wiki: "Lady with an Ermine" },
  { pl: "Narodziny Wenus", orig: "Nascita di Venere", artist: "Sandro Botticelli", year: "ok. 1485", style: "Renesans", place: "Galeria Uffizi, Florencja", wiki: "The Birth of Venus" },
  { pl: "Wiosna", orig: "Primavera", artist: "Sandro Botticelli", year: "ok. 1480", style: "Renesans", place: "Galeria Uffizi, Florencja", wiki: "Primavera (Botticelli)" },
  { pl: "Stworzenie Adama", orig: "Creazione di Adamo", artist: "Michał Anioł", year: "1508–1512", style: "Renesans", place: "Kaplica Sykstyńska, Watykan", wiki: "The Creation of Adam" },
  { pl: "Sąd Ostateczny", orig: "Giudizio universale", artist: "Michał Anioł", year: "1536–1541", style: "Renesans", place: "Kaplica Sykstyńska, Watykan", wiki: "The Last Judgment (Michelangelo)" },
  { pl: "Szkoła ateńska", orig: "Scuola di Atene", artist: "Rafael Santi", year: "1509–1511", style: "Renesans", place: "Stanza della Segnatura, Watykan", wiki: "The School of Athens" },
  { pl: "Madonna Sykstyńska", orig: "Sixtinische Madonna", artist: "Rafael Santi", year: "1512–1513", style: "Renesans", place: "Gemäldegalerie, Drezno", wiki: "Sistine Madonna" },
  { pl: "Wenus z Urbino", orig: "Venere di Urbino", artist: "Tycjan", year: "1534", style: "Renesans", place: "Galeria Uffizi, Florencja", wiki: "Venus of Urbino" },
  { pl: "Opłakiwanie Chrystusa", orig: "Compianto sul Cristo morto", artist: "Giotto di Bondone", year: "ok. 1305", style: "Protorenesans", place: "Kaplica Scrovegnich, Padwa", wiki: "Lamentation (The Mourning of Christ)" },
  { pl: "Portret małżonków Arnolfinich", orig: "Arnolfini Portrait", artist: "Jan van Eyck", year: "1434", style: "Renesans północny", place: "National Gallery, Londyn", wiki: "Arnolfini Portrait" },
  { pl: "Ogród rozkoszy ziemskich", orig: "Tuin der lusten", artist: "Hieronim Bosch", year: "1490–1510", style: "Renesans północny", place: "Muzeum Prado, Madryt", wiki: "The Garden of Earthly Delights" },
  { pl: "Wieża Babel", orig: "De toren van Babel", artist: "Pieter Bruegel starszy", year: "1563", style: "Renesans północny", place: "Kunsthistorisches Museum, Wiedeń", wiki: "The Tower of Babel (Bruegel)" },
  { pl: "Myśliwi na śniegu", orig: "Jagers in de sneeuw", artist: "Pieter Bruegel starszy", year: "1565", style: "Renesans północny", place: "Kunsthistorisches Museum, Wiedeń", wiki: "The Hunters in the Snow" },
  { pl: "Ambasadorowie", orig: "The Ambassadors", artist: "Hans Holbein młodszy", year: "1533", style: "Renesans północny", place: "National Gallery, Londyn", wiki: "The Ambassadors (Holbein)" },
  { pl: "Autoportret w futrze", orig: "Selbstbildnis im Pelzrock", artist: "Albrecht Dürer", year: "1500", style: "Renesans północny", place: "Alte Pinakothek, Monachium", wiki: "Self-Portrait (Dürer, Munich)" },
  { pl: "Pogrzeb hrabiego Orgaza", orig: "El entierro del Conde de Orgaz", artist: "El Greco", year: "1586–1588", style: "Manieryzm", place: "Kościół Santo Tomé, Toledo", wiki: "The Burial of the Count of Orgaz" },

  // --- Barok ------------------------------------------------------------
  { pl: "Straż nocna", orig: "De Nachtwacht", artist: "Rembrandt", year: "1642", style: "Barok", place: "Rijksmuseum, Amsterdam", wiki: "The Night Watch" },
  { pl: "Lekcja anatomii doktora Tulpa", orig: "De anatomische les van Dr. Nicolaes Tulp", artist: "Rembrandt", year: "1632", style: "Barok", place: "Mauritshuis, Haga", wiki: "The Anatomy Lesson of Dr. Nicolaes Tulp" },
  { pl: "Powrót syna marnotrawnego", orig: "De terugkeer van de verloren zoon", artist: "Rembrandt", year: "ok. 1668", style: "Barok", place: "Ermitaż, Petersburg", wiki: "The Return of the Prodigal Son (Rembrandt)" },
  { pl: "Dziewczyna z perłą", orig: "Meisje met de parel", artist: "Jan Vermeer", year: "ok. 1665", style: "Barok", place: "Mauritshuis, Haga", wiki: "Girl with a Pearl Earring" },
  { pl: "Mleczarka", orig: "Het melkmeisje", artist: "Jan Vermeer", year: "ok. 1658", style: "Barok", place: "Rijksmuseum, Amsterdam", wiki: "The Milkmaid (Vermeer)" },
  { pl: "Panny dworskie", orig: "Las Meninas", artist: "Diego Velázquez", year: "1656", style: "Barok", place: "Muzeum Prado, Madryt", wiki: "Las Meninas" },
  { pl: "Portret papieża Innocentego X", orig: "Retrato del papa Inocencio X", artist: "Diego Velázquez", year: "1650", style: "Barok", place: "Galleria Doria Pamphilj, Rzym", wiki: "Portrait of Innocent X" },
  { pl: "Powołanie świętego Mateusza", orig: "Vocazione di san Matteo", artist: "Caravaggio", year: "1599–1600", style: "Barok", place: "San Luigi dei Francesi, Rzym", wiki: "The Calling of Saint Matthew" },
  { pl: "Wieczerza w Emaus", orig: "Cena in Emmaus", artist: "Caravaggio", year: "1601", style: "Barok", place: "National Gallery, Londyn", wiki: "Supper at Emmaus (Caravaggio, London)" },
  { pl: "Judyta odcinająca głowę Holofernesowi", orig: "Giuditta che decapita Oloferne", artist: "Artemisia Gentileschi", year: "ok. 1620", style: "Barok", place: "Galeria Uffizi, Florencja", wiki: "Judith Slaying Holofernes (Artemisia Gentileschi)" },
  { pl: "Porwanie córek Leukipposa", orig: "Der Raub der Töchter des Leukippos", artist: "Peter Paul Rubens", year: "ok. 1618", style: "Barok", place: "Alte Pinakothek, Monachium", wiki: "The Rape of the Daughters of Leucippus" },

  // --- Rokoko i klasycyzm ----------------------------------------------
  { pl: "Huśtawka", orig: "L'Escarpolette", artist: "Jean-Honoré Fragonard", year: "1767", style: "Rokoko", place: "Wallace Collection, Londyn", wiki: "The Swing (Fragonard)" },
  { pl: "Zaokrętowanie na Cyterę", orig: "L'Embarquement pour Cythère", artist: "Antoine Watteau", year: "1717", style: "Rokoko", place: "Luwr, Paryż", wiki: "The Embarkation for Cythera" },
  { pl: "Przysięga Horacjuszy", orig: "Le Serment des Horaces", artist: "Jacques-Louis David", year: "1784", style: "Klasycyzm", place: "Luwr, Paryż", wiki: "Oath of the Horatii" },
  { pl: "Śmierć Marata", orig: "La Mort de Marat", artist: "Jacques-Louis David", year: "1793", style: "Klasycyzm", place: "Królewskie Muzea Sztuk Pięknych, Bruksela", wiki: "The Death of Marat" },
  { pl: "Napoleon na przełęczy Świętego Bernarda", orig: "Bonaparte franchissant le Grand-Saint-Bernard", artist: "Jacques-Louis David", year: "1801", style: "Klasycyzm", place: "Château de Malmaison", wiki: "Napoleon Crossing the Alps" },
  { pl: "Wielka odaliska", orig: "La Grande Odalisque", artist: "Jean-Auguste-Dominique Ingres", year: "1814", style: "Klasycyzm", place: "Luwr, Paryż", wiki: "Grande Odalisque" },

  // --- Romantyzm --------------------------------------------------------
  { pl: "Rozstrzelanie powstańców madryckich", orig: "El tres de mayo de 1808", artist: "Francisco Goya", year: "1814", style: "Romantyzm", place: "Muzeum Prado, Madryt", wiki: "The Third of May 1808" },
  { pl: "Saturn pożerający własne dzieci", orig: "Saturno devorando a un hijo", artist: "Francisco Goya", year: "1819–1823", style: "Romantyzm", place: "Muzeum Prado, Madryt", wiki: "Saturn Devouring His Son" },
  { pl: "Maja naga", orig: "La maja desnuda", artist: "Francisco Goya", year: "ok. 1797–1800", style: "Romantyzm", place: "Muzeum Prado, Madryt", wiki: "La maja desnuda" },
  { pl: "Wolność wiodąca lud na barykady", orig: "La Liberté guidant le peuple", artist: "Eugène Delacroix", year: "1830", style: "Romantyzm", place: "Luwr, Paryż", wiki: "Liberty Leading the People" },
  { pl: "Tratwa Meduzy", orig: "Le Radeau de la Méduse", artist: "Théodore Géricault", year: "1818–1819", style: "Romantyzm", place: "Luwr, Paryż", wiki: "The Raft of the Medusa" },
  { pl: "Wędrowiec nad morzem mgły", orig: "Der Wanderer über dem Nebelmeer", artist: "Caspar David Friedrich", year: "ok. 1818", style: "Romantyzm", place: "Hamburger Kunsthalle", wiki: "Wanderer above the Sea of Fog" },
  { pl: "Ostatnia droga Temeraire'a", orig: "The Fighting Temeraire", artist: "William Turner", year: "1838", style: "Romantyzm", place: "National Gallery, Londyn", wiki: "The Fighting Temeraire" },
  { pl: "Wóz z sianem", orig: "The Hay Wain", artist: "John Constable", year: "1821", style: "Romantyzm", place: "National Gallery, Londyn", wiki: "The Hay Wain" },
  { pl: "Pocałunek", orig: "Il bacio", artist: "Francesco Hayez", year: "1859", style: "Romantyzm", place: "Pinacoteca di Brera, Mediolan", wiki: "The Kiss (Hayez)" },

  // --- Realizm, prerafaelici, symbolizm, historyzm ----------------------
  { pl: "Pogrzeb w Ornans", orig: "Un enterrement à Ornans", artist: "Gustave Courbet", year: "1849–1850", style: "Realizm", place: "Musée d'Orsay, Paryż", wiki: "A Burial at Ornans" },
  { pl: "Kobiety zbierające kłosy", orig: "Des glaneuses", artist: "Jean-François Millet", year: "1857", style: "Realizm", place: "Musée d'Orsay, Paryż", wiki: "The Gleaners" },
  { pl: "Anioł Pański", orig: "L'Angélus", artist: "Jean-François Millet", year: "1857–1859", style: "Realizm", place: "Musée d'Orsay, Paryż", wiki: "The Angelus (painting)" },
  { pl: "Burłacy na Wołdze", orig: "Бурлаки на Волге", artist: "Ilja Riepin", year: "1870–1873", style: "Realizm", place: "Muzeum Rosyjskie, Petersburg", wiki: "Barge Haulers on the Volga" },
  { pl: "Śniadanie na trawie", orig: "Le Déjeuner sur l'herbe", artist: "Édouard Manet", year: "1863", style: "Realizm", place: "Musée d'Orsay, Paryż", wiki: "Le Déjeuner sur l'herbe", note: "Manet bywa zaliczany do realizmu, ale obraz uchodzi za bezpośrednią zapowiedź impresjonizmu." },
  { pl: "Olimpia", orig: "Olympia", artist: "Édouard Manet", year: "1863", style: "Realizm", place: "Musée d'Orsay, Paryż", wiki: "Olympia (Manet)", note: "Manet to ogniwo między realizmem a impresjonizmem." },
  { pl: "Matka Whistlera", orig: "Arrangement in Grey and Black No. 1", artist: "James McNeill Whistler", year: "1871", style: "Realizm", place: "Musée d'Orsay, Paryż", wiki: "Whistler's Mother" },
  { pl: "Ofelia", orig: "Ophelia", artist: "John Everett Millais", year: "1851–1852", style: "Prerafaelityzm", place: "Tate Britain, Londyn", wiki: "Ophelia (painting)" },
  { pl: "Wyspa umarłych", orig: "Die Toteninsel", artist: "Arnold Böcklin", year: "1880–1886", style: "Symbolizm", place: "kilka wersji, m.in. Kunstmuseum Basel", wiki: "Isle of the Dead (painting)" },
  { pl: "Bitwa pod Grunwaldem", artist: "Jan Matejko", year: "1878", style: "Historyzm", place: "Muzeum Narodowe w Warszawie", wiki: "Bitwa pod Grunwaldem (obraz Jana Matejki)", lang: "pl" },
  { pl: "Stańczyk", artist: "Jan Matejko", year: "1862", style: "Historyzm", place: "Muzeum Narodowe w Warszawie", wiki: "Stańczyk (obraz Jana Matejki)", lang: "pl" },
  { pl: "Szał uniesień", artist: "Władysław Podkowiński", year: "1894", style: "Symbolizm", place: "Muzeum Narodowe w Krakowie", wiki: "Szał uniesień", lang: "pl" },

  // --- Impresjonizm -----------------------------------------------------
  { pl: "Impresja – wschód słońca", orig: "Impression, soleil levant", artist: "Claude Monet", year: "1872", style: "Impresjonizm", place: "Musée Marmottan Monet, Paryż", wiki: "Impression, Sunrise" },
  { pl: "Nenufary", orig: "Les Nymphéas", artist: "Claude Monet", year: "1896–1926", style: "Impresjonizm", place: "Musée de l'Orangerie, Paryż", wiki: "Water Lilies (Monet series)" },
  { pl: "Bal w Moulin de la Galette", orig: "Bal du moulin de la Galette", artist: "Auguste Renoir", year: "1876", style: "Impresjonizm", place: "Musée d'Orsay, Paryż", wiki: "Bal du moulin de la Galette" },
  { pl: "Śniadanie wioślarzy", orig: "Le Déjeuner des canotiers", artist: "Auguste Renoir", year: "1880–1881", style: "Impresjonizm", place: "The Phillips Collection, Waszyngton", wiki: "Luncheon of the Boating Party" },
  { pl: "Lekcja tańca", orig: "La Classe de danse", artist: "Edgar Degas", year: "1873–1876", style: "Impresjonizm", place: "Musée d'Orsay, Paryż", wiki: "The Dance Class" },
  { pl: "Absynt", orig: "L'Absinthe", artist: "Edgar Degas", year: "1875–1876", style: "Impresjonizm", place: "Musée d'Orsay, Paryż", wiki: "L'Absinthe" },
  { pl: "Ulica paryska w deszczowy dzień", orig: "Rue de Paris, temps de pluie", artist: "Gustave Caillebotte", year: "1877", style: "Impresjonizm", place: "Art Institute of Chicago", wiki: "Paris Street; Rainy Day" },

  // --- Postimpresjonizm i przelom wiekow --------------------------------
  { pl: "Niedzielne popołudnie na wyspie Grande Jatte", orig: "Un dimanche après-midi à l'Île de la Grande Jatte", artist: "Georges Seurat", year: "1884–1886", style: "Puentylizm", place: "Art Institute of Chicago", wiki: "A Sunday Afternoon on the Island of La Grande Jatte" },
  { pl: "Gwiaździsta noc", orig: "De sterrennacht", artist: "Vincent van Gogh", year: "1889", style: "Postimpresjonizm", place: "MoMA, Nowy Jork", wiki: "The Starry Night" },
  { pl: "Słoneczniki", orig: "Zonnebloemen", artist: "Vincent van Gogh", year: "1888", style: "Postimpresjonizm", place: "National Gallery, Londyn", wiki: "Sunflowers (Van Gogh series)" },
  { pl: "Autoportret z zabandażowanym uchem", orig: "Zelfportret met verbonden oor", artist: "Vincent van Gogh", year: "1889", style: "Postimpresjonizm", place: "Courtauld Gallery, Londyn", wiki: "Self-Portrait with Bandaged Ear" },
  { pl: "Jedzący kartofle", orig: "De aardappeleters", artist: "Vincent van Gogh", year: "1885", style: "Postimpresjonizm", place: "Muzeum Vincenta van Gogha, Amsterdam", wiki: "The Potato Eaters" },
  { pl: "Sypialnia w Arles", orig: "De slaapkamer", artist: "Vincent van Gogh", year: "1888", style: "Postimpresjonizm", place: "Muzeum Vincenta van Gogha, Amsterdam", wiki: "Bedroom in Arles" },
  { pl: "Gracze w karty", orig: "Les Joueurs de cartes", artist: "Paul Cézanne", year: "1890–1895", style: "Postimpresjonizm", place: "Musée d'Orsay, Paryż", wiki: "The Card Players" },
  { pl: "Góra Sainte-Victoire", orig: "La Montagne Sainte-Victoire", artist: "Paul Cézanne", year: "1902–1904", style: "Postimpresjonizm", place: "Philadelphia Museum of Art", wiki: "Mont Sainte-Victoire (Cézanne)" },
  { pl: "Skąd przyszliśmy? Kim jesteśmy? Dokąd idziemy?", orig: "D'où venons-nous ? Que sommes-nous ? Où allons-nous ?", artist: "Paul Gauguin", year: "1897–1898", style: "Postimpresjonizm", place: "Museum of Fine Arts, Boston", wiki: "Where Do We Come From? What Are We? Where Are We Going?" },
  { pl: "Żółty Chrystus", orig: "Le Christ jaune", artist: "Paul Gauguin", year: "1889", style: "Postimpresjonizm", place: "Buffalo AKG Art Museum", wiki: "The Yellow Christ" },
  { pl: "Moulin Rouge: La Goulue", orig: "Moulin Rouge: La Goulue", artist: "Henri de Toulouse-Lautrec", year: "1891", style: "Postimpresjonizm", place: "plakat litograficzny, liczne kolekcje", wiki: "Moulin Rouge: La Goulue" },
  { pl: "Śpiąca Cyganka", orig: "La Bohémienne endormie", artist: "Henri Rousseau", year: "1897", style: "Naiwizm", place: "MoMA, Nowy Jork", wiki: "The Sleeping Gypsy" },
  { pl: "Wielka fala w Kanagawie", orig: "Kanagawa-oki nami-ura", artist: "Katsushika Hokusai", year: "ok. 1831", style: "Ukiyo-e", place: "drzeworyt, liczne odbitki", wiki: "The Great Wave off Kanagawa" },
  { pl: "Krzyk", orig: "Skrik", artist: "Edvard Munch", year: "1893", style: "Ekspresjonizm", place: "Galeria Narodowa i Muzeum Muncha, Oslo", wiki: "The Scream", note: "Dzieło wyrasta z symbolizmu, ale uchodzi za ikonę wczesnego ekspresjonizmu." },
  { pl: "Pocałunek", orig: "Der Kuss", artist: "Gustav Klimt", year: "1907–1908", style: "Secesja", place: "Belweder, Wiedeń", wiki: "The Kiss (Klimt)" },
  { pl: "Portret Adeli Bloch-Bauer I", orig: "Adele Bloch-Bauer I", artist: "Gustav Klimt", year: "1907", style: "Secesja", place: "Neue Galerie, Nowy Jork", wiki: "Portrait of Adele Bloch-Bauer I" },
  { pl: "Śmierć i dziewczyna", orig: "Tod und Mädchen", artist: "Egon Schiele", year: "1915", style: "Ekspresjonizm", place: "Belweder, Wiedeń", wiki: "Death and the Maiden (Schiele)" },

  // --- Awangarda XX wieku ----------------------------------------------
  { pl: "Panny z Awinionu", orig: "Les Demoiselles d'Avignon", artist: "Pablo Picasso", year: "1907", style: "Kubizm", place: "MoMA, Nowy Jork", wiki: "Les Demoiselles d'Avignon", note: "Obraz uznawany za protoplastę kubizmu." },
  { pl: "Guernica", orig: "Guernica", artist: "Pablo Picasso", year: "1937", style: "Kubizm", place: "Museo Reina Sofía, Madryt", wiki: "Guernica (Picasso)" },
  { pl: "Stary gitarzysta", orig: "El viejo guitarrista ciego", artist: "Pablo Picasso", year: "1903–1904", style: "Ekspresjonizm", place: "Art Institute of Chicago", wiki: "The Old Guitarist", note: "Dzieło z okresu błękitnego Picassa, poprzedzającego kubizm." },
  { pl: "Taniec", orig: "La Danse", artist: "Henri Matisse", year: "1910", style: "Fowizm", place: "Ermitaż, Petersburg", wiki: "Dance (Matisse)" },
  { pl: "Kobieta w kapeluszu", orig: "La Femme au chapeau", artist: "Henri Matisse", year: "1905", style: "Fowizm", place: "SFMOMA, San Francisco", wiki: "Woman with a Hat" },
  { pl: "Akt schodzący po schodach nr 2", orig: "Nu descendant un escalier n° 2", artist: "Marcel Duchamp", year: "1912", style: "Kubizm", place: "Philadelphia Museum of Art", wiki: "Nude Descending a Staircase, No. 2", note: "Łączy analizę formy z kubizmu z futurystycznym studium ruchu." },
  { pl: "Kompozycja VII", orig: "Komposition VII", artist: "Wassily Kandinsky", year: "1913", style: "Abstrakcjonizm", place: "Galeria Trietiakowska, Moskwa", wiki: "Composition VII" },
  { pl: "Czarny kwadrat", orig: "Чёрный квадрат", artist: "Kazimierz Malewicz", year: "1915", style: "Suprematyzm", place: "Galeria Trietiakowska, Moskwa", wiki: "Black Square (painting)" },
  { pl: "Kompozycja z czerwienią, błękitem i żółcią", orig: "Compositie met rood, blauw en geel", artist: "Piet Mondrian", year: "1930", style: "Neoplastycyzm", place: "kolekcja prywatna", wiki: "Composition with Red Blue and Yellow" },
  { pl: "Trwałość pamięci", orig: "La persistencia de la memoria", artist: "Salvador Dalí", year: "1931", style: "Surrealizm", place: "MoMA, Nowy Jork", wiki: "The Persistence of Memory" },
  { pl: "Syn człowieczy", orig: "Le fils de l'homme", artist: "René Magritte", year: "1964", style: "Surrealizm", place: "kolekcja prywatna", wiki: "The Son of Man" },
  { pl: "Zdradliwość obrazów", orig: "La trahison des images", artist: "René Magritte", year: "1929", style: "Surrealizm", place: "LACMA, Los Angeles", wiki: "The Treachery of Images" },
  { pl: "Dwie Fridy", orig: "Las dos Fridas", artist: "Frida Kahlo", year: "1939", style: "Surrealizm", place: "Museo de Arte Moderno, Meksyk", wiki: "The Two Fridas" },
  { pl: "Amerykański gotyk", orig: "American Gothic", artist: "Grant Wood", year: "1930", style: "Regionalizm amerykański", place: "Art Institute of Chicago", wiki: "American Gothic" },
  { pl: "Nocne marki", orig: "Nighthawks", artist: "Edward Hopper", year: "1942", style: "Realizm amerykański", place: "Art Institute of Chicago", wiki: "Nighthawks" },
  { pl: "Świat Krystyny", orig: "Christina's World", artist: "Andrew Wyeth", year: "1948", style: "Realizm amerykański", place: "MoMA, Nowy Jork", wiki: "Christina's World" },
  { pl: "Nr 5, 1948", orig: "No. 5, 1948", artist: "Jackson Pollock", year: "1948", style: "Abstrakcyjny ekspresjonizm", place: "kolekcja prywatna", wiki: "No. 5, 1948" },
  { pl: "Dyptyk Marilyn", orig: "Marilyn Diptych", artist: "Andy Warhol", year: "1962", style: "Pop-art", place: "Tate Modern, Londyn", wiki: "Marilyn Diptych" },
  { pl: "Puszki zupy Campbella", orig: "Campbell's Soup Cans", artist: "Andy Warhol", year: "1962", style: "Pop-art", place: "MoMA, Nowy Jork", wiki: "Campbell's Soup Cans" },
  { pl: "Whaam!", orig: "Whaam!", artist: "Roy Lichtenstein", year: "1963", style: "Pop-art", place: "Tate Modern, Londyn", wiki: "Whaam!" },
];

/* Grupy stylow uzywane do dobierania sensownych odpowiedzi bledych:
   dystraktory losowane sa najpierw z tej samej epoki, wiec pytania ucza
   rozroznien, a nie sa zgadywane na oko. */
const STYLE_GROUPS = {
  "Protorenesans": "dawne",
  "Renesans": "dawne",
  "Renesans północny": "dawne",
  "Manieryzm": "dawne",
  "Barok": "barok",
  "Rokoko": "barok",
  "Klasycyzm": "barok",
  "Romantyzm": "wiek19",
  "Realizm": "wiek19",
  "Prerafaelityzm": "wiek19",
  "Historyzm": "wiek19",
  "Symbolizm": "wiek19",
  "Impresjonizm": "przelom",
  "Postimpresjonizm": "przelom",
  "Puentylizm": "przelom",
  "Secesja": "przelom",
  "Naiwizm": "przelom",
  "Ukiyo-e": "przelom",
  "Ekspresjonizm": "awangarda",
  "Kubizm": "awangarda",
  "Fowizm": "awangarda",
  "Suprematyzm": "awangarda",
  "Neoplastycyzm": "awangarda",
  "Abstrakcjonizm": "awangarda",
  "Surrealizm": "awangarda",
  "Abstrakcyjny ekspresjonizm": "wiek20",
  "Pop-art": "wiek20",
  "Regionalizm amerykański": "wiek20",
  "Realizm amerykański": "wiek20",
};

PAINTINGS.forEach((p, i) => {
  p.id = i + 1;
  p.lang = p.lang || "en";
  p.group = STYLE_GROUPS[p.style] || "inne";
});
