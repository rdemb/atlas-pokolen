# Wspólny rynek Mirska

Python 3.12 i dołączone źródła websockets 16.0 (BSD, zobacz LICENSE-websockets.txt). Testy lokalne uruchamia się poleceniem `python3 -B -S testy.py -v`. Proces działa pod nadzorem systemd. Caddy kończy TLS i przekazuje wyłącznie żądania WebSocket z dozwolonym Origin pod /mirsk. Origin ogranicza strony w przeglądarce, nie uwierzytelnia klientów. Nie ma kont ani zaufania do tożsamości gości.

100 miejsc w jednej sesji to skonfigurowany limit testowy. Gracz widzi najwyżej 12 najbliższych osób. Czat jest wspólny dla całej sesji. Scena fabularna, zadania, przedmioty fizyczne i oszczędności bohatera pozostają lokalne. Stan spotkań i monet gości znika po rozłączeniu, stan rynku po restarcie procesu.

Serwer przechowuje wiadomości tylko na czas dostarczenia. Caddy, operator sieci i hosting mogą przetwarzać adresy połączeń w ramach obsługi ruchu. Sterowanie jest dostępne lokalnie przez prywatne gniazdo uniksowe. Nie ma klucza administracyjnego w grze.

Pliki wdrożeniowe dotyczą konkretnej instancji. Przed zastosowaniem na innym serwerze należy zmienić host, adres wiązania i Origin oraz sprawdzić konfigurację usług.
