// BSS Study Buddy Catalog - 10 Animal Types x 3 Sizes (M / L / XL) = 30 Collectible ASCII Buddies
// Engineered to the ascii-buddy-artist contract:
//  - Pure 7-bit printable ASCII + verified VS15 accent whitelist (°, •, ♪, ♫, ♥\uFE0E)
//  - Zero width/height jitter, zero clipped feet/perches, centered silhouettes across all 11 states
//  - 30 unique per-pet 3-frame animations for eat (treat), play, stretch, and hydrate
//  - Non-destructive prop stamping (never overwrites buddy pixels) + BFS opaqueMask + 8-neighbor haloMask

window.BUDDY_TYPES = [
  {
    "id": "cat",
    "label": "Cat",
    "icon": "🐱"
  },
  {
    "id": "fish",
    "label": "Fish",
    "icon": "🐟"
  },
  {
    "id": "dog",
    "label": "Dog",
    "icon": "🐶"
  },
  {
    "id": "amphibian",
    "label": "Amphibian",
    "icon": "🐸"
  },
  {
    "id": "reptile",
    "label": "Reptile",
    "icon": "🦎"
  },
  {
    "id": "bug",
    "label": "Bug",
    "icon": "🪲"
  },
  {
    "id": "bird",
    "label": "Bird",
    "icon": "🦉"
  },
  {
    "id": "rodent",
    "label": "Rodent",
    "icon": "🐹"
  },
  {
    "id": "marine",
    "label": "Marine",
    "icon": "🐋"
  },
  {
    "id": "woodland",
    "label": "Woodland",
    "icon": "🦌"
  }
];

window.EGG_FRAMES = {
  "idle": [
    "   ___  \n  /   \\ \n |  ?  |\n  \\___/ ",
    "   ___  \n  / . \\ \n |  ?  |\n  \\___/ "
  ],
  "ready": [
    "  *___* \n  / ! \\ \n | (?) |\n  \\___/ ",
    " * ___ *\n /  !  \\\n | (?) |\n  \\___/ "
  ],
  "hatch": [
    "  *___* \n  /\\ /\\ \n |  !  |\n  \\___/ ",
    " * \\ / *\n  /   \\ \n * NEW *\n  \\___/ "
  ],
  "fullReady": [
    "          *    _____    *          \n        .   .-'  !  '-.   .        \n           /   .---.   \\           \n          |   (  ?  )   |          \n          |    '---'    |          \n           \\   ~ ~ ~   /           \n         *  '-._____.-'  *         ",
    "        *      _____      *        \n          . .-'  !  '-. .          \n          /    .---.    \\          \n         |    (  ?  )    |         \n         |     '---'     |         \n          \\    ~ ~ ~    /          \n        *   '-._____.-'   *        "
  ],
  "fullHatch": [
    "          *    _____    *          \n           .-'/\\ /\\ /\\-.           \n          /  /  \\ /  \\  \\          \n          |      !      |          \n           \\   ~ ~ ~   /           \n            '-._____.-'            ",
    "       *    \\    |    /    *       \n     *   .   \\  NEW  /   .   *     \n        --   (  ^o^  )   --        \n         *   /   !   \\   *         \n            '-._____.-'            "
  ]
};

const HEART_TEXT = '\u2665\uFE0E';
const VS15 = '\uFE0E';

function normalizeAccents(str) {
  return String(str || '').replace(/\u2665(?!\uFE0E)/g, HEART_TEXT);
}

function toCells(line) {
  const cells = [];
  for (const ch of String(line || '')) {
    if (ch === VS15 && cells.length) {
      cells[cells.length - 1] += ch;
    } else {
      cells.push(ch);
    }
  }
  return cells;
}

function trimBlankMargins(art, forcedIndent) {
  const lines = normalizeAccents(art).split('\n').map(l => l.replace(/[ \t]+$/g, ''));
  while (lines.length > 1 && lines[0].trim() === '') lines.shift();
  while (lines.length > 1 && lines[lines.length - 1].trim() === '') lines.pop();
  const nonBlank = lines.filter(l => l.trim().length > 0);
  const minIndent = typeof forcedIndent === 'number'
    ? forcedIndent
    : (nonBlank.length ? Math.min(...nonBlank.map(l => l.match(/^ */)[0].length)) : 0);
  return lines.map(l => l.slice(Math.min(minIndent, l.match(/^ */)[0].length)));
}

// Lock any frame onto an exact centered targetW x targetH grid, bottom-anchored with optional offsetX/offsetY
function lockGrid(art, targetW, targetH, opts = {}) {
  const offsetX = opts.offsetX || 0;
  const offsetY = opts.offsetY || 0;
  const motionTrail = opts.motionTrail || '';
  const trimmed = trimBlankMargins(art, opts.forcedIndent);
  const rows = trimmed.map(toCells);
  const artW = typeof opts.forcedArtW === 'number'
    ? opts.forcedArtW
    : rows.reduce((m, r) => Math.max(m, r.length), 0);
  const artH = rows.length;

  const grid = Array.from({ length: targetH }, () => Array(targetW).fill(' '));
  const baseCol = Math.max(0, Math.floor((targetW - artW) / 2));
  const startCol = Math.max(0, Math.min(targetW - artW, baseCol + offsetX));
  const startRow = Math.max(0, Math.min(targetH - artH, targetH - artH + offsetY));

  for (let r = 0; r < artH; r++) {
    const gy = startRow + r;
    if (gy < 0 || gy >= targetH) continue;
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const gx = startCol + c;
      if (gx >= 0 && gx < targetW) grid[gy][gx] = row[c];
    }
  }

  if (motionTrail && offsetY < 0) {
    const tCells = toCells(normalizeAccents(motionTrail));
    const tx = Math.max(0, Math.floor((targetW - tCells.length) / 2));
    const ty = targetH - 1;
    for (let c = 0; c < tCells.length; c++) {
      if (tx + c < targetW && grid[ty][tx + c] === ' ') grid[ty][tx + c] = tCells[c];
    }
  }

  return grid.map(r => r.join('')).join('\n');
}

// Non-destructive prop stamper: only writes onto empty space cells so buddy art is NEVER corrupted
function stampProp(lockedArt, propLines, side = 'right', vAlign = 'bottom') {
  const grid = normalizeAccents(lockedArt).split('\n').map(toCells);
  if (!grid.length || !propLines || !propLines.length) return lockedArt;
  const H = grid.length;
  const W = grid[0].length;
  const pRows = propLines.map(l => toCells(normalizeAccents(l)));
  const pH = pRows.length;
  const pW = pRows.reduce((m, r) => Math.max(m, r.length), 0);

  let startRow = 0;
  if (vAlign === 'bottom') startRow = Math.max(0, H - pH);
  else if (vAlign === 'mid') startRow = Math.max(0, Math.floor((H - pH) / 2));
  else if (vAlign === 'top') startRow = 0;

  let startCol = 0;
  if (side === 'right') startCol = Math.max(0, W - pW);
  else if (side === 'left') startCol = 0;
  else if (side === 'center') startCol = Math.max(0, Math.floor((W - pW) / 2));

  for (let r = 0; r < pH; r++) {
    const gy = startRow + r;
    if (gy < 0 || gy >= H) continue;
    const row = pRows[r];
    for (let c = 0; c < row.length; c++) {
      const gx = startCol + c;
      if (gx >= 0 && gx < W && row[c] !== ' ' && grid[gy][gx] === ' ') {
        grid[gy][gx] = row[c];
      }
    }
  }
  return grid.map(row => row.join('')).join('\n');
}

function stampInBox(lockedArt, tag, rowIdx = 0) {
  const lines = normalizeAccents(lockedArt).split('\n').map(toCells);
  if (!lines.length) return lockedArt;
  const W = lines[0].length;
  const tagCells = toCells(normalizeAccents(tag));
  const r = Math.min(Math.max(0, rowIdx), lines.length - 1);
  const startCol = Math.max(0, W - tagCells.length);
  for (let c = 0; c < tagCells.length && startCol + c < W; c++) {
    if (lines[r][startCol + c] === ' ') {
      lines[r][startCol + c] = tagCells[c];
    }
  }
  return lines.map(row => row.join('')).join('\n');
}

const MOTION_TRAILS = {
  land:  '.  ^  .',
  water: '~  o  ~',
  air:   '\\  |  /',
  fire:  '^  *  ^'
};

