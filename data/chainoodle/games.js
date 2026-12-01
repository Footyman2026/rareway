// Chainoodle bank: Sport & Games, People & Culture, Words & Brands.
// Weights = estimated % of casual players naming it in 30 s.
import { cq, derive } from './format.js';

const S = 'Sport & Games';
const P = 'People & Culture';
const W = 'Words & Brands';

export const games = (base) => [
  // ── Sport & Games ──
  cq('cn-olympic-sport', S, 'Name an Olympic sport', `
    Swimming=56; Athletics=40|Track and field|Running|Sprinting|Track; Gymnastics=40; Cycling=30; Boxing=26; Football=24|Soccer; Rowing=22; Diving=20;
    Tennis=20; Basketball=16; Hockey=14|Field hockey; Sailing=12; Equestrian=10|Show jumping|Dressage|Horse riding|Eventing; Fencing=12; Archery=12;
    Judo=10; Taekwondo=8; Weightlifting=10; Wrestling=8; Volleyball=10; Beach volleyball=6; Badminton=8; Table tennis=8|Ping pong; Canoeing=8|Kayaking|Canoe slalom;
    Triathlon=8; Shooting=6; Handball=6; Water polo=6; Golf=6; Rugby sevens=4|Rugby; Skateboarding=6; Surfing=4; Sport climbing=4|Climbing|Bouldering;
    Breaking=3|Breakdancing; Modern pentathlon=3|Pentathlon; Synchronised swimming=4|Artistic swimming; Trampoline=4; Marathon=4; Long jump=4; High jump=4;
    Javelin=4; Shot put=3; Discus=3; Hammer throw=1|Hammer; Pole vault=3; Hurdles=3; Decathlon=3; Heptathlon=3; Relay=2; Race walking=1; Triple jump=2;
    BMX=3; Mountain biking=2; Track cycling=1; Karate=2; Baseball=2; Softball=1; Lacrosse=0.5; Cricket=1; Squash=1; Flag football=0.5;
    Skiing=8; Snowboarding=6; Ice skating=8|Figure skating|Skating; Speed skating=3; Ice hockey=6; Curling=8; Bobsleigh=6|Bobsled; Luge=3; Skeleton=3;
    Biathlon=2; Ski jumping=3; Cross-country skiing=2; Alpine skiing=1|Downhill; Freestyle skiing=1; Slalom=1; Short track=1; Nordic combined=0.5;
    Ski mountaineering=0.5; Kitesurfing=0.5; Windsurfing=1; Synchronised diving=1; Marathon swimming=0.5|Open water swimming; Rhythmic gymnastics=1;
    Artistic gymnastics=0.5; Pommel horse=1; Rings=0.5; Vault=0.5; Parallel bars=0.5; Beam=0.5|Balance beam; Floor=0.5; Kayak=0.5; Dinghy=0.5; Sprint=1; 100 metres=1`),

  derive('cn-sport', S, 'Name a sport', base('open-sports'), {
    top: `Football=72|Soccer; Tennis=56; Rugby=44; Cricket=40; Golf=40; Basketball=38; Swimming=30; Boxing=24; Athletics=18; Cycling=16; Hockey=16;
      Baseball=18; Ice hockey=10; American football=12; Badminton=12; Volleyball=10; Netball=10; Table tennis=8|Ping pong; Snooker=8; Darts=8; Skiing=8;
      Gymnastics=8; Squash=6; Horse racing=6; Formula One=6|F1|Motor racing; Surfing=5; Rowing=5; Snowboarding=4; Sailing=4; Archery=4; Fencing=4;
      Judo=4; Karate=4; Wrestling=4; Weightlifting=3; Bowling=4; Canoeing=3; Taekwondo=2; Bowls=2; Pool=3` }),

  cq('cn-football-club', S, 'Name a football club', `
    Manchester United=56|Man United|Man Utd|Man U; Liverpool=52; Arsenal=44; Chelsea=42; Manchester City=40|Man City; Tottenham Hotspur=32|Tottenham|Spurs;
    Real Madrid=30; Barcelona=28|Barca|FC Barcelona; Newcastle United=18|Newcastle; Everton=16; Aston Villa=14|Villa; West Ham United=14|West Ham; Leeds United=12|Leeds;
    Celtic=12; Rangers=12; Bayern Munich=12|Bayern; Juventus=10|Juve; AC Milan=8|Milan; Inter Milan=6|Inter; Paris Saint-Germain=8|PSG; Ajax=6; Borussia Dortmund=6|Dortmund;
    Atlético Madrid=4|Atletico Madrid; Middlesbrough=6|Boro; Sunderland=6; Leicester City=6|Leicester; Nottingham Forest=6|Forest; Wolverhampton Wanderers=5|Wolves;
    Brighton & Hove Albion=5|Brighton; Crystal Palace=5|Palace; Fulham=4; Brentford=3; Bournemouth=3|AFC Bournemouth; Southampton=4; Burnley=3; Sheffield United=3;
    Sheffield Wednesday=3; Leeds=0.5; Ipswich Town=3|Ipswich; Norwich City=3|Norwich; Watford=3; Stoke City=3|Stoke; West Bromwich Albion=3|West Brom|WBA;
    Birmingham City=2|Birmingham; Derby County=3|Derby; Blackburn Rovers=2|Blackburn; Bolton Wanderers=2|Bolton; Wigan Athletic=2|Wigan; Hull City=2|Hull;
    Coventry City=2|Coventry; Queens Park Rangers=2|QPR; Millwall=2; Charlton Athletic=1|Charlton; Cardiff City=2|Cardiff; Swansea City=2|Swansea; Wrexham=3;
    Bristol City=1; Bristol Rovers=1; Plymouth Argyle=1|Plymouth; Portsmouth=2|Pompey; Preston North End=1|Preston; Luton Town=2|Luton; Reading=1; Huddersfield Town=1|Huddersfield;
    Barnsley=1; Rotherham United=0.5|Rotherham; Oxford United=1; Cambridge United=0.5; Peterborough United=0.5|Peterborough; MK Dons=0.5; Wycombe Wanderers=0.5|Wycombe;
    Stevenage=0.5; Lincoln City=0.5; Bradford City=1; Blackpool=1; Burton Albion=0.5; Exeter City=0.5; Doncaster Rovers=0.5; Hartlepool United=0.5|Hartlepool;
    Carlisle United=0.5; Grimsby Town=0.5|Grimsby; Port Vale=0.5; Crewe Alexandra=0.5|Crewe; Tranmere Rovers=0.5|Tranmere; Notts County=1; Mansfield Town=0.5;
    Walsall=0.5; Shrewsbury Town=0.5; Gillingham=0.5; Leyton Orient=0.5; AFC Wimbledon=0.5|Wimbledon; Accrington Stanley=1; Salford City=0.5; Fleetwood Town=0.5;
    Aberdeen=2; Hearts=2|Heart of Midlothian; Hibernian=2|Hibs; Dundee United=1; Dundee=1; Motherwell=1; Kilmarnock=1; St Mirren=0.5; St Johnstone=0.5; Ross County=0.5;
    Linfield=0.5; Shamrock Rovers=0.5; Galatasaray=2; Fenerbahçe=1|Fenerbahce; Benfica=3; Porto=3|FC Porto; Sporting Lisbon=2|Sporting CP; Napoli=3; Roma=3|AS Roma;
    Lazio=2; Fiorentina=1; Atalanta=1; Sevilla=2; Valencia=2; Villarreal=1; Real Sociedad=1; Athletic Bilbao=1; Real Betis=1; Bayer Leverkusen=2|Leverkusen;
    RB Leipzig=1; Schalke=1; Eintracht Frankfurt=1; Borussia Mönchengladbach=0.5; Marseille=2; Lyon=2; Monaco=2; Lille=1; PSV Eindhoven=2|PSV; Feyenoord=1;
    Club Brugge=1; Anderlecht=1; Celtic Glasgow=0.5; Red Star Belgrade=1; Dinamo Zagreb=0.5; Shakhtar Donetsk=0.5; Dynamo Kyiv=0.5; Olympiacos=1; Panathinaikos=0.5;
    Boca Juniors=2; River Plate=2; Flamengo=1; Santos=1; Corinthians=0.5; LA Galaxy=2; Inter Miami=3; New York Red Bulls=0.5; Al-Nassr=2; Al-Hilal=1; Al-Ittihad=0.5`),

  cq('cn-footballer', S, 'Name a famous footballer', `
    Lionel Messi=60|Messi; Cristiano Ronaldo=58|Ronaldo|CR7; David Beckham=40|Beckham; Pelé=28|Pele; Diego Maradona=22|Maradona; Wayne Rooney=24|Rooney;
    Harry Kane=26|Kane; Mohamed Salah=20|Salah|Mo Salah; Kylian Mbappé=18|Mbappe|Mbappé; Erling Haaland=18|Haaland; Neymar=16; Steven Gerrard=14|Gerrard;
    Thierry Henry=12|Henry; Zinedine Zidane=12|Zidane; Ronaldinho=10; Jude Bellingham=10|Bellingham; Bukayo Saka=8|Saka; Marcus Rashford=8|Rashford;
    Alan Shearer=8|Shearer; Gary Lineker=8|Lineker; Frank Lampard=8|Lampard; John Terry=6|Terry; Paul Scholes=4|Scholes; Ryan Giggs=6|Giggs; Eric Cantona=6|Cantona;
    Bobby Charlton=6; Bobby Moore=6; George Best=8; Paul Gascoigne=6|Gazza|Gascoigne; Michael Owen=6|Owen; Kevin De Bruyne=6|De Bruyne; Virgil van Dijk=4|Van Dijk;
    Johan Cruyff=4|Cruyff; Franz Beckenbauer=3|Beckenbauer; Zlatan Ibrahimović=4|Zlatan|Ibrahimovic; Luka Modrić=3|Modric; Robert Lewandowski=4|Lewandowski;
    Karim Benzema=3|Benzema; Luis Suárez=4|Suarez; Sergio Agüero=4|Aguero; Didier Drogba=4|Drogba; Kaká=2|Kaka; Andrés Iniesta=3|Iniesta; Xavi=2;
    Gareth Bale=4|Bale; Raheem Sterling=3|Sterling; Phil Foden=4|Foden; Declan Rice=4|Rice; Cole Palmer=4|Palmer; Trent Alexander-Arnold=3|Trent; Jack Grealish=3|Grealish;
    Jordan Henderson=2; Kyle Walker=2; Harry Maguire=2|Maguire; Jordan Pickford=2|Pickford; Son Heung-min=4|Son; Bruno Fernandes=3; Martin Ødegaard=2|Odegaard;
    Lamine Yamal=4|Yamal; Vinícius Júnior=3|Vinicius|Vini Jr; Rodri=2; Pedri=1; Gavi=0.5; Florian Wirtz=1; Jamal Musiala=1; Alexander Isak=2|Isak; Bruno Guimarães=1;
    Dennis Bergkamp=3|Bergkamp; Patrick Vieira=2|Vieira; Ian Wright=3; Robbie Fowler=2; Kenny Dalglish=3|Dalglish; Ian Rush=2; Kevin Keegan=3|Keegan; Jimmy Greaves=2;
    Geoff Hurst=2; Gordon Banks=2; Peter Shilton=2; Stanley Matthews=1; Tom Finney=1; Brian Clough=1; Stuart Pearce=1; Tony Adams=1; Sol Campbell=1; Rio Ferdinand=2;
    Ashley Cole=1; Peter Crouch=2|Crouch; Jamie Vardy=3|Vardy; Jermain Defoe=1; Emile Heskey=1; Teddy Sheringham=1; Andy Cole=1; Dwight Yorke=1; Roy Keane=3|Keane;
    Peter Schmeichel=2|Schmeichel; Gianfranco Zola=1; Fernando Torres=3|Torres; Luis Figo=2|Figo; Ronaldo Nazário=1|R9; Romário=1; Rivaldo=1; Roberto Carlos=2;
    Cafu=1; Paolo Maldini=2|Maldini; Francesco Totti=1|Totti; Andrea Pirlo=1|Pirlo; Gianluigi Buffon=2|Buffon; Alessandro Del Piero=1; Roberto Baggio=1; Fabio Cannavaro=1;
    Marco van Basten=1; Ruud Gullit=1; Ruud van Nistelrooy=1; Arjen Robben=1; Robin van Persie=1; Wesley Sneijder=0.5; Michael Ballack=0.5; Gerd Müller=1; Thomas Müller=1;
    Manuel Neuer=2|Neuer; Toni Kroos=1; Mesut Özil=1; Antoine Griezmann=2|Griezmann; Paul Pogba=2|Pogba; N'Golo Kanté=2|Kante; Eden Hazard=2|Hazard; Sergio Ramos=2|Ramos;
    Gerard Piqué=1; Carles Puyol=1; Iker Casillas=1; David Villa=1; Raúl=1; Alessandro Nesta=0.5; Michel Platini=1; Just Fontaine=0.5; Eusébio=1|Eusebio; Alfredo Di Stéfano=1;
    Ferenc Puskás=1|Puskas; Lev Yashin=0.5; George Weah=1; Samuel Eto'o=1; Yaya Touré=1; Sadio Mané=2|Mane; Riyad Mahrez=1; Victor Osimhen=1; Alisson=1; Ederson=1;
    Rúben Dias=0.5; Bernardo Silva=1; João Félix=0.5; Christian Pulisic=1; Alex Morgan=1; Megan Rapinoe=1; Marta=1; Alexia Putellas=1; Aitana Bonmatí=1; Sam Kerr=1;
    Lucy Bronze=1; Beth Mead=1; Leah Williamson=1; Mary Earps=1; Alessia Russo=1; Chloe Kelly=1; Ella Toone=0.5; Lauren James=0.5; Kelly Smith=0.5; Fara Williams=0.5`),

  cq('cn-board-game', S, 'Name a board game', `
    Monopoly=66; Scrabble=46; Chess=42; Cluedo=32|Clue; Snakes and Ladders=30|Snakes & Ladders|Chutes and Ladders; Trivial Pursuit=24; Draughts=16|Checkers;
    Risk=16; Guess Who?=16|Guess Who; Connect 4=14|Connect Four; Ludo=14; Backgammon=10; Operation=10; Mouse Trap=8|Mousetrap; Battleship=8|Battleships;
    Jenga=8; Pictionary=8; Catan=6|Settlers of Catan; Ticket to Ride=6; Twister=6; Game of Life=6|The Game of Life|Life; Sorry!=4|Sorry; Kerplunk=4|KerPlunk;
    Buckaroo=4; Hungry Hippos=5|Hungry Hungry Hippos; Frustration=3|Trouble; Mastermind=3; Othello=3|Reversi; Go=3; Mahjong=3; Carcassonne=3; Pandemic=3;
    Cranium=2; Articulate=3; Boggle=3; Taboo=2; Uno=3; Yahtzee=3; Dominoes=3; Stratego=2; Downfall=1; Hotel=1; Codenames=2; Dixit=1; Azul=1; Splendor=1;
    Scattergories=2; Balderdash=1; Rummikub=2; Qwirkle=1; Labyrinth=1; Sequence=1; Chinese checkers=2|Chinese chequers; Mancala=1; Nine men's morris=1;
    Shogi=0.5; Xiangqi=0.5|Chinese chess; Parcheesi=1|Pachisi; Candy Land=1|Candyland; Hedbanz=1; Dobble=1; Escape from Colditz=0.5; Diplomacy=1; Axis & Allies=0.5;
    Dungeons & Dragons=1|D&D; Talisman=0.5; HeroQuest=1; Gloomhaven=0.5; Wingspan=1; 7 Wonders=0.5; Dominion=0.5; Agricola=0.5; Power Grid=0.5;
    Terraforming Mars=0.5; King of Tokyo=0.5; Exploding Kittens=1; Bananagrams=1; Upwords=0.5; Perudo=0.5; Pop-Up Pirate=1; Junior Monopoly=0.5;
    Cluedo Junior=0.5; Shut the Box=1; Snap=0.5; Noughts and crosses=2|Tic-tac-toe|Tic tac toe; Game of Thrones=0.5; Scotland Yard=1; Mystery Mansion=0.5;
    Sorry Sliders=0.5; Payday=0.5; Mall Madness=0.5; Monopoly Deal=0.5; Cards Against Humanity=1; Herd Mentality=1; Linkee=0.5; Logo=0.5|Logo Board Game; 5 Second Rule=1;
    Hive=0.5; Blokus=1; Patchwork=0.5; Root=0.5; Cascadia=0.5; Everdell=0.5; Spirit Island=0.5; Arkham Horror=0.5; Betrayal at House on the Hill=0.5; Forbidden Island=1;
    Kingdomino=0.5; Sushi Go=0.5; Love Letter=0.5; Coup=0.5; Werewolf=0.5|Mafia; Secret Hitler=0.5; Mysterium=0.5; Outfoxed=0.5; Orchard=0.5; Hey Duggee game=0.5`),

  cq('cn-card-game', S, 'Name a card game', `
    Snap=44; Poker=42; Blackjack=34|Twenty-one|21|Pontoon; Rummy=30|Gin rummy; Solitaire=28|Patience|Klondike; Uno=30; Bridge=18; Go Fish=16|Go fish;
    Old Maid=10; Cheat=12|I Doubt It|Bullshit; Whist=10; Hearts=8; Spades=6; Crazy Eights=6; Canasta=6; Cribbage=6; Baccarat=6; Pairs=6|Memory|Pelmanism|Concentration;
    War=4; Speed=4; Spit=3; Happy Families=6; Top Trumps=6; Magic: The Gathering=3|Magic; Pokémon cards=3|Pokemon; Exploding Kittens=3; Racing Demon=2; Newmarket=1;
    Sevens=2|Fan Tan; Chase the Ace=2; Knockout Whist=2; Pinochle=1; Euchre=2; Shithead=3|Shed|Palace|Karma; Beggar My Neighbour=2; Spider Solitaire=2; FreeCell=2;
    Texas Hold'em=3; Omaha=0.5; Three Card Brag=2|Brag; Piquet=0.5; Bezique=0.5; Skat=0.5; Belote=0.5; Mau-Mau=0.5; Durak=0.5; Briscola=0.5; Scopa=0.5; Tarot=0.5;
    Slapjack=1; Egyptian Ratscrew=1; Golf=1; Nap=0.5; Fish=0.5; Phase 10=1; Skip-Bo=1; Switch=2|Last card|Black Jack (UK); President=2; Mao=1; Spoons=2;
    Nertz=0.5; Rummy 500=0.5; Hand and Foot=0.5; Oh Hell=1|Up and Down the River; Contract Whist=0.5; Solo=0.5; Twenty-five=0.5; Forty-fives=0.5; Cassino=0.5;
    Sheepshead=0.5; Gin=0.5; Sushi Go=0.5; Dobble=1|Spot It; Yu-Gi-Oh!=1|Yu-Gi-Oh; Hearthstone=0.5; Love Letter=0.5; Coup=0.5; Cards Against Humanity=1;
    Bluff=1; Liar=0.5; Mahjong=0.5; Pig=1; Higher or lower=2|Play Your Cards Right; Ride the Bus=1; Kings=1|Ring of Fire|King's Cup; Rich man poor man=0.5`),

  cq('cn-video-game', S, 'Name a video game', `
    Minecraft=40; Fortnite=36; Super Mario=34|Mario|Super Mario Bros.|Super Mario Bros; Tetris=26; Pac-Man=24|Pacman; FIFA=24|EA Sports FC|EA FC; Call of Duty=22|COD;
    Grand Theft Auto=20|GTA; Pokémon=18|Pokemon; Zelda=12|The Legend of Zelda; Sonic=14|Sonic the Hedgehog; Space Invaders=10; Roblox=12; Among Us=8; Candy Crush=10;
    Angry Birds=8; The Sims=10|Sims; Halo=6; Animal Crossing=6; Mario Kart=12; Street Fighter=6; Mortal Kombat=4; Donkey Kong=6; Doom=4; World of Warcraft=4|WoW;
    League of Legends=3; Overwatch=2; Rocket League=3; Red Dead Redemption=4; The Last of Us=3; God of War=3; Uncharted=2; Tomb Raider=4; Assassin's Creed=4;
    Elden Ring=3; Dark Souls=1; Skyrim=3|The Elder Scrolls; Fallout=2; Final Fantasy=3; Kingdom Hearts=1; Crash Bandicoot=4; Spyro=2; Lemmings=2; Frogger=3; Pong=4;
    Asteroids=2; Galaga=1; Q*bert=0.5; Gears of War=1; Destiny=1; Apex Legends=2; Valorant=1; Counter-Strike=2|CS:GO; Dota 2=1|Dota; StarCraft=1; Diablo=1;
    Hearthstone=0.5; Fall Guys=2; Stardew Valley=2; Terraria=1; Hollow Knight=1; Celeste=0.5; Undertale=1; Cuphead=1; Portal=1; Half-Life=1; BioShock=1;
    Mass Effect=1; Resident Evil=2; Silent Hill=1; Metal Gear Solid=1; Splatoon=1; Super Smash Bros.=2|Smash Bros; Kirby=2; Metroid=1; Star Fox=0.5; Pikmin=0.5;
    Wii Sports=3; Just Dance=2; Guitar Hero=2; Rock Band=0.5; SingStar=1; Lego Star Wars=2; Hogwarts Legacy=2; Cyberpunk 2077=1; The Witcher=1; Baldur's Gate=1;
    Monster Hunter=0.5; Genshin Impact=1; PUBG=1; Subway Surfers=2; Temple Run=2; Flappy Bird=2; Clash of Clans=2; Clash Royale=1; Pokémon Go=2|Pokemon Go;
    Wordle=2; Minesweeper=2; Snake=3; Solitaire=1; Golden Eye=1|GoldenEye 007; Tekken=2; Gran Turismo=2; Need for Speed=2; Forza=1; Burnout=0.5; Worms=2;
    Theme Park=0.5; SimCity=1; Age of Empires=1; Civilization=1; Command & Conquer=0.5; Football Manager=2|Championship Manager; Pro Evolution Soccer=1|PES;
    Madden=1; NBA 2K=1; Tony Hawk's Pro Skater=1; Rayman=1; Banjo-Kazooie=0.5; Ratchet & Clank=0.5; Jak and Daxter=0.5; Sly Cooper=0.5; Prince of Persia=0.5;
    Dragon Quest=0.5; Persona=0.5; Animal Jam=0.5; Club Penguin=1; Moshi Monsters=0.5; Habbo=0.5; RuneScape=1; Fortnite Battle Royale=0.5; Palworld=0.5; Helldivers=0.5`),

  cq('cn-toy', S, 'Name a toy', `
    Lego=50; Teddy bear=44|Teddy; Doll=34|Dolly; Barbie=30; Yo-yo=20|Yoyo; Kite=16; Ball=16; Action Man=10|Action figure; Rubik's Cube=14|Rubiks cube;
    Toy car=12|Car|Matchbox car|Hot Wheels; Train set=10|Toy train; Jigsaw=10|Puzzle|Jigsaw puzzle; Rocking horse=8; Spinning top=6; Slinky=8; Play-Doh=8|Playdough;
    Skipping rope=6; Hula hoop=8; Frisbee=6; Water pistol=6|Water gun|Super Soaker; Nerf gun=8|Nerf; Bike=4; Scooter=6; Skateboard=4; Building blocks=6|Blocks;
    Jack-in-the-box=4; Marbles=8; Kaleidoscope=3; Etch A Sketch=4; Furby=4; Tamagotchi=4; Beanie Babies=3; Cabbage Patch Kids=2; Sylvanian Families=3;
    Polly Pocket=2; My Little Pony=3; Transformers=4; He-Man=1; Power Rangers=1; Buzz Lightyear=2; Mr. Potato Head=3|Potato Head; Fidget spinner=4;
    Pop It=2; Squishmallow=2; LOL Surprise=2; Hatchimals=1; Bratz=2; Sindy=2; Tiny Tears=1; Baby Annabell=1|Baby Born; Paw Patrol=1; Peppa Pig=1;
    Thomas the Tank Engine=1; Brio=1; Duplo=1; Meccano=2; K'Nex=1; Stickle Bricks=1; Magnetic tiles=0.5; Spirograph=2; Lite-Brite=0.5; View-Master=1;
    Remote control car=4|RC car; Drone=2; Robot=2; Toy soldier=3|Toy soldiers|Army men; Puppet=2|Hand puppet; Marionette=0.5; Dolls' house=3|Dollhouse;
    Play kitchen=1; Tea set=1; Toy box=0.5; Pram=1|Doll's pram; Bouncy ball=2|Super ball; Football=2; Space hopper=4; Pogo stick=4; Trampoline=1; Swing=1;
    Slide=1; Sandpit=0.5; Bubbles=2|Bubble wand; Glow stick=0.5; Stuffed animal=2|Soft toy|Cuddly toy; Rag doll=1; Matryoshka=1|Russian doll; Wooden blocks=0.5;
    Abacus=0.5; Shape sorter=1; Stacking cups=0.5; Rattle=2; Mobile=0.5; Teether=0.5; Board game=1; Cards=0.5; Dominoes=0.5; Chess set=0.5; Water balloons=1;
    Kendama=0.5; Diabolo=1; Juggling balls=1; Stilts=1; Hobby horse=1; Tricycle=1; Go-kart=1; Sledge=1; Snow globe=0.5; Lava lamp=0.5; Magic 8 Ball=1;
    Sock monkey=0.5; Gonk=0.5; Troll=1|Troll doll; Weeble=0.5|Weebles; Fuzzy Felt=1; Operation=0.5; Mouse Trap=0.5; Buckaroo=0.5; Stretch Armstrong=1; Gak=0.5;
    Slime=2; Kinetic sand=1; Bop It=1; Simon=1; Speak & Spell=0.5; Gameboy=1|Game Boy; Tamagotchi pet=0.5; Pokémon cards=1; Beyblade=2; Yo-Kai Watch=0.5`),

  cq('cn-playground-game', S, 'Name a playground game', `
    Tag=46|Tig|It|Tick|Catch; Hide and seek=50|Hide-and-seek; Hopscotch=36; Skipping=20|Skipping rope|Jump rope; Football=16; British bulldog=14|Bulldog;
    Stuck in the mud=12; Duck duck goose=10; What's the time, Mr Wolf?=12|What's the time Mr Wolf|Mr Wolf; Red rover=6; Simon says=12; Musical chairs=4;
    Kiss chase=8; Marbles=8; Conkers=8; Hula hoop=4; Tug of war=6; Leapfrog=8; Piggy in the middle=10|Monkey in the middle; Rounders=6; Dodgeball=8;
    Four square=4; Hot potato=3; Sardines=4; Grandmother's footsteps=6|Grandma's footsteps|Statues|Red light green light; Cops and robbers=4|Cops and Robbers;
    Clapping games=3|Hand clapping; Elastics=3|French skipping|Chinese jump rope; Jacks=3|Knucklebones|Fivestones; Wall ball=1; Kerby=2|Curby; Off ground touch=2|Off-ground tag;
    Bulldog=0.5; Chain tag=1|Chain tig; Freeze tag=2|Freeze tig; Ball tag=1; Cat and mouse=2; Fox and hounds=1; Capture the flag=4; Manhunt=1; Kick the can=3;
    Knock down ginger=2|Knock knock run|Ding dong ditch; Mother may I?=2|Mother May I; Follow the leader=3; The farmer's in his den=2; Ring a ring o' roses=2;
    In and out the dusty bluebells=1; Oranges and lemons=1; Queenie=1; Please Mr Crocodile=1|Mr Crocodile; Traffic lights=1; Shipwreck=1; Port and starboard=0.5;
    Wink murder=1; Chinese whispers=2; I spy=3; Noughts and crosses=1; Thumb war=1; Rock paper scissors=4; Cat's cradle=2; Spinning top=0.5; Yo-yo=0.5;
    Basketball=1; Netball=0.5; Cricket=1; Hockey=0.5; Handball=1; Penalties=1|Penalty shootout; Headers and volleys=1|Volleys; Crossbar challenge=0.5;
    Wembley=1|World Cup; Three and in=0.5; Keepy-uppy=2|Keepy uppy; Pogs=1; Top Trumps=1; Football cards=1|Swapsies; Pokémon cards=1; Fortnite dances=0.5;
    Sharks and minnows=1; Octopus=0.5; Lava monster=0.5|The floor is lava; Zombie tag=1; Blind man's buff=2; Pin the tail on the donkey=1; Egg and spoon race=2;
    Sack race=2; Three-legged race=2; Wheelbarrow race=1; Relay race=1; Races=1|Running races; Climbing frame=0.5; Monkey bars=1; Swings=1; See-saw=1; Slide=0.5`),

  // ── People & Culture ──
  derive('cn-job', P, 'Name a job', base('open-jobs'), {
    top: `Doctor=62; Teacher=60; Nurse=46; Police officer=40|Policeman|Policewoman|Police; Firefighter=36|Fireman; Lawyer=24|Solicitor|Barrister; Chef=26|Cook;
      Builder=22; Plumber=20; Engineer=18; Electrician=18; Accountant=14; Dentist=16; Pilot=16; Farmer=16; Vet=14; Mechanic=12; Carpenter=10|Joiner;
      Hairdresser=12; Waiter=10|Waitress; Scientist=10; Barber=6; Shop assistant=6; Architect=8; Journalist=6; Actor=8; Soldier=8; Singer=6; Musician=4;
      Artist=4; Writer=4; Postman=8|Postwoman|Postie; Programmer=4|Software developer; Surgeon=6; Driver=4; Cleaner=6; Secretary=4; Banker=6; Pharmacist=4; Paramedic=4`,
    add: 'Caretaker=2|Janitor; Bus driver=3; Taxi driver=3; Lorry driver=2|Truck driver; Astronaut=3; Footballer=3; Cashier=2; Receptionist=2; Baker=3; Butcher=3; Librarian=2; Vicar=1|Priest; Judge=2; Optician=1; Gardener=2; Painter and decorator=1|Decorator; Chemist=1; Binman=1|Refuse collector' }),

  cq('cn-scientist', P, 'Name a famous scientist', `
    Albert Einstein=72|Einstein; Isaac Newton=52|Newton; Charles Darwin=40|Darwin; Marie Curie=34|Curie; Stephen Hawking=36|Hawking; Galileo=24|Galileo Galilei;
    Nikola Tesla=16|Tesla; Thomas Edison=14|Edison; Alexander Fleming=10|Fleming; Louis Pasteur=8|Pasteur; Brian Cox=8; David Attenborough=6|Attenborough; Archimedes=6;
    Copernicus=6|Nicolaus Copernicus; Leonardo da Vinci=6|Da Vinci; Rosalind Franklin=4; Francis Crick=3|Crick; James Watson=2|Watson; Ada Lovelace=4; Alan Turing=6|Turing;
    Michael Faraday=6|Faraday; Robert Hooke=2; Edward Jenner=4|Jenner; Gregor Mendel=3|Mendel; Dmitri Mendeleev=3|Mendeleev; Niels Bohr=3|Bohr; Max Planck=2|Planck;
    Ernest Rutherford=3|Rutherford; Richard Feynman=3|Feynman; Robert Oppenheimer=4|Oppenheimer; Carl Sagan=2|Sagan; Neil deGrasse Tyson=2; Jane Goodall=3;
    Johannes Kepler=2|Kepler; Tycho Brahe=1; Edwin Hubble=2|Hubble; Alexander Graham Bell=4|Graham Bell; James Watt=2; George Stephenson=1; Isambard Kingdom Brunel=1|Brunel;
    Benjamin Franklin=2; Pythagoras=3; Aristotle=2; Euclid=1; Hippocrates=1; Ptolemy=0.5; Avicenna=0.5|Ibn Sina; Alhazen=0.5|Ibn al-Haytham; Al-Khwarizmi=0.5;
    Florence Nightingale=2; Mary Anning=2; Dorothy Hodgkin=1; Lise Meitner=1; Emmy Noether=0.5; Katherine Johnson=1; Grace Hopper=1; Barbara McClintock=0.5;
    Chien-Shiung Wu=0.5; Rachel Carson=1; Caroline Herschel=0.5; William Herschel=1; Antoine Lavoisier=1|Lavoisier; Robert Boyle=1|Boyle; John Dalton=1|Dalton;
    Amedeo Avogadro=1; Alessandro Volta=1|Volta; André-Marie Ampère=0.5; Georg Ohm=0.5; James Clerk Maxwell=1|Maxwell; Heinrich Hertz=0.5; Wilhelm Röntgen=1;
    Henri Becquerel=0.5; Pierre Curie=1; J. J. Thomson=1; Paul Dirac=1; Erwin Schrödinger=1|Schrodinger; Werner Heisenberg=1|Heisenberg; Enrico Fermi=1|Fermi;
    Peter Higgs=1|Higgs; Tim Berners-Lee=2; Bill Gates=1; Elon Musk=1; Steve Jobs=0.5; Jonas Salk=1; Joseph Lister=1; Robert Koch=0.5; Santiago Ramón y Cajal=0.5;
    Sigmund Freud=2|Freud; Ivan Pavlov=1|Pavlov; Carl Linnaeus=1|Linnaeus; Alfred Russel Wallace=1; Richard Dawkins=1; Jim Al-Khalili=0.5; Patrick Moore=1;
    Heston Blumenthal=0.5; Bunsen=0.5|Robert Bunsen; Fahrenheit=0.5; Celsius=0.5|Anders Celsius; Kelvin=0.5|Lord Kelvin; Alfred Nobel=1|Nobel; Wright brothers=1;
    Marconi=1|Guglielmo Marconi; John Logie Baird=1|Logie Baird; Frank Whittle=0.5; Barnes Wallis=0.5; Tim Peake=0.5; Helen Sharman=0.5; Neil Armstrong=1;
    Buzz Aldrin=0.5; Yuri Gagarin=1; Dr Frankenstein=0.5; Doc Brown=0.5; Bill Nye=1; Professor Brian Cox=0.5; Hans Christian Ørsted=0.5; Blaise Pascal=1|Pascal`),

  cq('cn-artist', P, 'Name a famous artist', `
    Pablo Picasso=58|Picasso; Vincent van Gogh=56|Van Gogh; Leonardo da Vinci=50|Da Vinci|Leonardo; Claude Monet=30|Monet; Michelangelo=30; Rembrandt=16;
    Banksy=18; Andy Warhol=16|Warhol; Salvador Dalí=18|Dali|Dalí; Frida Kahlo=12|Kahlo; Leonardo=0.5; Raphael=6; Henri Matisse=6|Matisse; Paul Cézanne=4|Cezanne;
    Edgar Degas=4|Degas; Auguste Renoir=4|Renoir; Édouard Manet=3|Manet; J. M. W. Turner=6|Turner; John Constable=6|Constable; L. S. Lowry=6|Lowry; David Hockney=6|Hockney;
    Damien Hirst=6|Hirst; Tracey Emin=4|Emin; Jackson Pollock=6|Pollock; Mark Rothko=3|Rothko; Roy Lichtenstein=3|Lichtenstein; Keith Haring=2; Jean-Michel Basquiat=3|Basquiat;
    Gustav Klimt=4|Klimt; Edvard Munch=4|Munch; Johannes Vermeer=4|Vermeer; Sandro Botticelli=3|Botticelli; Caravaggio=3; Titian=2; Donatello=2; Giotto=1;
    Hieronymus Bosch=2|Bosch; Pieter Bruegel=2|Bruegel; Jan van Eyck=1|Van Eyck; Peter Paul Rubens=2|Rubens; Diego Velázquez=2|Velazquez; Francisco Goya=2|Goya;
    El Greco=2; Albrecht Dürer=1|Durer; Hans Holbein=1|Holbein; Thomas Gainsborough=2|Gainsborough; Joshua Reynolds=1; William Blake=2; Francis Bacon=2;
    Lucian Freud=2; Henry Moore=3; Barbara Hepworth=2; Antony Gormley=2|Gormley; Anish Kapoor=1; Grayson Perry=2; Bridget Riley=1; Peter Blake=1; Beryl Cook=1;
    Jack Vettriano=1; Georgia O'Keeffe=2; Edward Hopper=2; Norman Rockwell=1; Grant Wood=1; Andy Goldsworthy=0.5; Yayoi Kusama=2|Kusama; Ai Weiwei=1; Jeff Koons=1;
    Marcel Duchamp=1|Duchamp; René Magritte=2|Magritte; Joan Miró=2|Miro; Paul Klee=1|Klee; Wassily Kandinsky=2|Kandinsky; Piet Mondrian=2|Mondrian; Marc Chagall=1|Chagall;
    Amedeo Modigliani=1|Modigliani; Paul Gauguin=2|Gauguin; Georges Seurat=1|Seurat; Henri de Toulouse-Lautrec=1|Toulouse-Lautrec; Camille Pissarro=1; Berthe Morisot=0.5;
    Mary Cassatt=0.5; Gustave Courbet=0.5; Eugène Delacroix=1|Delacroix; Jacques-Louis David=0.5; Caspar David Friedrich=0.5; Egon Schiele=1; Auguste Rodin=2|Rodin;
    Alexander Calder=0.5; Louise Bourgeois=1; Hokusai=2|Katsushika Hokusai; Hiroshige=0.5; Diego Rivera=1; Fernando Botero=1; Damien=0.5; Bob Ross=4; Rolf Harris=0.5;
    Tony Hart=1; Charles Rennie Mackintosh=1; William Morris=1; Beatrix Potter=1; Quentin Blake=2; Raymond Briggs=0.5; Axel Scheffler=0.5; Stan Lee=0.5; Walt Disney=1`),

  cq('cn-greek-god', P, 'Name a Greek god or goddess', `
    Zeus=72; Poseidon=50; Hades=44; Athena=38; Apollo=36; Aphrodite=34; Hermes=28; Ares=24; Hera=24; Artemis=20; Dionysus=12; Hephaestus=10; Demeter=10;
    Persephone=8; Eros=6; Nike=6; Hestia=4; Gaia=4; Cronus=4|Kronos; Uranus=3; Rhea=2; Helios=3; Selene=2; Eos=1; Pan=4; Hecate=2; Nemesis=2; Hypnos=1;
    Thanatos=1; Morpheus=1; Iris=1; Tyche=0.5; Hebe=0.5; Asclepius=1; Prometheus=3; Atlas=4; Hyperion=0.5; Oceanus=0.5; Tethys=0.5; Themis=0.5; Mnemosyne=0.5;
    Nyx=1; Erebus=0.5; Chaos=1; Eris=1; Triton=1; Amphitrite=0.5; Proteus=0.5; Nereus=0.5; Boreas=0.5; Zephyrus=0.5; Aeolus=0.5; Harmonia=0.5; Phobos=0.5;
    Deimos=0.5; Hercules=4|Heracles; Achilles=1; Perseus=1; Medusa=1; Muses=0.5|Calliope|Clio; Fates=0.5; Furies=0.5; Titans=0.5; Plutus=0.5; Priapus=0.5;
    Hymen=0.5; Janus=0.5; Jupiter=0.5; Mars=0.5; Venus=0.5; Mercury=0.5; Neptune=0.5; Pluto=0.5; Minerva=0.5; Diana=0.5; Cupid=0.5; Vulcan=0.5; Bacchus=0.5; Juno=0.5; Ceres=0.5`),

  cq('cn-language', P, 'Name a language', `
    English=66; French=64; Spanish=62; German=54; Italian=42; Chinese=32|Mandarin|Cantonese; Japanese=26; Russian=22; Arabic=20; Portuguese=20; Welsh=14;
    Hindi=12; Greek=10; Dutch=10; Polish=8; Swedish=6; Latin=10; Gaelic=8|Irish|Scottish Gaelic|Irish Gaelic; Korean=6; Turkish=6; Urdu=6; Punjabi=5; Bengali=4;
    Hebrew=4; Norwegian=4; Danish=4; Finnish=3; Icelandic=2; Hungarian=2; Czech=2; Romanian=2; Bulgarian=1; Croatian=1; Serbian=1; Ukrainian=3; Thai=3; Vietnamese=3;
    Indonesian=2; Malay=1; Tagalog=2|Filipino; Swahili=3; Zulu=2; Afrikaans=2; Xhosa=1; Yoruba=1; Igbo=1; Hausa=1; Amharic=1; Somali=1; Persian=2|Farsi;
    Tamil=2; Telugu=1; Gujarati=2; Marathi=1; Kannada=0.5; Malayalam=0.5; Nepali=1; Sinhala=0.5; Pashto=1; Kurdish=1; Armenian=1; Georgian=1; Albanian=1;
    Lithuanian=0.5; Latvian=0.5; Estonian=0.5; Slovak=0.5; Slovenian=0.5; Basque=1; Catalan=2; Galician=0.5; Breton=0.5; Cornish=1; Manx=0.5; Scots=1;
    Maori=1|Te Reo Māori; Hawaiian=1; Samoan=0.5; Tongan=0.5; Fijian=0.5; Inuktitut=0.5; Cherokee=0.5; Navajo=0.5; Quechua=0.5; Guarani=0.5; Aymara=0.5;
    Esperanto=2; Klingon=1; Elvish=1; Sign language=2|BSL|British Sign Language|ASL; Braille=0.5; Morse code=0.5; Sanskrit=1; Ancient Greek=1; Old English=0.5;
    Yiddish=1; Maltese=0.5; Luxembourgish=0.5; Faroese=0.5; Romani=0.5; Creole=1|Haitian Creole; Patois=1; Mongolian=1; Tibetan=0.5; Khmer=0.5; Lao=0.5; Burmese=0.5;
    Uzbek=0.5; Kazakh=0.5; Azerbaijani=0.5; Belarusian=0.5; Macedonian=0.5; Bosnian=0.5; Javanese=0.5; Cebuano=0.5; Hmong=0.5; Shona=0.5; Wolof=0.5; Tigrinya=0.5`),

  cq('cn-celebration', P, 'Name a festival or celebration', `
    Christmas=72; Easter=54; Halloween=46; Birthday=30; New Year=30|New Year's Eve|New Year's Day|Hogmanay; Diwali=24; Bonfire Night=20|Guy Fawkes Night|Fireworks Night;
    Eid=18|Eid al-Fitr|Eid al-Adha; Hanukkah=14|Chanukah; Chinese New Year=14|Lunar New Year; Thanksgiving=14; Wedding=14; Valentine's Day=16|Valentines;
    St Patrick's Day=10|Saint Patrick's Day; Mother's Day=8; Father's Day=6; Anniversary=8; Carnival=8; Glastonbury=4; Mardi Gras=6; Pancake Day=8|Shrove Tuesday;
    Holi=6; Ramadan=8; Passover=4; Burns Night=4; St Andrew's Day=2; St David's Day=2; St George's Day=3; Independence Day=6|Fourth of July|July 4th;
    Oktoberfest=6; Notting Hill Carnival=4; Day of the Dead=4|Día de los Muertos; Christening=4|Baptism; Graduation=4; Bar mitzvah=4|Bat mitzvah;
    Baby shower=4; Hen party=4|Hen do; Stag party=4|Stag do; Retirement=2; Engagement=2; Housewarming=1; Remembrance Day=3|Armistice Day; Boxing Day=4;
    Christmas Eve=3; Good Friday=2; Whitsun=1|Pentecost; Lent=1; Advent=2; Epiphany=1; Harvest festival=3; May Day=3; Midsummer=2; Summer solstice=2|Solstice;
    Yom Kippur=2; Rosh Hashanah=2; Purim=1; Sukkot=0.5; Vaisakhi=1|Baisakhi; Navratri=1; Raksha Bandhan=1; Ganesh Chaturthi=0.5; Onam=0.5; Pongal=0.5;
    Songkran=1; Loy Krathong=0.5; Mid-Autumn Festival=1|Moon Festival; Dragon Boat Festival=1; Obon=0.5; Hanami=0.5; Tet=0.5; Nowruz=1|Persian New Year;
    Kwanzaa=1; Juneteenth=1; Cinco de Mayo=2; La Tomatina=2; Running of the Bulls=1|San Fermín; Venice Carnival=1; Rio Carnival=2; Burning Man=1; Coachella=1;
    King's Birthday=0.5; Jubilee=1; Coronation=1; Trooping the Colour=1; Eurovision=1; Pride=2; Bastille Day=2; Australia Day=1; Canada Day=1; Labor Day=1;
    Memorial Day=1; Martin Luther King Day=0.5; Presidents' Day=0.5; Groundhog Day=1; April Fools' Day=2; Earth Day=0.5; Twelfth Night=1; Wassail=0.5;
    Apple Day=0.5; Up Helly Aa=0.5; Eisteddfod=1; Edinburgh Festival=1|Fringe; Hay Festival=0.5; Wimbledon=0.5; Bank holiday=2; Party=1; Festival=1; Fête=1`),

  cq('cn-mythical-creature', P, 'Name a mythical creature', `
    Dragon=72; Unicorn=66; Mermaid=46; Phoenix=28; Griffin=20|Gryphon; Centaur=22; Minotaur=18; Pegasus=20; Vampire=18; Werewolf=20; Fairy=20; Troll=16;
    Goblin=14; Giant=10; Yeti=14|Abominable Snowman; Bigfoot=10|Sasquatch; Loch Ness Monster=12|Nessie; Ogre=10; Elf=10; Dwarf=6; Gnome=8; Leprechaun=10;
    Medusa=10|Gorgon; Cyclops=12; Sphinx=8; Hydra=8; Kraken=8; Siren=6; Banshee=6; Ghost=6; Zombie=6; Witch=4; Wizard=3; Pixie=8; Sprite=4; Nymph=4; Satyr=4;
    Faun=4; Harpy=4; Chimera=4; Basilisk=4; Cerberus=6; Hippogriff=3; Kelpie=3; Selkie=3; Golem=3; Genie=6|Djinn; Imp=4; Gremlin=3; Hobgoblin=2; Bogeyman=3;
    Wendigo=2; Chupacabra=3; Manticore=2; Cockatrice=1; Wyvern=2; Thunderbird=1; Roc=1; Behemoth=1; Leviathan=2; Jabberwocky=1; Bunyip=1; Kitsune=1; Tengu=0.5;
    Kappa=0.5; Oni=0.5; Qilin=0.5|Kirin; Naga=0.5; Garuda=0.5; Rakshasa=0.5; Valkyrie=1; Fenrir=1; Jörmungandr=0.5; Sleipnir=0.5; Gargoyle=3; Mummy=2;
    Frankenstein's monster=1; Hellhound=1; Grim Reaper=1; Angel=2; Demon=2; Devil=1; Cherub=0.5; Changeling=1; Brownie=1; Boggart=1; Will-o'-the-wisp=1;
    Black Shuck=0.5; Beast of Bodmin=0.5; Mothman=1; Jersey Devil=0.5; Krampus=1; Tooth Fairy=3; Easter Bunny=2; Santa Claus=1; Sea serpent=2; Merman=2;
    Water horse=0.5; Hobbit=1; Orc=3; Ent=1; Balrog=0.5; Dementor=1; Hydra (Lernaean)=0.5; Lamassu=0.5; Simurgh=0.5; Ifrit=0.5; Ghoul=1; Wraith=1; Poltergeist=1`),

  // ── Words & Brands ──
  derive('cn-body', W, 'Name a part of the body', base('open-body'), {
    top: `Head=56; Arm=50; Leg=50; Hand=44; Foot=40|Feet; Eye=40|Eyes; Nose=36; Mouth=32; Ear=32|Ears; Heart=28; Brain=22; Finger=22; Toe=18; Knee=18;
      Stomach=18|Tummy|Belly; Elbow=16; Shoulder=14; Neck=14; Back=10; Chest=8; Hair=10; Teeth=10|Tooth; Tongue=8; Lungs=8|Lung; Lips=6; Chin=6; Skin=6;
      Liver=6; Kidney=6; Cheek=4; Forehead=4; Eyebrow=4; Ankle=6; Wrist=6; Thumb=6; Bone=4; Muscle=4; Spine=4; Skull=4; Ribs=4` }),

  derive('cn-colour', W, 'Name a colour', base('open-colours'), {
    top: `Red=72; Blue=70; Green=66; Yellow=62; Purple=46; Orange=46; Pink=44; Black=40; White=36; Brown=30; Grey=24|Gray; Gold=10; Silver=10;
      Turquoise=8; Navy=6|Navy blue; Maroon=4; Violet=6; Indigo=6; Lilac=4; Magenta=4; Teal=4; Beige=4; Cream=3; Lavender=3; Cyan=3; Burgundy=3;
      Crimson=3; Scarlet=3; Lime=3|Lime green; Ivory=2` }),

  cq('cn-shape', W, 'Name a shape', `
    Circle=72; Square=70; Triangle=68; Rectangle=56; Oval=36; Star=32; Heart=28; Diamond=26; Pentagon=26; Hexagon=26; Octagon=22; Cube=14; Sphere=12;
    Pyramid=12; Cylinder=10; Cone=10; Rhombus=10; Trapezium=8|Trapezoid; Parallelogram=8; Kite=6; Crescent=6; Semicircle=6|Semi-circle; Ellipse=4; Cuboid=6;
    Prism=6|Triangular prism; Decagon=4; Heptagon=4; Nonagon=3; Dodecagon=1; Arrow=2; Cross=2; Spiral=2; Ring=1|Annulus; Quadrilateral=3; Polygon=3;
    Tetrahedron=2; Octahedron=1; Icosahedron=1; Dodecahedron=1; Torus=1|Doughnut; Hemisphere=2; Square-based pyramid=1; Right-angled triangle=1;
    Equilateral triangle=2; Isosceles triangle=2; Scalene triangle=1; Oblong=3; Teardrop=1; Squircle=0.5; Hendecagon=0.5; Trefoil=0.5; Pentagram=1; Hexagram=0.5;
    Parallelepiped=0.5; Frustum=0.5; Rhomboid=0.5; Chevron=1; Lozenge=0.5; Arc=1; Sector=1; Segment=0.5; Line=1; Point=0.5; Dot=0.5; Moon=1; Shield=0.5; Egg=1`),

  cq('cn-rhymes-cat', W, 'Name a word that rhymes with cat', `
    Hat=70; Bat=66; Mat=62; Rat=62; Sat=46; Fat=44; Pat=34; Flat=32; Chat=30; That=24; Vat=16; Splat=14; Spat=10; Brat=12; Gnat=10; Scat=6; Slat=6;
    Drat=6; Prat=8; Tat=6; At=10; Acrobat=6; Diplomat=4; Thermostat=4; Aristocrat=4; Democrat=4; Habitat=4; Laundromat=2; Wombat=6; Doormat=4; Format=4;
    Chitchat=2; Combat=2; Cravat=3; Sprat=3; Tomcat=3; Bobcat=3; Wildcat=2; Copycat=3; Top hat=2; Sunhat=1; Bath mat=1; Stat=2; Kat=1; Matt=2; Nat=2; Frat=1;
    Plait=1; Begat=0.5; Caveat=0.5; Cowpat=1; Fruit bat=1; Hard hat=1; Old hat=0.5; Bowler hat=0.5; Mouse mat=1; Yoga mat=1; Welcome mat=0.5; Place mat=1|Placemat;
    Nonfat=0.5; Low-fat=0.5; Dingbat=1; Ziggurat=0.5; Bureaucrat=1; Technocrat=0.5; Autocrat=0.5; Plutocrat=0.5; Hellcat=0.5; Polecat=1; Meerkat=1;
    Fat cat=1; Pussycat=1; Alley cat=0.5; Kitty cat=0.5; Scaredy-cat=0.5; Butterfat=0.5; Rat-a-tat=0.5; Tit for tat=0.5; Thereat=0.5; Whereat=0.5; Firebat=0.5;
    Cricket bat=0.5; Baseball bat=0.5; Vampire bat=0.5; Water rat=0.5; Lab rat=0.5; Gym rat=0.5; Pack rat=0.5; Muskrat=1; Brickbat=0.5; Hazmat=0.5; Mudflat=0.5;
    Salt flat=0.5; Rug rat=0.5; Matte=0.5; Ratatat=0.5`,
  { reject: 'Cat' }),

  cq('cn-car-brand', W, 'Name a car manufacturer', `
    Ford=62; BMW=52; Mercedes=46|Mercedes-Benz|Merc; Toyota=44; Volkswagen=40|VW; Audi=40; Ferrari=34; Honda=30; Nissan=26; Porsche=24; Vauxhall=22|Opel;
    Lamborghini=22; Tesla=24; Jaguar=18; Land Rover=16|Range Rover; Rolls-Royce=16|Rolls Royce; Bentley=14; Aston Martin=14; Kia=14; Hyundai=14; Peugeot=14;
    Renault=14; Fiat=14; Volvo=14; Citroën=10|Citroen; Mini=10; Mazda=10; Skoda=8; Seat=6|SEAT; Suzuki=8; Mitsubishi=6; Subaru=6; Lexus=6; Chevrolet=8|Chevy;
    Jeep=6; Dodge=4; Cadillac=4; Chrysler=3; Buick=2; GMC=1; Lincoln=2; Alfa Romeo=4; Maserati=4; McLaren=6; Bugatti=6; Lotus=4; Dacia=4; Smart=2; MG=4;
    Morgan=1; Caterham=1; TVR=1; Triumph=1; Austin=1; Morris=1; Rover=2; Reliant=2|Reliant Robin; Hillman=0.5; Sunbeam=0.5; Talbot=0.5; Lada=2; Skoda Auto=0.5;
    Tata=1; Mahindra=1; BYD=2; Geely=1; Great Wall=0.5; Chery=0.5; Nio=0.5; Xpeng=0.5; Polestar=1; Cupra=2; DS=1; Genesis=1; Infiniti=1; Acura=1; Datsun=1;
    Daihatsu=1; Isuzu=1; Proton=1; Perodua=0.5; Holden=1; Saab=2; Koenigsegg=1; Pagani=1; Rimac=0.5; Lucid=0.5; Rivian=0.5; Fisker=0.5; DeLorean=2; Hummer=2;
    Pontiac=1; Oldsmobile=0.5; Plymouth=0.5; Saturn=0.5; Mercury=0.5; AMC=0.5; Studebaker=0.5; Packard=0.5; Trabant=1; Wartburg=0.5; Zastava=0.5; Yugo=0.5;
    Lancia=1; Abarth=1; Alpine=1; Bristol=0.5; Ginetta=0.5; Noble=0.5; Ariel=0.5; Radical=0.5; Vauxhall Motors=0.5; Ssangyong=0.5|KGM; Lynk & Co=0.5; Ora=0.5; Omoda=0.5`),

  cq('cn-clothing-brand', W, 'Name a clothing brand', `
    Nike=60; Adidas=56; Gucci=26; Puma=24; Primark=22; Zara=22; H&M=20|H and M; Levi's=18|Levis; Next=14; Gap=14; Uniqlo=10; Topshop=8; Superdry=10;
    Ralph Lauren=12|Polo Ralph Lauren; Tommy Hilfiger=12; Calvin Klein=12; Lacoste=10; Hugo Boss=10|Boss; Armani=10|Emporio Armani|Giorgio Armani; Versace=10; Prada=10;
    Chanel=12; Louis Vuitton=10; Burberry=10; Dior=8; Balenciaga=6; Fendi=4; Givenchy=3; Saint Laurent=3|YSL|Yves Saint Laurent; Moncler=4; Stone Island=6;
    The North Face=10|North Face; Under Armour=6; Reebok=8; New Balance=6; Converse=6; Vans=6; Fila=4; Umbro=4; Kappa=3; Champion=3; Ellesse=3; Le Coq Sportif=1;
    Asics=4; Skechers=3; Timberland=4; Dr. Martens=4|Doc Martens|DMs; Clarks=4; Crocs=4; UGG=4|Uggs; Barbour=4; Fred Perry=4; Ben Sherman=2; Hollister=6; Abercrombie & Fitch=4|Abercrombie;
    Jack Wills=2; Joules=2; Fat Face=2|FatFace; White Stuff=1; Boden=2; Hobbs=1; Jigsaw=1; Whistles=1; Reiss=2; Ted Baker=4; Paul Smith=2; Vivienne Westwood=2;
    Alexander McQueen=2; Stella McCartney=2; Victoria Beckham=1; Mulberry=2; Jack & Jones=2; River Island=6; New Look=6; Marks & Spencer=6|M&S|Marks and Spencer;
    TU=1; George=2|George at Asda; F&F=1; Matalan=3; Peacocks=1; TK Maxx=2; Boohoo=4; PrettyLittleThing=4|PLT; ASOS=6; Shein=6; Mango=4; Bershka=2; Pull&Bear=2;
    Stradivarius=1; Massimo Dutti=1; COS=1; Weekday=0.5; Monki=0.5; & Other Stories=0.5; Urban Outfitters=2; American Eagle=2; Old Navy=2; Banana Republic=1; J.Crew=1;
    Lululemon=4; Gymshark=6; Sweaty Betty=1; Patagonia=2; Columbia=1; Jack Wolfskin=1; Berghaus=2; Regatta=1; Rab=0.5; Arc'teryx=1; Canada Goose=3; Off-White=2;
    Supreme=4; Palace=2; Bape=1|A Bathing Ape; Stüssy=1|Stussy; Carhartt=2; Dickies=1; Wrangler=2; Lee=2; Diesel=3; G-Star=1; Replay=0.5; Pepe Jeans=1; Guess=3;
    Michael Kors=3; Kate Spade=1; Coach=1; Tory Burch=0.5; Hermès=2|Hermes; Valentino=2; Dolce & Gabbana=3|D&G; Moschino=2; Kenzo=1; Lanvin=0.5; Celine=1; Loewe=0.5;
    Bottega Veneta=1; Miu Miu=1; Jacquemus=0.5; Ganni=0.5; Acne Studios=0.5; Sandro=0.5; Maje=0.5; Zadig & Voltaire=0.5; Desigual=0.5; Benetton=2|United Colors of Benetton`),

  cq('cn-social-app', W, 'Name a social media app', `
    Facebook=64; Instagram=62; TikTok=60; Twitter=46|X; Snapchat=44; WhatsApp=30; YouTube=30; LinkedIn=16; Pinterest=14; Reddit=12; Tumblr=6; Threads=6;
    BeReal=4; Discord=6; Telegram=6; WeChat=4; Weibo=1; Twitch=4; Bluesky=4; Mastodon=2; Myspace=6|MySpace; Bebo=4; Vine=4; Google+=2|Google Plus; Friends Reunited=2;
    Clubhouse=1; Signal=2; Messenger=4|Facebook Messenger; Viber=1; Line=1; KakaoTalk=0.5; Quora=1; Flickr=1; Periscope=1; Musical.ly=1; Tinder=2; Hinge=1; Bumble=1;
    Strava=1; Nextdoor=1; VK=0.5|VKontakte; Douyin=0.5; Kuaishou=0.5; Xiaohongshu=0.5|RedNote; Lemon8=0.5; Yik Yak=0.5; Ask.fm=0.5; Path=0.5; Orkut=0.5; Friendster=0.5;
    Hi5=0.5; Habbo=0.5; Vero=0.5; Ello=0.5; Parler=0.5; Truth Social=1; Gab=0.5; Rumble=0.5; Substack=1; Medium=0.5; Patreon=0.5; OnlyFans=1; Kick=0.5; Steam=0.5;
    Roblox=0.5; Duolingo=0.5; Spotify=0.5; Snap=0.5; Insta=0.5; FaceTime=0.5; iMessage=0.5; Zoom=0.5; Teams=0.5; Slack=0.5; Skype=1; MSN=1|MSN Messenger; ICQ=0.5`),

  cq('cn-supermarket', W, 'Name a supermarket', `
    Tesco=66; Sainsbury's=54|Sainsburys; Asda=52; Aldi=50; Lidl=48; Morrisons=42; Waitrose=34; Co-op=28|Coop|The Co-operative; Marks & Spencer=22|M&S|Marks and Spencer;
    Iceland=20; Walmart=12; Costco=10; Ocado=6; Spar=6; Londis=2; Budgens=2; Nisa=1; Booths=2; Farmfoods=2; Home Bargains=2; B&M=2; Whole Foods=4; Kroger=3;
    Target=4; Trader Joe's=3; Safeway=3; Albertsons=1; Publix=1; Wegmans=1; Aldi Süd=0.5; Carrefour=6; Auchan=2; Leclerc=2|E.Leclerc; Intermarché=1; Casino=0.5; Monoprix=1;
    Mercadona=2; Edeka=1; Rewe=1; Kaufland=1; Netto=2; Penny=1; Billa=0.5; Spar International=0.5; Albert Heijn=2; Jumbo=1; Delhaize=1; Colruyt=0.5; Esselunga=0.5;
    Conad=0.5; Coop Italia=0.5; Migros=1; Coop Switzerland=0.5; ICA=0.5; Rema 1000=0.5; Dunnes Stores=2|Dunnes; SuperValu=2; Centra=1; Tesco Express=1; Sainsbury's Local=1;
    Woolworths=4; Coles=2; IGA=1; Pick n Pay=1; Shoprite=1; Checkers=1; Loblaws=1; Sobeys=0.5; Metro=0.5; Fortnum & Mason=1; Harrods=1|Harrods Food Hall; Selfridges=0.5;
    Somerfield=2; Safeway UK=1; Kwik Save=2; Netto UK=1; Gateway=0.5; Presto=0.5; Fine Fare=0.5; Bejam=0.5; Wm Morrison=0.5; Amazon Fresh=2; Getir=0.5; Gopuff=0.5;
    Whole Foods Market=0.5; Sam's Club=1; Meijer=1; H-E-B=1|HEB; Food Lion=0.5; Giant=0.5; Stop & Shop=0.5; ShopRite (US)=0.5; Winn-Dixie=0.5; Piggly Wiggly=1;
    7-Eleven=2|7 Eleven; One Stop=1; Premier=1; McColl's=1; Martin's=0.5; Costcutter=2; Lifestyle Express=0.5; Bargain Booze=0.5; Holland & Barrett=0.5; Boots=0.5`),

  derive('cn-hobby', W, 'Name a hobby', base('open-hobbies'), {
    top: `Reading=56; Gardening=40; Cooking=34; Painting=32; Fishing=30; Knitting=26; Photography=24; Gaming=22|Video games; Walking=18|Hiking; Running=18;
      Swimming=16; Cycling=14; Dancing=16; Baking=14; Singing=12; Drawing=12; Sewing=10; Writing=8; Golf=8; Crochet=6; Stamp collecting=6; Bird watching=6|Birdwatching;
      Chess=6; Yoga=6; Camping=6; Travelling=6|Travel; Playing music=4|Playing an instrument; Woodwork=4; Pottery=4; Jigsaws=4` }),

  derive('cn-transport', W, 'Name a form of transport', { id: 'open-transport+evd-vehicles', answers: [...base('open-transport').answers, ...base('evd-vehicles').answers] }, {
    top: `Car=74; Bus=66; Train=62; Bicycle=50|Bike; Plane=50|Aeroplane|Airplane; Boat=36; Ship=24; Motorbike=24|Motorcycle; Taxi=20|Cab; Helicopter=20;
      Lorry=12|Truck; Van=12; Tram=12; Ferry=10; Scooter=10|E-scooter|Electric scooter; Underground=8|Tube|Metro|Subway|Tube train; Hot air balloon=6; Rocket=6; Walking=4; Skateboard=4; Coach=6;
      Submarine=4; Yacht=3; Canoe=3; Horse=4; Hovercraft=4; Cable car=3; Speedboat=2; Cruise ship=2; Jet ski=2; Gondola=2; Camel=2; Rickshaw=2; Narrowboat=1` }),

  derive('cn-element', W, 'Name a chemical element', base('sci-elements'), {
    top: `Oxygen=60; Hydrogen=56; Carbon=40; Gold=32; Iron=32; Helium=28; Nitrogen=24; Silver=18; Copper=16; Sodium=10; Lead=8; Calcium=8; Aluminium=8|Aluminum;
      Uranium=6; Zinc=6; Potassium=6; Neon=6; Mercury=6; Platinum=5; Lithium=5; Magnesium=5; Chlorine=4; Sulphur=4|Sulfur; Tin=4; Titanium=3; Plutonium=3` }),
];
