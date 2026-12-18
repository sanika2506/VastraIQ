import {
  pi,
  tau,
  sin,
  cos,
  group,
  box,
  oval,
  rod,
  cord,
  hoop,
  panel,
  loft,
  save,
  brass,
  black,
  wood,
  ivory,
  metal,
  silk,
  zari,
  light,
  wall,
  polish,
  hem,
  nap,
} from "./mesh.mjs";
const colors = [
  0x8f172f, 0x227476, 0xb04942, 0x265069, 0x8e3c60, 0xd3b073, 0x193545,
  0xb76834,
];
const themes = [
  "saree",
  "sherwani",
  "lehenga",
  "suit",
  "gown",
  "shirt",
  "kurta",
  "anarkali",
];
group("form");
rod([0, 0.06, 0], [0, 1.57, 0], 0.023, brass, metal);
for (const [y, w, h] of [
  [0.02, 0.243, 0.04],
  [0.05, 0.197, 0.02],
  [0.077, 0.085, 0.04],
  [0.11, 0.055, 0.02],
  [1.81, 0.088, 0.022],
  [1.85, 0.031, 0.06],
])
  rod([0, y - h / 2, 0], [0, y + h / 2, 0], w, brass, metal, w, 28);
oval([0, 1.9, 0], [0.045, 0.057, 0.045], brass, metal);
loft(
  [
    [1.19, 0.119, 0.092],
    [1.45, 0.128, 0.092],
    [1.58, 0.14, 0.086],
    [1.65, 0.078, 0.062],
    [1.68, 0.08, 0.077],
    [1.81, 0.079, 0.073],
  ],
  0xc9a279,
  nap,
);
for (const [index, name] of themes.entries()) {
  group(name);
  const c = colors[index],
    formal = ["sherwani", "shirt", "suit", "kurta"].includes(name);
  const cropped = name === "lehenga" || name === "saree";
  const flared = name === "gown" || name === "lehenga" || name === "anarkali";
  const w = formal ? 0.229 : 0.191;
  const end = cropped
    ? 1.29
    : formal
      ? index === 1 || index === 6
        ? 0.57
        : 0.946
      : 1.18;
  const pattern = [0, 1, 2, 6, 7].includes(index) ? zari : silk;
  const collar = formal ? 1.71 : 1.62;
  loft(
    [
      [end, w + 0.015, 0.15, 0, 0, 0.009],
      [end + 0.08, w + 0.013, 0.14, 0, 0, 0.01, 0.35],
      [1.32, w * 0.83, 0.115, 0, 0, 0.008, 0.6],
      [1.43, w * 0.91, 0.14, 0, 0, 0.006],
      [1.53, w, 0.154, 0, 0.005, 0.007],
      [1.615, w + 0.006, 0.116],
      [1.649, w * 0.83, 0.092],
      [collar, 0.078, 0.075],
    ],
    c,
    pattern,
    10,
  );
  if (formal) {
    for (const s of [-1, 1]) {
      const x = s * 0.112;
      loft(
        [
          [0.12, 0.093, 0.1, x, 0, 0.008],
          [0.46, 0.089, 0.084, x, 0, 0.005],
          [0.68, 0.089, 0.096, x, 0, 0.004],
          [1.07, 0.088, 0.096, x],
        ],
        index === 5 ? 0x40242b : index === 6 ? ivory : 0x21202b,
        silk,
        6,
        22,
      );
      if (index === 3 || index === 5) {
        panel(
          [
            [0, 1.44],
            [s * 0.088, 1.692],
            [s * 0.117, 1.61],
            [s * 0.072, 1.586],
            [s * 0.13, 1.565],
            [0, 1.207],
          ],
          0.149,
          0.006,
          index === 3 ? 0x14293e : ivory,
          silk,
        );
      }
    }
    if (index === 3) {
      panel(
        [
          [-0.073, 1.69],
          [0.073, 1.69],
          [0, 1.422],
        ],
        0.152,
        0.009,
        ivory,
        silk,
      );
      panel(
        [
          [0, 1.48],
          [0.03, 1.6],
          [0, 1.659],
          [-0.03, 1.6],
        ],
        0.169,
        0.002,
        0x651831,
        silk,
      );
    }
    loft(
      [
        [1.67, 0.097, 0.084],
        [1.742, 0.09, 0.082],
      ],
      c,
      hem,
    );
    cord(
      [
        [0, end, 0.148],
        [0, 1.33, 0.125],
        [0, 1.51, 0.17],
        [0, 1.72, 0.09],
      ],
      0.003,
      brass,
      metal,
    );
    for (let i = 0; i < 7; i++)
      oval(
        [0.014, 1.574 - i * 0.088, i < 2 ? 0.17 : i < 4 ? 0.126 : 0.15],
        [0.01, 0.01, 0.006],
        brass,
        metal,
        undefined,
        8,
      );
  }
  if (!formal) {
    const radius = flared ? 0.478 : 0.31;
    const rings = [
      [0.105, radius, 0.326, 0, 0, 0.043, 0],
      [0.143, radius - 0.009, 0.32, 0, 0, 0.04, 0.05],
      [0.215, radius - 0.021, 0.303, 0, 0, 0.037, 0.12],
      [0.55, radius * 0.83, 0.257, 0, 0, 0.03, 0.45],
      [0.92, 0.224, 0.164, 0, 0, 0.02, 0.72],
      [1.18, 0.177, 0.136, 0, 0, 0.01, 0.41],
      [1.244, 0.165, 0.126, 0, 0, 0.006],
    ];
    loft(rings.slice(0, 2), brass, hem, 15, 68);
    loft(rings.slice(1, 3), c, hem, 15, 68);
    loft(rings.slice(2), index === 2 ? 0xbc4a35 : c, pattern, 15, 68);
    loft(
      [
        [1.195, 0.23, 0.165],
        [1.245, 0.224, 0.16],
      ],
      brass,
      hem,
    );
    if (index === 0 || index === 2 || index === 7) {
      // Draped pallu crossing the bodice with its own woven selvedge.
      const wrap = [
        [0.48, 0.075, 0.056, -0.275, 0.145, 0.021],
        [1.04, 0.084, 0.09, -0.216, 0.109, 0.022, 0.7],
        [1.21, 0.115, 0.077, -0.135, 0.13, 0.02],
        [1.42, 0.148, 0.056, 0.01, 0.139, 0.026, 1],
        [1.635, 0.102, 0.085, 0.149, 0.068, 0.016],
        [1.672, 0.087, 0.066, 0.14, -0.01, 0.01],
      ];
      loft(wrap, index === 2 ? 0xa51b48 : c, hem, 6);
      cord(
        wrap
          .map(([, r, , x, z]) => [x - r, 0, z])
          .map(([x, , z], i) => [x, wrap[i][0], z]),
        0.008,
        brass,
        metal,
      );
      loft(
        [
          [0.43, 0.13, 0.065, 0.21, -0.275, 0.026],
          [1.18, 0.1, 0.06, 0.17, -0.175, 0.014],
          [1.66, 0.09, 0.068, 0.146, -0.08, 0.008],
        ],
        c,
        zari,
        8,
      );
    }
  }
  for (const s of [-1, 1]) {
    const long = formal || index === 7;
    const y = long ? 0.955 : 1.365;
    const x = (long ? w + 0.096 : w + 0.065) * s;
    const sleeve = [
      [y, 0.064, 0.076, x, 0, 0.005],
      [y + 0.046, 0.065, 0.078, x, 0, 0.005],
      [long ? 1.294 : 1.45, 0.087, 0.09, s * (w + 0.055), 0, 0.009],
      [1.556, 0.085, 0.108, s * w],
      [1.615, 0.067, 0.089, s * (w - 0.02)],
      [1.645, 0.017, 0.042, s * (w - 0.03)],
    ];
    loft(sleeve.slice(1), c, pattern, 6, 18);
    loft(sleeve.slice(0, 2), c, hem, 6, 18);
  }
}
save("couture");

