// Rareway question bank — everyday questions (30 Nov 2026).
//
// Hand-written lists for everyday categories, where open data (WordNet) gave the
// wrong answers (no socks, hats or trains) and the wrong ranking (jeans and helicopters
// treated as rare). Weights are CURATED, AI-ASSISTED ESTIMATES of how often a typical UK
// adult would give each answer (relative, no unit). They are always shown as
// "estimated" and are blended with real player answers as people play.
// Brand names are not accepted (they are makes, not kinds of thing).

import { q } from '../js/engine/bank.js';

export const EVERYDAY_QUESTIONS = [
  q('evd-clothing', 'General Culture', 1, 'Name an item of clothing (footwear and hats count)',
    'T-shirt=100|Tshirt|T shirt|Tee shirt|Tee; Jeans=95|Pair of jeans|Denim jeans; Socks=80|Sock; Jumper=70|Sweater|Pullover; Trousers=70|Pair of trousers; Dress=70; Shirt=65; Coat=60; Jacket=55; Skirt=55; ' +
    'Hoodie=50|Hoody|Hooded top|Hooded sweatshirt; Hat=50; Shorts=45; Scarf=45|Scarves; Gloves=40|Glove; Shoes=40|Shoe; Pyjamas=35|PJs|Pajamas|Jammies; Trainers=30|Sneakers|Running shoes; Boots=30|Boot; Underwear=30|Underpants|Pants; Bra=30|Brassiere; ' +
    'Leggings=25; Blouse=25; Cardigan=25; Suit=25; Tie=25|Necktie; Knickers=20; Dressing gown=15|Bathrobe|Robe; Swimsuit=15|Swimming costume|Bathing suit|Cossie; Bikini=15; Tracksuit=15|Track suit; ' +
    'Vest=15|Singlet; Boxer shorts=12|Boxers; Waistcoat=12; Raincoat=12|Mac|Mackintosh; Blazer=12; Cap=12|Baseball cap; Joggers=12|Jogging bottoms|Tracksuit bottoms|Trackies|Sweatpants; Sweatshirt=12; Tights=12|Pantyhose; ' +
    'Sandals=10|Sandal; Slippers=10|Slipper; Polo shirt=10|Polo; Fleece=10; Beanie=10|Beanie hat|Woolly hat; Belt=10; Swimming trunks=8|Trunks|Swim shorts|Board shorts; Anorak=8; Parka=8; Puffer jacket=8|Puffa jacket|Puffer|Puffa; ' +
    'Onesie=8|Onesy; Flip-flops=8|Flip flops|Flipflops; Wellies=8|Wellington boots|Wellingtons|Welly|Wellie; Gilet=6|Body warmer|Bodywarmer; Kilt=6; Mittens=6|Mitten|Mitts; Dungarees=6|Overalls; Jumpsuit=6; High heels=6|Heels|Stilettos; ' +
    'Beret=5; Stockings=5|Stocking; Overcoat=5; Trench coat=5|Trench; Tuxedo=4|Dinner jacket|Tux; Cape=4; Cloak=4; Poncho=4; Shawl=4; Bobble hat=4; Flat cap=4; Top hat=4; Cagoule=4|Kagoule; Crop top=4; Tank top=4; ' +
    'Briefs=4|Y-fronts; Nightie=4|Nightdress|Nightgown; Chinos=4; Apron=4; Wetsuit=4|Wet suit; Turtleneck=3|Polo neck|Roll neck; Bowler hat=3|Bowler; Fedora=3; Sun hat=3|Sunhat; Bucket hat=3; Balaclava=3; Earmuffs=3|Ear muffs; ' +
    'Bandana=3|Bandanna; Hijab=3; Sari=3|Saree; Kimono=3; Tunic=3; Leotard=3; Tutu=3; Babygrow=3|Baby grow|Sleepsuit; Boiler suit=3|Coveralls; Duffle coat=3|Duffel coat; Bow tie=3|Bowtie|Dicky bow; Leather jacket=3; ' +
    'Wedding dress=3|Wedding gown; Uniform=3; Loafers=3|Loafer; Plimsolls=2|Plimsoll|Pumps; Crocs=2; Doc Martens=2|Dr Martens|DMs|Docs; Football boots=2; Football shirt=2|Football top; Brogues=2|Brogue; ' +
    'Headscarf=2|Head scarf; Turban=2; Sarong=2; Toga=2; Lederhosen=2; Playsuit=2; Nappy=2|Diaper; Corset=2; Braces=2; Camisole=2|Cami; Sports bra=2; Thong=2|G-string; Long johns=2|Thermals; Cargo trousers=2|Cargo pants|Cargos; ' +
    'Mini skirt=2|Miniskirt; Bomber jacket=2|Bomber; Denim jacket=2|Jean jacket; Ball gown=2|Ballgown; Jersey=2; Trilby=2; School uniform=2; Kaftan=1.5|Caftan; Snood=1.5; Romper=1.5|Romper suit; Bib=1.5; Salopettes=1.5|Ski trousers|Ski pants; ' +
    'Leg warmers=1.5|Legwarmers; Petticoat=1.5|Slip; Moccasins=1.5|Moccasin; Clogs=1.5|Clog; Chelsea boots=1.5; Ugg boots=1.5|Uggs; Windbreaker=1.5|Windcheater; Evening dress=1.5|Evening gown; Sundress=1.5|Sun dress; ' +
    'Pinafore=1.5|Pinafore dress; Lab coat=1.5; Headband=1.5; Veil=1.5; Cowboy hat=1.5|Stetson; Sombrero=1.5; Catsuit=1; Suspenders=1|Garter belt; Bodice=1; Negligee=1; Espadrilles=1|Espadrille; Ballet flats=1|Ballet pumps; ' +
    'Maxi dress=1; Pashmina=1; Cravat=1; Panama hat=1|Panama; Fez=1; Bodysuit=1; Lingerie=1; Culottes=1; Flares=1|Bell-bottoms|Bell bottoms; Jodhpurs=1; Breeches=1; Cycling shorts=1|Lycra shorts; Rugby shirt=1; Burqa=1|Burka; ' +
    'Combat trousers=1|Combats; Shell suit=0.8; Jeggings=0.8; Capri pants=0.8|Capris|Pedal pushers; Morning suit=0.8; Unitard=0.8; Greatcoat=0.6; Bolero=0.6; Cassock=0.6; Mules=0.6; Hot pants=0.6; Pencil skirt=0.6; ' +
    'Cummerbund=0.6; Sweatband=0.6; Deerstalker=0.6; Smock=0.6; Shalwar kameez=0.6|Salwar kameez; Niqab=0.5; Sporran=0.5; Stole=0.5; Dirndl=0.4; Cheongsam=0.4|Qipao; Abaya=0.4; Dhoti=0.4; Gauntlets=0.4; Twinset=0.4; ' +
    'Hanbok=0.3; Lungi=0.3; Tabard=0.3',
    { src: 'Curated list (Rareway editorial, 30 Nov 2026)', family: 'everyday-clothing' }),

  q('evd-vehicles', 'General Culture', 1, 'Name a type of vehicle (land, sea, air or space — not a brand)',
    'Car=100|Motor car|Automobile; Bus=70; Train=65; Bicycle=60|Bike|Push bike|Pushbike|Cycle; Lorry=50|Truck|HGV; Motorbike=50|Motorcycle|Motor bike; Van=45; Aeroplane=40|Plane|Airplane|Aircraft; Taxi=35|Cab|Black cab|Taxicab; Tractor=35; ' +
    'Helicopter=30|Chopper; Boat=30; Ship=25; Tram=20|Streetcar; Scooter=20|Kick scooter|E-scooter; Ambulance=20; Fire engine=18|Fire truck; Coach=15; Caravan=12; Police car=10; Tank=10; Moped=8; Double-decker bus=8|Double decker|Double-decker; ' +
    'Tube train=8|Tube|Underground train; Digger=8|Excavator|JCB; Ferry=8|Car ferry; Submarine=8|Sub; Motorhome=6|Camper van|Campervan|Camper|RV; Limousine=6|Limo; Jeep=6; Minibus=6; Bulldozer=6|Dozer; Hot air balloon=6|Hot-air balloon|Balloon; ' +
    'SUV=5|4x4|Four by four|Off-roader|Sports utility vehicle; Yacht=5; Jet=5|Jet plane; Rocket=5|Space rocket; Pickup truck=4|Pickup|Pick-up truck; Crane=4|Mobile crane; Forklift=4|Forklift truck|Fork-lift truck; Combine harvester=4|Combine; ' +
    'Quad bike=4|Quad|ATV; Go-kart=4|Go kart|Kart|Gokart; Sledge=4|Sled|Toboggan; Skateboard=4; Canoe=4; Kayak=4; Speedboat=4|Motorboat|Speed boat; Cruise ship=4|Cruise liner|Ocean liner|Liner; Hovercraft=4; Sports car=4; ' +
    'Steam train=3|Steam engine|Steam locomotive|Locomotive; Tanker=3; Dumper truck=3|Dump truck|Dumper|Tipper truck|Tipper; Steamroller=3|Road roller; Cement mixer=3|Concrete mixer; Ice cream van=3; Rickshaw=3; Trailer=3; ' +
    'Tricycle=3|Trike; Pram=3|Buggy|Pushchair|Stroller; Cart=3|Horse and cart; Carriage=3|Horse-drawn carriage; Wagon=3|Waggon; Rowing boat=3|Rowboat; Sailing boat=3|Sailboat|Sailing ship; Jet ski=3|Jetski|Personal watercraft; ' +
    'Barge=3; Space shuttle=3|Shuttle; Racing car=3|Race car|Formula One car|F1 car; Golf buggy=2|Golf cart; Milk float=2; Hearse=2; Tuk-tuk=2|Tuk tuk|Auto rickshaw; Sleigh=2; Snowmobile=2|Skidoo|Ski-doo; Mountain bike=2; ' +
    'Wheelchair=2; Chariot=2; Narrowboat=2|Narrow boat|Canal boat; Raft=2; Dinghy=2; Lifeboat=2; Tugboat=2|Tug; Aircraft carrier=2; Battleship=2|Warship; Airship=2|Blimp|Zeppelin; Glider=2|Sailplane; Jumbo jet=2|Jumbo; ' +
    'Fighter jet=2|Fighter plane; Spaceship=2|Spacecraft; Cable car=2; Convertible=2|Cabriolet; Electric car=2|EV; Bin lorry=2|Bin truck|Dustcart|Garbage truck|Refuse truck; Tow truck=2|Breakdown truck|Recovery vehicle; ' +
    'Stagecoach=1.5; Tandem=1.5|Tandem bicycle; Unicycle=1.5; Gondola=1.5; Catamaran=1.5; Hang glider=1.5; Drone=1.5; Segway=1; Penny-farthing=1|Penny farthing; Mobility scooter=1; Dodgem=1|Bumper car|Dodgems; Pedalo=1; ' +
    'Container ship=1; Armoured car=1|Armored car; Monorail=1; Bullet train=1|Shinkansen; Estate car=1|Estate; Hatchback=1; Saloon car=1|Saloon|Sedan; Police van=1; Gritter=1; Snowplough=1|Snow plough|Snowplow; ' +
    'Seaplane=0.6; Horsebox=0.6; Goods train=0.8|Freight train; Frigate=0.5; Destroyer=0.5; Trolleybus=0.5; Funicular=0.3',
    { src: 'Curated list (Rareway editorial, 30 Nov 2026)', family: 'everyday-vehicles' }),

  q('evd-furniture', 'General Culture', 1, 'Name a piece of furniture',
    'Chair=100; Table=95; Bed=85; Sofa=80|Couch|Settee; Wardrobe=50; Desk=45; Chest of drawers=35|Drawers; Bookcase=30|Bookshelf|Book shelf|Bookshelves; Stool=25; Armchair=25|Arm chair; Cupboard=20; Coffee table=18; ' +
    'Bedside table=15|Nightstand|Bedside cabinet; Dining table=12|Dining room table|Kitchen table; Shelf=12|Shelves|Shelving; Bench=12; Cabinet=10; Sideboard=8|Buffet; Beanbag=8|Bean bag; Bunk bed=8|Bunk beds|Bunks; Cot=8|Crib; ' +
    'Dressing table=8|Vanity|Vanity table; Mirror=8; TV stand=6|TV unit|Television stand|TV cabinet; Ottoman=6; Rocking chair=6|Rocker; Recliner=6|Reclining chair; Sofa bed=6|Sofabed|Bed settee; Office chair=6|Swivel chair|Desk chair; ' +
    'Dresser=6|Welsh dresser; Lamp=6|Floor lamp|Standard lamp|Table lamp; Pouffe=5|Pouf; Footstool=5|Foot stool|Footrest; Futon=4; Divan=4|Divan bed; High chair=4|Highchair; Filing cabinet=4; Bar stool=4|Barstool; ' +
    'Deckchair=4|Deck chair; Side table=4|End table|Occasional table; Chaise longue=3|Chaise lounge|Chaise; Four-poster bed=3|Four poster|Four-poster; Hammock=3; Sun lounger=3|Lounger; Mattress=3; Hat stand=2|Coat stand|Coat rack; ' +
    'Shoe rack=2; Bureau=2; Display cabinet=2|Glass cabinet|China cabinet|Curio cabinet; Pew=2|Church pew; Throne=2; Nest of tables=2|Nesting tables; Dining chair=2; Kitchen island=2|Island; Trunk=2|Blanket box|Storage chest; ' +
    'Cradle=2|Bassinet|Moses basket; Love seat=1.5|Loveseat; Chesterfield=1.5; Folding chair=1.5|Fold-up chair; Workbench=1.5|Work bench; Headboard=1.5; Kitchen units=1|Kitchen cabinets; Water bed=1|Waterbed; Day bed=1|Daybed; ' +
    'Picnic table=1; Console table=1|Hall table; Breakfast bar=1; Lectern=1; Toy box=1|Toybox; Wing chair=1|Wingback chair|Wingback; Corner sofa=1; Magazine rack=1; Wine rack=1; Changing table=1|Changing unit; Playpen=1; ' +
    'Garden chair=1; Tallboy=0.8; Room divider=0.6|Folding screen; Card table=0.6; Umbrella stand=0.6; Egg chair=0.6; Director’s chair=0.6|Directors chair; Armoire=0.6; Wall unit=0.6|Display unit; Computer desk=0.6; ' +
    'Standing desk=0.5; Commode=0.4; Credenza=0.3; Chiffonier=0.2; Davenport=0.2; Escritoire=0.2',
    { src: 'Curated list (Rareway editorial, 30 Nov 2026)', family: 'everyday-furniture' }),
];
