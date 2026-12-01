// Chainoodle bank: Home & Everyday. Weights = estimated % of casual players naming it in 30 s.
import { cq, derive, answersFrom } from './format.js';
import { normalise } from '../../js/engine/match.js';

const C = 'Home & Everyday';

const FLIGHTLESS = new Set(['Penguin', 'Ostrich', 'Emu', 'Kiwi', 'Cassowary', 'Rhea', 'Dodo', 'Kakapo', 'Takahe', 'Moa', 'Weka', 'Great auk', 'Steamer duck'].map(normalise));
const FLYING_BUGS = 'Bee=30|Honeybee; Fly=34|Housefly; Butterfly=36; Wasp=14; Mosquito=12; Moth=10; Dragonfly=10; Ladybird=6|Ladybug; Hornet=4; Gnat=3; Midge=2; Bumblebee=4; Daddy long legs=3|Crane fly; Firefly=2; Horsefly=2; Bluebottle=2; Fruit fly=2; Mayfly=1; Damselfly=1; Locust=2; Cicada=1; Hoverfly=1; Beetle=2; Cockchafer=0.5; Lacewing=0.5; Flying ant=2; Stag beetle=0.5; Bug=1|Insect';

export const home = (base) => {
  const birds = base('open-birds');
  const flyingBirds = birds.answers.filter(a => !FLIGHTLESS.has(normalise(a.c)));
  return [
    derive('cn-kitchen', C, 'Name something you find in a kitchen', { id: 'open-kitchen+open-pantry', answers: [...base('open-kitchen').answers, ...base('open-pantry').answers.map(a => ({ ...a, w: a.w * 0.25 }))] }, {
      top: `Fridge=64|Refrigerator; Oven=52|Cooker; Kettle=46; Microwave=42; Toaster=38; Sink=36; Knife=30|Knives; Fork=26; Spoon=26; Plate=24|Plates;
        Saucepan=20|Pan|Pot; Freezer=18; Dishwasher=18; Bowl=16; Cup=16|Mug; Frying pan=14; Glass=10; Cupboard=12; Bin=10|Rubbish bin|Bin bag;
        Chopping board=10; Blender=8; Tea towel=8; Whisk=8; Spatula=8; Table=10|Kitchen table; Chairs=6|Chair; Food processor=4; Wooden spoon=5;
        Rolling pin=4; Colander=4; Grater=4; Tin opener=4|Can opener; Air fryer=6; Sponge=4; Washing-up liquid=4; Ladle=3; Sieve=3; Peeler=3;
        Scales=3; Oven gloves=3|Oven glove; Food=4; Bread=3; Hob=6; Tap=4; Coffee machine=5; Washing machine=6; Kitchen roll=3; Bread bin=2;
        Fruit bowl=2; Salt=2; Pepper=2; Teapot=3; Tupperware=2; Cling film=2; Tin foil=2|Foil; Cookbook=2; Apron=3; Chef=1; Mop=1; Calendar=1;
        Clock=2; Radio=1; Window=1; Light=1; Cat=0.5; Dog=0.5; Crockery=2; Cutlery=4; Utensils=1; Pots and pans=1; Worktop=3|Counter|Countertop`,
      add: `Toaster oven=1; Slow cooker=2|Crockpot; Pressure cooker=1; Rice cooker=1; Stand mixer=1|KitchenAid; Hand mixer=1; Juicer=1; Ice cube tray=1;
        Fridge magnet=2|Magnets; Spice rack=1; Knife block=1; Breadboard=1; Cake tin=1; Baking tray=2; Mixing bowl=2; Measuring jug=2; Lunchbox=1;
        Water bottle=0.5; Dishcloth=1; Tea towels=0.5; Washing-up bowl=1; Drying rack=1|Dish rack; Plug=0.5; Extractor fan=1; Smoke alarm=1;
        Light switch=0.5; Socket=0.5; Tiles=1; Floor=0.5; Door=0.5; Recycling=1|Recycling bin; Compost bin=1; Corkscrew=1; Bottle opener=1;
        Garlic press=1; Pestle and mortar=1; Potato masher=1|Masher; Tongs=1; Skewers=0.5; Thermometer=0.5; Timer=1|Egg timer; Oven timer=0.5` }),

    cq('cn-bathroom', C, 'Name something you find in a bathroom', `
      Toilet=72|Loo|WC; Bath=58|Bathtub; Shower=56; Sink=50|Basin|Washbasin; Toothbrush=40; Toothpaste=36; Towel=36|Towels; Soap=36;
      Mirror=30; Toilet roll=26|Toilet paper|Loo roll|Bog roll; Shampoo=24; Conditioner=8; Bath mat=8; Tap=12|Taps; Shower gel=10|Body wash;
      Sponge=8; Razor=8; Hairdryer=6|Hair dryer; Comb=5; Hairbrush=6|Brush; Plunger=5; Toilet brush=6; Bubble bath=6; Rubber duck=6;
      Flannel=5|Face cloth|Washcloth; Deodorant=5; Mouthwash=4; Floss=3|Dental floss; Cotton buds=3|Q-tips; Cotton wool=3; Scales=4|Bathroom scales;
      Shower curtain=4; Bin=3|Pedal bin; Air freshener=3; Bleach=3; Cleaning products=1; Medicine cabinet=3|Cabinet; Plasters=2; Medicine=2|Pills;
      Towel rail=3|Radiator; Light=1|Light pull; Extractor fan=2; Window=1; Tiles=3; Bath salts=1; Bath bomb=2; Candle=2; Plant=1; Spider=2;
      Electric toothbrush=2; Shaving foam=2|Shaving cream; Aftershave=2; Perfume=2; Moisturiser=2|Cream|Lotion; Face wash=1; Make-up=2|Makeup;
      Nail clippers=1; Tweezers=1; Nail file=0.5; Hair gel=1; Hairspray=1; Hair straighteners=1; Contact lenses=0.5; Glasses=0.5; Dressing gown=2|Bathrobe;
      Slippers=0.5; Laundry basket=2|Washing basket; Bidet=2; Urinal=0.5; Cistern=1; Toilet seat=1; Toothbrush holder=1; Soap dish=1|Soap dispenser;
      Hand wash=2; Tissues=2; Sanitary towels=0.5|Tampons; Nappies=1; Potty=1; Bath toys=1; Shower head=1; Plug=1; Drain=0.5; Mould=1; Limescale=0.5`),

    cq('cn-bedroom', C, 'Name something you find in a bedroom', `
      Bed=78; Pillow=44; Wardrobe=42|Closet; Lamp=30|Bedside lamp; Duvet=26|Quilt|Comforter; Chest of drawers=20|Drawers|Dresser; Mirror=20;
      Bedside table=16|Nightstand; Clothes=18; Sheets=14|Bed sheet; Blanket=14; Alarm clock=12|Clock; Curtains=14|Blinds; Teddy bear=12|Teddy|Soft toy;
      TV=10|Television; Desk=8; Chair=8; Rug=6|Carpet; Books=8|Book; Phone=6|Phone charger|Charger; Dressing table=6; Slippers=6; Pyjamas=6;
      Hangers=4|Coat hanger; Laundry basket=4; Wardrobe mirror=0.5; Posters=5|Poster; Pictures=3|Photos; Plants=2; Window=3; Radiator=3;
      Light=3; Fairy lights=3; Candle=2; Jewellery box=3|Jewellery; Make-up=3; Hairbrush=2; Perfume=2; Shoes=3; Bookcase=3|Bookshelf|Shelf;
      Toys=4; Games console=3|PlayStation|Xbox; Computer=3|Laptop; Headphones=1; Speaker=1; Glass of water=1|Water; Glasses=1; Hot water bottle=2;
      Electric blanket=1; Mattress=6; Headboard=2; Bunk bed=2; Cot=2; Baby monitor=0.5; Night light=1; Pillowcase=2; Cushions=3; Throw=1;
      Ottoman=1; Footstool=0.5; Beanbag=1; Bin=1; Socks=2; Underwear=1; Dressing gown=2; Alarm=1; Diary=1; Bible=0.5; Tissues=1; Dog=1; Cat=1;
      Fan=1; Air conditioning=0.5; Heater=0.5; Ensuite=0.5; Wallpaper=1; Door=1; Wall=0.5; Ceiling=0.5; Floor=0.5; Kids=0.5; Partner=0.5`),

    cq('cn-garden', C, 'Name something you find in a garden', `
      Flowers=56|Flower; Grass=46|Lawn; Tree=40|Trees; Shed=34; Plants=24|Plant; Bench=14|Garden bench; Fence=18; Pond=18; Gnome=18|Garden gnome;
      Lawnmower=16|Mower; Bird=10|Birds; Worm=10|Worms; Bush=12|Shrub|Hedge; Swing=10; Trampoline=12; Barbecue=12|BBQ; Patio=8|Decking;
      Greenhouse=10; Watering can=10; Hose=10|Hosepipe; Spade=8|Shovel; Rake=6; Wheelbarrow=8; Bird feeder=6|Bird table|Bird bath; Slide=6;
      Washing line=8|Clothesline; Weeds=10|Weed; Soil=8|Mud|Dirt; Vegetables=8|Vegetable patch; Roses=6|Rose; Snail=6; Slug=6; Squirrel=5;
      Butterfly=5; Bee=6; Ladybird=3; Spider=3; Fox=3; Hedgehog=3; Frog=2; Robin=3; Cat=3; Dog=3; Stones=2|Rocks|Pebbles; Path=4|Gravel;
      Gate=5; Table=4|Garden table; Chairs=5|Garden chairs|Deckchair; Parasol=3|Umbrella; Fountain=3; Statue=2; Sundial=1; Compost=4|Compost heap;
      Water butt=2; Plant pots=6|Pots|Flower pots; Hanging basket=2; Fruit trees=1|Apple tree; Herbs=2; Seeds=1; Bulbs=1; Paddling pool=3|Pool|Swimming pool;
      Hot tub=3; Football=2|Ball|Goal; Playhouse=2|Wendy house; Climbing frame=1; Sandpit=2; Treehouse=2; Hammock=2; Fire pit=2; Solar lights=1|Lights;
      Wind chimes=1; Scarecrow=1; Garage=1; Bin=2|Wheelie bin|Bins; Bike=1; Washing=0.5; Kids=0.5; Moss=1; Leaves=2; Daisies=1; Dandelions=1;
      Nettles=1; Ivy=1; Strawberries=1; Tomatoes=1; Potatoes=0.5; Sunflowers=1; Tulips=1; Daffodils=1; Hedge trimmer=0.5; Trowel=1; Fork=1;
      Secateurs=0.5; Gloves=0.5; Wellies=0.5; Wall=1; Arch=0.5|Pergola; Gazebo=1; Summer house=1; Conservatory=1; Shed door=0.5; Water feature=1`),

    cq('cn-school', C, 'Name something you find in a school', `
      Teacher=60|Teachers; Desk=46|Desks; Chair=34|Chairs; Whiteboard=32|Board|Blackboard|Chalkboard|Interactive whiteboard; Pupils=24|Students|Children|Kids;
      Books=30|Book|Textbook; Pen=24|Pens; Pencil=26|Pencils; Classroom=18; Headteacher=12|Head teacher|Principal|Headmaster|Headmistress;
      Ruler=16; Rubber=12|Eraser; Computer=14|Computers|Laptop|iPad; Library=12; Playground=14; Hall=8|Assembly hall; Canteen=10|Dining hall|Cafeteria;
      Gym=8|Sports hall; Calculator=8; Bag=6|School bag|Backpack; Uniform=8|School uniform; Paper=8; Glue=6|Glue stick; Scissors=8; Chalk=6;
      Pencil case=8; Exercise book=6|Notebook; Lockers=6|Locker; Bell=8|School bell; Register=4; Projector=4; Clock=4; Toilets=6|Toilet;
      Field=4|Playing field|Football pitch; Science lab=4|Lab|Laboratory; Bunsen burner=4; Globe=3; Map=3; Dictionary=3; Homework=4; Exams=3|Test;
      Lunchbox=4|Packed lunch; Dinner lady=3|Lunch lady; Caretaker=3|Janitor; Secretary=2|Office|Reception; Nurse=2; Coat pegs=2|Pegs; Water fountain=2;
      Sharpener=4|Pencil sharpener; Highlighter=2; Felt tips=2|Markers|Crayons; Paint=2|Paints; Stapler=2; Hole punch=1; Notice board=2|Display board;
      Trophy cabinet=1; Piano=2; Musical instruments=1|Recorder; PE kit=2; Ball=2; Climbing frame=1; Bike shed=1; Car park=1; Gate=1|School gate;
      Fire alarm=1; Fire drill=0.5; Lollipop lady=1|Crossing patrol; Bus=1|School bus; Assembly=2; Detention=1; Timetable=2; Report=0.5; Friends=2;
      Bully=1; Prefect=0.5; Head boy=0.5; Deputy head=1; Teaching assistant=2|TA; Governor=0.5; Parents=0.5; Visitors=0.5; Microscope=1; Test tube=1;
      Goggles=0.5; Skeleton=1; Plants=0.5; Fish tank=0.5|Class pet|Hamster; Coat=0.5; Shoes=0.5; Tie=0.5|School tie; Blazer=0.5; Jumper=0.5`),

    cq('cn-office', C, 'Name something you find in an office', `
      Desk=56; Computer=50|PC|Laptop; Chair=40|Office chair; Printer=34; Phone=30|Telephone; Pen=26|Pens; Paper=24; Stapler=22; Filing cabinet=16;
      Photocopier=14|Copier; Keyboard=12; Mouse=10; Monitor=10|Screen; Paper clips=10|Paper clip; Pencil=10; Calendar=6; Clock=4; Coffee machine=10|Coffee;
      Kettle=6; Water cooler=10; Boss=6|Manager; Colleagues=4|Workers|Staff; Files=8|Folders|Folder; Notepad=8|Notebook|Post-it notes|Post-its|Sticky notes;
      Hole punch=6; Scissors=4; Ruler=2; Rubber=2|Eraser; Sellotape=4|Tape; Envelopes=4|Envelope; Stamps=2; Bin=6|Waste paper basket; Shredder=6;
      Whiteboard=6; Meeting room=4|Boardroom; Plant=6|Plants; Fridge=2; Microwave=2; Kitchen=2; Toilets=0.5; Lift=0.5; Reception=3|Receptionist;
      Fax machine=4|Fax; Scanner=4; Projector=3; Lamp=2; Headset=2|Headphones; Mug=3; Biscuits=1; Cake=0.5; Tea=1; Calculator=4; Diary=2;
      Desk tidy=1; Rubber bands=1|Elastic bands; Drawing pins=1|Pins; Bulldog clips=1; Highlighters=2|Highlighter; Marker pens=1|Markers;
      Notice board=2; Pinboard=0.5; Clipboard=1; In tray=1; Out tray=0.5; Desk lamp=1; Swivel chair=1; Cubicle=2; Partition=0.5; Carpet=0.5;
      Blinds=1; Air conditioning=1; Fire extinguisher=1; First aid kit=1; Coat stand=1; Lockers=0.5; Security pass=1|ID badge|Lanyard; Laptop bag=0.5;
      Cables=0.5|Wires; Charger=1; Printer paper=0.5; Ink cartridge=1|Toner; Spreadsheet=0.5; Emails=1|Email; Stationery=2; Post=1|Mail; Parcel=0.5;
      Calendar planner=0.5; Wall clock=0.5; Office party=0.5; Gossip=0.5; Meeting=1|Meetings; Coffee cup=0.5; Water bottle=0.5; Sofa=0.5; Table=1`),

    cq('cn-beach', C, 'Name something you find at the beach', `
      Sand=70; Sea=52|Ocean|Water; Shells=40|Shell|Seashells; Sandcastle=26; Waves=20|Wave; Seagull=22|Seagulls|Gull; Rocks=16|Rock pools|Rock pool;
      Towel=18|Beach towel; Bucket and spade=20|Bucket|Spade; Pebbles=14|Pebble|Stones; Crab=14|Crabs; Seaweed=16; Sun cream=12|Sunscreen|Suncream;
      Umbrella=12|Beach umbrella|Parasol; Deckchair=12|Deck chair|Sun lounger; Ice cream=16; Sun=12; Starfish=8; Jellyfish=8; Lifeguard=8;
      Surfboard=6|Surfers|Surfing; Beach ball=8|Ball; Windbreak=6; Pier=6; Boats=4|Boat; Swimmers=3|People; Swimsuit=6|Swimming costume|Bikini|Trunks;
      Sunglasses=5; Hat=3|Sun hat; Flip-flops=6|Flip flops; Picnic=4; Fish and chips=4|Chips; Donkey=4|Donkey rides; Kite=4; Dog=4|Dogs; Lighthouse=4;
      Cliffs=4|Cliff; Sand dunes=4|Dunes; Beach hut=4; Driftwood=3; Rubbish=3|Litter; Shark=2; Seal=2; Dolphin=1; Fish=2; Shrimp=1; Mussels=1;
      Limpets=1; Barnacles=1; Rock pool=0.5; Tide=2; Shore=2; Bodyboard=2|Body board; Wetsuit=2; Snorkel=2; Rubber ring=2|Inflatable|Lilo;
      Volleyball=2|Beach volleyball; Frisbee=2; Cricket=1|Beach cricket; Football=1; Sand dollar=1; Coral=1; Palm trees=3|Palm tree; Cocktails=1;
      Café=1|Kiosk; Amusements=1|Arcade; Promenade=2|Prom; Seafront=1; Harbour=1; Sailing=0.5; Jet ski=2; Pedalo=1; Bandstand=0.5; Rock=1|Stick of rock;
      Candyfloss=1; Fish=0.5; Cool box=2|Cooler; Beach bag=1; Book=0.5; Footprints=0.5; Sunburn=0.5; Sunset=0.5; Shade=0.5; Breakwater=1|Groyne;
      Lifeboat=1; Flag=0.5|Red flag; Sandals=1; Spade=0.5; Moat=0.5; Sand dollar=0.5; Cuttlefish bone=0.5; Mermaid's purse=0.5; Sea glass=1`),

    cq('cn-holiday', C, 'Name something you take on holiday', `
      Suitcase=56|Case|Luggage; Passport=56; Sun cream=40|Suncream|Sunscreen|Sun lotion; Swimsuit=32|Swimming costume|Bikini|Trunks|Swimwear|Swimming trunks;
      Sunglasses=34|Shades; Money=34|Cash|Euros|Currency; Clothes=30; Camera=22; Phone=26|Mobile phone; Toothbrush=20; Toothpaste=10; Towel=14|Beach towel;
      Book=16|Books|Kindle; Hat=12|Sun hat; Shoes=8; Flip-flops=12|Flip flops|Sandals; Charger=12|Phone charger; Tickets=12|Plane tickets|Boarding pass;
      Shorts=8; T-shirts=6|T-shirt; Underwear=6|Pants; Socks=4; Pyjamas=4; Dress=3; Jacket=4|Coat; Jumper=2; Toiletries=8|Wash bag; Shampoo=4; Deodorant=4;
      Medicine=4|Medication; Plasters=2; First aid kit=2; Insect repellent=4|Bug spray|Mosquito repellent; Aftersun=4|After sun; Make-up=3;
      Hairbrush=3; Hairdryer=2; Razor=2; Adaptor=6|Travel adaptor|Plug adaptor; Headphones=6|Earphones; Tablet=4|iPad; Laptop=3; Snacks=4|Food;
      Water bottle=3|Water; Pillow=2|Travel pillow; Map=3|Guidebook; Driving licence=3|Licence; Bank card=3|Credit card|Debit card; Wallet=3|Purse;
      Rucksack=4|Backpack|Bag; Holdall=1; Hand luggage=2; Keys=1; Insurance=2|Travel insurance; EHIC=1|GHIC; Visa=2; Family=3|Kids|Children; Partner=2|Wife|Husband;
      Friends=1; Dog=1; Teddy=1; Games=2|Cards|Playing cards; Beach ball=1; Snorkel=2; Goggles=2; Lilo=1|Inflatable; Umbrella=2; Raincoat=1; Boots=1;
      Tent=2; Sleeping bag=2; Sat nav=1; Car=1; Sense of humour=0.5; Smile=0.5; Diary=1; Notebook=0.5; Pen=1; Glasses=1; Contact lenses=1; Jewellery=1;
      Perfume=1; Aftershave=0.5; Swimming goggles=0.5; Toothbrush and toothpaste=0.5; Plastic bags=0.5; Washing powder=0.5; Hand sanitiser=1; Tissues=1`),

    cq('cn-wheels', C, 'Name something that has wheels', `
      Car=72; Bike=56|Bicycle; Bus=46; Lorry=34|Truck; Train=32; Skateboard=26; Scooter=24; Motorbike=26|Motorcycle; Pram=16|Pushchair|Buggy|Stroller;
      Wheelchair=18; Shopping trolley=16|Trolley; Wheelbarrow=16; Tractor=14; Van=14; Roller skates=14|Rollerskates|Rollerblades|Inline skates; Caravan=10;
      Suitcase=10|Wheelie case; Office chair=8|Chair; Aeroplane=10|Plane; Go-kart=8|Go kart|Kart; Tricycle=8|Trike; Unicycle=6; Trailer=6; Taxi=8;
      Tram=6; Ambulance=6; Fire engine=6; Police car=3; Wheelie bin=8|Bin; Toy car=4; Lawnmower=4; Cart=4|Horse and cart; Wagon=3; Carriage=3;
      Chariot=3; Tank=2; Digger=3; Bulldozer=1; Cement mixer=1; Crane=1; Forklift=2; Jeep=1; SUV=1; Quad bike=3; Segway=2; Hoverboard=2;
      Mobility scooter=3; Rollator=1|Walking frame; Hospital bed=1; Trolley bed=0.5; Dolly=1|Sack truck; Pallet truck=0.5; Shopping cart=0.5;
      Golf buggy=2|Golf cart; Sledge=0.5; Clock=1; Watch=0.5; Car wash=0.5; Rubik's cube=0.5; Hamster wheel=1; Ferris wheel=2|Big wheel; Roulette wheel=1;
      Spinning wheel=1; Potter's wheel=1; Water wheel=1; Steering wheel=1; Waterwheel=0.5; Rollercoaster=2; Dodgems=1|Bumper cars; Train set=1;
      Lego car=0.5; Remote control car=2|RC car; Pull-along toy=0.5; Baby walker=1; Highchair=0.5; Desk chair=0.5; TV stand=0.5; Piano=1;
      Bed=0.5|Hospital trolley; Coffee table=0.5; Kitchen island=0.5; Barbecue=1; Hose reel=1; Camera dolly=0.5; Wheelchair ramp=0.5; Rickshaw=2;
      Tuk-tuk=1; Limousine=1|Limo; Monster truck=2; Racing car=3|Formula One car|F1 car; Dragster=0.5; Moped=2; Quad=0.5; Buggy=0.5; Snail=0.5;
      Coach=3; Minibus=1; Double-decker=1; Milk float=1; Ice cream van=2; Hearse=1; Motorhome=2|Camper van|RV; Horsebox=1; Pickup=1; Lorry trailer=0.5`),

    cq('cn-wood', C, 'Name something made of wood', `
      Table=56; Chair=50; Door=40; Pencil=30; Floor=20|Floorboards; Fence=18; Shed=16; Tree house=4|Treehouse; House=10; Bench=12; Desk=14;
      Wardrobe=12; Bed=10; Boat=12|Rowing boat|Canoe; Shelf=10|Shelves|Bookcase; Cupboard=10|Cabinet; Spoon=8|Wooden spoon; Chopping board=8;
      Matches=8|Match|Matchstick; Paper=8; Cricket bat=8|Bat|Baseball bat; Guitar=6; Violin=4; Piano=4; Drum=2; Toys=4|Wooden toys; Blocks=3|Building blocks;
      Log=6|Logs|Firewood; Ladder=5; Gate=5; Stairs=4|Banister; Window frame=4|Window; Skirting board=2; Picture frame=4|Frame; Box=4|Crate; Barrel=3;
      Coffin=4; Ship=4; Raft=3; Pallet=3; Chopsticks=4; Toothpick=3; Lolly stick=3|Ice lolly stick|Popsicle stick; Clothes peg=3|Peg; Broom handle=2|Broom;
      Rolling pin=4; Bowl=2; Plate=1; Fork=0.5; Coat hanger=2|Hanger; Walking stick=3|Cane; Hockey stick=2; Snooker cue=2|Cue; Oar=3|Paddle; Bow=2|Bow and arrow;
      Arrow=1; Spear=1; Totem pole=2; Pier=2; Bridge=2; Cabin=3|Log cabin; Hut=1; Barn=1; Decking=3; Panelling=1; Beam=2; Kitchen=1; Worktop=1; Doorframe=1;
      Clog=3|Clogs; Puppet=2|Pinocchio; Chess set=2|Chess pieces; Jenga=4; Dominoes=1; Domino=0.5; Ruler=2; Spinning top=1; Yo-yo=1; Rocking horse=3;
      Sledge=2; Skis=0.5; Skateboard=2; Surfboard=1; Tennis racket=0.5; Golf tee=1; Clock=1; Sideboard=1; Chest=1; Dresser=1; Stool=3; Rocking chair=2;
      Deckchair=1; Picnic table=1; Trellis=1; Plant pot=0.5; Bird box=2|Bird house; Kennel=1; Hutch=2|Rabbit hutch; Wheel=1|Cartwheel; Cart=1; Carriage=0.5;
      Xylophone=2; Recorder=1; Flute=0.5; Cello=1; Double bass=1; Harp=1; Marimba=0.5; Didgeridoo=1; Spoons=0.5; Bowl and spoon=0.5; Cheeseboard=1;
      Salad bowl=0.5; Pepper mill=0.5; Knife block=1; Spatula=1; Tongs=0.5; Cutlery=0.5; Coaster=1; Placemat=0.5; Tray=1; Wine rack=1; Ladle=0.5; Mallet=1;
      Hammer handle=1|Hammer; Axe handle=1|Axe; Spade handle=0.5; Rake=0.5; Easel=1; Paintbrush=1; Pallet furniture=0.5; Cork=2|Wine cork; Paper bag=0.5;
      Cardboard=2; Tissue=0.5; Charcoal=1; Sawdust=1; Plywood=1; MDF=1; Chipboard=0.5; Stake=1|Fence post|Post; Telegraph pole=2; Sign=0.5; Easter egg box=0.5`),

    cq('cn-flies', C, 'Name something that flies', '', { family: 'cn-flies' }),

    cq('cn-tool', C, 'Name a tool', `
      Hammer=72; Screwdriver=60; Spanner=40|Wrench; Saw=40; Drill=40; Pliers=30; Tape measure=18|Measuring tape; Chisel=14; Axe=14; Sander=6;
      Spirit level=12|Level; Shovel=10|Spade; Rake=8; Mallet=8; Hacksaw=8; Crowbar=8; Scissors=6; Knife=4|Stanley knife|Utility knife; File=6;
      Allen key=8|Hex key; Sandpaper=6; Clamp=6|Vice|Vise; Nail gun=4; Staple gun=4; Glue gun=4; Soldering iron=4; Trowel=4; Pickaxe=6|Pick; Sledgehammer=6;
      Jigsaw=4; Circular saw=3; Chainsaw=6; Angle grinder=4|Grinder; Router=2; Plane=4; Lathe=2; Bradawl=2|Awl; Tin snips=1; Wire cutters=3;
      Wire strippers=1; Multimeter=2; Socket set=3|Socket wrench|Ratchet; Torque wrench=1; Pipe wrench=1|Stillson; Adjustable spanner=2; Mole grips=1;
      Pincers=1; Tweezers=1; Paintbrush=4|Brush; Paint roller=3|Roller; Ladder=4; Stepladder=1; Toolbox=3; Workbench=2; Tape=1|Duct tape|Gaffer tape;
      Nails=3; Screws=3; Bolts=1; Nuts=0.5; Hoe=2; Fork=2|Garden fork; Shears=2; Secateurs=2; Strimmer=2; Lawnmower=3; Leaf blower=2; Hedge trimmer=2;
      Wheelbarrow=2; Pressure washer=2; Jack=2|Car jack; Tyre lever=0.5; Torch=2|Flashlight; Stud finder=1; Laser level=1; Square=1|Set square;
      Protractor=0.5; Ruler=2; Compass=1; Calipers=1|Callipers; Micrometer=0.5; Wrench=0.5; Monkey wrench=1; Impact driver=1; Drill bit=1; Rasp=1;
      Spokeshave=0.5; Hand plane=0.5; Coping saw=1; Fret saw=0.5; Tenon saw=0.5; Bow saw=1; Pruning saw=0.5; Scythe=1; Sickle=1; Machete=1;
      Hatchet=2; Splitting maul=0.5; Wedge=0.5; Pry bar=1; Claw hammer=2; Ball-pein hammer=0.5; Rubber mallet=1; Nail punch=0.5; Centre punch=0.5;
      Hole saw=0.5; Spade bit=0.5; Countersink=0.5; Scraper=1|Paint scraper; Putty knife=1; Caulking gun=1|Sealant gun; Grout float=0.5; Tile cutter=1;
      Plasterer's trowel=0.5; Float=0.5; Bolster=0.5; Cold chisel=0.5; Stanley knife=0.5; Screwdriver set=0.5; Multi-tool=1|Leatherman|Swiss Army knife;
      Spatula=0.5; Whisk=0.5; Corkscrew=0.5; Can opener=0.5; Funnel=0.5; Plunger=1; Plumber's snake=0.5|Drain rod; Blowtorch=2; Welder=2|Welding torch`),

    derive('cn-furniture', C, 'Name a piece of furniture', base('evd-furniture'), {
      top: `Chair=74; Table=70; Sofa=56|Couch|Settee; Bed=56; Wardrobe=34; Desk=28; Chest of drawers=22|Drawers; Bookcase=18|Bookshelf; Stool=16;
        Armchair=18; Cupboard=14; Coffee table=12; Bedside table=10; Dining table=6; Shelf=8; Bench=8; Cabinet=6; Sideboard=6; Beanbag=6;
        Bunk bed=6; Cot=4; Dressing table=5; Mirror=4; TV stand=4; Ottoman=4; Rocking chair=5; Recliner=5; Sofa bed=4; Office chair=4; Dresser=4` }),

    derive('cn-clothing', C, 'Name an item of clothing', base('evd-clothing'), {
      top: `T-shirt=56|Tee|Top; Jeans=50; Socks=46; Jumper=40|Sweater; Trousers=40|Pants; Dress=40; Shirt=38; Coat=36; Jacket=32; Skirt=32;
        Hoodie=26; Hat=28; Shorts=24; Scarf=24; Gloves=22; Shoes=22; Pyjamas=16; Trainers=14|Sneakers; Boots=14; Underwear=12|Pants|Knickers;
        Bra=8; Leggings=8; Blouse=8; Cardigan=10; Suit=8; Tie=8; Dressing gown=6; Swimsuit=6; Bikini=5; Tracksuit=6; Vest=5; Waistcoat=4;
        Raincoat=4; Blazer=4; Cap=5|Baseball cap; Joggers=5; Sweatshirt=4; Tights=4; Belt=4; Beanie=3; Onesie=3; Kilt=3; Sari=2; Kimono=2` }),

    cq('cn-party', C, 'Name something you find at a party', `
      Balloons=52|Balloon; Cake=44|Birthday cake; Music=34; Presents=30|Present|Gifts; Food=26; Drinks=24|Drink; Party bags=10|Party bag; Games=12;
      Crisps=12|Chips; Sandwiches=10; Party poppers=10|Party popper; Streamers=8; Banner=8; Candles=12; Cards=6|Birthday cards; Friends=10|Guests|People;
      DJ=8; Disco=6|Dancing; Bouncy castle=8; Party hats=8|Party hat; Pizza=6; Sweets=6; Jelly=6; Ice cream=6; Sausage rolls=6; Cocktail sausages=4;
      Champagne=6|Prosecco; Beer=6; Wine=6; Cocktails=4; Punch=4; Lemonade=4; Juice=2; Cups=4|Paper cups; Plates=3|Paper plates; Napkins=2; Confetti=6;
      Glitter=2; Fairy lights=3|Lights; Decorations=6; Bunting=3; Piñata=4|Pinata; Musical chairs=4; Pass the parcel=4; Musical statues=2; Magician=3;
      Entertainer=2; Clown=3; Face painting=3; Karaoke=4; Speakers=2; Dance floor=2; Photo booth=2; Fancy dress=3|Costumes; Masks=1; Mirror ball=2|Disco ball;
      Host=1; Birthday girl=1|Birthday boy; Gatecrasher=1; Neighbours=0.5; Police=0.5; Noise=1; Mess=2; Hangover=1; Bin bags=1; Ice=1|Ice bucket;
      Dip=2|Dips; Nibbles=2|Snacks; Canapés=2; Vol-au-vents=1; Cheese and pineapple=1|Cheese on sticks; Cupcakes=3; Biscuits=1; Party rings=2;
      Chocolate=2; Popcorn=2; Hot dogs=2; Burgers=1; Barbecue=2; Buffet=4; Chips and dip=1; Fizzy drinks=2|Pop; Shots=2; Spirits=1|Vodka|Gin|Rum;
      Bubbles=1; Smoke machine=1; Glow sticks=2; Sparklers=2; Fireworks=2; Candles on cake=0.5; Happy Birthday=2|Singing; Speech=1; Toast=1;
      Invitations=2|Invites; Thank-you cards=0.5; Gift bags=0.5; Wrapping paper=1; Party blowers=2|Blowers|Party horns; Kazoo=0.5; Cake knife=0.5`),

    cq('cn-funfair', C, 'Name something you find at a funfair', `
      Dodgems=38|Bumper cars; Ferris wheel=40|Big wheel; Rollercoaster=40|Roller coaster; Candyfloss=34|Cotton candy; Carousel=26|Merry-go-round|Gallopers;
      Waltzer=16; Helter-skelter=16|Helter skelter; Hook-a-duck=16|Hook a duck|Duck game; Coconut shy=14; Ghost train=14; Toffee apple=12|Candy apple;
      Hot dogs=12|Hot dog; Burgers=6; Prizes=8|Prize; Teddy bear=6|Cuddly toy|Soft toys; Goldfish=6; Haunted house=6; Hall of mirrors=8|House of mirrors;
      Doughnuts=10|Donuts; Popcorn=10; Chips=4; Ice cream=6; Rides=8; Teacups=8|Tea cups|Spinning teacups; Bouncy castle=4; Slide=4|Big slide;
      Darts=4|Darts game; Shooting gallery=4|Rifle range|Shooting; Claw machine=4|Grabber|Claw; Arcade=3|Amusements; Tickets=4|Tokens; Crowds=2|People;
      Lights=3; Music=3; Noise=0.5; Screaming=0.5; Fortune teller=4; Clowns=3|Clown; Strongman=2|High striker|Test your strength; Hoopla=4|Ring toss;
      Tin can alley=2|Knock down cans; Balloons=3; Face painting=2; Mud=0.5; Rain=0.5; Generator=0.5; Caravans=0.5; Travellers=0.5; Showmen=1; Booths=0.5;
      Swing ride=2|Chair swing|Swing boats; Pirate ship=4; Drop tower=3|Freefall; Twister=1; Octopus=1; Miami=1|Miami ride; Superbowl=0.5; Wall of death=1;
      Log flume=3; Go-karts=2; Trampolines=1; Bungee=1; Zorb=0.5; Fun house=2|Crooked house; Big dipper=1; Ghost ride=0.5; Train ride=1|Kiddie rides;
      Brandy snaps=0.5; Nougat=1; Rock=1; Fudge=1; Slush=2|Slushie|Slush Puppie; Candy=1|Sweets; Churros=1; Crêpes=1; Funnel cake=1; Corn dog=1;
      Fish and chips=0.5; Burger van=1; Toilets=0.5; Queue=0.5; Dizzy=0.5; Sick=0.5; Stomach ache=0.5; Pickpockets=0.5; Money=0.5; Teenagers=0.5`),
  ];
};

