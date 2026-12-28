// Everything the page shows as a list. img files live in img/, sound in audio/, games in play/.
const FRAMES = [
 {img:'school', t:'The first day at Hudson Science', alt:'Kids cross a footbridge into a tall brick school by the Hudson River', b:[],
  p:'Your high school is invented, but it borrows from the real Stuyvesant High School: ten stories, escalators, a footbridge over West Street, and an entrance exam. The first puzzle is finding room 837.'},
 {img:'class', t:'A geometry lesson with a clay elephant', alt:'A teacher points at a clay elephant that has collapsed on broken breadstick legs',
  b:[{w:'Teacher',s:'Twice as tall, eight times as heavy. The legs did not get the message.',x:30,y:5}],
  p:'Your teacher makes a clay elephant twice as tall. It now weighs eight times as much, but its legs are only four times as strong, so they snap.'},
 {img:'pool', t:'The school swim meet', alt:'A swimmer races in a bright indoor pool while teammates cheer from the deck',
  b:[{w:'Coach',s:'You lost by one second! Yesterday you lost by a whole minute!',x:4,y:5,a:'coach_1'}],
  p:'Hudson Science has its own pool. You get faster by practicing your strokes in rhythm, and by going to bed on time the night before a meet.'},
 {img:'pigeon', t:'Homework, on your street', alt:'A pigeon as tall as a building stands between brick houses',
  b:[{w:'Biscuit',s:'You asked for a bigger pigeon. This is a bigger pigeon.',x:4,y:6}],
  p:'That night you ask for a giant pigeon, and it has the elephant’s problem. You give it thicker legs until it can stand up and reach the pretzel. This game is playable below.'},
 {img:'cafe', big:1, t:'Your first job, at Sal’s café', alt:'Sal stands outside a small café on an old stone street with a price board for bagels and coffee',
  b:[{w:'Sal',s:'The robot makes a perfect coffee. I make a five-dollar mistake. People pay nine.',x:36,y:6}],
  p:'You’re paid $17 an hour, New York’s minimum wage in 2027. A robot can make the coffee, but some customers pay extra for one made by a person.'},
 {img:'store', t:'Clothes for the first day of anything', alt:'A teenager tries on a plaid coat several sizes too big in front of a thrift store mirror while a friend points and a cat sleeps on folded clothes',
  b:[{w:'Shopkeeper',s:'That coat has been to more job interviews than you have.',x:4,y:5}],
  p:'You buy clothes with money you earned, from a thrift store to a fancy boutique, and you can try everything on first. A job interview, a swim meet, and a wedding each call for something different.'},
 {img:'pets', t:'Talking your parents into a pet', alt:'A kid kneels in an animal shelter while a scruffy dog licks their face',
  b:[],
  p:'You can adopt a dog, cat, rabbit, snake, lizard, bird, or fish. First you have to convince your parents, and then you have to do the real work: walks, hay, a heat lamp, or a clean tank.'},
 {img:'church', t:'Sunday at church, if you want to go', alt:'A teenager arrives alone at a sunlit church while an older woman in a grand hat makes room in the pew',
  b:[{w:'Woman in the big hat',s:'Sit here, honey. The next hymn is a long one.',x:4,y:5}],
  p:'You can walk into a neighborhood Episcopal church by yourself, in high school or as an adult. You can sing, help ring the bells, serve lunch to neighbors, or bring your pet to be blessed in October. The game never rewards you for going or punishes you for staying home.'},
 {img:'bagels', t:'You asked for 40 bagels and got 400', alt:'A mountain of bagels sits on a cobblestone street in front of a surprised dentist',
  b:[{w:'Sal’s baker',s:'Four hundred bagels. To one dentist. Do you know what a dentist does with four hundred bagels?',x:4,y:5,a:'baker_1'}],
  p:'You signed the order without checking it. Mistakes happen in the real city, so now you have to get rid of 400 bagels before noon. The pigeons outside have noticed.'},
 {img:'roof', t:'A key to the roof', alt:'Two friends look out from a rooftop with a water tank at golden hour',
  b:[],
  p:'People you help give you keys. A neighbor whose plants you watered gives you the key to the roof, where you can see your school, the harbor, and three more places to explore.'},
 {img:'home', t:'Taxes at your bedroom desk', alt:'A teenager fills in a tax form at a bedroom desk at night while a small sibling holds up a toy dinosaur and a parent brings fruit',
  b:[{w:'Tax helper',s:'Box one is what you earned. Box two is what we already took. Please do not cry on the form.',x:3,y:5,mw:47,a:'tax_1'},{w:'Little sibling',s:'Can Rex be a dependent?',x:52,y:5,mw:22}],
  p:'Your first tax form arrives in January. You find two numbers, answer one question, and get a refund. A dependent is a person you support, so Rex the dinosaur doesn’t count. You can try the form below.'},
 {img:'rain', big:1, t:'A storm, and a robot that missed its ride', alt:'A kid holds an umbrella over a small delivery robot on a rainy street at night',
  b:[{w:'Biscuit',s:'It is waterproof. But it says thank you.',x:5,y:7}],
  p:'Weather changes who is out and what they need. If you help the robot, it remembers you, and a week later it finds you when you’re lost.'},
 {img:'bund', big:1, dusk:1, t:'Shanghai, after your visa is approved', alt:'A kid leans on a railing across the river from the Shanghai skyline at dusk, with lanterns, boats and a dragon kite',
  b:[{w:'Visa clerk',s:'Your photo is excellent. You are not allowed to look that happy.',x:27,y:5,a:'visa_1'}],
  p:'Americans need a visa for an ordinary trip to China, so you apply for one before you fly. Then you step out on the riverfront at dusk.'},
 {img:'lane', dusk:1, big:1, t:'Breakfast in the lane', alt:'A breakfast stall steams in a narrow old Shanghai lane in the morning',
  b:[{w:'Auntie Fang',il:'ayi_1',x:3,y:5,a:'ayi_1'},{w:'Biscuit',s:'What would you like to eat, little friend? Savory pancakes, soy milk, it’s all hot!',x:62,y:5,a:'bis_t1'}],
  p:'Auntie Fang speaks only Mandarin, and Biscuit interprets in your ear. When you order in Chinese, even badly, she gives you a free tea egg.'},
 {img:'college', big:1, t:'College on an island', alt:'Students sit on a lawn on Governors Island in front of a wooden hall, with the Manhattan skyline behind',
  b:[{w:'Ferry captain',s:'The boat drives itself. My job is knowing when to tell it no.',x:5,y:6,a:'captain_1'}],
  p:'In 2036 you start college on Governors Island, where a real climate campus is planned to open in 2029. You ride the ferry to class. If you miss it, you wait with the captain, who has opinions about everything.'},
 {img:'clinic', t:'The day you become the doctor', alt:'A young doctor sits beside an older patient and holds their hand in a hospital room while a colleague watches from the door',
  b:[{w:'Biscuit',s:'My list has five possible illnesses. “Misses her cat” isn’t one of them.',x:4,y:5}],
  p:'The computer lists what might be wrong. You talk to the patient, notice what the computer missed, and decide.'},
 {img:'founder', t:'Or the day you start a company', alt:'Two young founders at a folding table on a Lower Manhattan street at sunset show their bagel app to a family',
  b:[{w:'Your mom',s:'I downloaded it four times. Does that help?',x:4,y:5}],
  p:'Sal keeps running out of bagels, so you build an app that tells neighbors when some are left, and you try to get strangers to pay for it. Your first customer is your mom. The second one is much harder.'},
];
const FAMILY = [
 {img:'wedding', big:1, t:'A wedding on the pier', alt:'A couple under a flower arch by the Brooklyn Bridge at sunset, with friends cheering',
  b:[{w:'Your little cousin',s:'I only dropped the rings once.',x:4,y:6}],
  p:'You can marry on the pier, at City Hall, or in church. The guests are the people you helped in earlier years, so every player’s wedding has a different crowd.'},
 {img:'shoes', t:'You’re late, and your toddler won’t wear shoes', alt:'A parent dressed for work kneels by the door as a toddler runs off with one shoe', b:[],
  p:'You can bargain, race, or let the toddler pick the shoes. The choice follows you to work, where you give a speech wearing one dinosaur sticker.'},
];
const LOOP = [
 ['Somebody needs something','Sal has run out of bagels, or a neighbor’s app is broken.'],
 ['You ask Biscuit to do it','You choose from pictures, so a child who can’t read yet can play.'],
 ['You check the work','Something is often a little wrong. Spotting it is the skill the game teaches.'],
 ['You sign your name','You’re paid if it’s right. If it’s wrong, the city shows you.'],
];
const TOYS = [
 {f:'pigeon', t:'Giant pigeon', p:'Make a pigeon as tall as a building and keep its legs from giving out. It teaches why big animals need thick legs.'},
 {f:'bagel', t:'Bagel to the back of the head', p:'Throw a bagel so hard that it goes around the Earth and hits you from behind. It teaches how orbits work.'},
 {f:'mice', t:'Hide and seek with mice', p:'You’re the cat. The mice you miss have babies, and soon you can’t find any. It teaches natural selection.'},
];
// word by word: characters, pinyin, English. 一 and 不 carry the tone they take in the sentence.
const ZH = {
 ayi_1: [['小朋友','xiǎopéngyǒu','little friend','，'],['吃','chī','eat'],['点','diǎn','a bit'],['什么','shénme','what','？'],['煎饼','jiānbing','savory pancake','、'],['豆浆','dòujiāng','soy milk','，'],['都','dōu','all'],['是','shì','is'],['热的','rè de','hot','！']],
 kid_1: [['我','wǒ','I'],['要','yào','want'],['一个','yí gè','one'],['煎饼','jiānbing','savory pancake','，'],['不要','bú yào','don’t want'],['辣','là','spicy','，'],['谢谢','xièxie','thank you'],['阿姨','āyí','Auntie','。']],
 ayi_2: [['你的','nǐ de','your'],['中文','Zhōngwén','Chinese'],['嘛','ma','well…','，'],['马马虎虎','mǎmǎhūhū','so-so (horse horse, tiger tiger)','。'],['不过','búguò','but','，'],['胆子','dǎnzi','courage'],['很','hěn','very'],['大','dà','big','！']],
 ayi_3: [['哎哟','āiyō','oh my','，'],['说得','shuō de','spoken'],['真','zhēn','really'],['好','hǎo','well','！'],['再','zài','also'],['送','sòng','give free'],['你','nǐ','you'],['一个','yí gè','one'],['茶叶蛋','cháyèdàn','tea egg','。']],
};
const WORD_AUDIO = []; // single-word clips that passed the tone check
const AUDIO_LATER = []; // lines still being made: no play button yet
const DRILL = [
 {w:'Auntie Fang', zh:'ayi_1'},
 {w:'Biscuit', en:'What would you like to eat, little friend? Savory pancakes, soy milk, it’s all hot!', a:'bis_t1'},
 {w:'Biscuit', en:'Now you try. Say: I’d like one pancake, not spicy. Thank you, Auntie.', a:'bis_ask'},
 {w:'You', zh:'kid_1'},
 {w:'Auntie Fang', zh:'ayi_2'},
 {w:'Biscuit', en:'Your Chinese is so-so. But you’re brave!', a:'bis_t2'},
 {w:'Auntie Fang', zh:'ayi_3'},
 {w:'Biscuit', en:'Oh, well said! Here’s a free tea egg, too.', a:'bis_t3'},
];
const JOBS = [
 ['Café worker','$17 an hour','A customer wants “the usual.” It’s their first visit.'],
 ['Home health aide','$36,120 a year','You cook lunch for Mr. Delgado and notice he isn’t telling his usual jokes.'],
 ['Restaurant cook','$38,730 a year','Nine orders arrive at once, and one guest sends back the soup for being too hot.'],
 ['Hairstylist','$43,960 a year','A customer asks for “just a little off the top.” You both hear something different.'],
 ['Sports coach','$60,160 a year','Your slowest swimmer wants to race. You decide who goes in.'],
 ['Elementary school teacher','$72,650 a year','You teach fractions to 25 kids with one pizza.'],
 ['City council aide','$77,350 a year','Cars speed past a school. You time them, write a proposal, and need 26 of 51 votes.'],
 ['Nurse','$101,420 a year','The monitor says all is well. The patient’s face says otherwise.'],
 ['Civil engineer','$108,670 a year','You test a new footbridge with a marching band.'],
 ['Consultant','$113,790 a year','The AI makes your slides in four wild styles, and one chart says 60 minutes instead of 6.'],
 ['Lawyer','$185,840 a year','You find the line in a lease that charges extra for looking at the moon.'],
 ['Doctor','$277,260 a year','You ask the one question that explains everything.'],
 ['Startup founder','Often nothing at first','You pitch to an investor who is eating soup.'],
];
const SPORTS = [
 ['Swimming','Tap in rhythm with your breathing. Rush it, and you swallow water and slow down.'],
 ['Pickup basketball','Older players let you in once you learn everyone’s name.'],
 ['Soccer on the pier','The ball goes in the river sooner or later. A ferry captain throws it back.'],
 ['Running along the Hudson','Your phone counts the miles, and a small dog joins you every time.'],
 ['Table tennis in Shanghai','An eighty-year-old beats you 11 to 0 and then teaches you how she did it.'],
];
const FRIENDS = [
 'Everyone walks around the same city, so you can explore, swim, or chase pigeons together.',
 'At Sal’s, players split the work: one takes orders, one carries, and one checks the bagels. More players bring more customers.',
 'Swim meets and runs along the river become races between friends.',
 'Everyone keeps their own money, home, pets, and story. Friends visit as guests.',
 'If one player leaves, the others keep playing.',
 'There is no typing, voice chat, or names. Players wave, cheer, shrug, and point.',
];
const PRICES = [['Subway ride','$3',3],['Coffee made by the robot','$5',5],['Coffee made by Sal','$9',9],['One hour of work at the café','$17',17],['Monthly rent for a studio apartment in Manhattan','$3,525',3525]];
const CLUES = [
 'A new tower by the harbor is a few floors taller every morning, because robots build it overnight.',
 'Every robot carries a permit plate, and robots have to wait in line like everyone else.',
 'Office workers spend their day checking what AI wrote and signing their names.',
 'American and Chinese inspectors have lunch together at the ferry terminal.',
 'Adults change the subject when anyone mentions one particular summer.',
 'Floodgates along the East River fold up out of the sidewalk before a storm. Those gates are already real.',
];
const TIERS = ['Draws fewer pixels, which makes the picture a little softer','Simplifies shadows','Shows fewer people and pigeons','Thins out trees and grass','Simplifies reflections'];
const CITIES = [
 ['Lower Manhattan','Free, official','First. Every street can be explored.'],
 ['The rest of Manhattan','Free, official','Next, a few subway stops: Central Park, Times Square, the Met.'],
 ['Shanghai','None that’s free and official','A few neighborhoods built by hand, for the Mandarin.'],
 ['Tokyo','Free, official, commercial use allowed','The next full city.'],
 ['Berlin','Free, official','After Tokyo.'],
 ['Hong Kong','Free, official, whole territory','An option. People there mostly speak Cantonese.'],
 ['The Moon','Free, from NASA','A late trip to a base near the south pole.'],
];
const OPEN = ['Is Day One the right name?','Should Shanghai come second, or wait until the first day in New York is proven fun?','Should the first version run only in a web browser? I recommend yes, because kids can open it from a link.'];
