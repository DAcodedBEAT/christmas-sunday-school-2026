const LITTLE = "Little ones";
const OLDER = "Older kids";
const ANYONE = "Anyone";

const q = (forWho, question, answer, reference) => ({
  forWho,
  question,
  answer,
  reference,
});

export const trivia = {
  zechariah: {
    questions: [
      q(LITTLE, "What did the angel say first: “Do not be ...” what?", "Afraid.", "Luke 1:13"),
      q(ANYONE, "What was Zechariah and Elizabeth's baby to be named?", "John.", "Luke 1:13"),
    ],
    fun: "Zechariah was scared when an angel appeared. What would you do?",
  },
  gabriel: {
    questions: [
      q(LITTLE, "What was the angel's name?", "Gabriel.", "Luke 1:26"),
      q(ANYONE, "Which town did the angel visit?", "Nazareth, a town in Galilee.", "Luke 1:26"),
      q(OLDER, "What name was Mary to give her son?", "Jesus.", "Luke 1:31"),
    ],
    fun: "What is the biggest surprise anyone ever gave you?",
  },
  visit: {
    questions: [
      q(
        LITTLE,
        "What did Elizabeth's baby do when Mary said hello?",
        "The baby leaped for joy.",
        "Luke 1:41, 44",
      ),
      q(OLDER, "Which region did Mary hurry to?", "The hill country of Judea.", "Luke 1:39"),
    ],
    fun: "Show us your best leap for joy!",
  },
  joseph: {
    questions: [
      q(
        LITTLE,
        "How did God speak to Joseph: a letter, a dream or a phone call?",
        "In a dream.",
        "Matthew 1:20",
      ),
      q(ANYONE, "What does Immanuel mean?", "God with us.", "Matthew 1:23"),
      q(
        OLDER,
        "What name was Joseph told to give the baby?",
        "Jesus, because he will save his people from their sins.",
        "Matthew 1:21",
      ),
    ],
    fun: "What is the strangest dream you remember?",
  },
  journey: {
    questions: [
      q(ANYONE, "Who ordered that everyone be counted?", "Caesar Augustus.", "Luke 2:1"),
      q(LITTLE, "Which town did Joseph and Mary travel to?", "Bethlehem.", "Luke 2:4"),
      q(
        OLDER,
        "Why did Joseph go to Bethlehem?",
        "He belonged to the house and line of David.",
        "Luke 2:4",
      ),
    ],
    fun: "What is the longest trip you have ever taken?",
  },
  birth: {
    questions: [
      q(LITTLE, "Where did Mary lay the baby?", "In a manger.", "Luke 2:7"),
      q(
        ANYONE,
        "Why did they have no room to stay?",
        "There was no guest room available.",
        "Luke 2:7",
      ),
      q(OLDER, "What did Mary wrap the baby in?", "Cloths (swaddling clothes).", "Luke 2:7"),
    ],
    fun: "A manger is a feeding box for animals. What would you have used as a bed?",
  },
  shepherds: {
    questions: [
      q(LITTLE, "What were the shepherds watching at night?", "Their flocks (sheep).", "Luke 2:8"),
      q(
        ANYONE,
        "What sign did the angel give the shepherds?",
        "A baby wrapped in cloths and lying in a manger.",
        "Luke 2:12",
      ),
      q(
        OLDER,
        "What did the angels say: “Glory to God in the highest heaven, and on earth ...”?",
        "Peace to those on whom his favor rests.",
        "Luke 2:14",
      ),
    ],
    fun: "What would you have said to the shepherds when they ran in?",
  },
  temple: {
    questions: [
      q(ANYONE, "Who was waiting to see the Messiah?", "Simeon.", "Luke 2:25-26"),
      q(LITTLE, "What did Simeon do when he held the baby?", "He praised God.", "Luke 2:28"),
      q(
        OLDER,
        "Which very old prophet thanked God and told people about the child?",
        "Anna.",
        "Luke 2:36-38",
      ),
    ],
    fun: "What is something you have waited a long time for?",
  },
  jerusalem: {
    questions: [
      q(LITTLE, "What did the wise men see in the sky?", "His star.", "Matthew 2:2"),
      q(ANYONE, "Which direction did they come from?", "The east.", "Matthew 2:1"),
      q(
        OLDER,
        "Which city did they go to first to ask for the king?",
        "Jerusalem.",
        "Matthew 2:1-2",
      ),
    ],
    fun: "If you followed a star, where would you hope it took you?",
  },
  magi: {
    questions: [
      q(
        ANYONE,
        "Where did the wise men find Jesus: at the manger or in a house?",
        "In a house.",
        "Matthew 2:11",
      ),
      q(LITTLE, "Name one of the three gifts.", "Gold, frankincense or myrrh.", "Matthew 2:11"),
      q(
        OLDER,
        "How did the wise men go home?",
        "By another route, because God warned them in a dream.",
        "Matthew 2:12",
      ),
    ],
    fun: "Gold, frankincense and myrrh. What gift would you bring?",
  },
  egypt: {
    questions: [
      q(LITTLE, "Which country did the family go to?", "Egypt.", "Matthew 2:14"),
      q(
        ANYONE,
        "When did Joseph take them: morning or night?",
        "During the night.",
        "Matthew 2:14",
      ),
      q(OLDER, "Which town did they settle in after coming home?", "Nazareth.", "Matthew 2:23"),
    ],
    fun: "Joseph got up and went right away. What helps you act quickly on something important?",
  },
  finale: {
    questions: [
      q(ANYONE, "Who did the angel say the good news is for?", "All the people.", "Luke 2:10"),
      q(LITTLE, "What did the angel say has been born?", "A Savior.", "Luke 2:11"),
    ],
    fun: "What is one way to share good news this week?",
  },
};
