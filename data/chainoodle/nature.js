// Chainoodle bank: Animals & Nature. Weights = estimated % of casual players naming it in 30 s.
import { cq, derive, answersFrom } from './format.js';
import { normalise } from '../../js/engine/match.js';

const C = 'Animals & Nature';

const BUGS = `
  Spider=52; Ant=46; Bee=42|Honeybee|Honey bee; Fly=36|Housefly|House fly; Ladybird=30|Ladybug|Lady bird; Beetle=28; Worm=30|Earthworm;
  Butterfly=28; Wasp=28; Slug=24; Snail=22; Caterpillar=20; Mosquito=20|Mozzie; Cockroach=18|Roach; Centipede=16; Millipede=12;
  Moth=14; Woodlouse=12|Woodlice|Pill bug|Slater; Earwig=10; Grasshopper=12; Cricket=8; Dragonfly=10; Flea=10; Tick=6; Louse=5|Lice|Nits;
  Termite=5; Stick insect=6; Praying mantis=6|Mantis; Scorpion=8; Maggot=6; Gnat=5; Midge=4; Hornet=6; Bumblebee=8|Bumble bee;
  Daddy long legs=10|Crane fly|Daddy-long-legs; Silverfish=4; Aphid=3|Greenfly|Blackfly; Firefly=3|Lightning bug; Glow-worm=2|Glow worm;
  Weevil=2; Stag beetle=4; Dung beetle=3; Cicada=3; Locust=4; Bedbug=4|Bed bug; Horsefly=3|Horse fly|Cleg; Bluebottle=3; Fruit fly=3;
  Mayfly=2; Damselfly=2; Leech=3; Tarantula=5; Black widow=3; Money spider=2; Harvestman=1; Mite=2|Dust mite; Larva=2|Larvae;
  Grub=2; Lacewing=1; Shield bug=1|Stink bug; Water boatman=1; Pond skater=1; Cockchafer=1|Maybug|May bug; Scarab=1|Scarab beetle;
  Bug=2; Insect=1; Tapeworm=1; Roundworm=0.5; Flatworm=0.5; Leafhopper=0.5; Thrips=0.5|Thunderfly; Sawfly=0.5; Hoverfly=1; Caddis fly=0.5;
  Wolf spider=1; House spider=1; Funnel-web spider=1|Funnel web; Redback=1|Redback spider; Huntsman spider=1; Jumping spider=0.5;
  Orb weaver=0.5; Garden spider=0.5; Cellar spider=0.5; Whip scorpion=0.5; Velvet ant=0.5; Fire ant=1; Army ant=0.5; Bullet ant=0.5;
  Carpenter bee=0.5; Mason bee=0.5; Yellowjacket=1|Yellow jacket; Bot fly=0.5; Tsetse fly=1; Sandfly=0.5; Blowfly=0.5; Cluster fly=0.5;
  Boatman=0.5; Backswimmer=0.5; Water beetle=0.5; Diving beetle=0.5; Rhinoceros beetle=1; Hercules beetle=1; Goliath beetle=0.5;
  Longhorn beetle=0.5; Click beetle=0.5; Ground beetle=0.5; Ladybug larva=0.5; Mealworm=1; Waxworm=0.5; Silkworm=2; Inchworm=1;
  Bagworm=0.5; Bookworm=0.5; Woodworm=1; Clothes moth=0.5; Hawk moth=0.5; Atlas moth=0.5; Luna moth=0.5; Monarch butterfly=1|Monarch;
  Red admiral=1; Peacock butterfly=0.5; Cabbage white=1; Painted lady=0.5; Swallowtail=0.5; Brimstone=0.5; Tortoiseshell=0.5;
  Bed bugs=0.5; Head lice=1; Chigger=0.5; Springtail=0.5; Bristletail=0.5; Booklouse=0.5; Earthworms=0.5; Velvet worm=0.5;
  Pseudoscorpion=0.5; Camel spider=1; Sun spider=0.5; Katydid=0.5; Mole cricket=0.5; Cave cricket=0.5; Wētā=0.5|Weta; Walking stick=0.5;
  Leaf insect=1; Assassin bug=0.5; Water strider=0.5; Whitefly=0.5; Scale insect=0.5; Mealybug=0.5; Antlion=0.5; Dobsonfly=0.5;
  Snakefly=0.5; Scorpionfly=0.5; Stonefly=0.5; Caddisfly=0.5; Woodlouse spider=0.5; Wasp spider=0.5; Zebra spider=0.5`;