const PET_ACTIONS = {
  "cat_M": {
    "motion": "land",
    "eat": [
      [
        " ><((o>",
        "\\_____/"
      ],
      [
        "  ><>  ",
        "\\_____/"
      ],
      [
        "  ♥︎   ",
        "\\_____/"
      ]
    ],
    "play": [
      [
        " .---. ",
        "( (@) )",
        " '---'~"
      ],
      [
        "  .---.",
        "~( (@))",
        "  '---'"
      ],
      [
        " * .-. ",
        "  ((@))",
        "   '-'~"
      ]
    ],
    "stretch": {
      "left": [
        "\\  ",
        " ~ ",
        "   "
      ],
      "right": [
        "  /",
        " ~ ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        "  .o   ",
        "\\_____/"
      ],
      [
        "   .   ",
        " ~~~~~ ",
        "\\_____/"
      ],
      [
        "  + *  ",
        " ~~~~~ ",
        "\\_____/"
      ]
    ],
    "chibi": {
      "eat": [
        "><>",
        "nom",
        "♥︎"
      ],
      "play": [
        "(@)",
        "~@~",
        "*"
      ],
      "stretch": [
        "\\|/",
        "~~~",
        "♥︎"
      ],
      "hydrate": [
        "°.",
        "o~",
        "+"
      ]
    }
  },
  "cat_L": {
    "motion": "land",
    "eat": [
      [
        " .===. ",
        "( === )",
        "\\_____/"
      ],
      [
        "  .=.  ",
        " (===) ",
        "\\_____/"
      ],
      [
        "  ♥︎   ",
        "       ",
        "\\_____/"
      ]
    ],
    "play": [
      [
        "   /\\  ",
        "  (o )~",
        "   \\/  "
      ],
      [
        "  /\\   ",
        "~( o)  ",
        "  \\/   "
      ],
      [
        " * /\\  ",
        "  (^ )~",
        "   \\/  "
      ]
    ],
    "stretch": {
      "left": [
        " \\ ",
        "- -",
        "   "
      ],
      "right": [
        " / ",
        "- -",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  | |  ",
        "  °o°  ",
        "\\_____/"
      ],
      [
        "  ~ ~  ",
        " (~~~) ",
        "\\_____/"
      ],
      [
        "  * +  ",
        " (~~~) ",
        "\\_____/"
      ]
    ],
    "chibi": {
      "eat": [
        "===",
        "nom",
        "♥︎"
      ],
      "play": [
        "o)~",
        "~(o",
        "*"
      ],
      "stretch": [
        "<~>",
        "~~~",
        "♥︎"
      ],
      "hydrate": [
        "°o",
        "~~",
        "+"
      ]
    }
  },
  "cat_XL": {
    "motion": "land",
    "eat": [
      [
        " <'))><",
        "  .==. ",
        "\\_____/"
      ],
      [
        "  <')><",
        "  .==. ",
        "\\_____/"
      ],
      [
        "  ♥︎   ",
        "       ",
        "\\_____/"
      ]
    ],
    "play": [
      [
        "   /   ",
        "  / *  ",
        " /  \\  "
      ],
      [
        "  \\    ",
        " * \\   ",
        " /  \\  "
      ],
      [
        " * | * ",
        "  \\|/  ",
        "   |   "
      ]
    ],
    "stretch": {
      "left": [
        "\\| ",
        " ~ ",
        "   "
      ],
      "right": [
        " |/",
        " ~ ",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   |   ",
        "  /°\\  ",
        "|_____|"
      ],
      [
        "  ~|~  ",
        " (~~~) ",
        "|_____|"
      ],
      [
        "  + *  ",
        " (~~~) ",
        "|_____|"
      ]
    ],
    "chibi": {
      "eat": [
        "<><",
        "yum",
        "♥︎"
      ],
      "play": [
        "/*\\",
        "\\*/",
        "*"
      ],
      "stretch": [
        "\\|/",
        "~~~",
        "♥︎"
      ],
      "hydrate": [
        "|°|",
        "~~",
        "+"
      ]
    }
  },
  "fish_M": {
    "motion": "water",
    "eat": [
      [
        " . . . ",
        "  . .  ",
        "   .   "
      ],
      [
        "  . .  ",
        "   .   ",
        "  °    "
      ],
      [
        "  ♥︎   ",
        "   °   ",
        "       "
      ]
    ],
    "play": [
      [
        "   O   ",
        "  o    ",
        " °     "
      ],
      [
        "  (O)  ",
        "   o   ",
        "  °    "
      ],
      [
        " * O * ",
        "  o °  ",
        "   ~   "
      ]
    ],
    "stretch": {
      "left": [
        "~< ",
        " ~ ",
        "   "
      ],
      "right": [
        " >~",
        " ~ ",
        "   "
      ],
      "finish": [
        " ° O ",
        "  ~  "
      ]
    },
    "hydrate": [
      [
        "  ° o  ",
        " ~~~~~ ",
        "  o O  "
      ],
      [
        "  o O  ",
        " ~~~~~ ",
        " °   o "
      ],
      [
        "  * O  ",
        " ~~~~~ ",
        "  ° +  "
      ]
    ],
    "chibi": {
      "eat": [
        "...",
        "..",
        "♥︎"
      ],
      "play": [
        "oO",
        "(O)",
        "*"
      ],
      "stretch": [
        "<~>",
        "~~~",
        "°"
      ],
      "hydrate": [
        "°o",
        "oO",
        "+"
      ]
    }
  },
  "fish_L": {
    "motion": "water",
    "eat": [
      [
        "  .:.  ",
        "  .:.  ",
        "   ~   "
      ],
      [
        "   :.  ",
        "   .   ",
        "  ~ ~  "
      ],
      [
        "  ♥︎   ",
        "  ~ ~  ",
        "       "
      ]
    ],
    "play": [
      [
        "  ,*,  ",
        " (   ) ",
        "  ~~~  "
      ],
      [
        "   *   ",
        " (,*,) ",
        " ~~~~~ "
      ],
      [
        " * ,*, ",
        "  ~~~  ",
        "   °   "
      ]
    ],
    "stretch": {
      "left": [
        "~\\ ",
        " ~ ",
        "   "
      ],
      "right": [
        " /~",
        " ~ ",
        "   "
      ],
      "finish": [
        " ° * ",
        " ~~~ "
      ]
    },
    "hydrate": [
      [
        "  ||   ",
        "  || ° ",
        " ~~~~~ "
      ],
      [
        "  ||   ",
        " ~||~o ",
        " ~~~~~ "
      ],
      [
        "  || * ",
        " ~~~~~ ",
        "  ° +  "
      ]
    ],
    "chibi": {
      "eat": [
        ".:.",
        ":.",
        "♥︎"
      ],
      "play": [
        ",*,",
        "~*~",
        "*"
      ],
      "stretch": [
        "~\\/",
        "~~~",
        "°"
      ],
      "hydrate": [
        "||°",
        "~~",
        "+"
      ]
    }
  },
  "fish_XL": {
    "motion": "water",
    "eat": [
      [
        " ><>   ",
        "  ><>  ",
        "   ~   "
      ],
      [
        "  ><>  ",
        "   ~   ",
        "  °    "
      ],
      [
        "  ♥︎   ",
        "  ~ ~  ",
        "       "
      ]
    ],
    "play": [
      [
        "  /\\   ",
        " (OO)  ",
        " ~~~~  "
      ],
      [
        "  __   ",
        " (OO)  ",
        "~~~~~~ "
      ],
      [
        " * /\\  ",
        "  ~~   ",
        "  o O  "
      ]
    ],
    "stretch": {
      "left": [
        "<< ",
        " ~ ",
        "   "
      ],
      "right": [
        " >>",
        " ~ ",
        "   "
      ],
      "finish": [
        " ~ * ",
        " o O "
      ]
    },
    "hydrate": [
      [
        " ~ ~ ~ ",
        "  o O  ",
        " ~~~~~ "
      ],
      [
        "  ~ ~  ",
        " o O ° ",
        " ~~~~~ "
      ],
      [
        " * ~ * ",
        "  o O  ",
        " ~~~~~ "
      ]
    ],
    "chibi": {
      "eat": [
        "><>",
        "glp",
        "♥︎"
      ],
      "play": [
        "(O)",
        "~~~",
        "*"
      ],
      "stretch": [
        "<<>",
        "~~~",
        "°"
      ],
      "hydrate": [
        "~oO",
        "~~~",
        "+"
      ]
    }
  },
  "dog_M": {
    "motion": "land",
    "eat": [
      [
        " .---. ",
        "( ooo )",
        " '---' "
      ],
      [
        "  .-.  ",
        " (oo)  ",
        "  '-'  "
      ],
      [
        "  ♥︎   ",
        "   .   ",
        "       "
      ]
    ],
    "play": [
      [
        "  .-.  ",
        " ( * ) ",
        "  '-'  "
      ],
      [
        "   *   ",
        "  .-.  ",
        " ( o ) "
      ],
      [
        " *.-.* ",
        " ( * ) ",
        "  '-'  "
      ]
    ],
    "stretch": {
      "left": [
        "\\  ",
        " _ ",
        "   "
      ],
      "right": [
        "  /",
        " _ ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        " .---. ",
        "\\_____/"
      ],
      [
        "  . o  ",
        " ~~~~~ ",
        "\\_____/"
      ],
      [
        "  * +  ",
        " ~~~~~ ",
        "\\_____/"
      ]
    ],
    "chibi": {
      "eat": [
        "(o)",
        "nom",
        "♥︎"
      ],
      "play": [
        "(*)",
        "hop",
        "*"
      ],
      "stretch": [
        "\\|/",
        "___",
        "♥︎"
      ],
      "hydrate": [
        "°.",
        "o~",
        "+"
      ]
    }
  },
  "dog_L": {
    "motion": "land",
    "eat": [
      [
        " ()=() ",
        "       ",
        "\\_____/"
      ],
      [
        "  (=)  ",
        "       ",
        "\\_____/"
      ],
      [
        "  ♥︎   ",
        "       ",
        "\\_____/"
      ]
    ],
    "play": [
      [
        "  ~~~  ",
        " /   \\ ",
        " ~~~~~ "
      ],
      [
        " ~~~~~ ",
        "  \\ /  ",
        "  ~~~  "
      ],
      [
        " *~~~* ",
        "  \\ /  ",
        "   *   "
      ]
    ],
    "stretch": {
      "left": [
        " / ",
        "- -",
        "   "
      ],
      "right": [
        " \\ ",
        "- -",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  * °  ",
        " .---. ",
        "\\_____/"
      ],
      [
        "  ° *  ",
        " ~~~~~ ",
        "\\_____/"
      ],
      [
        "  + *  ",
        " ~~~~~ ",
        "\\_____/"
      ]
    ],
    "chibi": {
      "eat": [
        "()=",
        "crn",
        "♥︎"
      ],
      "play": [
        "~~~",
        "tug",
        "*"
      ],
      "stretch": [
        "/ \\",
        "---",
        "♥︎"
      ],
      "hydrate": [
        "*°",
        "~~",
        "+"
      ]
    }
  },
  "dog_XL": {
    "motion": "land",
    "eat": [
      [
        "()===()",
        "       ",
        "\\_____/"
      ],
      [
        " ()=() ",
        "       ",
        "\\_____/"
      ],
      [
        "  ♥︎   ",
        "       ",
        "\\_____/"
      ]
    ],
    "play": [
      [
        " .---. ",
        "(=====)",
        " '---' "
      ],
      [
        "  ___  ",
        " (===) ",
        "  ~~~  "
      ],
      [
        " *___* ",
        "(=====)",
        "   *   "
      ]
    ],
    "stretch": {
      "left": [
        "\\| ",
        " _ ",
        "   "
      ],
      "right": [
        " |/",
        " _ ",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  .-.  ",
        "  |o|  ",
        "  |_|  "
      ],
      [
        "  .-.  ",
        "  |~°  ",
        "  |_|  "
      ],
      [
        " *.-.* ",
        "  |+|  ",
        "  |_|  "
      ]
    ],
    "chibi": {
      "eat": [
        "()=",
        "nom",
        "♥︎"
      ],
      "play": [
        "===",
        "fly",
        "*"
      ],
      "stretch": [
        "\\|/",
        "___",
        "♥︎"
      ],
      "hydrate": [
        "|o|",
        "~~",
        "+"
      ]
    }
  },
  "amphibian_M": {
    "motion": "water",
    "eat": [
      [
        "  ~.~  ",
        "   *   ",
        "       "
      ],
      [
        "  ---* ",
        "       ",
        "       "
      ],
      [
        "  ♥︎   ",
        "   ~   ",
        "       "
      ]
    ],
    "play": [
      [
        "  ,_,  ",
        " (   ) ",
        "  ~~~  "
      ],
      [
        "   *   ",
        "  ,_,  ",
        " (~~~) "
      ],
      [
        " * ,_, ",
        " ~~~~~ ",
        "   °   "
      ]
    ],
    "stretch": {
      "left": [
        "\\  ",
        " ~ ",
        "   "
      ],
      "right": [
        "  /",
        " ~ ",
        "   "
      ],
      "finish": [
        " ♪ * ",
        "  ~  "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        "  ( )  ",
        "  ~~~  "
      ],
      [
        "  . °  ",
        " (~~~) ",
        " ~~~~~ "
      ],
      [
        "  * +  ",
        "  ~~~  ",
        "   °   "
      ]
    ],
    "chibi": {
      "eat": [
        "~*",
        "-*",
        "♥︎"
      ],
      "play": [
        "hop",
        "~~~",
        "*"
      ],
      "stretch": [
        "\\|/",
        "~~~",
        "♪"
      ],
      "hydrate": [
        "°.",
        "~~",
        "+"
      ]
    }
  },
  "amphibian_L": {
    "motion": "water",
    "eat": [
      [
        "  ~o~  ",
        "   .   ",
        "       "
      ],
      [
        "   o~  ",
        "       ",
        "       "
      ],
      [
        "  ♥︎   ",
        "   .   ",
        "       "
      ]
    ],
    "play": [
      [
        "  .-.  ",
        " (:::) ",
        "  '-'  "
      ],
      [
        "   .   ",
        " (:::) ",
        "  ~~~  "
      ],
      [
        " *.-.* ",
        " (:::) ",
        "  '-'  "
      ]
    ],
    "stretch": {
      "left": [
        "~< ",
        " - ",
        "   "
      ],
      "right": [
        " >~",
        " - ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ~  "
      ]
    },
    "hydrate": [
      [
        " . ° . ",
        "  . °  ",
        "  ~~~  "
      ],
      [
        "  ° .  ",
        " . ° . ",
        " ~~~~~ "
      ],
      [
        "  * +  ",
        "  ° .  ",
        "  ~~~  "
      ]
    ],
    "chibi": {
      "eat": [
        "~o",
        "nom",
        "♥︎"
      ],
      "play": [
        "(:)",
        "rol",
        "*"
      ],
      "stretch": [
        "~<>",
        "---",
        "+"
      ],
      "hydrate": [
        ".°.",
        "~~",
        "+"
      ]
    }
  },
  "amphibian_XL": {
    "motion": "water",
    "eat": [
      [
        "  ~~~  ",
        "   ~   ",
        "   °   "
      ],
      [
        "   ~~  ",
        "  °    ",
        "       "
      ],
      [
        "  ♥︎   ",
        "   °   ",
        "       "
      ]
    ],
    "play": [
      [
        "  (O)  ",
        "   o   ",
        "  °    "
      ],
      [
        " ( O ) ",
        "  o °  ",
        "   ~   "
      ],
      [
        " *(O)* ",
        "  ° o  ",
        "  ~~~  "
      ]
    ],
    "stretch": {
      "left": [
        "\\| ",
        " ~ ",
        "   "
      ],
      "right": [
        " |/",
        " ~ ",
        "   "
      ],
      "finish": [
        " ° * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  ° o  ",
        "  o O  ",
        " ~~~~~ "
      ],
      [
        "  o O  ",
        " ° ~ o ",
        " ~~~~~ "
      ],
      [
        "  * O  ",
        "  ° +  ",
        " ~~~~~ "
      ]
    ],
    "chibi": {
      "eat": [
        "~~~",
        "glp",
        "♥︎"
      ],
      "play": [
        "(O)",
        "oO",
        "*"
      ],
      "stretch": [
        "\\|/",
        "~~~",
        "♥︎"
      ],
      "hydrate": [
        "°o",
        "oO",
        "+"
      ]
    }
  },
  "reptile_M": {
    "motion": "land",
    "eat": [
      [
        "  \\o/  ",
        "  / \\  ",
        "       "
      ],
      [
        "  -o-  ",
        "       ",
        "       "
      ],
      [
        "  ♥︎   ",
        "       ",
        "       "
      ]
    ],
    "play": [
      [
        "   *   ",
        "  . .  ",
        "       "
      ],
      [
        "  .    ",
        "    *  ",
        "       "
      ],
      [
        "   *   ",
        "  + .  ",
        "       "
      ]
    ],
    "stretch": {
      "left": [
        " < ",
        " ~ ",
        "   "
      ],
      "right": [
        " > ",
        " ~ ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  \\|/  ",
        "  ° .  ",
        "  \\_/  "
      ],
      [
        "  ~ ~  ",
        "  . °  ",
        "  \\_/  "
      ],
      [
        "  * +  ",
        "   °   ",
        "  \\_/  "
      ]
    ],
    "chibi": {
      "eat": [
        "\\o/",
        "zap",
        "♥︎"
      ],
      "play": [
        ".*",
        "*.",
        "*"
      ],
      "stretch": [
        "<~>",
        "---",
        "+"
      ],
      "hydrate": [
        "°.",
        "\\_/",
        "+"
      ]
    }
  },
  "reptile_L": {
    "motion": "land",
    "eat": [
      [
        "  \\|/  ",
        " (:::) ",
        "  \\_/  "
      ],
      [
        "   |   ",
        "  (::) ",
        "  \\_/  "
      ],
      [
        "  ♥︎   ",
        "       ",
        "  \\_/  "
      ]
    ],
    "play": [
      [
        " .---. ",
        "( /_\\ )",
        " '---' "
      ],
      [
        "  .-.  ",
        " (\\_/ )",
        "  '-'  "
      ],
      [
        " *.-.* ",
        "( /_\\ )",
        " '---' "
      ]
    ],
    "stretch": {
      "left": [
        "<  ",
        " _ ",
        "   "
      ],
      "right": [
        "  >",
        " _ ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        " ~~~~~ ",
        " (~~~) "
      ],
      [
        "  ° o  ",
        " (~~~) ",
        " ~~~~~ "
      ],
      [
        "  * +  ",
        "  ~~~  ",
        "   °   "
      ]
    ],
    "chibi": {
      "eat": [
        "(:)",
        "nom",
        "♥︎"
      ],
      "play": [
        "/_\\",
        "\\_/",
        "*"
      ],
      "stretch": [
        "<_>",
        "___",
        "+"
      ],
      "hydrate": [
        "°~",
        "~~~",
        "+"
      ]
    }
  },
  "reptile_XL": {
    "motion": "fire",
    "eat": [
      [
        "  (^)  ",
        "  ( )  ",
        "  /|\\  "
      ],
      [
        "  (*)  ",
        "  (o)  ",
        "   |   "
      ],
      [
        "  ♥︎   ",
        "   ^   ",
        "       "
      ]
    ],
    "play": [
      [
        "  .-.  ",
        " ( $ ) ",
        "  '-'  "
      ],
      [
        " *.-.* ",
        " ( $ ) ",
        "  * *  "
      ],
      [
        "  +$+  ",
        " * $ * ",
        "  * *  "
      ]
    ],
    "stretch": {
      "left": [
        "<==",
        " ^ ",
        "   "
      ],
      "right": [
        "==>",
        " ^ ",
        "   "
      ],
      "finish": [
        " ^ * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  ~ ~  ",
        "  °o°  ",
        " \\___/ "
      ],
      [
        " ~ ~ ~ ",
        " (~~~) ",
        " \\___/ "
      ],
      [
        "  * +  ",
        " (~~~) ",
        " \\___/ "
      ]
    ],
    "chibi": {
      "eat": [
        "(^)",
        "yum",
        "♥︎"
      ],
      "play": [
        "($)",
        "*$*",
        "*"
      ],
      "stretch": [
        "<=>",
        "^^^",
        "♥︎"
      ],
      "hydrate": [
        "~°~",
        "~~~",
        "+"
      ]
    }
  },
  "bug_M": {
    "motion": "land",
    "eat": [
      [
        "  .-.  ",
        " / | \\ ",
        "  \\|/  "
      ],
      [
        "  .-.  ",
        "  /|\\  ",
        "   |   "
      ],
      [
        "  ♥︎   ",
        "   |   ",
        "       "
      ]
    ],
    "play": [
      [
        "  .-.  ",
        " (|||) ",
        "  '-'  "
      ],
      [
        "  .-.  ",
        " (===) ",
        "  '-'  "
      ],
      [
        " *.-.* ",
        " (|||) ",
        "  '-'  "
      ]
    ],
    "stretch": {
      "left": [
        "(  ",
        " ~ ",
        "   "
      ],
      "right": [
        "  )",
        " ~ ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        "  (o)  ",
        "  \\_/  "
      ],
      [
        "  . °  ",
        "  (~)  ",
        "  \\_/  "
      ],
      [
        "  * +  ",
        "   °   ",
        "  \\_/  "
      ]
    ],
    "chibi": {
      "eat": [
        "/|\\",
        "nom",
        "♥︎"
      ],
      "play": [
        "(|)",
        "(=)",
        "*"
      ],
      "stretch": [
        "( )",
        "~~~",
        "+"
      ],
      "hydrate": [
        "°o",
        "\\_/",
        "+"
      ]
    }
  },
  "bug_L": {
    "motion": "air",
    "eat": [
      [
        "  ,*,  ",
        " ( o ) ",
        "   |   "
      ],
      [
        "  ,*,  ",
        "  (o)  ",
        "   |   "
      ],
      [
        "  ♥︎   ",
        "  ,*,  ",
        "   |   "
      ]
    ],
    "play": [
      [
        "  . *  ",
        " * . * ",
        "   ~   "
      ],
      [
        " * .   ",
        "  * *  ",
        "  ~ ~  "
      ],
      [
        " * + * ",
        "  . *  ",
        "   ♪   "
      ]
    ],
    "stretch": {
      "left": [
        "\\  ",
        " - ",
        "   "
      ],
      "right": [
        "  /",
        " - ",
        "   "
      ],
      "finish": [
        " ♪ * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  \\|/  ",
        " ( ° ) ",
        "   |   "
      ],
      [
        "  \\|/  ",
        " ( o ) ",
        "   |   "
      ],
      [
        " *\\|/* ",
        " ( + ) ",
        "   |   "
      ]
    ],
    "chibi": {
      "eat": [
        ",*,",
        "sip",
        "♥︎"
      ],
      "play": [
        ".*.",
        "*.*",
        "♪"
      ],
      "stretch": [
        "\\|/",
        "---",
        "♪"
      ],
      "hydrate": [
        "(°)",
        "(o)",
        "+"
      ]
    }
  },
  "bug_XL": {
    "motion": "air",
    "eat": [
      [
        "  *.*  ",
        " ( ° ) ",
        "  \\|/  "
      ],
      [
        "  .*.  ",
        "  (°)  ",
        "   |   "
      ],
      [
        "  ♥︎   ",
        "  *.*  ",
        "   |   "
      ]
    ],
    "play": [
      [
        "  .-.  ",
        " ( * ) ",
        "  |_|  "
      ],
      [
        " *.-.* ",
        " ( + ) ",
        "  |_|  "
      ],
      [
        "  + *  ",
        " ( * ) ",
        "  |_|  "
      ]
    ],
    "stretch": {
      "left": [
        "\\| ",
        " * ",
        "   "
      ],
      "right": [
        " |/",
        " * ",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  * °  ",
        "  (o)  ",
        "   ~   "
      ],
      [
        "  ° *  ",
        "  (~)  ",
        "  ~ ~  "
      ],
      [
        "  + *  ",
        "   °   ",
        "   ~   "
      ]
    ],
    "chibi": {
      "eat": [
        "*.*",
        "sip",
        "♥︎"
      ],
      "play": [
        "(*)",
        "(+)",
        "*"
      ],
      "stretch": [
        "\\|/",
        "***",
        "♥︎"
      ],
      "hydrate": [
        "*°",
        "(o)",
        "+"
      ]
    }
  },
  "bird_M": {
    "motion": "air",
    "eat": [
      [
        "  ~o~  ",
        " .o.o. ",
        "\\_____/"
      ],
      [
        "   o~  ",
        "  .o.  ",
        "\\_____/"
      ],
      [
        "  ♥︎   ",
        "       ",
        "\\_____/"
      ]
    ],
    "play": [
      [
        "  ♪ ♫  ",
        "   ♪   ",
        "       "
      ],
      [
        "   ♫   ",
        "  ♪ ♫  ",
        "       "
      ],
      [
        " * ♪ * ",
        "  ♫ ♪  ",
        "       "
      ]
    ],
    "stretch": {
      "left": [
        "\\  ",
        " / ",
        "   "
      ],
      "right": [
        "  /",
        " \\ ",
        "   "
      ],
      "finish": [
        " ♪ ♫ ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        " ~~~~~ ",
        " \\___/ "
      ],
      [
        "  ° .  ",
        " (~~~) ",
        " \\___/ "
      ],
      [
        "  * +  ",
        " ~~~~~ ",
        " \\___/ "
      ]
    ],
    "chibi": {
      "eat": [
        ".o.",
        "pek",
        "♥︎"
      ],
      "play": [
        "♪♫",
        "♫♪",
        "*"
      ],
      "stretch": [
        "\\ /",
        "/ \\",
        "♪"
      ],
      "hydrate": [
        "°.",
        "~~",
        "+"
      ]
    }
  },
  "bird_L": {
    "motion": "air",
    "eat": [
      [
        "  .o.  ",
        " (o.o) ",
        "  \\_/  "
      ],
      [
        "   .   ",
        "  (o)  ",
        "  \\_/  "
      ],
      [
        "  ♥︎   ",
        "       ",
        "  \\_/  "
      ]
    ],
    "play": [
      [
        "  /^\\  ",
        " (:::) ",
        "  \\_/  "
      ],
      [
        "  *^*  ",
        " (:::) ",
        "  \\_/  "
      ],
      [
        " * /^\\ ",
        "  \\_/  ",
        "   *   "
      ]
    ],
    "stretch": {
      "left": [
        "\\| ",
        " / ",
        "   "
      ],
      "right": [
        " |/",
        " \\ ",
        "   "
      ],
      "finish": [
        " * ♪ ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  | °  ",
        "  | o  ",
        " \\___/ "
      ],
      [
        "  | .  ",
        " ~~~~~ ",
        " \\___/ "
      ],
      [
        "  * +  ",
        " ~~~~~ ",
        " \\___/ "
      ]
    ],
    "chibi": {
      "eat": [
        "(o)",
        "nom",
        "♥︎"
      ],
      "play": [
        "/^\\",
        "*^*",
        "*"
      ],
      "stretch": [
        "\\|/",
        "/ \\",
        "♪"
      ],
      "hydrate": [
        "|°",
        "~~",
        "+"
      ]
    }
  },
  "bird_XL": {
    "motion": "air",
    "eat": [
      [
        "  .-.  ",
        " (===) ",
        "  \\_/  "
      ],
      [
        "  .-.  ",
        "  (=)  ",
        "  \\_/  "
      ],
      [
        "  ♥︎   ",
        "       ",
        "  \\_/  "
      ]
    ],
    "play": [
      [
        "  (o)  ",
        "   |   ",
        "  -+-  "
      ],
      [
        " *(o)* ",
        "   |   ",
        "  -+-  "
      ],
      [
        "  + *  ",
        "  (o)  ",
        "   |   "
      ]
    ],
    "stretch": {
      "left": [
        "<==",
        " / ",
        "   "
      ],
      "right": [
        "==>",
        " \\ ",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        " [~~~] ",
        " |___| "
      ],
      [
        "  . °  ",
        " [~~~] ",
        " |___| "
      ],
      [
        "  * +  ",
        " [~~~] ",
        " |___| "
      ]
    ],
    "chibi": {
      "eat": [
        "(=)",
        "pek",
        "♥︎"
      ],
      "play": [
        "(o)",
        "-+-",
        "*"
      ],
      "stretch": [
        "<=>",
        "/ \\",
        "♥︎"
      ],
      "hydrate": [
        "°.",
        "[~]",
        "+"
      ]
    }
  },
  "rodent_M": {
    "motion": "land",
    "eat": [
      [
        "  /\\   ",
        " (::)  ",
        "  \\/   "
      ],
      [
        "  /\\   ",
        "  (:)  ",
        "  \\/   "
      ],
      [
        "  ♥︎   ",
        "   .   ",
        "       "
      ]
    ],
    "play": [
      [
        " .---. ",
        "( (+) )",
        " '---' "
      ],
      [
        " .---. ",
        "( (x) )",
        " '---' "
      ],
      [
        " *.-.* ",
        "( (+) )",
        " '---' "
      ]
    ],
    "stretch": {
      "left": [
        "\\  ",
        " _ ",
        "   "
      ],
      "right": [
        "  /",
        " _ ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  |_|  ",
        "   |   ",
        "   °   "
      ],
      [
        "  |_|  ",
        "   |   ",
        "  ° o  "
      ],
      [
        " *|_|* ",
        "   |   ",
        "   +   "
      ]
    ],
    "chibi": {
      "eat": [
        "(:)",
        "nom",
        "♥︎"
      ],
      "play": [
        "(+)",
        "(x)",
        "*"
      ],
      "stretch": [
        "\\|/",
        "___",
        "♥︎"
      ],
      "hydrate": [
        "|_|",
        "°o",
        "+"
      ]
    }
  },
  "rodent_L": {
    "motion": "land",
    "eat": [
      [
        "  .=.  ",
        " (   ) ",
        "  \\_/  "
      ],
      [
        "  .=.  ",
        "  ( )  ",
        "  \\_/  "
      ],
      [
        "  ♥︎   ",
        "       ",
        "       "
      ]
    ],
    "play": [
      [
        "  o  o ",
        "   ()  ",
        "       "
      ],
      [
        "   o   ",
        "  o  o ",
        "       "
      ],
      [
        " * o * ",
        "   ()  ",
        "       "
      ]
    ],
    "stretch": {
      "left": [
        " / ",
        " ~ ",
        "   "
      ],
      "right": [
        " \\ ",
        " ~ ",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        "  ~o~  ",
        " ~~~~~ "
      ],
      [
        "  . °  ",
        " ~~~~~ ",
        "  ~ ~  "
      ],
      [
        "  * +  ",
        " ~~~~~ ",
        "   °   "
      ]
    ],
    "chibi": {
      "eat": [
        ".=.",
        "crn",
        "♥︎"
      ],
      "play": [
        "o o",
        "o()",
        "*"
      ],
      "stretch": [
        "/ \\",
        "~~~",
        "♥︎"
      ],
      "hydrate": [
        "°~",
        "~~~",
        "+"
      ]
    }
  },
  "rodent_XL": {
    "motion": "land",
    "eat": [
      [
        "  \\|/  ",
        "  \\ /  ",
        "   V   "
      ],
      [
        "  \\|/  ",
        "   V   ",
        "       "
      ],
      [
        "  ♥︎   ",
        "  \\|/  ",
        "       "
      ]
    ],
    "play": [
      [
        "  ,*,  ",
        " (* *) ",
        "   |   "
      ],
      [
        " * ,*, ",
        "  (*)  ",
        "   |   "
      ],
      [
        "  + *  ",
        "  ,*,  ",
        "   |   "
      ]
    ],
    "stretch": {
      "left": [
        "\\  ",
        " ^ ",
        "   "
      ],
      "right": [
        "  /",
        " ^ ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        " |~~~| ",
        " \\___/ "
      ],
      [
        "  ° .  ",
        " |~~~| ",
        " \\___/ "
      ],
      [
        "  * +  ",
        " |~~~| ",
        " \\___/ "
      ]
    ],
    "chibi": {
      "eat": [
        "\\|/",
        "nom",
        "♥︎"
      ],
      "play": [
        ",*,",
        "hop",
        "*"
      ],
      "stretch": [
        "\\|/",
        "^^^",
        "♥︎"
      ],
      "hydrate": [
        "°.",
        "|~|",
        "+"
      ]
    }
  },
  "marine_M": {
    "motion": "water",
    "eat": [
      [
        "  .:.  ",
        "  :.:  ",
        "   ~   "
      ],
      [
        "   :.  ",
        "  .:   ",
        "   ~   "
      ],
      [
        "  ♥︎   ",
        "   °   ",
        "       "
      ]
    ],
    "play": [
      [
        "  (o)  ",
        "  * *  ",
        "   ~   "
      ],
      [
        " *(O)* ",
        "   *   ",
        "  ~ ~  "
      ],
      [
        "  + *  ",
        "  (o)  ",
        "   °   "
      ]
    ],
    "stretch": {
      "left": [
        "~  ",
        " ( ",
        "   "
      ],
      "right": [
        "  ~",
        " ) ",
        "   "
      ],
      "finish": [
        " ° * ",
        "  ~  "
      ]
    },
    "hydrate": [
      [
        "  ° o  ",
        " . ~ . ",
        "  o °  "
      ],
      [
        "  o O  ",
        " ~ . ~ ",
        "  ° o  "
      ],
      [
        "  * +  ",
        "  ° o  ",
        "  ~ ~  "
      ]
    ],
    "chibi": {
      "eat": [
        ".:.",
        ".:",
        "♥︎"
      ],
      "play": [
        "(o)",
        "*O*",
        "*"
      ],
      "stretch": [
        "~(~",
        "~~~",
        "°"
      ],
      "hydrate": [
        "°o",
        "oO",
        "+"
      ]
    }
  },
  "marine_L": {
    "motion": "water",
    "eat": [
      [
        " .:. . ",
        "  .:.  ",
        "   ~   "
      ],
      [
        "  .:.  ",
        "   .   ",
        "  ~ ~  "
      ],
      [
        "  ♥︎   ",
        "   ~   ",
        "       "
      ]
    ],
    "play": [
      [
        "  .~.  ",
        " ( ~ ) ",
        "  '~'  "
      ],
      [
        " ~ .~. ",
        " (~~~) ",
        "  '~'  "
      ],
      [
        " *.~.* ",
        "  ~~~  ",
        "   °   "
      ]
    ],
    "stretch": {
      "left": [
        "<~ ",
        " ~ ",
        "   "
      ],
      "right": [
        " ~> ",
        " ~ ",
        "   "
      ],
      "finish": [
        " ~ * ",
        "  °  "
      ]
    },
    "hydrate": [
      [
        " ~ ~ ~ ",
        "  ° o  ",
        " ~~~~~ "
      ],
      [
        "  ~ ~  ",
        "  o O  ",
        " ~~~~~ "
      ],
      [
        "  * +  ",
        " ~ ~ ~ ",
        "  ° o  "
      ]
    ],
    "chibi": {
      "eat": [
        ".:.",
        "glp",
        "♥︎"
      ],
      "play": [
        ".~.",
        "~~~",
        "*"
      ],
      "stretch": [
        "<~>",
        "~~~",
        "°"
      ],
      "hydrate": [
        "~°",
        "oO",
        "+"
      ]
    }
  },
  "marine_XL": {
    "motion": "water",
    "eat": [
      [
        " .:::. ",
        "  .:.  ",
        "   ~   "
      ],
      [
        "  .:.  ",
        "   :   ",
        "  ~ ~  "
      ],
      [
        "  ♥︎   ",
        "   °   ",
        "       "
      ]
    ],
    "play": [
      [
        "  \\|/  ",
        "  o|o  ",
        " ~~~~~ "
      ],
      [
        " *\\|/* ",
        " o | o ",
        " ~~~~~ "
      ],
      [
        "  ° O  ",
        "  ~|~  ",
        " ~~~~~ "
      ]
    ],
    "stretch": {
      "left": [
        "~< ",
        " ~ ",
        "   "
      ],
      "right": [
        " >~",
        " ~ ",
        "   "
      ],
      "finish": [
        " ° O ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  °|°  ",
        "  o|o  ",
        " ~~~~~ "
      ],
      [
        " ° o ° ",
        "  \\|/  ",
        " ~~~~~ "
      ],
      [
        "  * +  ",
        "  ° o  ",
        " ~~~~~ "
      ]
    ],
    "chibi": {
      "eat": [
        ":::",
        "glp",
        "♥︎"
      ],
      "play": [
        "\\|/",
        "o|o",
        "*"
      ],
      "stretch": [
        "~<>",
        "~~~",
        "♥︎"
      ],
      "hydrate": [
        "°|°",
        "oO",
        "+"
      ]
    }
  },
  "woodland_M": {
    "motion": "land",
    "eat": [
      [
        "   |   ",
        " .---. ",
        " '---' "
      ],
      [
        "   |   ",
        "  .-.  ",
        "  '-'  "
      ],
      [
        "  ♥︎   ",
        "   |   ",
        "       "
      ]
    ],
    "play": [
      [
        "  /|\\  ",
        "  \\|/  ",
        "   ~   "
      ],
      [
        "  \\|/  ",
        "  /|\\  ",
        "  ~ ~  "
      ],
      [
        " */|\\* ",
        "  \\|/  ",
        "   *   "
      ]
    ],
    "stretch": {
      "left": [
        "\\  ",
        " * ",
        "   "
      ],
      "right": [
        "  /",
        " * ",
        "   "
      ],
      "finish": [
        " + * ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        "  \\o/  ",
        "  \\_/  "
      ],
      [
        "  . °  ",
        "  (~)  ",
        "  \\_/  "
      ],
      [
        "  * +  ",
        "   °   ",
        "  \\_/  "
      ]
    ],
    "chibi": {
      "eat": [
        "(o)",
        "nom",
        "♥︎"
      ],
      "play": [
        "/|\\",
        "\\|/",
        "*"
      ],
      "stretch": [
        "\\|/",
        "***",
        "♥︎"
      ],
      "hydrate": [
        "°.",
        "\\_/",
        "+"
      ]
    }
  },
  "woodland_L": {
    "motion": "land",
    "eat": [
      [
        "  o°o  ",
        " (ooo) ",
        "  \\_/  "
      ],
      [
        "   °   ",
        "  (oo) ",
        "  \\_/  "
      ],
      [
        "  ♥︎   ",
        "       ",
        "  \\_/  "
      ]
    ],
    "play": [
      [
        "  .~~. ",
        " ( ~~ )",
        "  '~~' "
      ],
      [
        "  ~~   ",
        " ( ~~ )",
        "   ~~  "
      ],
      [
        " *.~~.*",
        " ( ~~ )",
        "   *   "
      ]
    ],
    "stretch": {
      "left": [
        " / ",
        " _ ",
        "   "
      ],
      "right": [
        " \\ ",
        " _ ",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "   °   ",
        " ~~~~~ ",
        "  ~ ~  "
      ],
      [
        "  ° o  ",
        " ~~~~~ ",
        " ~~~~~ "
      ],
      [
        "  * +  ",
        " ~~~~~ ",
        "   °   "
      ]
    ],
    "chibi": {
      "eat": [
        "o°o",
        "nom",
        "♥︎"
      ],
      "play": [
        ".~~",
        "hop",
        "*"
      ],
      "stretch": [
        "/ \\",
        "___",
        "♥︎"
      ],
      "hydrate": [
        "°~",
        "~~~",
        "+"
      ]
    }
  },
  "woodland_XL": {
    "motion": "land",
    "eat": [
      [
        "  ,*,  ",
        " (* *) ",
        "   |   "
      ],
      [
        "   *   ",
        "  (*)  ",
        "   |   "
      ],
      [
        "  ♥︎   ",
        "   |   ",
        "       "
      ]
    ],
    "play": [
      [
        "  \\|/  ",
        "  * *  ",
        "   +   "
      ],
      [
        " *\\|/* ",
        "  + +  ",
        "   *   "
      ],
      [
        "  + *  ",
        "  \\|/  ",
        "   *   "
      ]
    ],
    "stretch": {
      "left": [
        "\\| ",
        " + ",
        "   "
      ],
      "right": [
        " |/",
        " + ",
        "   "
      ],
      "finish": [
        " * + ",
        "  ♥︎ "
      ]
    },
    "hydrate": [
      [
        "  ° .  ",
        " ~~~~~ ",
        " (~~~) "
      ],
      [
        "  . °  ",
        " (~~~) ",
        " ~~~~~ "
      ],
      [
        "  * +  ",
        "  ~~~  ",
        "   °   "
      ]
    ],
    "chibi": {
      "eat": [
        ",*,",
        "nom",
        "♥︎"
      ],
      "play": [
        "\\|/",
        "*+*",
        "*"
      ],
      "stretch": [
        "\\|/",
        "+++",
        "♥︎"
      ],
      "hydrate": [
        "°.",
        "~~~",
        "+"
      ]
    }
  }
};

