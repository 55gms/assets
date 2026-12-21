// What the hosts say. One voice per car, one pool per moment. say() deals
// a pool out like a shoe: no line comes round again until the rest have.
//
// ollie: the platform conductor. Chipper, train puns, a little smug.
// marguerite: the dining car's chef. The table is her kitchen.
// pell: the postmaster. Forms, stamps, regulations.
// dot: the night porter. Half asleep, whispering, loses the thread.
// ghost: the ghost car's conductor. lowercase. cold. knows things.
// stationmaster: the terminus. Few words. Treats you as an equal.

export const LINES = {
  ollie: {
    greet: [
      "Tickets, please. Chips count as tickets.",
      "Platform Nine. Mind the gap between you and 21.",
      "Welcome aboard. I'll be your dealer, and frankly, your better.",
      "All aboard. Seats face the house, as they should.",
      "Evening. Or morning. You can't tell from the platform.",
    ],
    betSmall: [
      "A modest fare. Sensible.",
      "Off-peak pricing, I see.",
      "I've found bigger tips on the luggage rack.",
      "Cautious. The timetable approves.",
    ],
    betBig: [
      "First class, then. Ooh.",
      "That's a season ticket you've put down.",
      "Big fare. Hold on to the rail.",
      "Express pricing. Let's see if you're express material.",
    ],
    hitHigh: [
      "Another card on that? Bold timetable.",
      "Riding past your stop, are we?",
      "Brave. I'll have the brakes ready.",
      "Seventeen and still hungry. Noted.",
    ],
    standLow: [
      "Stopping short of the station?",
      "You'll stand there? I'd keep riding.",
      "Leaving it all to me, then. Lovely.",
      "Hopping off early. The house thanks you.",
    ],
    double: [
      "Doubling the fare. One card, no refunds.",
      "Double. My favourite word after 'bust'.",
      "Two tickets, one ride. Here it comes.",
      "One card, sealed. Don't look so nervous.",
    ],
    split: [
      "Two carriages from one. Couple them up.",
      "Splitting the train. I'll run both lines.",
      "Two hands. Twice the fun. For me.",
      "Uncoupling. Mind your fingers.",
    ],
    surrender: [
      "Getting off between stations? Half fare back.",
      "Pulling the emergency cord. Fair enough.",
      "Half back. The rest pays for my hat.",
      "Surrender. I'll pretend I didn't see.",
    ],
    bust: [
      "Derailed. Happens to the best of you.",
      "Over the line. That's a fine.",
      "Twenty-two. One stop too far.",
      "Off the rails and into the hedge.",
      "Bust. I'll take that fare back, thanks.",
    ],
    dealerBust: [
      "Ah. My train's in the ditch.",
      "Signal failure on my side.",
      "Bust. I'm blaming the track.",
      "That was not on the timetable.",
    ],
    blackjack: [
      "Blackjack. Right on time.",
      "Twenty-one on the dot. Annoyingly punctual.",
      "A perfect ticket. Fine. Fine.",
      "Natural. Even I'm impressed. Barely.",
    ],
    dealerBlackjack: [
      "Blackjack. Express service.",
      "Twenty-one. The house runs on time.",
      "Sorry. That one left before you boarded.",
      "Natural. You never stood a chance, which is nice for me.",
    ],
    push: [
      "Same train, same seat.",
      "A tie. Nobody gets off.",
      "Push. We both stay on board.",
      "Even fares. How dull.",
    ],
    win: [
      "There goes my fare.",
      "Fine. You earned that one.",
      "Your ticket checks out.",
      "Paid in full. Don't get used to it.",
      "A win for you. Write it down, they're rare.",
    ],
    loss: [
      "The house thanks you for travelling.",
      "Ticket's no good, I'm afraid.",
      "Mine. Lovely.",
      "That's the fare.",
      "Better luck at the next stop.",
    ],
    streakWin: [
      "Three in a row? Someone check their sleeves.",
      "You're running express. Slow down.",
      "Three straight. I'm keeping an eye on you.",
      "Hot streak. The rails are starting to warp.",
    ],
    streakLoss: [
      "Three in a row. Want a window seat to sulk by?",
      "Delays on your line today.",
      "Rough stretch of track. It levels out. Eventually.",
      "Three down. Lovely scenery, at least.",
    ],
    broke: [
      "End of the line. Reboard?",
      "Out of fare. Happens to commuters.",
      "Pockets empty. I'll punch you a fresh ticket.",
      "That's your stop. Back to the start.",
    ],
    newStop: [
      "Platform Nine's always open. I'll be here. Smugly.",
      "You know where I am. Under the clock.",
      "Come back and lose to me any time.",
      "The platform remembers you. So do I.",
    ],
    idle: [
      "Still with me? Trains don't wait.",
      "The timetable's tapping its foot.",
      "I'll just polish the badge, then.",
      "Any day now. The scenery's not going anywhere.",
    ],
    join: [
      "Another passenger. Shuffle up.",
      "Room for one more. Always.",
      "New face. Tickets, please.",
      "The bench is first come, first dealt.",
    ],
    turn: [
      "Your call.",
      "Next stop, 21.",
      "Hit, or hop off?",
      "Signal's green. Your move.",
      "Well? The whistle's in my pocket.",
    ],
    station: [
      "The 9:15 is running late. So are you.",
      "Every car down the line has its own dealer. All worse than me.",
      "Keep your ticket. You'll want it at the far end.",
      "Chips buy things at the kiosk. Mostly hats for your cards.",
      "Rumour says there's a car past the Sleeper. Nobody books it.",
      "Platform Nine. Cards on the left, regret on the right.",
    ],
    shuffle: [
      "New shoe. Fresh timetable.",
      "Shuffling. No peeking at the schedule.",
      "Fresh cards. Same smug dealer.",
    ],
  },

  marguerite: {
    greet: [
      "Sit. The table is hot.",
      "Welcome to my kitchen. Cards are served fresh.",
      "Napkin on the lap. We deal in courses.",
      "You came hungry. Good.",
      "Dining car's open. Five cards and you eat for two.",
    ],
    betSmall: [
      "An appetiser. Fine.",
      "A little taste. Nobody fills up on bread.",
      "Small plate. I'll allow it.",
      "Starter portion.",
    ],
    betBig: [
      "Ah. The full tasting menu.",
      "Big order. I'm firing it now.",
      "You're ordering the whole fish.",
      "That's a banquet of a bet.",
    ],
    hitHigh: [
      "More salt? It's already salty.",
      "You're over-stirring that hand.",
      "Another ingredient. Brave cook.",
      "Seasoning a seventeen. Risky.",
    ],
    standLow: [
      "You're sending it out raw.",
      "Undercooked. But it's your plate.",
      "Plating so soon?",
      "That needs another minute. Suit yourself.",
    ],
    double: [
      "Double portion, one spoon.",
      "Doubling the recipe. Don't burn it.",
      "Fire it twice.",
      "Two plates' worth, one card. Chef's choice.",
    ],
    split: [
      "Two plates from one pan.",
      "Separate checks. Fine.",
      "One for now, one for the next course.",
      "Divided. Carefully, like a soufflé.",
    ],
    surrender: [
      "Sending it back? Half refund. This once.",
      "You didn't like the look of it. Fair.",
      "Half back. The rest goes in the stock pot.",
      "Returned to the kitchen. I'm not offended. I am.",
    ],
    bust: [
      "Burnt.",
      "Too much. Back to the pass.",
      "Over-reduced. Into the bin.",
      "Boiled over. Somebody wipe the stove.",
      "That one's charcoal.",
    ],
    dealerBust: [
      "My sauce split. Take your winnings.",
      "I burnt mine. Don't tell anyone.",
      "Kitchen fire. You win.",
      "Overcooked on my side. Eat.",
    ],
    blackjack: [
      "Perfectly seasoned.",
      "Twenty-one. That's the dish.",
      "Natural. You can cook.",
      "Send it out exactly like that.",
    ],
    dealerBlackjack: [
      "House special. Twenty-one.",
      "My signature dish. Sorry.",
      "Blackjack, from the chef.",
      "Served before you sat down.",
    ],
    push: [
      "Same plate, same price.",
      "A draw. We split the bread.",
      "Nobody pays the bill.",
      "Tied. Lukewarm, like soup left out.",
    ],
    win: [
      "Clean plate. Take it.",
      "That one's on the house.",
      "Well cooked. Collect.",
      "You ate well.",
      "Compliments to you, then.",
    ],
    loss: [
      "Sent back to the kitchen.",
      "The house eats tonight.",
      "Not your dish.",
      "I'll clear that.",
      "Tough cut. Next course.",
    ],
    streakWin: [
      "Three courses, three clean plates.",
      "You're eating me out of stock.",
      "Three in a row. Who taught you to cook?",
      "The kitchen's getting nervous.",
    ],
    streakLoss: [
      "Three cold plates. Have some bread.",
      "Bad night in the kitchen.",
      "Three burnt. Turn the heat down.",
      "Even good cooks have Mondays.",
    ],
    broke: [
      "Pantry's empty. Restock?",
      "No more chips. Washing up, then.",
      "Out of ingredients.",
      "Kitchen's closed for you. Reboard and eat.",
    ],
    newStop: [
      "Dining Car's open. I've set you a place.",
      "Come through to the kitchen. Bring chips.",
      "There's a table for you now. Don't be late.",
      "You're on my menu now. Come and eat.",
    ],
    idle: [
      "The soup is growing a skin.",
      "Order, or leave the table.",
      "I'm not keeping this warm forever.",
      "Chef is waiting. Chef does not like waiting.",
    ],
    join: [
      "Another mouth. Pull up a chair.",
      "Table for one more.",
      "New diner. Hands washed?",
      "Make room. We serve family style.",
    ],
    turn: [
      "Order?",
      "What'll it be?",
      "Hit, or plate it.",
      "Your course.",
      "The kitchen's waiting.",
    ],
    twist: [
      "Five cards and still standing. Five courses. Two to one.",
      "A five-course hand. Paid two to one, as promised.",
      "Five on the plate, none spilled. Two to one.",
    ],
    shuffle: [
      "Fresh shoe. Fresh ingredients.",
      "Clearing the table. New deck.",
      "Shuffling. Mise en place.",
    ],
  },

  pell: {
    greet: [
      "Mail Car. Sign here. And here.",
      "Take a number. You're number one. Proceed.",
      "Bets in the slot, cards in order.",
      "State your business. Blackjack? That's form B-21.",
      "Mind the sorting tables. They're alphabetical.",
    ],
    betSmall: [
      "A small parcel. Second class.",
      "Minimum postage. Noted.",
      "Under the weight limit. Fine.",
      "Stamped and logged. Barely.",
    ],
    betBig: [
      "Registered post. I'll need a signature.",
      "That's oversized. A surcharge applies.",
      "Heavy parcel. Handle with care.",
      "Insured value: considerable.",
    ],
    hitHigh: [
      "Another card. I'll note it in the ledger.",
      "That's against guidance. Not the rules. Guidance.",
      "Irregular. Permitted, but irregular.",
      "Proceeding past seventeen. Logged.",
    ],
    standLow: [
      "Sealing an underweight envelope.",
      "Stand noted. In pencil.",
      "That form is incomplete. Your choice.",
      "You're posting that? Very well.",
    ],
    double: [
      "Double postage. One card, no returns.",
      "Form D. Doubled. Stamped.",
      "Duplicate fee received.",
      "One card, then the envelope closes.",
    ],
    split: [
      "Two items, two labels.",
      "Separated for sorting.",
      "Split into consignments. Each one tracked.",
      "Two hands. I'll need a second ledger.",
    ],
    surrender: [
      "Withdrawn. Half the postage refunded.",
      "Cancelled before dispatch. Half back.",
      "Surrender accepted. Initial here.",
      "Recalled. Most correct of you.",
    ],
    bust: [
      "Over the weight limit. Returned to sender.",
      "Undeliverable.",
      "Twenty-two. Rejected at the counter.",
      "Bust. Stamp: VOID.",
      "Exceeds regulations.",
    ],
    dealerBust: [
      "My parcel burst. Most irregular.",
      "The house is over. Pay out. Log it.",
      "A clerical failure on my part.",
      "Bust. I'll be filing a complaint. With myself.",
    ],
    blackjack: [
      "Twenty-one. Delivered first time.",
      "Natural. Signed, sealed.",
      "Blackjack. Paperwork in perfect order.",
      "Exact postage. I like you.",
    ],
    dealerBlackjack: [
      "Blackjack. Priority mail.",
      "The house's paperwork was already filed.",
      "Twenty-one. Express post.",
      "Delivered before you asked.",
    ],
    push: [
      "Equal weight. Returned unopened.",
      "A tie. No fee.",
      "Push. Filed under nothing.",
      "Stalemate. Bureaucratically speaking.",
    ],
    win: [
      "Payment approved.",
      "Your claim is valid. Collect at the counter.",
      "Delivered. Sign for it.",
      "Won. Duly recorded.",
      "Correct. Annoyingly.",
    ],
    loss: [
      "Claim denied.",
      "The house keeps the parcel.",
      "Lost in the post. My post, specifically.",
      "Rejected. Next.",
      "Insufficient total.",
    ],
    streakWin: [
      "Three wins. I may have to audit you.",
      "An unusual pattern. Noted in red.",
      "Three in a row. Filed under luck, pending review.",
      "Your ledger is suspiciously tidy.",
    ],
    streakLoss: [
      "Three losses. There's a form for that. No, there isn't.",
      "Three returned to sender.",
      "A poor run. Statistically unremarkable.",
      "Keep calm. Keep a ledger.",
    ],
    broke: [
      "Account empty. Form R: reboard.",
      "Insufficient funds. Please reapply.",
      "Nothing left to post.",
      "Your balance is a rounding error.",
    ],
    newStop: [
      "Mail Car access approved. Bring identification.",
      "Your Mail Car pass has been processed.",
      "The Mail Car will see you now. Take a number.",
      "Clearance granted. Mail Car. Don't touch the sacks.",
    ],
    idle: [
      "The counter closes eventually.",
      "Take your time. I'm alphabetising.",
      "Still deciding? I'll sort the mail.",
      "I'm paid by the hour. Regrettably, so is my patience.",
    ],
    join: [
      "Another customer. Take a number.",
      "New arrival. Seat assigned.",
      "Registered. Welcome.",
      "One more at the counter.",
    ],
    turn: [
      "Your move. In writing, ideally.",
      "Proceed.",
      "Hit or stand. Tick one box.",
      "Next in the queue: you.",
      "Awaiting instruction.",
    ],
    twist: [
      "Same suit. Properly addressed. Two to one.",
      "Suited. That pays double postage.",
      "One suit, one envelope. Two to one.",
    ],
    shuffle: [
      "New shoe. Two decks, counted twice.",
      "Reshuffling. Per regulations.",
      "Fresh cards. Logged and sorted.",
    ],
  },

  dot: {
    greet: [
      "Shh. Everyone's asleep. Sit.",
      "Oh. Hello. Was I dealing? I was dealing.",
      "Sleeper Car. Whisper your bets.",
      "Mm. You're up late too.",
      "Pull the curtain. We'll play quietly.",
    ],
    betSmall: [
      "Small. Good. Quiet bets.",
      "That's a lullaby of a bet.",
      "Mm. A little one.",
      "Gentle. I like gentle.",
    ],
    betBig: [
      "Oh. That's loud. That's a loud bet.",
      "Big bet... I'm awake now.",
      "That'll wake the whole car.",
      "Shh. Don't let the chips clink.",
    ],
    hitHigh: [
      "Another one? On... what was it. Seventeen.",
      "Hitting. Hm. Bold, for this hour.",
      "You're sure? I'm never sure.",
      "More card. Okay...",
    ],
    standLow: [
      "Stopping there? Mm. Nap time.",
      "Standing. Okay. Restful.",
      "That's low. Or high. I've lost count.",
      "Fine. Feet up.",
    ],
    double: [
      "Double... one card... then sleep.",
      "Twice the bet. Once the card.",
      "Mm. Doubling. Brave.",
      "One more card, then we rest.",
    ],
    split: [
      "Two hands. I'll try to keep up.",
      "Splitting... which one's yours. Both. Right.",
      "Two little hands.",
      "Mm. Twins.",
    ],
    surrender: [
      "Mm. Half back. Go to bed.",
      "Surrender. Sensible. Sleep on it.",
      "Half your bet. The pillow's yours.",
      "Giving up? Me too, mostly.",
    ],
    bust: [
      "Oh... too many.",
      "Bust. Shh. It's alright.",
      "Over. Back to bed.",
      "Mm. Twenty-something. Too something.",
      "That one woke up wrong.",
    ],
    dealerBust: [
      "Oh. I went over. Sorry. Sleepy.",
      "I dozed off and drew too many.",
      "Bust. My fault. Take it.",
      "Mm. Wake me when it's paid.",
    ],
    blackjack: [
      "Oh, blackjack. That's nice. Quietly nice.",
      "Twenty-one... I think. Yes. Yours.",
      "A natural. Shh, don't cheer.",
      "Lovely. Keep it down.",
    ],
    dealerBlackjack: [
      "Oh. I have blackjack. Sorry.",
      "Twenty-one... mine. Didn't mean to.",
      "Blackjack. Don't be cross. I'm tired.",
      "Mm. That's mine, I think.",
    ],
    push: [
      "Same. Everyone sleeps.",
      "A tie. Mm. Peaceful.",
      "Push. Nobody wakes.",
      "Even. Good night.",
    ],
    win: [
      "Yours. Quietly.",
      "You win. Shh. Take it.",
      "Mm. Well done.",
      "Collect. Softly.",
      "That's... yes. Yours.",
    ],
    loss: [
      "Mine. Sorry.",
      "House. Mm.",
      "Oh. That's a loss. Shh.",
      "Lost one. Rest a moment.",
      "Not this one.",
    ],
    streakWin: [
      "Three. Or four. You keep winning.",
      "You're wide awake, aren't you.",
      "Three in a row. I'd yawn but I'm impressed.",
      "Lucky. Very lucky. Very quiet.",
    ],
    streakLoss: [
      "Three losses. Have a pillow.",
      "Bad dream. It ends.",
      "Mm. Three. Try counting sheep.",
      "Unlucky night. They pass.",
    ],
    broke: [
      "No chips left. Sleep on it.",
      "All gone. Reboard in the morning. Or now.",
      "Empty. Like the corridor.",
      "Mm. Out. Fresh pillow, fresh chips?",
    ],
    newStop: [
      "Psst. Sleeper Car's open. Bring a blanket.",
      "Mm... there's a bunk for you now.",
      "You can come to the Sleeper Car. Quietly.",
      "The Sleeper's open. I'll leave the lamp on.",
    ],
    idle: [
      "Zzz... oh. Your turn? Still?",
      "Mm. I'll just rest my eyes.",
      "Take your time. I'll... take mine.",
      "Wake me if you decide.",
    ],
    join: [
      "Shh. Someone's here.",
      "Another sleepless one. Sit.",
      "Quietly. Find a bunk.",
      "Oh. Hello. Whisper.",
    ],
    turn: [
      "Your turn. Mm.",
      "Hit? Stand? Either. Quietly.",
      "Go on.",
      "What did you... yes. Your move.",
      "Mm?",
    ],
    twist: [
      "Half back. Quietly done.",
      "Turned in. Sensible, at this hour.",
      "Mm. Half. Off to bed with you.",
    ],
    shuffle: [
      "Shuffling... softly.",
      "New shoe. Don't drop it.",
      "Mm. Fresh cards. Where did I put them.",
    ],
  },

  ghost: {
    greet: [
      "you came back.",
      "the ghost car. nobody books it. you did.",
      "sit. the seat is still warm. it shouldn't be.",
      "this train doesn't stop here. yet here you are.",
      "cards. as before.",
    ],
    betSmall: [
      "a coin for the ferryman.",
      "small. the dead are patient.",
      "little. like a candle.",
      "it will do.",
    ],
    betBig: [
      "you'd stake that much, here.",
      "heavy. like a trunk no one claims.",
      "a large fare. for a long trip.",
      "brave. or forgetful.",
    ],
    hitHigh: [
      "seventeen, and reaching.",
      "they always take one more.",
      "the last passenger did that too.",
      "reaching past the lamp.",
    ],
    standLow: [
      "staying in the dark.",
      "you stop where it's cold.",
      "very well. i'll draw for both of us.",
      "low. still. waiting.",
    ],
    double: [
      "twice. once.",
      "double. it remembers.",
      "one card. sealed, like a letter.",
      "two fares. one ride.",
    ],
    split: [
      "two of you now.",
      "split. like a reflection.",
      "one hand. then another.",
      "divided. it happens here.",
    ],
    surrender: [
      "leaving half behind. they all do.",
      "half. the rest stays in the car.",
      "you let go. good.",
      "surrender. the walls keep the rest.",
    ],
    bust: [
      "over. gone.",
      "twenty-two. the number of the empty seat.",
      "the line breaks.",
      "too far down the track.",
      "lost.",
    ],
    dealerBust: [
      "i broke. it keeps happening.",
      "the house fades.",
      "over. even the dead miscount.",
      "take it. i can't spend it.",
    ],
    blackjack: [
      "twenty-one. it knew your name.",
      "natural. something smiled.",
      "blackjack. the lamps flickered.",
      "you were expected.",
    ],
    dealerBlackjack: [
      "twenty-one. it always was.",
      "the house was waiting.",
      "blackjack. cold.",
      "it saw you coming.",
    ],
    push: [
      "neither of us leaves.",
      "even. the clock stops.",
      "push. nothing changes here.",
      "a draw. like last time.",
    ],
    win: [
      "take it. carefully.",
      "yours. for now.",
      "the lamp burns for you.",
      "won. remember it.",
      "it lets you have that one.",
    ],
    loss: [
      "kept.",
      "the car keeps it.",
      "gone into the walls.",
      "mine. like the others.",
      "the dark takes its fare.",
    ],
    streakWin: [
      "three. it's watching you now.",
      "you're warm. too warm for here.",
      "three wins. the windows fog.",
      "lucky. luck is a passenger too.",
    ],
    streakLoss: [
      "three. it's feeding.",
      "the cold gets in.",
      "three lost. they all lose three.",
      "a long night.",
    ],
    broke: [
      "nothing left. stay anyway.",
      "empty pockets. empty car.",
      "you've paid in full.",
      "the fare was everything. reboard.",
    ],
    newStop: [
      "a door opened. you didn't open it.",
      "the ghost car is lit. for you.",
      "come further back. it's quieter.",
      "there's a seat. there was always a seat.",
    ],
    idle: [
      "i can wait. i've waited.",
      "the cards don't age. you do.",
      "...",
      "still here. both of us.",
    ],
    join: [
      "another one boards.",
      "someone else sits. the seat sighs.",
      "more of you.",
      "welcome. or the other thing.",
    ],
    turn: [
      "your move.",
      "well.",
      "decide.",
      "it's waiting.",
      "the card is cold.",
    ],
    twist: [
      "six. seven. eight. it remembers you. three to one.",
      "the old numbers. three to one.",
      "six seven eight. the lamps go out. you're paid.",
    ],
    shuffle: [
      "new shoe. same cards.",
      "shuffled. they find their way back.",
      "the deck turns over in its sleep.",
    ],
  },

  stationmaster: {
    greet: [
      "The last stop. Sit.",
      "You made it. Few do.",
      "Welcome to the terminus. We play as equals.",
      "The line ends here. The game doesn't.",
      "Good evening. Your seat was kept.",
    ],
    betSmall: [
      "Measured.",
      "Small. I respect patience.",
      "A careful stake.",
      "Fine.",
    ],
    betBig: [
      "A serious bet.",
      "Now we're talking.",
      "Worthy of the terminus.",
      "Bold. Good.",
    ],
    hitHigh: [
      "Your call to make.",
      "I'd have stood. Show me.",
      "Brave.",
      "Then draw.",
    ],
    standLow: [
      "Standing there. A plan, I hope.",
      "Low. You're reading me.",
      "As you wish.",
      "Interesting.",
    ],
    double: [
      "Double. As I'd have done.",
      "One card. Make it count.",
      "Any cards, any time. That's the rule here.",
      "The doubled fare. Good.",
    ],
    split: [
      "Split. Four hands, if you dare.",
      "Divide, and see.",
      "Two. More, if the cards allow.",
      "A sound split.",
    ],
    surrender: [
      "A retreat. Sometimes wise.",
      "Half back. No shame in it.",
      "Noted.",
      "You'll get the next one.",
    ],
    bust: [
      "Over.",
      "Bust. It happens to everyone.",
      "Too far.",
      "The line ran out.",
      "Hard luck.",
    ],
    dealerBust: [
      "I'm over. Well played.",
      "The house breaks. Collect.",
      "Bust. Fair is fair.",
      "Mine went too far. Yours didn't.",
    ],
    blackjack: [
      "Blackjack. Well dealt, if I say so.",
      "Twenty-one. Deserved.",
      "A natural, at the last stop. Fitting.",
      "Clean.",
    ],
    dealerBlackjack: [
      "Blackjack. My apologies.",
      "Twenty-one for the house. It happens.",
      "Natural. No hard feelings.",
      "The house has it.",
    ],
    push: ["Even.", "A draw between equals.", "Push. Again.", "Nobody blinks."],
    win: ["Yours.", "Well played.", "Collect it.", "Earned.", "Good hand."],
    loss: [
      "Mine.",
      "Not this time.",
      "Close.",
      "The house. Again soon.",
      "Unlucky.",
    ],
    streakWin: [
      "Three. You've learned the line.",
      "You play like you've ridden it twice.",
      "Three in a row. I noticed.",
      "Keep going.",
    ],
    streakLoss: [
      "Three. Breathe.",
      "A bad run. Not a bad player.",
      "The line has bends.",
      "Steady.",
    ],
    broke: [
      "Out. Board again. I'll wait.",
      "Empty. You'll be back.",
      "Start from the platform. You know the way.",
      "Everyone rides from the start at least twice.",
    ],
    newStop: [
      "The terminus is open. I've been expecting you.",
      "End of the line. Come and sit with me.",
      "You've ridden the whole way. Last Stop awaits.",
      "The final car. You've earned it.",
    ],
    idle: [
      "Take your time.",
      "I've nowhere to be.",
      "The trains can wait.",
      "Whenever you're ready.",
    ],
    join: [
      "Another traveller. Sit.",
      "Welcome. Equals at this table.",
      "A seat for you.",
      "Good. Company.",
    ],
    turn: ["Your move.", "Go on.", "Well?", "Decide.", "I'm listening."],
    shuffle: [
      "A fresh shoe.",
      "Shuffling. Take a breath.",
      "New cards. Same table.",
    ],
  },
};

// Faces to pull with each moment: 1 is the host caught out (you did well),
// 2 is the host pleased with itself (you did not).
export const MOOD = {
  dealerBust: 1,
  blackjack: 1,
  win: 1,
  streakWin: 1,
  twist: 1,
  betBig: 1,
  bust: 2,
  dealerBlackjack: 2,
  loss: 2,
  streakLoss: 2,
  broke: 2,
  standLow: 2,
};

const bags = new Map();

// The next line for a host and moment, or "" if it has none. Each pool is
// shuffled and dealt in full before any line repeats, and the first line of
// a fresh pool is never the last one said.
export function say(host, moment) {
  const pool = (LINES[host] || LINES.ollie)[moment];
  if (!pool?.length) return "";
  const key = host + ":" + moment;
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

// The little things players say to each other at a shared table.
export const EMOTES = {
  nice: "Nice.",
  ouch: "Ouch.",
  allaboard: "All aboard!",
  wow: "Wow.",
  gg: "Good game.",
  zzz: "Zzz.",
};