const FARM = `
  Cow=70|Cattle; Pig=64; Sheep=62; Horse=50; Chicken=50|Hen; Goat=42; Duck=36; Donkey=22; Turkey=16; Goose=14; Llama=10; Alpaca=10;
  Rabbit=6; Cat=5; Dog=8|Sheepdog; Bull=14; Ox=4|Oxen; Lamb=10; Calf=5; Piglet=5; Cockerel=6|Rooster|Cock; Pony=6; Mule=4; Bee=2|Bees;
  Ostrich=2; Deer=1.5; Buffalo=2|Water buffalo; Yak=1.5; Camel=1; Emu=1; Guinea fowl=1.5; Quail=1.5; Pheasant=1; Ram=4; Ewe=4; Sow=3;
  Boar=2; Heifer=2; Bullock=1.5; Foal=2; Kid=1; Chick=4; Duckling=2; Gosling=1; Steer=1; Billy goat=1.5; Nanny goat=1.5; Cockerels=0.5;
  Hog=1; Swine=0.5; Mare=1; Stallion=1; Gelding=0.5; Shire horse=1; Shetland pony=1; Highland cow=2; Jersey cow=1|Jersey; Friesian=1|Holstein;
  Hereford=0.5; Angus=0.5|Aberdeen Angus; Texel=0.5; Merino=0.5; Suffolk sheep=0.5; Herdwick=0.5; Gloucester Old Spot=0.5; Tamworth=0.5;
  Saddleback=0.5; Berkshire pig=0.5; Large White=0.5; Pot-bellied pig=0.5; Rhode Island Red=0.5; Leghorn=0.5; Bantam=1; Silkie=0.5;
  Muscovy duck=0.5; Indian Runner duck=0.5; Aylesbury duck=0.5; Peacock=1; Peahen=0.5; Pigeon=0.5; Dove=0.5; Trout=0.5; Salmon=0.5;
  Fish=0.5; Mink=0.5; Chinchilla=0.5; Ferret=0.5; Snail=0.5; Worm=0.5; Barn owl=1|Owl; Mouse=1; Rat=1; Fox=0.5; Farm cat=0.5;
  Collie=1|Border collie; Kelpie=0.5; Working dog=0.5; Guinea pig=1; Hamster=0.5; Reindeer=1; Bison=0.5; Zebu=0.5; Wild boar=0.5`;

