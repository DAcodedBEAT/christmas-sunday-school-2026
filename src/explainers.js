export const DIFFICULTY_NAMES = { 1: "Easy", 2: "Medium", 3: "Tricky" };

export const WHOLE_ROOM_WORDS = "Whole room, no controllers";

export const explainers = {
  gabriel: {
    sprite: "angel",
    demo: ["still"],
    difficulty: 1,
    bestFor: "anyone, a good first game",
    fromTheStory:
      "When the angel greeted her, Mary was greatly troubled. The angel told her not to be afraid.",
    reference: "Luke 1:28-30",
    whyThisGame: "The angel said, “Do not be afraid.” Can you stay calm and still?",
    steps: [
      {
        motion: "Hold your Joy-Con as still as you can.",
        buttons: "Hands off! Do not touch any button.",
        keys: "Hands off! Do not touch your keys.",
        mixed: "Hold your controller still. On keys, hands off!",
      },
      "Three rounds. Each round, even tiny wiggles count!",
      "If you move, you lose the round. Win the most rounds!",
    ],
  },
  joseph: {
    sprite: "josephAsleep",
    demo: ["tilt", "flick"],
    difficulty: 2,
    bestFor: "a good memory",
    fromTheStory:
      "An angel of the Lord spoke to Joseph in a dream. When Joseph woke up, he did what the angel had told him.",
    reference: "Matthew 1:20, 24",
    whyThisGame: "Joseph listened and did what the angel said. Can you remember and do it too?",
    steps: [
      "Watch the angel's signs: lamp, heart, house.",
      {
        motion: "Repeat it: tilt left, flick for the middle, or tilt right.",
        buttons: "Repeat it: stick left, press a button, or stick right.",
        keys: "Press left, middle or right to match each sign.",
        mixed: "Repeat it in the same order: left, middle or right.",
      },
      "The signs get longer. Get them right again and again for bonus points.",
    ],
  },
  journey: {
    sprite: "travelers",
    demo: ["shake", "flick"],
    difficulty: 2,
    bestFor: "lots of energy",
    fromTheStory:
      "Everyone had to go to their own town to be counted. Joseph went from Nazareth up to Bethlehem with Mary.",
    reference: "Luke 2:1-5",
    whyThisGame: "They went all the way from Nazareth to Bethlehem. Help them get there.",
    steps: [
      {
        motion: "Shake your Joy-Con to walk.",
        buttons: "Tap the direction buttons fast to walk.",
        keys: "Tap your left and right keys fast to walk.",
        mixed: "Shake your controller, or tap left and right fast, to walk.",
      },
      {
        motion: "Flick your Joy-Con up to jump rocks and streams.",
        buttons: "Press a front button to jump rocks and streams.",
        keys: "Press your middle key to jump rocks and streams.",
        mixed: "Flick, or press W or I, to hop rocks and streams.",
      },
      "Three good jumps in a row give a speed boost. First to Bethlehem wins.",
    ],
  },
  birth: {
    sprite: "manger",
    demo: ["tilt", "flick"],
    difficulty: 3,
    bestFor: "a steady hand; younger players often win",
    fromTheStory: "Mary wrapped her baby in cloths and laid him in a manger.",
    reference: "Luke 2:7",
    whyThisGame: "A newborn baby needs gentle care.",
    steps: [
      {
        motion: "Tilt your Joy-Con left and right in time with the glowing guide.",
        buttons: "Move the stick left and right in time with the glowing guide.",
        keys: "Hold left or right to follow the glowing guide.",
        mixed: "Rock left and right in time with the glowing guide.",
      },
      {
        motion: "Only when an animal shows up, flick your Joy-Con to hush it.",
        buttons: "Only when an animal shows up, press a button to hush it.",
        keys: "Only when an animal shows up, press your middle key to hush it.",
        mixed: "Only for an animal: flick, or press W or I, to hush it.",
      },
      "Smooth rocking earns a bonus. Rough rocking wakes the baby. Gentlest rocker wins.",
    ],
  },
  shepherds: {
    sprite: "shepherd",
    demo: ["tilt", "flick", "still"],
    difficulty: 2,
    bestFor: "quick feet and calm hands",
    fromTheStory:
      "Shepherds were keeping watch over their flocks at night. An angel appeared, and a bright light shone around them.",
    reference: "Luke 2:8-9",
    whyThisGame: "Keep watch like the shepherds. When the light shines, be still.",
    steps: [
      {
        motion: "Tilt your Joy-Con to aim your hook. Flick to hook a sheep.",
        buttons: "Use the stick to aim. Press a button to hook a sheep.",
        keys: "Use left and right to aim. Press your middle key to hook a sheep.",
        mixed: "Aim left or right, then flick or press W or I to hook.",
      },
      "Hook sheep in a row and your hook reaches farther.",
      "In the light, freeze! Move and a sheep wanders off. Most sheep wins.",
    ],
  },
  magi: {
    sprite: "camel",
    demo: ["tilt", "flick"],
    difficulty: 3,
    bestFor: "a steady hand and good balance",
    fromTheStory:
      "The star led the wise men to the child. They gave him gold, frankincense and myrrh.",
    reference: "Matthew 2:9-11",
    whyThisGame: "They carried gifts a long way. Keep yours safe.",
    steps: [
      {
        motion: "Gifts lean. Tilt your Joy-Con the other way to straighten them.",
        buttons: "Gifts lean. Move the stick the other way to straighten them.",
        keys: "Gifts lean. Tap the other side key to straighten them.",
        mixed: "Gifts lean. Lean the other way, or tap the other side key.",
      },
      {
        motion: "After a bump, flick to hold on. Flick to scoop gifts.",
        buttons: "After a bump, press a front button to hold on or scoop.",
        keys: "After a bump, press your middle key to hold on or scoop.",
        mixed: "After a bump, flick or press W or I to hold on or scoop.",
      },
      "Three good holds in a row speed you up. First to the house wins.",
    ],
  },
  egypt: {
    sprite: "donkey",
    demo: ["shake", "tilt"],
    difficulty: 2,
    bestFor: "two players who work well together",
    fromTheStory:
      "An angel told Joseph in a dream to get up and escape to Egypt. He got up and left during the night.",
    reference: "Matthew 2:13-14",
    whyThisGame: "The family traveled together by night. You travel together too.",
    steps: [
      {
        motion: "Gold has the lamp: shake to keep it lit. Flick to flare.",
        buttons: "Lamp: tap fast to keep it lit. A front button gives a flare.",
        keys: "Lamp: tap fast to keep it lit. Your middle key gives a flare.",
        mixed: "Shake or tap to stay lit. Flick or press W or I to flare.",
      },
      {
        motion: "Blue guides: tilt to keep the donkey on the lit path.",
        buttons: "Guide: steer to keep the donkey on the lit path.",
        keys: "Guide: use left and right to stay on the lit path.",
        mixed: "Guide: steer to keep the donkey on the lit path.",
      },
      "Fill the team bar together. Swap jobs halfway. Reach Egypt!",
    ],
  },
  temple: {
    sprite: "templeSimeon",
    demo: ["flick"],
    difficulty: 2,
    bestFor: "sharp eyes",
    fromTheStory:
      "Mary and Joseph brought the child to the temple. Simeon took him in his arms and praised God.",
    reference: "Luke 2:22-24, 28",
    whyThisGame: "Simeon watched and waited, and he knew the one he was waiting for.",
    steps: [
      "Watch the families at the temple gate.",
      {
        motion: "Flick your Joy-Con only for the family with the baby and two doves.",
        buttons: "Press any button only for the family with the baby and two doves.",
        keys: "Press W or I only for the baby and two doves.",
        mixed: "Flick or press W or I only for the baby and two doves.",
      },
      "Right ones in a row earn extra. A wrong press makes you wait.",
    ],
  },
  leap: {
    sprite: "mary",
    demo: ["shake", "flick"],
    difficulty: 1,
    bestFor: "anyone with joy to share",
    fromTheStory: "When Elizabeth heard Mary's greeting, the baby leaped inside her for joy.",
    reference: "Luke 1:41-44",
    whyThisGame: "Good news fills us with joy. Show yours!",
    steps: [
      {
        motion: "Shake your Joy-Con to fill your joy bar.",
        buttons: "Tap the left and right buttons fast to fill your joy bar.",
        keys: "Tap your left and right keys to fill your joy bar.",
        mixed: "Shake your controller, or tap left and right fast, to fill your joy bar.",
      },
      {
        motion: "When the glow shows, flick your Joy-Con up to leap.",
        buttons: "When the glow shows, press a front button to leap.",
        keys: "When the glow shows, press your up key (W or I) to leap.",
        mixed: "When the glow shows, flick or press W or I to leap.",
      },
      "Fill the bar and leap three times to win.",
    ],
  },
  tell: {
    sprite: "town",
    demo: ["shake", "flick"],
    difficulty: 2,
    bestFor: "quick feet and good timing",
    fromTheStory:
      "When the shepherds had seen the baby, they spread the word about him. All who heard it were amazed.",
    reference: "Luke 2:17-18, 20",
    whyThisGame: "Good news is for sharing. Take it to every door.",
    steps: [
      {
        motion: "Shake your Joy-Con to run along the street.",
        buttons: "Tap the direction buttons fast to run along the street.",
        keys: "Tap your left and right keys fast to run along the street.",
        mixed: "Shake your controller, or tap left and right fast, to run.",
      },
      {
        motion: "At each door, flick your Joy-Con to share the news.",
        buttons: "At each door, press a front button to share the news.",
        keys: "At each door, press your middle key to share the news.",
        mixed: "At each door, flick or press W or I to share the news.",
      },
      "Each window you light stays lit. Most lit windows wins.",
    ],
  },
  statues: {
    sprite: "sheep",
    wholeRoom: true,
    fromTheStory:
      "Shepherds watched their flocks at night. A bright light shone, and they were afraid. Then they hurried off and found Mary, Joseph and the baby.",
    reference: "Luke 2:8-9, 15-16",
    whyThisGame: "The shepherds hurried to the baby. Can you get to Bethlehem?",
    steps: [
      "A teacher is Bethlehem at the screen wall. Everyone else starts opposite.",
      "Tiptoe forward in the dark. Freeze in the light!",
      "Caught moving? Back to the start. First to Bethlehem wins.",
    ],
  },
};
