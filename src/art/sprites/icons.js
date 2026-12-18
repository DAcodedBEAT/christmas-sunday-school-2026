const JOY_CON = [
  ".PPPPPPPPPPPPP.",
  "PPPPPPPPPPPPPPP",
  "PP##PPPPPP#PPPP",
  "PP##PPPPP#P#PPP",
  "PPPPPPPPPP#PPPP",
  "PPPPPPPPPPPPPPP",
  ".PPPPPPPPPPPPP.",
];
const CONTROLLER = [
  "..PPPP.....PPPP..",
  ".PPPPPPPPPPPPPPP.",
  "PPP#PPPPPPPPP#PPP",
  "PP###PPPPPPP#P#PP",
  "PPP#PPPPPPPPP#PPP",
  "PPPPPPPPPPPPPPPPP",
  "PPPPPPP...PPPPPPP",
  "PPPPPP.....PPPPPP",
  ".PPPP.......PPPP.",
  "..PP.........PP..",
];
const PLAYER_MARK = "P";
const GOLD_MARK = "O";
const BLUE_MARK = "U";

function inPlayerColour(rows, mark) {
  return rows.map((row) => row.replaceAll(PLAYER_MARK, mark));
}

export const ICONS = {
  joyConGold: inPlayerColour(JOY_CON, GOLD_MARK),
  joyConBlue: inPlayerColour(JOY_CON, BLUE_MARK),
  controllerGold: inPlayerColour(CONTROLLER, GOLD_MARK),
  controllerBlue: inPlayerColour(CONTROLLER, BLUE_MARK),
  exclaim: ["LLL", "LLL", "LLL", "LLL", ".L.", "...", "LLL", "LLL"],
  spark: ["...L...", "...L...", "..LLL..", "LLLLLLL", "..LLL..", "...L...", "...L..."],
  medallion: [
    "...33333...",
    "..3344433..",
    ".334#L#433.",
    "334##L##433",
    "34#LLLLL#43",
    "34LLLaLLL43",
    "34#LLLLL#43",
    "334##L##433",
    ".334#L#433.",
    "..3344433..",
    "...33333...",
  ],
  medallionShared: [
    "...33333...",
    "..3344433..",
    ".334#L#433.",
    "334##L##433",
    "34#OOLUU#43",
    "34OOOaUUU43",
    "34#OOLUU#43",
    "334##L##433",
    ".334#L#433.",
    "..3344433..",
    "...33333...",
  ],
  medallionEmpty: [
    "...YYYYY...",
    "..Y.....Y..",
    ".Y.......Y.",
    "Y.........Y",
    "Y.........Y",
    "Y.........Y",
    "Y.........Y",
    "Y.........Y",
    ".Y.......Y.",
    "..Y.....Y..",
    "...YYYYY...",
  ],
  zzz: ["....LLLLL", ".......L.", "......L..", "LLL..L...", "..L.LLLLL", ".L.......", "LLL......"],
  check: [
    ".......kk",
    "......kkk",
    ".....kkk.",
    "kk..kkk..",
    "kkkkkk...",
    ".kkkk....",
    "..kk.....",
  ],
  question: [
    ".aaaaa.",
    "aa...aa",
    ".....aa",
    "....aa.",
    "...aa..",
    "...aa..",
    ".......",
    "...aa..",
    "...aa..",
  ],
};
