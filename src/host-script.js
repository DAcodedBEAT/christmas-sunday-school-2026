import { asides, closingMoments, openingMoments } from "./host-asides.js";
import { moreStory } from "./host-more.js";
import { trivia } from "./host-trivia.js";

export const hostScript = {
  beats: {
    zechariah: {
      setUp:
        "Our story starts before Jesus is born, with a priest named Zechariah, serving in the temple. Today he gets a visit from an angel.",
      askTheBigKids:
        "Zechariah was scared. What do you think the angel said first? (Listen for: do not be afraid.)",
      forTheLittleOnes:
        "Everyone put a finger on your lips. Zechariah could not speak for a while. Can you stay quiet for five seconds?",
      readAloud: [
        {
          reference: "Luke 1:11-13",
          text: "Then an angel of the Lord appeared to him, standing at the right side of the altar of incense. When Zechariah saw him, he was startled and was gripped with fear. But the angel said to him: “Do not be afraid, Zechariah; your prayer has been heard. Your wife Elizabeth will bear you a son, and you are to call him John.",
        },
        {
          reference: "Luke 1:14-17",
          text: "He will be a joy and delight to you, and many will rejoice because of his birth, for he will be great in the sight of the Lord. He is never to take wine or other fermented drink, and he will be filled with the Holy Spirit even before he is born. He will bring back many of the people of Israel to the Lord their God. And he will go on before the Lord, in the spirit and power of Elijah, to turn the hearts of the parents to their children and the disobedient to the wisdom of the righteous—to make ready a people prepared for the Lord.”",
          optional: true,
        },
      ],
    },
    gabriel: {
      setUp: "Now the angel Gabriel visits a young woman named Mary in the town of Nazareth.",
      askTheBigKids:
        "Mary was greatly troubled, then she said yes to God. What makes it hard to say yes to something big and surprising?",
      forTheLittleOnes: "Show me a surprised face! Now a brave face. Mary felt both.",
      readAloud: [
        {
          reference: "Luke 1:26-31",
          text: "In the sixth month of Elizabeth’s pregnancy, God sent the angel Gabriel to Nazareth, a town in Galilee, to a virgin pledged to be married to a man named Joseph, a descendant of David. The virgin’s name was Mary. The angel went to her and said, “Greetings, you who are highly favored! The Lord is with you.” Mary was greatly troubled at his words and wondered what kind of greeting this might be. But the angel said to her, “Do not be afraid, Mary; you have found favor with God. You will conceive and give birth to a son, and you are to call him Jesus.",
        },
        {
          reference: "Luke 1:32-37",
          text: "He will be great and will be called the Son of the Most High. The Lord God will give him the throne of his father David, and he will reign over Jacob’s descendants forever; his kingdom will never end.” “How will this be,” Mary asked the angel, “since I am a virgin?” The angel answered, “The Holy Spirit will come on you, and the power of the Most High will overshadow you. So the holy one to be born will be called the Son of God. Even Elizabeth your relative is going to have a child in her old age, and she who was said to be unable to conceive is in her sixth month. For no word from God will ever fail.”",
          optional: true,
        },
        {
          reference: "Luke 1:38",
          text: "“I am the Lord’s servant,” Mary answered. “May your word to me be fulfilled.” Then the angel left her.",
        },
      ],
    },
    visit: {
      setUp: "Mary hurries to visit her relative Elizabeth, who is also going to have a baby.",
      askTheBigKids:
        "Elizabeth called Mary blessed because she believed God's promise. What is a promise from God you hold on to?",
      forTheLittleOnes:
        "When Elizabeth heard Mary's hello, her baby leaped for joy. Jump for joy, all of you!",
      readAloud: [
        {
          reference: "Luke 1:39-45",
          text: "At that time Mary got ready and hurried to a town in the hill country of Judea, where she entered Zechariah’s home and greeted Elizabeth. When Elizabeth heard Mary’s greeting, the baby leaped in her womb, and Elizabeth was filled with the Holy Spirit. In a loud voice she exclaimed: “Blessed are you among women, and blessed is the child you will bear! But why am I so favored, that the mother of my Lord should come to me? As soon as the sound of your greeting reached my ears, the baby in my womb leaped for joy. Blessed is she who has believed that the Lord would fulfill his promises to her!”",
        },
        {
          reference: "Luke 1:46-49",
          text: "And Mary said: “My soul glorifies the Lord and my spirit rejoices in God my Savior, for he has been mindful of the humble state of his servant. From now on all generations will call me blessed, for the Mighty One has done great things for me— holy is his name.",
        },
      ],
    },
    joseph: {
      setUp:
        "Joseph is engaged to Mary. She is expecting a baby, and Joseph is not sure what to do. God sends an angel to him in a dream.",
      askTheBigKids:
        "Joseph listened to God and then did what the angel said. When is it hard to do the right thing right away?",
      forTheLittleOnes:
        "Everyone close your eyes like Joseph sleeping. Open them: the angel is there!",
      readAloud: [
        {
          reference: "Matthew 1:20-24",
          text: "But after he had considered this, an angel of the Lord appeared to him in a dream and said, “Joseph son of David, do not be afraid to take Mary home as your wife, because what is conceived in her is from the Holy Spirit. She will give birth to a son, and you are to give him the name Jesus, because he will save his people from their sins.” All this took place to fulfill what the Lord had said through the prophet: “The virgin will conceive and give birth to a son, and they will call him Immanuel” (which means “God with us”). When Joseph woke up, he did what the angel of the Lord had commanded him and took Mary home as his wife.",
        },
      ],
    },
    journey: {
      setUp:
        "Everyone has to travel to be counted. Mary and Joseph go from Nazareth to Bethlehem, the town of King David.",
      askTheBigKids:
        "This was a long way, and Mary was expecting a baby. What would you want to pack?",
      forTheLittleOnes: "Walk in place like Mary and Joseph. Left, right, left, right. Long road!",
      readAloud: [
        {
          reference: "Luke 2:1",
          text: "In those days Caesar Augustus issued a decree that a census should be taken of the entire Roman world.",
        },
        {
          reference: "Luke 2:2",
          optional: true,
          text: "(This was the first census that took place while Quirinius was governor of Syria.)",
        },
        {
          reference: "Luke 2:3-5",
          text: "And everyone went to their own town to register. So Joseph also went up from the town of Nazareth in Galilee to Judea, to Bethlehem the town of David, because he belonged to the house and line of David. He went there to register with Mary, who was pledged to be married to him and was expecting a child.",
        },
      ],
    },
    birth: {
      setUp:
        "They are in Bethlehem, and the time has come. This is the moment the whole story has been heading toward.",
      askTheBigKids:
        "There was no guest room available for them. Why might God choose a manger for a king?",
      forTheLittleOnes:
        "Hold your arms like you are holding a baby. Now whisper it again: Jesus is born.",
      readAloud: [
        {
          reference: "Luke 2:6-7",
          text: "While they were there, the time came for the baby to be born, and she gave birth to her firstborn, a son. She wrapped him in cloths and placed him in a manger, because there was no guest room available for them.",
        },
      ],
    },
    shepherds: {
      setUp:
        "Out in the fields near Bethlehem, shepherds are on night watch. Then the sky lights up.",
      askTheBigKids:
        "The shepherds were not important people, yet they heard the news first. What does that tell us about who Jesus came for?",
      forTheLittleOnes:
        "Everyone make a bright, wide-open sky with your arms. Now say the angels' news together: Glory to God!",
      readAloud: [
        {
          reference: "Luke 2:8-14",
          text: "And there were shepherds living out in the fields nearby, keeping watch over their flocks at night. An angel of the Lord appeared to them, and the glory of the Lord shone around them, and they were terrified. But the angel said to them, “Do not be afraid. I bring you good news that will cause great joy for all the people. Today in the town of David a Savior has been born to you; he is the Messiah, the Lord. This will be a sign to you: You will find a baby wrapped in cloths and lying in a manger.” Suddenly a great company of the heavenly host appeared with the angel, praising God and saying, “Glory to God in the highest heaven, and on earth peace to those on whom his favor rests.”",
        },
        {
          reference: "Luke 2:15-20",
          text: "When the angels had left them and gone into heaven, the shepherds said to one another, “Let’s go to Bethlehem and see this thing that has happened, which the Lord has told us about.” So they hurried off and found Mary and Joseph, and the baby, who was lying in the manger. When they had seen him, they spread the word concerning what had been told them about this child, and all who heard it were amazed at what the shepherds said to them. But Mary treasured up all these things and pondered them in her heart. The shepherds returned, glorifying and praising God for all the things they had heard and seen, which were just as they had been told.",
          optional: true,
        },
      ],
    },
    temple: {
      setUp:
        "Mary and Joseph bring the baby to the temple in Jerusalem. A man named Simeon has been waiting for this day, and so has a woman named Anna.",
      askTheBigKids:
        "Simeon waited a very long time and trusted God. What are you waiting for that takes patience?",
      forTheLittleOnes: "Hold out your arms like Simeon holding the baby. Say: thank you, God!",
      readAloud: [
        {
          reference: "Luke 2:25-28",
          text: "Now there was a man in Jerusalem called Simeon, who was righteous and devout. He was waiting for the consolation of Israel, and the Holy Spirit was on him. It had been revealed to him by the Holy Spirit that he would not die before he had seen the Lord’s Messiah. Moved by the Spirit, he went into the temple courts. When the parents brought in the child Jesus to do for him what the custom of the Law required, Simeon took him in his arms and praised God, saying:",
        },
        {
          reference: "Luke 2:29-32",
          text: "“Sovereign Lord, as you have promised, you may now dismiss your servant in peace. For my eyes have seen your salvation, which you have prepared in the sight of all nations: a light for revelation to the Gentiles, and the glory of your people Israel.”",
        },
      ],
    },
    jerusalem: {
      setUp:
        "Now we jump ahead. Wise men from the east come to Jerusalem looking for a king, because they saw a star.",
      askTheBigKids: "The wise men traveled far just to worship. What would you travel far for?",
      forTheLittleOnes: "Look up and point to the star! Who can find it first?",
      readAloud: [
        {
          reference: "Matthew 2:1-2",
          text: "After Jesus was born in Bethlehem in Judea, during the time of King Herod, Magi from the east came to Jerusalem and asked, “Where is the one who has been born king of the Jews? We saw his star when it rose and have come to worship him.”",
        },
        {
          reference: "Matthew 2:3-6",
          text: "When King Herod heard this he was disturbed, and all Jerusalem with him. When he had called together all the people’s chief priests and teachers of the law, he asked them where the Messiah was to be born. “In Bethlehem in Judea,” they replied, “for this is what the prophet has written: “‘But you, Bethlehem, in the land of Judah, are by no means least among the rulers of Judah; for out of you will come a ruler who will shepherd my people Israel.’”",
          optional: true,
        },
      ],
    },
    magi: {
      setUp:
        "Some time later, wise men from the east saw a special star. In Jerusalem, King Herod sent them to Bethlehem. The star went ahead of them and stopped. Notice the Bible says they found the child in a house, not at the manger.",
      askTheBigKids:
        "They gave gold, frankincense and myrrh. What is the best gift you have given someone?",
      forTheLittleOnes: "Bow down low like the wise men, then hold out your gift hands.",
      readAloud: [
        {
          reference: "Matthew 2:9-12",
          text: "After they had heard the king, they went on their way, and the star they had seen when it rose went ahead of them until it stopped over the place where the child was. When they saw the star, they were overjoyed. On coming to the house, they saw the child with his mother Mary, and they bowed down and worshiped him. Then they opened their treasures and presented him with gifts of gold, frankincense and myrrh. And having been warned in a dream not to go back to Herod, they returned to their country by another route.",
        },
      ],
    },
    egypt: {
      setUp:
        "God warns Joseph again in a dream, and the family goes to Egypt for a while. Later they come back and settle in Nazareth, where Jesus grows up.",
      askTheBigKids:
        "Again Joseph listens to God and gets up and goes. What does that teach us about trusting God when things change?",
      forTheLittleOnes:
        "Whisper-walk like the family at night. Then turn around: they went home to Nazareth!",
      readAloud: [
        {
          reference: "Matthew 2:14-15",
          text: "So he got up, took the child and his mother during the night and left for Egypt, where he stayed until the death of Herod. And so was fulfilled what the Lord had said through the prophet: “Out of Egypt I called my son.”",
        },
        {
          reference: "Matthew 2:19-23",
          text: "After Herod died, an angel of the Lord appeared in a dream to Joseph in Egypt and said, “Get up, take the child and his mother and go to the land of Israel, for those who were trying to take the child’s life are dead.” So he got up, took the child and his mother and went to the land of Israel. But when he heard that Archelaus was reigning in Judea in place of his father Herod, he was afraid to go there. Having been warned in a dream, he withdrew to the district of Galilee, and he went and lived in a town called Nazareth. So was fulfilled what was said through the prophets, that he would be called a Nazarene.",
          optional: true,
        },
      ],
    },
    finale: {
      setUp:
        "We made it to the end! Every stop showed God keeping his promise: a Savior is born for all the people.",
      askTheBigKids:
        "The angel said good news for all the people. Who do you want to share that good news with this week?",
      forTheLittleOnes: "Say it with me, big and loud: Merry Christmas! Jesus is born!",
      readAloud: [
        {
          reference: "Luke 2:10-11",
          text: "But the angel said to them, “Do not be afraid. I bring you good news that will cause great joy for all the people. Today in the town of David a Savior has been born to you; he is the Messiah, the Lord.”",
        },
        {
          reference: "Luke 2:14",
          text: "“Glory to God in the highest heaven, and on earth peace to those on whom his favor rests.”",
        },
      ],
    },
  },
  steps: {
    title: [
      "Welcome, everyone, and Merry Christmas! Today we play our way through the very first Christmas story.",
      "Two players at a time. Everyone else cheers. Little ones, you can shout the room line! Lots of you get a turn, and if we have time, everyone plays Statues!",
      "The room wins together: every stop on the path lights up, one by one, all the way to the end.",
      "Teachers: read the Bible lines aloud (NIV). A teen or a parent can read a part too.",
    ],
    duel: [
      "Call up your two players. Keep it fair: little ones against little ones, teens against teens, a teacher against a teen. Pair players on the same kind of controller if you can.",
      "Press Space to show how to play, read it out, then press Space again to start the countdown. Everyone count down together!",
    ],
    bonus: [
      "Whole room, no controllers. Stand at the screen wall: you are Bethlehem. Everyone else lines up on the opposite wall.",
      "Press Space and the 55-second round starts at once, with no countdown.",
      "Dark and Tiptoe means creep toward you. The sky brightens, then FREEZE! with a chime means stop dead. Send anyone you see moving back to the start. Tiptoe in the dark, and no running.",
      "First one to touch you wins a cheer. No stars are scored. If nobody reaches you, everyone wins. Skip it if we are behind on time.",
    ],
    quiz: [
      "Hands up: in the Bible, or not in the Bible? The Bible gives the answer, and the answer is sometimes a fun surprise.",
      "Read the statement aloud, because little ones cannot read. Count to three. Hands up for in the Bible, arms crossed for not. Press Next to reveal. No points, just for fun.",
    ],
    scoreboard: [
      "Look at all the stars! Every one of you helped light this story.",
      "Let the screen do the counting. Gold and Blue are seats, not people: cheer for both colors and say that the whole room lit the story together.",
    ],
    finale: [
      "Thank everyone who played and cheered.",
      "Read the Bible line above, then the closing collect, then the open prayer, then sing.",
      "Tell the room: tell one person the good news this week.",
    ],
  },
};

