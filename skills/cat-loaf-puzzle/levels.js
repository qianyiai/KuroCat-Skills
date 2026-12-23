(function (global) {
  'use strict';

  /**
   * KuroCat Cat Loaf Puzzle - 24-Level Polyomino Campaign & Shape Library.
   * Canonical clockwise rotation: (cx, cy) -> (-cy, cx), normalized to minX=0, minY=0.
   */

  function rotatePoint(cx, cy, r) {
    if (r === 1) return [-cy, cx];
    if (r === 2) return [-cx, -cy];
    if (r === 3) return [cy, -cx];
    return [cx, cy];
  }

  function rotateCells(cells, rot) {
    if (!cells || cells.length === 0) return [];
    var r = ((rot % 4) + 4) % 4;
    var rotated = new Array(cells.length);
    var minX = Infinity;
    var minY = Infinity;
    var i;
    for (i = 0; i < cells.length; i++) {
      var pt = rotatePoint(cells[i][0], cells[i][1], r);
      rotated[i] = pt;
      if (pt[0] < minX) minX = pt[0];
      if (pt[1] < minY) minY = pt[1];
    }
    for (i = 0; i < rotated.length; i++) {
      rotated[i] = [rotated[i][0] - minX, rotated[i][1] - minY];
    }
    return rotated;
  }

  var SHAPES = {
    I1: {
      cells: [[0, 0]],
      poseType: "loaf",
      headCell: [0, 0],
      tailCell: [0, 0],
      spineOrder: [[0, 0]],
      branchCells: [],
      size: 1,
      width: 1,
      height: 1,
      rotations: 1
    },
    I2: {
      cells: [[0, 0], [1, 0]],
      poseType: "loaf",
      headCell: [0, 0],
      tailCell: [1, 0],
      spineOrder: [[0, 0], [1, 0]],
      branchCells: [],
      size: 2,
      width: 2,
      height: 1,
      rotations: 2
    },
    I3: {
      cells: [[0, 0], [1, 0], [2, 0]],
      poseType: "noodle",
      headCell: [0, 0],
      tailCell: [2, 0],
      spineOrder: [[0, 0], [1, 0], [2, 0]],
      branchCells: [],
      size: 3,
      width: 3,
      height: 1,
      rotations: 2
    },
    I4: {
      cells: [[0, 0], [1, 0], [2, 0], [3, 0]],
      poseType: "noodle",
      headCell: [0, 0],
      tailCell: [3, 0],
      spineOrder: [[0, 0], [1, 0], [2, 0], [3, 0]],
      branchCells: [],
      size: 4,
      width: 4,
      height: 1,
      rotations: 2
    },
    O4: {
      cells: [[0, 0], [1, 0], [1, 1], [0, 1]],
      poseType: "curl",
      headCell: [0, 0],
      tailCell: [0, 1],
      spineOrder: [[0, 0], [1, 0], [1, 1], [0, 1]],
      branchCells: [],
      size: 4,
      width: 2,
      height: 2,
      rotations: 1
    },
    L3: {
      cells: [[0, 0], [0, 1], [1, 1]],
      poseType: "stretch",
      headCell: [0, 0],
      tailCell: [1, 1],
      spineOrder: [[0, 0], [0, 1], [1, 1]],
      branchCells: [],
      size: 3,
      width: 2,
      height: 2,
      rotations: 4
    },
    L4: {
      cells: [[0, 0], [0, 1], [0, 2], [1, 2]],
      poseType: "stretch",
      headCell: [0, 0],
      tailCell: [1, 2],
      spineOrder: [[0, 0], [0, 1], [0, 2], [1, 2]],
      branchCells: [],
      size: 4,
      width: 2,
      height: 3,
      rotations: 4
    },
    J4: {
      cells: [[1, 0], [1, 1], [1, 2], [0, 2]],
      poseType: "stretch",
      headCell: [1, 0],
      tailCell: [0, 2],
      spineOrder: [[1, 0], [1, 1], [1, 2], [0, 2]],
      branchCells: [],
      size: 4,
      width: 2,
      height: 3,
      rotations: 4
    },
    T4: {
      cells: [[0, 0], [1, 0], [2, 0], [1, 1]],
      poseType: "hug",
      headCell: [0, 0],
      tailCell: [2, 0],
      spineOrder: [[0, 0], [1, 0], [2, 0]],
      branchCells: [[1, 1]],
      size: 4,
      width: 3,
      height: 2,
      rotations: 4
    },
    S4: {
      cells: [[1, 0], [2, 0], [0, 1], [1, 1]],
      poseType: "hug",
      headCell: [2, 0],
      tailCell: [0, 1],
      spineOrder: [[2, 0], [1, 0], [1, 1], [0, 1]],
      branchCells: [],
      size: 4,
      width: 3,
      height: 2,
      rotations: 2
    },
    Z4: {
      cells: [[0, 0], [1, 0], [1, 1], [2, 1]],
      poseType: "hug",
      headCell: [0, 0],
      tailCell: [2, 1],
      spineOrder: [[0, 0], [1, 0], [1, 1], [2, 1]],
      branchCells: [],
      size: 4,
      width: 3,
      height: 2,
      rotations: 2
    },
    P5: {
      cells: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
      poseType: "curl",
      headCell: [0, 2],
      tailCell: [1, 1],
      spineOrder: [[0, 2], [0, 1], [0, 0], [1, 0], [1, 1]],
      branchCells: [],
      size: 5,
      width: 2,
      height: 3,
      rotations: 4
    },
    U5: {
      cells: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0]],
      poseType: "curl",
      headCell: [0, 0],
      tailCell: [2, 0],
      spineOrder: [[0, 0], [0, 1], [1, 1], [2, 1], [2, 0]],
      branchCells: [],
      size: 5,
      width: 3,
      height: 2,
      rotations: 4
    },
    L5: {
      cells: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
      poseType: "stretch",
      headCell: [0, 0],
      tailCell: [1, 3],
      spineOrder: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
      branchCells: [],
      size: 5,
      width: 2,
      height: 4,
      rotations: 4
    },
    T5: {
      cells: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]],
      poseType: "hug",
      headCell: [1, 0],
      tailCell: [1, 2],
      spineOrder: [[1, 0], [1, 1], [1, 2]],
      branchCells: [[0, 0], [2, 0]],
      size: 5,
      width: 3,
      height: 3,
      rotations: 4
    },
    N5: {
      cells: [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1]],
      poseType: "noodle",
      headCell: [0, 0],
      tailCell: [3, 1],
      spineOrder: [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1]],
      branchCells: [],
      size: 5,
      width: 4,
      height: 2,
      rotations: 4
    }
  };

  function getRotatedShape(shapeKey, rot) {
    var shape = SHAPES[shapeKey];
    if (!shape) return null;
    var r = ((rot % 4) + 4) % 4;
    var rawCells = new Array(shape.cells.length);
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;
    var i;
    for (i = 0; i < shape.cells.length; i++) {
      var p = rotatePoint(shape.cells[i][0], shape.cells[i][1], r);
      rawCells[i] = p;
      if (p[0] < minX) minX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] > maxY) maxY = p[1];
    }
    function shiftList(list) {
      var out = new Array(list.length);
      for (var j = 0; j < list.length; j++) {
        var rp = rotatePoint(list[j][0], list[j][1], r);
        out[j] = [rp[0] - minX, rp[1] - minY];
      }
      return out;
    }
    var headP = rotatePoint(shape.headCell[0], shape.headCell[1], r);
    var tailP = rotatePoint(shape.tailCell[0], shape.tailCell[1], r);
    return {
      cells: shiftList(shape.cells),
      spineOrder: shiftList(shape.spineOrder),
      branchCells: shiftList(shape.branchCells),
      headCell: [headP[0] - minX, headP[1] - minY],
      tailCell: [tailP[0] - minX, tailP[1] - minY],
      width: maxX - minX + 1,
      height: maxY - minY + 1,
      size: shape.size,
      poseType: shape.poseType
    };
  }

  var CHAPTERS = [
    {
      id: 0,
      key: "sunlit-rug",
      titleZh: "暖阳地毯",
      titleEn: "Sunlit Rug",
      subtitleZh: "轻松热身 · 认识黑猫与伙伴们",
      subtitleEn: "Cozy Warmup · Meet KuroCat & Friends",
      levelRange: [1, 6],
      rugTheme: {
        name: "strawberry",
        bgTop: "#FFF4F6",
        bgBottom: "#FDE3EA",
        rugFill: "#F6C2CE",
        rugInner: "#FBE0E6",
        rugBorder: "#E395A7",
        rugStitch: "#FFF9FA",
        cellFill: "#F2B6C4",
        cellStroke: "#E69FB0",
        accent: "#E66786",
        shadow: "rgba(180, 86, 110, 0.22)",
        fringe: "#FCE8ED"
      }
    },
    {
      id: 1,
      key: "afternoon-nook",
      titleZh: "午后猫窝",
      titleEn: "Afternoon Nook",
      subtitleZh: "百变猫毯 · 肉垫猫耳与爱心",
      subtitleEn: "Shaped Rugs · Ears, Paws & Hearts",
      levelRange: [7, 12],
      rugTheme: {
        name: "matcha",
        bgTop: "#F4F9F2",
        bgBottom: "#E4F0E0",
        rugFill: "#C7DFC0",
        rugInner: "#E2EFE0",
        rugBorder: "#96BA8D",
        rugStitch: "#FAFFF8",
        cellFill: "#BBD6B4",
        cellStroke: "#A2C29A",
        accent: "#6E9E63",
        shadow: "rgba(86, 126, 78, 0.22)",
        fringe: "#ECF5E9"
      }
    },
    {
      id: 2,
      key: "sakura-cafe",
      titleZh: "樱花猫咖",
      titleEn: "Sakura Cat Cafe",
      subtitleZh: "巧思拼窝 · 猫咖里的优雅谜题",
      subtitleEn: "Clever Packing · Cozy Cafe Teasers",
      levelRange: [13, 18],
      rugTheme: {
        name: "lavender",
        bgTop: "#F8F4FF",
        bgBottom: "#ECE3FC",
        rugFill: "#D6C5F0",
        rugInner: "#EAE1FA",
        rugBorder: "#AC93D4",
        rugStitch: "#FDFBFF",
        cellFill: "#CCB8EB",
        cellStroke: "#B69DDD",
        accent: "#8F6EC9",
        shadow: "rgba(116, 88, 168, 0.22)",
        fringe: "#F1EAFB"
      }
    },
    {
      id: 3,
      key: "cat-shrine",
      titleZh: "猫神殿堂",
      titleEn: "Cat Shrine Hall",
      subtitleZh: "大师织毯 · 皇冠终章全员集结",
      subtitleEn: "Master Rugs · Grand Crown Finale",
      levelRange: [19, 24],
      rugTheme: {
        name: "honey",
        bgTop: "#FFFBF0",
        bgBottom: "#FBEFD2",
        rugFill: "#F4D99C",
        rugInner: "#FAEBCA",
        rugBorder: "#D9AF5E",
        rugStitch: "#FFFDF7",
        cellFill: "#EED08B",
        cellStroke: "#DFB96B",
        accent: "#D48E2A",
        shadow: "rgba(176, 124, 42, 0.22)",
        fringe: "#FDF4DE"
      }
    }
  ];

  var LEVELS = [
    {
      id: 1,
      chapter: 0,
      titleZh: "暖阳初遇",
      titleEn: "Sunlit Hello",
      cols: 3,
      rows: 3,
      mask: ["###", "###", "###"],
      parMoves: 4,
      pieces: [
        { shape: "I3", catIndex: 0, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "L3", catIndex: 1, initRot: 2, solX: 0, solY: 1, solRot: 0, prop: "none" },
        { shape: "I2", catIndex: 2, initRot: 0, solX: 1, solY: 1, solRot: 0, prop: "none" },
        { shape: "I1", catIndex: 3, initRot: 0, solX: 2, solY: 2, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 2,
      chapter: 0,
      titleZh: "经典黑猫窝",
      titleEn: "Classic Cat Loaf",
      cols: 4,
      rows: 4,
      mask: ["####", "####", "####", "####"],
      parMoves: 5,
      pieces: [
        { shape: "I4", catIndex: 0, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "Z4", catIndex: 1, initRot: 1, solX: 0, solY: 1, solRot: 0, prop: "fish" },
        { shape: "L4", catIndex: 4, initRot: 0, solX: 2, solY: 1, solRot: 2, prop: "none" },
        { shape: "L3", catIndex: 5, initRot: 2, solX: 0, solY: 2, solRot: 0, prop: "none" },
        { shape: "I1", catIndex: 6, initRot: 0, solX: 2, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 3,
      chapter: 0,
      titleZh: "方块团子",
      titleEn: "Square Mochi",
      cols: 4,
      rows: 4,
      mask: ["####", "####", "####", "####"],
      parMoves: 5,
      pieces: [
        { shape: "O4", catIndex: 7, initRot: 2, solX: 0, solY: 1, solRot: 0, prop: "cushion" },
        { shape: "T4", catIndex: 8, initRot: 1, solX: 1, solY: 2, solRot: 2, prop: "none" },
        { shape: "J4", catIndex: 9, initRot: 1, solX: 0, solY: 0, solRot: 3, prop: "none" },
        { shape: "I3", catIndex: 0, initRot: 2, solX: 3, solY: 0, solRot: 1, prop: "none" },
        { shape: "I1", catIndex: 10, initRot: 0, solX: 0, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 4,
      chapter: 0,
      titleZh: "抱抱枕头",
      titleEn: "Snuggle Pillow",
      cols: 4,
      rows: 4,
      mask: ["####", "####", "####", "####"],
      parMoves: 5,
      pieces: [
        { shape: "S4", catIndex: 11, initRot: 2, solX: 0, solY: 1, solRot: 1, prop: "yarn" },
        { shape: "Z4", catIndex: 12, initRot: 3, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "O4", catIndex: 1, initRot: 1, solX: 2, solY: 2, solRot: 0, prop: "none" },
        { shape: "L3", catIndex: 13, initRot: 3, solX: 2, solY: 0, solRot: 2, prop: "none" },
        { shape: "I1", catIndex: 14, initRot: 0, solX: 0, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 5,
      chapter: 0,
      titleZh: "草莓小长毯",
      titleEn: "Berry Runner",
      cols: 5,
      rows: 4,
      mask: ["#####", "#####", "#####", "#####"],
      parMoves: 6,
      pieces: [
        { shape: "I4", catIndex: 0, initRot: 2, solX: 0, solY: 0, solRot: 1, prop: "none" },
        { shape: "J4", catIndex: 15, initRot: 2, solX: 2, solY: 0, solRot: 3, prop: "none" },
        { shape: "T4", catIndex: 16, initRot: 0, solX: 1, solY: 2, solRot: 2, prop: "star" },
        { shape: "S4", catIndex: 17, initRot: 2, solX: 3, solY: 1, solRot: 1, prop: "none" },
        { shape: "I3", catIndex: 18, initRot: 0, solX: 1, solY: 0, solRot: 1, prop: "none" },
        { shape: "I1", catIndex: 19, initRot: 0, solX: 2, solY: 1, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 6,
      chapter: 0,
      titleZh: "奶盖打盹",
      titleEn: "Cream Nap",
      cols: 5,
      rows: 4,
      mask: ["#####", "#####", "#####", "#####"],
      parMoves: 6,
      pieces: [
        { shape: "L4", catIndex: 20, initRot: 2, solX: 0, solY: 0, solRot: 1, prop: "none" },
        { shape: "J4", catIndex: 21, initRot: 3, solX: 3, solY: 0, solRot: 0, prop: "none" },
        { shape: "T4", catIndex: 1, initRot: 0, solX: 1, solY: 2, solRot: 2, prop: "fish" },
        { shape: "Z4", catIndex: 2, initRot: 2, solX: 0, solY: 1, solRot: 1, prop: "none" },
        { shape: "L3", catIndex: 3, initRot: 2, solX: 2, solY: 0, solRot: 3, prop: "none" },
        { shape: "I1", catIndex: 4, initRot: 0, solX: 4, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 7,
      chapter: 1,
      titleZh: "抹茶圆垫",
      titleEn: "Matcha Cushion",
      cols: 5,
      rows: 5,
      mask: [".###.", "#####", "#####", "#####", ".###."],
      parMoves: 7,
      pieces: [
        { shape: "U5", catIndex: 1, initRot: 3, solX: 1, solY: 0, solRot: 2, prop: "yarn" },
        { shape: "I4", catIndex: 0, initRot: 3, solX: 1, solY: 3, solRot: 0, prop: "none" },
        { shape: "J4", catIndex: 5, initRot: 3, solX: 2, solY: 1, solRot: 1, prop: "none" },
        { shape: "T4", catIndex: 6, initRot: 0, solX: 0, solY: 1, solRot: 3, prop: "none" },
        { shape: "I3", catIndex: 7, initRot: 3, solX: 1, solY: 4, solRot: 0, prop: "none" },
        { shape: "I1", catIndex: 8, initRot: 0, solX: 4, solY: 1, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 8,
      chapter: 1,
      titleZh: "胖橘小窝",
      titleEn: "Chubby Nest",
      cols: 5,
      rows: 4,
      mask: ["#####", "#####", "#####", "#####"],
      parMoves: 6,
      pieces: [
        { shape: "P5", catIndex: 9, initRot: 3, solX: 0, solY: 1, solRot: 2, prop: "cushion" },
        { shape: "L5", catIndex: 10, initRot: 0, solX: 0, solY: 0, solRot: 1, prop: "none" },
        { shape: "O4", catIndex: 11, initRot: 1, solX: 3, solY: 2, solRot: 0, prop: "none" },
        { shape: "L3", catIndex: 12, initRot: 0, solX: 3, solY: 0, solRot: 3, prop: "none" },
        { shape: "I3", catIndex: 13, initRot: 0, solX: 2, solY: 1, solRot: 1, prop: "none" }
      ]
    },
    {
      id: 9,
      chapter: 1,
      titleZh: "猫耳地毯",
      titleEn: "Kitty Ears Rug",
      cols: 5,
      rows: 5,
      mask: ["#...#", "#####", "#####", "#####", ".###."],
      parMoves: 6,
      pieces: [
        { shape: "L5", catIndex: 0, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "L4", catIndex: 14, initRot: 2, solX: 2, solY: 0, solRot: 3, prop: "none" },
        { shape: "J4", catIndex: 15, initRot: 3, solX: 1, solY: 1, solRot: 1, prop: "none" },
        { shape: "T4", catIndex: 16, initRot: 3, solX: 1, solY: 3, solRot: 2, prop: "fish" },
        { shape: "L3", catIndex: 17, initRot: 2, solX: 3, solY: 2, solRot: 3, prop: "none" }
      ]
    },
    {
      id: 10,
      chapter: 1,
      titleZh: "梅花肉垫",
      titleEn: "Cozy Paw Rug",
      cols: 5,
      rows: 5,
      mask: [".#.#.", "#####", "#####", "#####", ".###."],
      parMoves: 6,
      pieces: [
        { shape: "T5", catIndex: 18, initRot: 2, solX: 2, solY: 1, solRot: 1, prop: "star" },
        { shape: "P5", catIndex: 19, initRot: 1, solX: 0, solY: 0, solRot: 2, prop: "none" },
        { shape: "L4", catIndex: 20, initRot: 1, solX: 1, solY: 3, solRot: 3, prop: "none" },
        { shape: "L3", catIndex: 21, initRot: 0, solX: 2, solY: 0, solRot: 3, prop: "none" },
        { shape: "I3", catIndex: 2, initRot: 3, solX: 0, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 11,
      chapter: 1,
      titleZh: "爱心抱抱毯",
      titleEn: "Sweet Heart Rug",
      cols: 5,
      rows: 5,
      mask: [".#.#.", "#####", "#####", ".###.", "..#.."],
      parMoves: 6,
      pieces: [
        { shape: "U5", catIndex: 1, initRot: 1, solX: 1, solY: 0, solRot: 0, prop: "fish" },
        { shape: "L4", catIndex: 3, initRot: 2, solX: 2, solY: 1, solRot: 3, prop: "none" },
        { shape: "L3", catIndex: 4, initRot: 2, solX: 0, solY: 1, solRot: 0, prop: "none" },
        { shape: "I3", catIndex: 5, initRot: 1, solX: 1, solY: 3, solRot: 0, prop: "none" },
        { shape: "I1", catIndex: 6, initRot: 0, solX: 2, solY: 4, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 12,
      chapter: 1,
      titleZh: "午后大团圆",
      titleEn: "Afternoon Slumber",
      cols: 5,
      rows: 5,
      mask: ["#####", "#####", "#####", "#####", "#####"],
      parMoves: 7,
      pieces: [
        { shape: "N5", catIndex: 7, initRot: 3, solX: 0, solY: 0, solRot: 2, prop: "none" },
        { shape: "U5", catIndex: 8, initRot: 0, solX: 0, solY: 1, solRot: 1, prop: "cushion" },
        { shape: "I4", catIndex: 0, initRot: 1, solX: 0, solY: 4, solRot: 0, prop: "none" },
        { shape: "L4", catIndex: 9, initRot: 3, solX: 3, solY: 0, solRot: 2, prop: "none" },
        { shape: "T4", catIndex: 10, initRot: 3, solX: 1, solY: 2, solRot: 0, prop: "yarn" },
        { shape: "L3", catIndex: 11, initRot: 0, solX: 3, solY: 3, solRot: 2, prop: "none" }
      ]
    },
    {
      id: 13,
      chapter: 2,
      titleZh: "樱花卡座",
      titleEn: "Sakura Booth",
      cols: 6,
      rows: 4,
      mask: ["######", "######", "######", "######"],
      parMoves: 8,
      pieces: [
        { shape: "I4", catIndex: 0, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "N5", catIndex: 12, initRot: 1, solX: 0, solY: 1, solRot: 2, prop: "none" },
        { shape: "P5", catIndex: 13, initRot: 1, solX: 0, solY: 2, solRot: 3, prop: "fish" },
        { shape: "T4", catIndex: 14, initRot: 2, solX: 4, solY: 1, solRot: 1, prop: "none" },
        { shape: "S4", catIndex: 15, initRot: 3, solX: 3, solY: 0, solRot: 0, prop: "none" },
        { shape: "I2", catIndex: 16, initRot: 1, solX: 3, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 14,
      chapter: 2,
      titleZh: "拿铁拉花",
      titleEn: "Latte Swirl",
      cols: 5,
      rows: 5,
      mask: ["#####", "#####", "#####", "#####", "#####"],
      parMoves: 9,
      pieces: [
        { shape: "T5", catIndex: 17, initRot: 0, solX: 0, solY: 0, solRot: 3, prop: "star" },
        { shape: "L5", catIndex: 18, initRot: 2, solX: 1, solY: 3, solRot: 3, prop: "none" },
        { shape: "Z4", catIndex: 19, initRot: 2, solX: 0, solY: 2, solRot: 1, prop: "yarn" },
        { shape: "J4", catIndex: 20, initRot: 0, solX: 1, solY: 0, solRot: 3, prop: "none" },
        { shape: "L3", catIndex: 21, initRot: 1, solX: 2, solY: 2, solRot: 2, prop: "none" },
        { shape: "I3", catIndex: 1, initRot: 2, solX: 4, solY: 0, solRot: 1, prop: "none" },
        { shape: "I1", catIndex: 2, initRot: 0, solX: 2, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 15,
      chapter: 2,
      titleZh: "云朵靠垫",
      titleEn: "Cloud Bolster",
      cols: 6,
      rows: 5,
      mask: [".####.", "######", "######", "######", ".####."],
      parMoves: 9,
      pieces: [
        { shape: "U5", catIndex: 3, initRot: 3, solX: 3, solY: 1, solRot: 2, prop: "cushion" },
        { shape: "P5", catIndex: 4, initRot: 1, solX: 3, solY: 2, solRot: 2, prop: "none" },
        { shape: "I4", catIndex: 0, initRot: 1, solX: 1, solY: 0, solRot: 0, prop: "none" },
        { shape: "S4", catIndex: 5, initRot: 1, solX: 0, solY: 2, solRot: 0, prop: "fish" },
        { shape: "L4", catIndex: 6, initRot: 0, solX: 0, solY: 1, solRot: 1, prop: "none" },
        { shape: "L3", catIndex: 7, initRot: 1, solX: 1, solY: 3, solRot: 3, prop: "none" },
        { shape: "I1", catIndex: 8, initRot: 0, solX: 5, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 16,
      chapter: 2,
      titleZh: "樱花小茶几",
      titleEn: "Sakura Tea Table",
      cols: 6,
      rows: 5,
      mask: ["######", "######", "##..##", "######", "######"],
      parMoves: 9,
      pieces: [
        { shape: "L5", catIndex: 9, initRot: 2, solX: 0, solY: 0, solRot: 1, prop: "none" },
        { shape: "N5", catIndex: 10, initRot: 3, solX: 2, solY: 3, solRot: 0, prop: "none" },
        { shape: "U5", catIndex: 1, initRot: 1, solX: 4, solY: 0, solRot: 3, prop: "yarn" },
        { shape: "I4", catIndex: 11, initRot: 1, solX: 1, solY: 1, solRot: 0, prop: "none" },
        { shape: "T4", catIndex: 12, initRot: 1, solX: 0, solY: 3, solRot: 2, prop: "star" },
        { shape: "L3", catIndex: 13, initRot: 3, solX: 0, solY: 2, solRot: 1, prop: "none" },
        { shape: "I2", catIndex: 14, initRot: 1, solX: 4, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 17,
      chapter: 2,
      titleZh: "猫咖长廊",
      titleEn: "Cafe Promenade",
      cols: 6,
      rows: 5,
      mask: ["######", "######", "######", "######", "######"],
      parMoves: 10,
      pieces: [
        { shape: "P5", catIndex: 15, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "T5", catIndex: 16, initRot: 1, solX: 0, solY: 2, solRot: 2, prop: "fish" },
        { shape: "I4", catIndex: 0, initRot: 1, solX: 2, solY: 0, solRot: 0, prop: "none" },
        { shape: "L4", catIndex: 17, initRot: 0, solX: 3, solY: 3, solRot: 3, prop: "none" },
        { shape: "Z4", catIndex: 18, initRot: 0, solX: 4, solY: 1, solRot: 1, prop: "none" },
        { shape: "O4", catIndex: 19, initRot: 1, solX: 2, solY: 2, solRot: 0, prop: "cushion" },
        { shape: "I3", catIndex: 20, initRot: 1, solX: 2, solY: 1, solRot: 0, prop: "none" },
        { shape: "I1", catIndex: 21, initRot: 0, solX: 0, solY: 3, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 18,
      chapter: 2,
      titleZh: "樱花满席",
      titleEn: "Blossom Banquet",
      cols: 6,
      rows: 5,
      mask: ["######", "######", "######", "######", "######"],
      parMoves: 10,
      pieces: [
        { shape: "N5", catIndex: 2, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "U5", catIndex: 1, initRot: 0, solX: 3, solY: 2, solRot: 1, prop: "star" },
        { shape: "T5", catIndex: 3, initRot: 1, solX: 0, solY: 1, solRot: 3, prop: "none" },
        { shape: "J4", catIndex: 4, initRot: 0, solX: 2, solY: 0, solRot: 3, prop: "none" },
        { shape: "S4", catIndex: 5, initRot: 3, solX: 0, solY: 3, solRot: 0, prop: "yarn" },
        { shape: "I3", catIndex: 6, initRot: 2, solX: 5, solY: 0, solRot: 1, prop: "none" },
        { shape: "L3", catIndex: 7, initRot: 3, solX: 4, solY: 3, solRot: 2, prop: "none" },
        { shape: "I1", catIndex: 8, initRot: 0, solX: 2, solY: 4, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 19,
      chapter: 3,
      titleZh: "蜜糖方阵",
      titleEn: "Honey Mosaic",
      cols: 6,
      rows: 5,
      mask: ["######", "######", "######", "######", "######"],
      parMoves: 10,
      pieces: [
        { shape: "L5", catIndex: 9, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "P5", catIndex: 10, initRot: 0, solX: 3, solY: 3, solRot: 1, prop: "cushion" },
        { shape: "N5", catIndex: 11, initRot: 0, solX: 1, solY: 1, solRot: 2, prop: "none" },
        { shape: "I4", catIndex: 0, initRot: 1, solX: 0, solY: 4, solRot: 0, prop: "none" },
        { shape: "O4", catIndex: 12, initRot: 2, solX: 4, solY: 0, solRot: 0, prop: "star" },
        { shape: "L3", catIndex: 13, initRot: 0, solX: 1, solY: 2, solRot: 2, prop: "none" },
        { shape: "I3", catIndex: 14, initRot: 1, solX: 1, solY: 0, solRot: 0, prop: "none" },
        { shape: "I1", catIndex: 15, initRot: 0, solX: 5, solY: 2, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 20,
      chapter: 3,
      titleZh: "黄金大爱心",
      titleEn: "Golden Heart",
      cols: 7,
      rows: 6,
      mask: [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."],
      parMoves: 9,
      pieces: [
        { shape: "U5", catIndex: 1, initRot: 1, solX: 2, solY: 0, solRot: 0, prop: "fish" },
        { shape: "P5", catIndex: 16, initRot: 1, solX: 0, solY: 0, solRot: 2, prop: "none" },
        { shape: "N5", catIndex: 17, initRot: 0, solX: 2, solY: 2, solRot: 2, prop: "none" },
        { shape: "L4", catIndex: 18, initRot: 1, solX: 5, solY: 0, solRot: 0, prop: "none" },
        { shape: "T4", catIndex: 19, initRot: 2, solX: 3, solY: 3, solRot: 3, prop: "star" },
        { shape: "L3", catIndex: 20, initRot: 0, solX: 1, solY: 3, solRot: 2, prop: "none" },
        { shape: "I1", catIndex: 21, initRot: 0, solX: 6, solY: 1, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 21,
      chapter: 3,
      titleZh: "焦糖长殿",
      titleEn: "Caramel Hall",
      cols: 7,
      rows: 5,
      mask: ["#######", "#######", "#######", "#######", "#######"],
      parMoves: 11,
      pieces: [
        { shape: "I4", catIndex: 0, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "L5", catIndex: 2, initRot: 1, solX: 5, solY: 0, solRot: 2, prop: "none" },
        { shape: "P5", catIndex: 3, initRot: 1, solX: 4, solY: 3, solRot: 3, prop: "yarn" },
        { shape: "N5", catIndex: 4, initRot: 1, solX: 1, solY: 1, solRot: 0, prop: "none" },
        { shape: "T4", catIndex: 5, initRot: 1, solX: 3, solY: 0, solRot: 2, prop: "fish" },
        { shape: "S4", catIndex: 6, initRot: 2, solX: 0, solY: 1, solRot: 1, prop: "none" },
        { shape: "O4", catIndex: 7, initRot: 2, solX: 2, solY: 3, solRot: 0, prop: "none" },
        { shape: "L3", catIndex: 8, initRot: 3, solX: 0, solY: 3, solRot: 0, prop: "none" },
        { shape: "I1", catIndex: 9, initRot: 0, solX: 5, solY: 2, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 22,
      chapter: 3,
      titleZh: "满月金毯",
      titleEn: "Full Moon Rug",
      cols: 6,
      rows: 6,
      mask: [".####.", "######", "######", "######", "######", ".####."],
      parMoves: 10,
      pieces: [
        { shape: "U5", catIndex: 1, initRot: 2, solX: 1, solY: 0, solRot: 1, prop: "star" },
        { shape: "T5", catIndex: 10, initRot: 0, solX: 1, solY: 2, solRot: 1, prop: "none" },
        { shape: "P5", catIndex: 11, initRot: 1, solX: 1, solY: 4, solRot: 3, prop: "cushion" },
        { shape: "I4", catIndex: 12, initRot: 2, solX: 0, solY: 1, solRot: 1, prop: "none" },
        { shape: "L4", catIndex: 13, initRot: 1, solX: 4, solY: 2, solRot: 2, prop: "none" },
        { shape: "Z4", catIndex: 14, initRot: 1, solX: 3, solY: 0, solRot: 0, prop: "none" },
        { shape: "I3", catIndex: 15, initRot: 2, solX: 4, solY: 3, solRot: 1, prop: "none" },
        { shape: "I2", catIndex: 16, initRot: 3, solX: 2, solY: 1, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 23,
      chapter: 3,
      titleZh: "猫神方毯",
      titleEn: "Shrine Square",
      cols: 6,
      rows: 6,
      mask: ["######", "######", "######", "######", "######", "######"],
      parMoves: 11,
      pieces: [
        { shape: "L5", catIndex: 17, initRot: 1, solX: 0, solY: 0, solRot: 0, prop: "none" },
        { shape: "N5", catIndex: 18, initRot: 0, solX: 3, solY: 2, solRot: 1, prop: "none" },
        { shape: "U5", catIndex: 19, initRot: 2, solX: 0, solY: 4, solRot: 0, prop: "fish" },
        { shape: "P5", catIndex: 20, initRot: 3, solX: 4, solY: 3, solRot: 2, prop: "none" },
        { shape: "I4", catIndex: 0, initRot: 3, solX: 2, solY: 0, solRot: 0, prop: "none" },
        { shape: "J4", catIndex: 21, initRot: 1, solX: 3, solY: 1, solRot: 3, prop: "none" },
        { shape: "T4", catIndex: 2, initRot: 0, solX: 1, solY: 0, solRot: 3, prop: "yarn" },
        { shape: "L3", catIndex: 3, initRot: 0, solX: 2, solY: 2, solRot: 1, prop: "none" },
        { shape: "I1", catIndex: 4, initRot: 0, solX: 1, solY: 4, solRot: 0, prop: "none" }
      ]
    },
    {
      id: 24,
      chapter: 3,
      titleZh: "猫神皇冠",
      titleEn: "Cat-Crown Finale",
      cols: 7,
      rows: 6,
      mask: ["#..#..#", "##.#.##", "#######", "#######", "#######", ".#####."],
      parMoves: 12,
      pieces: [
        { shape: "I4", catIndex: 0, initRot: 2, solX: 3, solY: 0, solRot: 1, prop: "none" },
        { shape: "U5", catIndex: 1, initRot: 3, solX: 3, solY: 4, solRot: 0, prop: "star" },
        { shape: "L4", catIndex: 5, initRot: 1, solX: 0, solY: 3, solRot: 3, prop: "none" },
        { shape: "J4", catIndex: 6, initRot: 1, solX: 5, solY: 0, solRot: 0, prop: "none" },
        { shape: "T4", catIndex: 7, initRot: 2, solX: 0, solY: 0, solRot: 3, prop: "fish" },
        { shape: "S4", catIndex: 8, initRot: 1, solX: 0, solY: 2, solRot: 0, prop: "yarn" },
        { shape: "L3", catIndex: 9, initRot: 3, solX: 5, solY: 3, solRot: 2, prop: "none" },
        { shape: "I3", catIndex: 10, initRot: 0, solX: 4, solY: 2, solRot: 1, prop: "none" },
        { shape: "I2", catIndex: 11, initRot: 1, solX: 1, solY: 5, solRot: 0, prop: "none" },
        { shape: "I1", catIndex: 12, initRot: 0, solX: 5, solY: 1, solRot: 0, prop: "none" }
      ]
    }
  ];

  function getLevelById(id) {
    for (var i = 0; i < LEVELS.length; i++) {
      if (LEVELS[i].id === id) return LEVELS[i];
    }
    return LEVELS[0];
  }

  function countMaskCells(mask) {
    var total = 0;
    for (var y = 0; y < mask.length; y++) {
      var row = mask[y];
      for (var x = 0; x < row.length; x++) {
        if (row[x] === '#') total++;
      }
    }
    return total;
  }

  function getSolutionCells(piece) {
    var shape = SHAPES[piece.shape];
    if (!shape) return [];
    var cells = rotateCells(shape.cells, piece.solRot);
    var out = new Array(cells.length);
    for (var i = 0; i < cells.length; i++) {
      out[i] = [piece.solX + cells[i][0], piece.solY + cells[i][1]];
    }
    return out;
  }

  global.CatLoafLevels = {
    SHAPES: SHAPES,
    CHAPTERS: CHAPTERS,
    LEVELS: LEVELS,
    rotateCells: rotateCells,
    getRotatedShape: getRotatedShape,
    getLevelById: getLevelById,
    countMaskCells: countMaskCells,
    getSolutionCells: getSolutionCells
  };
})(typeof window !== 'undefined' ? window : globalThis);
