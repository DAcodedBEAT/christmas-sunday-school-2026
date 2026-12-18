export const DIFFICULTY_NAMES = { 1: "Easy", 2: "Medium", 3: "Tricky" };

export const WHOLE_ROOM_WORDS = "Whole room, no controllers";

export const explainers = {
  gabriel: {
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
      "Three rounds. The room may whisper, then cheer, to make you wobble.",
      "Flinch and you lose the round. Win the most rounds to win.",
    ],
  },
  joseph: {
    difficulty: 2,
    bestFor: "a good memory",
    fromTheStory:
      "An angel of the Lord spoke to Joseph in a dream. When Joseph woke up, he did what the angel had told him.",
    reference: "Matthew 1:20, 24",
    whyThisGame: "Joseph did what the angel told him. Can you remember the message?",
    steps: [
      "Watch the angel's message: lamp, heart, house.",
      {
        motion: "Repeat it: tilt left, press a button, or tilt right.",
        buttons: "Repeat it: stick left, press a button, or stick right.",
        keys: "Repeat it with your three keys, in the same order.",
        mixed: "Repeat it in the same order: left, middle or right.",
      },
      "The messages get longer. Remember the most to win.",
    ],
  },
  journey: {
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
        motion: "Press a button to jump rocks and streams.",
        buttons: "Press a front button to jump rocks and streams.",
        keys: "Press your middle key to jump rocks and streams.",
        mixed: "Press your jump button to clear rocks and streams.",
      },
      "A stumble costs time. First to reach Bethlehem wins.",
    ],
  },
  birth: {
    difficulty: 3,
    bestFor: "a steady hand; younger players often win",
    fromTheStory: "Mary wrapped her baby in cloths and laid him in a manger.",
    reference: "Luke 2:7",
    whyThisGame: "A newborn baby needs gentle care.",
    steps: [
      {
        motion: "Tilt your Joy-Con left and right in time with the lullaby.",
        buttons: "Move the stick left and right in time with the lullaby.",
        keys: "Press left, then right, in time with the lullaby.",
        mixed: "Rock left and right in time with the lullaby.",
      },
      {
        motion: "When an animal makes a noise, press a button to hush it.",
        buttons: "When an animal makes a noise, press a button to hush it.",
        keys: "When an animal makes a noise, press your middle key.",
        mixed: "When an animal makes a noise, press to hush it.",
      },
      "Too rough wakes the baby. The sleepiest baby wins.",
    ],
  },
  shepherds: {
    difficulty: 2,
    bestFor: "quick feet and calm hands",
    fromTheStory:
      "Shepherds were keeping watch over their flocks at night. An angel appeared, and the glory of the Lord shone around them.",
    reference: "Luke 2:8-9",
    whyThisGame: "Keep watch like the shepherds. When the light shines, be still.",
    steps: [
      {
        motion: "Tilt your Joy-Con to walk to a straying sheep.",
        buttons: "Use the stick to walk to a straying sheep.",
        keys: "Use left and right to walk to a straying sheep.",
        mixed: "Walk left and right to reach a straying sheep.",
      },
      "Touch it to send it back to the fold.",
      "When the sky fills with light, be still. Most sheep wins.",
    ],
  },
  magi: {
    difficulty: 3,
    bestFor: "a steady hand and good balance",
    fromTheStory:
      "The star went ahead of the Magi until it stopped over the place where the child was. They came to the house and gave him gold, frankincense and myrrh.",
    reference: "Matthew 2:9-11",
    whyThisGame: "They carried precious gifts a long way. Keep yours safe.",
    steps: [
      {
        motion: "Tilt your Joy-Con against the lean to keep the gifts balanced.",
        buttons: "Move the stick against the lean to keep the gifts balanced.",
        keys: "Tap the opposite arrow to keep the gifts balanced.",
        mixed: "Lean against the tilt to keep the gifts balanced.",
      },
      {
        motion: "If a gift falls, press a button to pick it up.",
        buttons: "If a gift falls, press a front button to pick it up.",
        keys: "If a gift falls, press your middle key to pick it up.",
        mixed: "If a gift falls, press your action button to pick it up.",
      },
      "First to reach the house with all three gifts wins.",
    ],
  },
  egypt: {
    difficulty: 2,
    bestFor: "two players who work well together",
    fromTheStory:
      "An angel told Joseph in a dream to get up and escape to Egypt. He got up and left during the night.",
    reference: "Matthew 2:13-14",
    whyThisGame: "The family travelled together by night. You travel together too.",
    steps: [
      {
        motion: "Lamp: shake your Joy-Con to keep it lit. A button gives a flare.",
        buttons: "Lamp: tap fast to keep it lit. A front button gives a flare.",
        keys: "Lamp: tap fast to keep it lit. Your middle key gives a flare.",
        mixed: "Lamp: shake or tap to keep it lit. Press for a flare.",
      },
      {
        motion: "Guide: tilt to keep the donkey on the lit path.",
        buttons: "Guide: steer to keep the donkey on the lit path.",
        keys: "Guide: use left and right to stay on the lit path.",
        mixed: "Guide: steer to keep the donkey on the lit path.",
      },
      "You swap jobs halfway. Reach Egypt together before dawn.",
    ],
  },
  temple: {
    difficulty: 2,
    bestFor: "sharp eyes",
    fromTheStory:
      "Mary and Joseph brought the child to the temple with a pair of doves. Simeon had been waiting, and he took the child in his arms and praised God.",
    reference: "Luke 2:22-28",
    whyThisGame: "Simeon watched and waited, and he knew the one he was waiting for.",
    steps: [
      "Watch the families walk through the temple gate.",
      {
        motion: "Press any button only for the family with a baby and two doves.",
        buttons: "Press any button only for the family with a baby and two doves.",
        keys: "Press a key only for the family with a baby and two doves.",
        mixed: "Press only for the family with a baby and two doves.",
      },
      "A wrong press makes you wait. Most points wins.",
    ],
  },
  statues: {
    wholeRoom: true,
    fromTheStory:
      "Shepherds watched their flocks at night. The glory of the Lord shone around them, and they were terrified. Then they hurried off and found Mary, Joseph and the baby.",
    reference: "Luke 2:8-9, 15-16",
    whyThisGame: "Creep like the shepherds. When the light shines, freeze!",
    steps: [
      "The host is Bethlehem. Everyone starts at the far side.",
      "Creep forward in the dark. Freeze in the light!",
      "Caught moving? Back to the start. First to Bethlehem wins.",
    ],
  },
};