const SECTIONS = [
  ["setUp", "Say"],
  ["readAloud", "Read aloud (NIV)"],
  ["askTheBigKids", "Ask the older kids and adults"],
  ["forTheLittleOnes", "Do with the little ones"],
];

function beatSections(script) {
  return SECTIONS.filter(([key]) => script[key]).map(([key, heading]) => ({
    heading,
    ...(key === "readAloud" ? { readings: script[key] } : { lines: [script[key]] }),
  }));
}

function roomSections({ roomLine, alsoInTheStory }) {
  return [
    { heading: "The room says", lines: [roomLine] },
    ...(alsoInTheStory
      ? [
          {
            heading: "Also in the story, if there is time",
            lines: [`${alsoInTheStory.text} (${alsoInTheStory.reference})`],
          },
        ]
      : []),
  ];
}

function asideSections(id) {
  const { btw, say } = asides[id];
  return [
    ...(btw.length ? [{ heading: "By the way", lines: btw }] : []),
    ...(say.length
      ? [
          {
            heading: "Say it like",
            lines: say.map(([word, sound]) => `${word}: ${sound}`),
          },
        ]
      : []),
  ];
}

export const OWN_WORDS_HEADING = "Optional: tell more in your own words";
export const MORE_BIBLE_HEADING = "Optional: more Bible to read, if there is time";