const PETS = `
  Dog=74|Puppy; Cat=72|Kitten; Rabbit=50|Bunny; Hamster=46; Goldfish=36; Guinea pig=36; Fish=24; Budgie=20|Budgerigar|Parakeet;
  Parrot=18; Tortoise=18; Snake=16; Lizard=12; Gerbil=14; Mouse=12; Rat=10; Ferret=8; Turtle=10; Horse=10; Pony=6; Chinchilla=6;
  Hedgehog=4; Bearded dragon=5; Gecko=4|Leopard gecko; Iguana=3; Axolotl=4; Stick insect=4; Tarantula=4|Spider; Chicken=5|Hen; Duck=2;
  Canary=4; Cockatiel=3; Cockatoo=2; Frog=3; Hermit crab=2; Chameleon=3; Pig=2|Micro pig|Pot-bellied pig; Goat=1.5; Degu=1; Corn snake=1;
  Python=1.5|Royal python|Ball python; Terrapin=1; Lovebird=1; Finch=1; Pigeon=1; Dove=0.5; Sugar glider=1; Rabbit and guinea pig=0.5;
  Tropical fish=1.5; Koi=1.5|Koi carp; Betta=1|Siamese fighting fish; Guppy=1; Neon tetra=0.5; Angelfish=0.5; Snail=1|Giant African land snail;
  Scorpion=0.5; Ant farm=0.5|Ants; Sea monkeys=1; Crab=0.5; Shrimp=0.5; Newt=1; Salamander=1; Toad=0.5; Skink=0.5; Monitor lizard=0.5;
  Boa constrictor=0.5; King snake=0.5; Milk snake=0.5; Mynah bird=0.5; Macaw=1; African grey=1; Conure=0.5; Quail=0.5; Alpaca=0.5;
  Llama=0.5; Donkey=1; Sheep=0.5; Cow=0.5; Mini horse=0.5; Fennec fox=0.5; Skunk=0.5; Raccoon=0.5; Capybara=0.5; Monkey=1;
  Owl=0.5; Hawk=0.5; Falcon=0.5; Bat=0.5; Millipede=0.5; Cockroach=0.5|Hissing cockroach; Praying mantis=0.5; Jellyfish=0.5;
  Labrador=1; Spaniel=0.5; Terrier=0.5; Persian cat=0.5; Siamese cat=0.5; Mice=0.5; Dwarf hamster=0.5; Syrian hamster=0.5`;

const AFRICA = `
  Lion=74; Elephant=70; Giraffe=64; Zebra=60; Hippo=48|Hippopotamus; Rhino=46|Rhinoceros; Cheetah=40; Leopard=34; Gorilla=30;
  Crocodile=26; Hyena=24; Chimpanzee=18|Chimp; Wildebeest=16|Gnu; Meerkat=16; Warthog=14; Buffalo=12|Cape buffalo; Antelope=12;
  Gazelle=10; Impala=8; Baboon=12; Ostrich=10; Flamingo=6; Vulture=6; Jackal=5; Mongoose=4; Okapi=4; Lemur=5; Kudu=3; Springbok=4;
  Oryx=2; Eland=2; Wild dog=3|African wild dog|Painted dog; Aardvark=3; Pangolin=3; Porcupine=2; Honey badger=3; Serval=1.5; Caracal=1;
  Secretary bird=1; Mandrill=2; Bonobo=1.5; Chameleon=3; Cobra=2; Black mamba=3|Mamba; Python=2; Dik-dik=1; Gerenuk=0.5; Topi=0.5;
  Hartebeest=0.5; Sable antelope=0.5; Bushbaby=1|Galago; Colobus monkey=1|Colobus; Vervet monkey=1; Hornbill=1; Marabou stork=0.5;
  Monkey=4; Snake=2; Tortoise=1; Fennec fox=1; Camel=2; Dromedary=0.5; Addax=0.5; Barbary macaque=0.5; Nile crocodile=1; Nile monitor=0.5;
  African grey parrot=1|African grey; Lovebird=0.5; Weaver bird=0.5; Shoebill=1; Crowned crane=0.5; Fish eagle=1|African fish eagle;
  Bat-eared fox=0.5; Aardwolf=0.5; Civet=0.5; Genet=0.5; Klipspringer=0.5; Steenbok=0.5; Duiker=0.5; Bongo=0.5; Nyala=0.5; Waterbuck=0.5;
  Reedbuck=0.5; Puku=0.5; Lechwe=0.5; Roan antelope=0.5; Grant's gazelle=0.5; Thomson's gazelle=0.5; Hyrax=0.5|Rock hyrax; Elephant shrew=0.5;
  Termite=0.5; Tsetse fly=0.5; Dung beetle=0.5; Scorpion=0.5; Puff adder=0.5; Boomslang=0.5; Gaboon viper=0.5; Rock python=0.5;
  White rhino=0.5; Black rhino=0.5; Mountain gorilla=0.5; Pygmy hippo=0.5; Ethiopian wolf=0.5; Gelada=0.5; Drill=0.5; Ground squirrel=0.5;
  Spotted hyena=0.5; Striped hyena=0.5; Barbary lion=0.5; Cape fur seal=0.5; African penguin=0.5|Jackass penguin; Great white shark=0.5`;

