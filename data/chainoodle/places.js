// Chainoodle bank: Places. Weights = estimated % of casual players naming it in 30 s.
import { cq, derive } from './format.js';

const C = 'Places';

const EUROPE = `
  France=66; Spain=62; Italy=60; Germany=60; England=34|United Kingdom|UK|Britain|Great Britain; Portugal=32; Greece=34; Ireland=24|Republic of Ireland|Eire;
  Netherlands=22|Holland|The Netherlands; Belgium=22; Switzerland=22; Sweden=20; Norway=20; Poland=18; Austria=16; Denmark=16; Finland=14;
  Scotland=14; Wales=12; Russia=10; Iceland=10; Croatia=10; Czech Republic=8|Czechia; Hungary=8; Turkey=8; Romania=6; Ukraine=8; Bulgaria=5;
  Serbia=4; Slovakia=4; Slovenia=4; Luxembourg=5; Monaco=5; Malta=5; Cyprus=5; Albania=3; Bosnia and Herzegovina=3|Bosnia; Montenegro=3;
  North Macedonia=2|Macedonia; Kosovo=2; Moldova=2; Belarus=3; Lithuania=3; Latvia=3; Estonia=3; Andorra=2; San Marino=2; Liechtenstein=3;
  Vatican City=2|Vatican|Holy See; Northern Ireland=4; Georgia=1; Armenia=0.5; Azerbaijan=0.5; Kazakhstan=0.5; Faroe Islands=0.5; Isle of Man=0.5;
  Jersey=0.5; Guernsey=0.5; Gibraltar=0.5`;

const CAPITALS = `
  London=62; Paris=58; Rome=44; Madrid=42; Berlin=42; Washington, D.C.=26|Washington|Washington DC; Tokyo=26; Dublin=22; Amsterdam=20; Athens=18;
  Lisbon=16; Moscow=16; Beijing=16|Peking; Canberra=14; Ottawa=12; Brussels=14; Vienna=14; Edinburgh=12; Cardiff=10; Belfast=6; Oslo=10;
  Stockholm=10; Copenhagen=10; Helsinki=8; Reykjavik=6; Warsaw=8; Prague=8; Budapest=8; Bern=5|Berne; Kyiv=6|Kiev; Bucharest=4; Sofia=4; Belgrade=3;
  Zagreb=3; Ljubljana=2; Bratislava=2; Vilnius=2; Riga=2; Tallinn=2; Minsk=2; Chișinău=1|Chisinau; Tirana=1; Skopje=1; Podgorica=1; Sarajevo=2;
  Pristina=1; Valletta=2; Nicosia=2; Luxembourg=2|Luxembourg City; Monaco=2; Andorra la Vella=1; San Marino=1; Vaduz=1; Vatican City=1;
  Ankara=4; Cairo=10; Delhi=8|New Delhi; Bangkok=8; Seoul=6; Buenos Aires=6; Mexico City=6; Brasília=4|Brasilia; Lima=4; Santiago=4; Bogotá=3|Bogota;
  Caracas=3; Quito=2; La Paz=2|Sucre; Asunción=1|Asuncion; Montevideo=2; Havana=4; Kingston=3; Nassau=2; Port-au-Prince=1; Santo Domingo=1;
  Panama City=1; San José=1; Managua=1; Tegucigalpa=1; San Salvador=1; Guatemala City=1; Belmopan=0.5; Port of Spain=1; Bridgetown=1; Castries=0.5;
  Kingstown=0.5; St. George's=0.5; Basseterre=0.5; St. John's=0.5; Roseau=0.5; Paramaribo=0.5; Georgetown=1; Wellington=6; Suva=1; Port Moresby=1;
  Apia=0.5; Nukuʻalofa=0.5|Nukualofa; Honiara=0.5; Port Vila=0.5; Tarawa=0.5; Majuro=0.5; Palikir=0.5; Funafuti=0.5; Yaren=0.5; Ngerulmud=0.5;
  Nairobi=6; Pretoria=4|Cape Town|Bloemfontein; Abuja=3; Accra=3; Addis Ababa=3; Rabat=2; Algiers=2; Tunis=2; Tripoli=2; Khartoum=2; Kampala=2;
  Dodoma=1; Kigali=2; Kinshasa=2; Luanda=1; Lusaka=1; Harare=2; Gaborone=1; Windhoek=1; Maputo=1; Lilongwe=1; Antananarivo=1; Dakar=2; Bamako=1;
  Ouagadougou=1; Niamey=1; N'Djamena=1; Yaoundé=1|Yaounde; Libreville=1; Malabo=0.5; Brazzaville=1; Bangui=0.5; Juba=0.5; Asmara=0.5; Djibouti=1;
  Mogadishu=2; Freetown=1; Monrovia=1; Conakry=0.5; Bissau=0.5; Banjul=0.5; Nouakchott=0.5; Praia=0.5; Abidjan=1|Yamoussoukro; Lomé=0.5|Lome;
  Porto-Novo=0.5; Maseru=0.5; Mbabane=0.5|Lobamba; Port Louis=1; Victoria=1; Moroni=0.5; São Tomé=0.5; Gitega=0.5; Riyadh=3; Tehran=3; Baghdad=3;
  Damascus=2; Beirut=2; Amman=2; Jerusalem=3; Doha=2; Abu Dhabi=3; Kuwait City=1; Manama=1; Muscat=1; Sanaa=1; Kabul=2; Islamabad=2; Kathmandu=2;
  Thimphu=1; Dhaka=1; Colombo=1|Sri Jayawardenepura Kotte; Malé=1|Male; Naypyidaw=0.5|Rangoon|Yangon; Hanoi=2; Vientiane=1; Phnom Penh=1; Kuala Lumpur=3;
  Singapore=4; Jakarta=2; Manila=2; Dili=0.5; Bandar Seri Begawan=0.5; Ulaanbaatar=1|Ulan Bator; Pyongyang=2; Taipei=2; Astana=1; Tashkent=1; Bishkek=0.5;
  Dushanbe=0.5; Ashgabat=0.5; Baku=1; Tbilisi=1; Yerevan=1`;

