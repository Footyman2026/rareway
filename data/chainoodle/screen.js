// Chainoodle bank: Film, TV & Books, and Music. Weights = estimated % of casual players naming it in 30 s.
import { cq, derive } from './format.js';

const F = 'Film, TV & Books';
const M = 'Music';

export const screen = (base) => [
  cq('cn-disney-film', F, 'Name a Disney film', `
    The Lion King=58|Lion King; Frozen=54; Aladdin=40; Beauty and the Beast=38; The Little Mermaid=36|Little Mermaid; Snow White=30|Snow White and the Seven Dwarfs;
    Cinderella=32; Toy Story=30; The Jungle Book=28|Jungle Book; Bambi=22; Dumbo=20; Pinocchio=18; Moana=20; Tangled=18; Mulan=18;
    101 Dalmatians=18|One Hundred and One Dalmatians|Dalmatians; Peter Pan=16; Sleeping Beauty=16; Lady and the Tramp=14; Finding Nemo=16;
    Encanto=14; Coco=10; Zootopia=8|Zootropolis; Pocahontas=10; Hercules=8; Tarzan=8; Lilo & Stitch=10|Lilo and Stitch|Stitch; Monsters, Inc.=10|Monsters Inc;
    Up=8; Cars=8; The Incredibles=8|Incredibles; Inside Out=8; Ratatouille=6; WALL-E=5|Wall-E; Brave=6; Big Hero 6=5; Wreck-It Ralph=5;
    The Aristocats=8|Aristocats; Robin Hood=6; Alice in Wonderland=8; The Princess and the Frog=6; Mary Poppins=10; Fantasia=6; The Fox and the Hound=4;
    The Hunchback of Notre Dame=5|Hunchback of Notre Dame; The Emperor's New Groove=4; The Rescuers=3; Winnie the Pooh=5; Bolt=3; Frozen II=4|Frozen 2;
    Raya and the Last Dragon=3; Wish=2; Moana 2=2; Zootopia 2=1|Zootropolis 2; Pirates of the Caribbean=6; Hocus Pocus=4; The Parent Trap=3; Freaky Friday=3;
    Enchanted=3; High School Musical=4; Herbie=2|The Love Bug; Bedknobs and Broomsticks=3; Pete's Dragon=2; Honey, I Shrunk the Kids=2; The Santa Clause=2;
    Cool Runnings=2; The Mighty Ducks=1; Holes=1; Tron=1; National Treasure=1; The Princess Diaries=2; Maleficent=3; Cruella=2; Descendants=2;
    The Nightmare Before Christmas=3|Nightmare Before Christmas; Who Framed Roger Rabbit=1; Monsters University=2; Finding Dory=3; A Bug's Life=3;
    Toy Story 2=1; Toy Story 3=1; Toy Story 4=1; Cars 2=1; Cars 3=1; Incredibles 2=1; Inside Out 2=2; The Good Dinosaur=1; Onward=1; Soul=1; Luca=1;
    Turning Red=1; Lightyear=1; Elemental=1; Elio=0.5; Oliver & Company=1|Oliver and Company; The Great Mouse Detective=1; The Black Cauldron=0.5;
    The Sword in the Stone=3|Sword in the Stone; The Rescuers Down Under=0.5; Atlantis: The Lost Empire=1|Atlantis; Treasure Planet=1; Brother Bear=1;
    Home on the Range=0.5; Chicken Little=1; Meet the Robinsons=1; Dinosaur=0.5; Fantasia 2000=0.5; Strange World=0.5; Mufasa: The Lion King=1|Mufasa;
    Mary Poppins Returns=1; Saving Mr. Banks=0.5; Into the Woods=1; Christopher Robin=1; Alice Through the Looking Glass=0.5; Tomorrowland=0.5;
    Oz the Great and Powerful=0.5; Jungle Cruise=1; Haunted Mansion=0.5; The Muppets=1; Muppets Most Wanted=0.5; Disenchanted=0.5; Hocus Pocus 2=0.5;
    Peter Pan & Wendy=0.5; Old Yeller=0.5; Swiss Family Robinson=0.5; 20,000 Leagues Under the Sea=0.5; The Shaggy Dog=0.5; Flubber=0.5;
    The Absent-Minded Professor=0.5; Escape to Witch Mountain=0.5; The Black Hole=0.5; George of the Jungle=0.5; Inspector Gadget=0.5; Air Bud=0.5;
    Remember the Titans=0.5; Miracle=0.5; Bridge to Terabithia=0.5; Prince of Persia=0.5; John Carter=0.5; The Lone Ranger=0.5; A Wrinkle in Time=0.5;
    The Nutcracker and the Four Realms=0.5; Camp Rock=1; Hannah Montana: The Movie=0.5; Teen Beach Movie=0.5; Zombies=0.5; Halloweentown=0.5;
    The Lion King II: Simba's Pride=1|Lion King 2|Simba's Pride; A Goofy Movie=1; DuckTales the Movie=0.5; The Tigger Movie=1; Piglet's Big Movie=0.5;
    Return to Never Land=0.5; Tinker Bell=1; Planes=1; The Jungle Book 2=0.5; Cinderella II=0.5; Mulan II=0.5; Bambi II=0.5; Lilo & Stitch 2=0.5;
    The Little Mermaid II=0.5; Aladdin and the King of Thieves=0.5; The Return of Jafar=0.5; Kronk's New Groove=0.5; Teacher's Pet=0.5;
    Beauty and the Beast: The Enchanted Christmas=0.5; Pocahontas II=0.5; The Fox and the Hound 2=0.5; Brother Bear 2=0.5; 101 Dalmatians II=0.5;
    The Many Adventures of Winnie the Pooh=1; Make Mine Music=0.5; Saludos Amigos=0.5; The Three Caballeros=0.5; Melody Time=0.5; Fun and Fancy Free=0.5;
    The Adventures of Ichabod and Mr. Toad=0.5; Song of the South=0.5; So Dear to My Heart=0.5; Pollyanna=0.5; Summer Magic=0.5; The Happiest Millionaire=0.5;
       Cheaper by the Dozen=0.5;  `,
  { reject: 'Shrek;Madagascar;Despicable Me;Minions;Kung Fu Panda;Ice Age;The Simpsons Movie' }),

  cq('cn-superhero', F, 'Name a superhero', `
    Superman=66; Batman=66; Spider-Man=62|Spiderman; Iron Man=46; Wonder Woman=38; Captain America=34; Hulk=34|The Hulk|Incredible Hulk; Thor=32;
    The Flash=20|Flash; Black Panther=18; Black Widow=16; Aquaman=14; Wolverine=16; Captain Marvel=10; Doctor Strange=10|Dr Strange; Ant-Man=10|Antman;
    Hawkeye=8; Green Lantern=8; Deadpool=12; Robin=10; Catwoman=6; Supergirl=6; Batgirl=4; Storm=4; Cyclops=3; Jean Grey=2|Phoenix; Professor X=3|Charles Xavier;
    Rogue=2; Gambit=2; Beast=1; Iceman=1; Nightcrawler=1; Colossus=1; Jubilee=0.5; Silver Surfer=3; Fantastic Four=2; Mister Fantastic=1|Mr Fantastic;
    Invisible Woman=1|Sue Storm; Human Torch=2; The Thing=2|Thing; Daredevil=4; Punisher=2; Luke Cage=1; Jessica Jones=1; Iron Fist=1; Moon Knight=1;
    Shang-Chi=1; Scarlet Witch=4|Wanda; Vision=2; Falcon=2; Winter Soldier=1|Bucky; War Machine=1; Star-Lord=2|Star Lord; Gamora=1; Groot=3; Rocket=2|Rocket Raccoon;
    Drax=1; Nebula=0.5; Mantis=0.5; She-Hulk=2; Ms. Marvel=1|Kamala Khan; Wasp=1; Shazam=3|Captain Marvel (DC); Cyborg=2; Martian Manhunter=1; Green Arrow=2;
    Nightwing=1; Batwoman=1; Hawkgirl=1; Hawkman=0.5; Zatanna=0.5; Raven=1; Starfire=1; Beast Boy=1; Blue Beetle=1; Booster Gold=0.5; Atom=0.5;
    Plastic Man=0.5; Swamp Thing=0.5; Constantine=0.5; Static Shock=0.5; Black Canary=1; Huntress=0.5; Harley Quinn=2; Watchmen=0.5; Rorschach=1;
    Doctor Manhattan=1; Hellboy=3; Spawn=2; The Incredibles=2|Mr. Incredible|Mr Incredible; Elastigirl=1; Frozone=1; Dash=0.5; Violet=0.5; Buzz Lightyear=0.5;
    Teenage Mutant Ninja Turtles=2|Ninja Turtles; He-Man=2; She-Ra=1; Power Rangers=2; Captain Planet=1; Danger Mouse=1; Bananaman=1; Super Ted=1|SuperTed;
    Mighty Mouse=0.5; Underdog=0.5; Kick-Ass=0.5; Hancock=1; Megamind=0.5; Invincible=1; Omni-Man=0.5; Homelander=1; Starlight=0.5; The Tick=0.5;
    Judge Dredd=1; Captain Britain=0.5; Miles Morales=1; Spider-Woman=1|Spider-Gwen|Ghost-Spider; Venom=2; Ghost Rider=2; Blade=2; Nick Fury=1; Loki=1;
    Elektra=1; Psylocke=0.5; Cable=0.5; Domino=0.5; X-Men=1; Avengers=1; Justice League=1; Ironheart=0.5; Echo=0.5; Kate Bishop=0.5; Yellowjacket=0.5;
    Captain Atom=0.5; Steel=0.5; Kid Flash=0.5; Aqualad=0.5; Firestorm=0.5; Black Lightning=0.5; Vixen=0.5; Mister Miracle=0.5; Big Barda=0.5`,
  { reject: 'Joker;Thanos;Lex Luthor;Magneto' }),

  cq('cn-cartoon', F, 'Name a cartoon character', `
    Mickey Mouse=54|Mickey; Bugs Bunny=38; SpongeBob SquarePants=36|SpongeBob|Spongebob; Homer Simpson=30|Homer; Bart Simpson=26|Bart; Scooby-Doo=26|Scooby Doo;
    Tom=20|Tom and Jerry|Tom Cat; Jerry=18|Jerry Mouse; Donald Duck=24; Goofy=18; Minnie Mouse=16|Minnie; Pluto=10; Daffy Duck=14; Tweety=12|Tweety Pie;
    Road Runner=10; Wile E. Coyote=8|Wile E Coyote; Porky Pig=8; Sylvester=8; Fred Flintstone=10|Fred; Barney Rubble=4; Popeye=10; Garfield=10; Snoopy=10;
    Charlie Brown=6; Peppa Pig=14|Peppa; George Pig=3; Bluey=10; Bingo=2; Shrek=8; Winnie the Pooh=10|Pooh Bear|Winnie-the-Pooh; Tigger=6; Piglet=4; Eeyore=4;
    Marge Simpson=8|Marge; Lisa Simpson=8|Lisa; Maggie Simpson=4|Maggie; Mr. Burns=2; Patrick Star=6|Patrick; Squidward=4; Mr. Krabs=2; Pikachu=10; Ash Ketchum=2;
    Sonic the Hedgehog=6|Sonic; Super Mario=6|Mario; Luigi=2; Dora the Explorer=6|Dora; Postman Pat=6; Fireman Sam=5; Bob the Builder=6; Thomas the Tank Engine=6|Thomas;
    Wallace=4; Gromit=4; Shaun the Sheep=3; Danger Mouse=3; Penfold=1; Roger Rabbit=2; Jessica Rabbit=2; Betty Boop=3; Felix the Cat=3; Woody Woodpecker=4;
    Pink Panther=4; Yogi Bear=4; Boo-Boo=1; Huckleberry Hound=1; Top Cat=2; Scrappy-Doo=1; Shaggy=3; Velma=2; Daphne=1; Fred Jones=0.5; Snagglepuss=0.5;
    Inspector Gadget=2; Captain Caveman=1; Dick Dastardly=1; Muttley=1; Penelope Pitstop=1; Hong Kong Phooey=1; Speedy Gonzales=2; Pepé Le Pew=2|Pepe Le Pew;
    Foghorn Leghorn=1; Elmer Fudd=2; Yosemite Sam=1; Marvin the Martian=1; Taz=2|Tasmanian Devil; Lola Bunny=0.5; Stewie Griffin=3|Stewie; Peter Griffin=3;
    Brian Griffin=1; Eric Cartman=3|Cartman; Kenny=2; Stan Marsh=1; Kyle Broflovski=1; Rick Sanchez=2|Rick; Morty Smith=2|Morty; Bender=2; Fry=1; Leela=1;
    Hank Hill=0.5; Bob Belcher=0.5; Tina Belcher=0.5; Finn the Human=1; Jake the Dog=1; Ben 10=2; Dexter=1; Johnny Bravo=1; Courage the Cowardly Dog=1;
    Powerpuff Girls=1|Blossom|Bubbles|Buttercup; Ed, Edd n Eddy=0.5; Phineas=1; Ferb=1; Perry the Platypus=1; Kim Possible=1; Hey Arnold=0.5; Rugrats=1|Tommy Pickles;
    Doug=0.5; Arthur=1; Clifford=1; Caillou=0.5; Paw Patrol=2|Chase|Marshall|Skye; Ben and Holly=1; Hey Duggee=2|Duggee;  Noddy=3; Big Ears=1;
    Rupert Bear=2; Paddington=3; Pingu=3; Mr. Men=2|Mr Tickle|Mr Happy; Bagpuss=2; The Clangers=1; Morph=2; Captain Pugwash=1; Roobarb=0.5; Henry's Cat=0.5;
    Dennis the Menace=2; Gnasher=1; Desperate Dan=1; Asterix=2; Obelix=1; Tintin=3; Snowy=1; Lucky Luke=0.5; The Smurfs=3|Smurf|Papa Smurf|Smurfette;
    Moomin=2; Astro Boy=0.5; Doraemon=1; Totoro=2; Hello Kitty=2; Simba=4; Nemo=3; Dory=3; Woody=4; Buzz Lightyear=4; Elsa=4; Olaf=3; Stitch=3; Dumbo=2;
    Bambi=2; Ariel=2; Aladdin=1; Genie=1; Baloo=2; Mowgli=1; Pinocchio=2; Jiminy Cricket=1; Cinderella=1; Snow White=1; Tinker Bell=2; Peter Pan=2; Captain Hook=1;
    Lightning McQueen=3; Mater=1; Sulley=2; Mike Wazowski=2; Shrek's Donkey=0.5|Donkey; Puss in Boots=1; Gru=2; Minions=3|Minion; Po=1|Kung Fu Panda;
    Garfield's Odie=0.5|Odie; Heathcliff=0.5; Casper=2; Richie Rich=0.5; Alvin=1|Alvin and the Chipmunks; Chip 'n' Dale=1|Chip and Dale; Scrooge McDuck=2;
    Huey, Dewey and Louie=1; Darkwing Duck=0.5; Gummi Bears=0.5; Care Bears=1; My Little Pony=1; Thundercats=1|Lion-O; He-Man=1; Skeletor=1; Optimus Prime=1;
    Teenage Mutant Ninja Turtles=2|Leonardo|Donatello|Raphael|Michelangelo; Splinter=0.5; Fred Basset=0.5; Andy Capp=0.5; Calvin=0.5|Calvin and Hobbes; Hobbes=0.5`),

  cq('cn-harry-potter', F, 'Name a Harry Potter character', `
    Harry Potter=54|Harry; Hermione Granger=52|Hermione; Ron Weasley=50|Ron; Dumbledore=46|Albus Dumbledore; Voldemort=40|Lord Voldemort|Tom Riddle|You-Know-Who;
    Hagrid=36|Rubeus Hagrid; Snape=34|Severus Snape; Draco Malfoy=28|Draco|Malfoy; Sirius Black=18|Sirius; Dobby=18; Neville Longbottom=14|Neville;
    Ginny Weasley=12|Ginny; Luna Lovegood=10|Luna; McGonagall=10|Minerva McGonagall|Professor McGonagall; Fred Weasley=8|Fred; George Weasley=8|George;
    Bellatrix Lestrange=8|Bellatrix; Lupin=6|Remus Lupin; Hedwig=6; Cedric Diggory=6|Cedric; Dudley Dursley=6|Dudley; Vernon Dursley=4|Uncle Vernon;
    Petunia Dursley=3|Aunt Petunia; Lucius Malfoy=4|Lucius; Mrs Weasley=4|Molly Weasley; Mr Weasley=3|Arthur Weasley; Percy Weasley=2|Percy; Bill Weasley=1;
    Charlie Weasley=1;  Lily Potter=3; James Potter=3; Wormtail=2|Peter Pettigrew; Dolores Umbridge=6|Umbridge; Gilderoy Lockhart=3|Lockhart;
    Mad-Eye Moody=4|Moody|Alastor Moody; Tonks=3|Nymphadora Tonks; Kingsley Shacklebolt=1; Cho Chang=3; Seamus Finnigan=2|Seamus; Dean Thomas=1; Lavender Brown=1;
    Crabbe=2; Goyle=2; Pansy Parkinson=1; Argus Filch=3|Filch; Mrs Norris=2; Nearly Headless Nick=2; Moaning Myrtle=4|Myrtle; Peeves=2; Fluffy=2; Aragog=2;
    Buckbeak=3; Fawkes=2; Crookshanks=2; Scabbers=2;  Nagini=2; Griphook=1; Kreacher=2; Winky=1; Firenze=0.5; Grawp=1; Fang=1;
    Professor Flitwick=2|Flitwick; Professor Sprout=1|Sprout; Professor Trelawney=2|Trelawney; Slughorn=2|Horace Slughorn; Quirrell=2|Professor Quirrell;
    Madam Hooch=1; Madam Pomfrey=1; Madam Pince=0.5; Professor Binns=0.5; Grindelwald=2|Gellert Grindelwald; Newt Scamander=2; Fleur Delacour=2|Fleur;
    Viktor Krum=2|Krum; Cornelius Fudge=1|Fudge; Rufus Scrimgeour=0.5; Barty Crouch=1; Rita Skeeter=2; Xenophilius Lovegood=0.5; Aberforth Dumbledore=1;
    Ariana Dumbledore=0.5; Fenrir Greyback=1;  Narcissa Malfoy=1; Scorpius Malfoy=0.5; Albus Severus Potter=0.5; Teddy Lupin=0.5; Oliver Wood=2;
    Katie Bell=0.5; Angelina Johnson=0.5; Lee Jordan=0.5; Ernie Macmillan=0.5; Hannah Abbott=0.5; Colin Creevey=1; Dennis Creevey=0.5; Romilda Vane=0.5;
    Cormac McLaggen=0.5; Marcus Flint=0.5; Zacharias Smith=0.5; Mundungus Fletcher=1; Dedalus Diggle=0.5; Arabella Figg=0.5|Mrs Figg; Hepzibah Smith=0.5;
    The Fat Lady=0.5; Sorting Hat=2; Dementor=1; Gregorovitch=0.5; Ollivander=2; Madam Rosmerta=0.5; Stan Shunpike=0.5; Ernie Prang=0.5; Bathilda Bagshot=0.5;
     Godric Gryffindor=1; Salazar Slytherin=1; Helga Hufflepuff=0.5; Rowena Ravenclaw=0.5; Bloody Baron=0.5; Fat Friar=0.5; Grey Lady=0.5;
     Regulus Black=0.5; Andromeda Tonks=0.5; Ted Tonks=0.5; Amos Diggory=0.5; Ludo Bagman=0.5; Igor Karkaroff=0.5; Madame Maxime=1;
    Gabrielle Delacour=0.5;    Errol=1;  Norbert=1; Pigwidgeon=0.5; Trevor=1|Trevor the toad; Hokey=0.5`),

  cq('cn-star-wars', F, 'Name a Star Wars character', `
    Darth Vader=60|Vader|Anakin Skywalker|Anakin; Luke Skywalker=50|Luke; Yoda=50|Baby Yoda; Han Solo=44|Han; Princess Leia=40|Leia|Leia Organa;
    Chewbacca=40|Chewie; R2-D2=34|R2D2|Artoo; C-3PO=32|C3PO|Threepio; Obi-Wan Kenobi=32|Obi-Wan|Obi Wan|Ben Kenobi; Darth Maul=14; Jabba the Hutt=14|Jabba;
    Emperor Palpatine=12|Palpatine|The Emperor|Darth Sidious; Boba Fett=12; Stormtrooper=10; Rey=10; Kylo Ren=10|Ben Solo; BB-8=8|BB8; Finn=6; Poe Dameron=4|Poe;
    Lando Calrissian=6|Lando; Padmé Amidala=6|Padme|Padmé; Jar Jar Binks=8|Jar Jar; Qui-Gon Jinn=4|Qui-Gon; Mace Windu=4; Count Dooku=4|Dooku; General Grievous=4|Grievous;
    Ewok=4|Ewoks|Wicket; Grogu=6; The Mandalorian=6|Mandalorian|Din Djarin|Mando; Jango Fett=2; Ahsoka Tano=3|Ahsoka; Admiral Ackbar=2|Ackbar; Wedge Antilles=1;
    Greedo=2; Jyn Erso=1; Cassian Andor=1|Andor; K-2SO=1; Chirrut Îmwe=0.5; Saw Gerrera=0.5; Grand Moff Tarkin=2|Tarkin; Captain Phasma=1; Snoke=2; Rose Tico=1;
    Maz Kanata=1; General Hux=1|Hux; Watto=1; Sebulba=1; Shmi Skywalker=0.5; Owen Lars=1|Uncle Owen; Beru Lars=0.5; Bail Organa=0.5; Mon Mothma=0.5;
    Nien Nunb=0.5; Bossk=0.5; IG-88=0.5; Dengar=0.5; Max Rebo=0.5; Salacious Crumb=0.5; Bib Fortuna=0.5; Rancor=1; Wampa=1; Tauntaun=1; Porg=1|Porgs;
    Jawa=2|Jawas; Tusken Raider=1|Sand People;  Clone trooper=2|Clones; Battle droid=1; Darth Plagueis=0.5; Kit Fisto=0.5; Plo Koon=0.5; Ki-Adi-Mundi=0.5;
    Shaak Ti=0.5; Aayla Secura=0.5; Luminara Unduli=0.5; Asajj Ventress=0.5; Savage Opress=0.5; Cad Bane=1; Captain Rex=1|Rex; Hondo Ohnaka=0.5; Kanan Jarrus=0.5;
    Ezra Bridger=0.5; Hera Syndulla=0.5; Sabine Wren=0.5; Zeb=0.5; Chopper=0.5; Grand Admiral Thrawn=1|Thrawn; Moff Gideon=1; Bo-Katan=0.5; Cara Dune=0.5;
    Greef Karga=0.5; IG-11=0.5; Fennec Shand=0.5; Cobb Vanth=0.5; Kuiil=0.5; Bix Caleen=0.5; Luthen Rael=0.5; Dedra Meero=0.5; Syril Karn=0.5; Kino Loy=0.5;
    Lor San Tekka=0.5; DJ=0.5; Zorii Bliss=0.5; Babu Frik=0.5; Jannah=0.5; Allegiant General Pryde=0.5; Vice Admiral Holdo=0.5|Holdo; Qi'ra=0.5; Tobias Beckett=0.5;
    L3-37=0.5; Enfys Nest=0.5; Dryden Vos=0.5; Orson Krennic=0.5|Krennic; Bodhi Rook=0.5; Baze Malbus=0.5; Galen Erso=0.5; Lyra Erso=0.5; Cal Kestis=0.5;
    Darth Revan=0.5|Revan; Darth Bane=0.5; Starkiller=0.5; Mara Jade=0.5; Biggs Darklighter=0.5; Porkins=0.5; Gonk droid=0.5; Mouse droid=0.5`),

  cq('cn-simpsons', F, 'Name a Simpsons character', `
    Homer Simpson=62|Homer; Bart Simpson=58|Bart; Marge Simpson=52|Marge; Lisa Simpson=50|Lisa; Maggie Simpson=40|Maggie; Mr. Burns=26|Montgomery Burns|Burns;
    Ned Flanders=24|Flanders|Ned; Moe Szyslak=16|Moe; Krusty the Clown=14|Krusty; Barney Gumble=10|Barney; Milhouse Van Houten=14|Milhouse; Apu=10|Apu Nahasapeemapetilon;
    Abe Simpson=8|Grampa|Grandpa Simpson|Abe; Smithers=10|Waylon Smithers; Chief Wiggum=10|Clancy Wiggum|Wiggum; Ralph Wiggum=10|Ralph; Principal Skinner=10|Skinner|Seymour Skinner;
    Sideshow Bob=10; Nelson Muntz=8|Nelson; Patty Bouvier=4|Patty; Selma Bouvier=4|Selma; Groundskeeper Willie=6|Willie; Mrs. Krabappel=4|Edna Krabappel;
    Comic Book Guy=4; Otto Mann=3|Otto; Lenny Leonard=4|Lenny; Carl Carlson=3|Carl; Dr. Hibbert=3|Doctor Hibbert; Dr. Nick=2|Dr Nick Riviera; Itchy=2; Scratchy=2;
    Itchy and Scratchy=1; Santa's Little Helper=4; Snowball II=1|Snowball; Kent Brockman=2; Mayor Quimby=2|Quimby; Fat Tony=2; Troy McClure=3; Lionel Hutz=2;
    Hans Moleman=2; Cletus=2; Professor Frink=2|Frink; Disco Stu=1; Rainier Wolfcastle=1|McBain; Sideshow Mel=1; Superintendent Chalmers=1|Chalmers; Lunchlady Doris=0.5;
    Jimbo Jones=1; Dolph=0.5; Kearney=0.5; Martin Prince=2|Martin; Sherri and Terri=1; Database=0.5; Rod Flanders=1|Rod; Todd Flanders=1|Todd; Maude Flanders=1|Maude;
    Reverend Lovejoy=2|Lovejoy; Helen Lovejoy=1; Bleeding Gums Murphy=1; Kang=1; Kodos=1; Blinky=0.5; Gil=1|Gil Gunderson; Duffman=1; Agnes Skinner=1;
    Mona Simpson=1; Herb Powell=0.5; Lurleen Lumpkin=0.5; Squeaky-Voiced Teen=0.5; Bumblebee Man=1; Captain McCallister=1|Sea Captain; Old Jewish Man=0.5;
    Crazy Cat Lady=1; Manjula=0.5; Luann Van Houten=0.5; Kirk Van Houten=0.5; Mr. Largo=0.5; Ms. Hoover=0.5; Jasper=0.5; Snake=0.5|Snake Jailbird;
    Lou=0.5; Eddie=0.5; Artie Ziff=0.5; Frank Grimes=0.5|Grimey; Ling Bouvier=0.5; Jacqueline Bouvier=0.5; Plopper=1|Spider-Pig; Mr. Teeny=0.5; Poochie=0.5;
    Radioactive Man=0.5; Fallout Boy=0.5; Drederick Tatum=0.5; Arnie Pye=0.5; Brandine=0.5; Ruth Powers=0.5; Allison Taylor=0.5; Wendell=0.5; Uter=0.5; Lewis=0.5`),

  cq('cn-fairy-tale', F, 'Name a fairy tale', `
    Cinderella=60; Snow White=46|Snow White and the Seven Dwarfs; Little Red Riding Hood=44|Red Riding Hood; Hansel and Gretel=36|Hansel & Gretel;
    Jack and the Beanstalk=36|Jack & the Beanstalk; Goldilocks and the Three Bears=34|Goldilocks|The Three Bears; Rapunzel=32; Sleeping Beauty=30;
    Beauty and the Beast=24; The Three Little Pigs=26|Three Little Pigs; The Little Mermaid=16|Little Mermaid; Rumpelstiltskin=14; The Frog Prince=12|Frog Prince;
    The Ugly Duckling=12|Ugly Duckling; The Gingerbread Man=12|Gingerbread Man; The Princess and the Pea=10|Princess and the Pea; The Elves and the Shoemaker=6;
    The Emperor's New Clothes=8|Emperor's New Clothes; Thumbelina=6; The Snow Queen=4; Puss in Boots=6; Pinocchio=6; Peter Pan=4; Aladdin=6; Ali Baba=2|Ali Baba and the Forty Thieves;
    Tom Thumb=3; The Little Match Girl=3; Three Billy Goats Gruff=8|Billy Goats Gruff; Chicken Licken=3|Henny Penny|Chicken Little; The Pied Piper of Hamelin=4|Pied Piper;
    The Twelve Dancing Princesses=2; Bluebeard=1; The Steadfast Tin Soldier=1; The Golden Goose=2; The Tortoise and the Hare=4; The Boy Who Cried Wolf=4;
    The Little Red Hen=3; Dick Whittington=3; The Fisherman and His Wife=1; Snow-White and Rose-Red=0.5; The Wolf and the Seven Young Goats=1; Town Musicians of Bremen=1;
    The Brave Little Tailor=1; King Thrushbeard=0.5; Mother Holle=0.5; The Juniper Tree=0.5; Jack the Giant Killer=1; East of the Sun and West of the Moon=0.5;
    The Nightingale=0.5; The Red Shoes=1; The Tinderbox=0.5; Diamonds and Toads=0.5; The Six Swans=0.5; The Goose Girl=0.5; Stone Soup=1; The Magic Porridge Pot=2;
    The Enormous Turnip=2; Momotaro=0.5; Rose Red=0.5; The Water of Life=0.5; Sinbad=1|Sinbad the Sailor; The Frog King=0.5; 
    Little Thumb=0.5; The Snow Maiden=0.5; Vasilisa the Beautiful=0.5; Baba Yaga=1; The Firebird=0.5; The Sleeping Princess=0.5; Tattercoats=0.5; Molly Whuppie=0.5;
    Kate Crackernuts=0.5; Tam Lin=0.5; The Selkie Wife=0.5; The Salmon of Knowledge=0.5; Fionn mac Cumhaill=0.5; The Children of Lir=0.5; 
    The Wild Swans=0.5; The Shepherdess and the Chimney Sweep=0.5; The Happy Prince=1; The Selfish Giant=1; The Velveteen Rabbit=1; The Lion and the Mouse=2;
    The Fox and the Grapes=1; The Ant and the Grasshopper=2; The Goose That Laid the Golden Eggs=1; The Three Wishes=1; The Magic Flute=0.5`),

  cq('cn-nursery-rhyme', F, 'Name a nursery rhyme', `
    Twinkle Twinkle Little Star=56|Twinkle Twinkle|Twinkle, Twinkle, Little Star; Humpty Dumpty=50; Baa Baa Black Sheep=46|Baa Baa; Jack and Jill=40;
    Hickory Dickory Dock=32|Hickory Dickory; Mary Had a Little Lamb=30; Old MacDonald Had a Farm=30|Old MacDonald; Incy Wincy Spider=26|Itsy Bitsy Spider|Incy Wincy|Itsy Bitsy;
    Row, Row, Row Your Boat=22|Row Row Row Your Boat|Row Your Boat; The Wheels on the Bus=24|Wheels on the Bus; Hey Diddle Diddle=20; Little Bo Peep=18|Little Bo-Peep;
    Little Miss Muffet=18; Ring a Ring o' Roses=18|Ring Around the Rosie|Ring a Ring a Roses; London Bridge Is Falling Down=14|London Bridge; Pop Goes the Weasel=10;
    Three Blind Mice=16; Sing a Song of Sixpence=8; Old King Cole=8; Hot Cross Buns=6; Pat-a-Cake=6|Pat a cake; This Little Piggy=8|This Little Piggy Went to Market;
    Rock-a-bye Baby=10|Rock a bye baby|Hush-a-bye Baby; Georgie Porgie=8; Little Jack Horner=6; Mary, Mary, Quite Contrary=6|Mary Mary Quite Contrary;
    Polly Put the Kettle On=4; Ding Dong Bell=4; The Grand Old Duke of York=8|Grand Old Duke of York; Oranges and Lemons=4; Wee Willie Winkie=4; Simple Simon=2;
    Old Mother Hubbard=4; There Was an Old Woman Who Lived in a Shoe=3|Old Woman Who Lived in a Shoe; Little Boy Blue=3; Jack Sprat=3; Five Little Ducks=6;
    Ten Green Bottles=4; Head, Shoulders, Knees and Toes=8|Heads Shoulders Knees and Toes|Head Shoulders Knees and Toes; If You're Happy and You Know It=6;
    Hush, Little Baby=2; Lavender's Blue=1; Pease Pudding Hot=1; Doctor Foster=2; Goosey Goosey Gander=2; I'm a Little Teapot=6|Little Teapot;
    Five Little Monkeys=4; The Muffin Man=3|Do You Know the Muffin Man; Here We Go Round the Mulberry Bush=3|Mulberry Bush; One, Two, Buckle My Shoe=4|One Two Buckle My Shoe;
    Rain, Rain, Go Away=3|Rain Rain Go Away; Bobby Shafto=1; Yankee Doodle=2; Little Tommy Tucker=1; Tom, Tom, the Piper's Son=1; Hickety Pickety=0.5;
    Pussy Cat, Pussy Cat=2|Pussycat Pussycat; Ladybird, Ladybird=1; Jack Be Nimble=2; Cock a Doodle Doo=1; Higgledy Piggledy=0.5; Diddle Diddle Dumpling=1;
    The Owl and the Pussycat=2; Two Little Dickie Birds=1; Round and Round the Garden=3; The Farmer's in His Den=2|Farmer's in the Den; Oh Dear, What Can the Matter Be=0.5;
    Baby Shark=4; Five Little Speckled Frogs=2; Miss Polly Had a Dolly=2; Wind the Bobbin Up=2;  
    Sleeping Bunnies=1;  Alphabet Song=2|ABC|The Alphabet Song; Bingo=2|There Was a Farmer Had a Dog; Old Grey Mare=0.5; This Old Man=2;
    Frère Jacques=3|Frere Jacques|Are You Sleeping; Here Is the Church=0.5;  Little Robin Redbreast=0.5; See Saw Margery Daw=1|See Saw;
    Solomon Grundy=1; Monday's Child=1; Lucy Locket=1; Tweedledum and Tweedledee=0.5; Peter Piper=1; Hark, Hark, the Dogs Do Bark=0.5;  Teddy Bear, Teddy Bear=1`),

  cq('cn-bond-film', F, 'Name a James Bond film', `
    Goldfinger=36; Skyfall=34; Casino Royale=32; Dr. No=24|Dr No|Doctor No; From Russia with Love=20; Thunderball=16; GoldenEye=20|Golden Eye; No Time to Die=18;
    The Spy Who Loved Me=14|Spy Who Loved Me; Moonraker=14; Live and Let Die=16; Die Another Day=14; Spectre=14; Quantum of Solace=12; The World Is Not Enough=10;
    Tomorrow Never Dies=10; You Only Live Twice=10; Diamonds Are Forever=10; Octopussy=10; A View to a Kill=8; The Man with the Golden Gun=10|Man with the Golden Gun;
    For Your Eyes Only=8; Licence to Kill=6|License to Kill; The Living Daylights=6|Living Daylights; On Her Majesty's Secret Service=6; Never Say Never Again=3`,
  { family: 'cn-bond' }),

  // ── Music ──
  derive('cn-instrument', M, 'Name a musical instrument', base('open-instruments'), {
    top: `Piano=70; Guitar=70; Drums=60|Drum|Drum kit; Violin=54; Trumpet=44; Flute=40; Saxophone=32|Sax; Cello=24; Clarinet=24; Harp=20;
      Bass guitar=12|Bass; Keyboard=12; Recorder=16; Trombone=16; Ukulele=12; Tuba=12; Harmonica=10; Electric guitar=8; Double bass=6; Viola=6; Oboe=6;
      Accordion=6; Banjo=6; Bagpipes=8; Organ=6; Xylophone=8; Triangle=8; Tambourine=8; Bassoon=4; French horn=4|Horn; Mandolin=3; Cymbals=4; Glockenspiel=3;
      Maracas=3; Castanets=2; Bongos=2; Sitar=2; Didgeridoo=3; Harpsichord=2; Synthesizer=2|Synth` }),

  cq('cn-christmas-song', M, 'Name a Christmas song', `
    Jingle Bells=56; Silent Night=36; White Christmas=32; Last Christmas=34; All I Want for Christmas Is You=32|All I Want for Christmas;
    Rudolph the Red-Nosed Reindeer=30|Rudolph; Fairytale of New York=22; Do They Know It's Christmas?=16|Do They Know It's Christmas|Feed the World;
    Merry Xmas Everybody=12|Merry Christmas Everybody; Away in a Manger=16; Deck the Halls=14; We Wish You a Merry Christmas=18; O Come, All Ye Faithful=10|O Come All Ye Faithful|Adeste Fideles;
    Hark! The Herald Angels Sing=10|Hark the Herald Angels Sing; Frosty the Snowman=10; Let It Snow=12|Let It Snow! Let It Snow! Let It Snow!; Santa Claus Is Coming to Town=12|Santa Claus Is Comin' to Town;
    Jingle Bell Rock=10; Rockin' Around the Christmas Tree=10|Rocking Around the Christmas Tree; Feliz Navidad=6; Driving Home for Christmas=8; Step into Christmas=4;
    Wonderful Christmastime=6; Happy Xmas (War Is Over)=6|Happy Xmas|War Is Over; Mistletoe and Wine=6; Stop the Cavalry=3; Walking in the Air=6;
    I Wish It Could Be Christmas Everyday=8|I Wish It Could Be Christmas Every Day; Merry Christmas Everyone=6; Little Donkey=4; The Twelve Days of Christmas=10|Twelve Days of Christmas;
    O Little Town of Bethlehem=6; Once in Royal David's City=4; Good King Wenceslas=6; God Rest Ye Merry, Gentlemen=4|God Rest Ye Merry Gentlemen;
    The Holly and the Ivy=4; In the Bleak Midwinter=4; Joy to the World=4; O Christmas Tree=4|O Tannenbaum; Ding Dong Merrily on High=3;
    While Shepherds Watched Their Flocks=2|While Shepherds Watched; We Three Kings=3; The First Noel=3|The First Nowell; Silver Bells=2; Winter Wonderland=4;
    Sleigh Ride=3; Have Yourself a Merry Little Christmas=4; Blue Christmas=2; It's the Most Wonderful Time of the Year=4; Underneath the Tree=2; Santa Baby=3;
    Baby, It's Cold Outside=3|Baby It's Cold Outside; The Little Drummer Boy=3|Little Drummer Boy; Mary's Boy Child=3; Lonely This Christmas=2; 2000 Miles=1;
    Christmas Lights=1; Mistletoe=1; Christmas Wrapping=1; Thank God It's Christmas=1; Do You Hear What I Hear?=1; Carol of the Bells=2; Here Comes Santa Claus=2;
    A Holly Jolly Christmas=2|Holly Jolly Christmas; It's Beginning to Look a Lot Like Christmas=3; The Christmas Song=2|Chestnuts Roasting on an Open Fire;
    Merry Christmas=1; Christmas (Baby Please Come Home)=1;  Snowman=1;  Santa Tell Me=1;
    Mistletoe and Holly=0.5;   Saviour's Day=1; Merry Christmas Darling=0.5; Please Come Home for Christmas=1; Run Rudolph Run=1;
    Christmas Time=0.5; Peace on Earth/Little Drummer Boy=0.5;  Ave Maria=1; O Holy Night=2; Gaudete=1; Coventry Carol=1;
    Angels from the Realms of Glory=0.5; It Came Upon the Midnight Clear=1; See Amid the Winter's Snow=0.5; Good Christian Men Rejoice=0.5; Unto Us a Boy Is Born=0.5;
    Sussex Carol=0.5; Rocking=0.5; Infant Holy=0.5; Personent Hodie=0.5; Tomorrow Shall Be My Dancing Day=0.5; Mary Did You Know?=1; Little Saint Nick=0.5;
    Wombling Merry Christmas=0.5; Christmas Alphabet=0.5; Merry Christmas (I Don't Want to Fight Tonight)=0.5;  Elf's Lament=0.5;
       Grandma Got Run Over by a Reindeer=1;  `),

  cq('cn-band', M, 'Name a famous band', `
    The Beatles=62|Beatles; Queen=40; The Rolling Stones=36|Rolling Stones|The Stones; ABBA=30|Abba; Oasis=28; Coldplay=26; U2=18; Take That=16; One Direction=18|1D;
    Spice Girls=16; Little Mix=10; BTS=10; Westlife=8; Boyzone=6; Blur=8; Arctic Monkeys=10; Nirvana=10; Led Zeppelin=10; Pink Floyd=10; AC/DC=10|ACDC;
    Guns N' Roses=8|Guns and Roses; Metallica=8; Fleetwood Mac=8; The Who=6|Who; The Kinks=4; The Beach Boys=6|Beach Boys; Bee Gees=8; Duran Duran=6;
    Spandau Ballet=4; Depeche Mode=4; The Cure=4; The Smiths=4; Radiohead=6; Muse=4; Kings of Leon=4; Foo Fighters=6; Red Hot Chili Peppers=6|Chili Peppers;
    Green Day=5; Linkin Park=5; Maroon 5=5; Imagine Dragons=5; The Killers=5; Arcade Fire=1; Kasabian=2; Stereophonics=3; Manic Street Preachers=3|Manics;
    Snow Patrol=2; Travis=2; Keane=2; The Verve=2; Pulp=3; Suede=1; Elbow=1; Busted=3; McFly=4; S Club 7=4|S Club; Steps=4; Girls Aloud=5; Sugababes=3;
    All Saints=3; Destiny's Child=4; TLC=2; Backstreet Boys=6; NSYNC=3|*NSYNC; New Kids on the Block=2; Jackson 5=3|The Jackson Five; The Supremes=3;
    Earth, Wind & Fire=2|Earth Wind and Fire; Kool & the Gang=1; Black Eyed Peas=4; Fugees=1; Boyz II Men=1; Wham!=5|Wham; Culture Club=2; Eurythmics=2;
    Pet Shop Boys=3; Tears for Fears=2; Simple Minds=1; Human League=1; Madness=3; The Specials=1; UB40=3; The Police=4|Police; Dire Straits=3; Genesis=3;
    Status Quo=3; Slade=3; T. Rex=2|T Rex; Sex Pistols=4; The Clash=4; The Jam=2; Joy Division=2; New Order=2; The Stone Roses=3|Stone Roses; Happy Mondays=1;
    Simply Red=2; Wet Wet Wet=2; Deacon Blue=1; Texas=1; Primal Scream=1; Franz Ferdinand=1; The Libertines=1; Kaiser Chiefs=2; Bastille=1; The 1975=2;
    Mumford & Sons=2; Florence and the Machine=1; Gorillaz=2; The Prodigy=2; Chemical Brothers=1; Daft Punk=3; Massive Attack=1; Portishead=0.5;
    Aerosmith=4; Bon Jovi=6; Kiss=4; Van Halen=2; Def Leppard=3; Iron Maiden=4; Black Sabbath=4; Deep Purple=2; Judas Priest=1; Motörhead=2|Motorhead;
    Pearl Jam=2; Soundgarden=1; Blink-182=2; Fall Out Boy=2; My Chemical Romance=2; Paramore=2; Evanescence=1; Slipknot=2; System of a Down=1; Rage Against the Machine=1;
    The Eagles=4|Eagles; Lynyrd Skynyrd=1; The Doors=4|Doors; The Velvet Underground=1; Talking Heads=1; R.E.M.=3|REM; The Ramones=2|Ramones; Blondie=3;
    Toto=2; Journey=2; Chicago=1; Boston=1; Foreigner=1; Styx=0.5; Survivor=1; Europe=1; Roxette=2; A-ha=2|Aha; Ace of Base=1; The Cranberries=2;
    The Corrs=2; Thin Lizzy=2; The Pogues=2;  Blackpink=3; Twice=1; Stray Kids=1; EXO=1; Big Bang=0.5; Måneskin=2|Maneskin; Rammstein=2;
    Kraftwerk=1; Scorpions=1; Nickelback=2; Simple Plan=1;  Haim=1;  Jonas Brothers=2; Fifth Harmony=1; Pussycat Dolls=2; Sugarhill Gang=0.5`,
  { reject: 'Elvis;Madonna;Michael Jackson;Taylor Swift' }),

  cq('cn-dance', M, 'Name a type of dance', `
    Ballet=52; Salsa=40; Tango=38; Waltz=36; Hip hop=24|Hip-hop; Breakdancing=18|Breaking|Breakdance; Tap=22|Tap dance; Cha-cha=20|Cha cha|Cha-cha-cha;
    Foxtrot=18; Rumba=14; Samba=14; Jive=14; Disco=12; Line dancing=12|Line dance; Ballroom=12; Quickstep=10; Paso doble=8; Jazz=10|Jazz dance;
    Contemporary=10; Flamenco=12; Charleston=10; Twist=6|The Twist; Irish dancing=8|Irish dance|Riverdance; Bollywood=6; Belly dancing=8|Belly dance; Conga=6;
    Macarena=8; Moonwalk=4; Lambada=4; Polka=6; Can-can=6|Can can; Morris dancing=6|Morris; Ceilidh=4; Square dance=4|Square dancing; Barn dance=3;
    Swing=4; Lindy hop=3; Jitterbug=2; Boogie=1; Mambo=3; Merengue=3; Bachata=3; Zumba=6; Pole dancing=3; Street dance=4; Krump=1; Popping=1; Locking=0.5;
    Vogue=1|Voguing; Twerking=3|Twerk; Floss=4; Dab=2; Gangnam Style=2; YMCA=2; Hokey cokey=4|Hokey pokey; Limbo=4; Haka=4; Hula=4; Highland dancing=2|Highland fling;
    Scottish country dancing=1; Clog dancing=2; Maypole dancing=2|Maypole; Sword dance=1; Polonaise=0.5; Mazurka=1; Minuet=1; Gavotte=0.5; Bolero=1;
    Fandango=1; Sevillanas=0.5; Tarantella=1; Sirtaki=1|Zorba; Hora=0.5; Kathak=0.5; Bharatanatyam=0.5; Bhangra=2; Capoeira=1; Kizomba=1; Zouk=0.5;
    Lindy=0.5; Shag=0.5; Shuffle=1; Electric slide=1; Cupid Shuffle=0.5; Cotton-Eye Joe=1; Mashed potato=0.5; Locomotion=1; Hand jive=1; Stroll=0.5;
    Slow dance=1; Freestyle=1; Interpretive dance=1; Modern=2|Modern dance; Lyrical=1; Acro=1; Pointe=0.5; Ballet jazz=0.5; Musical theatre=1; Cheerleading=1;
    Majorettes=0.5; Rock and roll=2; Northern soul=1; Charleston (dance)=0.5; Tea dance=0.5; Viennese waltz=2; American smooth=0.5; Argentine tango=1;
    Pasodoble=0.5; Kpop=1|K-pop dance; TikTok dances=1; Robot=2|The Robot; Worm=1|The Worm; Running man=1; Harlem shake=1; Floss dance=0.5; Dougie=0.5`),

  cq('cn-singer', M, 'Name a famous singer', `
    Elvis Presley=36|Elvis; Michael Jackson=36; Taylor Swift=40; Madonna=30; Adele=30; Beyoncé=28|Beyonce; Ed Sheeran=28; Elton John=24; Whitney Houston=16;
    Mariah Carey=16; Lady Gaga=18; Rihanna=18; Britney Spears=14; Justin Bieber=16; Kylie Minogue=14|Kylie; Freddie Mercury=12; Frank Sinatra=14; Celine Dion=12;
    Tina Turner=10; Dolly Parton=12; Harry Styles=14; Robbie Williams=12; Bruno Mars=10; Billie Eilish=10; Ariana Grande=12; Shakira=10; Katy Perry=10;
    Miley Cyrus=8; Dua Lipa=10; Lewis Capaldi=6; Sam Smith=6; Stormzy=4; Olivia Rodrigo=4; Sabrina Carpenter=4; Doja Cat=3; Drake=6; Eminem=8; Kanye West=6;
    Jay-Z=4; Snoop Dogg=4; 50 Cent=2; Tupac=4|2Pac; Bob Marley=10; Bob Dylan=6; David Bowie=10; Prince=8; Stevie Wonder=6; Aretha Franklin=6; Diana Ross=6;
    Cher=8; Barbra Streisand=4; Shirley Bassey=4; Cliff Richard=6; Tom Jones=8; Rod Stewart=6; Paul McCartney=6; John Lennon=8; Mick Jagger=6; Bono=4;
    George Michael=8; Phil Collins=4; Sting=4; Bruce Springsteen=4; Bon Jovi=1|Jon Bon Jovi; Billy Joel=3; Lionel Richie=3; Marvin Gaye=3; Ray Charles=2;
    Johnny Cash=4; Elvis Costello=1; Amy Winehouse=6; Lily Allen=2; Jessie J=2; Ellie Goulding=3; Rita Ora=3; Cheryl=2|Cheryl Cole; Leona Lewis=2; Olly Murs=3;
    James Blunt=2; James Arthur=2; Tom Grennan=1; George Ezra=2; Calvin Harris=2; Rag'n'Bone Man=1; Paolo Nutini=1; Emeli Sandé=1; Florence Welch=1;
    Ozzy Osbourne=4; Meat Loaf=2; Bonnie Tyler=2; Kate Bush=4; Annie Lennox=2; Debbie Harry=1; Gloria Estefan=1; Enrique Iglesias=2; Ricky Martin=2;
    Jennifer Lopez=4|J.Lo; Christina Aguilera=4; Pink=4|P!nk; Avril Lavigne=3; Kelly Clarkson=2; Justin Timberlake=4; Usher=3; Chris Brown=2; The Weeknd=4;
    Post Malone=3; Lizzo=2; Cardi B=2; Nicki Minaj=3; Megan Thee Stallion=1; SZA=1; Lana Del Rey=2; Sia=2; Halsey=1; Charli XCX=2; Raye=1; Central Cee=1;
    Michael Bublé=4|Michael Buble; Luciano Pavarotti=4|Pavarotti; Andrea Bocelli=3; Katherine Jenkins=1; Susan Boyle=2;  Gary Barlow=3; Ronan Keating=2;
    Shania Twain=3; Garth Brooks=1; Kenny Rogers=1; Willie Nelson=1; Neil Diamond=2; Barry Manilow=1; Dean Martin=2; Bing Crosby=3; Nat King Cole=2; Louis Armstrong=3;
    Ella Fitzgerald=2; Billie Holiday=2; Nina Simone=2; Edith Piaf=1; Charles Aznavour=0.5;  Bad Bunny=2; J Balvin=0.5; Rosalía=1; Karol G=0.5`),

];