const TREES = `
  Oak=72; Pine=46; Birch=30|Silver birch; Willow=30|Weeping willow; Ash=22; Maple=26; Beech=18; Elm=16; Palm=26|Palm tree;
  Apple=16|Apple tree; Cherry=14|Cherry blossom; Fir=16; Spruce=12; Yew=10; Holly=10; Cedar=10; Redwood=10|Sequoia|Giant sequoia;
  Sycamore=12; Chestnut=8|Sweet chestnut; Horse chestnut=8|Conker tree; Lime=4|Linden; Poplar=8; Eucalyptus=8|Gum tree; Baobab=5;
  Olive=6; Magnolia=4; Monkey puzzle=5; Rowan=4|Mountain ash; Hawthorn=4; Larch=4; Cypress=5; Plane=4|London plane; Alder=3; Hazel=3;
  Juniper=2; Bonsai=3; Christmas tree=6; Cork oak=1; Banana=2; Coconut palm=2; Date palm=1.5; Lemon=1.5; Orange=1.5; Pear=1.5; Plum=1.5;
  Peach=1; Fig=1.5; Walnut=3; Hickory=1.5; Aspen=2; Cottonwood=1; Dogwood=1; Elder=2|Elderflower; Blackthorn=1; Crab apple=1; Laburnum=1;
  Lilac=0.5; Hornbeam=1.5; Whitebeam=0.5; Field maple=0.5; Japanese maple=1; Silver fir=0.5; Douglas fir=1; Scots pine=2; Norway spruce=0.5;
  Leylandii=1|Leyland cypress; Monterey cypress=0.5; Bamboo=1; Mahogany=2; Teak=2; Ebony=1; Rosewood=0.5; Balsa=1; Sandalwood=1; Rubber tree=1;
  Banyan=1; Mango=1; Acacia=2; Jacaranda=1; Tulip tree=0.5; Sweetgum=0.5; Ginkgo=1|Maidenhair tree; Cedar of Lebanon=0.5; Bristlecone pine=0.5;
  Joshua tree=1; Dragon tree=0.5; Kauri=0.5; Mangrove=1; Tamarind=0.5; Neem=0.5; Cinnamon=0.5; Cacao=0.5|Cocoa tree; Coffee=0.5;
  Avocado=0.5; Almond=1; Pecan=0.5; Macadamia=0.5; Pistachio=0.5; Cashew=0.5; Mulberry=1; Medlar=0.5; Quince=0.5; Damson=0.5;
  Wych elm=0.5; English oak=0.5; Holm oak=0.5; Red oak=0.5; White oak=0.5; Sessile oak=0.5; Weeping birch=0.5; Black poplar=0.5;
  Lombardy poplar=0.5; Box=1|Boxwood; Privet=0.5; Laurel=1|Bay laurel; Strawberry tree=0.5; Judas tree=0.5; Catalpa=0.5; Paulownia=0.5`;