const TIER_MIN_H = {
  chibi: 3,
  M: 7,
  L: 10,
  XL: 12
};

function buildLockedStateMap(spec, cfg, isFull) {
  const tierKey = isFull ? cfg.size : 'chibi';
  const minH = TIER_MIN_H[tierKey] || 7;
  const rawSet = [
    spec.idle[0], spec.idle[1] || spec.idle[0],
    spec.happy[0], spec.happy[1] || spec.happy[0],
    spec.sleepy[0], spec.sleepy[1] || spec.sleepy[0]
  ];

  const sharedIndent = Math.min(
    ...rawSet.flatMap(f => normalizeAccents(f).split('\n').filter(l => l.trim().length > 0).map(l => l.match(/^ */)[0].length))
  );
  const trimmedAll = rawSet.map(f => trimBlankMargins(f, sharedIndent));
  const maxArtW = trimmedAll.reduce((m, ls) => Math.max(m, ...ls.map(l => toCells(l).length)), 0);
  const maxArtH = trimmedAll.reduce((m, ls) => Math.max(m, ls.length), 0);

  // Symmetric margins so buddy is ALWAYS dead-center in idle AND never overflows 56-col showcase
  const padSide = isFull
    ? Math.max(3, Math.min(8, Math.floor((54 - maxArtW) / 2)))
    : 2;
  const W = isFull ? Math.min(54, maxArtW + padSide * 2) : (maxArtW + 4);
  // NEVER clip raw art height! Always guarantee at least 1 row of headroom in fullArt for hops & stretches
  const H = Math.max(minH, maxArtH + (isFull ? 1 : 0));
  const baseOpts = { forcedIndent: sharedIndent, forcedArtW: maxArtW };

  const idleA   = lockGrid(spec.idle[0], W, H, baseOpts);
  const idleB   = lockGrid(spec.idle[1] || spec.idle[0], W, H, baseOpts);
  const happyA  = lockGrid(spec.happy[0], W, H, baseOpts);
  const happyB  = lockGrid(spec.happy[1] || spec.happy[0], W, H, baseOpts);
  const sleepA  = lockGrid(spec.sleepy[0], W, H, baseOpts);
  const sleepB  = lockGrid(spec.sleepy[1] || spec.sleepy[0], W, H, baseOpts);

  const act = PET_ACTIONS[cfg.id] || PET_ACTIONS.cat_M;

  if (!isFull) {
    const tags = act.chibi;
    return {
      idle:      [idleA, idleB],
      focus:     [stampInBox(idleA, '>>', 0), stampInBox(idleB, '..', 0)],
      sleepy:    [sleepA, sleepB],
      celebrate: [stampInBox(happyA, '*', 0), stampInBox(happyB, '+*', 0)],
      pet:       [stampInBox(happyA, HEART_TEXT, 0), stampInBox(happyB, HEART_TEXT + HEART_TEXT, 0)],
      eat:       [stampInBox(idleA, tags.eat[0], 1), stampInBox(happyA, tags.eat[1], 1), stampInBox(happyB, tags.eat[2], 0)],
      play:      [stampInBox(happyA, tags.play[0], 0), stampInBox(happyB, tags.play[1], 1), stampInBox(happyA, tags.play[2], 0)],
      stretch:   [stampInBox(happyA, tags.stretch[0], 0), stampInBox(sleepA, tags.stretch[1], 0), stampInBox(happyB, tags.stretch[2], 0)],
      hydrate:   [stampInBox(idleA, tags.hydrate[0], 1), stampInBox(happyA, tags.hydrate[1], 0), stampInBox(happyB, tags.hydrate[2], 0)],
      drag:      [stampInBox(idleA, '!', 0), stampInBox(idleB, '!!', 0)],
      sync:      [stampInBox(idleA, '~', 0), stampInBox(happyA, 'ok', 0)]
    };
  }

  const trail = MOTION_TRAILS[act.motion] || MOTION_TRAILS.land;
  const hopOpts = { ...baseOpts, offsetY: -1, motionTrail: trail };
  const hopA = lockGrid(spec.happy[0], W, H, hopOpts);
  const hopB = lockGrid(spec.happy[1] || spec.happy[0], W, H, hopOpts);
  const leanRight = lockGrid(spec.happy[0], W, H, { ...baseOpts, offsetX: 1 });
  const swayRight = lockGrid(spec.sleepy[0], W, H, { ...baseOpts, offsetX: 1 });
  const riseTall  = lockGrid(spec.happy[0], W, H, { ...baseOpts, offsetY: -1 });

  // 1. EAT (Treat): alert -> lean in & munch -> blissful heart as treat shrinks
  const eatFrames = [
    stampProp(idleA,     act.eat[0], 'right', 'bottom'),
    stampProp(leanRight, act.eat[1], 'right', 'bottom'),
    stampProp(happyB,    act.eat[2], 'right', 'bottom')
  ];

  // 2. PLAY: species-matched hop + animated toy orbiting top -> mid -> top
  const playFrames = [
    stampProp(hopA,   act.play[0], 'right', 'top'),
    stampProp(happyB, act.play[1], 'right', 'mid'),
    stampProp(hopB,   act.play[2], 'right', 'top')
  ];

  // 3. STRETCH: clean tall rise + bilateral stretch arcs -> blissful exhale sway -> refreshed settle
  const stretch0 = stampProp(stampProp(riseTall, act.stretch.left, 'left', 'top'), act.stretch.right, 'right', 'top');
  const stretch1 = stampProp(stampProp(swayRight, [' ~ ', '   '], 'left', 'mid'), [' ~ ', '   '], 'right', 'mid');
  const stretch2 = stampProp(happyB, act.stretch.finish, 'right', 'top');
  const stretchFrames = [stretch0, stretch1, stretch2];

  // 4. HYDRATE: pour/droplets -> sip/ripples -> refreshed sparkle
  const hydrateFrames = [
    stampProp(idleA,  act.hydrate[0], 'right', 'bottom'),
    stampProp(idleB,  act.hydrate[1], 'right', 'bottom'),
    stampProp(happyA, act.hydrate[2], 'right', 'bottom')
  ];

  return {
    idle:      [idleA, idleB],
    focus:     [stampInBox(idleA, '>>', 0), stampInBox(idleB, '..', 0)],
    sleepy:    [sleepA, sleepB],
    celebrate: [stampInBox(hopA, '* +', 0), stampInBox(happyB, '+ *', 0)],
    pet:       [stampInBox(happyA, HEART_TEXT, 0), stampInBox(happyB, HEART_TEXT + ' ' + HEART_TEXT, 0)],
    eat:       eatFrames,
    play:      playFrames,
    stretch:   stretchFrames,
    hydrate:   hydrateFrames,
    drag:      [stampInBox(idleA, '!', 0), stampInBox(idleB, '!!', 0)],
    sync:      [stampInBox(idleA, '~', 0), stampInBox(happyA, 'ok', 0)]
  };
}

function makeBuddy(cfg) {
  const chibiFrames = buildLockedStateMap(cfg.chibi, cfg, false);
  const fullFrames = buildLockedStateMap(cfg.fullArt, cfg, true);
  return {
    id: cfg.id,
    type: cfg.type,
    typeLabel: cfg.typeLabel,
    size: cfg.size,
    name: cfg.name,
    tagline: cfg.tagline,
    cost: cfg.cost,
    pill: cfg.pill,
    chibi: chibiFrames,
    fullArt: fullFrames,
    frames: chibiFrames
  };
}