const US_CITIES = `
  New York=66|New York City|NYC; Los Angeles=56|LA; Chicago=40; Miami=32; Las Vegas=30|Vegas; San Francisco=30; Boston=24; Washington, D.C.=20|Washington|DC;
  Seattle=20; Houston=18; Dallas=16; Orlando=14; New Orleans=14; Philadelphia=12; Atlanta=12; Detroit=10; Denver=10; Nashville=10; San Diego=10;
  Phoenix=8; Austin=8; Memphis=6; Portland=6; Pittsburgh=5; Baltimore=5; Cleveland=5; Minneapolis=5; St. Louis=5|Saint Louis; Honolulu=5;
  Salt Lake City=4; Kansas City=4; San Antonio=4; Sacramento=4; Charlotte=3; Indianapolis=3; Milwaukee=3; Cincinnati=3; Tampa=3; Anchorage=3;
  Buffalo=3; Albuquerque=2; Tucson=2; Oklahoma City=2; Jacksonville=2; Columbus=2; San Jose=2; Fort Worth=2; El Paso=2; Louisville=2; Raleigh=2;
  Richmond=2; Charleston=2; Savannah=2; Key West=2; Palm Springs=1; Beverly Hills=2; Hollywood=3; Malibu=1; Santa Monica=1; Long Beach=1; Oakland=2;
  Berkeley=1; Brooklyn=2; Manhattan=1; Queens=0.5; Newark=1; Jersey City=1; Atlantic City=2; Trenton=0.5; Hartford=1; Providence=1; Albany=1;
  Rochester=1; Syracuse=1; Burlington=0.5; Portland, Maine=0.5; Augusta=0.5; Concord=0.5; Montpelier=0.5; Dover=0.5; Annapolis=1; Norfolk=0.5;
  Virginia Beach=1; Arlington=0.5; Alexandria=0.5; Durham=0.5; Greensboro=0.5; Columbia=0.5; Augusta, Georgia=0.5; Birmingham=1; Montgomery=1;
  Mobile=0.5; Jackson=1; Little Rock=1; Baton Rouge=1; Shreveport=0.5; Tallahassee=1; Fort Lauderdale=1; St. Petersburg=0.5; Daytona Beach=1;
  Lexington=0.5; Knoxville=0.5; Chattanooga=0.5; Omaha=1; Lincoln=0.5; Des Moines=1; Madison=1; Green Bay=1; Chicago Heights=0.5; Springfield=1;
  Peoria=0.5; Toledo=0.5; Akron=0.5; Dayton=0.5; Grand Rapids=0.5; Lansing=0.5; Ann Arbor=0.5; Fargo=1; Sioux Falls=0.5; Bismarck=0.5;
  Billings=0.5; Boise=1; Cheyenne=0.5; Spokane=0.5; Tacoma=0.5; Eugene=0.5; Reno=1; Carson City=0.5; Santa Fe=1; Scottsdale=0.5; Mesa=0.5;
  Tulsa=1; Wichita=1; Topeka=0.5; Little Havana=0.5; Fresno=1; Bakersfield=0.5; Anaheim=1; Santa Barbara=1; Pasadena=1; Napa=0.5; Aspen=1;
  Boulder=0.5; Colorado Springs=1; Juneau=1; Fairbanks=0.5; Hilo=0.5; Galveston=0.5; Corpus Christi=0.5; Plano=0.5; Laredo=0.5; Lubbock=0.5;
  Amarillo=0.5; Roswell=1; Salem=0.5; Plymouth=0.5; Cambridge=0.5; Worcester=0.5; New Haven=1; Princeton=0.5; Hershey=0.5; Gettysburg=0.5;
  Harrisburg=0.5; Scranton=1; Allentown=0.5; Wilmington=0.5; Hoboken=0.5; Yonkers=0.5; White Plains=0.5; Niagara Falls=1;`;

