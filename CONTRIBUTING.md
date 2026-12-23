# Jak pomóc w tworzeniu Atlasu Pokoleń

## Znasz Mirsk?

[Zgłoś poprawkę do miasta](https://github.com/rdemb/atlas-pokolen/issues/new/choose). Wskaż ulicę lub budynek, stronę, z której na niego patrzysz, i przybliżony rok. Napisz, co widać w grze i co według ciebie należałoby zmienić. Dobre zgłoszenie może dotyczyć nawet jednego wejścia do sklepu.

Przy fotografii podaj link do katalogu i numer obiektu. W przypadku książki wystarczą tytuł, autor, wydanie i strona. Zaznacz, jeśli to opowieść rodzinna albo własne przypuszczenie. Data wysłania pocztówki może być późniejsza od daty zrobienia zdjęcia. Nie dodawaj cudzych skanów bez prawa do ich udostępnienia.

## Coś nie działa?

[Zgłoś błąd](https://github.com/rdemb/atlas-pokolen/issues/new/choose). Podaj wersję, sposób uruchomienia gry, urządzenie i czynności, po których pojawia się problem. Przy zablokowanym przejściu pomaga nazwa ulicy i kierunek marszu. Przy błędach dotyku podaj orientację ekranu.

Zgłoszenia są publiczne. Nie załączaj zapisów gry, prywatnych rozmów, danych logowania, adresów IP ani kluczy. Sprawdź zrzuty przed publikacją. W przypadku problemu z bezpieczeństwem użyj prywatnego zgłoszenia w zakładce Security, jeśli jest dostępne. Nie publikuj szczegółów umożliwiających wykorzystanie błędu.

## Lokalna praca nad stroną

Uruchom polecenie z katalogu repozytorium. Do skryptów kontrolnych użyj Pythona 3.9 lub nowszego. W Windows możesz zastąpić `python3` poleceniem `py -3`.

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Otwórz [stronę lokalną](http://127.0.0.1:8000/). Do edycji strony nie potrzebujesz Godota. Menu i film obsługuje `docs/kino.js`, a wybór przesyłki, widoki i zapis spaceru obsługuje `docs/strona.js`. Adresy mają działać zarówno w katalogu głównym serwera, jak i pod ścieżką `/atlas-pokolen/` na GitHub Pages.

1. Uruchom `python3 narzedzia/sprawdz.py`. Polecenie czyta pliki lokalnie i sprawdza odnośniki, adresy zakładek oraz spójność wydania. Dodaj `--pelna`, aby przeliczyć sumy kontrolne gry.
2. Przejdź przez wszystkie pozycje menu myszą, potem klawiaturą. Na telefonie sprawdź zamykanie menu po wyborze rozdziału. Sprawdź bezpośrednio `/#rozdzial`, `/#kopia` i `/#pobieranie` oraz powrót w przeglądarce.
3. Zmień znak na paczce, pogodę i portret. Otwórz i zamknij film. Na małym ekranie sprawdź, czy nic nie zasłania przycisków. Włącz ograniczenie ruchu w systemie i sprawdź, czy filmy czekają na kliknięcie.
4. Przy zmianach w serwerze postępuj według [instrukcji testów](serwer/README.md#próby-lokalne). Nie uruchamiaj skryptów wdrożeniowych do testowania strony.

Katalog `docs/gra` zawiera gotową kompilację i pliki do pracy offline. Nie podmieniaj pojedynczych fragmentów gry, nie usuwaj starszych pakietów bez sprawdzenia zgodności i nie dodawaj prywatnych źródeł projektu. Instalatory Windows i Android są przechowywane oddzielnie. Lokalna kopia strony nie zawiera tych plików.

### Automatyczne sprawdzenie strony

Ten dodatkowy test wymaga pakietu Playwright dla Pythona oraz Chromium. Uruchom go z katalogu repozytorium.

```sh
python3 narzedzia/test_strony.py
```

Skrypt otwiera pusty profil i przechwytuje żądania strony. Sprawdza adresy gry bez pobierania jej plików. Czyta pliki z katalogu `docs` i testuje menu w sześciu rozmiarach okna, 18 kombinacji przesyłki, galerię oraz katalog fasad. Domyślnie korzysta z Chromium zainstalowanego przez Playwright. Zmienna `ATLAS_CHROMIUM` pozwala wskazać inny plik wykonywalny Chromium.

## Propozycja zmian

Przygotuj osobną gałąź i opisz w pull requeście, co zobaczy gracz oraz jak to sprawdzić. Jeśli zmiana dotyczy wyglądu, dołącz widok z telefonu i komputera. Podaj pochodzenie nowych materiałów i zasady ich użycia. [MIT](LICENSE) obejmuje własny kod strony i serwera. Prawa do treści, gry i grafiki są odrębne.