window.BUDDY_CATALOG = [
  makeBuddy({
    "id": "cat_M",
    "type": "cat",
    "typeLabel": "Cat",
    "size": "M",
    "name": "Kitten",
    "tagline": "Classic cozy desk kitten",
    "cost": 0,
    "pill": [
      "(=^.^=)",
      "(=o.o=)",
      "(=-.-=)"
    ],
    "chibi": {
      "idle": [
        " /\\_/\\  \n( o.o ) \n > ^ <  ",
        " /\\_/\\  \n( -.- ) \n > ^ < ~"
      ],
      "happy": [
        " /\\_/\\  \n( ^.^ ) \n > ^ <  ",
        " /\\_/\\  \n( ^w^ ) \n > ^ < ~"
      ],
      "sleepy": [
        " /\\_/\\ z\n( -.- ) \n > ^ <  ",
        " /\\_/\\ Z\n( -.- ) \n > ^ <  "
      ]
    },
    "fullArt": {
      "idle": [
        "       /\\___/\\        \n      / o   o \\       \n     ( == w == )   _  \n      \\       /   ( \\ \n      /  | |  \\   ) ) \n     |   | |   |_/ /  \n    (__/     \\____/   ",
        "       /\\___/\\        \n      / -   - \\       \n     ( == w == )  _   \n      \\       /  ( \\  \n      /  | |  \\   ) ) \n     |   | |   |_/ /  \n    (__/     \\____/   "
      ],
      "happy": [
        "       /\\___/\\        \n      / ^   ^ \\       \n     ( == w == )   _  \n      \\       /   ( \\ \n      /  | |  \\   ) ) \n     |   | |   |_/ /  \n    (__/     \\____/   ",
        "       /\\___/\\        \n      / ^   ^ \\       \n     ( == w == )  _   \n      \\       /  ( \\  \n      /  | |  \\   ) ) \n     |   | |   |_/ /  \n    (__/     \\____/   "
      ],
      "sleepy": [
        "                      \n                      \n       /\\___/\\    z   \n      / -   - \\       \n     ( == _ == )      \n    .'         '-.    \n   (______________)~  ",
        "                      \n                  Z   \n       /\\___/\\   z    \n      / -   - \\       \n     ( == _ == )      \n    .'         '-.    \n   (______________)~  "
      ]
    }
  }),
  makeBuddy({
    "id": "cat_L",
    "type": "cat",
    "typeLabel": "Cat",
    "size": "L",
    "name": "Tabby Cat",
    "tagline": "Striped seated cat with curled tail",
    "cost": 120,
    "pill": [
      "(=^.^=)~",
      "(=o.o=)~"
    ],
    "chibi": {
      "idle": [
        "  /\\_/\\   \n (=o.o=)  \n (  \"  ) ~\n  \"   \"   ",
        "  /\\_/\\   \n (=-.-=)  \n (  \"  )~ \n  \"   \"   "
      ],
      "happy": [
        "  /\\_/\\   \n (=^w^=)  \n (  \"  ) ~\n  \"   \"   ",
        "  /\\_/\\   \n (=^.^=)  \n (  \"  )~ \n  \"   \"   "
      ],
      "sleepy": [
        "  /\\_/\\  z\n (=-.-=)  \n (_____)~ ",
        "  /\\_/\\ zZ\n (=-.-=)  \n (_____)~ "
      ]
    },
    "fullArt": {
      "idle": [
        "            /\\_____/\\               \n           /  o   o  \\              \n          ( ==  w  == )             \n           \\         /      _       \n           /  =   =  \\     ( \\      \n          |   =   =   |     ) )     \n          |  |     |  |    / /      \n          |  |     |  |___/ /       \n         (__/       \\______/        ",
        "            /\\_____/\\               \n           /  -   -  \\              \n          ( ==  w  == )      _      \n           \\         /      / )     \n           /  =   =  \\     ( (      \n          |   =   =   |     \\ \\     \n          |  |     |  |____/ /      \n          |  |     |  |_____/       \n         (__/       \\__)            "
      ],
      "happy": [
        "            /\\_____/\\               \n           /  ^   ^  \\              \n          ( ==  w  == )      _      \n           \\         /      / )     \n           /  =   =  \\     ( (      \n          |   =   =   |     \\ \\     \n          |  |     |  |____/ /      \n          |  |     |  |_____/       \n         (__/       \\__)            ",
        "            /\\_____/\\               \n           /  ^   ^  \\              \n          ( ==  o  == )     _       \n           \\         /     ( \\      \n           /  =   =  \\      ) )     \n          |   =   =   |    / /      \n          |  |     |  |   / /       \n          |  |     |  |__/ /        \n         (__/       \\_____/         "
      ],
      "sleepy": [
        "            /\\_____/\\         z     \n           /  -   -  \\       z      \n          ( ==  .  == )             \n         .-'  =   =  '-.            \n        /   =       =   \\____       \n       (   .---. .---.   )   '-.    \n        '-(_____|_____)-'------'    ",
        "            /\\_____/\\        zZ     \n           /  -   -  \\       z      \n          ( ==  .  == )             \n         .-'  =   =  '-.            \n        /   =       =   \\____       \n       (   .---. .---.   )   '-.    \n        '-(_____|_____)-'------'    "
      ]
    }
  }),
  makeBuddy({
    "id": "cat_XL",
    "type": "cat",
    "typeLabel": "Cat",
    "size": "XL",
    "name": "Maine Coon",
    "tagline": "Tufted ears, fluffy ruff & plume tail",
    "cost": 160,
    "pill": [
      "^(=^.^=)^",
      "^(=o.o=)^"
    ],
    "chibi": {
      "idle": [
        " ^/\\_/\\^  \n(= o.o =) \n (  \"  )~~",
        " ^/\\_/\\^  \n(= -.- =) \n (  \"  ) ~"
      ],
      "happy": [
        " ^/\\_/\\^  \n(= ^w^ =) \n (  \"  )~~",
        " ^/\\_/\\^  \n(= ^.^ =) \n (  \"  ) ~"
      ],
      "sleepy": [
        " ^/\\_/\\^ z\n(= -.- =) \n (_____)~~",
        " ^/\\_/\\^ Z\n(= -.- =) \n (_____)~~"
      ]
    },
    "fullArt": {
      "idle": [
        "            ^/\\     /\\^                  \n           /   \\___/   \\                 \n          |   o     o   |                \n        ==(      w      )==              \n         /\\   '-----'   /\\               \n        /  \\   :::::   /  \\      .---.   \n       |  ::\\   :::   /::  |    / ::: \\  \n       |  :::|       |:::  |   | ::::: | \n       |   | |       | |   |    \\ :::: / \n       |   | |       | |   |____/ ::: /  \n      (___/   \\_____/   \\___________.'   ",
        "            ^/\\     /\\^                  \n           /   \\___/   \\                 \n          |   -     -   |                \n        ==(      w      )==       .---.  \n         /\\   '-----'   /\\       / ::: \\ \n        /  \\   :::::   /  \\     | ::::: |\n       |  ::\\   :::   /::  |     \\ :::: /\n       |  :::|       |:::  |_____/ ::: / \n       |   | |       | |   |_________.'  \n       |   | |       | |   |             \n      (___/   \\_____/   \\___)            "
      ],
      "happy": [
        "            ^/\\     /\\^                  \n           /   \\___/   \\                 \n          |   ^     ^   |                \n        ==(      w      )==      .---.   \n         /\\   '-----'   /\\      / ::: \\  \n        /  \\   :::::   /  \\    | ::::: | \n       |  ::\\   :::   /::  |    \\ :::: / \n       |  :::|       |:::  |____/ ::: /  \n       |   | |       | |   |________.'   \n       |   | |       | |   |             \n      (___/   \\_____/   \\___)            ",
        "            ^/\\     /\\^                  \n           /   \\___/   \\                 \n          |   ^     ^   |                \n        ==(      o      )==       .---.  \n         /\\   '-----'   /\\       / ::: \\ \n        /  \\   :::::   /  \\     | ::::: |\n       |  ::\\   :::   /::  |     \\ :::: /\n       |  :::|       |:::  |_____/ ::: / \n       |   | |       | |   |_________.'  \n       |   | |       | |   |             \n      (___/   \\_____/   \\___)            "
      ],
      "sleepy": [
        "            ^/\\     /\\^            z     \n           /   \\___/   \\          z      \n          |   -     -   |                \n        ==(      .      )==              \n        .-'\\   :::::   /'-.              \n       /  ::'-._____.-'::  \\_____        \n      (   .----.   .----.   )::::'-.     \n       '-(______) (______)-'-------'     ",
        "            ^/\\     /\\^           zZ     \n           /   \\___/   \\          z      \n          |   -     -   |                \n        ==(      .      )==              \n        .-'\\   :::::   /'-.              \n       /  ::'-._____.-'::  \\_____        \n      (   .----.   .----.   )::::'-.     \n       '-(______) (______)-'-------'     "
      ]
    }
  }),
  makeBuddy({
    "id": "fish_M",
    "type": "fish",
    "typeLabel": "Fish",
    "size": "M",
    "name": "Tiny Fish",
    "tagline": "Just a little guy swimming by",
    "cost": 80,
    "pill": [
      "><((°>",
      "><((o>"
    ],
    "chibi": {
      "idle": [
        "     o \n><((°> \n ~ ~ ~ ",
        "   o   \n ><((°>\n ~ ~ ~ "
      ],
      "happy": [
        "  * o  \n><((^> \n ~~~~~ ",
        " * o * \n ><((^>\n ~~~~~ "
      ],
      "sleepy": [
        "     z \n><((-> \n ~ ~ ~ ",
        "    zZ \n><((-> \n ~ ~ ~ "
      ]
    },
    "fullArt": {
      "idle": [
        "                           o      \n                         O        \n            .---.         o       \n     |\\   .'     '-.              \n     | \\ /    /   o '.            \n     |  V    |        >           \n     | / \\    \\   __.'            \n     |/   '-.____.'               ",
        "                           -      \n                         o        \n            .---.         o       \n     |\\   .'     '-.              \n     | \\ /    /   o '.            \n     |  V    |        >           \n     | / \\    \\   __.'            \n     |/   '-.____.'               "
      ],
      "happy": [
        "                           o      \n                         O        \n            .---.         o       \n     |\\   .'     '-.              \n     | \\ /    /   ^ '.            \n     |  V    |       :>           \n     | / \\    \\   __.'            \n     |/   '-.____.'               ",
        "                           o      \n                         o        \n            .---.         o       \n     |\\   .'     '-.              \n     | \\ /    /   ^ '.            \n     |  V    |       :>           \n     | / \\    \\   __.'            \n     |/   '-.____.'               "
      ],
      "sleepy": [
        "                          z       \n                        z         \n            .---.                 \n     |\\   .'     '-.              \n     | \\ /    /   - '.            \n     |  V    |        >           \n     | / \\    \\   __.'            \n     |/   '-.____.'               ",
        "                         zZ       \n                        z         \n            .---.                 \n     |\\   .'     '-.              \n     | \\ /    /   - '.            \n     |  V    |        >           \n     | / \\    \\   __.'            \n     |/   '-.____.'               "
      ]
    }
  }),
  makeBuddy({
    "id": "fish_L",
    "type": "fish",
    "typeLabel": "Fish",
    "size": "L",
    "name": "Koi Fish",
    "tagline": "Graceful speckled pond swimmer",
    "cost": 120,
    "pill": [
      "><((°>",
      "><((^>"
    ],
    "chibi": {
      "idle": [
        "   .---.   \n\\ / ::: \\  \n><  ::: o> \n/ \\ ::: /  \n   '---'   ",
        "   .---.  o\n\\ / ::: \\  \n><  ::: o> \n/ \\ ::: /  \n   '---'   "
      ],
      "happy": [
        "   .---.  *\n\\ / ::: \\  \n><  ::: ^> \n/ \\ ::: /  \n   '---'   ",
        "   .---.  ♥\n\\ / ::: \\  \n><  ::: ^> \n/ \\ ::: /  \n   '---'   "
      ],
      "sleepy": [
        "   .---.  z\n\\ / ::: \\  \n><  ::: -> \n/ \\ ::: /  \n   '---'   ",
        "   .---. zZ\n\\ / ::: \\  \n><  ::: -> \n/ \\ ::: /  \n   '---'   "
      ]
    },
    "fullArt": {
      "idle": [
        "                .-------.               \n             .-'   ::::  '-.       o    \n      \\    /   :::    :::  '-.   O     \n      |\\  /   :::      ::   o \\        \n      | ><    ::::      ::    _>~       \n      |/  \\   :::      ::    /          \n      /    \\   :::    :::  .'           \n            '-.   ::::  .-'             \n               '-------'                ",
        "                .-------.          o    \n             .-'   ::::  '-.      O     \n       \\   /   :::    :::  '-.         \n       |\\ /   :::      ::   o \\        \n       | ><   ::::      ::    _>~       \n       |/ \\   :::      ::    /          \n       /   \\   :::    :::  .'           \n            '-.   ::::  .-'             \n               '-------'                "
      ],
      "happy": [
        "                .-------.               \n             .-'   ::::  '-.       o    \n      \\    /   :::    :::  '-.   O      \n      |\\  /   :::      ::   ^ \\         \n      | ><    ::::      ::    _>~       \n      |/  \\   :::      ::    /          \n      /    \\   :::    :::  .'           \n            '-.   ::::  .-'             \n               '-------'                ",
        "                .-------.          o    \n             .-'   ::::  '-.      O     \n       \\   /   :::    :::  '-.          \n       |\\ /   :::      ::   ^ \\         \n       | ><   ::::      ::    _>~       \n       |/ \\   :::      ::    /          \n       /   \\   :::    :::  .'           \n            '-.   ::::  .-'             \n               '-------'                "
      ],
      "sleepy": [
        "                .-------.         z     \n             .-'   ::::  '-.     z      \n      \\    /   :::    :::  '-.         \n      |\\  /   :::      ::   - \\        \n      | ><    ::::      ::    _>        \n      |/  \\   :::      ::    /          \n      /    \\   :::    :::  .'           \n            '-.   ::::  .-'             ",
        "                .-------.        zZ     \n             .-'   ::::  '-.     z      \n      \\    /   :::    :::  '-.         \n      |\\  /   :::      ::   - \\        \n      | ><    ::::      ::    _>        \n      |/  \\   :::      ::    /          \n      /    \\   :::    :::  .'           \n            '-.   ::::  .-'             "
      ]
    }
  }),
  makeBuddy({
    "id": "fish_XL",
    "type": "fish",
    "typeLabel": "Fish",
    "size": "XL",
    "name": "Great Shark",
    "tagline": "Apex deep-focus chomper",
    "cost": 160,
    "pill": [
      "__^__(°)>",
      "__^__(^)>"
    ],
    "chibi": {
      "idle": [
        "     /|     \n  __/ |___  \n\\/      ° \\ \n/\\__===vvv/ ",
        "     /|   o \n  __/ |___  \n\\/      ° \\ \n/\\__===vvv/ "
      ],
      "happy": [
        "     /|     \n  __/ |___  \n\\/      ^ \\ \n/\\__===VVV/ ",
        "     /|   * \n  __/ |___  \n\\/      ^ \\ \n/\\__===vvv/ "
      ],
      "sleepy": [
        "     /|   z \n  __/ |___  \n\\/      - \\ \n/\\__===___/ ",
        "     /|  zZ \n  __/ |___  \n\\/      - \\ \n/\\__===___/ "
      ]
    },
    "fullArt": {
      "idle": [
        "                       /|                       \n                      / |                       \n                     /  |                       \n   |\\          _.---'   '---._                  \n   | \\     _.-'               '-._              \n   |  \\ .-'          )))       o  '-.           \n   |   )             )))             \\          \n   |  / '-._         )))       _.-'VVV\\         \n   | /      '-._          _.--'   \\^^^/         \n   |/           '--.   .-'         '--'         \n                    \\ /                         \n                     V                          ",
        "                       /|                       \n                      / |                       \n                     /  |                 o     \n    |\\         _.---'   '---._          O       \n    | \\    _.-'               '-._              \n    |  \\.-'          )))       o  '-.           \n    |   )            )))             \\          \n    |  /'-._         )))       _.-'vvv\\         \n    | /     '-._          _.--'   \\^^^/         \n    |/          '--.   .-'         '--'         \n                    \\ /                         \n                     V                          "
      ],
      "happy": [
        "                       /|                       \n                      / |                       \n                     /  |                       \n   |\\          _.---'   '---._                  \n   | \\     _.-'               '-._              \n   |  \\ .-'          )))       ^  '-.           \n   |   )             )))             \\          \n   |  / '-._         )))       _.-'VVV\\         \n   | /      '-._          _.--'   \\___/         \n   |/           '--.   .-'                      \n                    \\ /                         \n                     V                          ",
        "                       /|                       \n                      / |                       \n                     /  |                 o     \n    |\\         _.---'   '---._          O       \n    | \\    _.-'               '-._              \n    |  \\.-'          )))       ^  '-.           \n    |   )            )))             \\          \n    |  /'-._         )))       _.-'VVV\\         \n    | /     '-._          _.--'   \\___/         \n    |/          '--.   .-'                      \n                    \\ /                         \n                     V                          "
      ],
      "sleepy": [
        "                       /|                 z     \n                      / |               z       \n                     /  |                       \n   |\\          _.---'   '---._                  \n   | \\     _.-'               '-._              \n   |  \\ .-'          )))       -  '-.           \n   |   )             )))             \\          \n   |  / '-._         )))       _.-'___\\         \n   | /      '-._          _.--'                 \n   |/           '--.   .-'                      \n                    \\ /                         \n                     V                          ",
        "                       /|                zZ     \n                      / |               z       \n                     /  |                       \n   |\\          _.---'   '---._                  \n   | \\     _.-'               '-._              \n   |  \\ .-'          )))       -  '-.           \n   |   )             )))             \\          \n   |  / '-._         )))       _.-'___\\         \n   | /      '-._          _.--'                 \n   |/           '--.   .-'                      \n                    \\ /                         \n                     V                          "
      ]
    }
  }),
  makeBuddy({
    "id": "dog_M",
    "type": "dog",
    "typeLabel": "Dog",
    "size": "M",
    "name": "Puppy",
    "tagline": "Floppy ears & eager tail wags",
    "cost": 80,
    "pill": [
      "U^.^U",
      "Uo.oU"
    ],
    "chibi": {
      "idle": [
        "  /^ ^\\ \n / o o \\\n V\\ Y /V\n  / - \\~",
        "  /^ ^\\ \n / o o \\\n V\\ Y /V\n  / - \\ "
      ],
      "happy": [
        "  /^ ^\\ \n / ^ ^ \\\n V\\ U /V\n  / - \\~",
        "  /^ ^\\ \n / ^ ^ \\\n V\\ U /V\n ~/ - \\ "
      ],
      "sleepy": [
        "  /^ ^\\z\n / - - \\\n V\\ Y /V\n  /___\\ ",
        "  /^ ^\\Z\n / - - \\\n V\\ Y /V\n  /___\\ "
      ]
    },
    "fullArt": {
      "idle": [
        "       /^---^\\        \n      V o   o V       \n      |   U   |       \n       \\  w  /    /   \n       /     \\   /    \n      |  | |  |_/     \n     (__)   (__)      ",
        "       /^---^\\        \n      V -   - V       \n      |   U   |       \n       \\  w  /     \\  \n       /     \\    /   \n      |  | |  |__/    \n     (__)   (__)      "
      ],
      "happy": [
        "       /^---^\\        \n      V ^   ^ V       \n      |   U   |       \n       \\  w  /    /   \n       /     \\   /    \n      |  | |  |_/     \n     (__)   (__)      ",
        "       /^---^\\        \n      V ^   ^ V       \n      |   U   |       \n       \\  w  /     \\  \n       /     \\    /   \n      |  | |  |__/    \n     (__)   (__)      "
      ],
      "sleepy": [
        "                      \n                      \n       /^---^\\    z   \n      V -   - V       \n      |   _   |       \n    .'         '-.    \n   (__)_______(__)~   ",
        "                      \n                  Z   \n       /^---^\\   z    \n      V -   - V       \n      |   _   |       \n    .'         '-.    \n   (__)_______(__)~   "
      ]
    }
  }),
  makeBuddy({
    "id": "dog_L",
    "type": "dog",
    "typeLabel": "Dog",
    "size": "L",
    "name": "Husky",
    "tagline": "Pointy ears & curled snowy tail",
    "cost": 120,
    "pill": [
      "/^w^\\",
      "/o.o\\"
    ],
    "chibi": {
      "idle": [
        " /\\___/\\  \n/  o o  \\ \n( ==Y== )@\n |_| |_|  ",
        " /\\___/\\  \n/  - -  \\ \n( ==Y== )@\n |_| |_|  "
      ],
      "happy": [
        " /\\___/\\  \n/  ^ ^  \\ \n( ==U== )@\n |_| |_|  ",
        " /\\___/\\  \n/  ^ ^  \\ \n( ==O== )@\n |_| |_|  "
      ],
      "sleepy": [
        " /\\___/\\ z\n/  - -  \\ \n(_______) ",
        " /\\___/\\ Z\n/  - -  \\ \n(_______) "
      ]
    },
    "fullArt": {
      "idle": [
        "              /\\  /\\                 \n             /  \\/  \\                \n            /  o  o  \\               \n           (    \\/    )              \n            \\   __   /      .--.     \n            /        \\     / :: \\    \n           |   \\  /   |   | :::: |   \n           |   |  |   |    \\ :: /    \n           |___|  |___|____/ ::/     \n           (___)  (___)______.'      ",
        "              /\\  /\\                 \n             /  \\/  \\                \n            /  -  -  \\               \n           (    \\/    )       .--.   \n            \\   __   /       / :: \\  \n            /        \\      | :::: | \n           |   \\  /   |      \\ :: /  \n           |   |  |   |______/ ::/   \n           |___|  |___|________.'    \n           (___)  (___)              "
      ],
      "happy": [
        "              /\\  /\\                 \n             /  \\/  \\    awooo!      \n            /  ^  ^  \\               \n           (    \\/    )              \n            \\   ()   /      .--.     \n            /        \\     / :: \\    \n           |   \\  /   |   | :::: |   \n           |   |  |   |    \\ :: /    \n           |___|  |___|____/ ::/     \n           (___)  (___)______.'      ",
        "              /\\  /\\                 \n             /  \\/  \\                \n            /  ^  ^  \\               \n           (    \\/    )       .--.   \n            \\   UU   /       / :: \\  \n            /        \\      | :::: | \n           |   \\  /   |      \\ :: /  \n           |   |  |   |______/ ::/   \n           |___|  |___|________.'    \n           (___)  (___)              "
      ],
      "sleepy": [
        "              /\\  /\\           z     \n             /  \\/  \\         z      \n            /  -  -  \\               \n           (    \\/    )              \n          .-\\   __   /-.             \n         /  .---.  .---.\\____        \n        (  (____)  (____)::::'-.     \n         '---------------------'     ",
        "              /\\  /\\          zZ     \n             /  \\/  \\         z      \n            /  -  -  \\               \n           (    \\/    )              \n          .-\\   __   /-.             \n         /  .---.  .---.\\____        \n        (  (____)  (____)::::'-.     \n         '---------------------'     "
      ]
    }
  }),
  makeBuddy({
    "id": "dog_XL",
    "type": "dog",
    "typeLabel": "Dog",
    "size": "XL",
    "name": "Big Shepherd",
    "tagline": "Loyal standing focus guardian",
    "cost": 160,
    "pill": [
      "|/o.o\\|",
      "|/^.^\\|"
    ],
    "chibi": {
      "idle": [
        " /|\\_/|\\  \n( o   o ) \n \\__Y__/ ~",
        " /|\\_/|\\  \n( -   - ) \n \\__Y__/  "
      ],
      "happy": [
        " /|\\_/|\\  \n( ^   ^ ) \n \\__U__/ ~",
        " /|\\_/|\\  \n( ^   ^ ) \n \\__U__/  "
      ],
      "sleepy": [
        " /|\\_/|\\ z\n( -   - ) \n \\_____/  ",
        " /|\\_/|\\ Z\n( -   - ) \n \\_____/  "
      ]
    },
    "fullArt": {
      "idle": [
        "          /|  /|                           \n         / |_/ |                           \n        /  o    \\                          \n     .-'         \\                         \n    (___     ____/                         \n        \\   /   '---------.                \n         |  |              '-.             \n         |  |   :::::::::     \\            \n         |  |   ::::::::       \\           \n         |  |________          |\\          \n         |  |        |  |     |  \\         \n         |  |        |  |     |   \\        \n         |__|        |__|     |__| '-.     ",
        "          /|  /|                           \n         / |_/ |                           \n        /  -    \\                          \n     .-'         \\                         \n    (___     ____/                         \n        \\   /   '---------.                \n         |  |              '-.             \n         |  |   :::::::::     \\            \n         |  |   ::::::::       \\           \n         |  |________          |\\          \n         |  |        |  |     |  \\         \n         |  |        |  |     |   '-.      \n         |__|        |__|     |__|   '     "
      ],
      "happy": [
        "          /|  /|                           \n         / |_/ |                           \n        /  ^    \\                          \n     .-'         \\                         \n    (___   U ____/                  /      \n        \\   /   '---------.       /        \n         |  |              '-.   /         \n         |  |   :::::::::     \\_/          \n         |  |   ::::::::       |           \n         |  |________          |           \n         |  |        |  |     |            \n         |  |        |  |     |            \n         |__|        |__|     |__|         ",
        "          /|  /|                           \n         / |_/ |                           \n        /  ^    \\                          \n     .-'         \\                         \n    (___   U ____/                   \\     \n        \\   /   '---------.          /     \n         |  |              '-.     /       \n         |  |   :::::::::     \\___/        \n         |  |   ::::::::       |           \n         |  |________          |           \n         |  |        |  |     |            \n         |  |        |  |     |            \n         |__|        |__|     |__|         "
      ],
      "sleepy": [
        "          /|  /|                     z     \n         / |_/ |                    z      \n        /  -    \\                          \n     .-'         \\                         \n    (___     ____/                         \n        \\   /   '-------------.            \n       .-'  ::::::::::::::::   \\___        \n      (______)--------------(______)~~     ",
        "          /|  /|                    zZ     \n         / |_/ |                    z      \n        /  -    \\                          \n     .-'         \\                         \n    (___     ____/                         \n        \\   /   '-------------.            \n       .-'  ::::::::::::::::   \\___        \n      (______)--------------(______)~~     "
      ]
    }
  }),
  makeBuddy({
    "id": "amphibian_M",
    "type": "amphibian",
    "typeLabel": "Amphibian",
    "size": "M",
    "name": "Pond Frog",
    "tagline": "Cozy lily-pad ribbit",
    "cost": 80,
    "pill": [
      "(@..@)",
      "(^..^)"
    ],
    "chibi": {
      "idle": [
        "  @..@  \n (----) \n( >__< )\n ^^  ^^ ",
        "  @..@  \n ( -- ) \n( >__< )\n ^^  ^^ "
      ],
      "happy": [
        "  ^..^  \n ( ^^ ) \n( >__< )\n ^^  ^^ ",
        "  ^..^  \n ( oo ) \n( >__< )\n  ^  ^  "
      ],
      "sleepy": [
        "  -..- z\n (----) \n( >__< )\n ^^  ^^ ",
        "  -..- Z\n (----) \n( >__< )\n ^^  ^^ "
      ]
    },
    "fullArt": {
      "idle": [
        "            _    _               \n           (o)--(o)              \n          /.______.\\             \n          \\________/             \n         ./        \\.            \n        ( .        , )           \n         \\ \\_\\\\//_/ /            \n          ~~  ~~  ~~             ",
        "            _    _               \n           (-)--(-)              \n          /.______.\\             \n          \\________/             \n         ./        \\.            \n        ( .        , )           \n         \\ \\_\\\\//_/ /            \n          ~~  ~~  ~~             "
      ],
      "happy": [
        "            _    _               \n           (^)--(^)   ribbit!    \n          /.______.\\             \n          \\__\\__/__/             \n         ./        \\.            \n        ( .        , )           \n         \\ \\_\\\\//_/ /            \n          ~~  ~~  ~~             ",
        "            _    _               \n           (^)--(^)              \n          /.______.\\             \n          \\___oo___/             \n         ./        \\.            \n        ( .        , )           \n         \\ \\_\\\\//_/ /            \n          ~~  ~~  ~~             "
      ],
      "sleepy": [
        "            _    _          z    \n           (-)--(-)        z     \n          /.______.\\             \n          \\________/             \n         ./        \\.            \n        (____________)           \n          ~~  ~~  ~~             ",
        "            _    _         zZ    \n           (-)--(-)        z     \n          /.______.\\             \n          \\________/             \n         ./        \\.            \n        (____________)           \n          ~~  ~~  ~~             "
      ]
    }
  }),
  makeBuddy({
    "id": "amphibian_L",
    "type": "amphibian",
    "typeLabel": "Amphibian",
    "size": "L",
    "name": "Salamander",
    "tagline": "Spotted mossy desk crawler",
    "cost": 120,
    "pill": [
      "(:o)~~~",
      "(:^)~~~"
    ],
    "chibi": {
      "idle": [
        "  ___       \n (o.o)___   \n / °  °  \\~~\n ^ ^   ^ ^  ",
        "  ___       \n (o.o)___   \n / °  °  \\ ~~\n ^ ^   ^ ^  "
      ],
      "happy": [
        "  ___       \n (^o^)___   \n / °  °  \\~~\n ^ ^   ^ ^  ",
        "  ___       \n (^.^)___   \n / °  °  \\ ~\n ^ ^   ^ ^  "
      ],
      "sleepy": [
        "  ___     z \n (-.-)___   \n / °  °  \\__\n ^ ^   ^ ^  ",
        "  ___    zZ \n (-.-)___   \n / °  °  \\__\n ^ ^   ^ ^  "
      ]
    },
    "fullArt": {
      "idle": [
        "        .----.                            \n      .' o  o '.                          \n     (   ____   )________                 \n      '-.____.-'   °     '---._           \n          /    °     °     °   '-.   .--. \n         |       °       °     °  '-'  .-'\n          '---.___        ___..-------'   \n             / /  '------'  \\ \\           \n            w w              w w          ",
        "        .----.                            \n      .' -  - '.                          \n     (   ____   )________                 \n      '-.____.-'   °     '---._     .--.  \n          /    °     °     °   '---'  .-' \n         |       °       °     °    .'    \n          '---.___        ___..----'      \n             / /  '------'  \\ \\           \n            w w              w w          "
      ],
      "happy": [
        "        .----.                            \n      .' ^  ^ '.                          \n     (  \\____/  )________                 \n      '-.____.-'   °     '---._           \n          /    °     °     °   '-.   .--. \n         |       °       °     °  '-'  .-'\n          '---.___        ___..-------'   \n             / /  '------'  \\ \\           \n            w w              w w          ",
        "        .----.                            \n      .' ^  ^ '.                          \n     (  \\____/  )________                 \n      '-.____.-'   °     '---._     .--.  \n          /    °     °     °   '---'  .-' \n         |       °       °     °    .'    \n          '---.___        ___..----'      \n             / /  '------'  \\ \\           \n            w w              w w          "
      ],
      "sleepy": [
        "        .----.                       z    \n      .' -  - '.                    z     \n     (   ____   )________                 \n      '-.____.-'   °     '---._           \n          /    °     °     °   '-.____    \n         |       °       °     °      )   \n          '---.___        ___..------'    \n             w w  '------'  w w           ",
        "        .----.                      zZ    \n      .' -  - '.                    z     \n     (   ____   )________                 \n      '-.____.-'   °     '---._           \n          /    °     °     °   '-.____    \n         |       °       °     °      )   \n          '---.___        ___..------'    \n             w w  '------'  w w           "
      ]
    }
  }),
  makeBuddy({
    "id": "amphibian_XL",
    "type": "amphibian",
    "typeLabel": "Amphibian",
    "size": "XL",
    "name": "Axolotl",
    "tagline": "Frilly external gills & eternal smile",
    "cost": 160,
    "pill": [
      "=(o_o)=",
      "=(^_^)="
    ],
    "chibi": {
      "idle": [
        " \\ _____ /  \n==( o_o )== \n  \\_____/~~>",
        " \\ _____ /o \n==( o_o )== \n  \\_____/ ~>"
      ],
      "happy": [
        " \\ _____ /  \n==( ^_^ )== \n  \\_____/~~>",
        " \\ _____ /* \n==( ^o^ )== \n  \\_____/ ~>"
      ],
      "sleepy": [
        " \\ _____ /z \n==( -_- )== \n  \\_____/__>",
        " \\ _____ /Z \n==( -_- )== \n  \\_____/__>"
      ]
    },
    "fullArt": {
      "idle": [
        "        \\   \\   .-----------.   /   /               \n      ---\\---\\.'             './---/---       o     \n       ==='   |   o       o   |   '===      O       \n      ---/---/|      ___      |\\---\\---             \n        /   /  \\    '---'    /  \\   \\               \n                '-._______.-'---------.             \n                /                     '-.   .-~~-.  \n               |    .               .    '-' ~~~  > \n                \\   |               |   .-.  ~~~.-' \n                 \\__|_______________|__/   '---'    \n                  www               www             ",
        "        \\   \\   .-----------.   /   /         o     \n      ---\\---\\.'             './---/---     O       \n       ==='   |   o       o   |   '===              \n      ---/---/|      ___      |\\---\\---             \n        /   /  \\    '---'    /  \\   \\               \n                '-._______.-'---------.     .-~~-.  \n                /                     '-.  / ~~~  > \n               |    .               .    '-' ~~~.-' \n                \\   |               |   .-. ---'    \n                 \\__|_______________|__/            \n                  www               www             "
      ],
      "happy": [
        "        \\   \\   .-----------.   /   /               \n      ---\\---\\.'             './---/---       o     \n       ==='   |   ^       ^   |   '===      O       \n      ---/---/|    \\_____/    |\\---\\---             \n        /   /  \\             /  \\   \\               \n                '-._______.-'---------.             \n                /                     '-.   .-~~-.  \n               |    .               .    '-' ~~~  > \n                \\   |               |   .-.  ~~~.-' \n                 \\__|_______________|__/   '---'    \n                  www               www             ",
        "        \\   \\   .-----------.   /   /         o     \n      ---\\---\\.'             './---/---     O       \n       ==='   |   ^       ^   |   '===              \n      ---/---/|    \\__o__/    |\\---\\---             \n        /   /  \\             /  \\   \\               \n                '-._______.-'---------.     .-~~-.  \n                /                     '-.  / ~~~  > \n               |    .               .    '-' ~~~.-' \n                \\   |               |   .-. ---'    \n                 \\__|_______________|__/            \n                  www               www             "
      ],
      "sleepy": [
        "        \\   \\   .-----------.   /   /        z      \n      ---\\---\\.'             './---/---     z       \n       ==='   |   -       -   |   '===              \n      ---/---/|      ___      |\\---\\---             \n        /   /  \\    '---'    /  \\   \\               \n                '-._______.-'---------.             \n                /                     '-._____      \n               |    .               .    ~~~~~~>    \n                \\___www___________www___/           ",
        "        \\   \\   .-----------.   /   /       zZ      \n      ---\\---\\.'             './---/---     z       \n       ==='   |   -       -   |   '===              \n      ---/---/|      ___      |\\---\\---             \n        /   /  \\    '---'    /  \\   \\               \n                '-._______.-'---------.             \n                /                     '-._____      \n               |    .               .    ~~~~~~>    \n                \\___www___________www___/           "
      ]
    }
  }),
  makeBuddy({
    "id": "reptile_M",
    "type": "reptile",
    "typeLabel": "Reptile",
    "size": "M",
    "name": "Desk Gecko",
    "tagline": "Sunbathing little lizard",
    "cost": 80,
    "pill": [
      "<°)))--",
      "<^)))--"
    ],
    "chibi": {
      "idle": [
        "  ___    \n< ° \\___ \n \\___  _>\n / \\ / \\ ",
        "  ___    \n< ° \\___ \n \\___  _~\n / \\ / \\ "
      ],
      "happy": [
        "  ___    \n< ^ \\___ \n \\___  _>\n / \\ / \\ ",
        "  ___    \n< ^ \\___ \n \\___  _~\n / \\ / \\ "
      ],
      "sleepy": [
        "  ___   z\n< - \\___ \n \\___  __\n / \\ / \\ ",
        "  ___  zZ\n< - \\___ \n \\___  __\n / \\ / \\ "
      ]
    },
    "fullArt": {
      "idle": [
        "         .----.                   \n       .' (o)  '-.                \n      (    ___    '----.          \n       '--'   '-. :  :  '.   .-.  \n           /     '-. :  : '-'  )  \n          |  |_____ '-._____.-'   \n          w  w     w  w           ",
        "         .----.                   \n       .' (-)  '-.                \n      (    ___    '----.          \n       '--'   '-. :  :  '.   .-.  \n           /     '-. :  : '-'  )  \n          |  |_____ '-._____.-'   \n          w  w     w  w           "
      ],
      "happy": [
        "         .----.                   \n       .' (^)  '-.                \n      (    ___    '----.          \n       '--'   '-. :  :  '.   .-.  \n           /     '-. :  : '-'  )  \n          |  |_____ '-._____.-'   \n          w  w     w  w           ",
        "         .----.                   \n       .' (^)  '-.                \n      (    ___    '----.          \n       '--'   '-. :  :  '.  .-.   \n           /     '-. :  : '-' )   \n          |  |_____ '-._____.-'   \n          w  w     w  w           "
      ],
      "sleepy": [
        "                             z    \n         .----.                   \n       .' (-)  '-.                \n      (    ___    '----.          \n       '--'   '-. :  :  '.   .-.  \n          '--------'-._____'-' )  \n          w  w     w  w           ",
        "                            zZ    \n         .----.                   \n       .' (-)  '-.                \n      (    ___    '----.          \n       '--'   '-. :  :  '.   .-.  \n          '--------'-._____'-' )  \n          w  w     w  w           "
      ]
    }
  }),
  makeBuddy({
    "id": "reptile_L",
    "type": "reptile",
    "typeLabel": "Reptile",
    "size": "L",
    "name": "Box Turtle",
    "tagline": "Slow, steady & unbothered",
    "cost": 120,
    "pill": [
      "[###](o_o)",
      "[###](^_^)"
    ],
    "chibi": {
      "idle": [
        "  .---.     \n / /_\\ \\-.  \n<|_____| o) \n |_| |_|    ",
        "  .---.     \n / /_\\ \\-.  \n<|_____| -) \n |_| |_|    "
      ],
      "happy": [
        "  .---.     \n / /_\\ \\-.  \n<|_____| ^) \n |_| |_|    ",
        "  .---.     \n / /_\\ \\-.  \n<|_____| ^) \n /_| |_\\    "
      ],
      "sleepy": [
        "  .---.   z \n / /_\\ \\-.  \n<|_____| -) \n |_| |_|    ",
        "  .---.   Z \n / /_\\ \\-.  \n<|_____| -) \n |_| |_|    "
      ]
    },
    "fullArt": {
      "idle": [
        "              .-------.                   \n            .'  /\\_/\\  '.     .---.     \n           /   /  V  \\   \\   /  o  \\    \n         <|   |__/ \\__|   |_/   ___/     \n          '---------------'----'          \n             |__|   |__|                  ",
        "              .-------.                   \n            .'  /\\_/\\  '.     .---.     \n           /   /  V  \\   \\   /  -  \\    \n         <|   |__/ \\__|   |_/   ___/     \n          '---------------'----'          \n             |__|   |__|                  "
      ],
      "happy": [
        "              .-------.                   \n            .'  /\\_/\\  '.     .---.       \n           /   /  V  \\   \\   /  ^  \\      \n         <|   |__/ \\__|   |_/   w__/      \n          '---------------'----'          \n             |__|   |__|                  ",
        "              .-------.                   \n            .'  /\\_/\\  '.     .---.       \n           /   /  V  \\   \\   /  ^  \\      \n         <|   |__/ \\__|   |_/   ___/      \n          '---------------'----'          \n             |__|   |__|                  "
      ],
      "sleepy": [
        "              .-------.         z         \n            .'  /\\_/\\  '.    z          \n           /   /  V  \\   \\               \n          |   |__/ \\__|   |              \n          '---------------'               \n           (_____________)                ",
        "              .-------.        zZ         \n            .'  /\\_/\\  '.    z          \n           /   /  V  \\   \\               \n          |   |__/ \\__|   |              \n          '---------------'               \n           (_____________)                "
      ]
    }
  }),
  makeBuddy({
    "id": "reptile_XL",
    "type": "reptile",
    "typeLabel": "Reptile",
    "size": "XL",
    "name": "Elder Dragon",
    "tagline": "Sweeping winged study sovereign",
    "cost": 160,
    "pill": [
      "^\\(o.o)/^",
      "^\\(^.^)/^"
    ],
    "chibi": {
      "idle": [
        " __ /\\ /\\ __ \n/ \\( o.o )/ \\\n\\/ \\ === / \\/\n    \\___/~~> ",
        " __ /\\ /\\ __ \n/ \\( o.o )/ \\\n|  \\ === /  |\n    \\___/ ~~>"
      ],
      "happy": [
        " __ /\\ /\\ __ \n* \\( ^.^ )/ \\\n\\/ \\ === / \\/\n    \\___/~~> ",
        " __ /\\ /\\ __ \n+ \\( ^o^ )/ \\\n|  \\ === /  |\n    \\___/ ~~>"
      ],
      "sleepy": [
        " __ /\\ /\\ __z\n/ \\( -.- )/ \\\n|  \\ === /  |\n    \\___/___ ",
        " __ /\\ /\\ __Z\n/ \\( -.- )/ \\\n|  \\ === /  |\n    \\___/___ "
      ]
    },
    "fullArt": {
      "idle": [
        "                     /\\         /\\                  \n                    /  \\  /\\   /  \\                 \n             __    /    \\/  \\_/    \\    __          \n           .'  \\  /   /\\      /\\    \\  /  '.        \n          /  /\\ \\/   /  \\ o  o  \\    \\/ /\\  \\       \n         /  /  \\    /    \\=====/      /  \\  \\      \n        |  /    \\  /      '---'       \\    \\  |     \n         \\/      \\/      /=====\\       \\/   \\/      \n                  \\     |=======|     /   .----.    \n                   '-.  |=======|  .-'   / .-'\\>    \n                      |_|       |_|_____/.-'        \n                     mmm         mmm                ",
        "                     /\\         /\\                  \n                    /  \\  /\\   /  \\                 \n            ___    /    \\/  \\_/    \\    ___         \n          .'   \\  /   /\\      /\\    \\  /   '.       \n         /  /\\  \\/   /  \\ o  o  \\    \\/  /\\  \\      \n        |  /  \\     /    \\=====/      /   \\  |      \n         \\/    \\   /      '---'       \\    \\/       \n                \\/       /=====\\       \\/           \n                  \\     |=======|     /    .----.   \n                   '-.  |=======|  .-'    / .-'\\>   \n                      |_|       |_|______/.-'       \n                     mmm         mmm                "
      ],
      "happy": [
        "          *   +      /\\         /\\     +   *        \n                    /  \\  /\\   /  \\                 \n             __    /    \\/  \\_/    \\    __          \n           .'  \\  /   /\\      /\\    \\  /  '.        \n          /  /\\ \\/   /  \\ ^  ^  \\    \\/ /\\  \\       \n         /  /  \\    /    \\=oo=/      /  \\  \\        \n        |  /    \\  /      '---'       \\    \\  |     \n         \\/      \\/      /=====\\       \\/   \\/      \n                  \\     |=======|     /   .----.    \n                   '-.  |=======|  .-'   / .-'\\>    \n                      |_|       |_|_____/.-'        \n                     mmm         mmm                ",
        "         +   *       /\\         /\\      *   +       \n                    /  \\  /\\   /  \\                 \n            ___    /    \\/  \\_/    \\    ___         \n          .'   \\  /   /\\      /\\    \\  /   '.       \n         /  /\\  \\/   /  \\ ^  ^  \\    \\/  /\\  \\      \n        |  /  \\     /    \\=^^=/      /   \\  |       \n         \\/    \\   /      '---'       \\    \\/       \n                \\/       /=====\\       \\/           \n                  \\     |=======|     /    .----.   \n                   '-.  |=======|  .-'    / .-'\\>   \n                      |_|       |_|______/.-'       \n                     mmm         mmm                "
      ],
      "sleepy": [
        "                     /\\         /\\            z     \n                    /  \\  /\\   /  \\          z      \n             __    /    \\/  \\_/    \\    __          \n            /  \\  /      -  -       \\  /  \\         \n           |    \\/       \\===/       \\/    |        \n            \\           /=====\\           /_____    \n             '-.       |=======|       .-'      '-. \n                '------|_______|------'-----------' ",
        "                     /\\         /\\           zZ     \n                    /  \\  /\\   /  \\          z      \n             __    /    \\/  \\_/    \\    __          \n            /  \\  /      -  -       \\  /  \\         \n           |    \\/       \\===/       \\/    |        \n            \\           /=====\\           /_____    \n             '-.       |=======|       .-'      '-. \n                '------|_______|------'-----------' "
      ]
    }
  }),
  makeBuddy({
    "id": "bug_M",
    "type": "bug",
    "typeLabel": "Bug",
    "size": "M",
    "name": "Cute Pill Bug",
    "tagline": "Armored roly-poly friend (curls up!)",
    "cost": 80,
    "pill": [
      "(((|°)",
      "(((|^)"
    ],
    "chibi": {
      "idle": [
        "   _____  \n /| | | °\\\n( | | | _)\n  ' ' ' ' ",
        "   _____  \n /| | | °\\\n( | | | _)\n ' ' ' '  "
      ],
      "happy": [
        "   _____  \n /| | | ^\\\n( | | | _)\n  ' ' ' ' ",
        "   .---.  \n  ((| |)) \n   '---'  "
      ],
      "sleepy": [
        "   .---. z\n  ((| |)) \n   '---'  ",
        "   .---. Z\n  ((| |)) \n   '---'  "
      ]
    },
    "fullArt": {
      "idle": [
        "               .-----------.          \n            .-'  |   |   |  '-.   /   \n          .'  /  |   |   |  \\  './    \n         /   |   |   |   |   |  o\\    \n        |    |   |   |   |   |  _ >   \n        '----'---'---'---'---'---'    \n          / \\  / \\  / \\  / \\  / \\     ",
        "               .-----------.          \n            .-'  |   |   |  '-.    /  \n          .'  /  |   |   |  \\  '. /   \n         /   |   |   |   |   |  o\\    \n        |    |   |   |   |   |  _ >   \n        '----'---'---'---'---'---'    \n         / \\  / \\  / \\  / \\  / \\      "
      ],
      "happy": [
        "               .-----------.          \n            .-'  |   |   |  '-.   /   \n          .'  /  |   |   |  \\  './    \n         /   |   |   |   |   |  ^\\    \n        |    |   |   |   |   |  w >   \n        '----'---'---'---'---'---'    \n          / \\  / \\  / \\  / \\  / \\     ",
        "               .-----------.          \n            .-'  |   |   |  '-.   /   \n          .'  /  |   |   |  \\  './    \n         /   |   |   |   |   |  ^\\    \n        |    |   |   |   |   |  w >   \n        '----'---'---'---'---'---'    \n          \\ /  \\ /  \\ /  \\ /  \\ /     "
      ],
      "sleepy": [
        "                 .-------.      z     \n               .'  / | \\  '.   z      \n              /  (  ===  )  \\         \n             |  ( |  -  | )  |        \n              \\  (  ===  )  /         \n               '.  \\ | /  .'          \n                 '-------'            ",
        "                 .-------.     zZ     \n               .'  / | \\  '.   z      \n              /  (  ===  )  \\         \n             |  ( |  -  | )  |        \n              \\  (  ===  )  /         \n               '.  \\ | /  .'          \n                 '-------'            "
      ]
    }
  }),
  makeBuddy({
    "id": "bug_L",
    "type": "bug",
    "typeLabel": "Bug",
    "size": "L",
    "name": "Bumblebee",
    "tagline": "Fuzzy striped study pollinator",
    "cost": 120,
    "pill": [
      "-=(((°>",
      "-=(((\"^>"
    ],
    "chibi": {
      "idle": [
        "   _  _   \n  ( \\/ )  \n-<|=|=|°> \n  '----'  ",
        "   _  _   \n  (/  \\)  \n-<|=|=|°> \n  '----'  "
      ],
      "happy": [
        "   _  _   \n  ( \\/ )  \n-<|=|=|^> \n  '----'  ",
        "   _  _   \n  (/  \\)  \n-<|=|=|^> \n  '----'  "
      ],
      "sleepy": [
        "   _  _ z \n  ( \\/ )  \n-<|=|=|-> \n  '----'  ",
        "   _  _ Z \n  ( \\/ )  \n-<|=|=|-> \n  '----'  "
      ]
    },
    "fullArt": {
      "idle": [
        "            .---.   .---.         \n           /     \\ /     \\        \n          |       Y       |       \n           \\     / \\     / \\ /    \n       .----'---'---'---'---V-.   \n     .'  ===   :::   ===       '. \n  --<    ===   :::   ===    o    )\n     '.  ===   :::   ===    _..-' \n       '-.________________.-'     \n           /  /      \\  \\         ",
        "           .----.   .----.        \n          /      \\ /      \\       \n         |        Y        |      \n          \\      / \\      /\\ /    \n       .----'---'---'---'---V-.   \n     .'  ===   :::   ===       '. \n  --<    ===   :::   ===    o    )\n     '.  ===   :::   ===    _..-' \n       '-.________________.-'     \n           /  /      \\  \\         "
      ],
      "happy": [
        "            .---.   .---.         \n           /     \\ /     \\        \n          |       Y       |       \n           \\     / \\     / \\ /    \n       .----'---'---'---'---V-.   \n     .'  ===   :::   ===       '. \n  --<    ===   :::   ===    ^    )\n     '.  ===   :::   ===    w..-' \n       '-.________________.-'     \n           /  /      \\  \\         ",
        "           .----.   .----.        \n          /      \\ /      \\       \n         |        Y        |      \n          \\      / \\      /\\ /    \n       .----'---'---'---'---V-.   \n     .'  ===   :::   ===       '. \n  --<    ===   :::   ===    ^    )\n     '.  ===   :::   ===    w..-' \n       '-.________________.-'     \n           /  /      \\  \\         "
      ],
      "sleepy": [
        "                             z    \n            .---.   .---.         \n           /     \\ /     \\        \n          '-------Y-------'\\ /    \n       .----'---'---'---'---V-.   \n     .'  ===   :::   ===       '. \n  --<    ===   :::   ===    -    )\n     '.  ===   :::   ===    _..-' \n       '-.________________.-'     \n           /  /      \\  \\         ",
        "                            zZ    \n            .---.   .---.         \n           /     \\ /     \\        \n          '-------Y-------'\\ /    \n       .----'---'---'---'---V-.   \n     .'  ===   :::   ===       '. \n  --<    ===   :::   ===    -    )\n     '.  ===   :::   ===    _..-' \n       '-.________________.-'     \n           /  /      \\  \\         "
      ]
    }
  }),
  makeBuddy({
    "id": "bug_XL",
    "type": "bug",
    "typeLabel": "Bug",
    "size": "XL",
    "name": "Luna Moth",
    "tagline": "Feathered antennae & moonlit wings",
    "cost": 160,
    "pill": [
      "{*(o)* }",
      "{*(^)* }"
    ],
    "chibi": {
      "idle": [
        "  \\|/     \n{(o)|(o)} \n \\/ | \\/  \n   / \\    ",
        "  \\|/     \n((o)|(o)) \n \\/ | \\/  \n   / \\    "
      ],
      "happy": [
        " *\\|/*    \n{(^)|(^)} \n \\/ | \\/  \n   / \\    ",
        " *\\|/*    \n((^)|(^)) \n \\/ | \\/  \n   / \\    "
      ],
      "sleepy": [
        "  \\|/   z \n{(-)|(-)} \n \\/ | \\/  \n   / \\    ",
        "  \\|/   Z \n{(-)|(-)} \n \\/ | \\/  \n   / \\    "
      ]
    },
    "fullArt": {
      "idle": [
        "                  \\|/   \\|/                     \n                   \\     /                      \n        .-----.    ( o.o )    .-----.           \n      .'  .:::.'.   \\===/   .'.:::.  '.         \n     /  .: (O) :.\\  |:::|  /.: (O) :.  \\        \n    |  .::  ~  ::. \\|:::|/ .::  ~  ::.  |       \n     \\  ':::::::'  /|:::|\\  ':::::::'  /        \n      '.   ~~~   .' |:::| '.   ~~~   .'         \n        '-.   .-'   |:::|   '-.   .-'           \n          /  /      \\:::/      \\  \\             \n         (  (        \\:/        )  )            \n          \\_/         v         \\_/             ",
        "                  \\|/   \\|/                     \n                   \\     /                      \n         .----.    ( o.o )    .----.            \n       .' .:::.'.   \\===/   .'.:::. '.          \n      / .: (O) :.\\  |:::|  /.: (O) :. \\         \n     | .::  ~  ::. \\|:::|/ .::  ~  ::. |        \n      \\ ':::::::'  /|:::|\\  ':::::::' /         \n       '.  ~~~   .' |:::| '.   ~~~  .'          \n         '-.  .-'   |:::|   '-.  .-'            \n           / /      \\:::/      \\ \\              \n          ( (        \\:/        ) )             \n           \\/         v         \\/              "
      ],
      "happy": [
        "              *   \\|/   \\|/   *                 \n                   \\     /                      \n        .-----.    ( ^.^ )    .-----.           \n      .'  .:::.'.   \\=w=/   .'.:::.  '.         \n     /  .: (*) :.\\  |:::|  /.: (*) :.  \\        \n    |  .::  ~  ::. \\|:::|/ .::  ~  ::.  |       \n     \\  ':::::::'  /|:::|\\  ':::::::'  /        \n      '.   ~~~   .' |:::| '.   ~~~   .'         \n        '-.   .-'   |:::|   '-.   .-'           \n          /  /      \\:::/      \\  \\             \n         (  (        \\:/        )  )            \n          \\_/         v         \\_/             ",
        "             *    \\|/   \\|/    *                \n                   \\     /                      \n         .----.    ( ^o^ )    .----.            \n       .' .:::.'.   \\===/   .'.:::. '.          \n      / .: (*) :.\\  |:::|  /.: (*) :. \\         \n     | .::  ~  ::. \\|:::|/ .::  ~  ::. |        \n      \\ ':::::::'  /|:::|\\  ':::::::' /         \n       '.  ~~~   .' |:::| '.   ~~~  .'          \n         '-.  .-'   |:::|   '-.  .-'            \n           / /      \\:::/      \\ \\              \n          ( (        \\:/        ) )             \n           \\/         v         \\/              "
      ],
      "sleepy": [
        "                  \\|/   \\|/          z          \n                   \\     /          z           \n           .---.   ( -.- )   .---.              \n          / .:. \\   \\===/   / .:. \\             \n         | :(:): |  |:::|  | :(:): |            \n          \\ ':' /  /|:::|\\  \\ ':' /             \n           '-.-'   |:::::|   '-.-'              \n             \\ \\    \\:::/    / /                \n              \\_\\    \\:/    /_/                 ",
        "                  \\|/   \\|/         zZ          \n                   \\     /          z           \n           .---.   ( -.- )   .---.              \n          / .:. \\   \\===/   / .:. \\             \n         | :(:): |  |:::|  | :(:): |            \n          \\ ':' /  /|:::|\\  \\ ':' /             \n           '-.-'   |:::::|   '-.-'              \n             \\ \\    \\:::/    / /                \n              \\_\\    \\:/    /_/                 "
      ]
    }
  }),
  makeBuddy({
    "id": "bird_M",
    "type": "bird",
    "typeLabel": "Bird",
    "size": "M",
    "name": "Round Robin",
    "tagline": "Plump little songbird on a twig",
    "cost": 80,
    "pill": [
      "(o>)",
      "(^>)"
    ],
    "chibi": {
      "idle": [
        "   __   \n  ( o>  \n //\\    \n V_/_   ",
        "   __   \n  ( ->  \n //\\    \n V_/_   "
      ],
      "happy": [
        "   __   \n  ( ^>  \n //\\    \n V_/_   ",
        "   __ * \n  ( ^>  \n //\\    \n V_/_   "
      ],
      "sleepy": [
        "   __  z\n  ( ->  \n //\\    \n V_/_   ",
        "   __  Z\n  ( ->  \n //\\    \n V_/_   "
      ]
    },
    "fullArt": {
      "idle": [
        "              .---.             \n            .'  o  '-.          \n           /          >         \n          |   .---.  /          \n         /   /     \\|           \n        |   |  :::  |           \n      __|    \\_____/            \n     /  '-.________.'           \n    /      |     |              \n  ========/\\====/\\======        ",
        "              .---.             \n            .'  -  '-.          \n           /          >         \n          |   .---.  /          \n         /   /     \\|           \n        |   |  :::  |           \n      __|    \\_____/            \n     /  '-.________.'           \n    /      |     |              \n  ========/\\====/\\======        "
      ],
      "happy": [
        "              .---.    *        \n            .'  ^  '-.          \n           /          >  chirp! \n          |   .---.  /          \n         /   /     \\|           \n        |   |  :::  |           \n      __|    \\_____/            \n     /  '-.________.'           \n    /      |     |              \n  ========/\\====/\\======        ",
        "              .---.      *      \n            .'  ^  '-.          \n           /          >         \n          |   .---.  /          \n         /   /     \\|           \n        |   |  :::  |           \n      __|    \\_____/            \n     /  '-.________.'           \n    /      |     |              \n  ========/\\====/\\======        "
      ],
      "sleepy": [
        "              .---.        z    \n            .'  -  '-.    z     \n           /          >         \n          |   .---.  /          \n         /   /     \\|           \n        |   |  :::  |           \n      __|    \\_____/            \n     /  '-.________.'           \n  ========/\\====/\\======        ",
        "              .---.       zZ    \n            .'  -  '-.    z     \n           /          >         \n          |   .---.  /          \n         /   /     \\|           \n        |   |  :::  |           \n      __|    \\_____/            \n     /  '-.________.'           \n  ========/\\====/\\======        "
      ]
    }
  }),
  makeBuddy({
    "id": "bird_L",
    "type": "bird",
    "typeLabel": "Bird",
    "size": "L",
    "name": "Barn Owl",
    "tagline": "Late-night study sentinel",
    "cost": 120,
    "pill": [
      "{o,o}",
      "{^,^}"
    ],
    "chibi": {
      "idle": [
        "  ,___,  \n  {o,o}  \n  /)__)  \n  -\"-\"-  ",
        "  ,___,  \n  {-,-}  \n  /)__)  \n  -\"-\"-  "
      ],
      "happy": [
        "  ,___,  \n  {^,^}  \n  /)__)  \n  -\"-\"-  ",
        "  ,___,  \n  {^v^}  \n  /)__)  \n  -\"-\"-  "
      ],
      "sleepy": [
        "  ,___, z\n  {-,-}  \n  /)__)  \n  -\"-\"-  ",
        "  ,___, Z\n  {-,-}  \n  /)__)  \n  -\"-\"-  "
      ]
    },
    "fullArt": {
      "idle": [
        "             ,_______,             \n           .'  _   _  '.           \n          /  ( O ) ( O )\\          \n         |    '-.v.-'    |         \n          \\   .-----.   /          \n         /'-. | ::: | .-'\\         \n        /  ::\\| ::: |/::  \\        \n       |  ::::| ::: |::::  |       \n       |  :::: \\___/ ::::  |       \n        \\  :::       :::  /        \n         '-.  |     |  .-'         \n       ======mmm===mmm======       ",
        "             ,_______,             \n           .'  _   _  '.           \n          /  ( - ) ( - )\\          \n         |    '-.v.-'    |         \n          \\   .-----.   /          \n         /'-. | ::: | .-'\\         \n        /  ::\\| ::: |/::  \\        \n       |  ::::| ::: |::::  |       \n       |  :::: \\___/ ::::  |       \n        \\  :::       :::  /        \n         '-.  |     |  .-'         \n       ======mmm===mmm======       "
      ],
      "happy": [
        "             ,_______,             \n           .'  _   _  '.           \n          /  ( ^ ) ( ^ )\\  hoo~    \n         |    '-.v.-'    |         \n          \\   .-----.   /          \n         /'-. | ::: | .-'\\         \n        /  ::\\| ::: |/::  \\        \n       |  ::::| ::: |::::  |       \n       |  :::: \\___/ ::::  |       \n        \\  :::       :::  /        \n         '-.  |     |  .-'         \n       ======mmm===mmm======       ",
        "             ,_______,             \n           .'  _   _  '.           \n          /  ( ^ ) ( ^ )\\          \n         |    '-.v.-'    |         \n          \\   .-----.   /          \n        /'-.  | ::: |  .-'\\        \n       /  ::\\ | ::: | /::  \\       \n      |  ::::\\| ::: |/::::  |      \n       \\  :::: \\___/ ::::  /       \n        '-.:::       :::.-'        \n           '-.|     |.-'           \n       ======mmm===mmm======       "
      ],
      "sleepy": [
        "             ,_______,       z     \n           .'  _   _  '.    z      \n          /  ( - ) ( - )\\          \n         |    '-.v.-'    |         \n          \\   .-----.   /          \n         /'-. | ::: | .-'\\         \n        /  ::\\| ::: |/::  \\        \n       |  ::::| ::: |::::  |       \n        \\  ::: \\___/ :::  /        \n       ======mmm===mmm======       ",
        "             ,_______,      zZ     \n           .'  _   _  '.    z      \n          /  ( - ) ( - )\\          \n         |    '-.v.-'    |         \n          \\   .-----.   /          \n         /'-. | ::: | .-'\\         \n        /  ::\\| ::: |/::  \\        \n       |  ::::| ::: |::::  |       \n        \\  ::: \\___/ :::  /        \n       ======mmm===mmm======       "
      ]
    }
  }),
  makeBuddy({
    "id": "bird_XL",
    "type": "bird",
    "typeLabel": "Bird",
    "size": "XL",
    "name": "Great Raven",
    "tagline": "Perched scholar raven with heavy beak",
    "cost": 160,
    "pill": [
      "\\(o>)/",
      "\\(^>)/"
    ],
    "chibi": {
      "idle": [
        "   ___    \n  ( o ==> \n  /:::\\   \n  m   m   ",
        "   ___    \n  ( - ==> \n  /:::\\   \n  m   m   "
      ],
      "happy": [
        "   ___    \n  ( ^ ==> \n  /:::\\   \n  m   m   ",
        "   ___    \n  ( ^ ==> \n < ::: >  \n  m   m   "
      ],
      "sleepy": [
        "   ___  z \n  ( - ==> \n  /:::\\   \n  m   m   ",
        "   ___  Z \n  ( - ==> \n  /:::\\   \n  m   m   "
      ]
    },
    "fullArt": {
      "idle": [
        "                .-----.               \n              .'  o    '-.            \n             /   .:::.    ===>        \n            |   /     \\  /            \n           /   |  :::  | \\            \n          /   /   :::   \\ \\           \n         /   |   :::::   | |          \n        /     \\  :::::  / /           \n      _/       '-.:::.-'.'            \n     /    /     |     |               \n    /____/      |     |               \n  ============mmm===mmm========       ",
        "                .-----.               \n              .'  -    '-.            \n             /   .:::.    ===>        \n            |   /     \\  /            \n           /   |  :::  | \\            \n          /   /   :::   \\ \\           \n         /   |   :::::   | |          \n        /     \\  :::::  / /           \n      _/       '-.:::.-'.'            \n     /    /     |     |               \n    /____/      |     |               \n  ============mmm===mmm========       "
      ],
      "happy": [
        "                .-----.               \n              .'  ^    '-.            \n             /   .:::.    ===>        \n            |   /     \\  /            \n           /   |  :::  | \\            \n          /   /   :::   \\ \\           \n         /   |   :::::   | |          \n        /     \\  :::::  / /           \n      _/       '-.:::.-'.'            \n     /    /     |     |               \n    /____/      |     |               \n  ============mmm===mmm========       ",
        "                .-----.               \n              .'  ^    '-.            \n             /   .:::.    ===>        \n           /|   /     \\  |\\           \n          / |  |  :::  | | \\          \n         /  \\ /   :::   \\ / \\         \n        |    |   :::::   |   |        \n         \\    \\  :::::  /   /         \n      _/       '-.:::.-'.'            \n     /    /     |     |               \n    /____/      |     |               \n  ============mmm===mmm========       "
      ],
      "sleepy": [
        "                                      \n                .-----.    z          \n              .'  -    '-.            \n             /   .:::.   ==>          \n            |   /     \\  /            \n           /   |  :::  | \\            \n          /   /   :::   \\ \\           \n         /   |   :::::   | |          \n        /     \\  :::::  / /           \n      _/       '-.:::.-'.'            \n     /____/     |     |               \n  ============mmm===mmm========       ",
        "                           Z          \n                .-----.   z           \n              .'  -    '-.            \n             /   .:::.   ==>          \n            |   /     \\  /            \n           /   |  :::  | \\            \n          /   /   :::   \\ \\           \n         /   |   :::::   | |          \n        /     \\  :::::  / /           \n      _/       '-.:::.-'.'            \n     /____/     |     |               \n  ============mmm===mmm========       "
      ]
    }
  }),
  makeBuddy({
    "id": "rodent_M",
    "type": "rodent",
    "typeLabel": "Rodent",
    "size": "M",
    "name": "Hamster",
    "tagline": "Puffy cheeks full of study snacks",
    "cost": 80,
    "pill": [
      "(o.o)",
      "(^.^)"
    ],
    "chibi": {
      "idle": [
        "  ()_()  \n ( o.o ) \n( (   ) )\n  \"   \"  ",
        "  ()_()  \n ( -.- ) \n( (   ) )\n  \"   \"  "
      ],
      "happy": [
        "  ()_()  \n ( ^.^ ) \n( (   ) )\n  \"   \"  ",
        "  ()_()  \n ( ^w^ ) \n( (   ) )\n  \"   \"  "
      ],
      "sleepy": [
        "  ()_() z\n ( -.- ) \n(_______)",
        "  ()_() Z\n ( -.- ) \n(_______)"
      ]
    },
    "fullArt": {
      "idle": [
        "        ()_____()       \n       /  o   o  \\      \n      ( (  .Y.  ) )     \n      |  '-.w.-'  |     \n      |   /(o)\\   |     \n       \\  \\___/  /      \n        '-\"---\"-'       ",
        "        ()_____()       \n       /  -   -  \\      \n      ( (  .Y.  ) )     \n      |  '-.w.-'  |     \n      |   /(o)\\   |     \n       \\  \\___/  /      \n        '-\"---\"-'       "
      ],
      "happy": [
        "        ()_____()       \n       /  ^   ^  \\      \n      ( (  .Y.  ) )     \n      |  '-.w.-'  |     \n      |   /(o)\\   |     \n       \\  \\___/  /      \n        '-\"---\"-'       ",
        "        ()_____()       \n       /  ^   ^  \\      \n      ( (  .Y.  ) )     \n      |  '-._.-'  |     \n      |   /(o)\\   |     \n       \\  \\___/  /      \n        '-\"---\"-'       "
      ],
      "sleepy": [
        "                        \n        ()_____()   z   \n       /  -   -  \\      \n      ( (  .Y.  ) )     \n      |   '---'   |     \n       \\         /      \n        '-\"---\"-'       ",
        "                    Z   \n        ()_____()  z    \n       /  -   -  \\      \n      ( (  .Y.  ) )     \n      |   '---'   |     \n       \\         /      \n        '-\"---\"-'       "
      ]
    }
  }),
  makeBuddy({
    "id": "rodent_L",
    "type": "rodent",
    "typeLabel": "Rodent",
    "size": "L",
    "name": "Red Squirrel",
    "tagline": "Sitting upright with a huge bushy tail",
    "cost": 120,
    "pill": [
      "(o.o)@",
      "(^.^)@"
    ],
    "chibi": {
      "idle": [
        "  /\\_/\\  .-.\n ( o.o )/::)\n  (   ) |:/ \n   \" \"  '   ",
        "  /\\_/\\ .-. \n ( -.- )|::)\n  (   ) \\:/ \n   \" \"   '  "
      ],
      "happy": [
        "  /\\_/\\  .-.\n ( ^w^ )/::)\n  ( o ) |:/ \n   \" \"  '   ",
        "  /\\_/\\ .-. \n ( ^.^ )|::)\n  ( o ) \\:/ \n   \" \"   '  "
      ],
      "sleepy": [
        "  /\\_/\\  .-z\n ( -.- )/::)\n  (____)|:/ ",
        "  /\\_/\\  .-Z\n ( -.- )/::)\n  (____)|:/ "
      ]
    },
    "fullArt": {
      "idle": [
        "                  .------.          \n                 /  ::::  \\         \n       /\\ /\\    |  ::::::  |        \n      /  o  \\   |  ::::::  |        \n     <       )   \\  ::::: /         \n      \\__   /     |  ::: |          \n        /  (  o   |  ::: |          \n       |    \\_/  /  ::: /           \n       |        /__:::_/            \n       (___)________.'              ",
        "                   .------.         \n                  /  ::::  \\        \n       /\\ /\\     |  ::::::  |       \n      /  -  \\    |  ::::::  |       \n     <       )    \\  ::::: /        \n      \\__   /      |  ::: |         \n        /  (  o    |  ::: |         \n       |    \\_/   /  ::: /          \n       |        /___:::_/           \n       (___)_________.'             "
      ],
      "happy": [
        "                  .------.          \n                 /  ::::  \\         \n       /\\ /\\    |  ::::::  |        \n      /  ^  \\   |  ::::::  |        \n     <   w   )   \\  ::::: /         \n      \\__   /     |  ::: |          \n        /  ( (o)  |  ::: |          \n       |    \\_/  /  ::: /           \n       |        /__:::_/            \n       (___)________.'              ",
        "                   .------.         \n                  /  ::::  \\        \n       /\\ /\\     |  ::::::  |       \n      /  ^  \\    |  ::::::  |       \n     <   w   )    \\  ::::: /        \n      \\__   /      |  ::: |         \n        /  ( (o)   |  ::: |         \n       |    \\_/   /  ::: /          \n       |        /___:::_/           \n       (___)_________.'             "
      ],
      "sleepy": [
        "                  .------.     z    \n                 /  ::::  \\   z     \n       /\\ /\\    |  ::::::  |        \n      /  -  \\    \\  ::::: /         \n     <       )____|  ::: |          \n      \\____________::::_/           ",
        "                  .------.    zZ    \n                 /  ::::  \\   z     \n       /\\ /\\    |  ::::::  |        \n      /  -  \\    \\  ::::: /         \n     <       )____|  ::: |          \n      \\____________::::_/           "
      ]
    }
  }),
  makeBuddy({
    "id": "rodent_XL",
    "type": "rodent",
    "typeLabel": "Rodent",
    "size": "XL",
    "name": "Giant Bunny",
    "tagline": "Tall-eared study bunny with fluffy tail",
    "cost": 160,
    "pill": [
      "(\\(\\ (o.o)",
      "(\\(\\ (^.^)"
    ],
    "chibi": {
      "idle": [
        "  (\\(\\   \n  ( o.o ) \n  o_(\")(\")",
        "  (\\(\\   \n  ( -.- ) \n  o_(\")(\")"
      ],
      "happy": [
        "  (\\(\\  * \n  ( ^.^ ) \n  o_(\")(\")",
        "  (\\(\\  ♥ \n  ( ^w^ ) \n  o_(\")(\")"
      ],
      "sleepy": [
        "  (\\(\\  z\n  ( -.- ) \n  (_____) ",
        "  (\\(\\  Z\n  ( -.- ) \n  (_____) "
      ]
    },
    "fullArt": {
      "idle": [
        "               /\\   /\\            \n              /  \\ /  \\           \n             |   ||   |           \n              \\  ||  /            \n            .-'  ''  '-.          \n          .'   o        '.        \n         (  .Y.           '-.     \n          '-.     .---.      '.   \n            /    /     \\       \\  \n           |    |  :::  |       ) \n           |   /   :::   \\     ( )\n          (___/   (_______\\_____) ",
        "               /\\   /\\            \n              /  \\ /  \\           \n             |   ||   |           \n              \\  ||  /            \n            .-'  ''  '-.          \n          .'   -        '.        \n         (  .Y.           '-.     \n          '-.     .---.      '.   \n            /    /     \\       \\  \n           |    |  :::  |       ) \n           |   /   :::   \\     ( )\n          (___/   (_______\\_____) "
      ],
      "happy": [
        "               /\\   /\\            \n              /  \\ /  \\           \n             |   ||   |           \n              \\  ||  /            \n            .-'  ''  '-.          \n          .'   ^        '.        \n         (  .Y.           '-.     \n          '-.     .---.      '.   \n            /    /     \\       \\  \n           |    |  :::  |       ) \n           |   /   :::   \\     ( )\n          (___/   (_______\\_____) ",
        "              /\\     /\\           \n             /  \\   /  \\          \n             |   ||   |           \n              \\  ||  /            \n            .-'  ''  '-.          \n          .'   ^        '.        \n         (  .Y.           '-.     \n          '-.     .---.      '.   \n            /    /     \\       \\  \n           |    |  :::  |       ) \n           |   /   :::   \\     ( )\n          (___/   (_______\\_____) "
      ],
      "sleepy": [
        "                                  \n               ___   ___     z    \n              (   \\ /   )         \n              '-.  V  .-'         \n            .-'  ''  '-.          \n          .'   -        '.        \n         (  .Y.           '-.     \n          '-.     .---.      '.   \n            /    /     \\       \\  \n           |    |  :::  |       ) \n           |   /   :::   \\     ( )\n          (___/   (_______\\_____) ",
        "                                  \n               ___   ___    zZ    \n              (   \\ /   )         \n              '-.  V  .-'         \n            .-'  ''  '-.          \n          .'   -        '.        \n         (  .Y.           '-.     \n          '-.     .---.      '.   \n            /    /     \\       \\  \n           |    |  :::  |       ) \n           |   /   :::   \\     ( )\n          (___/   (_______\\_____) "
      ]
    }
  }),
  makeBuddy({
    "id": "marine_M",
    "type": "marine",
    "typeLabel": "Marine",
    "size": "M",
    "name": "Baby Jelly",
    "tagline": "Translucent drifting glow-bell",
    "cost": 80,
    "pill": [
      "(o.o)~~",
      "(^.^)~~"
    ],
    "chibi": {
      "idle": [
        "  .---. \n ( o.o )\n  ~|~|~ \n  /| |\\ ",
        "  .---. \n ( o.o )\n  ~|~|~ \n  \\| |/ "
      ],
      "happy": [
        "  .---. \n ( ^.^ )\n  ~|~|~ \n  /| |\\ ",
        "  .---. \n ( ^o^ )\n  ~|~|~ \n  \\| |/ "
      ],
      "sleepy": [
        "  .---.z\n ( -.- )\n  ~|~|~ \n   | |  ",
        "  .---.Z\n ( -.- )\n  ~|~|~ \n   | |  "
      ]
    },
    "fullArt": {
      "idle": [
        "          .-------.      o  \n        .'  ~   ~  '.   O   \n       /   o     o   \\      \n      |      ___      |     \n       '~.~.~.~.~.~.~'      \n         /    |    \\        \n        (     |     )       ",
        "          .-------.     O   \n        .'  ~   ~  '.  o    \n       /   -     -   \\      \n      |      ___      |     \n       '~.~.~.~.~.~.~'      \n         \\    |    /        \n          )   |   (         "
      ],
      "happy": [
        "          .-------.      o  \n        .'  ~   ~  '.   O   \n       /   ^     ^   \\      \n      |      \\_/      |     \n       '~.~.~.~.~.~.~'      \n         /    |    \\        \n        (     |     )       ",
        "          .-------.     O   \n        .'  ~   ~  '.  o    \n       /   ^     ^   \\      \n      |      \\_/      |     \n       '~.~.~.~.~.~.~'      \n         \\    |    /        \n          )   |   (         "
      ],
      "sleepy": [
        "          .-------.     z   \n        .'  ~   ~  '.       \n       /   -     -   \\      \n      |      ___      |     \n       '~.~.~.~.~.~.~'      \n         |    |    |        \n         |    |    |        ",
        "          .-------.    zZ   \n        .'  ~   ~  '.       \n       /   -     -   \\      \n      |      ___      |     \n       '~.~.~.~.~.~.~'      \n         |    |    |        \n         |    |    |        "
      ]
    }
  }),
  makeBuddy({
    "id": "marine_L",
    "type": "marine",
    "typeLabel": "Marine",
    "size": "L",
    "name": "Manta Ray",
    "tagline": "Wide-winged ocean glider",
    "cost": 120,
    "pill": [
      "<=(°)=>",
      "<=(^)=>"
    ],
    "chibi": {
      "idle": [
        "  _/\\_   \n_/o  o\\_ \n\\__  __/ \n   \\/~~  ",
        "  _/\\_  o\n_/o  o\\_ \n/__  __\\ \n   \\/~   "
      ],
      "happy": [
        "  _/\\_   \n_/^  ^\\_ \n\\__  __/ \n   \\/~~  ",
        "  _/\\_  *\n_/^  ^\\_ \n/__  __\\ \n   \\/~~  "
      ],
      "sleepy": [
        "  _/\\_  z\n_/-  -\\_ \n\\__  __/ \n   \\/~   ",
        "  _/\\_ zZ\n_/-  -\\_ \n\\__  __/ \n   \\/~   "
      ]
    },
    "fullArt": {
      "idle": [
        "               (\\   /)                  \n             .-' \\_/ '-.                \n          .-'  o       o '-.            \n       .-'                  '-.         \n    .-'       .-------.        '-.      \n   <_________/         \\__________>     \n             '-.     .-'                \n                '. .'                   \n                  |                     \n                  \\~~~                  ",
        "               (\\   /)             o    \n             .-' \\_/ '-.          O     \n          .-'  o       o '-.            \n       .-'                  '-.         \n      /       .-------.        \\        \n     '-._____/         \\_____.-'        \n             '-.     .-'                \n                '. .'                   \n                  |                     \n                 /~~~                   "
      ],
      "happy": [
        "               (\\   /)                  \n             .-' \\_/ '-.                \n          .-'  ^       ^ '-.            \n       .-'       \\___/      '-.         \n    .-'       .-------.        '-.      \n   <_________/         \\__________>     \n             '-.     .-'                \n                '. .'                   \n                  |                     \n                  \\~~~                  ",
        "               (\\   /)                  \n             .-' \\_/ '-.                \n          .-'  ^       ^ '-.            \n       .-'       \\___/      '-.         \n      /       .-------.        \\        \n     '-._____/         \\_____.-'        \n             '-.     .-'                \n                '. .'                   \n                  |                     \n                 /~~~                   "
      ],
      "sleepy": [
        "               (\\   /)            z     \n             .-' \\_/ '-.         z      \n          .-'  -       - '-.            \n       .-'                  '-.         \n    .-'       .-------.        '-.      \n   <_________/         \\__________>     \n             '-.     .-'                \n                '. .'                   \n                  |~~                   ",
        "               (\\   /)           zZ     \n             .-' \\_/ '-.         z      \n          .-'  -       - '-.            \n       .-'                  '-.         \n    .-'       .-------.        '-.      \n   <_________/         \\__________>     \n             '-.     .-'                \n                '. .'                   \n                  |~~                   "
      ]
    }
  }),
  makeBuddy({
    "id": "marine_XL",
    "type": "marine",
    "typeLabel": "Marine",
    "size": "XL",
    "name": "Gentle Whale",
    "tagline": "Calm ocean giant with a fountain spout",
    "cost": 160,
    "pill": [
      "__(° )__v",
      "__(^ )__v"
    ],
    "chibi": {
      "idle": [
        "     \\|/     \n   .-'|'-.   \n  ( °     )v \n  '-------'  ",
        "    . | .    \n   .-'|'-.   \n  ( °     )v \n  '-------'  "
      ],
      "happy": [
        "    *\\|/*    \n   .-'|'-.   \n  ( ^     )v \n  '-------'  ",
        "   * .|. *   \n   .-'|'-.   \n  ( ^     )v \n  '-------'  "
      ],
      "sleepy": [
        "             \n   .-----. z \n  ( -     )v \n  '-------'  ",
        "             \n   .-----. Z \n  ( -     )v \n  '-------'  "
      ]
    },
    "fullArt": {
      "idle": [
        "                  .   |   .                        \n                 \\    |    /                       \n                  '-. | .-'                        \n                     \\|/                           \n            _.--------'--------._            |\\/|  \n         .-'   ::::::::::::::::: '-._        \\  /  \n       .'  :::::                     '-._    / /   \n      /   :::                            '-./ /    \n     |   ( o )       :::::::::::::::::       /     \n     |          ____.::::::::::::::::::::..-'      \n      \\   \\____/    ~~~~~~~~~~~~~~~~~~~~           \n       '-.__________________________________       ",
        "                 .    |    .                       \n                  \\   |   /                        \n                   '. | .'                         \n                     \\|/                           \n            _.--------'--------._             |\\/| \n         .-'   ::::::::::::::::: '-._         \\  / \n       .'  :::::                     '-._     / /  \n      /   :::                            '-._/ /   \n     |   ( o )       :::::::::::::::::        /    \n     |          ____.::::::::::::::::::::..--'     \n      \\   \\____/    ~~~~~~~~~~~~~~~~~~~~           \n       '-.__________________________________       "
      ],
      "happy": [
        "                * .   |   . *                      \n                 \\    |    /                       \n                  '-. | .-'                        \n                     \\|/                           \n            _.--------'--------._            |\\/|  \n         .-'   ::::::::::::::::: '-._        \\  /  \n       .'  :::::                     '-._    / /   \n      /   :::                            '-./ /    \n     |   ( ^ )       :::::::::::::::::       /     \n     |          ____.::::::::::::::::::::..-'      \n      \\   \\____/    ~~~~~~~~~~~~~~~~~~~~           \n       '-.__________________________________       ",
        "               * .    |    . *                     \n                  \\   |   /                        \n                   '. | .'                         \n                     \\|/                           \n            _.--------'--------._             |\\/| \n         .-'   ::::::::::::::::: '-._         \\  / \n       .'  :::::                     '-._     / /  \n      /   :::                            '-._/ /   \n     |   ( ^ )       :::::::::::::::::        /    \n     |          ____.::::::::::::::::::::..--'     \n      \\   \\____/    ~~~~~~~~~~~~~~~~~~~~           \n       '-.__________________________________       "
      ],
      "sleepy": [
        "                                         z         \n                                        z          \n            _.----------------._             |\\/|  \n         .-'   :::::::::::::::: '-._         \\  /  \n       .'  :::::                    '-._     / /   \n      /   :::                           '-._/ /    \n     |   ( - )       :::::::::::::::::       /     \n     |          ____.::::::::::::::::::::..-'      \n      \\   \\____/    ~~~~~~~~~~~~~~~~~~~~           \n       '-.__________________________________       ",
        "                                        zZ         \n                                        z          \n            _.----------------._             |\\/|  \n         .-'   :::::::::::::::: '-._         \\  /  \n       .'  :::::                    '-._     / /   \n      /   :::                           '-._/ /    \n     |   ( - )       :::::::::::::::::       /     \n     |          ____.::::::::::::::::::::..-'      \n      \\   \\____/    ~~~~~~~~~~~~~~~~~~~~           \n       '-.__________________________________       "
      ]
    }
  }),
  makeBuddy({
    "id": "woodland_M",
    "type": "woodland",
    "typeLabel": "Woodland",
    "size": "M",
    "name": "Hedgehog",
    "tagline": "Tiny spiky ball with a twitchy nose",
    "cost": 80,
    "pill": [
      "/////o>",
      "/////^>"
    ],
    "chibi": {
      "idle": [
        "  .^'^'^.  \n / ^ ^ o \\ \n(  : :  _> \n  \"   \"    ",
        "  .^'^'^.  \n / ^ ^ - \\ \n(  : :  _> \n  \"   \"    "
      ],
      "happy": [
        "  .^'^'^.  \n / ^ ^ ^ \\ \n(  : :  w> \n  \"   \"    ",
        "  .^'^'^.  \n / ^ ^ ^ \\ \n(  : :  _> \n  \"   \"    "
      ],
      "sleepy": [
        "  .^'^'^.z \n / ^ ^ - \\ \n(  : :  _> \n  \"   \"    ",
        "  .^'^'^.Z \n / ^ ^ - \\ \n(  : :  _> \n  \"   \"    "
      ]
    },
    "fullArt": {
      "idle": [
        "         .^'^'^'^'^'^.         \n       /' ^  ^  ^  ^  '\\       \n      /  ^  :  ^  :  ^  '.     \n     <  ^  :  ^  :    o   \\    \n      \\   :   :   :        >   \n       '-.___________.__.-'    \n           \"\"     \"\"           ",
        "         .^'^'^'^'^'^.         \n       /' ^  ^  ^  ^  '\\       \n      /  ^  :  ^  :  ^  '.     \n     <  ^  :  ^  :    -   \\    \n      \\   :   :   :        >   \n       '-.___________.__.-'    \n           \"\"     \"\"           "
      ],
      "happy": [
        "         .^'^'^'^'^'^.         \n       /' ^  ^  ^  ^  '\\       \n      /  ^  :  ^  :  ^  '.     \n     <  ^  :  ^  :    ^   \\    \n      \\   :   :   :     w  >   \n       '-.___________.__.-'    \n           \"\"     \"\"           ",
        "         .^'^'^'^'^'^.         \n       /' ^  ^  ^  ^  '\\       \n      /  ^  :  ^  :  ^  '.     \n     <  ^  :  ^  :    ^   \\    \n      \\   :   :   :     _  >   \n       '-.___________.__.-'    \n           \"\"     \"\"           "
      ],
      "sleepy": [
        "                               \n         .^'^'^'^'^'^.   z     \n       /' ^  ^  ^  ^  '\\       \n      /  ^  :  ^  :  ^  '.     \n     <  ^  :  ^  :    -   \\    \n       '-.___________.__.-'    \n           \"\"     \"\"           ",
        "                         Z     \n         .^'^'^'^'^'^.  z      \n       /' ^  ^  ^  ^  '\\       \n      /  ^  :  ^  :  ^  '.     \n     <  ^  :  ^  :    -   \\    \n       '-.___________.__.-'    \n           \"\"     \"\"           "
      ]
    }
  }),
  makeBuddy({
    "id": "woodland_L",
    "type": "woodland",
    "typeLabel": "Woodland",
    "size": "L",
    "name": "Red Fox",
    "tagline": "Alert ears & fluffy white-tipped tail",
    "cost": 120,
    "pill": [
      "/^.^\\~",
      "/o.o\\~"
    ],
    "chibi": {
      "idle": [
        " /\\___/\\   \n/  o o  \\  \n\\   V   /~~\n |_| |_|   ",
        " /\\___/\\   \n/  - -  \\  \n\\   V   / ~~\n |_| |_|   "
      ],
      "happy": [
        " /\\___/\\   \n/  ^ ^  \\  \n\\   w   /~~\n |_| |_|   ",
        " /\\___/\\   \n/  ^ ^  \\  \n\\   V   / ~\n |_| |_|   "
      ],
      "sleepy": [
        " /\\___/\\ z \n/  - -  \\  \n(________) ",
        " /\\___/\\ Z \n/  - -  \\  \n(________) "
      ]
    },
    "fullArt": {
      "idle": [
        "          /|   |\\                       \n         / |___| \\                      \n        /  o   o  \\                     \n        \\    V    /                     \n         '-.   .-'           .-----.    \n           /   \\           .'  :::  '.  \n          / ::: \\         /   :::::   \\ \n         |  :::  |       |   :::::::  / \n         | |   | |        \\   :::::  /  \n         |_|   |_|_________'-.____.-'   \n         (__)  (__)                     ",
        "          /|   |\\                       \n         / |___| \\                      \n        /  -   -  \\                     \n        \\    V    /           .-----.   \n         '-.   .-'          .'  :::  '. \n           /   \\           /   :::::   \\\n          / ::: \\         |   :::::::  /\n         |  :::  |________\\   :::::  /  \n         | |   | |         '-.____.-'   \n         |_|   |_|                      \n         (__)  (__)                     "
      ],
      "happy": [
        "          /|   |\\                       \n         / |___| \\                      \n        /  ^   ^  \\                     \n        \\    w    /                     \n         '-.   .-'           .-----.    \n           /   \\           .'  :::  '.  \n          / ::: \\         /   :::::   \\ \n         |  :::  |       |   :::::::  / \n         | |   | |        \\   :::::  /  \n         |_|   |_|_________'-.____.-'   \n         (__)  (__)                     ",
        "          /|   |\\                       \n         / |___| \\                      \n        /  ^   ^  \\                     \n        \\    w    /           .-----.   \n         '-.   .-'          .'  :::  '. \n           /   \\           /   :::::   \\\n          / ::: \\         |   :::::::  /\n         |  :::  |________\\   :::::  /  \n         | |   | |         '-.____.-'   \n         |_|   |_|                      \n         (__)  (__)                     "
      ],
      "sleepy": [
        "          /|   |\\                 z     \n         / |___| \\               z      \n        /  -   -  \\                     \n        \\    V    /                     \n       .-'-.   .-'------------.         \n      /  ::::    :::::::::::   \\        \n     (  .----.  .----.    :::   )       \n      '-(____)--(____)---------'        ",
        "          /|   |\\                zZ     \n         / |___| \\               z      \n        /  -   -  \\                     \n        \\    V    /                     \n       .-'-.   .-'------------.         \n      /  ::::    :::::::::::   \\        \n     (  .----.  .----.    :::   )       \n      '-(____)--(____)---------'        "
      ]
    }
  }),
  makeBuddy({
    "id": "woodland_XL",
    "type": "woodland",
    "typeLabel": "Woodland",
    "size": "XL",
    "name": "Crowned Stag",
    "tagline": "Side-profile forest stag with antlers",
    "cost": 160,
    "pill": [
      "\\|/(o.o)\\|/",
      "\\|/(^.^)\\|/"
    ],
    "chibi": {
      "idle": [
        " \\|/   \\|/ \n  \\_____/  \n  ( o.o )  \n   |___|   ",
        " \\|/   \\|/ \n  \\_____/  \n  ( -.- )  \n   |___|   "
      ],
      "happy": [
        "*\\|/   \\|/*\n  \\_____/  \n  ( ^.^ )  \n   |___|   ",
        " \\|/ * \\|/ \n  \\_____/  \n  ( ^.^ )  \n   |___|   "
      ],
      "sleepy": [
        " \\|/   \\|/z\n  \\_____/  \n  ( -.- )  \n   |___|   ",
        " \\|/   \\|/Z\n  \\_____/  \n  ( -.- )  \n   |___|   "
      ]
    },
    "fullArt": {
      "idle": [
        "         \\   |   /   \\   |   /             \n          \\  |  /     \\  |  /              \n           \\_|_/       \\_|_/               \n              \\_________/                  \n             .' o     '.                   \n           .'           \\                  \n          (____          \\                 \n               \\          \\                \n                |          '-----------.   \n                |   ::::::::::::::::    \\  \n                |   ::::::::::::::::    |> \n                |   |  |        |  |   /   \n                |___|  |________|__|  |    \n                (==)   (==)     (==) (==)  ",
        "         \\   |   /   \\   |   /             \n          \\  |  /     \\  |  /              \n           \\_|_/       \\_|_/               \n              \\_________/                  \n             .' -     '.                   \n           .'           \\                  \n          (____          \\                 \n               \\          \\                \n                |          '-----------.   \n                |   ::::::::::::::::    \\  \n                |   ::::::::::::::::    |> \n                |   |  |        |  |   /   \n                |___|  |________|__|  |    \n                (==)   (==)     (==) (==)  "
      ],
      "happy": [
        "       * \\   |   / * \\   |   / *           \n          \\  |  /     \\  |  /              \n           \\_|_/       \\_|_/               \n              \\_________/                  \n             .' ^     '.                   \n           .'           \\                  \n          (____          \\                 \n               \\          \\                \n                |          '-----------.   \n                |   ::::::::::::::::    \\  \n                |   ::::::::::::::::    |> \n                |   |  |        |  |   /   \n                |___|  |________|__|  |    \n                (==)   (==)     (==) (==)  ",
        "         \\   |   /   \\   |   /             \n          \\  |  /     \\  |  /              \n           \\_|_/       \\_|_/               \n              \\_________/                  \n             .' ^     '.                   \n           .'           \\                  \n          (____          \\                 \n               \\          \\                \n                |          '-----------.   \n                |   ::::::::::::::::    \\  \n                |   ::::::::::::::::    |> \n                |   |  |        |  |   /   \n                |___|  |________|__|  |    \n                (==)   (==)     (==) (==)  "
      ],
      "sleepy": [
        "         \\   |   /   \\   |   /       z     \n          \\  |  /     \\  |  /       z      \n           \\_|_/       \\_|_/               \n              \\_________/                  \n             .' -     '.                   \n           .'           \\                  \n          (____          \\                 \n               \\          '------------.   \n               /   ::::::::::::::::     \\  \n              (____)--------------(______) ",
        "         \\   |   /   \\   |   /      zZ     \n          \\  |  /     \\  |  /       z      \n           \\_|_/       \\_|_/               \n              \\_________/                  \n             .' -     '.                   \n           .'           \\                  \n          (____          \\                 \n               \\          '------------.   \n               /   ::::::::::::::::     \\  \n              (____)--------------(______) "
      ]
    }
  })
];