const WEATHER = `
  Rain=72; Snow=66; Sun=52|Sunshine|Sunny; Wind=46|Windy; Fog=36|Foggy; Hail=34; Thunder=34|Thunderstorm; Lightning=30; Storm=34;
  Cloud=24|Cloudy|Clouds; Sleet=22; Drizzle=16; Mist=14; Frost=16; Hurricane=20; Tornado=22; Rainbow=10; Ice=8|Icy; Heatwave=8|Heat;
  Blizzard=10; Gale=6; Monsoon=6; Typhoon=5; Cyclone=5; Drought=4; Flood=4; Humidity=3|Humid; Overcast=4; Showers=4|Shower;
  Downpour=3; Breeze=4; Smog=3; Haze=2; Dew=2; Black ice=2; Freezing rain=2; Snowstorm=3; Sandstorm=2; Dust storm=1; Hot=2;
  Cold=3; Warm=1; Freezing=2; Thaw=1; Sunshower=1; Cloudburst=0.5; Squall=1; Whirlwind=1; Waterspout=0.5; Hailstorm=1; Ice storm=0.5;
  Heat haze=0.5; Fair=0.5; Clear=1|Clear skies; Grey=0.5; Muggy=1; Close=0.5; Chilly=1; Bitter=0.5; Mild=1; Scorching=0.5; Wet=1; Dry=1;
  Stormy=0.5; Thundery=0.5; Spitting=1; Bucketing=0.5; Pouring=0.5; Sunny spells=1; Bright=0.5; Gusts=1|Gusty; Jet stream=0.5; Low pressure=0.5;
  High pressure=0.5; Front=0.5|Cold front|Warm front; Northern lights=0.5|Aurora; Hoar frost=0.5; Rime=0.5; Graupel=0.5; Snow flurries=1|Flurries;
  Slush=1; Mizzle=0.5; Smirr=0.5; Haar=0.5; Sea fret=0.5; Indian summer=0.5; El Niño=0.5; La Niña=0.5; Polar vortex=0.5; Derecho=0.5;
  Microburst=0.5; Supercell=0.5; Tropical storm=1; Mistral=0.5; Sirocco=0.5; Chinook=0.5; Föhn=0.5; Bora=0.5; Harmattan=0.5`;

function byLetter(letter, ...lists) {
  const L = letter.toLowerCase();
  return lists.flat().filter(a => normalise(a.c).startsWith(L))
    .map(a => ({ ...a, al: a.al.filter(x => normalise(x).startsWith(L)) }));
}