const LANDMARKS = `
  Eiffel Tower=66; Big Ben=48|Elizabeth Tower; Statue of Liberty=46; Taj Mahal=36; Great Wall of China=36|Great Wall; Colosseum=28|Coliseum;
  Pyramids=34|Pyramids of Giza|Great Pyramid|Pyramid|Pyramids of Egypt; Stonehenge=26; Sydney Opera House=20|Opera House; Leaning Tower of Pisa=20|Tower of Pisa|Leaning Tower;
  Golden Gate Bridge=16; Tower Bridge=14; London Eye=16; Buckingham Palace=16; Christ the Redeemer=12; Machu Picchu=12; Mount Rushmore=10;
  Empire State Building=12; Burj Khalifa=10; Sagrada Família=8|Sagrada Familia; Arc de Triomphe=8; Louvre=6|Louvre Pyramid|Louvre Museum; Acropolis=6|Parthenon; Petra=4;
  Angkor Wat=4; Kremlin=4; Red Square=3; St Basil's Cathedral=3; Brandenburg Gate=4; Neuschwanstein Castle=3|Neuschwanstein; Notre-Dame=6|Notre Dame;
  Hollywood sign=6|Hollywood; Grand Canyon=8; Niagara Falls=8; Mount Everest=6|Everest; Uluru=4|Ayers Rock; Times Square=6; Edinburgh Castle=4;
  Windsor Castle=4; Tower of London=8; Westminster Abbey=4; St Paul's Cathedral=4; Trafalgar Square=3|Nelson's Column; Angel of the North=4;
  Blackpool Tower=4; Chichen Itza=3; Forbidden City=3; Alhambra=2; Hagia Sophia=2; Blue Mosque=2; Mont-Saint-Michel=2; Palace of Versailles=3|Versailles;
  Trevi Fountain=3; St Peter's Basilica=3|Vatican|St Peter's; Sistine Chapel=3; Pantheon=2; Rialto Bridge=1; Space Needle=2; CN Tower=2;
  Petronas Towers=2; Marina Bay Sands=1; The Shard=4|Shard; The Gherkin=3|Gherkin; Atomium=1; Little Mermaid=1; Manneken Pis=1; Matterhorn=1;
  Table Mountain=2; Victoria Falls=3; Easter Island statues=2|Moai|Easter Island; Sphinx=4|Great Sphinx; Abu Simbel=1; Golden Temple=1; Gateway of India=1;
  Mount Fuji=3; Tokyo Tower=1; Tokyo Skytree=1; Sugarloaf Mountain=1; Alcatraz=3; White House=6; Capitol=2|Capitol Building; Lincoln Memorial=2;
  Washington Monument=2; Gateway Arch=1; Hoover Dam=2; Las Vegas Strip=1; Brooklyn Bridge=3; Central Park=3; Sydney Harbour Bridge=3|Harbour Bridge;
  Bondi Beach=1; Great Barrier Reef=3; Giant's Causeway=3; Snowdon=1; Ben Nevis=1; Loch Ness=2; Hadrian's Wall=3; Blackpool Illuminations=0.5;
  Royal Albert Hall=1; Houses of Parliament=6|Palace of Westminster|Parliament; Downing Street=2|10 Downing Street; Wembley=2|Wembley Stadium;
  Cutty Sark=1; Clifton Suspension Bridge=1; Forth Bridge=1; Kelpies=1; Caernarfon Castle=1; Durham Cathedral=0.5; York Minster=1; Canterbury Cathedral=1;
  Roman Baths=1; Brighton Pier=1; Eden Project=1; Lake District=0.5; Disneyland=2|Disney World; Mount Kilimanjaro=1|Kilimanjaro;
  Chrysler Building=1; One World Trade Center=1|Freedom Tower; Flatiron Building=0.5; Rockefeller Center=1; Grand Central=1; Bourbon Street=0.5;
  Walk of Fame=1; Mount St Helens=0.5; Yellowstone=2|Old Faithful; Yosemite=1; Antelope Canyon=0.5; Lake Louise=0.5; Banff=0.5; Moraine Lake=0.5;
  Chateau Frontenac=0.5; Teotihuacan=0.5; Tikal=0.5; Iguazu Falls=1; Angel Falls=1; Galápagos=1; Christ of the Andes=0.5; Perito Moreno=0.5;
  Burj Al Arab=2; Sheikh Zayed Mosque=1; Dome of the Rock=1; Western Wall=1|Wailing Wall; Mecca=1|Kaaba; Persepolis=0.5; Valley of the Kings=1;
  Karnak=0.5; Luxor=1; Serengeti=0.5; Robben Island=0.5; Terracotta Army=3|Terracotta Warriors; Potala Palace=1;
  Bund=0.5; Oriental Pearl Tower=0.5; Summer Palace=0.5; Temple of Heaven=0.5; Shwedagon Pagoda=0.5; Borobudur=1; Ha Long Bay=1; Grand Palace=1;
  Wat Arun=0.5; Fushimi Inari=1; Kinkaku-ji=0.5|Golden Pavilion; Itsukushima=0.5; Himeji Castle=0.5; Hiroshima Peace Memorial=0.5; Gyeongbokgung=0.5;
  Lotus Temple=0.5; Qutub Minar=0.5; Hawa Mahal=0.5; Red Fort=0.5; Charles Bridge=1; Prague Castle=1; Schönbrunn=0.5; Hallstatt=0.5; Cologne Cathedral=1;
  Reichstag=1; Berlin Wall=2; Checkpoint Charlie=1; Duomo=1|Florence Cathedral; Ponte Vecchio=1; St Mark's Square=1|St Mark's Basilica|Piazza San Marco;
  Doge's Palace=0.5; Bridge of Sighs=0.5; Pompeii=2; Mount Vesuvius=1; Amalfi Coast=0.5; Spanish Steps=1; Park Güell=1; Plaza Mayor=0.5;
  Prado=0.5; Guggenheim=1; Belém Tower=0.5|Tower of Belém; Meteora=0.5; Santorini=1; Knossos=0.5; Delphi=0.5; Dubrovnik=0.5; Plitvice=0.5;
  Bran Castle=1|Dracula's Castle; Peterhof=0.5; Hermitage=1; Kiev Pechersk Lavra=0.5; Nyhavn=0.5; Tivoli=0.5; Vasa Museum=0.5;
  Blue Lagoon=1; Geysir=0.5; Cliffs of Moher=1; Blarney Stone=1|Blarney Castle; Guinness Storehouse=0.5; Moulin Rouge=1;
  Sacré-Cœur=1|Sacre Coeur; Champs-Élysées=1; Musée d'Orsay=0.5; Mont Blanc=0.5; Carcassonne=0.5; Pont du Gard=0.5; Lascaux=0.5; Château de Chambord=0.5`;