window.BUDDY_SCENES = [
  {
    "id": "auto",
    "label": "Auto",
    "icon": "✨"
  },
  {
    "id": "studyDesk",
    "label": "Study Desk",
    "icon": "📚"
  },
  {
    "id": "oceanReef",
    "label": "Ocean Reef",
    "icon": "🌊"
  },
  {
    "id": "lilyPond",
    "label": "Lily Pond",
    "icon": "🪷"
  },
  {
    "id": "forestGlade",
    "label": "Forest Glade",
    "icon": "🌿"
  },
  {
    "id": "emberCavern",
    "label": "Ember Hearth",
    "icon": "🔥"
  },
  {
    "id": "starlight",
    "label": "Starry Night",
    "icon": "🌙"
  },
  {
    "id": "none",
    "label": "Minimal",
    "icon": "⬜"
  }
];

window.BUDDY_SCENE_FRAMES = {
  "studyDesk": {
    "top": [
      "   .  *    .-------.        _.-._         .   *     \n          /  LAMP   \\      (  ~  )                  ",
      "      *    .-------.        _.-._       *     .     \n   .      /  LAMP   \\      ( ~   )                  "
    ],
    "bottom": [
      "  [===]  ._____.    ( )~     _____________________  \n  [___]  |_____|    |_|     |____STUDY NOTES______| ",
      "  [===]  ._____.    ( ) ~    _____________________  \n  [___]  |_____|    |_|     |____STUDY NOTES______| "
    ]
  },
  "oceanReef": {
    "top": [
      "  ~  o    ~    O   ~    o    ~    ~   O    ~   o    \n    ~   O    ~   o    ~    ~   o    ~    ~   O   ~  ",
      "   ~   O   ~    o    ~    O    ~    o   ~    ~   o  \n  ~  o    ~   ~    O   ~    ~    O    ~    o   ~    "
    ],
    "bottom": [
      "  \\|/   ( )   ~  ~   \\|/   ~   ~   ( )   ~   \\|/    \n ..|.....|...~~~~.....|...~~~~......|...~~~~..|.... ",
      "  \\|/    ( )  ~  ~   \\|/   ~   ~  ( )    ~   \\|/    \n ..|.....|...~~~~.....|...~~~~......|...~~~~..|.... "
    ]
  },
  "lilyPond": {
    "top": [
      "    *       .       ( )         .       *      .    \n      .   *         ~~~      *       .              ",
      "      .       *     ( )       *       .      *      \n    *       .       ~~~        .       *            "
    ],
    "bottom": [
      "  \\|  .---.   ~  ~  .-----.  ~  ~   .---.   |/  \\|  \n ~~|~(  *  )~~~~~~~~( ~~~ )~~~~~~~~(  o  )~~|~~~~|~~",
      "  \\|  .---.  ~   ~  .-----.   ~  ~  .---.   |/  \\|  \n ~~|~(  *  )~~~~~~~~( ~~~ )~~~~~~~~(  o  )~~|~~~~|~~"
    ]
  },
  "forestGlade": {
    "top": [
      "   \\|/    .    ~    *       .    ~    \\|/     .     \n    |       *        \\|/       *       |    ~       ",
      "   \\|/      *    ~    .       *    ~  \\|/       *   \n    |    .           \\|/    .          |      ~     "
    ],
    "bottom": [
      "  ,   o^o    \\|/   ,,   .   ,,   \\|/   o^o    ,     \n..\"\"\"\"\"|\"\"\"\"\"\"|\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"|\"\"\"\"\"|\"\"\"\"\"\"\".. ",
      "  ,   o^o    \\|/   ,,   *   ,,   \\|/   o^o    ,     \n..\"\"\"\"\"|\"\"\"\"\"\"|\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"|\"\"\"\"\"|\"\"\"\"\"\"\".. "
    ]
  },
  "emberCavern": {
    "top": [
      "     *    '     .      *      '     .      *        \n   .        *     '       .     *       '     .     ",
      "       '     *      .     '      *     .      '     \n     *    .     *     '      .      *     .         "
    ],
    "bottom": [
      "   /^\\   ( )   *   /^\\    .    *   /^\\   ( )   /^\\  \n ==~~~===~~~===*===~~~===~~~===*===~~~===~~~===~~~==",
      "   /^\\   ( )   .   /^\\    *    .   /^\\   ( )   /^\\  \n ==~~~===~~~===.===~~~===~~~===*===~~~===~~~===~~~=="
    ]
  },
  "starlight": {
    "top": [
      "   *     .    +      _..._      +     .      *      \n      .       *     (  ._.'          *    .      +  ",
      "      +     *    .   _..._    .     *      +     .  \n   *      .        (  ._.'       +      .      *    "
    ],
    "bottom": [
      "   .---.    .-----.     .---.     .-----.    .---.  \n ~(     )~~(       )~~~(     )~~~(       )~~(     )~",
      "    .---.    .-----.     .---.     .-----.    .---. \n ~~(     )~~(       )~~~(     )~~~(       )~~(     )"
    ]
  }
};