export const nature = (base) => {
  const animals = base('open-animals'), birds = base('open-birds'), sea = base('open-sea'), dogs = base('open-dogbreeds');
  const pool = [animals.answers, birds.answers, sea.answers, answersFrom(BUGS), answersFrom(FARM), answersFrom(AFRICA), dogs.answers];
  const letterQ = (letter, top) => {
    const q = derive(`cn-animal-${letter.toLowerCase()}`, C, `Name an animal beginning with ${letter}`, { id: 'open-animals+birds+sea+bugs', answers: byLetter(letter, ...pool) },
      { top, family: 'cn-animal-letter', src: 'Chainoodle list built on the animal, bird, sea-life, bug and dog-breed lists' });
    q.answers = q.answers.filter(a => normalise(a.c).startsWith(letter.toLowerCase()));
    return q;
  };
  return [
    derive('cn-animal', C, 'Name an animal', animals, {
      top: `Dog=72; Cat=70; Lion=62; Elephant=60; Tiger=52; Giraffe=46; Monkey=40; Horse=38; Cow=34; Pig=30; Bear=30; Zebra=28; Sheep=26;
        Rabbit=26; Mouse=20; Snake=22; Fox=20; Wolf=18; Kangaroo=18; Panda=16; Penguin=16; Shark=14; Dolphin=14; Whale=12; Gorilla=12;
        Hippo=12|Hippopotamus; Rhino=10|Rhinoceros; Crocodile=12; Cheetah=10; Leopard=8; Koala=10; Eagle=6; Owl=6; Chicken=8; Duck=8;
        Goat=8; Deer=8; Frog=8; Squirrel=8; Hedgehog=6; Bird=4; Fish=4; Hamster=5; Camel=6; Donkey=5; Badger=4; Otter=4; Sloth=4; Llama=4`,
      add: `Kitten=1; Puppy=1; Bunny=1; Pony=2; Bull=2; Ape=2; Chimp=2|Chimpanzee; Spider=2; Bee=2; Butterfly=2; Ant=2` }),
    letterQ('S', `Snake=60; Sheep=55; Shark=50; Squirrel=45; Spider=40; Seal=35; Swan=30; Sloth=30; Snail=25; Skunk=20; Starfish=15;
      Scorpion=15; Salmon=15; Slug=12; Seahorse=12; Sparrow=12; Squid=12; Stingray=10; Seagull=10|Gull; Sea lion=8; Stoat=5; Stork=5;
      Sardine=5; Shrimp=6; Stick insect=4; Starling=4; Salamander=6; Snow leopard=6; Swordfish=4; Stag=5; Shrew=4; Swallow=5; Sea otter=3;
      Sea turtle=3; Springbok=3; Stag beetle=3; Saint Bernard=2; Sheepdog=2; Shetland pony=2; Siamese cat=1; Sun bear=2; Swift=2; Snowy owl=3`),
    letterQ('B', `Bear=56; Bat=42; Bee=40; Butterfly=34; Buffalo=24; Badger=24; Beaver=22; Baboon=20; Bull=16; Budgie=14|Budgerigar;
      Beetle=14; Bison=12; Blackbird=9; Blue whale=10; Boar=8|Wild boar; Bumblebee=6; Bunny=5; Barn owl=4; Bald eagle=4; Brown bear=4;
      Black bear=3; Blue tit=4; Buzzard=4; Bobcat=4; Barracuda=4; Boa constrictor=3; Bearded dragon=3; Bulldog=3; Beagle=3; Bonobo=2;
      Bush baby=2; Bird=4; Bloodhound=1; Bactrian camel=1; Bighorn sheep=1; Bass=1; Bream=1; Bongo=1; Border collie=2; Boxer=1; Bullfrog=2`),
    letterQ('C', `Cat=62; Cow=52; Crocodile=42; Camel=34; Cheetah=32; Chicken=30; Chimpanzee=24|Chimp; Crab=22; Caterpillar=12; Cockroach=10;
      Cobra=10; Chameleon=12; Crow=10; Coyote=8; Chipmunk=8; Cougar=6; Canary=6; Cockatoo=6; Cricket=6; Clownfish=5; Cod=5; Chinchilla=5;
      Capybara=5; Centipede=5; Caribou=4; Cuckoo=4; Condor=3; Calf=3; Cockerel=3; Crane=3; Crayfish=2; Cuttlefish=2; Clam=2; Collie=2;
      Corgi=2; Chihuahua=2; Carp=2; Catfish=2; Chaffinch=2; Cocker spaniel=1; Caracal=1; Civet=1; Coati=1; Cassowary=1; Coot=1; Curlew=1`),
    derive('cn-dog-breed', C, 'Name a dog breed', dogs, {
      top: `Labrador=62|Lab|Labrador Retriever; Poodle=40; German Shepherd=38|Alsatian; Golden Retriever=36|Golden retriever|Retriever;
        Bulldog=34|British Bulldog|English Bulldog; Dalmatian=30; Chihuahua=30; Beagle=26; Pug=26; Dachshund=22|Sausage dog|Wiener dog;
        Husky=24|Siberian Husky; Rottweiler=20; Jack Russell=18|Jack Russell Terrier; French Bulldog=18|Frenchie; Border Collie=16|Collie;
        Great Dane=16; Cocker Spaniel=12|Spaniel; Springer Spaniel=8; Boxer=12; Greyhound=14; Terrier=10; Yorkshire Terrier=10|Yorkie;
        Staffordshire Bull Terrier=10|Staffie|Staffy|Staffordshire; Shih Tzu=10; Doberman=10|Dobermann|Doberman Pinscher; Pit Bull=8|Pitbull;
        Corgi=8; Whippet=6; Saint Bernard=8|St Bernard; Cockapoo=8; Labradoodle=6; Pomeranian=6; Old English Sheepdog=6|Sheepdog;
        Bloodhound=4; Basset Hound=4; Schnauzer=4; Westie=4|West Highland Terrier; Scottie=3|Scottish Terrier; Maltese=3; Akita=3;
        Shar Pei=3; Chow Chow=3; Great Pyrenees=1; Bernese Mountain Dog=3; Newfoundland=3; Irish Wolfhound=3; Afghan Hound=3;
        Cavalier King Charles Spaniel=4|King Charles Spaniel|Cavalier; Bichon Frise=3; Lhasa Apso=2; Samoyed=3; Malamute=3|Alaskan Malamute;
        Weimaraner=3; Vizsla=2; Shiba Inu=3; Mastiff=3; Bull Terrier=3; Airedale=2; Setter=2|Irish Setter|Red Setter; Pointer=2;
        Sheltie=2|Shetland Sheepdog; Papillon=1.5; Pekingese=2; Boston Terrier=2; Cane Corso=2; Rhodesian Ridgeback=2; Lurcher=2;
        Cockerpoo=0.5; Puggle=1; Cavapoo=2; Maltipoo=1; Goldendoodle=2; Sprocker=1; Jug=0.5; Chorkie=0.5; Pomsky=1` }),
    derive('cn-bird', C, 'Name a bird', birds, {
      top: `Robin=40; Eagle=40; Owl=38; Penguin=30; Parrot=32; Pigeon=30; Sparrow=26; Crow=22; Blackbird=18; Swan=20; Duck=20; Ostrich=16;
        Flamingo=18; Peacock=16|Peafowl; Seagull=18|Gull; Hawk=12; Hummingbird=10; Falcon=10; Kingfisher=8; Woodpecker=8; Toucan=8;
        Pelican=8; Magpie=10; Blue tit=8; Starling=6; Wren=5; Swallow=6; Dove=8; Chicken=8; Goose=8; Puffin=6; Goldfinch=4; Cuckoo=4;
        Raven=5; Pheasant=4; Turkey=6; Heron=4; Vulture=5; Emu=5; Kiwi=4; Budgie=6|Budgerigar; Canary=4; Stork=4; Kookaburra=2; Albatross=3` }),
    derive('cn-sea-creature', C, 'Name something that lives in the sea', sea, {
      top: `Shark=62; Fish=36; Whale=50; Dolphin=46; Octopus=36; Jellyfish=30; Crab=32; Starfish=24; Seahorse=22; Turtle=20|Sea turtle;
        Lobster=18; Squid=16; Seal=16; Stingray=14; Coral=8; Clownfish=10|Nemo; Sea urchin=6; Eel=8; Shrimp=8|Prawn; Oyster=6; Orca=8|Killer whale;
        Mussel=5; Clam=5; Blue whale=6; Tuna=6; Sea anemone=4|Anemone; Seaweed=6; Walrus=4; Sea lion=4; Penguin=4; Cod=4; Scallop=3;
        Barnacle=2; Sea cucumber=3; Plankton=3; Krill=2; Humpback whale=2; Narwhal=3; Manatee=2; Sea otter=3; Salmon=3; Mackerel=2; Plaice=1;
        Hammerhead shark=3|Hammerhead; Great white shark=4|Great white; Swordfish=3; Pufferfish=3|Blowfish; Angelfish=2; Lionfish=1.5; Manta ray=3` }),
    cq('cn-creepy-crawly', C, 'Name a bug or creepy-crawly', BUGS, { family: 'cn-bugs' }),
    cq('cn-farm-animal', C, 'Name a farm animal', FARM),
    cq('cn-pet', C, 'Name a pet', PETS),
    cq('cn-african-animal', C, 'Name an African animal', AFRICA),
    derive('cn-flower', C, 'Name a flower', base('open-flowers'), {
      top: `Rose=72; Tulip=46; Daisy=40; Sunflower=36; Lily=30; Daffodil=30; Orchid=20; Poppy=18; Bluebell=14; Carnation=12; Lavender=12;
        Dandelion=12; Buttercup=10; Violet=8; Pansy=8; Lilac=6; Iris=6; Marigold=6; Chrysanthemum=5; Hydrangea=5; Peony=4; Snowdrop=5;
        Geranium=4; Crocus=4; Primrose=4; Forget-me-not=4; Foxglove=3; Sweet pea=3; Honeysuckle=3; Jasmine=3; Magnolia=2; Lotus=3;
        Water lily=2; Cherry blossom=2; Hibiscus=2; Dahlia=3; Gerbera=2; Freesia=2; Begonia=2; Petunia=2; Fuchsia=2; Lupin=2` }),
    cq('cn-tree', C, 'Name a type of tree', TREES, { suf: ['tree'] }),
    cq('cn-weather', C, 'Name a type of weather', WEATHER),
  ];
};
