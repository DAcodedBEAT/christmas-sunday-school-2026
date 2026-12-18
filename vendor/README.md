# Vendored packages

These files are copied into the project so the game runs with no build step and no network fetch for code. Each keeps its own licence file next to it.

| Package | Version | Source | Licence | Copyright | Used for |
| --- | --- | --- | --- | --- | --- |
| `joy-con-webhid/` | 0.11.0 | https://github.com/tomayac/joy-con-webhid | Apache-2.0 (`LICENSE`, `NOTICE`) | Thomas Steiner, see `NOTICE` | Reading Nintendo Joy-Cons through WebHID (`src/input/joycon.js`) |
| `three/` | 0.170.0 | https://github.com/mrdoob/three.js | MIT (`LICENSE`) | Copyright © 2010-2024 three.js authors | The pixel-grid 3D stage for the story windows (`src/stage3d/`) |
| `fonts/jersey-10/` | not recorded | https://github.com/scfried/soft-type-jersey | SIL Open Font License 1.1 (`LICENSE`) | Copyright 2023 The Soft Type Project Authors | Titles and labels (`style.css`) |
| `fonts/atkinson-hyperlegible/` | not recorded | see upstream: https://www.brailleinstitute.org/freefont | SIL Open Font License 1.1 (`LICENSE`) | Copyright 2020 Braille Institute of America, Inc. | Narration and scripture (`style.css`) |

The `joy-con-webhid/LICENSE` file is the plain Apache-2.0 text; the copyright notice for that library is in `joy-con-webhid/NOTICE`.