window.resolveBuddyScene = function(buddy, pref) {
  if (pref === 'none') return 'none';
  if (pref && pref !== 'auto' && window.BUDDY_SCENE_FRAMES[pref]) return pref;
  if (!buddy) return 'studyDesk';
  if (buddy.id === 'reptile_XL') return 'emberCavern';
  if (buddy.id === 'bird_L' || buddy.id === 'bird_XL' || buddy.id === 'bug_XL') return 'starlight';
  const map = {
    cat: 'studyDesk',
    dog: 'studyDesk',
    rodent: 'studyDesk',
    fish: 'oceanReef',
    marine: 'oceanReef',
    amphibian: 'lilyPond',
    reptile: 'forestGlade',
    bug: 'forestGlade',
    bird: 'forestGlade',
    woodland: 'forestGlade'
  };
  return map[buddy.type] || 'studyDesk';
};

const _maskCache = new Map();
function getSpriteMasks(spriteLines) {
  const key = spriteLines.join('\n');
  if (_maskCache.has(key)) return _maskCache.get(key);

  const cellRows = spriteLines.map(toCells);
  const h = cellRows.length;
  const w = cellRows.reduce((m, r) => Math.max(m, r.length), 0);
  const grid = cellRows.map(r => {
    const out = r.slice();
    while (out.length < w) out.push(' ');
    return out;
  });

  const ph = h + 2;
  const pw = w + 2;
  const padded = Array.from({ length: ph }, (_, r) =>
    Array.from({ length: pw }, (_, c) =>
      (r >= 1 && r <= h && c >= 1 && c <= w) ? grid[r - 1][c - 1] : ' '
    )
  );

  if (h > 0) {
    let left = -1, right = -1;
    for (let c = 0; c < w; c++) {
      if (grid[h - 1][c] !== ' ') {
        if (left === -1) left = c;
        right = c;
      }
    }
    if (left !== -1 && right > left) {
      for (let c = left; c <= right; c++) {
        if (padded[h][c + 1] === ' ') padded[h][c + 1] = '_';
      }
    }
  }

  const ext = Array.from({ length: ph }, () => Array(pw).fill(false));
  const queue = [[0, 0]];
  ext[0][0] = true;
  let head = 0;
  const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  while (head < queue.length) {
    const [r, c] = queue[head++];
    for (const [dr, dc] of dirs) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < ph && nc >= 0 && nc < pw && !ext[nr][nc] && padded[nr][nc] === ' ') {
        ext[nr][nc] = true;
        queue.push([nr, nc]);
      }
    }
  }

  const opaque = Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => !ext[r + 1][c + 1])
  );
  const halo = Array.from({ length: h }, () => Array(w).fill(false));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (!opaque[r][c]) continue;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < h && nc >= 0 && nc < w) halo[nr][nc] = true;
        }
      }
    }
  }

  const res = { rows: grid, h, w, opaque, halo };
  _maskCache.set(key, res);
  return res;
}

