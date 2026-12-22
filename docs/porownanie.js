'use strict';
const byId=id=>document.getElementById(id);
const article=n=>'https://mirsk.eu/co-bylo-a-nie-jest-'+n+'/';
const market='https://mirsk.eu/rynek/';
const kolej='https://mirsk.eu/jak-to-w-mirsku-z-kolejami-bywalo/';
const previous={folder:'mirsk83',from:'0.8.2',to:'0.8.3'};
const current={folder:'mirsk84',from:'0.8.3',to:'0.8.4'};
const shots=[
 ['zachod','Rynek zachodni','Zachodnia pierzeja','Od lewej poszukaj wąskiego domu ze schodkowym szczytem. Za nim jest kamienica z bramą po prawej i szerszy zajazd z przejazdem po lewej.','Opis jednej karty mówi o wschodzie. Podpis „Westseite” na drugiej oraz kolejność zajazdu i hotelu przemawiają za zachodem. Tak ustawiliśmy je w modelu.',['Karta z opisem',article(19)],['Westseite',article(22)]],
 ['dworzec','Dworzec','Od strony placu Dworcowego','Wysunięta ceglana część środkowa ma trójkątne zwieńczenie nad drzwiami i trzy łukowe okna powyżej. Po bokach zmienia się wysokość dachu.','Przyjmujemy wygląd po 1906 roku. Data wykonania fotografii pozostaje niepewna. Proporcje pomagają ustalić współczesne obrysy i pomiary wysokości.',['Dawny dworzec',article(7)],['Dzieje kolei',kolej]],
 ['szczyty','Rynek wschodni','Attyki i dachy po wschodniej stronie','Szukaj przejścia od domów ze szczytami do wyższych gzymsów i attyk. W głębi okien widać cienie ościeży.','Wykorzystany widok może pochodzić z okolic 1918 roku. Nie przenosimy wszystkich jego elementów do 1909 roku. Rozstaw sklepowych witryn oraz kolory są robocze.',['Późniejszy widok',article(21)],['Rynek',market]],
 ['koscielna','Kościelna','Nad Górką Młyńską','Znad dachu domu przy ulicy wyłania się ośmioboczna wieża. Za nią widać wysokie okna kościoła.','Do kształtu ze starego widoku dopasowaliśmy współczesną wysokość wierzchołka względem terenu. Nie znamy daty wykonania zdjęcia.',['Górka Młyńska',article(24)]],
 ['betleja','Betleja','Dawny kościół ewangelicki','Obejrzyj zwieńczenie wieży, łuk portalu i rytm wysokich okien wzdłuż nawy.','Dzisiejsza ruina pozwala umiejscowić wieżę. Kształt nieistniejącej nawy i pełna wysokość dawnego hełmu pozostają hipotezą.',['Wieże nad rynkiem',article(22)],['Widok od rynku',market]],
 ['hotel','Hotel','Pod Czarnym Orłem','Dawny hotel można odnaleźć po czterech osiach okien, szerokim parterze i orle w szczycie.','Orientację podpowiadają nazwy dwóch lokali widoczne na pełnej pocztówce. Dzisiejszy numer 15 pomaga wskazać miejsce. Kolor tynku i krój liter są interpretacją.',['Pełna karta','https://mirsk.eu/wp-content/uploads/2018/10/rynek_zachod5.jpg'],['Opis rynku',market]],
 ['peron','Peron','Od strony torów','Po drugiej stronie gmachu spójrz na dawną nazwę miasta, ceglane podziały ścian i linię toru.','Model zawiera fragment jednego toru na podstawie współczesnej osi. Układ rozjazdów i wyposażenie dawnego peronu wymagają osobnego opracowania.',['Widok z torów','https://mirsk.eu/wp-content/uploads/2015/08/mirsk_stacja.jpg'],['Kolej w Mirsku',kolej]],
 ['laka','Góry Izerskie','Z południowego skraju miasta','Porównaj zasięg widocznej zabudowy, linię lasów i odległe grzbiety. Ten sam profil pogody wpływa na światło w dolinie i na zboczach.','Wysokości pochodzą ze współczesnych danych terenowych. Położenie pojedynczych drzew i wygląd dawnych pól są umowne. Późniejsza panorama pochodzi z innego punktu.',['Okolice Mroczkowic',article(13)],['Źródła danych','materialy.html']],
 ['browar','Browar','Dawny browar przy Zdrojowej','Spójrz na trzy pionowe rzędy okien i wejście po lewej. Na dwóch poziomach fasady pojawiły się szyldy browaru.','Karta 22 nie ma pewnej daty. Adres Zdrojowa 9 przyjęliśmy za opisem lokalnego autora. Kolory, liternictwo i układ okien w bocznej ścianie są przybliżone.',['Karta 22 · Browar',article(5)],['Widok dawnej ulicy',article(20)]],
 ['gerbergasse','Młynówka','Kościuszki, dawna Gerbergasse','Spójrz ponad płot na cztery niewielkie okna pod szczytem domu nr 9. Przy brzegu Młynówki biegną słupki z niską poręczą. W głębi ulicy widać wieżę ratusza.','Na karcie 01 widać otwarte koryto. Szerokość kanału, kładka i sklepione przepusty są hipotezą. Widok po zakryciu kanału pomaga rozpoznać domy.',['Karta 01 · Dawna ulica',article(6)],['Po zakryciu kanału',article(19)]],
 ['burg','Głowackiego','Od mostu w stronę rynku','Znajdź bramę w zaokrąglonym narożniku. Przesuń linię wzdłuż gzymsów i zobacz, jak ściana skręca razem z ulicą.','Zestawiliśmy widok Burgstraße na karcie 10 ze współczesnym obrysem domu przy Głowackiego 21 i 23. Dzisiejsze numery pomagają w orientacji. Historyczne podziały parcel i wykończenie bramy wymagają potwierdzenia.',['Karta 10 · Burgstraße',article(15)],['Widok od mostu','https://mirsk.eu/wp-content/uploads/2020/07/prom1.jpg']],
 ['fontanna','Fontanna','Przy promenadzie nad Kwisą','Zajrzyj do ogrodu przy moście. Niska obręcz fontanny i słupki wyznaczają początek promenady. Za nimi rozpoznasz łuk narożnej kamienicy.','Na karcie 09 widać okrągłą misę i niskie wygrodzenie. Nie wiemy, czy fontanna stała tu już w 1909 roku. Jej dokładne położenie, wielkość i wygląd strumienia wody pozostają przypuszczeniem.',['Karta 09 · Promenada',article(15)],['Widok fontanny','https://mirsk.eu/wp-content/uploads/2020/07/prom2.jpg']]
];
const revised={folder:'mirsk85',from:'Bez korekty',to:'Po korekcie'};
const streets=[
 [
  "prosta",
  "Prosta",
  "Prosta w stronę zachodniej pierzei",
  "Zacznij od górnej krawędzi domu po prawej. Zamiast kilku kolejnych szczytów widzisz teraz ciąg okapów. Spójrz na linię cienia przy drzwiach.",
  "Dachy dopasowano do współczesnych danych wysokościowych i obrysów. Okna, drzwi i wykończenie są interpretacją. Widok tego miejsca na przełomie wieków pozostaje do weryfikacji.",
  [
   "O pomiarach",
   "materialy.html#domy"
  ],
  [
   "Geoportal",
   "https://www.geoportal.gov.pl/"
  ]
 ],
 [
  "betleja",
  "Betleja",
  "Betleja w stronę wieży",
  "Na pierwszej elewacji po prawej porównaj parapety i obramienia. W głębi widać, jak zmienia się wysokość kolejnych dachów.",
  "Dachy dopasowano do współczesnych danych wysokościowych i obrysów. Okna, drzwi i wykończenie są interpretacją. Widok tego miejsca na przełomie wieków pozostaje do weryfikacji.",
  [
   "O pomiarach",
   "materialy.html#domy"
  ],
  [
   "Geoportal",
   "https://www.geoportal.gov.pl/"
  ]
 ],
 [
  "glowackiego",
  "Przy Głowackiego",
  "Głowackiego przy wylocie ulicy",
  "Przesuń linię wzdłuż podziałów między piętrami po lewej. Sprawdź, gdzie gzyms kończy się przy sąsiedniej fasadzie.",
  "Dachy dopasowano do współczesnych danych wysokościowych i obrysów. Okna, drzwi i wykończenie są interpretacją. Widok tego miejsca na przełomie wieków pozostaje do weryfikacji.",
  [
   "O pomiarach",
   "materialy.html#domy"
  ],
  [
   "Geoportal",
   "https://www.geoportal.gov.pl/"
  ]
 ],
 [
  "mickiewicza",
  "Mickiewicza",
  "Mickiewicza w świetle z boku",
  "Przyjrzyj się cieniom przy oknach i pionowym podziałom ścian. Punktem odniesienia jest oś ulicy w głębi.",
  "Dachy dopasowano do współczesnych danych wysokościowych i obrysów. Okna, drzwi i wykończenie są interpretacją. Widok tego miejsca na przełomie wieków pozostaje do weryfikacji.",
  [
   "O pomiarach",
   "materialy.html#domy"
  ],
  [
   "Geoportal",
   "https://www.geoportal.gov.pl/"
  ]
 ],
 [
  "prosta14",
  "Prosta z bliska",
  "Prosta, widok przy numerze 14",
  "Na niskim domu po lewej poszukaj różnicy wysokości okapu, obramień okien i wejścia od strony bruku.",
  "Dachy dopasowano do współczesnych danych wysokościowych i obrysów. Okna, drzwi i wykończenie są interpretacją. Widok tego miejsca na przełomie wieków pozostaje do weryfikacji.",
  [
   "O pomiarach",
   "materialy.html#domy"
  ],
  [
   "Geoportal",
   "https://www.geoportal.gov.pl/"
  ]
 ]
];
shots.push(...streets);
const embeddedPhotos=null;
const photo=file=>embeddedPhotos?embeddedPhotos[file]:'media/'+file+'.webp';
function shift(value){
 byId('slide').value=value;
 byId('view').style.setProperty('--pos',value+'%');
 byId('slide').setAttribute('aria-valuetext',value+'% poprzedniej wersji');
 byId('view').querySelector('.tag').hidden=+value<17;
 byId('view').querySelector('.r').hidden=+value>83;
}
function show(index){
 const [id,short,title,note,scope,...links]=shots[index];
 [...byId('choices').children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
 const {folder,from,to}=index<8?previous:index<12?current:revised;
 byId('from').textContent=from;
 byId('to').textContent=to;
 byId('before').src=photo(folder+'/'+id+'-a');
 byId('after').src=photo(folder+'/'+id+'-b');
 byId('before').alt=title+' w wersji '+from;
 byId('after').alt=title+' w wersji '+to;
 byId('counter').textContent='Widok '+String(index+1).padStart(2,'0')+' / '+shots.length+' · '+from+' → '+to;
 byId('name').textContent=title;
 byId('note').textContent=note;
 byId('scope').textContent=scope;
 byId('links').replaceChildren(...links.map(([name,url])=>{
  const a=document.createElement('a');
  a.textContent=name+' ↗';a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
 }));
 shift(42);
}
shots.forEach((s,i)=>{
 const b=document.createElement('button');b.textContent=s[1];b.onclick=()=>show(i);byId('choices').append(b);
});
byId('slide').oninput=e=>shift(e.target.value);
byId('old').onclick=()=>shift(100);
byId('new').onclick=()=>shift(0);
byId('half').onclick=()=>shift(50);
byId('pan').src=photo('mirsk83/panorama');
show(shots.findIndex(shot=>shot[0]==='prosta'));
const houses=[
 [
  "pl. Wolności 8",
  "zachód",
  -39.84,
  26.66,
  10.07,
  -1.341468,
  4,
  "Narożnik u wylotu ulicy. Izba tkacka i sklep to wątek fabularny."
 ],
 [
  "pl. Wolności 9",
  "zachód",
  -38.13,
  19.76,
  4.16,
  -1.293157,
  2,
  "Wąski dom ze schodkowym szczytem. Dwa okna na piętrze i pojedyncze wyżej."
 ],
 [
  "pl. Wolności 10",
  "zachód",
  -36.62,
  14.46,
  6.87,
  -1.291896,
  3,
  "Trzy osie i brama cukierni z prawej. Nazwisko na szyldzie zależy od daty karty."
 ],
 [
  "pl. Wolności 11",
  "zachód",
  -34.12,
  5.7,
  11.35,
  -1.295038,
  5,
  "Trzy środkowe okna drugiego piętra nad pięcioma oknami niżej. Szeroki wjazd po lewej."
 ],
 [
  "pl. Wolności 12",
  "zachód",
  -31.15,
  -4.7,
  10.29,
  -1.289024,
  5,
  "Pięć osi, nad nimi dwa okna pod wyniesionym szczytem."
 ],
 [
  "pl. Wolności 13",
  "zachód",
  -28.33,
  -14.04,
  9.23,
  -1.264809,
  4,
  "Cztery osie, pilastry i trójkątny fronton z małym otworem."
 ],
 [
  "pl. Wolności 14",
  "zachód",
  -25.48,
  -23.53,
  10.59,
  -1.291459,
  5,
  "Pięć okien i trzy nad nimi. Okap przed szczytem hotelu."
 ],
 [
  "pl. Wolności 15",
  "zachód",
  -22.53,
  -33.91,
  11.0,
  -1.296492,
  4,
  "Dawny hotel Pod Czarnym Orłem. Małe okno, brama i szerokie okno sali. Cztery osie na piętrach i orzeł pod oknem szczytu."
 ],
 [
  "pl. Wolności 16",
  "zachód",
  -20.07,
  -42.73,
  7.31,
  -1.302265,
  3,
  "Trzy osie na piętrze, wyżej dwa okna i mały otwór pod kalenicą."
 ],
 [
  "pl. Wolności 17",
  "zachód",
  -18.4,
  -49.03,
  5.72,
  -1.321575,
  3,
  "Niska ścianka szczytowa nad zwartą elewacją."
 ],
 [
  "pl. Wolności 18",
  "zachód",
  -16.29,
  -55.77,
  8.43,
  -1.232162,
  3,
  "Szeroki dach narożnika i skromne obramienia."
 ],
 [
  "pl. Wolności 19",
  "północ",
  -7.36,
  -61.66,
  10.97,
  0.362397,
  4,
  "Na widoku północnym po lewej widać dwie lukarny."
 ],
 [
  "pl. Wolności 20",
  "północ",
  2.42,
  -58.24,
  9.75,
  0.306188,
  5,
  "Rytm pięciu osi i trzy lukarny w dolnej połaci dachu."
 ],
 [
  "pl. Wolności 21",
  "północ",
  11.79,
  -54.95,
  10.11,
  0.369304,
  5,
  "Podłużna witryna, z prawej wejście. Dwa piętra nad sklepem."
 ],
 [
  "pl. Wolności 22",
  "północ",
  19.55,
  -52.02,
  6.48,
  0.348112,
  3,
  "Wąska elewacja z jedną lukarną."
 ],
 [
  "ul. Betleja 1",
  "północ",
  26.87,
  -49.52,
  8.99,
  0.314364,
  4,
  "Narożnik wylotu ul. Betleja. Adres spoza placu."
 ],
 [
  "narożnik północny",
  "północ",
  46.6,
  -52.12,
  11.21,
  0.067874,
  3,
  "Zachodni skraj krótkiego odcinka przy wylocie ulicy."
 ],
 [
  "pl. Wolności 23",
  "północ",
  54.28,
  -51.3,
  4.27,
  0.205204,
  2,
  "Niski współczesny obrys. Wcześniejsza wysokość jest hipotezą."
 ],
 [
  "pl. Wolności 24",
  "północ",
  61.98,
  -50.36,
  11.28,
  0.09058,
  4,
  "Wysoki narożnik przy wschodnim wylocie rynku."
 ],
 [
  "wylot wschodni",
  "wschód",
  67.34,
  -33.5,
  9.67,
  1.527345,
  3,
  "Budynek na skraju ulicy. Brak przypisania numeru placu."
 ],
 [
  "pl. Wolności 25",
  "wschód",
  63.21,
  -25.44,
  7.92,
  1.807778,
  4,
  "Róg przy wylocie ulicy. Osie i dach są hipotezą."
 ],
 [
  "pl. Wolności 26",
  "wschód",
  61.59,
  -18.73,
  5.9,
  1.807778,
  2,
  "Wąska fasada piekarni z dwoma oknami. Przypisanie numeru niepewne."
 ],
 [
  "pl. Wolności 27",
  "wschód",
  60.17,
  -12.84,
  6.2,
  1.807778,
  3,
  "Trzy osie na wspólnym współczesnym obrysie."
 ],
 [
  "pl. Wolności 28",
  "wschód",
  58.71,
  -6.79,
  6.26,
  1.807778,
  3,
  "Trzy okna pod szczytem dwuspadowego dachu."
 ],
 [
  "pl. Wolności 29",
  "wschód",
  57.21,
  -0.6,
  6.48,
  1.807778,
  3,
  "Południowy kraniec dzisiejszego wspólnego obrysu."
 ],
 [
  "pl. Wolności 30",
  "wschód",
  55.73,
  5.46,
  6.0,
  1.813348,
  3,
  "Szczyt nad wąskim parterem handlowym."
 ],
 [
  "pl. Wolności 31",
  "wschód",
  53.61,
  12.98,
  9.64,
  1.864339,
  4,
  "Podwyższony gzyms. Rozmieszczenie według późniejszego ujęcia."
 ],
 [
  "pl. Wolności 32",
  "wschód",
  51.0,
  21.56,
  8.29,
  1.870803,
  4,
  "Wysoka attyka z okienkami nad dwoma piętrami."
 ],
 [
  "pl. Wolności 33",
  "wschód",
  48.61,
  29.48,
  8.25,
  1.857258,
  3,
  "Połowa pary domów z wysokimi połaciami od strony placu."
 ],
 [
  "pl. Wolności 34",
  "wschód",
  46.4,
  37.06,
  7.55,
  1.849824,
  3,
  "Trzy osie pod wysoką połacią. Szyld jest hipotezą."
 ],
 [
  "ul. Kościuszki 1",
  "wschód",
  44.22,
  44.68,
  8.3,
  1.849096,
  3,
  "Szczyt narożnika przy Kościuszki."
 ],
 [
  "pl. Wolności 36",
  "południe",
  40.04,
  57.4,
  8.61,
  -2.904262,
  3,
  "Skraj narożny krótkiej pierzei przy ul. Kościuszki."
 ],
 [
  "pl. Wolności 35",
  "południe",
  31.25,
  55.27,
  9.47,
  -2.904262,
  3,
  "Druga część wspólnego obrysu. Kolejność numerów wynika z punktów PRG."
 ],
 [
  "pl. Wolności 37",
  "południe",
  23.38,
  53.36,
  6.72,
  -2.902749,
  3,
  "Wąski odcinek przy granicy dwóch obrysów."
 ],
 [
  "pl. Wolności 38",
  "południe",
  15.55,
  51.37,
  9.46,
  -2.885076,
  3,
  "Trzy osie i okna w załamanej połaci."
 ],
 [
  "pl. Wolności 1",
  "południe",
  2.54,
  49.42,
  7.32,
  -2.863481,
  3,
  "Zabudowa po zachodniej stronie wylotu ulicy."
 ],
 [
  "pl. Wolności 2",
  "południe",
  -5.21,
  47.78,
  8.57,
  -2.991606,
  4,
  "Wąska attyka i gzyms przełamują rytm szczytów."
 ],
 [
  "pl. Wolności 3",
  "południe",
  -12.66,
  46.36,
  6.62,
  -2.90211,
  3,
  "Dzisiejszy niski obrys nie wyznacza wysokości dawnej fasady."
 ],
 [
  "pl. Wolności 4",
  "południe",
  -19.28,
  44.73,
  7.01,
  -2.900033,
  3,
  "Wspólny obrys z numerem 7. Podział na domy jest hipotezą."
 ],
 [
  "podział roboczy 5",
  "południe",
  -25.15,
  43.29,
  5.09,
  -2.900033,
  2,
  "Hipotetyczny podział pierzei. Brak punktu PRG z numerem 5."
 ],
 [
  "podział roboczy 6",
  "południe",
  -30.09,
  42.07,
  5.09,
  -2.900033,
  3,
  "Hipotetyczny podział pierzei. Brak punktu PRG z numerem 6."
 ],
 [
  "pl. Wolności 7",
  "południe",
  -35.93,
  40.63,
  6.94,
  -2.900033,
  3,
  "Południowo-zachodni skraj rynku przy przerwie w zabudowie."
 ]
];
const options=byId('house');
const plan=byId('plan');
function svg(tag,attrs){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
 Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));plan.append(el);return el;
}
function choose(index){
 options.value=index;
 const [address,side,x,y,w,a,n,feature]=houses[index];
 byId('address').textContent=address+' · '+side;
 byId('feature').textContent=feature;
 byId('measure').textContent='Szerokość frontu w grze ok. '+w.toLocaleString('pl-PL',{maximumFractionDigits:1})+' m. Liczba osi w modelu wynosi '+n+'.';
 plan.replaceChildren();
 svg('text',{x:10,y:-5,fill:'#cfd8c9','text-anchor':'middle','font-size':5,'letter-spacing':1}).textContent='RYNEK';
 svg('text',{x:-46,y:-63,fill:'#edc47f','font-size':6}).textContent='↑ N';
 houses.forEach(([label,,cx,cy,width,angle],i)=>{
  const el=svg('rect',{x:-width/2+.24,y:-2.8,width:width-.48,height:5.6,rx:.5,transform:'translate('+cx+' '+cy+') rotate('+(angle*180/Math.PI)+')',fill:i===index?'#ffcd79':'#74978b'});
  el.style.cursor='pointer';el.onclick=()=>choose(i);
 });
 svg('circle',{cx:x,cy:y,r:6,fill:'none',stroke:'#ffcd79','stroke-width':.85,'pointer-events':'none'});
}
houses.forEach((row,i)=>options.add(new Option(row[0],i)));
options.onchange=()=>choose(+options.value);
choose(1);
