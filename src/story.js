export const NIV_NOTICE =
  "THE HOLY BIBLE, NEW INTERNATIONAL VERSION®, NIV® Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.® Used by permission. All rights reserved worldwide.";

export const intro = {
  title: "Follow the Story",
  narration:
    "Long ago, a bright star shone in the night sky. Let's look down from up high and watch the very first Christmas. Get ready to play!",
};

export const beats = [
  {
    id: "zechariah",
    place: "Temple",
    mood: "#e58a2a",
    icon: "lamp",
    title: "Zechariah and Elizabeth",
    scene: "temple",
    narration:
      "Zechariah was serving in the temple. An angel told him his wife Elizabeth would have a baby boy named John.",
    scripture: {
      reference: "Luke 1:11-13",
      text: "Then an angel of the Lord appeared to him, standing at the right side of the altar of incense. When Zechariah saw him, he was startled and was gripped with fear. But the angel said to him: “Do not be afraid, Zechariah; your prayer has been heard. Your wife Elizabeth will bear you a son, and you are to call him John.",
    },
    alsoInTheStory: {
      text: "Zechariah could not talk until the baby was named. Then he wrote, “His name is John.”",
      reference: "Luke 1:18-20, 57-64",
    },
    moveLine: "Nod silently, like Zechariah who could not speak!",
    roomLine: "His name is John!",
  },
  {
    id: "gabriel",
    place: "Nazareth",
    mood: "#7ab648",
    icon: "spark",
    title: "An angel visits Mary",
    scene: "annunciation",
    narration:
      "In Nazareth, the angel Gabriel came to Mary. She was going to marry Joseph. God had wonderful news for her!",
    scripture: {
      text: "Do not be afraid, Mary; you have found favor with God. You will conceive and give birth to a son, and you are to call him Jesus.",
      reference: "Luke 1:30-31",
    },
    alsoInTheStory: {
      text: "Gabriel also said her relative Elizabeth would have a baby. Mary said she was the Lord's servant, and she said yes to God.",
      reference: "Luke 1:36-38",
    },
    roomLine: "I am the Lord's servant!",
    moveLine: "Bow your head and say yes, like Mary!",
    game: {
      type: "still",
      name: "Stay calm",
      howTo: "Stay still for three rounds. The room will try to make you laugh, but no touching!",
      hostTip:
        "On keyboards, watch the two players: if both are still at the end, use the Gold wins or Blue wins button for the steadiest.",
      settings: {},
    },
  },
  {
    id: "visit",
    place: "Judea",
    mood: "#7ab648",
    icon: "markHeart",
    title: "Mary visits Elizabeth",
    scene: "visit",
    narration:
      "Mary hurried to see her relative Elizabeth. When Mary said hello, Elizabeth's baby leaped for joy! Then Mary praised God.",
    scripture: {
      reference: "Luke 1:46-49",
      text: "And Mary said: “My soul glorifies the Lord and my spirit rejoices in God my Savior, for he has been mindful of the humble state of his servant. From now on all generations will call me blessed, for the Mighty One has done great things for me— holy is his name.",
    },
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
      howTo: "Fill up your joy. When it glows, leap!",
      settings: {},
    },
  },
  {
    id: "joseph",
    place: "Dream",
    mood: "#a77de0",
    icon: "moon",
    title: "Joseph's dream",
    scene: "dream",
    narration:
      "One night, an angel of the Lord spoke to Joseph in a dream. The angel said not to be afraid to take Mary home as his wife.",
    scripture: {
      text: "When Joseph woke up, he did what the angel of the Lord had commanded him and took Mary home as his wife.",
      reference: "Matthew 1:24",
    },
    alsoInTheStory: {
      text: "The angel said to name the baby Jesus, because he would save his people. He would be called Immanuel, which means God with us.",
      reference: "Matthew 1:21-23",
    },
    moveLine: "Snore... then wake up!",
    roomLine: "Wake up, Joseph!",
    game: {
      type: "echo",
      name: "Remember the message",
      droppable: true,
      howTo: "Watch the angel's three signs. Then do them again, in the same order.",
      settings: { firstLength: 2, showSeconds: 0.8 },
    },
  },
  {
    id: "journey",
    place: "Road",
    mood: "#dcbc78",
    icon: "guideArrows",
    title: "The road to Bethlehem",
    scene: "road",
    narration:
      "The ruler wanted to count everyone, so everyone went to their own town. Joseph and Mary set out on the long road to Bethlehem.",
    scripture: {
      text: "So Joseph also went up from the town of Nazareth in Galilee to Judea, to Bethlehem the town of David, because he belonged to the house and line of David.",
      reference: "Luke 2:4",
    },
    alsoInTheStory: {
      text: "Caesar Augustus ordered everyone to be counted, so families traveled to their hometowns.",
      reference: "Luke 2:1-3",
    },
    moveLine: "Walk in place!",
    roomLine: "On to Bethlehem!",
    game: {
      type: "road",
      name: "The long road",
      howTo: "Walk to Bethlehem. Jump over the rocks and streams.",
      settings: {},
    },
  },
  {
    id: "birth",
    place: "Bethlehem",
    mood: "#ffb703",
    icon: "manger",
    title: "Jesus is born",
    scene: "nativity",
    narration:
      "In Bethlehem, Mary had a baby boy, Jesus. A manger is a box where animals eat. That was his bed, because there was no guest room.",
    scripture: {
      text: "While they were there, the time came for the baby to be born, and she gave birth to her firstborn, a son. She wrapped him in cloths and placed him in a manger, because there was no guest room available for them.",
      reference: "Luke 2:6-7",
    },
    alsoInTheStory: {
      text: "An angel had told Joseph to name the baby Jesus, because he would save his people from their sins.",
      reference: "Matthew 1:21",
    },
    moveLine: "Rock a baby in your arms.",
    roomLine: "Jesus is born!",
    game: {
      type: "cradle",
      name: "Rock the baby",
      howTo:
        "Rock in time with the glowing guide and hush the animals. Rough rocking wakes the baby!",
      hostTip: "Room: sway and hum Away in a Manger very softly.",
      settings: {},
    },
  },
  {
    id: "shepherds",
    place: "Fields",
    mood: "#5c7fe8",
    icon: "sheep",
    title: "Shepherds and the angels",
    scene: "shepherds",
    narration:
      "Out in the fields, shepherds watched their sheep at night. An angel brought them good news! Then a great crowd of angels appeared, praising God. The shepherds hurried to find the baby.",
    scripture: {
      text: "Suddenly a great company of the heavenly host appeared with the angel, praising God and saying, “Glory to God in the highest heaven, and on earth peace to those on whom his favor rests.”",
      reference: "Luke 2:13-14",
    },
    alsoInTheStory: {
      text: "The angel said a Savior is born. The shepherds told everyone, and Mary treasured it all in her heart.",
      reference: "Luke 2:10-12, 17-19",
    },
    moveLine: "Shade your eyes from the bright light!",
    roomLine: "Glory to God!",
    game: {
      type: "watch",
      name: "Night watch",
      howTo: "Hook wandering sheep and bring them home. When the light shines, be still.",
      hostTip: "When the light comes, everyone in the room freezes too.",
      settings: {},
    },
    bonus: { id: "statues", name: "Statues at night" },
    extraGame: {
      id: "tell",
      type: "tell",
      name: "Go and tell",
      howTo: "Run along the street and share the news at every door.",
      hostTip: "Count the windows out loud.",
      settings: {},
    },
  },
  {
    id: "temple",
    place: "Jerusalem",
    mood: "#cf3a3f",
    icon: "templeDove",
    title: "Simeon and Anna at the temple",
    scene: "temple",
    narration: "Mary and Joseph brought baby Jesus to the temple. Simeon held him and praised God.",
    scripture: {
      text: "For my eyes have seen your salvation, which you have prepared in the sight of all nations: a light for revelation to the Gentiles, and the glory of your people Israel.",
      reference: "Luke 2:30-32",
    },
    alsoInTheStory: {
      text: "Eight days after he was born, the baby was named Jesus, as the angel had said. Anna, who prayed at the temple, thanked God and spoke about the child.",
      reference: "Luke 2:21, 36-38",
    },
    moveLine: "Hold the baby up like Simeon!",
    roomLine: "Thank you, God!",
    game: {
      type: "doves",
      name: "Two doves",
      droppable: true,
      howTo: "Press only when a family brings the baby and two doves.",
      hostTip: "Call out “baby and two doves!” for the room.",
      settings: {},
    },
  },
  {
    id: "jerusalem",
    place: "City",
    mood: "#cf3a3f",
    icon: "town",
    title: "Wise men ask for the king",
    scene: "jerusalem",
    narration:
      "Wise men came from the east. They had seen a star rise. They asked where the new king was born. A prophet had written: Bethlehem.",
    scripture: {
      reference: "Matthew 2:1-2",
      text: "After Jesus was born in Bethlehem in Judea, during the time of King Herod, Magi from the east came to Jerusalem and asked, “Where is the one who has been born king of the Jews? We saw his star when it rose and have come to worship him.”",
    },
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
    mood: "#ffb703",
    icon: "giftGold",
    title: "The wise men follow the star",
    scene: "magi",
    narration:
      "Wise men followed a star to find the new king. It stopped over the place where he was. They found him in a house, bowed down, and gave him gifts!",
    scripture: {
      text: "After they had heard the king, they went on their way, and the star they had seen when it rose went ahead of them until it stopped over the place where the child was. When they saw the star, they were overjoyed.",
      reference: "Matthew 2:9-10",
    },
    alsoInTheStory: {
      text: "They gave him gold, frankincense and myrrh. A dream warned them to avoid Herod, so they went home another way.",
      reference: "Matthew 2:11-12",
    },
    moveLine: "Bow down low like the wise men!",
    roomLine: "They were overjoyed!",
    game: {
      type: "gifts",
      name: "Gifts on the road",
      howTo: "Keep the gifts balanced on the camel all the way to the house.",
      hostTip: "Cheer for a steady camel.",
      settings: {},
    },
  },
  {
    id: "egypt",
    place: "Egypt",
    mood: "#dcbc78",
    icon: "templeBaby",
    title: "Escape to Egypt and home again",
    scene: "egypt",
    narration:
      "God warned Joseph in a dream that King Herod wanted to harm the child. They traveled by night to Egypt. Later they came home and lived in Nazareth.",
    scripture: {
      text: "So he got up, took the child and his mother during the night and left for Egypt, where he stayed until the death of Herod.",
      reference: "Matthew 2:14",
    },
    alsoInTheStory: {
      text: "When it was safe, God told Joseph in a dream to go home. The family settled in Nazareth, and Jesus grew strong and wise, with God's favor on him.",
      reference: "Matthew 2:19-23; Luke 2:40",
    },
    roomLine: "Get up and go!",
    moveLine: "Tiptoe on the spot, very quietly!",
    game: {
      type: "lamp",
      name: "Lamp and donkey",
      droppable: true,
      cooperative: true,
      howTo: "One of you keeps the lamp lit. One of you guides the donkey.",
      settings: {},
    },
  },
];

export const finale = {
  title: "Good News for All the People",
  narration:
    "Angels praised God, shepherds ran, wise men bowed. God sent Jesus to be our Savior. Merry Christmas!",
  scripture: {
    text: "But the angel said to them, “Do not be afraid. I bring you good news that will cause great joy for all the people. Today in the town of David a Savior has been born to you; he is the Messiah, the Lord.”",
    reference: "Luke 2:10-11",
  },
  roomLine: "Glory to God in the highest heaven!",
};
