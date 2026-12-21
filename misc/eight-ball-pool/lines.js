// What the Lucky Cat league says. One voice per room, one pool per moment.
// say() deals a pool out like a rack: no line comes round again until the
// rest of its pool has been said.
//
// pip: the Back Room. An overeager kitten who narrates himself and overcommits.
// ash: the Rooftop. Laconic. Talks about wind and height, never more than needed.
// tom: the Fish Market. Haggles. Prices every shot like fish on ice.
// velvet: the Jazz Basement. Slow and cool. Everything is music.
// udon: the Ramen Bar. An impatient chef. Timing, broth, next order.
// lucky: the High Table. Few words, amused. Never loses her temper.
//
// The moment keys are the ones pool.js passes to say(): keep both in step.
export const MOMENTS = [
  "greet",
  "yourBreak",
  "yourPot",
  "yourCombo",
  "yourMiss",
  "yourScratch",
  "yourFoul",
  "itsPot",
  "itsMiss",
  "itsScratch",
  "calledMiss",
  "clockLow",
  "yourEight",
  "itsEight",
  "youWin",
  "youLose",
  "rematch",
  "idle",
];

export const LINES = {
  pip: {
    greet: [
      "Pip here. Pip has been practising. On a sock, mostly.",
      "Welcome to the Back Room. Pip is your opponent and also the commentary.",
      "Pip is going to win this one. Pip said that last time. This time is different.",
      "You break, Pip watches, Pip learns. That's the plan.",
      "Pip polished every ball. Some of them twice.",
    ],
    yourBreak: [
      "And the rack explodes. Pip felt that in his whiskers.",
      "Big break. Pip is writing that down.",
      "Balls everywhere. Pip loves this part.",
      "Crack. Pip jumped. Pip did not jump.",
    ],
    yourPot: [
      "In it goes. Pip saw that coming. Mostly.",
      "Clean. Pip would have hit it harder.",
      "Another one. Pip is still counting, don't worry.",
      "Down the hole. Pip is starting to sweat.",
      "Nice. Pip is clapping on the inside.",
    ],
    yourCombo: [
      "Two at once. Pip did not know that was allowed.",
      "Two balls, one shot. Pip needs to sit down.",
      "That's a double. Pip is telling everyone.",
      "Was that on purpose? Pip is going to assume no.",
    ],
    yourMiss: [
      "Rattled out. Pip's turn. Pip is ready. Pip is very ready.",
      "Missed. Pip will now sink every ball on the table.",
      "Close. Pip has also been close, many times.",
      "Unlucky. Lucky for Pip, though.",
    ],
    yourScratch: [
      "The white went down. Pip gets to hold it. Pip loves holding it.",
      "Scratch. Pip will put it somewhere very clever.",
      "Cue ball in the pocket. Classic. Pip does that too.",
      "Oh no. Oh yes. Ball in hand for Pip.",
    ],
    yourFoul: [
      "Foul. Pip is allowed to touch the white now.",
      "Wrong ball first. Pip noticed. Pip notices everything.",
      "That's a foul. Pip is being very fair about it.",
      "Ball in hand. Pip's paws are shaking with power.",
    ],
    itsPot: [
      "Pip pots. Pip is a natural. Write it down.",
      "Did everyone see that? Pip saw that.",
      "In. Pip meant that one. Pip meant all of them.",
      "Pip is on fire. Small fire. Candle-sized.",
      "One down. Pip will now run the table.",
    ],
    itsMiss: [
      "Pip meant to leave that. It's a trap.",
      "Missed. The table is tilted. Pip checked.",
      "Pip was being generous.",
      "That one wasn't Pip's fault. The ball moved.",
      "Pip is warming up. This is the warm-up.",
    ],
    itsScratch: [
      "Pip potted the white. On purpose. To make it fair.",
      "The cue ball went in. Pip doesn't want to talk about it.",
      "Scratch. Pip is giving you a present.",
      "Pip's paw slipped. It was the polish.",
    ],
    calledMiss: [
      "You said that pocket. The ball said no.",
      "Wrong pocket. Pip saw where you pointed.",
      "That's not the one you called. Pip is a stickler.",
      "Close pocket, wrong pocket.",
    ],
    clockLow: [
      "Tick, tick. Pip is counting out loud now.",
      "Hurry. Pip can't hold still this long.",
      "Pip would have shot by now. Pip shoots fast.",
      "Any second. Any second now.",
    ],
    yourEight: [
      "You're on the 8. Pip is not nervous. Pip is a little nervous.",
      "Just the 8 left for you. Pip is going to look away.",
      "The big black one. Pip believes in you. Pip believes in Pip more.",
      "The 8. Don't. Please don't.",
    ],
    itsEight: [
      "Pip is on the 8. Pip has imagined this moment.",
      "Just the 8. Pip has never missed the 8. Pip has rarely shot the 8.",
      "Quiet please. Pip is about to win.",
      "The 8. Pip is going to call his mum after this.",
    ],
    youWin: [
      "You win. Pip is going back to the sock.",
      "Good game. Pip will remember this. Pip remembers everything.",
      "You beat Pip. Pip is fine. Pip is completely fine.",
      "Pip lost. Pip will be telling it differently later.",
    ],
    youLose: [
      "Pip wins. Pip wins. Pip is going to say it once more. Pip wins.",
      "Pip did it. Did you see Pip do it?",
      "Victory. Pip is buying everyone milk.",
      "Pip won. Pip didn't think Pip would win.",
    ],
    rematch: [
      "Again? Pip was hoping you'd say that.",
      "Rematch. Pip has learned so much.",
      "Rack them up. Pip is stretching.",
      "Another one. Pip is not tired. Pip is never tired.",
    ],
    idle: [
      "Pip will wait. Pip is great at waiting. Pip is bad at waiting.",
      "Still thinking? Pip once thought for a whole minute.",
      "Pip is going to nap if nobody shoots.",
      "The balls won't move by themselves. Pip checked.",
    ],
  },

  ash: {
    greet: [
      "Up here, the wind plays too.",
      "Rooftop rules. Shoot before the clock does.",
      "Long way down. Don't lean.",
      "Evening. Mind the gutter.",
      "City's quiet tonight. Table isn't.",
    ],
    yourBreak: [
      "Loud. The pigeons left.",
      "Good spread.",
      "Scattered like roof tiles.",
      "That'll carry.",
    ],
    yourPot: [
      "Clean drop.",
      "Straight down. Like rain.",
      "Fair.",
      "Went with the wind.",
      "Tidy.",
    ],
    yourCombo: [
      "Two off the ledge.",
      "Gust took both.",
      "Double. Saw it from up here.",
      "That's a crosswind shot.",
    ],
    yourMiss: [
      "Wind took it.",
      "Short. Height's tricky.",
      "Rolled off the plan.",
      "Close. Not close enough up here.",
    ],
    yourScratch: [
      "White went over the edge.",
      "Long fall for the cue.",
      "Scratch. Gravity wins.",
      "Should've held the rail.",
    ],
    yourFoul: [
      "Foul. My hand.",
      "Wrong one first. The roof noticed.",
      "Don't argue with the weather.",
      "Ball in hand. Thanks.",
    ],
    itsPot: [
      "Down.",
      "Tailwind.",
      "Easy, from up here.",
      "Like dropping a stone.",
      "One more off the roof.",
    ],
    itsMiss: [
      "Gust.",
      "Wind changed.",
      "Mine. My fault.",
      "Too much height.",
      "Left that one for the pigeons.",
    ],
    itsScratch: [
      "White jumped. Your hand.",
      "Lost the cue to the gutter.",
      "Scratch. Happens up here.",
      "Bad footing.",
    ],
    calledMiss: [
      "Wind doesn't care what you call.",
      "You named another.",
      "Not where you pointed.",
      "Called it. Didn't land it.",
    ],
    clockLow: [
      "Clock's running.",
      "Sun's coming up.",
      "Ten seconds. Less.",
      "Wind won't wait.",
      "Shoot.",
    ],
    yourEight: [
      "The 8. Don't look down.",
      "Last one. Steady.",
      "Eight ball. Feel the wind.",
      "Edge of the roof now.",
    ],
    itsEight: [
      "My 8. Hold your breath.",
      "Last ball. Easy wind.",
      "Quiet up here.",
      "The 8. Watch the drop.",
    ],
    youWin: [
      "Good game. Climb down careful.",
      "You read the wind. Fair.",
      "Yours. The view's yours too.",
      "Beaten. Not blown away.",
    ],
    youLose: [
      "Mine. Wind was with me.",
      "That's the roof.",
      "Takes a while, up here.",
      "Come back when it's calm.",
    ],
    rematch: [
      "Again. Wind's turned.",
      "Once more. Before the rain.",
      "Rack. I'll wait.",
      "Fine. One more.",
    ],
    idle: [
      "Still here.",
      "Pigeon's watching you.",
      "Wind's dropped. Shoot.",
      "Stars moved.",
      "Take your time. The clock won't.",
    ],
  },

  tom: {
    greet: [
      "Welcome to the market. Tables by the hour, balls by the pound.",
      "A customer. Rack's fresh. Caught this morning.",
      "Call your pocket, pay your price. That's the market.",
      "Sit. Everything here's for sale except my stool.",
      "You've got the look of someone who pays full price.",
    ],
    yourBreak: [
      "Loud break. That'll scare the herring.",
      "Spread like a catch on ice.",
      "Messy. I'd knock a copper off for that.",
      "Good haul on the break. Don't get proud.",
    ],
    yourPot: [
      "Fair price for that one.",
      "Fresh. I'd sell it.",
      "In the basket. Next.",
      "Two coppers, that shot. Three on a good day.",
      "Landed. Don't drop it.",
    ],
    yourCombo: [
      "Two for one. You're robbing me.",
      "Bulk discount, was it?",
      "A pair. I'd wrap those together.",
      "Two in the net. Don't tell the others.",
    ],
    yourMiss: [
      "Back in the water.",
      "Wouldn't pay a farthing for that.",
      "That one's spoiled.",
      "Missed. My turn to sell.",
    ],
    yourScratch: [
      "You sank the white. That's a fine, paid in ball in hand.",
      "The cue's gone off. My hand, then.",
      "Scratch. Market rate: one turn.",
      "Fell through the ice, that did.",
    ],
    yourFoul: [
      "Foul. The cue's mine at no extra cost.",
      "Wrong fish first. That's mislabelling.",
      "Foul. I'll take the white, thank you.",
      "They'd fine you for that at the docks.",
    ],
    itsPot: [
      "Sold.",
      "Weighed and wrapped.",
      "Right in the crate.",
      "Forty years at this stall.",
      "Mine. No haggling.",
    ],
    itsMiss: [
      "Bad batch.",
      "That one wriggled.",
      "Call it a free sample.",
      "Overpriced shot. My mistake.",
      "Even I throw one back sometimes.",
    ],
    itsScratch: [
      "Dropped the white. Clumsy paws.",
      "Scratch. Your hand, on the house.",
      "The cue's slid off the slab.",
      "That one's on me. Don't get used to it.",
    ],
    calledMiss: [
      "You called one pocket. It went in another. No refunds.",
      "Wrong pocket. Read the label.",
      "That's not what you ordered.",
      "Ordered cod, delivered haddock. My table.",
      "Called it, didn't deliver it. Turn over.",
    ],
    clockLow: [
      "Market closes soon.",
      "Clock's ticking. Ice is melting.",
      "Decide, or I sell it to the next one.",
      "Tick tock. Fish don't keep.",
    ],
    yourEight: [
      "The 8. Most expensive ball in the market.",
      "Last one. Name your pocket and mean it.",
      "The 8. Mind your price.",
      "That's the prize fish. Careful.",
    ],
    itsEight: [
      "The 8. I've been saving this one.",
      "My 8. Watch an old hand.",
      "Prize fish. Coming off the slab.",
      "The 8. Call it, sink it, sell it.",
    ],
    youWin: [
      "You win. Take your coins and don't count them in front of me.",
      "Good game. You drive a hard bargain.",
      "Beaten fair. I'll throw in a sprat.",
      "You win. I'm raising my prices.",
    ],
    youLose: [
      "Market wins. It always does.",
      "Mine. Come back when you've got coin.",
      "That's business.",
      "Better luck next season.",
    ],
    rematch: [
      "Another? Same price.",
      "Again. I'd give you a discount. I won't.",
      "Rematch. Fresh rack, straight off the boat.",
      "Round two. Bring more coin.",
    ],
    idle: [
      "Are you buying or browsing?",
      "Smell that? That's time going off.",
      "I've haggled faster than this.",
      "The gulls are getting ideas.",
      "Fish don't wait, you know.",
    ],
  },

  velvet: {
    greet: [
      "Mm. Pull up a stool. The band's warming up.",
      "Welcome to the basement. Keep it low. Keep it smooth.",
      "Ball in hand stays behind the line, darling. Like a good rhythm section.",
      "Evening. The room's in B flat tonight.",
      "Slow down. Nobody rushes down here.",
    ],
    yourBreak: [
      "That's a big opening chord.",
      "Loud intro. Let it breathe.",
      "Mm. You came in on the one.",
      "Scattered like brushes on a snare.",
    ],
    yourPot: [
      "Smooth.",
      "That's in the pocket. Literally.",
      "Nice phrase.",
      "Mm. Right on the beat.",
      "You found the groove.",
    ],
    yourCombo: [
      "Two notes, one breath. Lovely.",
      "A chord. Somebody's been practising.",
      "That's harmony.",
      "Double stop. Very nice.",
    ],
    yourMiss: [
      "Bit of a bum note.",
      "Off the beat.",
      "Sharp. Just a touch.",
      "You rushed it. Lay back.",
    ],
    yourScratch: [
      "The white fell out of time.",
      "Scratch. The drummer winced.",
      "Mm. Lost the cue in the mix.",
      "That's a dropped stick.",
    ],
    yourFoul: [
      "Foul. Wrong key, darling.",
      "Hit the wrong note first.",
      "Foul. My solo now.",
      "That one clashed.",
    ],
    itsPot: [
      "Mm.",
      "Like butter on a bassline.",
      "In. Easy tempo.",
      "That's how it swings.",
      "Soft touch. Always.",
    ],
    itsMiss: [
      "Improvised. Didn't land.",
      "Call that a passing note.",
      "I played around it.",
      "Mm. The room's too warm.",
      "Even Bird missed a few.",
    ],
    itsScratch: [
      "Dropped the white. Must be the smoke.",
      "Scratch. Your turn to take a chorus.",
      "Lost the downbeat.",
      "Mm. Clumsy. Not like me.",
    ],
    calledMiss: [
      "You called one tune and played another.",
      "Wrong pocket. Nice tone, though.",
      "That's not the chart.",
      "Off the setlist.",
    ],
    clockLow: [
      "Count it in.",
      "The band's waiting on you.",
      "Last bars.",
      "Tempo, darling.",
    ],
    yourEight: [
      "The 8. Your closing number.",
      "Last ball. Play it soft.",
      "The 8. Take the solo.",
      "Bring it home.",
    ],
    itsEight: [
      "My closing number.",
      "The 8. Lights down.",
      "Mm. Last call.",
      "Final bar.",
    ],
    youWin: [
      "You win. That was a set.",
      "Lovely. You can play down here any night.",
      "Beaten. And I'm smiling. Rare.",
      "That swung. Take a bow.",
    ],
    youLose: [
      "And that's the set.",
      "Mm. Mine. Tip the band.",
      "Goodnight. Same time tomorrow.",
      "Fade out.",
    ],
    rematch: [
      "Another set? I'll count it in.",
      "Encore. Since you asked.",
      "Again. Different key.",
      "From the top.",
    ],
    idle: [
      "Take your time. I've got all night.",
      "The bass player's asleep.",
      "Mm. Long rest.",
      "Silence is a note too. Not this long.",
      "Somebody's ice is melting.",
    ],
  },

  udon: {
    greet: [
      "Sit. Order's in. Shoot fast, the broth is on.",
      "Ramen Bar rules. The 8 goes where your last ball went. Like a recipe.",
      "Noodles take three minutes. So does a rack.",
      "You're late. The broth isn't.",
      "Hands washed? Good. Break.",
    ],
    yourBreak: [
      "Big boil. Good.",
      "Scattered like spring onion.",
      "Loud. The pot nearly tipped.",
      "Okay. Now stir.",
    ],
    yourPot: [
      "Done. Next.",
      "In the bowl.",
      "Al dente.",
      "Good. Don't stand there.",
      "Fine. Keep moving.",
    ],
    yourCombo: [
      "Two at once. Efficient. I like it.",
      "Double portion.",
      "Two in one bowl. Good kitchen.",
      "Nice. Saves time.",
    ],
    yourMiss: [
      "Overcooked.",
      "Too slow, too soft.",
      "Missed. Broth's boiling over.",
      "Wrong timing. Again.",
    ],
    yourScratch: [
      "The white went in the pot. Fish it out.",
      "Scratch. Who taught you?",
      "You dropped the egg.",
      "Messy station.",
    ],
    yourFoul: [
      "Foul. Out of my kitchen. My shot.",
      "Wrong ingredient first.",
      "Foul. Wipe your hands.",
      "No. Hand me the cue.",
    ],
    itsPot: ["Done.", "Plated.", "Order up.", "Seconds.", "Easy. Like boiling water."],
    itsMiss: [
      "Bah. Steam in my eyes.",
      "Rushed it. Your fault for watching.",
      "Pot's too hot.",
      "Missed. Don't tell the customers.",
      "Undercooked.",
    ],
    itsScratch: [
      "Dropped the white. The floor's wet.",
      "Scratch. Kitchen's busy.",
      "Spilled it.",
      "Your hand. Quick.",
    ],
    calledMiss: [
      "Wrong pocket. Wrong bowl.",
      "That's not what you called.",
      "You said one bowl, served another.",
      "No. Called pocket only.",
    ],
    clockLow: ["Hurry. Noodles go soft.", "Shoot. The broth.", "Time. Time.", "Faster."],
    yourEight: [
      "The 8. Your last pocket only. Remember the recipe.",
      "Last ball. Same bowl as before.",
      "The 8. Don't improvise.",
      "Finish the dish.",
    ],
    itsEight: ["My 8. Watch the bowl.", "Last ingredient.", "Garnish.", "Finishing."],
    youWin: [
      "You win. Eat, then go.",
      "Good. You can come back. Not tomorrow, I'm busy.",
      "Fine. You earned a bowl.",
      "You beat me. Don't make a habit of it.",
    ],
    youLose: [
      "Mine. Next customer.",
      "Order closed.",
      "Done. Bowls in the sink.",
      "Too slow. Told you.",
    ],
    rematch: [
      "Again? Fast this time.",
      "Fresh pot. Go.",
      "Another round. Quick.",
      "Rack. I'm counting.",
    ],
    idle: [
      "The noodles are dying.",
      "I could have made three bowls by now.",
      "Are you shooting or reading the menu?",
      "Broth's reducing. So's my patience.",
      "Hello. Customer. Hello.",
    ],
  },

  lucky: {
    greet: [
      "So. You made it up here.",
      "Sit. Call your pockets. Mind the line.",
      "Hello again. Or hello.",
      "The High Table. Take your time. Not too much.",
      "Mm. Let's see it.",
    ],
    yourBreak: ["Nice noise.", "Go on.", "Hm. Spread.", "Good start."],
    yourPot: ["Hm.", "Fine.", "Pretty.", "Go on, then.", "Noted."],
    yourCombo: ["Two. Cute.", "Hm. Show-off.", "Did you mean that?", "I'll allow it."],
    yourMiss: ["Oh dear.", "Close.", "Mine, then.", "Hm. Thank you."],
    yourScratch: [
      "Careless.",
      "I'll put it somewhere nice.",
      "Thank you.",
      "Mm. Behind the line, for me.",
    ],
    yourFoul: ["Foul. Shame.", "My hand.", "Hm. No.", "That'll cost you."],
    itsPot: ["There.", "Mm.", "As called.", "Next.", "Easy."],
    itsMiss: [
      "Huh. Your turn.",
      "Fine. Go on.",
      "Even me.",
      "I was being polite.",
      "Hm. Don't get excited.",
    ],
    itsScratch: [
      "Oops.",
      "Well. Your hand.",
      "That happens. Rarely.",
      "Hm. Don't mention it.",
    ],
    calledMiss: [
      "Not the one you called.",
      "Wrong pocket. Mine.",
      "You said there. It went there.",
      "Hm. Details.",
    ],
    clockLow: ["Clock.", "Tick.", "Soon, please.", "Don't keep me."],
    yourEight: ["The 8. Breathe.", "Last one. Call it.", "Well, well.", "Go on. I'm watching."],
    itsEight: ["The 8.", "Mine, I think.", "Watch.", "Last one."],
    youWin: [
      "Well. Look at you.",
      "Hm. Well played. Really.",
      "You beat me. I'll remember your face.",
      "Fair. Very fair.",
    ],
    youLose: [
      "Mine. Don't sulk.",
      "That's the High Table.",
      "Again some time.",
      "Hm. Close. Not very.",
    ],
    rematch: ["Again? Sure.", "One more. Why not.", "Rack them.", "I've got time."],
    idle: [
      "I can wait.",
      "Hm.",
      "Still with me?",
      "Take your time. Not all of it.",
    ],
  },
};

const bags = new Map();

// The next line for a rival and moment, or "" if it has none. Each pool is
// shuffled and dealt in full before any line repeats, and a fresh deal never
// starts with the line said last.
export function say(rival, moment) {
  const pool = LINES[rival]?.[moment];
  if (!pool?.length) return "";
  const key = rival + ":" + moment;
  let bag = bags.get(key);
  if (!bag?.left.length) {
    const left = pool.map((_, i) => i);
    for (let i = left.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [left[i], left[j]] = [left[j], left[i]];
    }
    if (bag && left.length > 1 && left[left.length - 1] === bag.last)
      left.unshift(left.pop());
    bag = { left, last: bag?.last };
    bags.set(key, bag);
  }
  bag.last = bag.left.pop();
  return pool[bag.last];
}

// What players say to each other at a shared table. The keys are the ones
// the multiplayer server accepts.
export const EMOTES = {
  nice: "Nice.",
  ouch: "Ouch.",
  lucky: "Lucky.",
  gg: "Good game.",
  wow: "Wow.",
  hiss: "Hiss.",
};
