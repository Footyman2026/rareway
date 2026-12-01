// Chainoodle bank: Food & Drink. Weights = estimated % of casual players naming it in 30 s.
import { cq, derive } from './format.js';

const C = 'Food & Drink';

export const food = (base) => [
  cq('cn-fruit', C, 'Name a fruit', `
    Apple=72; Banana=66; Orange=56; Strawberry=46; Grape=36; Pear=34; Pineapple=30; Mango=30; Watermelon=26;
    Cherry=25; Kiwi=22|Kiwi fruit|Kiwifruit; Lemon=20; Peach=20; Plum=15; Raspberry=15; Blueberry=16; Melon=15; Lime=11;
    Blackberry=9; Apricot=8; Coconut=8; Grapefruit=8; Pomegranate=7; Papaya=6|Pawpaw; Nectarine=6; Tomato=4; Avocado=5;
    Passion fruit=5; Fig=4; Date=3; Lychee=4|Litchi; Clementine=5; Satsuma=5; Tangerine=5; Mandarin=4; Cantaloupe=3;
    Honeydew melon=3|Honeydew; Cranberry=4; Gooseberry=3; Blackcurrant=4; Redcurrant=2; Rhubarb=3; Dragon fruit=4|Pitaya;
    Star fruit=3|Carambola; Guava=3; Persimmon=2|Sharon fruit; Kumquat=2; Quince=1.5; Damson=1.5; Greengage=1; Elderberry=1.5;
    Mulberry=1.5; Olive=1.5; Jackfruit=2; Durian=2; Plantain=2; Physalis=1.5|Cape gooseberry; Boysenberry=1; Loganberry=1;
    Prune=1.5; Raisin=2; Sultana=1.5; Currant=1.5; Cloudberry=1; Ugli fruit=1; Blood orange=2; Pomelo=1.5; Yuzu=1.5;
    Rambutan=1.5; Mangosteen=1.5; Bilberry=1; Huckleberry=1.5; Sloe=1; Crab apple=1; Lingonberry=1 //
    Tayberry; Jostaberry; Salak|Snake fruit; Longan; Feijoa; Medlar; Tamarind; Breadfruit; Ackee; Soursop; Custard apple;
    Cherimoya; Loquat; Kiwano|Horned melon; Acai|Açaí berry; Goji berry; Sapodilla; Marionberry; Rowan berry; Bergamot;
    Citron; Calamansi; Jabuticaba; Pawpaw (American); Prickly pear; Cactus pear; Galia melon; Charentais melon; Victoria plum;
    Bramley apple; Granny Smith; Pink Lady; Gala apple; Braeburn; Cox|Cox's Orange Pippin; Golden Delicious; Conference pear;
    Morello cherry; Mirabelle; Clementine orange; Seville orange; Valencia orange; Navel orange; Key lime; Finger lime`,
  { reject: 'Potato;Carrot;Cucumber;Broccoli;Onion;Lettuce' }),

  cq('cn-vegetable', C, 'Name a vegetable', `
    Carrot=66; Potato=55; Broccoli=50; Peas=38|Pea; Cabbage=30; Cauliflower=30; Onion=30; Sweetcorn=22|Corn|Maize|Corn on the cob;
    Lettuce=25; Cucumber=22; Tomato=18; Spinach=20; Pepper=18|Bell pepper|Capsicum|Sweet pepper; Mushroom=16; Leek=14;
    Parsnip=14; Sprouts=14|Brussels sprout|Brussels sprouts|Sprout; Courgette=12|Zucchini; Aubergine=12|Eggplant; Celery=12;
    Green beans=12|Green bean|French beans|String beans; Sweet potato=12; Turnip=10; Swede=8|Rutabaga; Beetroot=9|Beet;
    Garlic=9; Asparagus=9; Kale=8; Radish=6; Pumpkin=6; Butternut squash=5|Squash; Artichoke=5; Runner beans=5|Runner bean;
    Celeriac=2; Fennel=3; Spring onion=5|Scallion|Green onion; Shallot=3; Okra=3|Lady's fingers; Pak choi=3|Bok choy;
    Chilli=4|Chili|Chilli pepper; Watercress=2; Rocket=3|Arugula; Kohlrabi=1.5; Chard=2|Swiss chard; Mangetout=3|Snow peas;
    Sugar snap peas=2|Sugar snap; Broad beans=3|Fava beans|Broad bean; Edamame=1.5; Yam=2; Cassava=1.5; Taro=1;
    Jerusalem artichoke=1; Endive=1.5|Chicory; Radicchio=1; Beansprouts=2|Bean sprouts; Marrow=2; Gherkin=2; Olive=1;
    Avocado=3; Lentils=1.5; Chickpeas=1.5; Kidney beans=1.5; Baked beans=1.5; Horseradish=1; Ginger=1.5; Plantain=1.5;
    Romanesco=1; Samphire=1; Purple sprouting broccoli=1; Tenderstem broccoli=1; Iceberg lettuce=2; Cos lettuce=1|Romaine;
    Red cabbage=2; Savoy cabbage=1; Cherry tomato=2; Sweet potato fries=0.5 //
    Salsify; Parsley root; Daikon|Mooli; Bamboo shoots; Water chestnut; Lotus root; Jicama; Collard greens; Mustard greens;
    Spring greens; Pea shoots; Microgreens; Courgette flower; Cavolo nero; Gourd; Bitter melon|Karela; Tomatillo; Butter beans;
    Haricot beans; Black-eyed peas; Mung beans; Soya beans; Sorrel; Dandelion greens; Nettles; Sea beet; Chayote; Cardoon;
    Fiddlehead fern; Jalapeño; Scotch bonnet; Habanero; Kale sprouts|Kalettes; Garden peas; Petits pois; New potatoes`,
  { reject: 'Apple;Banana;Orange;Strawberry' }),

  cq('cn-pizza-topping', C, 'Name a pizza topping', `
    Pepperoni=62; Cheese=40|Mozzarella; Ham=42; Pineapple=36; Mushroom=38|Mushrooms; Onion=24|Onions|Red onion;
    Pepper=22|Peppers|Green pepper|Bell pepper; Olives=24|Olive|Black olives|Green olives; Chicken=22; Sweetcorn=16|Corn;
    Sausage=14; Tomato=16|Tomatoes|Tomato sauce; Jalapeños=14|Jalapeño|Jalapenos; Bacon=14; Anchovies=14|Anchovy;
    Beef=8|Minced beef|Ground beef; Spinach=8; Chilli=8|Chillies|Chili flakes; Tuna=8; Salami=9; Chorizo=8; Basil=6;
    Meatballs=4; Barbecue chicken=4|BBQ chicken|BBQ sauce; Prawns=4|Shrimp; Egg=4; Rocket=4|Arugula; Garlic=5;
    Parma ham=4|Prosciutto; Feta=3; Goat's cheese=3; Pesto=3; Artichoke=3|Artichokes; Kebab meat=3|Doner meat; Nduja=3;
    Parmesan=3; Cheddar=2; Sun-dried tomatoes=3; Capers=2; Courgette=2; Aubergine=2; Spicy beef=2; Pulled pork=2;
    Ricotta=2; Gorgonzola=2|Blue cheese; Oregano=3; Truffle=1.5; Burrata=1.5; Hot honey=2; Salmon=1.5; Mussels=1.5;
    Seafood=2; Clams=1; Pepperoncini=1; Red pepper=2; Cherry tomatoes=2; Buffalo mozzarella=2; Smoked cheese=1;
    Halloumi=1.5; Paneer=1.5; Tikka chicken=1.5; Ground pork=1; Pastrami=1; Turkey=1; Steak=1.5; Lamb=1; Chips=1;
    Potato=1; Broccoli=1; Sweet potato=1; Butternut squash=1; Avocado=1; Pear=1; Fig=1; Walnuts=1; Caramelised onion=1.5;
    Roasted peppers=1.5; Garlic butter=1; Hot sauce=1; Sriracha=1; Mayo=1|Mayonnaise; Ketchup=1; Vegan cheese=1;
    Plant-based pepperoni=0.5 //
    Speck; Pancetta; Guanciale; Mortadella; Soppressata; Coppa; Taleggio; Fontina; Provolone; Pecorino; Stracciatella; Fior di latte;
    Smoked salmon; Squid; Calamari; Octopus; Crab; Lobster; Rosemary; Thyme; Chives; Spring onion; Leek; Asparagus; Kale; Egg yolk;
    Mascarpone; Brie; Camembert; Raclette; Tofu; Tempeh; Jackfruit; Jerk chicken; Pineapple chunks; Banana; Peanuts; Pistachio pesto`),

  cq('cn-chocolate-bar', C, 'Name a chocolate bar', `
    Mars=52|Mars bar; Snickers=50; Twix=46; KitKat=48|Kit Kat; Dairy Milk=42|Cadbury Dairy Milk|Cadbury; Galaxy=30;
    Bounty=26; Crunchie=24; Twirl=20; Wispa=20; Flake=18; Toblerone=20; Double Decker=14; Boost=12; Milky Way=16;
    Aero=16; Yorkie=12; Lion Bar=10|Lion; Toffee Crisp=8; Picnic=8; Fudge=8|Cadbury Fudge; Caramel=8|Cadbury Caramel;
    Turkish Delight=7|Fry's Turkish Delight; Hershey's=8|Hershey bar|Hershey's bar; Reese's=7|Reese's Peanut Butter Cups;
    Kinder Bueno=10|Bueno; Milkybar=9|Milky Bar; Freddo=8; Star Bar=4; Topic=4; Drifter=3; Timeout=4|Time Out;
    Ripple=3; Wunderbar=2; Curly Wurly=6; Fry's Chocolate Cream=3|Fry's; Twix White=1; Ferrero Rocher=4; Lindt=4|Lindor;
    Ritter Sport=3; Butterfinger=3; Baby Ruth=2; 3 Musketeers=3|Three Musketeers; Almond Joy=2; Mounds=2; Heath=1.5|Heath bar;
    PayDay=1.5; 100 Grand=1.5; Whatchamacallit=1; Mr Goodbar=1; Krackel=1; Kinder Chocolate=4|Kinder; Smarties=3;
    Maltesers=5; Rolo=4; Munchies=2; Buttons=3|Chocolate buttons; Dairy Milk Fruit & Nut=3|Fruit and Nut; Whole Nut=2|Dairy Milk Whole Nut;
    Marathon=3; Nestlé Crunch=2|Crunch; Oh Henry!=1; Coffee Crisp=1; Caramilk=1.5; Crispello=1; Fuse=1.5; Taz=1.5|Freddo Caramel;
    Chomp=2; Double Decker Duo=0.5; Wispa Gold=2; Flake Dipped=0.5; Twirl Bites=0.5; Galaxy Caramel=2|Caramel bar;
    Galaxy Ripple=1; Snickers Duo=0.5; Mars Duo=0.5; Bounty Dark=0.5; Breakaway=2; Club=2|Jacob's Club; Penguin=2; Blue Riband=1.5;
    Tunnock's Caramel Wafer=2|Tunnock's; Caramac=2; Dime=1.5|Daim; Plain chocolate=0.5; Green & Black's=1.5; Tony's Chocolonely=2|Tony's;
    Hotel Chocolat=1; Thorntons=1; Milka=3; Kinder Bueno White=0.5; Kinder Country=0.5; Picnic Bar=0.5; Animal bar=1; Pyramint=0.5;
    Cabana=0.5; Spira=1; Texan=1; Nutty=0.5; Secret=0.5; Snaps=0.5; Spira bar=0.5; Golden Crisp=0.5; Duncan's=0.5 //
    Rocky Road bar; Starbar Duo; Lion White; Toffee Crisp Orange; Terry's Chocolate Orange|Chocolate Orange; Bournville; Old Jamaica;
    Dairy Milk Caramel; Mint Crisp; Aero Mint; Yorkie Raisin and Biscuit; Moro; Perky Nana; Crunchie Rocks; Kinder Joy; Twix Xtra;
    Milky Way Magic Stars|Magic Stars; Nestlé Milkybar Buttons; Tim Tam; Violet Crumble; Cherry Ripe; Picnic Big; Boost Duo`,
  { reject: 'Chocolate;Milk chocolate;Dark chocolate;White chocolate' }),

  cq('cn-sandwich', C, 'Name a type of sandwich', `
    Cheese=40|Cheese sandwich; Ham=38|Ham sandwich; BLT=38|Bacon lettuce and tomato; Chicken=25; Egg mayo=22|Egg mayonnaise|Egg|Egg sandwich;
    Tuna mayo=24|Tuna mayonnaise|Tuna|Tuna sandwich; Club=20|Club sandwich; Bacon=20|Bacon sandwich|Bacon butty|Bacon sarnie;
    Cheese and pickle=14|Cheese & pickle; Ham and cheese=18|Ham & cheese; Peanut butter and jelly=12|PB&J|PBJ|Peanut butter and jam|Peanut butter;
    Prawn mayo=12|Prawn mayonnaise|Prawn cocktail; Toastie=12|Cheese toastie|Toasted sandwich; Grilled cheese=12; Sub=10|Submarine|Subway;
    Panini=10; Chip butty=10|Chip sandwich|Chip buttie; Sausage=9|Sausage sandwich|Sausage butty; Egg and cress=10|Egg & cress;
    Coronation chicken=9; Jam=8|Jam sandwich; Fish finger=9|Fish finger sandwich; Steak=6|Steak sandwich; Turkey=6;
    Roast beef=6|Beef; Reuben=6; Philly cheesesteak=7|Cheesesteak|Philly cheese steak; Meatball=5|Meatball sub; Croque monsieur=5;
    Wrap=5; Ploughman's=5|Ploughman's sandwich; Cucumber=6|Cucumber sandwich; Marmite=4; Salad=5|Salad sandwich;
    Hummus=3|Houmous; Avocado=3; Tuna melt=5; Bagel=3; Baguette=4; Pastrami=4|Pastrami on rye; Salami=3;
    Chicken Caesar=3|Chicken Caesar wrap; Chicken mayo=4|Chicken mayonnaise; Chicken salad=4; Chicken tikka=3;
    Cheese and tomato=5|Cheese & tomato; Ham salad=3; Sausage and egg=3; Bacon and egg=4|Bacon & egg; Egg and bacon=2;
    Fried egg=3|Egg butty; Smoked salmon=3|Salmon; Smoked salmon and cream cheese=2; Cuban=3|Cubano; Banh mi=3|Bánh mì;
    Po' boy=2|Po boy; Monte Cristo=2; French dip=2; Muffuletta=1; Sloppy Joe=2; Patty melt=1.5; Katsu sando=1.5|Katsu sandwich;
    Croque madame=1.5; Caprese=2|Mozzarella and tomato; Falafel=2; Gyro=2|Gyros; Shawarma=2; Kebab=2; Doner=1;
    Pulled pork=3; Brisket=1.5; Corned beef=3; Spam=2|Spam sandwich; Bologna=1.5|Baloney; Liverwurst=1; Pâté=1.5;
    Crab=1.5|Crab sandwich; Lobster roll=2; Shrimp=1; Sardine=1.5; Pilchard=1; Mackerel=1; Tomato=2|Tomato sandwich;
    Banana=2|Banana sandwich; Nutella=2; Chocolate spread=1; Crisp sandwich=3|Crisp butty|Crisps; Sugar sandwich=1;
    Dripping=1; Beef and horseradish=2|Beef & horseradish; Cheese and onion=3|Cheese & onion; Ham and mustard=2;
    Turkey and cranberry=2|Christmas sandwich; Brie and grape=1; Brie and bacon=1; Brie and cranberry=1.5; Mozzarella=1;
    Halloumi=1.5; Vegan=1; Club sandwich triple=0.5; Open sandwich=2|Smørrebrød|Smorrebrod; Finger sandwich=2;
    Hot dog=2; Hamburger=1.5|Burger; Chicken burger=1; Fish sandwich=1; Fried chicken sandwich=1.5|Chicken sandwich;
    Torta=1; Tramezzino=1; Toast Hawaii=0.5; Jam and butter=0.5; Ice cream sandwich=1; Bacon cheeseburger=0.5 //
    Elvis sandwich; Fluffernutter; Chicken parmesan sub|Chicken parm; Italian sub|Hoagie|Grinder; Hero; Beef on weck; Dagwood;
    Bauru; Chivito; Choripán; Bocadillo; Montadito; Pan bagnat; Jambon-beurre; Zapiekanka; Vada pav; Bombay sandwich; Chacarero;
    Mitraillette; Francesinha; Bierock; Runza; Spiedie; Primanti; Cemita; Pambazo; Arepa; Tuna niçoise; Tea sandwich`),

  cq('cn-fast-food', C, 'Name a fast-food chain', `
    McDonald's=78|McDonalds|Maccies|Maccy D's|Macca's; Burger King=62|BK; KFC=60|Kentucky Fried Chicken; Subway=40;
    Domino's=24|Dominos|Domino's Pizza; Pizza Hut=24; Taco Bell=22; Five Guys=18; Greggs=16; Nando's=16; Wendy's=16;
    Starbucks=8; Pret A Manger=6|Pret; Papa John's=10|Papa Johns; Chick-fil-A=8|Chick fil A; Popeyes=8|Popeye's;
    Wimpy=7; Krispy Kreme=4; Dunkin'=6|Dunkin Donuts|Dunkin' Donuts; Tim Hortons=5; Costa=4|Costa Coffee; Leon=3;
    Shake Shack=5; In-N-Out=5|In N Out|In-N-Out Burger; Chipotle=5; Panda Express=4; Dairy Queen=4|DQ; Little Caesars=4;
    Arby's=4; Sonic=3|Sonic Drive-In; Jack in the Box=3; Carl's Jr.=3|Carl's Junior; Hardee's=2; White Castle=3; Whataburger=3;
    Wingstop=3; Jollibee=3; Hungry Jack's=2; Max Burgers=1; Quick=1; Harvey's=1; A&W=2; Del Taco=1.5; Raising Cane's=2;
    Jimmy John's=1.5; Jersey Mike's=1.5; Firehouse Subs=1; Panera=1.5|Panera Bread; Zaxby's=1; Steak 'n Shake=1.5; Culver's=1.5;
    Bojangles=1; Long John Silver's=1; Qdoba=1; El Pollo Loco=1; Checkers=1; Rally's=0.5; Krystal=0.5; Smashburger=1; Wahlburgers=1;
    Fatburger=1; Johnny Rockets=1; Byron=1.5; Gourmet Burger Kitchen=1.5|GBK; Chicken Cottage=1.5; Morley's=1.5; Dixy Chicken=1.5|Dixy;
    German Doner Kebab=2|GDK; Tortilla=1; Barburrito=1; Taco Bell Cantina=0.5; Itsu=1.5; Wasabi=1; Wagamama=2; Yo! Sushi=1.5|Yo Sushi;
    Burger Fuel=0.5; Lord of the Fries=0.5; Red Rooster=0.5; Oporto=0.5; Mary Brown's=0.5; Church's Chicken=1|Church's;
    Baskin-Robbins=1; Auntie Anne's=1.5; Cinnabon=1.5; Pizza Express=2; Frankie & Benny's=1; Harvester=0.5; Toby Carvery=0.5;
    Pollo Tropical=0.5; Pollo Campero=0.5; Telepizza=0.5; Vapiano=0.5; Burger & Lobster=0.5; Honest Burgers=1; Slim Chickens=1.5;
    Wingstop UK=0.5; Taco Bell Express=0.5; Muffin Break=0.5; Boost Juice=0.5; Joe & the Juice=1; Tim Ho Wan=0.5; Din Tai Fung=0.5;
    MOS Burger=1; Lotteria=1; Yoshinoya=1; Sukiya=0.5; CoCo Ichibanya=0.5; Mister Donut=0.5; Bob's=0.5; Habib's=0.5; Herfy=0.5;
    Al Baik=1|AlBaik; Kudu=0.5; Chicken Licken=0.5; Steers=0.5; Wimpy SA=0.5; Galito's=0.5; Mugg & Bean=0.5; Spur=0.5`,
  { reject: 'Burger;Pizza;Chips;Fried chicken' }),

  cq('cn-breakfast', C, 'Name a breakfast food', `
    Cereal=42|Breakfast cereal; Toast=46; Eggs=42|Egg; Bacon=40; Sausage=30|Sausages; Porridge=26|Oatmeal|Oats; Pancakes=26|Pancake;
    Croissant=20; Beans=16|Baked beans; Yoghurt=18|Yogurt; Waffles=14|Waffle; Scrambled eggs=14; Fried egg=10; Boiled egg=10;
    Poached egg=6; Hash browns=10|Hash brown; Muesli=8; Granola=8; Fruit=10; Banana=6; Bagel=8; Omelette=8|Omelet;
    French toast=8; Full English=12|Full English breakfast|Fry-up|Fry up; Black pudding=6; Mushrooms=6; Tomatoes=6|Grilled tomato;
    Cornflakes=8|Corn flakes; Weetabix=10; Coco Pops=4; Rice Krispies=4; Cheerios=4; Shreddies=3; Frosties=3|Frosted Flakes;
    Crumpets=6|Crumpet; English muffin=4|Muffin; Kippers=3|Kipper; Smoked salmon=2; Avocado toast=4|Avocado on toast|Smashed avocado;
    Eggs Benedict=5; Pain au chocolat=5; Brioche=2; Marmalade=3; Jam=3; Marmite=2; Nutella=1.5; Peanut butter=1.5; Honey=1.5;
    Toast and jam=1.5; Bread=3; Cheese=1.5; Ham=1.5; Smoothie=3; Orange juice=3; Fruit salad=2; Berries=2; Grapefruit=2;
    Kedgeree=1.5; Grits=1.5; Biscuits and gravy=1.5; Huevos rancheros=1.5; Breakfast burrito=2; Shakshuka=2; Congee=1.5;
    Overnight oats=2; Chia pudding=1; Acai bowl=1; Bircher muesli=1; Fruit loops=1.5|Froot Loops; Special K=2; Bran flakes=2;
    Shredded Wheat=2; Crunchy Nut=2|Crunchy Nut Cornflakes; Cinnamon roll=1.5; Danish pastry=2|Danish; Toaster pastry=0.5|Pop-Tarts|Pop Tarts;
    Breakfast bar=1.5|Cereal bar; Bacon sandwich=2|Bacon butty; Sausage sandwich=1; Egg muffin=1|McMuffin|Egg McMuffin; Scone=1;
    Potato cakes=1|Potato scone|Tattie scone; Fried bread=2; Soda bread=1; Bubble and squeak=1.5; Haggis=0.5; White pudding=1;
    Laverbread=0.5; Oatcakes=1; Welsh cakes=0.5; Steak and eggs=1; Corned beef hash=1; Hash=0.5; Quiche=0.5; Frittata=1;
    Crepes=2|Crêpes; Dutch baby=0.5; Blinis=0.5; Dosa=1; Idli=1; Paratha=1; Poha=0.5; Upma=0.5; Chilaquiles=1; Arepas=0.5;
    Natto=0.5; Miso soup=1; Rice=1; Dim sum=0.5; Youtiao=0.5; Menemen=0.5; Ful medames=0.5; Labneh=0.5; Halloumi=1;
    Cottage cheese=1; Muffins=1; Doughnut=1.5|Donut; Cinnamon toast=0.5; Eggy bread=2; Kellogg's=0.5; Ready Brek=2; Golden Grahams=1;
    Lucky Charms=1; Cap'n Crunch=0.5; Cookie Crisp=0.5; Sugar Puffs=1|Honey Monster Puffs; Cocoa Puffs=0.5; Alpen=1; Mini Wheats=1|Frosted Shreddies`),

  cq('cn-cheese', C, 'Name a type of cheese', `
    Cheddar=62; Brie=40; Mozzarella=38; Parmesan=34|Parmigiano Reggiano|Parmigiano; Stilton=26; Camembert=22; Feta=22;
    Gouda=18; Edam=14; Red Leicester=12; Wensleydale=10; Halloumi=12; Gruyère=8|Gruyere; Emmental=6|Emmentaler|Emmenthal;
    Roquefort=6; Gorgonzola=7; Ricotta=6; Mascarpone=6; Cottage cheese=8; Cream cheese=8|Philadelphia; Blue cheese=10;
    Goat's cheese=8|Goats cheese|Chèvre|Chevre; Swiss=6|Swiss cheese; American=4|American cheese|Processed cheese; Double Gloucester=6;
    Lancashire=3; Cheshire=3; Caerphilly=2; Jarlsberg=3; Manchego=4; Pecorino=3; Provolone=3; Monterey Jack=3|Jack cheese;
    Colby=1.5; Comté=2|Comte; Raclette=2; Taleggio=1.5; Burrata=3; Paneer=3; Leerdammer=2; Havarti=1.5; Port Salut=1.5;
    Boursin=2; Babybel=4|Mini Babybel; Dairylea=3|Dairylea triangles; Danish Blue=2; Shropshire Blue=1.5; Stinking Bishop=2;
    Pepper Jack=1.5; Limburger=1.5; Reblochon=1; Munster=1|Muenster; Fontina=1; Asiago=1; Bocconcini=1; Cornish Yarg=1.5|Yarg;
    Red Windsor=1; Sage Derby=1; Lincolnshire Poacher=0.5; Cambozola=1.5; Dolcelatte=1; Saint Agur=1; Grana Padano=2; Queso fresco=1;
    Oaxaca=0.5; Cotija=0.5; Mature Cheddar=2; Smoked cheese=1.5; String cheese=1.5; Cheese strings=1.5|Cheestrings; Vegan cheese=1;
    Quark=1; Labneh=0.5; Fromage frais=1; Curd cheese=0.5; Brie de Meaux=0.5; Époisses=0.5|Epoisses; Pont-l'Évêque=0.5;
    Tomme=0.5; Morbier=0.5; Beaufort=0.5; Cantal=0.5; Saint-Nectaire=0.5; Vacherin=0.5; Mimolette=0.5; Neufchâtel=0.5;
    Tilsit=0.5; Appenzeller=0.5; Gjetost|Brunost; Edam Gouda=0.5; Maasdam=0.5; Boerenkaas=0.5; Old Amsterdam=0.5; Wensleydale with cranberries=0.5;
    Caciocavallo=0.5; Scamorza=0.5; Stracchino=0.5; Robiola=0.5; Ossau-Iraty=0.5; Idiazabal=0.5; Mahón=0.5; Halloumi fries=0.5;
    Kefalotyri=0.5; Graviera=0.5; Kasseri=0.5; Anari=0.5; Feta-style=0.5; Akkawi=0.5; Nabulsi=0.5; Chhena=0.5; Cottage=0.5;
    Velveeta=1; Kraft Singles=1|Cheese slices|Singles; Laughing Cow=1.5|La Vache qui rit; Primula=0.5; Philadelphia Light=0.5 //
    Wigmore; Tunworth; Baron Bigod; Stichelton; Beenleigh Blue; Cashel Blue; Durrus; Gubbeen; Ardrahan; Coolea; Dubliner|Kerrygold Dubliner;
    Isle of Mull; Caboc; Crowdie; Bonchester; Lanark Blue; Dunlop; Perl Las; Y Fenni; Harlech; Tintern; Teifi; Golden Cross; Ragstone`),

  cq('cn-hot-drink', C, 'Name a hot drink', `
    Tea=74|Cup of tea|Cuppa; Coffee=74; Hot chocolate=60|Cocoa|Drinking chocolate; Latte=32|Caffè latte; Cappuccino=32;
    Espresso=20; Mocha=16; Americano=14; Flat white=12; Green tea=12; Herbal tea=8; Peppermint tea=8|Mint tea; Chai=8|Chai latte|Masala chai;
    Hot toddy=6; Mulled wine=10|Glühwein|Gluhwein; Horlicks=6; Ovaltine=5; Bovril=4; Hot water and lemon=3|Hot lemon|Lemon and ginger;
    Irish coffee=5; Macchiato=6; Cortado=3; Chamomile tea=4|Camomile|Chamomile; Earl Grey=5; Rooibos=3|Redbush; Matcha=4|Matcha latte;
    Hot milk=4|Warm milk; Hot Ribena=2; Mulled cider=3; Eggnog=1.5; Golden milk=1.5|Turmeric latte; Decaf=2|Decaf coffee;
    Builder's tea=2|Builders tea; English breakfast tea=3|Breakfast tea; Lemsip=2; Yerba mate=1.5|Mate; Turkish coffee=2; Hot Vimto=1.5;
    Babyccino=1; Filter coffee=2; Instant coffee=2; Fruit tea=3; Ginger tea=2; Lemon tea=1.5; Jasmine tea=2; Oolong=1.5;
    White tea=1; Darjeeling=1.5; Assam=1; Lapsang souchong=1; Black tea=2; Hot apple juice=0.5; Hot cider=1|Spiced cider;
    Hot buttered rum=1; Grog=0.5; Wassail=0.5; Café au lait=2|Cafe au lait; Café con leche=0.5; Ristretto=1; Lungo=1; Doppio=0.5;
    Affogato=1; Piccolo=0.5; Long black=1; Red eye=0.5; Pumpkin spice latte=2|PSL; Gingerbread latte=1; Caramel latte=1;
    Vanilla latte=1; Hazelnut latte=0.5; White hot chocolate=1; Mexican hot chocolate=0.5; Bouillon=1|Beef tea|Broth;
    Cup-a-Soup=1|Soup; Salep=0.5; Sahlab=0.5; Atole=0.5; Champurrado=0.5; Kahwa=0.5; Qahwa|Arabic coffee; Teh tarik=0.5; Butter tea=0.5;
    Barley tea=0.5; Genmaicha=0.5; Hojicha=0.5; Sencha=0.5; Pu-erh=0.5; Nettle tea=0.5; Fennel tea=0.5; Hibiscus tea=0.5; Dandelion coffee=0.5;
    Chicory coffee=0.5|Camp coffee; Postum=0.5; Milo=1.5; Nesquik=0.5; Options=0.5; Highlights=0.5; Cadbury's hot chocolate=0.5`),

  cq('cn-soft-drink', C, 'Name a fizzy drink', `
    Coca-Cola=70|Coke|Coca Cola|Cola; Pepsi=46; Fanta=42; Sprite=40; Lemonade=30; 7 Up=18|7Up|Seven Up; Dr Pepper=20|Doctor Pepper;
    Irn-Bru=14|Irn Bru; Lucozade=12; Tango=10; Diet Coke=12; Coke Zero=8|Coca-Cola Zero; Pepsi Max=8; Red Bull=8; Monster=6|Monster Energy;
    Mountain Dew=8; Ginger beer=6; Root beer=6; Ginger ale=5; Cream soda=4; Lilt=5; Vimto=5; Tonic water=6|Tonic; Soda water=4|Club soda|Sparkling water;
    Dandelion and Burdock=4|Dandelion & Burdock; Orangina=4; San Pellegrino=4|Sanpellegrino; Cherry Coke=4; Appletiser=3; Schweppes=3;
    J2O=2; Oasis=1.5; Ribena Sparkling=1; Barr's=1|Barr; Tizer=2; Panda Pops=1.5; Canada Dry=2; Sunkist=2; Crush=1.5; A&W=1.5|A&W Root Beer;
    Mug=0.5|Mug Root Beer; Fresca=1.5; Squirt=1; Mirinda=1.5; Inca Kola=1; Shloer=2; Rubicon=2; Rio=1|Rio Tropical; Old Jamaica=1|Old Jamaica Ginger Beer;
    Fentimans=1; Fever-Tree=1|Fever Tree; Bundaberg=1; Pepsi Cherry=0.5; Fanta Lemon=1; Fanta Orange=1; Sprite Zero=0.5; Lucozade Sport=1;
    Relentless=1; Rockstar=1; Prime=2; Boost=0.5; Emerge=0.5; Red Kola=0.5; Kola Champagne=0.5; Ting=1; D&G|D & G; Big Red=0.5; Faygo=0.5;
    Moxie=0.5; Cheerwine=0.5; Sun Drop=0.5; Mello Yello=0.5; Surge=0.5; Vanilla Coke=1; Pepsi Lime=0.5; Lemon and lime=0.5|Lemon-lime;
    Bitter lemon=1; Cola Cao=0.5; Club Orange=1; Club Lemon=0.5; Lucozade Energy=0.5; Kombucha=1; Sparkling apple juice=0.5; Pop=0.5|Soda;
    Cherryade=1; Limeade=1; Orangeade=1; Shandy=1|Shandy Bass; Ramune=1; Calpis=0.5|Calpico; Guaraná=1|Guarana Antarctica; Ginger wine=0.5;
    Sarsaparilla=1; Birch beer=0.5; Kvass=0.5; Chinotto=0.5; Almdudler=0.5; Fritz-Kola=0.5; Club-Mate=0.5; Afri-Cola=0.5; Sinalco=0.5;
    Apollinaris=0.5; Perrier=2; Badoit=0.5; Highland Spring=0.5; Volvic Touch of Fruit=0.5; Robinsons Fruit Creations=0.5; Pepsi Twist=0.5`,
  { reject: 'Water;Milk;Orange juice;Squash' }),

  cq('cn-ice-cream', C, 'Name an ice cream flavour', `
    Vanilla=66; Chocolate=64; Strawberry=56; Mint choc chip=34|Mint chocolate chip|Mint; Cookie dough=20|Cookie dough ice cream;
    Rum and raisin=16|Rum & raisin; Raspberry ripple=14; Salted caramel=16; Pistachio=14; Cookies and cream=14|Cookies & cream|Oreo;
    Coffee=12; Banana=10; Neapolitan=10; Rocky road=10; Butterscotch=6; Toffee=8; Honeycomb=6; Lemon=8|Lemon sorbet; Mango=8;
    Coconut=6; Stracciatella=4; Tutti frutti=5; Bubblegum=5; Cherry=4; Black cherry=3; Chocolate chip=6; Caramel=8; Peanut butter=4;
    Hazelnut=4; Almond=2; Raspberry=4; Blueberry=2; Lime=1.5; Peach=1.5; Pecan=1.5; Butter pecan=3; Praline=2; Tiramisu=2;
    Matcha=2|Green tea; Birthday cake=2|Cake batter; Chocolate fudge brownie=4|Brownie; Phish Food=2; Cheesecake=2; Red velvet=1.5;
    White chocolate=2; Dulce de leche=2; Lavender=1; Ginger=1; Cinnamon=1.5; Maple walnut=1.5; Licorice=1|Liquorice; Moose tracks=1;
    Double chocolate=2; Dark chocolate=1.5; Chocolate orange=1.5; Orange=1.5; Passion fruit=1; Watermelon=1; Apple pie=1; Sticky toffee=1.5;
    Clotted cream=2|Cornish; Honey=1; Malt=0.5; Marshmallow=1; Biscoff=2|Lotus Biscoff; Ferrero Rocher=1; Kinder=0.5; Nutella=1.5;
    Bounty=0.5; Raspberry sorbet=1; Lemon meringue=1; Key lime=1; Mint=0.5; Peppermint=1; Christmas pudding=1; Eggnog=0.5; Pumpkin=0.5;
    Black sesame=0.5; Ube=0.5; Taro=0.5; Durian=0.5; Rose=0.5; Saffron=0.5; Kulfi=0.5; Avocado=0.5; Olive oil=0.5; Gin and tonic=0.5;
    Prosecco=0.5; Champagne=0.5; Baileys=1; Irish cream=0.5; Bourbon=0.5; Whisky=0.5; Mascarpone=0.5; Ricotta=0.5; Yoghurt=1|Frozen yoghurt;
    Fig=0.5; Plum=0.5; Rhubarb=1; Rhubarb and custard=1; Custard=1; Gooseberry=0.5; Blackcurrant=1; Cherry Garcia=1; Half Baked=1;
    Cookie=1|Cookies; Brownie batter=0.5; S'mores=0.5; Cotton candy=0.5|Candyfloss; Rainbow=0.5; Unicorn=0.5; Blue moon=0.5; Spumoni=0.5;
    Superman=0.5; Chunky Monkey=0.5; Caramel swirl=0.5; Fudge=1; Chocolate mint=0.5; After Eight=0.5; Mint and chocolate=0.5; Popcorn=0.5`),

  cq('cn-cake', C, 'Name a type of cake', `
    Chocolate cake=56|Chocolate; Victoria sponge=36|Victoria sandwich|Sponge cake|Sponge; Carrot cake=34; Cheesecake=24; Lemon drizzle=22|Lemon cake;
    Red velvet=18; Black Forest gateau=14|Black Forest; Coffee and walnut=10|Coffee cake|Coffee & walnut; Fruit cake=14; Christmas cake=10;
    Birthday cake=14; Cupcake=16|Fairy cake; Brownie=10|Brownies; Battenberg=10; Angel cake=6; Swiss roll=8; Madeira cake=5|Madeira;
    Banana bread=8|Banana cake; Bakewell tart=4|Bakewell; Eccles cake=4; Dundee cake=3; Simnel cake=2|Simnel; Yule log=6|Chocolate log;
    Ginger cake=4|Gingerbread; Cream cake=3; Upside-down cake=4|Pineapple upside-down cake; Pound cake=4; Angel food cake=3;
    Devil's food cake=3; Tiramisu=3; Gateau=3; Bundt cake=2|Bundt; Éclair=3|Eclair; Muffin=4; Rock cake=3; Welsh cake=2;
    Lamington=2; Pavlova=2; Tres leches=2; Sachertorte=2|Sacher torte; Opera cake=1; Genoise=1; Madeleine=2; Panettone=2; Stollen=2;
    Sticky toffee=2; Bara brith=1; Parkin=1; Tea loaf=1; Lardy cake=1; Rum baba=1|Baba au rhum; Marble cake=3; Mud cake=1;
    Caterpillar cake=3|Colin the Caterpillar; Wedding cake=3; Sponge pudding=0.5; Jaffa cake=4; Doughnut=1.5|Donut; Cinnamon roll=1;
    Coconut cake=1.5; Orange cake=1; Almond cake=1; Polenta cake=1; Olive oil cake=0.5; Chiffon cake=1; Layer cake=1; Ice cream cake=2;
    Funfetti=1|Confetti cake; Rainbow cake=1; Drip cake=1; Naked cake=0.5; Fondant fancy=2|French fancy|Fondant fancies; Mr Kipling=0.5;
    Flapjack=1; Millionaire's shortbread=2|Millionaires shortbread; Tray bake=1|Traybake; Rocky road=1.5; Butterfly cake=1.5;
    Chocolate fudge cake=2|Fudge cake; Torte=1; Linzer torte=0.5; Kladdkaka=0.5; Princess cake=0.5|Prinsesstårta; Kouign-amann=0.5;
    Babka=1; Kugelhopf=0.5; Bienenstich=0.5; Baumkuchen=0.5; Dobos torte=0.5; Esterházy torte=0.5; Mille-feuille=1|Vanilla slice;
    Paris-Brest=0.5; Fraisier=0.5; Charlotte=0.5; Clafoutis=0.5; Galette des rois=0.5|King cake; Basque cheesecake=1; Castella=0.5;
    Mooncake=1; Pandan cake=0.5; Japanese cheesecake=0.5; Mochi cake=0.5; Lava cake=1|Molten chocolate cake|Fondant; Tottenham cake=0.5;
    Hummingbird cake=0.5; Boston cream pie=1; Whoopie pie=1; Cream horn=0.5; Bath bun=0.5; Chelsea bun=1; Iced bun=1; Belgian bun=0.5;
    Tunis cake=0.5; Pound=0.5; Seed cake=0.5; Battenburg=0.5; Ginger loaf=0.5; Malt loaf=1|Soreen; Jamaica ginger cake=1; Fat rascal=0.5`),

  cq('cn-dessert', C, 'Name a dessert', `
    Ice cream=52; Cheesecake=34; Chocolate cake=28|Cake; Apple pie=30; Trifle=22; Tiramisu=20; Crumble=24|Apple crumble|Rhubarb crumble;
    Sticky toffee pudding=20; Brownie=16|Chocolate brownie; Pavlova=14; Jelly=16|Jello|Jell-O; Eton mess=12; Crème brûlée=14|Creme brulee;
    Banoffee pie=14|Banoffee; Profiteroles=10|Profiterole; Chocolate mousse=12|Mousse; Bread and butter pudding=10; Rice pudding=10;
    Lemon meringue pie=10|Lemon meringue; Sundae=8|Ice cream sundae; Fruit salad=8; Custard=8; Spotted dick=8; Arctic roll=6;
    Black Forest gateau=6; Panna cotta=8; Key lime pie=6; Banana split=6; Pancakes=6|Crêpes|Crepes; Waffles=4; Doughnut=4|Donut;
    Jam roly-poly=6|Jam roly poly; Treacle tart=6; Syllabub=2; Knickerbocker glory=5; Baked Alaska=5; Bakewell tart=4; Gulab jamun=2;
    Baklava=4; Churros=5; Sorbet=6; Frozen yoghurt=3|Froyo; Gelato=4; Semifreddo=1.5; Soufflé=4|Souffle; Tarte Tatin=3; Mille-feuille=2;
    Éclair=3|Eclairs; Macarons=3|Macaron; Cupcake=3; Muffin=1; Cookie=2|Cookies; Pie=2; Tart=2|Fruit tart; Strawberry tart=1;
    Bakewell pudding=1; Christmas pudding=6|Plum pudding; Mince pie=4|Mince pies; Yule log=3; Steamed pudding=2|Sponge pudding;
    Summer pudding=2; Queen of puddings=1; Blancmange=3; Angel Delight=4; Mississippi mud pie=3|Mud pie; Pecan pie=3; Pumpkin pie=3;
    Cherry pie=2; Peach cobbler=2|Cobbler; Bread pudding=2; Fudge=1.5; Chocolate fondant=3|Lava cake; Affogato=2; Cannoli=2;
    Zabaglione=1; Crêpes Suzette=1; Clafoutis=1; Crème caramel=3|Flan|Creme caramel; Profiterole tower=0.5|Croquembouche; Mochi=2;
    Kulfi=1.5; Halwa=1; Rasmalai=1; Kheer=1; Jalebi=1; Tres leches=1.5; Arroz con leche=1; Brigadeiro=1; Pastel de nata=2|Custard tart|Portuguese custard tart;
    Lamington=1; Anzac biscuits=0.5; Sticky toffee=1; Chocolate pudding=2; Ice lolly=1; Milkshake=1; Smoothie bowl=0.5; Parfait=1.5;
    Granita=1; Popsicle=0.5; Fruit crumble=1; Gooseberry fool=1|Fool; Cranachan=1; Clootie dumpling=0.5; Bara brith=0.5; Tipsy laird=0.5;
    Floating islands=1|Île flottante; Charlotte russe=0.5; Sachertorte=0.5; Apple strudel=3|Strudel; Kaiserschmarrn=0.5; Rote Grütze=0.5;
    Baked apple=1; Poached pears=1; Rocky road=1; Banana bread=0.5; Carrot cake=1; Red velvet cake=0.5; Lemon posset=2|Posset;
    Crumble and custard=1; Chocolate tart=1; Cherry clafoutis=0.5; Shortcake=1|Strawberry shortcake; Scones=1|Cream tea; Doughnuts=0.5;
    Viennetta=3; Magnum=1; Cornetto=1; Choc ice=1.5; Wafer=0.5; Fondue=1|Chocolate fondue; S'mores=1; Marshmallows=0.5; Sticky buns=0.5`),

  cq('cn-herb-spice', C, 'Name a herb or spice', `
    Basil=36; Pepper=32|Black pepper; Oregano=24; Thyme=24; Rosemary=24; Parsley=24; Mint=22; Cinnamon=26; Paprika=20;
    Cumin=18; Coriander=18|Cilantro; Ginger=16; Turmeric=16; Chilli=16|Chili|Chilli powder|Chilli flakes; Nutmeg=14; Garlic=14;
    Sage=14; Dill=10; Chives=10; Bay leaf=10|Bay leaves|Bay; Curry powder=8|Curry; Cardamom=8; Cloves=8|Clove; Saffron=8;
    Star anise=5; Fennel=4|Fennel seeds; Tarragon=5; Lemongrass=4; Garam masala=5; Cayenne pepper=5|Cayenne; Allspice=4;
    Mustard seeds=3|Mustard; Fenugreek=2; Caraway=2; Vanilla=4; Sumac=2; Za'atar=2|Zaatar; Chervil=1.5; Marjoram=3; Sesame seeds=2|Sesame;
    Poppy seeds=1.5; Juniper=1.5|Juniper berries; Mace=1.5; Horseradish=1.5; Wasabi=1.5; Lovage=1; Sorrel=1; Chinese five spice=3|Five spice;
    Sichuan pepper=2|Szechuan pepper; Smoked paprika=3; Mixed herbs=3; Mixed spice=2; Herbes de Provence=1.5; Italian seasoning=1;
    Celery salt=1; Onion powder=1.5; Garlic powder=1.5; Pink peppercorns=1; White pepper=2; Ras el hanout=1.5; Harissa=1; Baharat=1;
    Dukkah=0.5; Berbere=0.5; Jerk seasoning=1|Jerk; Cajun seasoning=1.5|Cajun; Old Bay=0.5; Achiote|Annatto; Asafoetida=0.5|Hing;
    Nigella seeds=1|Black onion seeds|Kalonji; Ajwain=0.5|Carom seeds; Amchur=0.5; Kaffir lime leaves=1|Lime leaves; Curry leaves=1;
    Galangal=1; Pandan=0.5; Shiso=0.5|Perilla; Thai basil=1; Holy basil=0.5; Lemon balm=1; Lemon verbena=0.5; Hyssop=0.5; Borage=0.5;
    Angelica=0.5; Rue=0.5; Savory=0.5|Summer savory; Lavender=1.5; Chamomile=0.5; Liquorice root=0.5|Licorice; Tonka bean=0.5;
    Mahlab=0.5; Grains of paradise=0.5; Long pepper=0.5; Cubeb=0.5; Black cardamom=0.5; Green cardamom=0.5; Cassia=0.5;
    Ceylon cinnamon=0.5; Dried chilli=0.5; Ancho=0.5; Chipotle=1; Pimentón=0.5; Aleppo pepper=0.5; Urfa biber=0.5; Gochugaru=0.5;
    Shichimi=0.5; Togarashi=0.5; Salt=0.5|Sea salt; Celery seed=0.5; Dill seed=0.5; Anise=1|Aniseed; Fennel pollen=0.5; Sweet cicely=0.5;
    Wild garlic=1|Ramsons; Watercress=0.5; Rocket=0.5; Nasturtium=0.5; Epazote=0.5; Culantro=0.5; Vietnamese mint=0.5; Fenugreek leaves=0.5|Methi`),

  derive('cn-pasta', C, 'Name a type of pasta', base('fod-pasta'), {
    top: `Spaghetti=72; Penne=50; Fusilli=36; Lasagne=36|Lasagna; Macaroni=34; Tagliatelle=26; Ravioli=26; Farfalle=18|Bow ties|Bowtie;
      Linguine=16; Fettuccine=14; Rigatoni=12; Tortellini=14; Cannelloni=10; Gnocchi=10; Conchiglie=6|Shells|Pasta shells; Orzo=5;
      Pappardelle=5; Vermicelli=4; Orecchiette=3; Ziti=3; Angel hair=4|Capellini; Tortelloni=2; Bucatini=2; Rotini=2; Ditalini=1.5`,
    add: `Spirals=2; Alphabet pasta=1.5; Spaghetti hoops=2|Hoops; Egg noodles=0.5; Stelline=1; Anelli=1; Lasagnette=0.5; Macaroni cheese=1|Mac and cheese` }),

  cq('cn-sweet', C, 'Name a sweet or candy', `
    Haribo=30|Haribo Starmix|Starmix; Jelly babies=24|Jelly baby; Wine gums=20; Skittles=24; Starburst=16|Opal Fruits; M&M's=18|M&Ms;
    Smarties=14; Maltesers=14; Rolo=10|Rolos; Fruit pastilles=12; Polo=10|Polo mints; Werther's Original=6|Werthers; Lollipop=16|Lolly;
    Candyfloss=10|Cotton candy; Fudge=12; Toffee=12; Liquorice=12|Licorice; Sherbet lemon=8|Sherbet lemons; Humbug=6|Humbugs;
    Marshmallow=10|Marshmallows; Jelly beans=12|Jelly bean; Gummy bears=12|Gummy bear|Jelly bears; Fizzy cola bottles=6|Cola bottles;
    Drumstick=6|Drumsticks; Love Hearts=6; Refreshers=4; Parma Violets=5; Dolly Mixtures=5|Dolly mixture; Jelly Tots=5; Tic Tac=5|Tic Tacs;
    Mentos=5; Chewits=4; Tootsie Roll=3; Jolly Rancher=3; Twizzlers=3; Sour Patch Kids=3; Swedish Fish=2; Nerds=2; Hubba Bubba=2;
    Chupa Chups=3; Rhubarb and custard=4; Pear drops=4; Midget Gems=2; Fruit Salad=2|Fruit salads; Black Jacks=2|Black Jack;
    Flying saucers=4|Flying saucer; Foam bananas=2; Shrimps=1.5|Foam shrimps; Milk bottles=3; Candy cane=4|Candy canes; Rock=4|Stick of rock|Seaside rock;
    Turkish delight=4; Nougat=3; Barley sugar=2; Butterscotch=3; Mint imperials=2; Everton mints=2; Bonbons=2|Bon bons; Gobstopper=6|Gobstoppers|Jawbreaker;
    Sherbet Dip Dab=3|Dip Dab|Sherbet dip; Fizzers=1.5; Mojos=2; Fruit Salad chews=0.5; Sherbet=3; Toffee apple=1; Peanut brittle=1.5|Brittle;
    Chocolate=2; Chocolate buttons=1.5; Bubble gum=4|Bubblegum|Chewing gum|Gum; Mint=2|Mints; Extra Strong Mints=1.5; Trebor=1;
    Fox's Glacier Mints=1.5|Glacier mints; Murray Mints=1.5; Soft mints=0.5; Opal Fruits=0.5; Spangles=1; Fruitella=2; Maoam=2;
    Tangfastics=2; Percy Pigs=4|Percy Pig; Colin the Caterpillar=0.5; Jelly Belly=2; Wham bar=1.5|Wham; Highland toffee=0.5; Curly Wurly=1;
    Mint humbug=0.5; Aniseed balls=1.5; Cough candy=0.5; Kola cubes=1|Cola cubes; Pineapple chunks=1; Strawberry bonbons=0.5; Lemon bonbons=0.5;
    Sugar mice=1.5|Sugar mouse; Coconut ice=1; Edinburgh rock=0.5; Tablet=1|Scottish tablet; Candy necklace=1.5; Candy floss=0.5;
    Gummy worms=2|Jelly worms; Sour worms=1; Fried eggs=1|Haribo fried eggs; Jelly snakes=1; Strawberry laces=2|Laces; Sweet tobacco=0.5;
    Space Raiders=0.5; Push Pop=1; Ring Pop=1; Pez=2; Airheads=1; Laffy Taffy=1; Taffy=1|Salt water taffy; Candy corn=1.5; Peeps=1;
    Junior Mints=1; Milk Duds=1; Whoppers=1; Reese's Pieces=1.5; Hershey's Kisses=1.5; Kinder Surprise=1.5; Pick and mix=3|Pick 'n' mix;
    Mikado=0.5; Haribo Goldbears=1|Goldbears; Fruit gums=2; Jelly sweets=1|Jellies; Rainbow drops=1; Popping candy=2|Space Dust; Wine gum=0.5;
    Bassetts Allsorts=2|Liquorice Allsorts|Allsorts; Pontefract cakes=1; Torpedoes=0.5; Army and Navy=0.5; Victory V=0.5; Fisherman's Friend=2;
    Halls=1.5|Halls Soothers; Lockets=1; Strepsils=0.5; Werther's=0.5; Gummies=0.5; Brazilian toffee=0.5; Caramel=2; Praline=0.5; Truffle=1`),

  cq('cn-soup', C, 'Name a type of soup', `
    Tomato=56|Tomato soup; Chicken=40|Chicken soup; Minestrone=24; Leek and potato=24|Potato and leek|Leek & potato; Mushroom=24|Cream of mushroom;
    Vegetable=24|Vegetable soup; French onion=20|Onion soup; Pea and ham=12|Split pea; Lentil=14; Carrot and coriander=14|Carrot & coriander;
    Chicken noodle=14; Oxtail=10; Broccoli and Stilton=8|Broccoli & stilton; Butternut squash=10|Squash; Scotch broth=6; Cock-a-leekie=4;
    Gazpacho=6; Borscht=6|Beetroot soup; Miso=8|Miso soup; Pho=6; Ramen=6; Tom yum=4; Clam chowder=6|Chowder; Bouillabaisse=3;
    Goulash=3; Mulligatawny=4; Vichyssoise=3; Cullen skink=2; Lobster bisque=3|Bisque; Gumbo=2; Wonton=3|Wonton soup; Hot and sour=3;
    Egg drop=2|Egg drop soup; Laksa=2; Avgolemono=1; Ribollita=1; Potato=5|Potato soup; Chicken and sweetcorn=6|Chicken & sweetcorn|Sweetcorn;
    Cream of chicken=4; Tomato and basil=6|Tomato & basil; Parsnip=4|Spiced parsnip; Pumpkin=4; Bean=2; Beef and barley=2; Matzo ball=2;
    Harira=1; Callaloo=1; Pozole=1; Menudo=0.5; Caldo verde=1; Solyanka=0.5; Consommé=2|Consomme; Chilli=1; Stew=1; Broth=3|Bone broth;
    Mushroom and tarragon=0.5; Watercress=2; Pea and mint=4|Pea & mint; Celery=1; Asparagus=2; Cauliflower=2|Cauliflower cheese soup;
    Red pepper=2|Roasted red pepper; Sweet potato=2; Spinach=1; Nettle=1; Fish=2|Fish soup; Seafood chowder=1; Crab=1; Prawn=0.5;
    Thai green curry soup=0.5; Tortilla soup=1; Black bean=1; Split pea and ham=0.5; Ham hock=0.5; Brown Windsor=1; Mock turtle=0.5;
    Turtle=0.5; Shark fin=0.5; Bird's nest=0.5; Corn chowder=0.5; Manhattan clam chowder=0.5; Wedding soup=0.5|Italian wedding soup;
    Pasta e fagioli=0.5; Stracciatella=0.5; Zuppa toscana=0.5; Sopa de ajo=0.5|Garlic soup; Salmorejo=0.5; Fasolada=0.5; Lentil and bacon=1;
    Cream of tomato=2; Heinz=1; Cup-a-Soup=1; Chicken and mushroom=1.5; Chicken and leek=1; Mexican bean=0.5; Spiced lentil=1|Dal;
    Ham and pea=0.5; Mulligatawny curry=0.5; Tomato and red pepper=0.5; Carrot=1|Carrot soup; Carrot and lentil=1; Tomato and lentil=0.5;
    Chunky vegetable=1; Winter vegetable=0.5; Leek=1; Onion=0.5; Cabbage=1|Cabbage soup; Kimchi jjigae=0.5; Sundubu=0.5; Tteokguk=0.5;
    Sinigang=0.5; Tinola=0.5; Soto ayam=0.5; Pepper pot=0.5; Egusi=0.5; Okra soup=0.5; Peanut soup=0.5|Groundnut soup; Fufu and light soup=0.5`),

  cq('cn-nut', C, 'Name a nut you can eat', `
    Peanut=60|Monkey nut|Groundnut; Almond=52; Cashew=48; Walnut=46; Hazelnut=34|Cobnut|Filbert; Pistachio=32; Brazil nut=28|Brazil;
    Pecan=24; Macadamia=20; Chestnut=18|Sweet chestnut; Coconut=14; Pine nut=10|Pine nuts|Pignoli; Acorn=6; Horse chestnut=3|Conker;
    Beechnut=2|Beech nut; Candlenut=1; Kola nut=1|Cola nut; Tiger nut=1.5; Betel nut=1|Areca nut; Butternut=1|White walnut;
    Hickory nut=1|Hickory; Pili nut=0.5; Baru nut=0.5; Sacha inchi=0.5; Breadnut=0.5; Mongongo=0.5; Marcona almond=0.5; Black walnut=1;
    Ginkgo nut=0.5; Water chestnut=1; Shea nut=0.5; Bunya nut=0.5; Queensland nut=0.5; Jack nut=0.5; Monkey puzzle nut=0.5; Paradise nut=0.5;
    Salted peanuts=0.5; Honey roast peanuts=0.5; Mixed nuts=0.5;
    Pine kernel=0.5; Coco de mer=0.5; Malabar chestnut=0.5; Ogbono=0.5; Egusi=0.5; Yeheb=0.5; Chilean hazelnut=0.5`,
  { reject: 'Wing nut;Bolt;Nutmeg', suf: ['nut'] }),
];
