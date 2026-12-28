// Everything the page shows as a list. img files live in img/, sound in audio/, games in play/.
const FRAMES = [
 {img:'school', t:'The first day at Hudson Science', alt:'Kids cross a footbridge into a tall brick school by the Hudson River', b:[],
  p:'Your high school is invented, but it borrows from the real Stuyvesant High School: ten stories, escalators, a footbridge over West Street, and an entrance exam. The first puzzle is finding room 837.'},
 {img:'class', t:'A geometry lesson with a clay elephant', alt:'A teacher points at a clay elephant that has collapsed on broken breadstick legs',
  b:[{w:'Teacher',s:'Twice as tall, eight times as heavy. The legs did not get the message.',x:30,y:5}],
  p:'Your teacher makes a clay elephant twice as tall. It now weighs eight times as much, but its legs are only four times as strong, so they snap.'},
 {img:'pool', t:'The school swim meet', alt:'A swimmer races in a bright indoor pool while teammates cheer and a pigeon stands on a starting block',
  b:[{w:'Coach',s:'Lane four is a pigeon. Do not let it get in your head!',x:4,y:5}],
  p:'Hudson Science has its own pool. You get faster by practicing your strokes in rhythm, and by going to bed on time the night before a meet.'},
 {img:'pigeon', t:'Homework, on your street', alt:'A pigeon as tall as a building stands between brick houses',
  b:[{w:'Biscuit',s:'You asked for a bigger pigeon. This is a bigger pigeon.',x:4,y:6}],
  p:'That night you ask for a giant pigeon, and it has the elephant’s problem. You give it thicker legs until it can stand up and reach the pretzel. This game is playable below.'},
 {img:'cafe', big:1, t:'Your first job, at Sal’s café', alt:'Sal stands outside a small café on an old stone street with a price board for bagels and coffee',
  b:[{w:'Sal',s:'The robot makes a perfect coffee. I make a five-dollar mistake. People pay nine.',x:36,y:6}],
  p:'You’re paid $17 an hour, New York’s minimum wage in 2027. A robot can make the coffee, but some customers pay extra for one made by a person.'},
 {img:'bagels', t:'You asked for 40 bagels and got 400', alt:'A mountain of bagels blocks a dentist’s door while delivery robots line up with more',
  b:[{w:'Sal’s baker',s:'Four hundred bagels. To one dentist. Do you know what a dentist does with four hundred bagels?',x:4,y:5,a:'baker_1'}],
  p:'You signed the order without checking it. Mistakes happen in the real city, so now you have to get rid of 400 bagels before noon. Pigeons offer to help.'},
 {img:'roof', t:'A key to the roof', alt:'Two friends look out from a rooftop with a water tank at golden hour',
  b:[],
  p:'People you help give you keys. A neighbor whose plants you watered gives you the key to the roof, where you can see your school, the harbor, and three more places to explore.'},
 {img:'home', t:'Taxes at your bedroom desk', alt:'A teenager at a desk in a small bedroom at night with city lights outside',
  b:[{w:'Tax helper',s:'Box one is what you earned. Box two is what we already took. Please do not cry on the form.',x:4,y:5,a:'tax_1'}],
  p:'Your first tax form arrives in January. You find two numbers, answer one question, and get a refund. You can try it below.'},
 {img:'rain', big:1, t:'A storm, and a robot that missed its ride', alt:'A kid holds an umbrella over a small delivery robot on a rainy street at night',
  b:[{w:'Biscuit',s:'It is waterproof. But it says thank you.',x:5,y:7}],
  p:'Weather changes who is out and what they need. If you help the robot, it remembers you, and a week later it finds you when you’re lost.'},
 {img:'bund', big:1, dusk:1, t:'Shanghai, after your visa is approved', alt:'A kid leans on a railing across the river from the Shanghai skyline at dusk, with lanterns, boats and a dragon kite',
  b:[{w:'Visa clerk',s:'Your photo is excellent. You are not allowed to look that happy.',x:27,y:5,a:'visa_1'}],
  p:'Americans need a visa for an ordinary trip to China, so you apply for one before you fly. Then you step out on the riverfront at dusk.'},
 {img:'lane', dusk:1, big:1, t:'Breakfast in the lane', alt:'A breakfast stall steams in a narrow old Shanghai lane in the morning',
  b:[{w:'Auntie Fang',s:'小朋友，吃点什么？煎饼、豆浆，都是热的！',zh:1,x:4,y:5,a:'ayi_1'},{w:'Biscuit',s:'She’s asking what you want to eat. Everything is hot. That is a fact, not a warning. Okay, it’s also a warning.',x:56,y:5,a:'biscuit_1'}],
  p:'Auntie Fang speaks only Mandarin. When you order in Chinese, even badly, she gives you a free tea egg. Her first line means “What would you like, kid? Pancakes, soy milk, it’s all hot!”'},
 {img:'college', big:1, t:'College on an island', alt:'Students sit on a lawn on Governors Island in front of a wooden hall, with the Manhattan skyline behind',
  b:[{w:'Ferry captain',s:'The boat drives itself. My job is knowing when to tell it no.',x:5,y:6,a:'captain_1'}],
  p:'In 2036 you start college on Governors Island, where a real climate campus is planned to open in 2029. You ride the ferry to class. If you miss it, you wait with the captain, who has opinions about everything.'},
 {img:'clinic', t:'The day you become the doctor', alt:'A young doctor crouches to talk to a child in a clinic room',
  b:[{w:'Biscuit',s:'I have five possible illnesses. He has one elbow stuck in a jar.',x:4,y:5}],
  p:'The computer lists what might be wrong. You talk to the patient, notice what the computer missed, and decide.'},
 {img:'founder', t:'Or the day you start a company', alt:'Two founders demonstrate a wobbly robot in a small office',
  b:[{w:'Your mom',s:'I downloaded it four times. Does that help?',x:4,y:5}],
  p:'You find a problem in the neighborhood, build something, and ask strangers to pay for it. Your first customer is your mom. The second one is much harder.'},
];
const FAMILY = [
 {img:'wedding', big:1, t:'A wedding on the pier', alt:'A couple under a flower arch by the Brooklyn Bridge at sunset, with friends cheering and a pigeon on the arch',
  b:[{w:'Biscuit',s:'I was asked to bring the rings. I brought twelve, in case.',x:4,y:6}],
  p:'The guests are the people you helped in earlier years, so every player’s wedding has a different crowd.'},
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
const DRILL = [
 {w:'Biscuit', en:'Ask for a savory pancake that isn’t spicy.', a:null},
 {w:'You', zh:'我要一个煎饼，不要辣，谢谢阿姨。', en:'I’d like one pancake, not spicy. Thank you, Auntie.', a:'kid_1'},
 {w:'Auntie Fang', zh:'你的中文嘛，马马虎虎。不过，胆子很大！', en:'Your Chinese is so-so. But you’re brave!', a:'ayi_2'},
 {w:'Biscuit', en:'She says your Chinese is horse horse, tiger tiger. That means so-so. No animals were involved.', a:'biscuit_2'},
 {w:'Auntie Fang', zh:'哎哟，说得真好！再送你一个茶叶蛋。', en:'Oh, well said! Have a free tea egg.', a:'ayi_3'},
 {w:'Biscuit', en:'She’s giving you a free tea egg. I’ve been doing this for years, and nobody has ever given me an egg.', a:'biscuit_3'},
];
const JOBS = [
 ['Café worker','$17 an hour','A customer wants “the usual.” It’s their first visit.'],
 ['Store clerk','$17 an hour','Someone needs “the thing that goes on the thing,” and you find it.'],
 ['Home health aide','$36,120 a year','You cook lunch for Mr. Delgado and notice he isn’t telling his usual jokes.'],
 ['Customer support','$46,590 a year','The AI answered 500 people. You take the one whose toaster is upside down.'],
 ['Office manager','$73,490 a year','Three people need one meeting room, and a robot has booked it until 2041.'],
 ['High school teacher','$75,970 a year','You teach fractions to 25 kids with one pizza.'],
 ['Accountant','$94,750 a year','You ask a pizza shop why it spent $9,000 on “cheese (urgent).”'],
 ['Nurse','$101,420 a year','The monitor says all is well. The patient’s face says otherwise.'],
 ['Civil engineer','$108,670 a year','You test a new footbridge with a marching band.'],
 ['Software developer','$148,100 a year','The new calendar app works, except that it deleted Tuesdays.'],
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
const PRICES = [['Subway ride','$3',3],['Coffee made by the robot','$5',5],['Coffee made by Sal','$9',9],['One hour of work at the café','$17',17],['Monthly rent for a studio apartment in Manhattan','$3,525',3525]];
const CLUES = [
 'A new tower by the harbor is a few floors taller every morning, because robots build it overnight.',
 'Every robot carries a permit plate, and robots have to wait in line like everyone else.',
 'Office workers spend their day checking what AI wrote and signing their names.',
 'American and Chinese inspectors have lunch together at the ferry terminal.',
 'Adults change the subject when anyone mentions one particular summer.',
 'Floodgates along the East River fold up out of the sidewalk before a storm. Those gates are already real.',
];
const TIERS = [['Phone','Fewer trees and people, simpler reflections, a shorter view'],['Laptop','The full street, with soft shadows and water reflections'],['Strong gaming computer','What you see on this page, in motion and at higher resolution']];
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
