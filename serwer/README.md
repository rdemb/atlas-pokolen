# Wspólny Mirsk

[Jak dołączyć do znajomych](../poradnik/GRA.md#gra-ze-znajomymi) · [Próby lokalne](#próby-lokalne) · [Wróć do projektu](../README.md)

Serwer obsługuje zarówno grę na ulicach Mirska, jak i starsze wersje ograniczone do rynku. W jednej sesji może przebywać do 100 gości. Każdy klient otrzymuje pozycje najwyżej 12 innych graczy. Pierwszeństwo mają członkowie tej samej grupy w promieniu 155 m.

Gracze dzielą czas, pogodę, czat i uprawę lnu na rynku. Kampania, oszczędności bohatera i pozostałe przedmioty pozostają na urządzeniu gracza. Droga do Krobicy jest na razie dostępna tylko w samodzielnym spacerze.

## Zgodność wersji

1. Po nawiązaniu połączenia serwer w wersji 0.9.0-beta.6 zwraca `["hello", numer_gościa, 100, "profile1"]`. Domyślnie obie współrzędne są ograniczone do zakresu od −75 do 75 m. Dotychczasowy klient może od razu grać.
2. Klient obsługujący ulice wysyła `["city", 1]`. Tylko on dostaje jednokrotne potwierdzenie `["city", 1]`. Do czasu jego otrzymania klient pozostaje na rynku, także podczas połączenia ze starszym serwerem.
3. Pakiet ruchu `["go", x, z, kąt]` zachowuje układ współrzędnych i skalę 1 m na jednostkę. W trybie miejskim współrzędna X może wynosić od −2900 do 3030 m, a Z od −2420 do 3250 m. Dopuszczalny kąt obrotu wynosi od −3,15 do 3,15 radiana. Wszystkie zakresy obejmują wartości graniczne. Serwer odrzuca błędne wartości i pozostawia poprzednią pozycję. Sprawdza zakres współrzędnych. Nie sprawdza prędkości ani kolizji z budynkami.
4. W `["frame", sąsiedzi, liczba_gości]` ostatnie pole zawsze opisuje całą sesję. Dla starszego klienta serwer odrzuca pozycje spoza rynku przed wyborem 12 najbliższych sąsiadów. Wiersz ma postać `[numer_gościa, x, z, kąt]`.

### Nick i wygląd postaci

Po odebraniu znacznika `profile1` klient w wersji 0.9.0-beta.6 wysyła `["profile", nick, wygląd, sylwetka, kolor]`. Starsze serwery pomijają ten znacznik. Aby do nich dołączyć, zostaw pole nicku puste.

- Serwer sprawdza długość nicku i dozwolone znaki. Przy porównywaniu nicków nie rozróżnia wielkich i małych liter. Puste pole oznacza automatyczny przydział nazwy „Wędrowiec” z numerem gościa.
- Numery wariantów wyglądu, sylwetki i koloru muszą być liczbami całkowitymi odpowiednio z zakresów 0–11, 0–1 i 0–3.
- Profil istnieje w pamięci tylko podczas połączenia. Komunikaty `profiles` i `unprofile` otrzymują wyłącznie uczestnicy z profilem. Pseudonim nie potwierdza tożsamości ani nie nadaje uprawnień.

### Zaproszenia

Zaproszenie na kawę, herbatę lub piwo jest ważne przez minutę. Obaj gracze muszą znajdować się w promieniu 3,5 m od miejsca, z którego wysłano zaproszenie. Po dołączeniu do gry gość otrzymuje do 12 aktualnych zaproszeń z rynku, a po potwierdzeniu trybu miejskiego do 12 kolejnych. Tylko klienci obsługujący ulice otrzymują zaproszenia spoza rynku.

Gdy gospodarz opuszcza rynek, jego zaproszenie znika z widoku graczy korzystających ze starszej wersji gry. Jeśli wróci przed upływem minuty od wysłania zaproszenia, pojawi się ono ponownie.

## Wspólna pracownia od wersji 0.8.8

Po wejściu do miasta klient potwierdza obsługę grup przez `["rpg",1]`. Odpowiedź zawiera etap prac, skład własnej grupy, rozdział, propozycję, liczbę zgód, własny głos, znajomość kroniki i miejsce spotkania. Polecenia wysyła się przez `["do","/polecenie"]`. Starszy serwer ignoruje tę wiadomość. Nie wysyłaj jej ponownie na czat ogólny. Czat lokalny ma promień 12 m. Zaproszenie do grupy wymaga odległości do 5 m i przyjęcia w ciągu 45 sekund. Pozycja, czat i głosy są przetwarzane w pamięci. Wiadomości przechodzą przez serwer. Czat nie korzysta z szyfrowania między urządzeniami graczy.

| Cel | Polecenia |
| --- | --- |
| Grupa | `/razem numer`, `/tak numer`, `/wyjdz` |
| Rozmowa i orientacja | `/tu tekst`, `/my tekst`, `/cel`, `/gdzie` |
| Pracownia | `/miasto`, `/praca`, `/ksiega` |
| Kronika | `/nauka`, `/zlecenie`, `/dalej`, `/jeszcze` |

Zmiana składu grupy lub decyzji zeruje głosy. Ostatni członek pary może ponownie zaprosić kogoś w tym samym połączeniu i wznowić rozdział. Ponowne uruchomienie serwera usuwa stan pracowni i wspólne zbiory lnu. Przy aktualizacji użyj obu plików z tego samego wydania – `rynek.py` i `sasiedzi.py`.

## Próby lokalne

Wymagane są Python 3.12 i dołączone źródła websockets 16.0 (BSD, zobacz LICENSE-websockets.txt). Poniższe polecenia wykonaj w katalogu `serwer`. Próby sieciowe otwierają tymczasowe gniazdo uniksowe i lokalny port na 127.0.0.1. Nie wymagają działającej usługi gry, dostępu do VPS ani połączenia z internetem.

| Polecenie | Zakres |
| --- | --- |
| `python3 -B -S -m unittest testy proba_rpg testy_profil` | Podstawowe funkcje serwera, profile graczy, rozmowy, decyzje grupy i pracownia |
| `python3 -B -S testy.py Session -v` | Logika sesji, uprawnienia, granice, zaproszenia i zgodność wersji bez otwierania gniazd |
| `python3 -B -S testy.py -v` | Testy sesji, spotkanie poza rynkiem i zgodność dwóch wersji gry przez lokalne połączenie WebSocket |
| `python3 -B -S testy.py --miasto-100` | 100 połączeń w mieście, wymiana profili, ruch, zaproszenie, toast, czat, pogoda, odrzucenie 101. połączenia i usunięcie danych po rozłączeniu |
| `python3 -B -S proba.py` | Dotychczasowy klient rynku, w tym kontrola Origin i lokalne sterowanie |

Próba 100 klientów symuluje krótką wymianę wiadomości. Wydajność hostingu, opóźnienie połączeń internetowych i wyświetlanie gry w przeglądarce wymagają oddzielnych pomiarów.

## Dane i wdrożenie

Nie ma kont ani weryfikacji tożsamości gości. Stan spotkań i monet gościa znika po rozłączeniu, a wspólny stan miasta po restarcie procesu. Wiadomości są przechowywane w pamięci na czas dostarczenia. Caddy, operator sieci i hosting mogą przetwarzać adresy połączeń w ramach obsługi ruchu.

Proces działa pod nadzorem systemd. Caddy obsługuje połączenia TLS. Pod adresem `/mirsk` przekazuje tylko żądania WebSocket z dozwoloną wartością nagłówka `Origin`. Ten mechanizm ogranicza dostęp stron internetowych do serwera gry. Nie uwierzytelnia klientów. Sterowanie jest dostępne lokalnie przez prywatne gniazdo uniksowe. Nie ma klucza administracyjnego w grze.

Pliki wdrożeniowe dotyczą konkretnej instancji. Przed zastosowaniem na innym serwerze należy zmienić host, adres wiązania i Origin oraz sprawdzić konfigurację usług.
