export const NIV_NOTICE =
  "THE HOLY BIBLE, NEW INTERNATIONAL VERSION®, NIV® Copyright © 1973, 1978, 1984, 2011 by Biblica, Inc.® Used by permission. All rights reserved worldwide.";

export const intro = {
  title: "Follow the Story",
  narration:
    "Long ago, a bright star shone in the night sky. Today we will look down from up high, where that star shone, and watch the very first Christmas happen. Get ready to play along!",
};

export const beats = [
  {
    id: "gabriel",
    place: "Nazareth",
    title: "An angel visits Mary",
    scene: "annunciation",
    narration:
      "From high above, the star shone over Nazareth, where the angel Gabriel came to Mary. Mary was pledged to be married to Joseph. God had wonderful news for her.",
    scripture: {
      text: "Do not be afraid, Mary; you have found favor with God. You will conceive and give birth to a son, and you are to call him Jesus.",
      reference: "Luke 1:30-31",
    },
    roomLine: "Do not be afraid!",
    game: {
      type: "still",
      name: "Do not be afraid",
      howTo: "Hold perfectly still. The stillest player wins.",
      settings: { seconds: 10, figure: "mary", visitor: "angel" },
    },
  },
  {
    id: "joseph",
    place: "A dream",
    title: "Joseph's dream",
    scene: "dream",
    narration:
      "Joseph was asleep one night. An angel of the Lord came to him in a dream and told him not to be afraid to take Mary home as his wife.",
    scripture: {
      text: "When Joseph woke up, he did what the angel of the Lord had commanded him and took Mary home as his wife.",
      reference: "Matthew 1:24",
    },
    roomLine: "Joseph, wake up!",
    game: {
      type: "draw",
      name: "Wake up, Joseph",
      howTo: "Wait for the angel. Press as soon as it appears, but not before!",
      settings: { target: "angel", decoys: [], watcher: "josephAsleep" },
    },
  },
  {
    id: "journey",
    place: "The road",
    title: "The road to Bethlehem",
    scene: "road",
    narration:
      "The ruler wanted to count all the people, so everyone had to go to their own town. Joseph and Mary set out on the long road to Bethlehem.",
    scripture: {
      text: "So Joseph also went up from the town of Nazareth in Galilee to Judea, to Bethlehem the town of David, because he belonged to the house and line of David.",
      reference: "Luke 2:4",
    },
    roomLine: "On to Bethlehem!",
    game: {
      type: "race",
      name: "Road to Bethlehem",
      howTo: "Shake your controller, or tap fast, to walk. First one to Bethlehem wins!",
      settings: { cooperative: false, seconds: 30, walker: "donkey", goal: "town" },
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
    roomLine: "Jesus is born!",
    game: {
      type: "gentle",
      name: "Rock the baby",
      howTo: "Rock your controller, or tap, gently and steadily. Too hard wakes the baby!",
      settings: { seconds: 25 },
    },
  },
  {
    id: "shepherds",
    place: "The fields",
    title: "Shepherds and the angels",
    scene: "shepherds",
    narration:
      "Out in the fields, shepherds watched their sheep at night. An angel told them the good news, and then a great crowd of angels appeared, praising God. The shepherds hurried to find the baby.",
    scripture: {
      text: "Suddenly a great company of the heavenly host appeared with the angel, praising God and saying, “Glory to God in the highest heaven, and on earth peace to those on whom his favor rests.”",
      reference: "Luke 2:13-14",
    },
    roomLine: "Glory to God in the highest heaven!",
    game: {
      type: "draw",
      name: "Watch the sky",
      howTo: "Watch the night sky. Press only when you see the angel!",
      settings: { target: "angel", decoys: ["owl", "comet", "sheep"], watcher: "shepherd" },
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
    roomLine: "My eyes have seen your salvation!",
    game: null,
  },
  {
    id: "magi",
    place: "A house",
    title: "The Magi follow the star",
    scene: "magi",
    narration:
      "Magi from the east saw the star and came looking for the new king. The star went ahead of them and stopped over the place where the child was. They found him in a house and gave him gifts.",
    scripture: {
      text: "After they had heard the king, they went on their way, and the star they had seen when it rose went ahead of them until it stopped over the place where the child was. When they saw the star, they were overjoyed.",
      reference: "Matthew 2:9-10",
    },
    roomLine: "They were overjoyed!",
    game: {
      type: "steer",
      name: "Follow the star",
      howTo: "Tilt or steer left and right. Stay under the star!",
      settings: { seconds: 20, traveller: "camel", goal: "house" },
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
    roomLine: "Get up and go!",
    game: {
      type: "race",
      name: "Get up and go",
      howTo: "Shake or tap together! Work as a team to reach Egypt before time runs out.",
      settings: { cooperative: true, seconds: 30, walker: "donkey", goal: "palm" },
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