/** Name something that flies: birds that fly, flying insects, aircraft and everything else. */
export function fliesAnswers(base) {
  const birds = base('open-birds').answers.filter(a => !FLIGHTLESS.has(normalise(a.c))).map(a => ({ ...a, al: [...a.al], w: Math.min(a.w, 2) }));
  const objects = answersFrom(`
    Bird=60|Birds; Plane=60|Aeroplane|Airplane|Aircraft; Helicopter=40; ${FLYING_BUGS}; Kite=24; Bat=24; Rocket=20; Drone=18; Balloon=14|Hot air balloon;
    Eagle=16; Glider=10|Hang glider; Jet=10; Paper aeroplane=8|Paper plane; Superman=8|Superheroes; Owl=8; Pigeon=8; Seagull=6|Gull; Robin=4; Crow=4;
    Parrot=4; Duck=3; Swan=3; Hawk=4; Falcon=3; Frisbee=6; Spaceship=4|Spacecraft|Space shuttle; UFO=6|Flying saucer; Dragon=6; Fairy=4|Fairies;
    Peter Pan=3; Santa=4|Father Christmas|Santa's sleigh|Sleigh; Reindeer=3|Rudolph; Witch=4|Broomstick; Pegasus=2; Angel=2; Cupid=1; Phoenix=1; Harry Potter=1;
    Airship=4|Blimp|Zeppelin; Parachute=4; Paraglider=3|Paragliding; Microlight=1; Biplane=1; Seaplane=1; Jumbo jet=2; Concorde=2; Fighter jet=2; Spitfire=1;
    Satellite=2; Missile=2; Bullet=1; Arrow=2; Dart=1; Ball=2; Boomerang=3; Shuttlecock=2; Golf ball=1; Cricket ball=0.5; Paper=0.5; Leaves=2|Leaf;
    Feather=2; Dandelion seeds=2|Seeds; Sycamore seeds=1|Helicopter seeds; Pollen=1; Dust=1; Snow=1|Snowflakes; Bubbles=2; Smoke=1; Flags=2|Flag; Time=6;
    Flying fish=3; Flying squirrel=3; Sugar glider=1; Pterodactyl=3|Pterosaur; Flying fox=1; Flying lemur=0.5; Flying snake=0.5; Gliding frog=0.5; Insect=1;
    Fly=0.5; Bee=0.5; Pilot=1; Astronaut=1; Bird of prey=1; Flock=0.5; Starling=1; Swallow=2; Swift=1; Bluebird=1; Hummingbird=2; Dove=2|Doves;
    Chicken=1; Goose=2|Geese; Vulture=2; Heron=1; Stork=2; Pelican=1; Albatross=1; Woodpecker=1; Kingfisher=1; Magpie=1; Blackbird=1; Sparrow=2;
    Firework=2|Fireworks|Rocket firework; Sky lantern=1|Chinese lantern; Model aeroplane=1; Remote control plane=0.5; Quadcopter=0.5; Jetpack=1; Hoverboard=0.5;
    Magic carpet=1|Flying carpet; Mary Poppins=1; Dumbo=1; Tinkerbell=1|Tinker Bell; Buzz Lightyear=0.5; Iron Man=1; Thor=0.5; Batman=0.5; Spider-Man=0.5;
    Wonder Woman=0.5; Hawkeye=0.5; Mosquitoes=0.5; Rumours=0.5; Sparks=1; Embers=0.5; Ash=0.5; Seeds=0.5; Kite surfer=0.5`);
  return [birds, objects];
}