const MOUNTAINS = `
  Everest=84|Mount Everest; Ben Nevis=36; Kilimanjaro=34|Mount Kilimanjaro; K2=30; Snowdon=30|Yr Wyddfa; Mount Fuji=24|Fuji; Mont Blanc=20;
  Scafell Pike=12; Matterhorn=12; Etna=12|Mount Etna; Vesuvius=10|Mount Vesuvius; Olympus=6|Mount Olympus; Kangchenjunga=3; Annapurna=3; Denali=3|Mount McKinley;
  Aconcagua=2; Elbrus=2|Mount Elbrus; Table Mountain=4; Sinai=3|Mount Sinai; Ararat=2|Mount Ararat; Rainier=2|Mount Rainier; St Helens=4|Mount St Helens;
  Whitney=1|Mount Whitney; Eiger=3; Jungfrau=2; Mount Logan=1; Aoraki=1|Mount Cook; Kosciuszko=1|Mount Kosciuszko; Toubkal=0.5; Mount Rushmore=4;
  Sugarloaf Mountain=2; Helvellyn=3; Skiddaw=1; Pen y Fan=3; Cadair Idris=1|Cader Idris; Snaefell=0.5; Slieve Donard=1; Carrauntoohil=0.5;
  Ben Lomond=1; Ben Macdui=0.5; Ben Lawers=0.5; Kinder Scout=1; Pendle Hill=1; Arthur's Seat=2; Mount Kenya=2; Mount Elgon=0.5; Fitz Roy=0.5;
  Chimborazo=0.5; Cotopaxi=1; Popocatépetl=1|Popocatepetl; Mauna Kea=1; Mauna Loa=1; Kilauea=1; Krakatoa=2; Stromboli=1; Pinatubo=0.5; Lhotse=1;
  Makalu=0.5; Cho Oyu=0.5; Nanga Parbat=1; Dhaulagiri=0.5; Manaslu=0.5; Vinson=0.5|Mount Vinson; Puncak Jaya=0.5|Carstensz Pyramid; Zugspitze=1;
  Triglav=0.5; Musala=0.5; Teide=1|Mount Teide; Mulhacén=0.5; Aneto=0.5; Monte Rosa=0.5; Grossglockner=0.5; Mont Ventoux=1; Mount Hood=1; Pikes Peak=1;
  Mount Washington=0.5; Half Dome=1; El Capitan=1; Mount Tambora=0.5; Mount Kinabalu=0.5; Mount Ruapehu=0.5; Mount Taranaki=0.5; Mount Erebus=0.5;
  Mount Pelée=0.5; Nevis Peak=0.5; Great Gable=1; Scafell=0.5; Blencathra=0.5; Catbells=0.5; Coniston Old Man=0.5|Old Man of Coniston;
  Ingleborough=1; Whernside=0.5; Pen-y-ghent=0.5|Pen y Ghent; Cross Fell=0.5; Cheviot=0.5|The Cheviot; Yes Tor=0.5; High Willhays=0.5; Brown Willy=0.5;
  Malvern Hills=0.5; Wrekin=0.5|The Wrekin; Ben More=0.5; Cairn Gorm=0.5|Cairngorm; Schiehallion=0.5; Buachaille Etive Mor=0.5; Suilven=0.5; Ben Hope=0.5;
  Tryfan=0.5; Glyder Fawr=0.5; Crib Goch=0.5; Croagh Patrick=0.5; Mount Errigal=0.5|Errigal; Slemish=0.5; Mount Ida=0.5; Mount Athos=0.5; Parnassus=0.5;
  Mont Ventoux=0.5; Dent Blanche=0.5; Piz Bernina=0.5; Mount Titlis=0.5; Pilatus=0.5; Rigi=0.5; Säntis=0.5; Watzmann=0.5; Mount Hermon=0.5; Damavand=0.5;
  Mount Tai=0.5; Huangshan=0.5|Yellow Mountain; Emei Shan=0.5; Mount Kailash=0.5; Nanda Devi=0.5; Ama Dablam=1; Shishapangma=0.5; Gasherbrum=0.5;
  Broad Peak=0.5; Mount Meru=0.5; Rwenzori=0.5; Mount Cameroon=0.5; Drakensberg=0.5; Mount Shasta=0.5; Grand Teton=0.5; Longs Peak=0.5; Mount Robson=0.5`;

