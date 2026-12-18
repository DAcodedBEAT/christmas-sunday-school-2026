export const NIV_NOTICE =
  "THE HOLY BIBLE, NEW INTERNATIONAL VERSION®, NIV® Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.® Used by permission. All rights reserved worldwide.";

export const intro = {
  title: "Follow the Story",
  narration:
    "Long ago, a bright star shone in the night sky. Today we will look down from up high, where that star shone, and watch the very first Christmas happen. Get ready to play along!",
};

export const beats = [
  {
    id: "zechariah",
    place: "Temple",
    title: "Zechariah and Elizabeth",
    scene: "temple",
    narration:
      "An old man named Zechariah was serving in the temple. An angel told him his wife Elizabeth would have a son named John, who would help people get ready for the Lord.",
    scripture: { reference: "Luke 1:13-17" },
    alsoInTheStory: {
      text: "Zechariah could not talk until the baby was born. Then he wrote that his name is John, and he praised God.",
      reference: "Luke 1:18-20, 57-64",
    },
    moveLine: "Zip your lips and sit very still for 5 seconds!",
    roomLine: "Do not be afraid, Zechariah!",
  },
  {
    id: "gabriel",
    place: "Nazareth",
    title: "An angel visits Mary",
    scene: "annunciation",
    narration:
      "From high above, the star shone over Nazareth, where the angel Gabriel came to Mary. Mary was going to marry Joseph. God had wonderful news for her.",
    scripture: {
      text: "Do not be afraid, Mary; you have found favor with God. You will conceive and give birth to a son, and you are to call him Jesus.",
      reference: "Luke 1:30-31",
    },
    alsoInTheStory: {
      text: "Gabriel also told Mary that her relative Elizabeth was going to have a baby. Mary said she was the Lord's servant, and she said yes to God.",
      reference: "Luke 1:36-38",
    },
    roomLine: "Do not be afraid!",
    game: {
      type: "still",
      name: "Stay calm",
      howTo: "Hold still for three rounds. The room may try to make you laugh.",
      settings: {},
    },
  },
  {
    id: "visit",
    place: "Judea",
    title: "Mary visits Elizabeth",
    scene: "road",
    narration:
      "Mary hurried to visit her relative Elizabeth. When Mary said hello, Elizabeth's baby leaped inside her, and Elizabeth blessed Mary. Then Mary sang a song of praise to God.",
    scripture: { reference: "Luke 1:46-49" },
    alsoInTheStory: {
      text: "Mary stayed with Elizabeth for about three months, and then went home.",
      reference: "Luke 1:39-45, 56",
    },
    moveLine: "Jump for joy, like Elizabeth's baby did!",
    roomLine: "My soul glorifies the Lord!",
    extraGame: {
      id: "leap",
      type: "leap",
      name: "Leap for joy",
      howTo: "Shake to fill your joy meter, and leap when the glow shows.",
      settings: {},
    },
  },
  {
    id: "joseph",
    place: "Dream",
    title: "Joseph's dream",
    scene: "dream",
    narration:
      "Joseph was asleep one night. An angel of the Lord came to him in a dream and told him not to be afraid to take Mary home as his wife.",
    scripture: {
      text: "When Joseph woke up, he did what the angel of the Lord had commanded him and took Mary home as his wife.",
      reference: "Matthew 1:24",
    },
    alsoInTheStory: {
      text: "The angel said to name the baby Jesus, because he would save his people. He would be called Immanuel, which means God with us.",
      reference: "Matthew 1:21-23",
    },
    roomLine: "Wake up, Joseph!",
    game: {
      type: "echo",
      name: "Remember the message",
      howTo: "Watch the angel's message, then repeat it in the same order.",
      settings: { firstLength: 2, showSeconds: 0.8 },
    },
  },
  {
    id: "journey",
    place: "Road",
    title: "The road to Bethlehem",
    scene: "road",
    narration:
      "The ruler wanted to count all the people, so everyone had to go to their own town. Joseph and Mary set out on the long road to Bethlehem.",
    scripture: {
      text: "So Joseph also went up from the town of Nazareth in Galilee to Judea, to Bethlehem the town of David, because he belonged to the house and line of David.",
      reference: "Luke 2:4",
    },
    alsoInTheStory: {
      text: "Caesar Augustus ordered everyone to be counted, so families traveled to their hometowns.",
      reference: "Luke 2:1-3",
    },
    roomLine: "On to Bethlehem!",
    game: {
      type: "road",
      name: "The long road",
      howTo: "Walk the road to Bethlehem and jump the rocks and streams.",
      settings: {},
    },
  },
  {
    id: "birth",
    place: "Bethlehem",
    title: "Jesus is born",
    scene: "nativity",
    narration:
      "In Bethlehem, there was no guest room for them. Mary had her baby boy, Jesus. She wrapped him in cloths and laid him in a manger.",
    scripture: {
      text: "and she gave birth to her firstborn, a son. She wrapped him in cloths and placed him in a manger, because there was no guest room available for them.",
      reference: "Luke 2:7",
    },
    alsoInTheStory: {
      text: "While Mary and Joseph were in Bethlehem, the time came for the baby to be born.",
      reference: "Luke 2:6",
    },
    roomLine: "Jesus is born!",
    game: {
      type: "cradle",
      name: "Rock the baby",
      howTo: "Rock in time with the lullaby and hush the animals. Too rough wakes the baby!",
      settings: {},
    },
  },
  {
    id: "shepherds",
    place: "Fields",
    title: "Shepherds and the angels",
    scene: "shepherds",
    narration:
      "Out in the fields, shepherds watched their sheep at night. An angel told them the good news, and then a great crowd of angels appeared, praising God. The shepherds hurried to find the baby.",
    scripture: {
      text: "Suddenly a great company of the heavenly host appeared with the angel, praising God and saying, “Glory to God in the highest heaven, and on earth peace to those on whom his favor rests.”",
      reference: "Luke 2:13-14",
    },
    alsoInTheStory: {
      text: "The angel said a Savior is born. The shepherds told everyone, and Mary treasured it all in her heart.",
      reference: "Luke 2:10-12, 17-19",
    },
    roomLine: "Glory to God in the highest heaven!",
    game: {
      type: "watch",
      name: "Night watch",
      howTo: "Bring straying sheep back to the fold. When the light shines, be still.",
      settings: {},
    },
    bonus: { id: "statues", name: "Statues at night" },
    extraGame: {
      id: "tell",
      type: "tell",
      name: "Go and tell",
      howTo: "Run along the street and share the news at every door.",
      settings: {},
    },
  },
  {
    id: "temple",
    place: "Jerusalem",
    title: "Simeon and Anna at the temple",
    scene: "temple",
    narration:
      "Mary and Joseph brought baby Jesus to the temple in Jerusalem. Simeon, a man who loved God, held him and praised God. Anna, a prophet, thanked God and told others about the child.",
    scripture: {
      text: "For my eyes have seen your salvation, which you have prepared in the sight of all nations: a light for revelation to the Gentiles, and the glory of your people Israel.",
      reference: "Luke 2:30-32",
    },
    alsoInTheStory: {
      text: "Eight days after he was born, the baby was named Jesus, as the angel had said. Anna, who prayed at the temple, thanked God and spoke about the child.",
      reference: "Luke 2:21, 36-38",
    },
    roomLine: "Thank you, God!",
    game: {
      type: "doves",
      name: "Two doves",
      howTo: "Press only when the family with a baby and two doves reaches the gate.",
      settings: {},
    },
  },
  {
    id: "jerusalem",
    place: "City",
    title: "Wise men ask for the king",
    scene: "title",
    narration:
      "Wise men from the east came to Jerusalem. They had seen a star rise, and they asked where the new king was born. The priests said the prophet had written about Bethlehem.",
    scripture: { reference: "Matthew 2:1-2" },
    alsoInTheStory: {
      text: "King Herod asked the wise men to tell him when they found the child.",
      reference: "Matthew 2:7-8",
    },
    moveLine: "Look up and point to the star!",
    roomLine: "We have come to worship him!",
  },
  {
    id: "magi",
    place: "House",
    title: "The wise men follow the star",
    scene: "magi",
    narration:
      "The star went ahead of the wise men and stopped over the place where the child was. They found him in a house and gave him gifts.",
    scripture: {
      text: "After they had heard the king, they went on their way, and the star they had seen when it rose went ahead of them until it stopped over the place where the child was. When they saw the star, they were overjoyed.",
      reference: "Matthew 2:9-10",
    },
    alsoInTheStory: {
      text: "After worshiping Jesus, the wise men were warned in a dream not to go back to Herod, so they went home another way.",
      reference: "Matthew 2:11-12",
    },
    roomLine: "They were overjoyed!",
    game: {
      type: "gifts",
      name: "Gifts on the road",
      howTo: "Keep the gifts balanced on the camel all the way to the house.",
      settings: {},
    },
  },
  {
    id: "egypt",
    place: "Egypt",
    title: "Escape to Egypt and home again",
    scene: "egypt",
    narration:
      "King Herod wanted to harm the child. God warned Joseph in a dream, and they escaped to Egypt. Later they came home and lived in Nazareth.",
    scripture: {
      text: "So he got up, took the child and his mother during the night and left for Egypt, where he stayed until the death of Herod.",
      reference: "Matthew 2:14-15",
    },
    alsoInTheStory: {
      text: "When it was safe, God told Joseph in a dream to go home. The family settled in Nazareth, and Jesus grew strong and wise, with God's favor on him.",
      reference: "Matthew 2:19-23; Luke 2:40",
    },
    roomLine: "Get up and go!",
    game: {
      type: "lamp",
      name: "Lamp and donkey",
      howTo: "One keeps the lamp lit, one guides the donkey. Reach Egypt safely.",
      settings: {},
    },
  },
];

export const finale = {
  title: "Good News for All the People",
  narration:
    "The star shone over the greatest gift of all. God sent Jesus to be our Savior. Merry Christmas!",
  scripture: {
    text: "Today in the town of David a Savior has been born to you; he is the Messiah, the Lord.",
    reference: "Luke 2:11",
  },
};