const ALL_STATES = ['idle', 'focus', 'sleepy', 'celebrate', 'pet', 'eat', 'play', 'stretch', 'hydrate', 'drag', 'sync'];

window.composeShowcaseFrame = function(buddy, art, tick, pref) {
  const sceneId = window.resolveBuddyScene(buddy, pref);
  const useScene = sceneId !== 'none' && !!window.BUDDY_SCENE_FRAMES[sceneId];
  const spriteLines = normalizeAccents(art).split('\n');

  let stableW = spriteLines.reduce((m, l) => Math.max(m, toCells(l).length), 0);
  let stableH = spriteLines.length;
  if (buddy && buddy.fullArt) {
    ALL_STATES.forEach(k => {
      if (Array.isArray(buddy.fullArt[k])) {
        buddy.fullArt[k].forEach(f => {
          const fl = normalizeAccents(f).split('\n');
          stableH = Math.max(stableH, fl.length);
          fl.forEach(l => { stableW = Math.max(stableW, toCells(l).length); });
        });
      }
    });
  }

  if (!useScene) {
    return lockGrid(art, stableW, stableH);
  }

  const sc = window.BUDDY_SCENE_FRAMES[sceneId];
  const topLines = sc.top[tick % sc.top.length].split('\n');
  const botLines = sc.bottom[tick % sc.bottom.length].split('\n');

  const canvasW = Math.max(
    56,
    stableW + 2,
    ...topLines.map(l => toCells(l).length),
    ...botLines.map(l => toCells(l).length)
  );
  const canvasH = topLines.length + Math.max(stableH, 6) + botLines.length;
  const grid = Array.from({ length: canvasH }, () => Array(canvasW).fill(' '));

  const paintRigid = (lines, startRow) => {
    const cellRows = lines.map(toCells);
    const blockW = cellRows.reduce((m, r) => Math.max(m, r.length), 0);
    const startCol = Math.max(0, Math.floor((canvasW - blockW) / 2));
    for (let r = 0; r < cellRows.length; r++) {
      const gy = startRow + r;
      if (gy < 0 || gy >= canvasH) continue;
      const row = cellRows[r];
      for (let c = 0; c < row.length; c++) {
        const gx = startCol + c;
        if (gx < 0 || gx >= canvasW) continue;
        if (row[c] !== ' ') grid[gy][gx] = row[c];
      }
    }
  };

  paintRigid(topLines, 0);
  const groundFloorStart = canvasH - botLines.length;
  paintRigid(botLines, groundFloorStart);

  const mask = getSpriteMasks(spriteLines);
  const spriteStartRow = groundFloorStart - mask.h;
  const spriteStartCol = Math.max(0, Math.floor((canvasW - mask.w) / 2));

  for (let r = 0; r < mask.h; r++) {
    const gy = spriteStartRow + r;
    if (gy < topLines.length || gy >= groundFloorStart) continue;
    for (let c = 0; c < mask.w; c++) {
      if (!mask.halo[r][c]) continue;
      const gx = spriteStartCol + c;
      if (gx >= 0 && gx < canvasW) grid[gy][gx] = ' ';
    }
  }

  for (let r = 0; r < mask.h; r++) {
    const gy = spriteStartRow + r;
    if (gy < 0 || gy >= canvasH) continue;
    for (let c = 0; c < mask.w; c++) {
      if (!mask.opaque[r][c]) continue;
      const gx = spriteStartCol + c;
      if (gx >= 0 && gx < canvasW) grid[gy][gx] = mask.rows[r][c];
    }
  }

  return grid.map(row => row.join('')).join('\n');
};
