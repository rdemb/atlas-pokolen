# Atlas Pokoleń · Mirsk

Historyczna gra 3D o losach dwóch pokoleń na Dolnym Śląsku. Pierwszy rozdział „Drugi liść” rozgrywa się w latach 1884 i 1909. To grywalny prototyp. Rekonstrukcja Mirska jest w trakcie badań.

[Zagraj w przeglądarce](https://rdemb.github.io/atlas-pokolen/gra/) · [Strona gry, kadry i historia](https://rdemb.github.io/atlas-pokolen/)

Przy pierwszym wejściu przeglądarka pobiera około 220 MB. Wymaga WebGL 2 i wystarczającej pamięci. Na telefonie obróć ekran poziomo. W zależności od ustawień przeglądarki pliki mogą zostać zapisane lokalnie do ponownego użycia.

| Wybór w menu | Rozgrywka |
| --- | --- |
| Enter | Własna postać i fabuła z lokalnym zapisem |
| U | [Spacer po Mirsku](https://rdemb.github.io/atlas-pokolen/gra/?przygoda=miasto) · mapa miasta i „Płótno dla piekarki” |
| L | [List bez adresu](https://rdemb.github.io/atlas-pokolen/gra/?przygoda=list) · konna przygoda z dwiema drogami do celu |
| P | Spacer po rynku w 1909 r. WASD porusza postacią, C rozpoczyna rozmowę |
| O, potem Enter | Dołączenie do wspólnego rynku jako gość |
| I | Widok Mirska i Gór Izerskich. Współczesny model terenu z elementami interpretacji |
| K | Warsztat tkacki |

## Spacer po Mirsku · 0.8.3

[Obejrzyj osiem porównań z tej samej kamery i katalog 42 fasad](https://rdemb.github.io/atlas-pokolen/porownanie.html). W grze wybierz **Poznajesz Mirsk?** lub naciśnij **V**. Strzałki zmieniają widok, Enter odsłania nazwę i wskazówkę historyczną. Po odsłonięciu odpowiedzi X przenosi Cię do tego miejsca, a Esc pozwala wrócić na poprzednią trasę.

W tej wersji zmieniliśmy rynek, dworzec, dwie wieże kościelne i widok zabudowy na tle Gór Izerskich. Rekonstrukcja z okolic 1909 roku opiera się na 34 współczesnych obrysach wokół rynku i dawnych widokach. Podziały części kamienic, barwy i szyldy są hipotetyczne. Poza centrum większość brył powstała proceduralnie.

Na każdym z czterech miejsc profilu można wznowić własny spacer. Przed przejściem do menu użyj Q lub wybierz na mapie „Zapisz i wyjdź”. Gra pamięta trasę, odwiedzone miejsca, pogodę, wilgotność płótna i wynik dostawy. Wznowienie nie zmienia historii rodziny. Postęp jest lokalny dla urządzenia i adresu strony. Tryb prywatny i czyszczenie danych przeglądarki mogą go usunąć. W czasie spaceru gra próbuje zapisać stan co cztery sekundy oraz po ważnych decyzjach. Zmiana adresu z GitHub Pages na VPS otworzy osobny zapis.

Na stronie głównej rozwiń „Kopia spaceru i przenoszenie między urządzeniami”. Pobierz plik JSON, a na drugim urządzeniu wczytaj go na puste miejsce. Kopia obejmuje tylko spacer. Plik pozostaje u Ciebie.

W menu możesz stworzyć postać samą myszą, także na komputerze z ekranem dotykowym. Kliknij pole imienia, aby otworzyć klawiaturę z polskimi znakami.

W spacerze naciśnij **B** lub dotknij nazwy pogody. Sześć ustawień zmienia światło, wiatr i opady. Przechodnie przyspieszają podczas ulewy, a na śniegu idą wolniej. Hamowanie zależy od stanu nawierzchni. Po spotkaniu z Oskarem pilnuj wilgotności płótna. Od 55% Mina odłoży jedną z dwóch bułek za suszenie. Po deszczu płótno schnie stopniowo. To zasady tej opowieści, a ceny i tempo schnięcia są umowne.

Z rynku możesz dojść na plac Dworcowy, przez Kościuszki nad Kwisę i wrócić do piekarki. Klawisz M otwiera plan miasta. Wybierz cel myszą lub strzałkami. Enter wskazuje drogę, X przenosi w wybrane miejsce, R wznawia prowadzenie do kolejnej rozmowy. WASD porusza postacią, Shift uruchamia bieg, E lub C zaczyna rozmowę. Na telefonie użyj przycisków na ekranie i lewego drążka. Spacer jest jednoosobowy. Po ponownym wejściu wybierz „Wznów spacer” lub rozpocznij od początku.

W wycinku PRG i BDOT10k znaleźliśmy 36 nazw ulic, placów i osiedli oraz 194 nazwane odcinki o łącznej długości ok. 18,86 km. [Wykaz celów](docs/ulice.csv) zawiera też pełne nazwy PRG, liczbę odcinków i długość przykładowego dojścia. Dane opisują współczesne miasto. Historyczny wygląd domów, drzew i przepraw jest interpretacją. Część bezimiennych dróg i ścieżek tworzy odrębne fragmenty. Plan służy wyłącznie do gry.

## List bez adresu · 0.7.0

Z menu można przetestować przejażdżkę w 1909 roku bez zmiany profilu. Po zakończeniu „Drugiego liścia” naciśnij **L** na rynku w 1909 roku albo wybierz **Więcej → W siodle**. W kampanii zapisywane są etapy zadania oraz jednorazowa wypłata 25 fenigów. Po przerwie wracasz do miejsca rozpoczęcia wyprawy. Ponownie wybierz jazdę, aby kontynuować zadanie od ostatniego doręczenia.

- W prowadzi stępem, Shift + W włącza kłus na wolnej drodze, A i D obracają klacz. Puść W, żeby wyhamować.
- X pozwala zsiąść i wsiąść. Podejdź do adresata i naciśnij E. V wyłącza kołysanie kamery, Esc wstrzymuje jazdę.
- Na telefonie lewy drążek steruje kierunkiem i tempem. Prawym kciukiem rozglądasz się dookoła.
- Jazda działa w trybie dla jednego gracza. Fabuła o chłopcu jest fikcyjna. Historycznym punktem wyjścia jest otwarcie kolei z Gryfowa 1 listopada 1884 roku.

## Wspólny rynek

Odrębny spacer gościnny z czatem dla wszystkich obecnych, spotkaniami przy napoju, pogodą i uprawą lnu. Bez rejestracji. Nie podawaj prywatnych danych. Postęp fabularny pozostaje na urządzeniu.

Enter otwiera czat. Klawisze 1, 2 i 3 zapraszają do spotkania, M wycisza rozmowy, Esc wraca do menu. Limit testowy wynosi 100 sesji. Krótka próba na VPS objęła 100 symulowanych klientów przez lokalne połączenie. Nie mierzyła płynności renderowania ani jakości sieci 100 graczy. Przez publiczne WSS sprawdzono dwie sesje. Otwarty test dotyczy rynku. Całe historyczne miasto jest w opracowaniu.

## Prawa

[Serwer i testy](serwer/) · [Licencja](LICENSE)

MIT obejmuje własny kod strony i serwera. Wszelkie prawa do własnych tekstów, oryginalnej gry, grafiki, scenariusza, kadrów i filmu pozostają zastrzeżone. Silnik i materiały innych autorów zachowują własne licencje.