const RIVERS = `
  Thames=64|River Thames; Nile=60; Amazon=54; Mississippi=36; Danube=22; Seine=18; Rhine=14; Severn=16; Tyne=10; Mersey=10; Ganges=10|Ganga;
  Yangtze=10; Volga=6; Trent=8; Tees=6; Wear=4; Avon=8; Clyde=6; Tay=4; Forth=3; Dee=4; Spey=2; Tweed=4; Shannon=5; Liffey=4;
  Lagan=2; Bann=1; Ouse=6; Humber=4; Exe=2; Tamar=3; Dart=2; Wye=4; Usk=1; Taff=2; Medway=3; Cam=4; Isis=1; Aire=2; Calder=1; Don=3; Derwent=2;
  Ribble=2; Eden=2; Colorado=6; Hudson=6; Missouri=4; Ohio=2; Rio Grande=6; Columbia=1; Yukon=2; St Lawrence=2|Saint Lawrence;
  Mackenzie=1; Potomac=2; Delaware=1; Tennessee=1; Arkansas=1; Red River=0.5; Snake=1; Platte=0.5; Orinoco=2; Paraná=1|Parana; Río de la Plata=1|River Plate;
  Congo=4; Niger=3; Zambezi=4; Limpopo=2; Orange=1; Senegal=0.5; Euphrates=4; Tigris=4; Jordan=4; Indus=3; Brahmaputra=2; Mekong=4; Yellow River=4|Huang He;
  Irrawaddy=1; Chao Phraya=1; Amur=1; Lena=1; Ob=1; Yenisei=1; Ural=0.5; Dnieper=1; Dniester=0.5; Vistula=1; Oder=1; Elbe=2;
  Weser=0.5; Main=0.5; Moselle=1; Rhône=3|Rhone; Loire=4; Garonne=1; Dordogne=1; Somme=2; Marne=1; Meuse=1; Scheldt=0.5; Po=2; Tiber=4; Arno=2;
  Tagus=2|Tejo; Douro=2; Ebro=1; Guadalquivir=1; Minho=0.5; Darling=1; Murray=2; Waikato=0.5; Fraser=0.5; Sacramento=0.5;
  East River=0.5; Charles=1; Rubicon=1; Styx=1; Kwai=1|River Kwai; Yarra=1;
  Swan River=0.5; Okavango=1; Kafue=0.5; Ruvuma=0.5; Blue Nile=1; White Nile=1; Atbara=0.5; Shatt al-Arab=0.5; Sutlej=0.5; Yamuna=1; Godavari=0.5;
  Kaveri=0.5|Cauvery; Narmada=0.5; Salween=0.5; Pearl River=1; Han=0.5; Tumen=0.5; Kolyma=0.5; Pechora=0.5; Neva=1; Daugava=0.5; Neman=0.5; Drava=0.5;
  Sava=0.5; Inn=0.5; Isar=0.5; Neckar=0.5; Ruhr=0.5; Spree=1; Havel=0.5; Aare=0.5; Reuss=0.5; Boyne=1; Lee=1; Suir=0.5; Barrow=0.5;
  Nore=0.5; Foyle=1; Ness=1; Findhorn=0.5; Nith=0.5; Annan=0.5; Esk=1; Wharfe=1; Nidd=0.5; Swale=0.5; Ure=0.5; Lune=0.5; Kent=0.5; Irwell=0.5;
  Tame=0.5; Soar=0.5; Nene=1; Great Ouse=1; Welland=0.5; Witham=0.5; Waveney=0.5; Yare=0.5; Stour=1; Test=1; Itchen=1; Kennet=0.5; Cherwell=0.5;
  Windrush=0.5; Wandle=0.5; Lea=1; Fleet=0.5; Tyburn=0.5; Torridge=0.5; Taw=0.5; Fal=0.5; Fowey=0.5; Camel=0.5; Teme=0.5; Lugg=0.5; Towy=0.5|Tywi;
  Teifi=0.5; Conwy=0.5; Clwyd=0.5; Dovey=0.5|Dyfi; Rheidol=0.5; Neath=0.5; Ogmore=0.5; Rhymney=0.5; Ebbw=0.5; Monnow=0.5`;

