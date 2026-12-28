# Homework ideas

The current proposal lets the player change a rule of reality. I suggest turning that around:
**you can wish for anything, and reality always answers honestly.**
You tell the helper "make my pigeon as big as a bus". It does. Then real physics happens, which is funnier than anything we could script. You fix it by talking again, and the fix only works if you have understood the idea.

Why this is better than changing the rules: a child does not know the normal rule yet, so breaking it teaches little. Breaking a *thing* shows the rule.

Each idea is scored 1 to 5 for fun (would a 9-year-old laugh and keep going), truth (is the real concept what makes you win), and city (does it reuse the 3D streets). Total is out of 15.

| # | Idea | Real concept | Fun | Truth | City | Total |
|---|---|---|---|---|---|---|
| 1 | **Giant Pigeon.** Grow a pigeon as tall as a building. Its legs squash, because weight grows faster than leg strength. Give it fat enough legs to reach the pretzel at grandma's window. | Geometry and biology: volume grows with the cube, area with the square | 5 | 5 | 5 | 15 |
| 2 | **Bagel to the Back of the Head.** Stretch One World Trade Center above the air and throw a bagel sideways. Harder throws reach a polar bear, then Shanghai, then a kangaroo, then you, from behind. | Physics: gravity and orbits | 5 | 5 | 3 | 13 |
| 3 | **Hide and Seek with Mice.** You are the cat. Tap the mice you can see. The ones you miss have babies. After a few rounds you cannot find any, and it is your fault. Hand it to a friend. | Biology: natural selection | 5 | 5 | 4 | 14 |
| 4 | **Monster Movie.** Put a hamster close to the camera so it looks taller than the Woolworth Building. Film neighbours screaming. You get a clip to share. | Geometry: similar triangles | 5 | 4 | 5 | 14 |
| 5 | **Loophole Law.** You are mayor and write one law. Neighbours look for the loophole ("$1 per rat", so they farm rats). Patch it and try again. | Government and economics: incentives | 4 | 4 | 5 | 13 |
| 6 | **Rooftop Pigeon Club.** Breed pigeons to get a crest, feathered feet and rare colours. Two plain birds can carry a hidden gene. | Biology: dominant and recessive genes | 4 | 5 | 4 | 13 |
| 7 | **Dance Virus.** One person dances on Broadway and each dancer infects a few more. Get all of Wall Street dancing before the mayor arrives, using few starters. | Algebra: exponential growth | 4 | 4 | 5 | 13 |
| 8 | **Same Corner, 1660.** A ring vanished on your corner. Slide the year from forest to Dutch town to 2032 and use what changed to find it. | US history: evidence and change over time | 4 | 4 | 5 | 13 |
| 9 | **Robot Does Exactly That.** A robot butler obeys every word literally. "Put jam on bread" puts the jar on the loaf. | Computer science: steps, loops, conditions | 5 | 4 | 3 | 12 |
| 10 | **Wake Up Dad.** Chain reaction across rooftops ending in a splash. The ball never climbs higher than it started. | Physics: energy conservation | 4 | 4 | 4 | 12 |
| 11 | **One Sunbeam.** Tilt mirrors to bounce sunrise down a street and wake every neighbour. | Geometry: angles of reflection | 3 | 5 | 5 | 13 |
| 12 | **Tiny You.** Shrink to ant size and step off a roof. You drift down unhurt. A horse would not. | Physics: falling and air drag | 4 | 5 | 4 | 13 |
| 13 | **Everyone Gets a Million.** Same number of hot dogs, far more money, so the cart line gets silly. | Economics: inflation | 4 | 3 | 5 | 12 |
| 14 | **Pigeon Traffic Jam.** Give each bird three rules and a flock appears. | Computer science: emergence | 3 | 4 | 4 | 11 |
| 15 | **Insult Duel.** Win a street argument using real Shakespeare insults that fit the target. | English: word meaning and tone | 4 | 3 | 3 | 10 |
| 16 | **Fireworks Kitchen.** Pick metals to match a colour in the sky. | Chemistry: flame colours | 3 | 4 | 3 | 10 |
| 17 | **City Orchestra.** Cut pipes and bottles to length and play the street. | Physics: sound and wavelength | 3 | 4 | 3 | 10 |
| 18 | **Fake or Real Show.** Friends each make one fake photo, and the others hunt for the wrong shadow. | Media literacy: evidence | 4 | 3 | 3 | 10 |
| 19 | **Block Party Power.** Wire a street party. One bad wire turns off everyone, or only the bouncy castle. | Physics: series and parallel circuits | 3 | 5 | 4 | 12 |
| 20 | **No Friction on Broadway.** Everyone slides to the harbour. | Physics: friction | 4 | 3 | 5 | 12 |

Building: 1, 2 and 3. They are the three where you laugh first and then need the idea to go further.

Not building now: 4 is close behind, but it needs the real 3D city to look good. 5 needs a live language model to find loopholes that feel clever. 20 is funny once, but there is nothing to work out.

## The three toys: exact models and checks

No typing, no microphone, no live AI. All three run as ordinary code, and every choice is a picture.

**bagel.html** (gravity and orbits)
- Real units. Acceleration = MU / r², with MU = 398,600 km³/s² and Earth radius 6,371 km. The tower is 4,000 km tall so that it stands above the air.
- Closed orbits use Kepler's equation, so an orbiting bagel returns to exactly the point it was thrown from.
- Checked against a separate RK4 integration: largest gap 0.00000005 km. A flat throw lands at angle θ with cos θ = 1 − (x / (1 − x)) · h / R, where x = (v / circular speed)². The simulation and this formula agree to 0.01 degrees.
- Flat throw speeds: about 5.1 km/s reaches Shanghai, 5.4 km/s or more never lands, 6.2 km/s gives a circle, 8.8 km/s leaves for good.
- The route is the real great circle from New York to Shanghai (107 degrees, 11,859 km).
- Simplified: Earth does not spin, no air, no Moon. One second on screen is 1,640 real seconds. The characters are giants, for looks.

**pigeon.html** (area and volume)
- Grown s times taller with legs t times fatter for his size: weight goes up by s³, leg area by s² · t². The push on each bit of leg is s / t² times normal.
- The legs give way when the push passes 4 times normal, so the tallest he can stand is s = 4t². Legs 1, 2, 3, 4 and 5 times fatter hold him at 1.2, 4.8, 10.8, 19.2 and 30 metres.
- Simplified: the limit of 4 is chosen from the usual spare strength of animal leg bones in hard use (about 2 to 4 times). It ignores the extra weight of the fatter legs, and bending. A real pigeon this size would have other problems too, such as cooling and breathing.

**mice.html** (natural selection)
- 20 mice, each with 7 inherited numbers (fur colour, patch colour, number of patches). The player removes 12. The other 8 have 12 babies. Each gene is copied from one of two parents plus a small random change (standard deviation 0.026).
- 40 simulated games of 8 rounds. With a cat that can see, how much the mice stand out falls from 0.30 to 0.09. With a blindfolded cat it goes from 0.30 to 0.33, so it does not improve by itself.
- Simplified: very few mice, very large litters, and only colour is inherited.
