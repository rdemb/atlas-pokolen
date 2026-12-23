# Wspólny Mirsk

[Jak dołączyć do znajomych](../poradnik/GRA.md#gra-ze-znajomymi) · [Próby lokalne](#próby-lokalne) · [Wróć do projektu](../README.md)

Serwer obsługuje wspólny spacer po mieście i starsze wersje gry ograniczone do rynku. W testach przyjmujemy do 100 gości w jednej sesji. Serwer wybiera do 12 postaci. Członkowie grupy w promieniu 155 m mają pierwszeństwo. Wszyscy mają wspólny czat, czas, pogodę i uprawę lnu na rynku. Kampania indywidualna, pozostałe przedmioty fizyczne oraz oszczędności bohatera pozostają lokalne.

## Zgodność wersji

1. Po połączeniu serwer zwraca `["hello", numer_gościa, 100, "profile1"]`. Domyślnie obie współrzędne są ograniczone do zakresu od −75 do 75 m. Dotychczasowy klient może od razu grać.
2. Klient obsługujący ulice wysyła `["city", 1]`. Tylko on dostaje jednokrotne potwierdzenie `["city", 1]`. Do czasu jego otrzymania klient pozostaje na rynku, także podczas połączenia ze starszym serwerem.
3. Pakiet ruchu `["go", x, z, kąt]` zachowuje układ współrzędnych i skalę 1 m na jednostkę. W trybie miasta X mieści się między −2900 i 3030 m, Z między −2420 i 3250 m. Obrót w radianach mieści się między −3,15 i 3,15. Granice są domknięte. Serwer odrzuca błędne wartości i pozostawia poprzednią pozycję. Weryfikuje zakres współrzędnych, bez sprawdzania geometrii budynków ani prędkości.
4. W `["frame", sąsiedzi, liczba_gości]` ostatnie pole zawsze opisuje całą sesję. Dla starszego klienta serwer odrzuca pozycje spoza rynku przed wyborem 12 najbliższych sąsiadów. Wiersz ma postać `[numer_gościa, x, z, kąt]`.

Klient beta.6 po odebraniu znacznika `profile1` wysyła `["profile", nick, wygląd, sylwetka, kolor]`. Serwer sprawdza długość i znaki, zajętość nicku bez rozróżniania wielkości liter oraz zakresy 0–11, 0–1 i 0–3. Pusty nick daje nazwę Wędrowiec z numerem gościa. Profil trafia do pamięci tylko na czas połączenia. Komunikaty `profiles` i `unprofile` odbierają wyłącznie uczestnicy z profilem. Pseudonim nie potwierdza tożsamości i nie daje uprawnień.

Zaproszenie na kawę, herbatę lub piwo jest ważne minutę w miejscu wysłania. Gospodarz i dołączający muszą być najwyżej 3,5 m od tego miejsca. Po wejściu gość dostaje do 12 aktualnych zaproszeń z rynku. Po potwierdzeniu trybu miasta dostaje dodatkowo do 12 pozostałych. Zaproszenia spoza rynku trafiają tylko do klientów obsługujących miasto. Gdy gospodarz opuszcza rynek, jego lokalne zaproszenie znika ze starszych klientów. Jeśli wróci przed upływem minuty, nadal ważne zaproszenie pojawia się ponownie.

## Wspólny warsztat od 0.8.8

Po wejściu do miasta klient potwierdza obsługę grup przez `["rpg",1]`. Odpowiedź zawiera etap prac, skład własnej grupy, rozdział, propozycję, liczbę zgód, własny głos, znajomość kroniki i miejsce spotkania. Polecenia wysyła się przez `["do","/polecenie"]`. Starszy serwer ignoruje tę wiadomość. Nie wolno ponawiać jej jako tekstu publicznego. Czat lokalny ma promień 12 m. Zaproszenie do grupy wymaga odległości do 5 m i przyjęcia w ciągu 45 sekund. Pozycja, czat i głosy są przetwarzane w pamięci. Serwer pośredniczy w rozmowach, bez szyfrowania między graczami.

| Cel | Polecenia |
| --- | --- |
| Grupa | `/razem numer`, `/tak numer`, `/wyjdz` |
| Rozmowa i orientacja | `/tu tekst`, `/my tekst`, `/cel`, `/gdzie` |
| Pracownia | `/miasto`, `/praca`, `/ksiega` |
| Kronika | `/nauka`, `/zlecenie`, `/dalej`, `/jeszcze` |

Zmiana składu grupy lub decyzji zeruje głosy. Ostatni członek pary może ponownie zaprosić kogoś w tym samym połączeniu i wznowić rozdział. Pracownia i zbiór lnu znikają po restarcie procesu. Do aktualizacji wymagane są oba pliki `rynek.py` i `sasiedzi.py`.

## Próby lokalne

Wymagane są Python 3.12 i dołączone źródła websockets 16.0 (BSD, zobacz LICENSE-websockets.txt). Poniższe polecenia uruchamia się w katalogu `serwer`. Próby sieciowe otwierają tymczasowe gniazdo uniksowe i lokalny port na 127.0.0.1. Nie wymagają działającej usługi gry, dostępu do VPS ani połączenia z internetem.

| Polecenie | Zakres |
| --- | --- |
| `python3 -B -S -m unittest testy proba_rpg testy_profil` | Próby podstawowe i grupa online, zgody, rozmowy i warsztat |
| `python3 -B -S testy.py Session -v` | Logika sesji, uprawnienia, granice, zaproszenia i zgodność wersji bez otwierania gniazd |
| `python3 -B -S testy.py -v` | Powyższe oraz spotkanie daleko od rynku i współpraca dwóch wersji przez lokalne WebSocket |
| `python3 -B -S testy.py --miasto-100` | 100 połączeń w mieście, ruch, zaproszenie, toast, czat, pogoda, odmowa 101. połączenia i sprzątanie sesji |
| `python3 -B -S proba.py` | Dotychczasowy klient rynku, w tym kontrola Origin i lokalne sterowanie |

Próba 100 klientów symuluje krótką wymianę wiadomości. Wydajność hostingu, opóźnienie połączeń internetowych i wyświetlanie gry w przeglądarce wymagają oddzielnych pomiarów.

## Dane i wdrożenie

Nie ma kont ani weryfikacji tożsamości gości. Stan spotkań i monet gościa znika po rozłączeniu, a wspólny stan miasta po restarcie procesu. Wiadomości są przechowywane w pamięci na czas dostarczenia. Caddy, operator sieci i hosting mogą przetwarzać adresy połączeń w ramach obsługi ruchu.

Proces działa pod nadzorem systemd. Caddy kończy TLS i przekazuje wyłącznie żądania WebSocket z dozwolonym Origin pod `/mirsk`. Origin ogranicza strony w przeglądarce i nie uwierzytelnia klientów. Sterowanie jest dostępne lokalnie przez prywatne gniazdo uniksowe. Nie ma klucza administracyjnego w grze.

Pliki wdrożeniowe dotyczą konkretnej instancji. Przed zastosowaniem na innym serwerze należy zmienić host, adres wiązania i Origin oraz sprawdzić konfigurację usług.