group("arch");
// One bay of a walnut gallery. All ceiling and pilaster details repeat in perspective.
for (const sign of [-1, 1]) {
  const x = sign * 2.05;
  box([x, 1.75, 0], [0.1, 3.5, 2.31], 0x472328, wall);
  for (const z of [-0.98, 0.98]) {
    box([sign * 1.973, 1.38, z], [0.094, 2.76, 0.154], wood, wall);
    box([sign * 1.918, 1.38, z], [0.018, 2.76, 0.025], brass, metal);
  }
  for (const y of [0.09, 0.163, 2.37, 2.44, 2.51]) {
    box([sign * 1.966, y, 0], [0.104, 0.035, 2.3], brass, metal);
  }
  box([sign * 1.44, 0.032, 0], [1.12, 0.064, 2.3], 0x26181c, polish);
  box([sign * 0.89, 0.067, 0], [0.018, 0.011, 2.3], brass, metal);
  box([sign * 0.755, 0.003, 0], [0.012, 0.004, 2.3], brass, metal);
  const post = sign * 1.72;
  rod([post, 0.05, -1.11], [post, 2.25, -1.11], 0.086, wood, wall, 0.068);
  for (const h of [0.15, 0.22, 2.1, 2.17, 2.235])
    rod(
      [post, h - 0.025, -1.11],
      [post, h + 0.025, -1.11],
      0.114,
      brass,
      metal,
    );
  const arc = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24;
    return [
      sign * 1.72 * cos((t * pi) / 2),
      2.26 +
        1.09 * sin((t * pi) / 2) +
        0.055 * Math.pow(Math.sin(4 * pi * t), 2),
    ];
  });
  panel(
    [...arc, [0, 3.63], [sign * 2.06, 3.63], [sign * 2.06, 2.26]],
    -1.14,
    0.08,
    0x4b2921,
    wall,
  );
  for (const j of [0, 1])
    cord(
      arc.map(([a, b]) => [a, b + 0.046 * j, -1.045]),
      j ? 0.007 : 0.014,
      brass,
      metal,
      38,
    );
  for (let i = 2; i < 19; i += 2)
    oval(
      [arc[i][0], arc[i][1] + 0.12, -1.042],
      [0.018, 0.036, 0.01],
      brass,
      metal,
      undefined,
      7,
    );
  rod([sign * 1.31, 2.83, 0], [sign * 1.31, 3.6, 0], 0.012, brass, metal);
  rod(
    [sign * 1.31, 2.477, 0],
    [sign * 1.31, 2.85, 0],
    0.086,
    brass,
    metal,
    0.032,
    8,
  );
  rod(
    [sign * 1.31, 2.456, 0],
    [sign * 1.31, 2.49, 0],
    0.077,
    0xffc471,
    light,
    0.08,
  );
}
box([0, 3.65, 0], [4.1, 0.1, 2.3], 0x43232b, wall);
for (const x of [-0.5, 0.5])
  box([x, 3.58, 0], [0.034, 0.045, 2.3], brass, metal);
group("rear");
box([0, 1.8, -1.95], [4.1, 3.7, 0.06], 0x40181d, wall);
for (const s of [-1, 1])
  box([2.03 * s, 1.8, -1.56], [0.1, 3.6, 0.96], 0x40181d, wall);
for (const r of [1.27, 1.3, 1.36]) {
  hoop([0.13, 1.41, -1.89], r, 0.012, brass, metal, undefined, 68);
}
for (let i = 0; i < 48; i++) {
  const a = (i * tau) / 48;
  rod(
    [0.13 + 1.3 * sin(a), 1.41 + 1.3 * cos(a), -1.89],
    [0.13 + 1.5 * sin(a), 1.41 + 1.5 * cos(a), -1.89],
    0.006,
    brass,
    metal,
  );
}
save("salon");
