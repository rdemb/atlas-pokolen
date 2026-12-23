# Atlas Pokoleń · Mirsk

[**Zagraj w przeglądarce**](https://rdemb.github.io/atlas-pokolen/gra/) · [Pobierz grę](https://rdemb.github.io/atlas-pokolen/#pobieranie) · [Przeczytaj poradnik](poradnik/GRA.md)

**Atlas Pokoleń** to bezpłatna gra historyczna 3D. Opowieść zaczyna się w Mirsku na Dolnym Śląsku w 1884 roku, kiedy do miasta przyjeżdża pierwszy pociąg z Gryfowa. W 1909 roku wcielisz się w kolejną osobę z tej samej rodziny i poznasz skutki wcześniejszych decyzji.

Chcemy, żeby mieszkaniec Mirska mógł rozpoznać swoją ulicę bez zaglądania do mapy. Dlatego na starych pocztówkach szukamy nawet takich szczegółów jak kształt okien nad sklepem czy napis na szyldzie. [Zobacz, jak zmieniały się kamienice w kolejnych wersjach gry](https://rdemb.github.io/atlas-pokolen/porownanie.html?widok=domy).

[![Rynek w Mirsku w jesiennym słońcu. Za kramami widać ratusz. Kadr z gry.](docs/media/ratusz.webp)](https://rdemb.github.io/atlas-pokolen/)

## Jak zacząć grę?

[Otwórz grę w przeglądarce](https://rdemb.github.io/atlas-pokolen/gra/). Nie musisz zakładać konta. Przy pierwszym uruchomieniu przeglądarka pobierze około 252 MB danych. Gra wymaga obsługi WebGL 2. Jeśli grasz na telefonie, trzymaj go poziomo.

Żeby rozpocząć rodzinną opowieść, wybierz w menu **Stwórz postać**. Nadaj bohaterowi imię, wybierz zawód i strój. Na rynku czeka woźnica, który zabierze twoją paczkę do Gryfowa. [Wybierz, co wyślesz i jaki znak zostawisz na przesyłce](https://rdemb.github.io/atlas-pokolen/#rozdzial).

Możesz też od razu zwiedzić miasto. Wybierz [Spacer po Mirsku](https://rdemb.github.io/atlas-pokolen/gra/?przygoda=miasto). Naciśnij **M**, żeby otworzyć mapę. Wybierz miejsce, do którego chcesz dotrzeć, i kliknij **Prowadź**.

### Jak dotrzeć do Krobicy?

Podczas samodzielnego spaceru otwórz mapę. W zakładce **Za miastem** wybierz **Krobica**, a następnie **Prowadź**. Z rynku jest tam około 4,5 km. Możesz iść pieszo albo dosiąść klaczy o imieniu Róża. Naciśnij **L**, żeby wsiąść na konia. Naciśnij ten klawisz ponownie, żeby zsiąść.

Po drodze wypatruj listu do Idy. Gdy już ją spotkasz, zsiądź z konia i naciśnij **E**, żeby z nią porozmawiać. [Dowiedz się, jak odtworzyliśmy trasę](poradnik/MIRSK.md#droga-do-krobicy).

### Jak zagrać ze znajomymi?

Otwórz [Mirsk online](https://rdemb.github.io/atlas-pokolen/gra/?przygoda=razem). Wpisz nick, wybierz wygląd postaci i kliknij **Dołącz**. Gracze z wersją beta.6 zobaczą twój nick nad postacią i na czacie. W starszych wersjach widać numer gościa. Jeśli zostawisz pole puste, serwer przydzieli ci nazwę „Wędrowiec” z numerem.

Umówcie się przy ratuszu. Gdy znajomy będzie w pobliżu, otwórz panel **Razem** i wyślij mu zaproszenie. Możecie wybrać się nad Kwisę, zaprosić kogoś na kawę albo wspólnie otworzyć pracownię przy ulicy Prostej.

W jednej sesji może grać do 100 osób. Grupa liczy od 2 do 6 osób. Na ekranie zobaczysz maksymalnie 12 innych graczy. Gra w pierwszej kolejności pokazuje osoby z twojej grupy. [Sprawdź, jak działa czat i co dzieje się po wyjściu z gry](poradnik/GRA.md#gra-ze-znajomymi).

## Jak pobrać grę i zachować postępy?

W przeglądarce działa **wersja 0.9.0-beta.6**. [Zapisz ją na komputerze lub telefonie](https://rdemb.github.io/atlas-pokolen/gra/instalacja.html), żeby móc grać samodzielnie bez dostępu do internetu. Do spotkań ze znajomymi i rozmów na czacie potrzebujesz połączenia z siecią.

Na [stronie pobierania](https://rdemb.github.io/atlas-pokolen/#pobieranie) znajdziesz tę samą wersję dla systemów Windows (ZIP, x64) i Android (APK, ARM64). Jeśli masz wcześniejsze wydanie, pobierz aktualizację, żeby widzieć nicki pozostałych graczy.

Gra zapisuje postępy na twoim urządzeniu. Żeby kontynuować rozgrywkę, wróć pod ten sam adres i użyj tego samego profilu przeglądarki. Jeśli zmieniasz urządzenie, [zrób kopię zapisu spaceru](poradnik/GRA.md#pobieranie-i-zapisy). Kopia nie obejmuje historii rodziny.

## Poznajesz to miejsce na starej pocztówce?

Na mapach i pocztówkach z przełomu XIX i XX wieku szukaj nazwy *Friedeberg am Queis*. Współczesne mapy pomagają nam ustalić odległości między budynkami. Dawny wygląd ulic odtwarzamy ze zdjęć i opisów. Tam, gdzie brakuje źródeł, wygląd budynków jest przybliżony. Bohaterów i ich rodzinne historie wymyśliliśmy na potrzeby gry.

Jeśli rozpoznajesz sklep, wiesz, dokąd prowadziła dawna ścieżka, albo znasz datę wykonania zdjęcia, [podziel się tym z nami](https://github.com/rdemb/atlas-pokolen/issues/new/choose). Wskaż miejsce i opisz, co warto poprawić. Jeśli to rodzinne wspomnienie, zaznacz to w zgłoszeniu. Nie podawaj danych osobowych.

[Jak odtwarzamy Mirsk](poradnik/MIRSK.md) · [Wykaz ulic](docs/ulice.csv) · [Źródła i prawa do materiałów](https://rdemb.github.io/atlas-pokolen/materialy.html)

## Dla współtwórców

W repozytorium znajdziesz [stronę i grę w wersji przeglądarkowej](docs/), [kod serwera i instrukcje testowania](serwer/README.md) oraz [historię zmian](CHANGELOG.md). Jeśli chcesz pomóc, [sprawdź, jak zgłosić poprawkę i uruchomić stronę u siebie](CONTRIBUTING.md).

Kod źródłowy gry pozostaje prywatny. [Licencja MIT](LICENSE) obejmuje autorski kod strony i serwera. Prawa do gry, jej danych, tekstów, scenariusza, grafiki, kadrów, nagrań i filmów są zastrzeżone. Silnik Godot i materiały innych autorów mają własne licencje.