function moreSections(id) {
  const { moreReadings = [], tellInYourOwnWords = [] } = moreStory[id] ?? {};
  return [
    ...(tellInYourOwnWords.length
      ? [{ heading: OWN_WORDS_HEADING, lines: tellInYourOwnWords }]
      : []),
    ...(moreReadings.length ? [{ heading: MORE_BIBLE_HEADING, readings: moreReadings }] : []),
  ];
}

function triviaSections(id) {
  const { questions, fun } = trivia[id];
  return [
    {
      heading: "Optional trivia, only if you want it (add points on the tally)",
      questions,
    },
    { heading: "Optional: just for fun, no points", lines: [fun] },
  ];
}

export function scriptFor(step) {
  const { beats, steps } = hostScript;
  if (step.kind === "story")
    return [
      ...beatSections(beats[step.beat.id]),
      ...asideSections(step.beat.id),
      ...moreSections(step.beat.id),
      ...triviaSections(step.beat.id),
      ...roomSections(step.beat),
    ];
  if (step.kind === "finale") {
    return [
      ...beatSections(beats.finale),
      ...moreSections("finale"),
      ...triviaSections("finale"),
      { heading: "Say", lines: steps.finale },
      ...closingMoments,
    ];
  }
  if (step.kind === "title") return [{ heading: "Say", lines: steps.title }, ...openingMoments];
  const lines = steps[step.kind];
  const tip = step.game?.hostTip;
  return lines
    ? [{ heading: "Say", lines }, ...(tip ? [{ heading: "Tip", lines: [tip] }] : [])]
    : [];
}

const WORDS_PER_SECOND = 2;
const OVER_PLAN_GRACE_SECONDS = 20;

const wordsIn = (texts) => texts.join(" ").split(/\s+/).filter(Boolean).length;

export function readingSeconds(step, plannedSeconds) {
  if (step.kind !== "story" || !step.beat) return null;
  const { setUp, readAloud } = hostScript.beats[step.beat.id];
  const { narration, scripture, alsoInTheStory, moveLine, roomLine } = step.beat;
  const spoken = [
    setUp,
    narration,
    scripture?.text,
    alsoInTheStory?.text,
    moveLine,
    roomLine,
  ].filter(Boolean);
  const core = spoken;
  const all = [...spoken, ...readAloud.filter((part) => part.optional).map((part) => part.text)];
  return {
    core: Math.round(wordsIn(core) / WORDS_PER_SECOND),
    all: Math.round(wordsIn(all) / WORDS_PER_SECOND),
    plannedSeconds,
    skipGrey:
      readAloud.some((part) => part.optional) &&
      wordsIn(core) / WORDS_PER_SECOND > plannedSeconds + OVER_PLAN_GRACE_SECONDS,
  };
}