export const places = (base) => [
  derive('cn-country', C, 'Name a country', base('open-countries'), {
    top: `France=60; United States=50|USA|America|US|United States of America; United Kingdom=30|UK|Britain|Great Britain; Spain=46; Italy=44;
      Germany=44; Australia=36; Canada=32; China=36; Japan=30; India=28; Brazil=26; Mexico=22; Russia=22; Ireland=16; Egypt=14; South Africa=12;
      Greece=12; Portugal=14; Netherlands=8|Holland; New Zealand=10; Belgium=8; Switzerland=8; Sweden=8; Norway=8; Argentina=8; Denmark=6;
      Poland=6; Turkey=6; Thailand=6; England=20; Scotland=10; Wales=8` }),
  cq('cn-europe', C, 'Name a country in Europe', EUROPE),
  derive('cn-asia', C, 'Name a country in Asia', base('geo-asia'), {
    top: `China=64; Japan=60; India=56; Thailand=34; Vietnam=26; South Korea=26|Korea; Indonesia=16; Pakistan=18; North Korea=14; Malaysia=14;
      Philippines=14; Singapore=14; Afghanistan=8; Iran=8; Iraq=8; Saudi Arabia=8; Nepal=8; Sri Lanka=8; Bangladesh=8; Mongolia=6; Cambodia=6;
      Israel=4; United Arab Emirates=6|UAE; Laos=3; Myanmar=3|Burma; Qatar=3; Syria=3; Kazakhstan=3; Taiwan=4; Hong Kong=3`,
    add: 'Russia=3; Turkey=3; Georgia=0.5; Armenia=0.5; Azerbaijan=0.5; Cyprus=0.5; Palestine=0.5; Macau=0.5|Macao; Timor-Leste=0.5|East Timor; Brunei=1' }),
  derive('cn-africa', C, 'Name a country in Africa', base('geo-africa'), {
    top: `Egypt=60; South Africa=52; Nigeria=40; Kenya=40; Morocco=30; Ethiopia=22; Ghana=22; Madagascar=14; Algeria=12; Tunisia=12; Libya=10;
      Uganda=10; Tanzania=10; Zimbabwe=10; Sudan=8; Somalia=8; Senegal=6; Cameroon=6; Angola=4; Zambia=6; Namibia=5; Botswana=5; Rwanda=6;
      Democratic Republic of the Congo=4|DRC|Congo|DR Congo; Mali=3; Mozambique=3; Malawi=3; Ivory Coast=3|Côte d'Ivoire|Cote d'Ivoire; Sierra Leone=3` }),
  cq('cn-capital', C, 'Name a capital city', CAPITALS),
  derive('cn-us-state', C, 'Name a US state', base('geo-us-states'), {
    top: `California=60; Texas=56; Florida=52; New York=46; Alaska=30; Hawaii=30; Washington=16; Nevada=16; Arizona=14; Colorado=12; Ohio=10;
      Georgia=10; Michigan=8; Illinois=8; Massachusetts=8; Louisiana=8; Oregon=6; Pennsylvania=6; Utah=6; Tennessee=6; Kentucky=5; Montana=4;
      Virginia=5; New Jersey=5; North Carolina=4; Alabama=4; Mississippi=4; Kansas=4; South Carolina=3; Missouri=3` }),
  derive('cn-uk-place', C, 'Name a UK town or city', base('open-ukplaces'), {
    top: `London=70; Manchester=50; Birmingham=44; Liverpool=40; Edinburgh=32; Leeds=28; Glasgow=28; Cardiff=24; Bristol=20; Belfast=16;
      Newcastle=18|Newcastle upon Tyne; Sheffield=14; Nottingham=12; Oxford=12; Cambridge=12; Brighton=10; York=10; Leicester=8; Bath=6;
      Southampton=6; Portsmouth=6; Plymouth=5; Norwich=5; Exeter=4; Aberdeen=4; Swansea=4; Coventry=4; Middlesbrough=4; Hull=4; Blackpool=4` }),
  cq('cn-us-city', C, 'Name an American city', US_CITIES),
  cq('cn-landmark', C, 'Name a famous landmark', LANDMARKS),
  cq('cn-mountain', C, 'Name a mountain', MOUNTAINS, { pre: ['Mount'] }),
  cq('cn-river', C, 'Name a river', RIVERS, { pre: ['River'], suf: ['River'] }),
];
