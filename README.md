# Rozkłady tarota

Lokalna aplikacja webowa do losowania i zapisywania rozkładów tarota. Interfejs jest zgodny z projektem z pliku „Rozkłady tarota – GUI.pdf”; zawiera rozkłady od 1 do 9 kart, karty odwrócone, pełne polskie znaczenia, zapis w przeglądarce i drukowanie do PDF.

## Uruchomienie

Uruchom lokalny serwer w katalogu projektu:

```bash
python3 -m http.server 8000
```

Następnie otwórz `http://localhost:8000/web/`. Aplikacja działa lokalnie i nie wymaga połączenia z internetem. Bieżąca sesja i rozkłady zapisane przyciskiem „Zapisz” trafiają do pamięci lokalnej tej przeglądarki.

## Wersja online

[Otwórz aplikację online](https://wieczko.github.io/TarotSpreadGeneratorV2/). Strona jest hostowana bezpłatnie przez GitHub Pages. Pliki strony i obrazki są przygotowywane automatycznie po każdej zmianie w gałęzi `main`.

Własną domenę można później podłączyć w ustawieniach GitHub Pages repozytorium.

## Eksport do PDF

Wybierz „Eksport do PDF”, a następnie w oknie drukowania wybierz „Zapisz jako PDF”.

Ilustracje znajdują się w `cards/`, a dane kart i ich znaczenia w `web/tarot-data.js`.

## Jak działa kod?

1. `web/index.html` tworzy przyciski, pola tekstowe i miejsca, w których aplikacja pokaże karty.
2. `web/tarot-data.js` przechowuje nazwy kart, ilustracje oraz ich znaczenia.
3. `web/app.js` losuje karty, pokazuje je na ekranie i zapisuje rozkłady w przeglądarce.
4. `web/style.css` odpowiada za kolory, rozmieszczenie i wygląd strony.
5. `scripts/prepare-mobile.js` kopiuje stronę i obrazki do folderu używanego przez aplikacje mobilne.
6. `electron/main.js` otwiera tę samą stronę w osobnym oknie aplikacji desktopowej.

Najłatwiej zacząć naukę od `web/app.js`. Komentarze w tym pliku prowadzą przez działanie aplikacji krok po kroku.
