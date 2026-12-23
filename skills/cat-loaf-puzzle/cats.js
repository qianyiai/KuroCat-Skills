/**
 * Cat Loaf Puzzle - Flagship 22-Cat Soft-Body Polyomino Renderer
 * Renders 2 official KuroCat mascots + 20 curated Skin Plaza cats with:
 * - Soft-body elastic spine deformation (C-curve & S-wave)
 * - Painted plush 2.5D shading & strictly clipped coat patterns
 * - Warm cocoa contact shadows & hover/drag white sticker outlines
 * - Living expressions, heterochromia eyes, accessories & hugged plush toys
 * - 45-degree scrolling red/black conflict hazard stripes
 * - Collectible designer avatars for the 22-Cat Gallery
 * Exposes window.CatLoafCats
 */
(function (global) {
  'use strict';

  var TWO_PI = Math.PI * 2;
  var HALF_PI = Math.PI * 0.5;

  // =========================================================================
  // 1. CURATED 22-CAT ROSTER (2 Official + 20 Skin Plaza)
  // =========================================================================
  var ROSTER = [
    {
      id: 'classic',
      builtinId: 'black',
      name: '小黑猫',
      nameEn: 'KuroCat',
      author: 'KuroCat 官方',
      source: 'official',
      shortCode: 'OFFICIAL-BLACK',
      likes: null,
      downloads: null,
      featured: true,
      furBase: '#1B181E',
      furSecondary: '#242029',
      furShadow: '#0D0B10',
      bellyColor: '#1E1B22',
      earOuter: '#1B181E',
      earInner: '#362E3A',
      earTip: '#1B181E',
      pawColor: '#1B181E',
      pawPad: '#443B49',
      noseColor: '#3A323D',
      cheekColor: '#ffa8ba',
      blushAlways: false,
      outlineColor: '#2E2A36',
      tailColor: '#1B181E',
      tailTip: '#1B181E',
      tailFluffy: false,
      tailStripes: false,
      eyeColor: '#DEF84B',
      eyeColorBottom: '#B2DC24',
      eyeColorRight: '#DEF84B',
      eyeColorRightBottom: '#B2DC24',
      pupilColor: '#0e0e10',
      eyeStyle: 'wide',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'w',
      pattern: 'solid',
      patternColors: ['#1B181E'],
      accessory: 'none',
      accessoryColor: '#d2f244',
      accessoryLabel: '无（经典原皮）',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'agile'
    },
    {
      id: 'ragdoll',
      builtinId: 'ragdoll',
      name: '布偶猫',
      nameEn: 'Ragdoll',
      author: 'KuroCat 官方',
      source: 'official',
      shortCode: 'OFFICIAL-RAGDOLL',
      likes: null,
      downloads: null,
      featured: true,
      furBase: '#f6f0e6',
      furSecondary: '#f2eae0',
      furShadow: '#ddd2c4',
      bellyColor: '#fbf9f3',
      earOuter: '#968579',
      earInner: '#f4c0c7',
      earTip: '#8c7b6f',
      pawColor: '#f6f0e6',
      pawPad: '#f4b4be',
      noseColor: '#ec6e80',
      cheekColor: '#f492a6',
      blushAlways: false,
      outlineColor: '#5d5148',
      tailColor: '#948276',
      tailTip: '#8c7b6f',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#3693f6',
      eyeColorBottom: '#92d6ff',
      eyeColorRight: '#3693f6',
      eyeColorRightBottom: '#92d6ff',
      pupilColor: '#101624',
      eyeStyle: 'sparkle',
      earShape: 'cat',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'ragdoll',
      patternColors: ['#9a897d', '#968579', '#948276'],
      accessory: 'none',
      accessoryColor: '#7ac7ff',
      accessoryLabel: '无（经典原皮）',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'fluffy'
    },
    {
      id: 'silver-mist-maine',
      name: '银雾缅因·团团',
      nameEn: 'Silver Mist Maine',
      author: '狸白工坊',
      source: 'plaza',
      shortCode: 'KC-ZMLK5Y',
      likes: 194,
      downloads: 3389,
      featured: true,
      furBase: '#c9cfd8',
      furSecondary: '#aeb7c2',
      furShadow: '#a5aab1',
      bellyColor: '#ffffff',
      earOuter: '#8b93a1',
      earInner: '#f2b9c4',
      earTip: '#787e8a',
      pawColor: '#e8ecf1',
      pawPad: '#f2b9c4',
      noseColor: '#f2a6b0',
      cheekColor: '#f492a6',
      blushAlways: true,
      outlineColor: '#524840',
      tailColor: '#aeb7c2',
      tailTip: '#5e6673',
      tailFluffy: true,
      tailStripes: true,
      eyeColor: '#7bb8e8',
      eyeColorBottom: '#4e8fbf',
      eyeColorRight: '#7bb8e8',
      eyeColorRightBottom: '#4e8fbf',
      pupilColor: '#10141e',
      eyeStyle: 'sparkle',
      earShape: 'tall',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'tabby',
      patternColors: ['#5e6673', '#aeb7c2', '#ffffff'],
      accessory: 'hairclip',
      accessoryColor: '#f59e3d',
      accessoryLabel: '橙色小鱼干发夹 + 爱心腮红',
      secondaryAccessory: 'heart-blush',
      secondaryAccessoryColor: '#ff7fa8',
      personalityTag: 'fluffy'
    },
    {
      id: 'gentleman-tom',
      name: '优雅Tom叔',
      nameEn: 'Gentleman Tom',
      author: '小羊崽崽',
      source: 'plaza',
      shortCode: 'KC3D-HGRB6S',
      likes: 41,
      downloads: 1790,
      featured: true,
      furBase: '#47566d',
      furSecondary: '#47566d',
      furShadow: '#3a4759',
      bellyColor: '#eefdfa',
      earOuter: '#47566d',
      earInner: '#dd9dc2',
      earTip: '#3d4a5e',
      pawColor: '#eefdfa',
      pawPad: '#dd9dc2',
      noseColor: '#000000',
      cheekColor: '#f492a6',
      blushAlways: true,
      outlineColor: '#141519',
      tailColor: '#47566d',
      tailTip: '#47566d',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#fdd53f',
      eyeColorBottom: '#cfaf34',
      eyeColorRight: '#fdd53f',
      eyeColorRightBottom: '#cfaf34',
      pupilColor: '#0e1012',
      eyeStyle: 'sleepy',
      earShape: 'wide',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'tuxedo',
      patternColors: ['#47566d', '#eefdfa'],
      accessory: 'tophat',
      accessoryColor: '#1c1e26',
      accessoryLabel: '半高丝绸礼帽 + 绅士红领结',
      secondaryAccessory: 'bow',
      secondaryAccessoryColor: '#d93b48',
      personalityTag: 'gentleman'
    },
    {
      id: 'nile-night-sand',
      name: '夜砂 · 尼罗昼夜猫',
      nameEn: 'Nile Night Sand',
      author: 'Codex',
      source: 'plaza',
      shortCode: 'KC-9SLZLU',
      likes: 63,
      downloads: 1945,
      featured: true,
      furBase: '#1c1e26',
      furSecondary: '#1a1c23',
      furShadow: '#17191f',
      bellyColor: '#1c1e26',
      earOuter: '#1c1e26',
      earInner: '#343544',
      earTip: '#bf903d',
      pawColor: '#181921',
      pawPad: '#343544',
      noseColor: '#dbba79',
      cheekColor: '#f492a6',
      blushAlways: false,
      outlineColor: '#151620',
      tailColor: '#1c1e26',
      tailTip: '#1c1e26',
      tailFluffy: false,
      tailStripes: false,
      eyeColor: '#378875',
      eyeColorBottom: '#8ddfc0',
      eyeColorRight: '#49479d',
      eyeColorRightBottom: '#acaaec',
      pupilColor: '#10141e',
      eyeStyle: 'wide',
      earShape: 'tall',
      faceShape: 'oval',
      mouthShape: 'flat',
      pattern: 'spotted',
      patternColors: ['#1c1e26', '#bf903d', '#378875'],
      accessory: 'moon_crown',
      accessoryColor: '#f7cc52',
      accessoryLabel: '古埃及金月额饰 + 蓝金双翼青绿坠胸饰',
      secondaryAccessory: 'collar',
      secondaryAccessoryColor: '#bf903d',
      personalityTag: 'royal'
    },
    {
      id: 'cyber-mint-xiaoying',
      name: '青荧机猫·小荧',
      nameEn: 'Cyber Mint Xiaoying',
      author: 'WorkBuddy',
      source: 'plaza',
      shortCode: 'KC-AVCW9G',
      likes: 139,
      downloads: 2103,
      featured: true,
      furBase: '#e8f1f4',
      furSecondary: '#c9dde3',
      furShadow: '#bec6c8',
      bellyColor: '#f7fbfc',
      earOuter: '#344c5e',
      earInner: '#19b8a6',
      earTip: '#2d4151',
      pawColor: '#233645',
      pawPad: '#19b8a6',
      noseColor: '#f2a6b6',
      cheekColor: '#f492a6',
      blushAlways: true,
      outlineColor: '#524840',
      tailColor: '#c9dde3',
      tailTip: '#19b8a6',
      tailFluffy: false,
      tailStripes: false,
      eyeColor: '#19b8a6',
      eyeColorBottom: '#0e7c72',
      eyeColorRight: '#19b8a6',
      eyeColorRightBottom: '#0e7c72',
      pupilColor: '#10141e',
      eyeStyle: 'sparkle',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'smile',
      pattern: 'bicolor',
      patternColors: ['#e8f1f4', '#344c5e', '#19b8a6'],
      accessory: 'none',
      accessoryColor: '#19b8a6',
      accessoryLabel: '青荧能量耳/尾尖',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'sleek'
    },
    {
      id: 'lokumi-violet',
      name: '洛库咪',
      nameEn: 'Lokumi',
      author: '楹',
      source: 'plaza',
      shortCode: 'KC3D-SL5R4M',
      likes: 12,
      downloads: 136,
      featured: true,
      furBase: '#fbf9f4',
      furSecondary: '#f2ede4',
      furShadow: '#ceccc8',
      bellyColor: '#fbf9f4',
      earOuter: '#fbf9f4',
      earInner: '#f2bfc6',
      earTip: '#d8d6d2',
      pawColor: '#fbf9f4',
      pawPad: '#f2bfc6',
      noseColor: '#231c26',
      cheekColor: '#8d52ad',
      blushAlways: true,
      outlineColor: '#5c524a',
      tailColor: '#eacbfb',
      tailTip: '#eacbfb',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#b682ff',
      eyeColorBottom: '#956bd1',
      eyeColorRight: '#b682ff',
      eyeColorRightBottom: '#956bd1',
      pupilColor: '#101624',
      eyeStyle: 'sparkle',
      earShape: 'wide',
      faceShape: 'round',
      mouthShape: 'w',
      pattern: 'solid',
      patternColors: ['#fbf9f4', '#eacbfb', '#a976c1'],
      accessory: 'bow',
      accessoryColor: '#a976c1',
      accessoryLabel: '紫罗兰丝绒领结 + 爱心腮红',
      secondaryAccessory: 'heart-blush',
      secondaryAccessoryColor: '#b682ff',
      personalityTag: 'sweet'
    },
    {
      id: 'mocha-miumiu',
      name: 'miumiu',
      nameEn: 'Miumiu',
      author: 'CC',
      source: 'plaza',
      shortCode: 'KC-6RN3AR',
      likes: 15,
      downloads: 316,
      featured: true,
      furBase: '#8a7865',
      furSecondary: '#a4917b',
      furShadow: '#716253',
      bellyColor: '#ffffff',
      earOuter: '#766554',
      earInner: '#e4c7c6',
      earTip: '#28221e',
      pawColor: '#ffffff',
      pawPad: '#e4c7c6',
      noseColor: '#f09aa8',
      cheekColor: '#f4a4b6',
      blushAlways: true,
      outlineColor: '#4a3e35',
      tailColor: '#5e5043',
      tailTip: '#3a3028',
      tailFluffy: true,
      tailStripes: true,
      eyeColor: '#8b8644',
      eyeColorBottom: '#c2b560',
      eyeColorRight: '#8b8644',
      eyeColorRightBottom: '#c2b560',
      pupilColor: '#121316',
      eyeStyle: 'round',
      earShape: 'cat',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'tabby',
      patternColors: ['#8a7865', '#4d4035', '#ffffff'],
      accessory: 'none',
      accessoryColor: '#f7a8d4',
      accessoryLabel: '卷卷白胡须 · 奶油腮红',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'chubby'
    },
    {
      id: 'sakura-calico-king',
      name: '超萌三花大王 · 淡粉色',
      nameEn: 'Sakura Calico King',
      author: '小嘉爱小咪',
      source: 'plaza',
      shortCode: 'KC-UVADBG',
      likes: 5,
      downloads: 111,
      featured: false,
      furBase: '#fffaf3',
      furSecondary: '#f8f0e6',
      furShadow: '#d1cdc7',
      bellyColor: '#fffaf3',
      earOuter: '#f9b3c8',
      earInner: '#ffe3ec',
      earTip: '#d69aac',
      pawColor: '#fffaf3',
      pawPad: '#ffe3ec',
      noseColor: '#ff8fab',
      cheekColor: '#ff8fae',
      blushAlways: true,
      outlineColor: '#b08f99',
      tailColor: '#ffd0de',
      tailTip: '#f9b3c8',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#bfe6ff',
      eyeColorBottom: '#e8f7ff',
      eyeColorRight: '#bfe6ff',
      eyeColorRightBottom: '#e8f7ff',
      pupilColor: '#3d2a45',
      eyeStyle: 'sparkle',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'smile',
      pattern: 'calico',
      patternColors: ['#fffaf3', '#ffd0de', '#f9b3c8'],
      accessory: 'crown',
      accessoryColor: '#f7c948',
      accessoryLabel: '金色珍珠小皇冠 + 粉色大珍珠蝴蝶结铃铛',
      secondaryAccessory: 'bell',
      secondaryAccessoryColor: '#ffd0de',
      personalityTag: 'royal'
    },
    {
      id: 'sakura-berry-cat',
      name: '粉猫',
      nameEn: 'Pink Berry Cat',
      author: '桃桃',
      source: 'plaza',
      shortCode: 'KC3D-LL9ZE2',
      likes: 4,
      downloads: 108,
      featured: false,
      furBase: '#f9d3e0',
      furSecondary: '#f9cada',
      furShadow: '#ccadb8',
      bellyColor: '#f9d3e0',
      earOuter: '#f476a3',
      earInner: '#f4c0c7',
      earTip: '#d2658c',
      pawColor: '#ff8097',
      pawPad: '#f4c0c7',
      noseColor: '#ec6e80',
      cheekColor: '#ff3b67',
      blushAlways: true,
      outlineColor: '#524840',
      tailColor: '#f476a3',
      tailTip: '#f476a3',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#cde8b5',
      eyeColorBottom: '#a8be94',
      eyeColorRight: '#f4a4c0',
      eyeColorRightBottom: '#c8869d',
      pupilColor: '#10141e',
      eyeStyle: 'sparkle',
      earShape: 'wide',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'siamese',
      patternColors: ['#f9d3e0', '#f476a3'],
      accessory: 'halo',
      accessoryColor: '#ff8097',
      accessoryLabel: '草莓粉天使光环 + 薄荷绿领结 + 爱心腮红',
      secondaryAccessory: 'bow',
      secondaryAccessoryColor: '#cde8b5',
      personalityTag: 'sweet'
    },
    {
      id: 'kiwi-matcha-ragdoll',
      name: '猕猴桃布偶猫',
      nameEn: 'Kiwi Matcha Ragdoll',
      author: '兮诺',
      source: 'plaza',
      shortCode: 'KC-QJYXSA',
      likes: 9,
      downloads: 188,
      featured: false,
      furBase: '#f8f9ee',
      furSecondary: '#fdfef8',
      furShadow: '#cbccc3',
      bellyColor: '#f8f9ee',
      earOuter: '#abcf53',
      earInner: '#f6c3cf',
      earTip: '#93b247',
      pawColor: '#ffffff',
      pawPad: '#f6c3cf',
      noseColor: '#e98aa0',
      cheekColor: '#f696aa',
      blushAlways: true,
      outlineColor: '#524840',
      tailColor: '#abcf53',
      tailTip: '#93b845',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#8fe3f5',
      eyeColorBottom: '#3fa9cc',
      eyeColorRight: '#8fe3f5',
      eyeColorRightBottom: '#3fa9cc',
      pupilColor: '#10141e',
      eyeStyle: 'sparkle',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'w',
      pattern: 'siamese',
      patternColors: ['#f8f9ee', '#abcf53', '#c3d98a'],
      accessory: 'kiwi_clip',
      accessoryColor: '#abcf53',
      accessoryLabel: '立体猕猴桃切片发夹',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'chubby'
    },
    {
      id: 'dopamine-mint-cat',
      name: '多巴胺 咪',
      nameEn: 'Dopamine Mint',
      author: '酸汤肥刘',
      source: 'plaza',
      shortCode: 'KC3D-ZY24DC',
      likes: 1,
      downloads: 182,
      featured: false,
      furBase: '#a6f2e3',
      furSecondary: '#adede0',
      furShadow: '#88c6ba',
      bellyColor: '#a6f2e3',
      earOuter: '#3b0aff',
      earInner: '#c2c6ff',
      earTip: '#3309db',
      pawColor: '#ece383',
      pawPad: '#c2c6ff',
      noseColor: '#ec6e80',
      cheekColor: '#f75f7d',
      blushAlways: true,
      outlineColor: '#524840',
      tailColor: '#efc2c4',
      tailTip: '#efc2c4',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#31b2f2',
      eyeColorBottom: '#2892c6',
      eyeColorRight: '#31eff2',
      eyeColorRightBottom: '#28c4c6',
      pupilColor: '#101624',
      eyeStyle: 'sparkle',
      earShape: 'cat',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'siamese',
      patternColors: ['#a6f2e3', '#efc2c4', '#3b0aff'],
      accessory: 'sprout',
      accessoryColor: '#66cc52',
      accessoryLabel: '幸运小发芽 + 蓝宝石珍珠项链 + 爱心腮红',
      secondaryAccessory: 'pearl_necklace',
      secondaryAccessoryColor: '#7fa8eb',
      personalityTag: 'playful'
    },
    {
      id: 'celadon-blue-wizard',
      name: '青瓷蓝',
      nameEn: 'Celadon Wizard',
      author: '青瓷蓝',
      source: 'plaza',
      shortCode: 'KC3D-VTFQSU',
      likes: 57,
      downloads: 1497,
      featured: false,
      furBase: '#e8f2fd',
      furSecondary: '#e8f2fd',
      furShadow: '#bec6cf',
      bellyColor: '#e8f2fd',
      earOuter: '#8dbcf4',
      earInner: '#f4c0c7',
      earTip: '#79a2d2',
      pawColor: '#e8f2fd',
      pawPad: '#f4c0c7',
      noseColor: '#ec6e80',
      cheekColor: '#f75f7d',
      blushAlways: true,
      outlineColor: '#524840',
      tailColor: '#8dbcf4',
      tailTip: '#8dbcf4',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#31b2f2',
      eyeColorBottom: '#2892c6',
      eyeColorRight: '#31eff2',
      eyeColorRightBottom: '#28c4c6',
      pupilColor: '#101624',
      eyeStyle: 'sparkle',
      earShape: 'cat',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'bicolor',
      patternColors: ['#e8f2fd', '#8dbcf4'],
      accessory: 'witch_hat',
      accessoryColor: '#2d214a',
      accessoryLabel: '星夜小巫师帽 + 金丝圆框眼镜',
      secondaryAccessory: 'glasses',
      secondaryAccessoryColor: '#e6be5a',
      personalityTag: 'wizard'
    },
    {
      id: 'ice-snow-princess',
      name: '冰雪公主',
      nameEn: 'Ice Snow Princess',
      author: '爱吃面包sstg',
      source: 'plaza',
      shortCode: 'KC3D-6PBPTX',
      likes: 6,
      downloads: 56,
      featured: false,
      furBase: '#f6f0e6',
      furSecondary: '#f6f0e6',
      furShadow: '#cac5bd',
      bellyColor: '#f6f0e6',
      earOuter: '#3c3634',
      earInner: '#f4c0c7',
      earTip: '#342e2d',
      pawColor: '#f6f0e6',
      pawPad: '#f4c0c7',
      noseColor: '#c36f7c',
      cheekColor: '#f492a6',
      blushAlways: false,
      outlineColor: '#524840',
      tailColor: '#669dd1',
      tailTip: '#bdc7d1',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#e9eff2',
      eyeColorBottom: '#bfc4c6',
      eyeColorRight: '#00b4f0',
      eyeColorRightBottom: '#0094c5',
      pupilColor: '#101624',
      eyeStyle: 'sparkle',
      earShape: 'cat',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'calico',
      patternColors: ['#f6f0e6', '#7dc8e8', '#398db1'],
      accessory: 'crown',
      accessoryColor: '#8fd8ff',
      accessoryLabel: '冰雪星月皇冠 + 雪花项链',
      secondaryAccessory: 'snowflake_collar',
      secondaryAccessoryColor: '#cfebff',
      personalityTag: 'royal'
    },
    {
      id: 'starry-night-fei',
      name: '星夜小菲',
      nameEn: 'Starry Night Fei',
      author: '嘿麻糬',
      source: 'plaza',
      shortCode: 'KC-ENPSVT',
      likes: 0,
      downloads: 14,
      featured: false,
      furBase: '#2e2f7e',
      furSecondary: '#2e2f7e',
      furShadow: '#262767',
      bellyColor: '#2e2f7e',
      earOuter: '#3a3f9a',
      earInner: '#6e7fd6',
      earTip: '#a9baf2',
      pawColor: '#3a3d92',
      pawPad: '#6e7fd6',
      noseColor: '#2e2f7e',
      cheekColor: '#f492a6',
      blushAlways: false,
      outlineColor: '#524840',
      tailColor: '#3c4596',
      tailTip: '#afc8f2',
      tailFluffy: false,
      tailStripes: false,
      eyeColor: '#e3b814',
      eyeColorBottom: '#fff39a',
      eyeColorRight: '#e3b814',
      eyeColorRightBottom: '#fff39a',
      pupilColor: '#3a2a05',
      eyeStyle: 'sleepy',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'none',
      pattern: 'gradient',
      patternColors: ['#2e2f7e', '#6e7fd6', '#a9baf2'],
      accessory: 'lantern_collar',
      accessoryColor: '#6f9bea',
      accessoryLabel: '银框蓝光十字小灯笼项圈',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'sleepy'
    },
    {
      id: 'cyber-night-blade',
      name: '电竞小猫-极夜刃',
      nameEn: 'Cyber Night Blade',
      author: '狼人',
      source: 'plaza',
      shortCode: 'KC-7CAN5S',
      likes: 17,
      downloads: 242,
      featured: false,
      furBase: '#0d1117',
      furSecondary: '#141b24',
      furShadow: '#0b0e13',
      bellyColor: '#16202b',
      earOuter: '#0d1117',
      earInner: '#8fe9ff',
      earTip: '#5fe6ff',
      pawColor: '#0d1117',
      pawPad: '#8fe9ff',
      noseColor: '#6fe9ff',
      cheekColor: '#ff4fa3',
      blushAlways: false,
      outlineColor: '#3e6b85',
      tailColor: '#0d1117',
      tailTip: '#8af2ff',
      tailFluffy: false,
      tailStripes: true,
      eyeColor: '#0b2a3a',
      eyeColorBottom: '#7df3ff',
      eyeColorRight: '#0b2a3a',
      eyeColorRightBottom: '#7df3ff',
      pupilColor: '#020a10',
      eyeStyle: 'sleepy',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'w',
      pattern: 'tabby',
      patternColors: ['#0d1117', '#5fe6ff', '#ff4fa3'],
      accessory: 'none',
      accessoryColor: '#5fe6ff',
      accessoryLabel: '冰蓝赛博光带纹路',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'long'
    },
    {
      id: 'tangerine-scarf-ginger',
      name: '小橘猫',
      nameEn: 'Tangerine Ginger',
      author: '小睡',
      source: 'plaza',
      shortCode: 'KC3D-B6DUEZ',
      likes: 3,
      downloads: 56,
      featured: false,
      furBase: '#f2a15a',
      furSecondary: '#f8c583',
      furShadow: '#c6844a',
      bellyColor: '#f2a15a',
      earOuter: '#e8914a',
      earInner: '#f7bfa8',
      earTip: '#c9622b',
      pawColor: '#f2a15a',
      pawPad: '#f7bfa8',
      noseColor: '#e86f6f',
      cheekColor: '#f69680',
      blushAlways: true,
      outlineColor: '#6b4326',
      tailColor: '#e8914a',
      tailTip: '#d9752b',
      tailFluffy: false,
      tailStripes: true,
      eyeColor: '#6fb63f',
      eyeColorBottom: '#f8df6b',
      eyeColorRight: '#6fb63f',
      eyeColorRightBottom: '#f8df6b',
      pupilColor: '#3a2418',
      eyeStyle: 'sparkle',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'w',
      pattern: 'tabby',
      patternColors: ['#f2a15a', '#d9752b', '#f8c583'],
      accessory: 'scarf',
      accessoryColor: '#cc2a2a',
      accessoryLabel: '头顶小橘子 + 毛茸茸红色毛线围巾',
      secondaryAccessory: 'tangerine',
      secondaryAccessoryColor: '#ff9f43',
      personalityTag: 'cozy'
    },
    {
      id: 'honey-tiger-cub',
      name: '优雅小脑斧',
      nameEn: 'Honey Tiger Cub',
      author: 'vickieeetomato',
      source: 'plaza',
      shortCode: 'KC-UVY27J',
      likes: 7,
      downloads: 91,
      featured: false,
      furBase: '#fbc163',
      furSecondary: '#f5b34e',
      furShadow: '#ce9e51',
      bellyColor: '#fff9ea',
      earOuter: '#7f634f',
      earInner: '#eed1bd',
      earTip: '#fbc163',
      pawColor: '#fff9ea',
      pawPad: '#eed1bd',
      noseColor: '#ee776d',
      cheekColor: '#f492a6',
      blushAlways: false,
      outlineColor: '#2a1c0f',
      tailColor: '#fbc163',
      tailTip: '#1f1710',
      tailFluffy: true,
      tailStripes: true,
      eyeColor: '#ffd9e0',
      eyeColorBottom: '#fdf6e7',
      eyeColorRight: '#ffd9e0',
      eyeColorRightBottom: '#fdf6e7',
      pupilColor: '#0d0908',
      eyeStyle: 'sparkle',
      earShape: 'round',
      faceShape: 'round',
      mouthShape: 'w',
      pattern: 'spotted',
      patternColors: ['#fbc163', '#1f1710', '#fff9ea'],
      accessory: 'none',
      accessoryColor: '#fbc163',
      accessoryLabel: '圆润小虎耳 · 优雅虎纹',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'playful'
    },
    {
      id: 'juicy-peach-cat',
      name: '蜜桃猫',
      nameEn: 'Juicy Peach Cat',
      author: 'human01._01',
      source: 'plaza',
      shortCode: 'KC3D-6C2EBT',
      likes: 5,
      downloads: 23,
      featured: false,
      furBase: '#ffdab9',
      furSecondary: '#ffdab9',
      furShadow: '#d1b398',
      bellyColor: '#ffc8a0',
      earOuter: '#ffdab9',
      earInner: '#ffb6c1',
      earTip: '#dbbb9f',
      pawColor: '#ffd2aa',
      pawPad: '#ffb6c1',
      noseColor: '#f29aa8',
      cheekColor: '#f492a6',
      blushAlways: false,
      outlineColor: '#524840',
      tailColor: '#ff7f50',
      tailTip: '#ff7f50',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#daa520',
      eyeColorBottom: '#b3871a',
      eyeColorRight: '#daa520',
      eyeColorRightBottom: '#b3871a',
      pupilColor: '#0e0e10',
      eyeStyle: 'sparkle',
      earShape: 'wide',
      faceShape: 'round',
      mouthShape: 'w',
      pattern: 'tuxedo',
      patternColors: ['#ffdab9', '#ffc8a0', '#ff7f50'],
      accessory: 'leaf',
      accessoryColor: '#66cc52',
      accessoryLabel: '蜜桃嫩叶（水果治愈系）',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'chubby'
    },
    {
      id: 'lucky-calico-zhaocai',
      name: '招财',
      nameEn: 'Lucky Zhaocai',
      author: '沫沫',
      source: 'plaza',
      shortCode: 'KC-6AQ69Z',
      likes: 56,
      downloads: 684,
      featured: false,
      furBase: '#f7f1e6',
      furSecondary: '#eadfcc',
      furShadow: '#cbc6bd',
      bellyColor: '#fffbf2',
      earOuter: '#8a5a32',
      earInner: '#e7a6a0',
      earTip: '#2b2422',
      pawColor: '#fdfaf3',
      pawPad: '#e7a6a0',
      noseColor: '#e48f9b',
      cheekColor: '#f0a096',
      blushAlways: true,
      outlineColor: '#78685a',
      tailColor: '#8a5a32',
      tailTip: '#2b2422',
      tailFluffy: true,
      tailStripes: true,
      eyeColor: '#f2c14e',
      eyeColorBottom: '#d08a22',
      eyeColorRight: '#f2c14e',
      eyeColorRightBottom: '#d08a22',
      pupilColor: '#231e1b',
      eyeStyle: 'round',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'w',
      pattern: 'calico',
      patternColors: ['#f7f1e6', '#8a5a32', '#2b2422'],
      accessory: 'bow',
      accessoryColor: '#e7b340',
      accessoryLabel: '招财金蝴蝶结项圈',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'lucky'
    },
    {
      id: 'curly-twins-devon',
      name: '卷卷双生',
      nameEn: 'Curly Twins',
      author: '大人',
      source: 'plaza',
      shortCode: 'KC-V7KF4Q',
      likes: 7,
      downloads: 132,
      featured: false,
      furBase: '#f2e7d5',
      furSecondary: '#e3d3bc',
      furShadow: '#c6bdaf',
      bellyColor: '#fbf4e8',
      earOuter: '#4c4b58',
      earInner: '#d9afa6',
      earTip: '#3a3947',
      pawColor: '#4c4b58',
      pawPad: '#d9afa6',
      noseColor: '#d98c96',
      cheekColor: '#f096a0',
      blushAlways: true,
      outlineColor: '#4c4b58',
      tailColor: '#5b5c68',
      tailTip: '#3a3947',
      tailFluffy: true,
      tailStripes: false,
      eyeColor: '#4e9fa6',
      eyeColorBottom: '#8fd2cb',
      eyeColorRight: '#7fb85f',
      eyeColorRightBottom: '#b9dc8e',
      pupilColor: '#1e2129',
      eyeStyle: 'round',
      earShape: 'wide',
      faceShape: 'yuumi',
      mouthShape: 'w',
      pattern: 'siamese',
      patternColors: ['#f2e7d5', '#4c4b58'],
      accessory: 'beret',
      accessoryColor: '#f2c14e',
      accessoryLabel: '暖黄法式贝雷帽 + 红色领结 + 爱心腮红',
      secondaryAccessory: 'bow',
      secondaryAccessoryColor: '#c9505c',
      personalityTag: 'artistic'
    },
    {
      id: 'mondrian-pop-cat',
      name: '蒙德里安猫',
      nameEn: 'Mondrian Pop Cat',
      author: '南风',
      source: 'plaza',
      shortCode: 'KC3D-78DTC4',
      likes: 2,
      downloads: 12,
      featured: false,
      furBase: '#ffcf57',
      furSecondary: '#ffcf57',
      furShadow: '#d1aa47',
      bellyColor: '#ffcf57',
      earOuter: '#3f6ae9',
      earInner: '#fffafa',
      earTip: '#365bc8',
      pawColor: '#ffffff',
      pawPad: '#fffafa',
      noseColor: '#ef95a2',
      cheekColor: '#f498a8',
      blushAlways: false,
      outlineColor: '#4f4640',
      tailColor: '#e9bb3f',
      tailTip: '#ff5c5c',
      tailFluffy: false,
      tailStripes: false,
      eyeColor: '#4f85f3',
      eyeColorBottom: '#416dc7',
      eyeColorRight: '#ff4242',
      eyeColorRightBottom: '#d13636',
      pupilColor: '#101412',
      eyeStyle: 'sleepy',
      earShape: 'cat',
      faceShape: 'round',
      mouthShape: 'none',
      pattern: 'calico',
      patternColors: ['#ffcf57', '#f72b2b', '#3f6ae9'],
      accessory: 'bow',
      accessoryColor: '#ce0d0d',
      accessoryLabel: '红白波普领结',
      secondaryAccessory: null,
      secondaryAccessoryColor: null,
      personalityTag: 'tiny'
    }
  ];

  // =========================================================================
  // 2. MATH & COLOR UTILITIES
  // =========================================================================
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= TWO_PI;
    while (a <= -Math.PI) a += TWO_PI;
    return a;
  }

  function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') return { r: 128, g: 128, b: 128 };
    var s = hex.charAt(0) === '#' ? hex.slice(1) : hex;
    if (s.length === 3) {
      s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    }
    var n = parseInt(s, 16);
    if (isNaN(n)) return { r: 128, g: 128, b: 128 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, alpha) {
    var c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + clamp(alpha, 0, 1).toFixed(3) + ')';
  }

  function luma(hex) {
    var c = hexToRgb(hex);
    return (0.299 * c.r + 0.587 * c.g + 0.114 * c.b) / 255;
  }

  function isDarkCoat(cat) {
    return luma(cat.furBase) < 0.34;
  }

  function getCat(index) {
    if (index && typeof index === 'object' && index.furBase) return index;
    var idx = typeof index === 'number' ? index : 0;
    var len = ROSTER.length;
    idx = ((Math.floor(idx) % len) + len) % len;
    return ROSTER[idx];
  }

  function getVoiceProfile(cat, shapeSize) {
    var c = getCat(cat);
    var sz = typeof shapeSize === 'number' ? shapeSize : 3;
    if (sz <= 1) return 'kitten';
    var tag = c.personalityTag || '';
    if (sz >= 4 && (tag === 'long' || c.id === 'classic' || c.id === 'cyber-night-blade')) {
      return 'long';
    }
    if (tag === 'tiny') return sz <= 2 ? 'kitten' : 'sweet';
    if (tag === 'playful' || tag === 'sweet' || tag === 'sleek' || tag === 'wizard') {
      return 'sweet';
    }
    if (tag === 'fluffy' || tag === 'gentleman' || tag === 'sleepy') {
      return 'fluffy';
    }
    if (tag === 'chubby' || tag === 'cozy' || tag === 'lucky' || tag === 'royal' || tag === 'artistic') {
      return 'plush';
    }
    if (tag === 'agile') return sz >= 4 ? 'long' : 'sweet';
    if (sz <= 3) return 'sweet';
    if (sz === 4) return 'plush';
    return 'fluffy';
  }

  // =========================================================================
  // 3. REUSABLE OFFSCREEN SCRATCH CANVASES (Zero Per-Frame Allocation)
  // =========================================================================
  var scratchPool = {
    body: null,
    mask: null
  };

  function getScratch(slot, minW, minH) {
    if (typeof document === 'undefined') return null;
    var entry = scratchPool[slot];
    if (!entry) {
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(256, Math.ceil(minW));
      canvas.height = Math.max(256, Math.ceil(minH));
      var ctx2d = canvas.getContext('2d');
      entry = { canvas: canvas, ctx: ctx2d };
      scratchPool[slot] = entry;
    } else if (entry.canvas.width < minW || entry.canvas.height < minH) {
      entry.canvas.width = Math.max(entry.canvas.width, Math.ceil(minW * 1.25));
      entry.canvas.height = Math.max(entry.canvas.height, Math.ceil(minH * 1.25));
    }
    return entry;
  }

  function getRenderScale(ctx) {
    if (ctx && typeof ctx.getTransform === 'function') {
      var m = ctx.getTransform();
      var s = Math.hypot(m.a, m.b);
      if (s > 0.1) return clamp(s, 1, 2.25);
    }
    return 1.5;
  }

  // =========================================================================
  // 4. SOFT-BODY ELASTIC SPINE KINEMATICS
  // =========================================================================
  function cellToLocal(cx, cy, rotShape, cellSize) {
    return {
      x: (cx - (rotShape.width - 1) * 0.5) * cellSize,
      y: (cy - (rotShape.height - 1) * 0.5) * cellSize
    };
  }

  function computeSkeleton(rotShape, cellSize, bendX, bendY, time, grabT) {
    var spineOrder = rotShape.spineOrder && rotShape.spineOrder.length
      ? rotShape.spineOrder
      : (rotShape.cells || [[0, 0]]);
    var branchCells = rotShape.branchCells || [];
    var N = spineOrder.length;
    var gt = clamp((typeof grabT === 'number' && isFinite(grabT)) ? grabT : 0.5, 0.08, 0.92);
    var maxArm = Math.max(gt, 1 - gt);
    var spinePts = new Array(N);
    var cellMap = {};
    var i, j, c, base, w, pt;

    for (i = 0; i < N; i++) {
      c = spineOrder[i];
      base = cellToLocal(c[0], c[1], rotShape, cellSize);
      if (N === 1) {
        w = 0.24;
      } else {
        var t = i / (N - 1);
        var dist = Math.abs(t - gt);
        w = Math.pow(dist / maxArm, 1.35) * 1.45;
      }
      pt = {
        cx: c[0],
        cy: c[1],
        restX: base.x,
        restY: base.y,
        x: base.x + bendX * w,
        y: base.y + bendY * w,
        w: w
      };
      spinePts[i] = pt;
      cellMap[c[0] + ',' + c[1]] = pt;
    }

    // Subdivide spine segments into smooth rubber-hose curve samples along continuous t in [0, 1]
    var SUB = 4;
    var curvePts;
    if (N === 1) {
      curvePts = [{
        x: spinePts[0].x,
        y: spinePts[0].y,
        restX: spinePts[0].restX,
        restY: spinePts[0].restY,
        t: 0,
        w: spinePts[0].w
      }];
    } else {
      curvePts = [];
      for (i = 0; i < N - 1; i++) {
        var pA = spinePts[i];
        var pB = spinePts[i + 1];
        var maxK = (i === N - 2) ? SUB : (SUB - 1);
        for (var k = 0; k <= maxK; k++) {
          var u = k / SUB;
          var ct = (i + u) / (N - 1);
          var cdist = Math.abs(ct - gt);
          var cw = Math.pow(cdist / maxArm, 1.35) * 1.45;
          var rx = lerp(pA.restX, pB.restX, u);
          var ry = lerp(pA.restY, pB.restY, u);
          curvePts.push({
            x: rx + bendX * cw,
            y: ry + bendY * cw,
            restX: rx,
            restY: ry,
            t: ct,
            w: cw
          });
        }
      }
    }

    // Track true 90-degree turn joints along rest spine for snug haunch rounding
    var cornerMask = new Array(N);
    for (i = 0; i < N; i++) {
      if (i > 0 && i < N - 1) {
        var d1x = spineOrder[i][0] - spineOrder[i - 1][0];
        var d1y = spineOrder[i][1] - spineOrder[i - 1][1];
        var d2x = spineOrder[i + 1][0] - spineOrder[i][0];
        var d2y = spineOrder[i + 1][1] - spineOrder[i][1];
        cornerMask[i] = (d1x * d2y - d1y * d2x) !== 0;
      } else {
        cornerMask[i] = false;
      }
    }

    var branchPts = new Array(branchCells.length);
    for (i = 0; i < branchCells.length; i++) {
      c = branchCells[i];
      base = cellToLocal(c[0], c[1], rotShape, cellSize);
      var bestIdx = 0;
      var bestDist = Infinity;
      for (j = 0; j < N; j++) {
        var d = Math.abs(c[0] - spineOrder[j][0]) + Math.abs(c[1] - spineOrder[j][1]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = j;
        }
      }
      w = spinePts[bestIdx].w;
      pt = {
        cx: c[0],
        cy: c[1],
        restX: base.x,
        restY: base.y,
        x: base.x + bendX * w,
        y: base.y + bendY * w,
        w: w,
        parentIdx: bestIdx,
        parent: spinePts[bestIdx]
      };
      branchPts[i] = pt;
      cellMap[c[0] + ',' + c[1]] = pt;
    }

    // Detect 2x2 quads (O4, P5) so interior stays lushly solid without pinholes
    var quads = [];
    var allPts = spinePts.concat(branchPts);
    for (i = 0; i < allPts.length; i++) {
      var a = allPts[i];
      var b = cellMap[(a.cx + 1) + ',' + a.cy];
      var d2 = cellMap[(a.cx + 1) + ',' + (a.cy + 1)];
      var e = cellMap[a.cx + ',' + (a.cy + 1)];
      if (b && d2 && e) {
        quads.push([a, b, d2, e]);
      }
    }

    // Head position & upright cute orientation (NEVER upside-down 180 deg!)
    // Horizontals get a playful ~+-14 deg tilt; vertical up/down stay 100% right-side-up;
    // rubber-hose bending adds an organic local spine tangent lean (+-0.28 rad).
    var headPos = spinePts[0];
    var headAngle = 0;
    var neckDirX = 0;
    var neckDirY = 1;
    var spineBodyAngle = 0;
    var isHeadDown = false;
    var isO4 = rotShape.size === 4 && rotShape.width === 2 && rotShape.height === 2 && rotShape.poseType === 'curl';
    if (N === 1) {
      headAngle = clamp(bendX / Math.max(1, cellSize) * 0.22, -0.28, 0.28);
    } else {
      var neck = spinePts[1];
      var restDx = headPos.restX - neck.restX;
      var restDy = headPos.restY - neck.restY;
      var rawRestHeadAngle = Math.atan2(restDy, restDx) + HALF_PI;
      var baseHeadAngle = clamp(Math.sin(rawRestHeadAngle) * 0.24, -0.36, 0.36);

      // Local spine tangent lean right at the head so it bows organically into C-curves & J-whips
      var localNeck = curvePts[Math.min(2, curvePts.length - 1)];
      var bentDx = headPos.x - localNeck.x;
      var bentDy = headPos.y - localNeck.y;
      var restLocalDx = headPos.restX - localNeck.restX;
      var restLocalDy = headPos.restY - localNeck.restY;
      var tangentDelta = 0;
      if (Math.hypot(bentDx, bentDy) > 0.5 && Math.hypot(restLocalDx, restLocalDy) > 0.5) {
        tangentDelta = wrapAngle(Math.atan2(bentDy, bentDx) - Math.atan2(restLocalDy, restLocalDx));
      }
      var bendLean = clamp(tangentDelta, -0.28, 0.28);
      // Keep rest strictly inside [-0.36, +0.36] and motion cleanly upright (never > 27 deg, far below 62 deg)
      headAngle = clamp(baseHeadAngle + bendLean, -0.46, 0.46);

      var ndx = neck.x - headPos.x;
      var ndy = neck.y - headPos.y;
      var ndLen = Math.hypot(ndx, ndy) || 1;
      neckDirX = ndx / ndLen;
      neckDirY = ndy / ndLen;
      spineBodyAngle = Math.atan2(neckDirY, neckDirX) - HALF_PI;
      isHeadDown = restDy > cellSize * 0.25;
    }

    // Tail position & tangent direction (sampled from smooth bent curve)
    var tailPos = spinePts[N - 1];
    var tailAngle = 0;
    var tailTurnSign = 1;
    if (N === 1) {
      tailAngle = Math.PI * 0.25;
      tailTurnSign = 1;
    } else {
      var prevCurve = curvePts[Math.max(0, curvePts.length - 3)];
      tailAngle = Math.atan2(tailPos.y - prevCurve.y, tailPos.x - prevCurve.x);
      if (N >= 3) {
        var prev = spinePts[N - 2];
        var p2 = spinePts[N - 3];
        var v1x = prev.x - p2.x;
        var v1y = prev.y - p2.y;
        var v2x = tailPos.x - prev.x;
        var v2y = tailPos.y - prev.y;
        var cross = v1x * v2y - v1y * v2x;
        if (Math.abs(cross) > 1) {
          tailTurnSign = cross > 0 ? 1 : -1;
        }
      }
    }

    // Determine elbow/belly side for stretched paws & hugged props
    var bellySide = 1;
    if (N >= 3) {
      var u1x = spinePts[1].x - spinePts[0].x;
      var u1y = spinePts[1].y - spinePts[0].y;
      var u2x = spinePts[N - 1].x - spinePts[1].x;
      var u2y = spinePts[N - 1].y - spinePts[1].y;
      var cr = u1x * u2y - u1y * u2x;
      if (Math.abs(cr) > 1) bellySide = cr > 0 ? 1 : -1;
    }

    // Compute prop hug anchor cleanly away from head eyes
    var propAnchor = null;
    if (branchPts.length === 1) {
      propAnchor = {
        x: lerp(branchPts[0].parent.x, branchPts[0].x, 0.56),
        y: lerp(branchPts[0].parent.y, branchPts[0].y, 0.56),
        angle: headAngle
      };
    } else if (branchPts.length >= 2) {
      propAnchor = {
        x: spinePts[Math.min(1, N - 1)].x,
        y: spinePts[Math.min(1, N - 1)].y,
        angle: headAngle
      };
    } else if (N >= 3) {
      var chest = spinePts[1];
      var nextPt = spinePts[2];
      var tx = nextPt.x - headPos.x;
      var ty = nextPt.y - headPos.y;
      var tLen = Math.hypot(tx, ty) || 1;
      var nx = (-ty / tLen) * bellySide;
      var ny = (tx / tLen) * bellySide;
      propAnchor = {
        x: lerp(headPos.x, chest.x, 0.72) + nx * cellSize * 0.14,
        y: lerp(headPos.y, chest.y, 0.72) + ny * cellSize * 0.14,
        angle: headAngle
      };
    } else if (N === 2) {
      propAnchor = {
        x: lerp(spinePts[0].x, spinePts[1].x, 0.58),
        y: lerp(spinePts[0].y, spinePts[1].y, 0.58),
        angle: headAngle
      };
    } else {
      propAnchor = {
        x: headPos.x,
        y: headPos.y + cellSize * 0.30,
        angle: headAngle
      };
    }

    var tailSway = Math.sin(time * 2.1 + (rotShape.size || 1) * 0.7) * 0.08;

    return {
      N: N,
      spinePts: spinePts,
      curvePts: curvePts,
      spineSub: SUB,
      cornerMask: cornerMask,
      branchPts: branchPts,
      quads: quads,
      headPos: headPos,
      headAngle: headAngle,
      neckDirX: neckDirX,
      neckDirY: neckDirY,
      spineBodyAngle: spineBodyAngle,
      isHeadDown: isHeadDown,
      tailPos: tailPos,
      tailAngle: tailAngle,
      tailTurnSign: tailTurnSign,
      tailSway: tailSway,
      bellySide: bellySide,
      propAnchor: propAnchor,
      isO4: isO4,
      poseType: rotShape.poseType || 'loaf'
    };
  }

  // =========================================================================
  // 5. SHARED SILHOUETTE GEOMETRY (Body, Ears, Tail, Paws, Props)
  // =========================================================================
  function strokeSmoothSpine(ctx, pts, lineWidth) {
    var M = pts.length;
    if (M < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    if (M === 2) {
      ctx.lineTo(pts[1].x, pts[1].y);
    } else {
      // Smooth Catmull-Rom cubic Bezier spline passing strictly through every bent spine point
      for (var i = 0; i < M - 1; i++) {
        var p0 = pts[i > 0 ? i - 1 : 0];
        var p1 = pts[i];
        var p2 = pts[i + 1];
        var p3 = pts[i + 2 < M ? i + 2 : M - 1];
        var cp1x = p1.x + (p2.x - p0.x) / 6;
        var cp1y = p1.y + (p2.y - p0.y) / 6;
        var cp2x = p2.x - (p3.x - p1.x) / 6;
        var cp2y = p2.y - (p3.y - p1.y) / 6;
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, p2.x, p2.y);
      }
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(1, lineWidth);
    ctx.stroke();
  }

  function sampleCurve(pts, frac) {
    var M = pts.length;
    if (M === 0) return { x: 0, y: 0, angle: 0 };
    if (M === 1) return { x: pts[0].x, y: pts[0].y, angle: 0 };
    var f = clamp(frac, 0, 1) * (M - 1);
    var idx = Math.min(Math.floor(f), M - 2);
    var lt = f - idx;
    var p1 = pts[idx];
    var p2 = pts[idx + 1];
    var prev = pts[Math.max(0, idx - 1)];
    var next = pts[Math.min(M - 1, idx + 2)];
    var tx = (next.x - prev.x);
    var ty = (next.y - prev.y);
    if (Math.hypot(tx, ty) < 0.01) {
      tx = p2.x - p1.x;
      ty = p2.y - p1.y;
    }
    return {
      x: lerp(p1.x, p2.x, lt),
      y: lerp(p1.y, p2.y, lt),
      angle: Math.atan2(ty, tx)
    };
  }

  function getStretchPawAnchors(skel, cellSize) {
    // Anchor outstretched front paws cleanly along the torso shoulders (never on the cheek!)
    if (skel.N < 2) return [];
    var cPts = skel.curvePts || skel.spinePts;
    var p0 = skel.spinePts[0];
    var p1 = skel.spinePts[1];
    var ux = p1.x - p0.x;
    var uy = p1.y - p0.y;
    var uLen = Math.hypot(ux, uy) || 1;
    ux /= uLen;
    uy /= uLen;
    var side = skel.bellySide || 1;
    var nx = -uy * side;
    var ny = ux * side;
    var baseAng = Math.atan2(ny, nx) + HALF_PI;
    var s1 = sampleCurve(cPts, 0.62 / Math.max(1, skel.N - 1));
    var s2 = sampleCurve(cPts, 0.94 / Math.max(1, skel.N - 1));
    return [
      {
        x: s1.x + nx * cellSize * 0.45,
        y: s1.y + ny * cellSize * 0.45,
        angle: baseAng - side * 0.12,
        rx: cellSize * 0.165,
        ry: cellSize * 0.125,
        pawSize: cellSize * 0.145
      },
      {
        x: s2.x + nx * cellSize * 0.42,
        y: s2.y + ny * cellSize * 0.42,
        angle: baseAng + side * 0.08,
        rx: cellSize * 0.155,
        ry: cellSize * 0.12,
        pawSize: cellSize * 0.14
      }
    ];
  }

  function roundedRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function traceEarPath(ctx, side, headR, earShape, expand) {
    // side: -1 left, +1 right. Local head coords: -Y is top of head
    var ex = expand || 0;
    var baseX = side * headR * 0.52;
    var baseY = -headR * 0.54;
    if (earShape === 'round') {
      // Cute rounded tiger/bear cub ears
      var cx = side * headR * 0.66;
      var cy = -headR * 0.72;
      var rad = Math.max(1, headR * 0.30 + ex);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, TWO_PI);
      return { tipX: cx, tipY: cy - rad * 0.3, innerX: cx, innerY: cy, innerR: headR * 0.17 };
    }

    var tipW = earShape === 'wide' ? 0.90 : (earShape === 'tall' ? 0.78 : 0.80);
    var tipH = earShape === 'tall' ? 1.24 : (earShape === 'wide' ? 1.04 : 1.12);
    var outBaseX = side * headR * (earShape === 'wide' ? 0.92 : 0.84) + side * ex * 0.85;
    var inBaseX = side * headR * 0.22 - side * ex * 0.65;
    var tipX = side * headR * tipW + side * ex * 0.55;
    var tipY = -headR * tipH - ex * 1.15;

    ctx.beginPath();
    ctx.moveTo(inBaseX, baseY + headR * 0.08 + ex * 0.3);
    ctx.quadraticCurveTo(
      side * headR * (tipW * 0.58),
      -headR * (tipH * 0.96) - ex,
      tipX,
      tipY
    );
    ctx.quadraticCurveTo(
      outBaseX + side * headR * 0.06,
      -headR * (tipH * 0.74) - ex * 0.4,
      outBaseX,
      baseY + headR * 0.36 + ex * 0.4
    );
    ctx.closePath();

    return {
      tipX: tipX,
      tipY: tipY,
      inBaseX: inBaseX,
      outBaseX: outBaseX,
      baseY: baseY,
      baseX: baseX
    };
  }

  function drawTailGeometry(ctx, skel, cat, cellSize, expand, color) {
    var ex = expand || 0;
    var tp = skel.tailPos;
    var isFluffy = !!cat.tailFluffy;
    var rScale = isFluffy ? 1.16 : 0.92;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (skel.N === 1) {
      // Cute side-curled tail peeking from bottom-right of 1x1 chubby kitten
      var kx = tp.x + cellSize * 0.42;
      var ky = tp.y + cellSize * 0.14 + Math.sin(skel.tailSway * 5) * cellSize * 0.03;
      ctx.beginPath();
      ctx.moveTo(tp.x + cellSize * 0.24, tp.y + cellSize * 0.28);
      ctx.quadraticCurveTo(kx + cellSize * 0.16, ky + cellSize * 0.10, kx + cellSize * 0.06, ky - cellSize * 0.16);
      ctx.lineWidth = Math.max(1.5, cellSize * 0.19 * rScale + ex * 2);
      ctx.stroke();
      if (isFluffy) {
        ctx.beginPath();
        ctx.arc(kx + cellSize * 0.06, ky - cellSize * 0.16, Math.max(1, cellSize * 0.14 + ex), 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // For multi-cell cats, curl a plush tail organically at the tail cell
    var ang = skel.tailAngle + skel.tailSway;
    var turn = skel.tailTurnSign;
    ctx.translate(tp.x, tp.y);
    ctx.rotate(ang);

    if (skel.poseType === 'stretch' || skel.poseType === 'curl') {
      // Plush cinnamon-roll spiral tail filling the tail cell nicely
      var spiralR = cellSize * 0.22;
      ctx.beginPath();
      ctx.moveTo(-cellSize * 0.18, 0);
      ctx.bezierCurveTo(
        cellSize * 0.26, -turn * cellSize * 0.05,
        cellSize * 0.36, turn * cellSize * 0.34,
        cellSize * 0.04, turn * spiralR * 1.48
      );
      ctx.bezierCurveTo(
        -cellSize * 0.22, turn * spiralR * 1.25,
        -cellSize * 0.18, turn * spiralR * 0.45,
        cellSize * 0.06, turn * spiralR * 0.55
      );
      ctx.lineWidth = Math.max(1.5, cellSize * (isFluffy ? 0.28 : 0.22) + ex * 2);
      ctx.stroke();
      // Plump tail tip puff
      ctx.beginPath();
      ctx.arc(cellSize * 0.06, turn * spiralR * 0.55, Math.max(1, cellSize * (isFluffy ? 0.16 : 0.11) + ex), 0, TWO_PI);
      ctx.fill();
    } else {
      // Cozy curved plume/flick tail extending slightly past rump (4-8% organic bleed)
      var tipX = cellSize * 0.43;
      var tipY = turn * cellSize * 0.22;
      ctx.beginPath();
      ctx.moveTo(cellSize * 0.06, 0);
      ctx.quadraticCurveTo(cellSize * 0.38, -turn * cellSize * 0.08, tipX, tipY);
      ctx.lineWidth = Math.max(1.5, cellSize * (isFluffy ? 0.28 : 0.20) + ex * 2);
      ctx.stroke();
      if (isFluffy) {
        ctx.beginPath();
        ctx.arc(tipX, tipY, Math.max(1, cellSize * 0.165 + ex), 0, TWO_PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawPropSilhouette(ctx, prop, anchor, cellSize, expand, color) {
    if (!prop || prop === 'none' || !anchor) return;
    var ex = expand || 0;
    ctx.save();
    ctx.translate(anchor.x, anchor.y);
    ctx.rotate(anchor.angle);
    ctx.fillStyle = color;
    if (prop === 'fish') {
      var fw = cellSize * 0.44 + ex;
      var fh = cellSize * 0.22 + ex;
      ctx.beginPath();
      ctx.ellipse(-cellSize * 0.04, 0, fw, fh, 0, 0, TWO_PI);
      ctx.fill();
      // Fish tail fin
      ctx.beginPath();
      ctx.moveTo(cellSize * 0.30, 0);
      ctx.lineTo(cellSize * 0.52 + ex, -cellSize * 0.18 - ex * 0.7);
      ctx.lineTo(cellSize * 0.52 + ex, cellSize * 0.18 + ex * 0.7);
      ctx.closePath();
      ctx.fill();
    } else if (prop === 'yarn') {
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.27 + ex, 0, TWO_PI);
      ctx.fill();
    } else if (prop === 'star') {
      var outerR = cellSize * 0.31 + ex;
      var innerR = cellSize * 0.15 + ex * 0.7;
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var r = i % 2 === 0 ? outerR : innerR;
        var a = -HALF_PI + (i * Math.PI) / 5;
        var sx = Math.cos(a) * r;
        var sy = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
    } else if (prop === 'cushion') {
      var cw = cellSize * 0.62 + ex * 2;
      var ch = cellSize * 0.46 + ex * 2;
      roundedRectPath(ctx, -cw * 0.5, -ch * 0.5, cw, ch, cellSize * 0.16 + ex);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFullSilhouette(ctx, skel, cat, cellSize, prop, earTwitch, expand, color) {
    var ex = expand || 0;
    var bodyWidth = Math.max(2, cellSize * 0.88 + ex * 2);
    var headR = cellSize * 0.465;

    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;

    // 1. Tail behind/beside rump
    drawTailGeometry(ctx, skel, cat, cellSize, ex, color);

    // 2. Main continuous bent body
    if (skel.N === 1) {
      // Plump marshmallow 1x1 kitten loaf
      var kW = Math.max(4, cellSize * 0.90 + ex * 2);
      var kH = Math.max(4, cellSize * 0.86 + ex * 2);
      ctx.save();
      ctx.translate(skel.headPos.x, skel.headPos.y);
      ctx.rotate(skel.headAngle);
      roundedRectPath(ctx, -kW * 0.5, -kH * 0.48, kW, kH, Math.max(1, cellSize * 0.36 + ex));
      ctx.fill();
      // Tiny chubby paws dipping gently at base
      var pawR = Math.max(1, cellSize * 0.16 + ex);
      ctx.beginPath();
      ctx.arc(-cellSize * 0.25, cellSize * 0.36, pawR, 0, TWO_PI);
      ctx.arc(cellSize * 0.25, cellSize * 0.36, pawR, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    } else {
      // Fill 2x2 quads first (O4, P5) so there is zero interior hole
      for (var q = 0; q < skel.quads.length; q++) {
        var quad = skel.quads[q];
        ctx.beginPath();
        ctx.moveTo(quad[0].x, quad[0].y);
        ctx.lineTo(quad[1].x, quad[1].y);
        ctx.lineTo(quad[2].x, quad[2].y);
        ctx.lineTo(quad[3].x, quad[3].y);
        ctx.closePath();
        ctx.fill();
      }

      // Smooth continuous Catmull-Rom spline along subdivided bent rubber-hose spine
      strokeSmoothSpine(ctx, skel.curvePts || skel.spinePts, bodyWidth);

      // Plump rounded haunch joints at corner turns so L/Z/S/U corners sit snug in cells
      for (var i = 1; i < skel.N - 1; i++) {
        if (!skel.cornerMask || skel.cornerMask[i]) {
          ctx.beginPath();
          ctx.arc(skel.spinePts[i].x, skel.spinePts[i].y, Math.max(2, bodyWidth * 0.485), 0, TWO_PI);
          ctx.fill();
        }
      }

      // Smoothly bridged branch cells (T4, T5)
      for (var b = 0; b < skel.branchPts.length; b++) {
        var bp = skel.branchPts[b];
        ctx.beginPath();
        ctx.moveTo(bp.parent.x, bp.parent.y);
        ctx.lineTo(bp.x, bp.y);
        ctx.lineCap = 'round';
        ctx.lineWidth = Math.max(2, bodyWidth * 0.94);
        ctx.stroke();
      }

      // Outstretched stretch-pose shoulder paws silhouette (L3/L4/J4/L5, away from cheek!)
      if (skel.poseType === 'stretch') {
        var spaws = getStretchPawAnchors(skel, cellSize);
        for (var sp = 0; sp < spaws.length; sp++) {
          var sa = spaws[sp];
          ctx.save();
          ctx.translate(sa.x, sa.y);
          ctx.rotate(sa.angle);
          ctx.beginPath();
          ctx.ellipse(0, 0, Math.max(1, sa.rx + ex), Math.max(1, sa.ry + ex), 0, 0, TWO_PI);
          ctx.fill();
          ctx.restore();
        }
      }

      // Plump rounded head cap (slightly wider cheeks for ultra-cute silhouette)
      ctx.save();
      ctx.translate(skel.headPos.x, skel.headPos.y);
      ctx.rotate(skel.headAngle);
      ctx.beginPath();
      ctx.ellipse(0, -cellSize * 0.02, Math.max(2, headR * 1.03 + ex), Math.max(2, headR * 0.97 + ex), 0, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    }

    // 3. Ears anchored to head
    ctx.save();
    ctx.translate(skel.headPos.x, skel.headPos.y);
    ctx.rotate(skel.headAngle);
    for (var s = -1; s <= 1; s += 2) {
      ctx.save();
      if (s === 1 && earTwitch) ctx.rotate(earTwitch * 0.24);
      if (s === -1 && earTwitch) ctx.rotate(-earTwitch * 0.08);
      traceEarPath(ctx, s, headR, cat.earShape, ex);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 4. Hugged prop silhouette (so white sticker outline wraps around held fish/yarn too!)
    if (prop && prop !== 'none') {
      drawPropSilhouette(ctx, prop, skel.propAnchor, cellSize, ex, color);
    }

    ctx.restore();
  }

  // =========================================================================
  // 6. CLIPPED COAT PATTERNS (Authentic 22 Skin Plaza Markings)
  // =========================================================================
  function paintRagdollBlendedTail(ctx, skel, cat, cellSize) {
    var tp = skel.tailPos;
    var tailCol = cat.tailColor || '#948276';
    var tipCol = cat.tailTip || '#8c7b6f';
    var creamCol = cat.furBase || '#f6f0e6';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (skel.N === 1) {
      var kx = tp.x + cellSize * 0.42;
      var ky = tp.y + cellSize * 0.14 + Math.sin(skel.tailSway * 5) * cellSize * 0.03;
      var g1 = ctx.createRadialGradient(
        tp.x + cellSize * 0.22, tp.y + cellSize * 0.26, cellSize * 0.04,
        tp.x + cellSize * 0.22, tp.y + cellSize * 0.26, cellSize * 0.44
      );
      g1.addColorStop(0.0, rgba(creamCol, 0.0));
      g1.addColorStop(0.26, rgba(tailCol, 0.20));
      g1.addColorStop(0.56, rgba(tailCol, 0.72));
      g1.addColorStop(0.84, rgba(tailCol, 0.96));
      g1.addColorStop(1.0, tipCol);
      ctx.strokeStyle = g1;
      ctx.fillStyle = g1;
      ctx.beginPath();
      ctx.moveTo(tp.x + cellSize * 0.24, tp.y + cellSize * 0.28);
      ctx.quadraticCurveTo(kx + cellSize * 0.16, ky + cellSize * 0.10, kx + cellSize * 0.06, ky - cellSize * 0.16);
      ctx.lineWidth = cellSize * 0.24;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(kx + cellSize * 0.06, ky - cellSize * 0.16, cellSize * 0.17, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
      return;
    }

    var ang = skel.tailAngle + skel.tailSway;
    var turn = skel.tailTurnSign;
    ctx.translate(tp.x, tp.y);
    ctx.rotate(ang);

    if (skel.poseType === 'stretch' || skel.poseType === 'curl') {
      var spiralR = cellSize * 0.22;
      var gSp = ctx.createRadialGradient(
        -cellSize * 0.20, -turn * cellSize * 0.06, cellSize * 0.05,
        -cellSize * 0.14, turn * cellSize * 0.04, cellSize * 0.58
      );
      gSp.addColorStop(0.0, rgba(creamCol, 0.0));
      gSp.addColorStop(0.24, rgba(tailCol, 0.14));
      gSp.addColorStop(0.48, rgba(tailCol, 0.56));
      gSp.addColorStop(0.76, rgba(tailCol, 0.90));
      gSp.addColorStop(1.0, tipCol);
      ctx.strokeStyle = gSp;
      ctx.fillStyle = gSp;
      // Softly tapered plush spiral root -> fluffy outer curl -> plump plume tip
      ctx.beginPath();
      ctx.moveTo(-cellSize * 0.08, 0);
      ctx.bezierCurveTo(
        cellSize * 0.26, -turn * cellSize * 0.05,
        cellSize * 0.36, turn * cellSize * 0.34,
        cellSize * 0.04, turn * spiralR * 1.48
      );
      ctx.lineWidth = cellSize * 0.26;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cellSize * 0.04, turn * spiralR * 1.48);
      ctx.bezierCurveTo(
        -cellSize * 0.22, turn * spiralR * 1.25,
        -cellSize * 0.18, turn * spiralR * 0.45,
        cellSize * 0.06, turn * spiralR * 0.55
      );
      ctx.lineWidth = cellSize * 0.31;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cellSize * 0.06, turn * spiralR * 0.55, cellSize * 0.19, 0, TWO_PI);
      ctx.fill();
      // Cream rump root feather so spiral junction melts into body seamlessly
      var rootFade = ctx.createRadialGradient(-cellSize * 0.15, 0, cellSize * 0.02, -cellSize * 0.15, 0, cellSize * 0.25);
      rootFade.addColorStop(0, rgba(creamCol, 0.65));
      rootFade.addColorStop(0.55, rgba(creamCol, 0.22));
      rootFade.addColorStop(1, rgba(creamCol, 0.0));
      ctx.fillStyle = rootFade;
      ctx.beginPath();
      ctx.arc(-cellSize * 0.15, 0, cellSize * 0.25, 0, TWO_PI);
      ctx.fill();
    } else {
      var tipX = cellSize * 0.43;
      var tipY = turn * cellSize * 0.22;
      var gPl = ctx.createRadialGradient(
        -cellSize * 0.02, 0, cellSize * 0.04,
        cellSize * 0.04, turn * cellSize * 0.04, cellSize * 0.56
      );
      gPl.addColorStop(0.0, rgba(creamCol, 0.0));
      gPl.addColorStop(0.24, rgba(tailCol, 0.16));
      gPl.addColorStop(0.50, rgba(tailCol, 0.62));
      gPl.addColorStop(0.78, rgba(tailCol, 0.94));
      gPl.addColorStop(1.0, tipCol);
      ctx.strokeStyle = gPl;
      ctx.fillStyle = gPl;
      // Tapered plush plume (slim blended root swelling into a fluffy taupe plume tip)
      ctx.beginPath();
      ctx.moveTo(cellSize * 0.05, 0);
      ctx.quadraticCurveTo(cellSize * 0.24, -turn * cellSize * 0.04, cellSize * 0.30, turn * cellSize * 0.08);
      ctx.lineWidth = cellSize * 0.22;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cellSize * 0.18, turn * cellSize * 0.01);
      ctx.quadraticCurveTo(cellSize * 0.38, -turn * cellSize * 0.07, tipX, tipY);
      ctx.lineWidth = cellSize * 0.32;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tipX, tipY, cellSize * 0.19, 0, TWO_PI);
      ctx.fill();
      // Whisper-soft cream rump feather at the tail root
      var plFade = ctx.createRadialGradient(0, 0, cellSize * 0.02, 0, 0, cellSize * 0.23);
      plFade.addColorStop(0, rgba(creamCol, 0.58));
      plFade.addColorStop(0.55, rgba(creamCol, 0.18));
      plFade.addColorStop(1, rgba(creamCol, 0.0));
      ctx.fillStyle = plFade;
      ctx.beginPath();
      ctx.arc(0, 0, cellSize * 0.23, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintCoatPattern(ctx, skel, cat, cellSize, time) {
    var pat = cat.pattern || 'solid';
    var cols = cat.patternColors || [cat.furBase];
    var headPos = skel.headPos;
    var headAngle = skel.headAngle;
    var headR = cellSize * 0.465;
    var pts = skel.spinePts;
    var cPts = skel.curvePts || pts;
    var N = skel.N;
    var i;

    ctx.save();

    // Tail base tint if cat has a distinct colored tail (Ragdoll, Lokumi, Peach, Kiwi, Dopamine, etc.)
    if (!skel.isAvatar && cat.tailColor && cat.tailColor.toLowerCase() !== cat.furBase.toLowerCase()) {
      if (cat.id === 'ragdoll') {
        paintRagdollBlendedTail(ctx, skel, cat, cellSize);
      } else {
        drawTailGeometry(ctx, skel, cat, cellSize, 2, cat.tailColor);
        if (cat.tailTip && cat.tailTip.toLowerCase() !== cat.tailColor.toLowerCase()) {
          ctx.save();
          ctx.translate(skel.tailPos.x, skel.tailPos.y);
          ctx.rotate(skel.tailAngle + skel.tailSway);
          ctx.fillStyle = cat.tailTip;
          ctx.beginPath();
          ctx.arc(cellSize * 0.34, skel.tailTurnSign * cellSize * 0.18, cellSize * 0.22, 0, TWO_PI);
          ctx.fill();
          ctx.restore();
        }
      }
    }

    // 1. SOLID (classic black stays sleek velvety midnight #1B181E; feathered rim sheen handled in paintPlushShading)
    if (pat === 'solid') {
      // Pure velvety solid coat (zero hard-edged racing stripes)
    }

    // 2. RAGDOLL (Official KuroCat Ragdoll: symmetrical taupe mask + snow-white inverted-V blaze)
    else if (pat === 'ragdoll') {
      var maskCol = cols[0] || '#9a897d';
      // Soft taupe saddle along mid-back
      if (N >= 2) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = maskCol;
        strokeSmoothSpine(ctx, cPts, cellSize * 0.56);
        ctx.restore();
      }
      // Symmetrical forehead/eye mask leaving crisp snow-white inverted-V blaze
      ctx.save();
      ctx.translate(headPos.x, headPos.y);
      ctx.rotate(headAngle);
      ctx.fillStyle = maskCol;
      // Left taupe cheek/eye patch
      ctx.beginPath();
      ctx.moveTo(-headR * 0.04, -headR * 0.38);
      ctx.quadraticCurveTo(-headR * 0.56, -headR * 1.15, -headR * 1.18, -headR * 0.55);
      ctx.quadraticCurveTo(-headR * 1.25, headR * 0.30, -headR * 0.42, headR * 0.22);
      ctx.quadraticCurveTo(-headR * 0.24, -headR * 0.06, -headR * 0.04, -headR * 0.38);
      ctx.closePath();
      ctx.fill();
      // Right taupe cheek/eye patch
      ctx.beginPath();
      ctx.moveTo(headR * 0.04, -headR * 0.38);
      ctx.quadraticCurveTo(headR * 0.56, -headR * 1.15, headR * 1.18, -headR * 0.55);
      ctx.quadraticCurveTo(headR * 1.25, headR * 0.30, headR * 0.42, headR * 0.22);
      ctx.quadraticCurveTo(headR * 0.24, -headR * 0.06, headR * 0.04, -headR * 0.38);
      ctx.closePath();
      ctx.fill();
      // Crisp snow-white inverted-V muzzle blaze
      ctx.fillStyle = cat.bellyColor || '#fbf9f3';
      ctx.beginPath();
      ctx.moveTo(0, -headR * 0.36);
      ctx.lineTo(-headR * 0.48, headR * 0.55);
      ctx.lineTo(headR * 0.48, headR * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 3. TABBY (Curved back stripes following bent spine + forehead M + cyber neon glow for #16)
    else if (pat === 'tabby') {
      var isCyber = cat.id === 'cyber-night-blade';
      var stripeCol = isCyber ? '#5fe6ff' : (cols[0] === cat.furBase ? (cols[1] || cat.furShadow) : cols[0]);
      if (cat.id === 'tangerine-scarf-ginger') stripeCol = '#d9752b';
      if (cat.id === 'mocha-miumiu') stripeCol = '#4d4035';

      // Snowy chest bib for Silver Mist Maine & Mocha Miumiu
      if (cat.id === 'silver-mist-maine' || cat.id === 'mocha-miumiu') {
        ctx.save();
        ctx.translate(headPos.x, headPos.y);
        ctx.rotate(headAngle);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, headR * 0.72, headR * 0.52, headR * 0.42, 0, 0, TWO_PI);
        ctx.fill();
        if (cat.id === 'mocha-miumiu') {
          // Snow-white inverted-V blaze on miumiu
          ctx.beginPath();
          ctx.moveTo(0, -headR * 0.18);
          ctx.lineTo(-headR * 0.42, headR * 0.58);
          ctx.lineTo(headR * 0.42, headR * 0.58);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Curved flank stripes perpendicular to local bent spine
      ctx.save();
      ctx.strokeStyle = stripeCol;
      ctx.lineCap = 'round';
      if (isCyber) {
        ctx.shadowColor = '#5fe6ff';
        ctx.shadowBlur = cellSize * 0.12;
      }
      if (N >= 2) {
        for (i = 0; i < N - 1; i++) {
          var steps = i === 0 ? [0.62, 0.94] : [0.28, 0.62, 0.94];
          for (var st = 0; st < steps.length; st++) {
            var samp = sampleCurve(cPts, (i + steps[st]) / (N - 1));
            ctx.save();
            ctx.translate(samp.x, samp.y);
            ctx.rotate(samp.angle);
            ctx.lineWidth = cellSize * (isCyber ? 0.065 : 0.085);
            // Left and right curved back ribs
            ctx.beginPath();
            ctx.moveTo(-cellSize * 0.04, -cellSize * 0.46);
            ctx.quadraticCurveTo(cellSize * 0.06, -cellSize * 0.22, 0, -cellSize * 0.08);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-cellSize * 0.04, cellSize * 0.46);
            ctx.quadraticCurveTo(cellSize * 0.06, cellSize * 0.22, 0, cellSize * 0.08);
            ctx.stroke();
            ctx.restore();
          }
        }
      } else {
        // 1x1 kitten side tabby bars
        ctx.save();
        ctx.translate(headPos.x, headPos.y);
        ctx.rotate(headAngle);
        ctx.lineWidth = cellSize * 0.075;
        for (var side = -1; side <= 1; side += 2) {
          ctx.beginPath();
          ctx.moveTo(side * headR * 0.96, headR * 0.12);
          ctx.lineTo(side * headR * 0.62, headR * 0.16);
          ctx.moveTo(side * headR * 0.94, headR * 0.34);
          ctx.lineTo(side * headR * 0.64, headR * 0.36);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Forehead M-mark stripes (classic tabby charm!)
      ctx.save();
      ctx.translate(headPos.x, headPos.y);
      ctx.rotate(headAngle);
      ctx.lineWidth = cellSize * (isCyber ? 0.055 : 0.065);
      ctx.beginPath();
      // Center vertical stripe
      ctx.moveTo(0, -headR * 0.88);
      ctx.lineTo(0, -headR * 0.48);
      // Left & right M bars
      ctx.moveTo(-headR * 0.22, -headR * 0.84);
      ctx.quadraticCurveTo(-headR * 0.18, -headR * 0.62, -headR * 0.28, -headR * 0.46);
      ctx.moveTo(headR * 0.22, -headR * 0.84);
      ctx.quadraticCurveTo(headR * 0.18, -headR * 0.62, headR * 0.28, -headR * 0.46);
      ctx.stroke();

      // Cyber neon cheek slashes on #16
      if (isCyber) {
        ctx.shadowColor = '#ff4fa3';
        ctx.strokeStyle = '#ff4fa3';
        ctx.lineWidth = cellSize * 0.048;
        ctx.beginPath();
        ctx.moveTo(-headR * 0.72, headR * 0.14);
        ctx.lineTo(-headR * 0.50, headR * 0.18);
        ctx.moveTo(headR * 0.72, headR * 0.14);
        ctx.lineTo(headR * 0.50, headR * 0.18);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
    }

    // 4. CALICO (Soft organic patches OR crisp Mondrian pop-art blocks for #22!)
    else if (pat === 'calico') {
      var patchA = cols[1] || '#d98236';
      var patchB = cols[2] || '#2b2422';

      if (cat.id === 'mondrian-pop-cat') {
        // De Stijl Mondrian pop-art geometric colorblocks!
        ctx.save();
        ctx.translate(headPos.x, headPos.y);
        ctx.rotate(headAngle);
        // Vermilion red left crown & lower-right block
        ctx.fillStyle = patchA;
        ctx.fillRect(-headR * 1.15, -headR * 1.2, headR * 1.15, headR * 0.92);
        // Cobalt blue right crown
        ctx.fillStyle = patchB;
        ctx.fillRect(0, -headR * 1.2, headR * 1.15, headR * 0.80);
        // Crisp white chin block
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-headR * 0.35, headR * 0.36, headR * 0.70, headR * 0.62);
        // Clean De Stijl black grid dividing lines
        ctx.strokeStyle = '#1b1a1e';
        ctx.lineWidth = Math.max(2, cellSize * 0.036);
        ctx.beginPath();
        ctx.moveTo(0, -headR * 1.2);
        ctx.lineTo(0, -headR * 0.25);
        ctx.moveTo(-headR * 1.15, -headR * 0.28);
        ctx.lineTo(headR * 1.15, -headR * 0.28);
        ctx.stroke();
        ctx.restore();

        // Geometric blocks along body cells
        for (i = 1; i < N; i++) {
          var p = pts[i];
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(headAngle);
          ctx.fillStyle = i % 2 === 1 ? patchA : patchB;
          ctx.fillRect(i % 2 === 1 ? -cellSize * 0.5 : 0, -cellSize * 0.5, cellSize * 0.52, cellSize * 0.96);
          ctx.strokeStyle = '#1b1a1e';
          ctx.lineWidth = Math.max(2, cellSize * 0.034);
          ctx.beginPath();
          ctx.moveTo(0, -cellSize * 0.5);
          ctx.lineTo(0, cellSize * 0.5);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // Organic rounded calico patches on head (eye/ear patch + opposite brow patch)
        ctx.save();
        ctx.translate(headPos.x, headPos.y);
        ctx.rotate(headAngle);
        ctx.fillStyle = patchA;
        ctx.beginPath();
        ctx.ellipse(-headR * 0.48, -headR * 0.42, headR * 0.56, headR * 0.48, -0.25, 0, TWO_PI);
        ctx.fill();

        ctx.fillStyle = patchB;
        ctx.beginPath();
        ctx.ellipse(headR * 0.48, -headR * 0.46, headR * 0.46, headR * 0.40, 0.22, 0, TWO_PI);
        ctx.fill();
        ctx.restore();

        // Soft calico patches distributed along body spine & branches
        for (i = 1; i < N; i++) {
          var cp = pts[i];
          ctx.fillStyle = i % 2 === 1 ? patchA : patchB;
          ctx.beginPath();
          ctx.ellipse(
            cp.x + (i % 2 === 1 ? -cellSize * 0.14 : cellSize * 0.16),
            cp.y + (i % 2 === 1 ? cellSize * 0.08 : -cellSize * 0.10),
            cellSize * 0.34,
            cellSize * 0.28,
            i * 0.7,
            0,
            TWO_PI
          );
          ctx.fill();
        }
        for (i = 0; i < skel.branchPts.length; i++) {
          var bp = skel.branchPts[i];
          ctx.fillStyle = i % 2 === 0 ? patchA : patchB;
          ctx.beginPath();
          ctx.arc(bp.x, bp.y, cellSize * 0.32, 0, TWO_PI);
          ctx.fill();
        }
      }
    }

    // 5. TUXEDO (Snowy/nectarine chest bib + cute mittens)
    else if (pat === 'tuxedo') {
      ctx.save();
      ctx.translate(headPos.x, headPos.y);
      ctx.rotate(headAngle);
      ctx.fillStyle = cat.bellyColor || '#ffffff';
      // Cozy chin & chest bib
      ctx.beginPath();
      ctx.ellipse(0, headR * 0.68, headR * 0.54, headR * 0.50, 0, 0, TWO_PI);
      ctx.fill();
      // Subtle lower muzzle cream for Tom
      if (cat.id === 'gentleman-tom') {
        ctx.beginPath();
        ctx.ellipse(0, headR * 0.24, headR * 0.36, headR * 0.22, 0, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();

      // Soft oval belly stripe along torso
      if (N >= 2) {
        ctx.save();
        ctx.fillStyle = cat.bellyColor || '#ffffff';
        ctx.globalAlpha = 0.82;
        var mid = pts[1];
        ctx.beginPath();
        ctx.ellipse(mid.x, mid.y, cellSize * 0.26, cellSize * 0.30, skel.spineBodyAngle || 0, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      }
    }

    // 6. SIAMESE (Soft shaded face mask, ears, paws & tail points)
    else if (pat === 'siamese') {
      var pointCol = cols[1] || cat.earOuter;
      ctx.save();
      ctx.translate(headPos.x, headPos.y);
      ctx.rotate(headAngle);
      var grad = ctx.createRadialGradient(0, -headR * 0.02, headR * 0.14, 0, -headR * 0.02, headR * 0.72);
      grad.addColorStop(0, rgba(pointCol, 0.94));
      grad.addColorStop(0.68, rgba(pointCol, 0.62));
      grad.addColorStop(1, rgba(pointCol, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, -headR * 0.04, headR * 0.76, headR * 0.62, 0, 0, TWO_PI);
      ctx.fill();
      ctx.restore();
    }

    // 7. SPOTTED (Nile gold Egyptian accents OR Honey Tiger crisp stripes)
    else if (pat === 'spotted') {
      if (cat.id === 'honey-tiger-cub') {
        // Creamy oval belly
        if (N >= 2) {
          ctx.fillStyle = '#fff9ea';
          ctx.beginPath();
          ctx.ellipse(pts[1].x, pts[1].y, cellSize * 0.24, cellSize * 0.30, skel.spineBodyAngle || 0, 0, TWO_PI);
          ctx.fill();
        }
        // Crisp dark charcoal tiger stripes on forehead, cheeks & bent spine
        ctx.save();
        ctx.strokeStyle = '#1f1710';
        ctx.lineCap = 'round';
        ctx.save();
        ctx.translate(headPos.x, headPos.y);
        ctx.rotate(headAngle);
        ctx.lineWidth = cellSize * 0.068;
        ctx.beginPath();
        ctx.moveTo(0, -headR * 0.88);
        ctx.lineTo(0, -headR * 0.44);
        ctx.moveTo(-headR * 0.24, -headR * 0.78);
        ctx.lineTo(headR * 0.24, -headR * 0.78);
        ctx.moveTo(-headR * 0.18, -headR * 0.58);
        ctx.lineTo(headR * 0.18, -headR * 0.58);
        // Cheek tiger marks
        ctx.moveTo(-headR * 0.94, headR * 0.02);
        ctx.lineTo(-headR * 0.62, headR * 0.08);
        ctx.moveTo(-headR * 0.90, headR * 0.24);
        ctx.lineTo(-headR * 0.62, headR * 0.24);
        ctx.moveTo(headR * 0.94, headR * 0.02);
        ctx.lineTo(headR * 0.62, headR * 0.08);
        ctx.moveTo(headR * 0.90, headR * 0.24);
        ctx.lineTo(headR * 0.62, headR * 0.24);
        ctx.stroke();
        ctx.restore();

        // Body flank tiger bars (sampled along bent rubber-hose curve)
        for (i = 0; i < N - 1; i++) {
          var tSteps = i === 0 ? [0.62, 0.90] : [0.32, 0.68];
          for (var ts = 0; ts < tSteps.length; ts++) {
            var tsamp = sampleCurve(cPts, (i + tSteps[ts]) / (N - 1));
            ctx.save();
            ctx.translate(tsamp.x, tsamp.y);
            ctx.rotate(tsamp.angle);
            ctx.lineWidth = cellSize * 0.078;
            ctx.beginPath();
            ctx.moveTo(0, -cellSize * 0.46);
            ctx.lineTo(cellSize * 0.04, -cellSize * 0.16);
            ctx.moveTo(0, cellSize * 0.46);
            ctx.lineTo(cellSize * 0.04, cellSize * 0.16);
            ctx.stroke();
            ctx.restore();
          }
        }
        ctx.restore();
      } else {
        // Nile Night Sand: Egyptian gold accents & subtle golden spots
        var goldCol = cols[1] || '#bf903d';
        ctx.save();
        ctx.fillStyle = rgba(goldCol, 0.72);
        for (i = 1; i < N; i++) {
          ctx.beginPath();
          ctx.ellipse(
            pts[i].x + (i % 2 === 0 ? -cellSize * 0.16 : cellSize * 0.16),
            pts[i].y,
            cellSize * 0.09,
            cellSize * 0.06,
            0.3 * i,
            0,
            TWO_PI
          );
          ctx.fill();
        }
        // Subtle Egyptian gold cheek dots
        ctx.translate(headPos.x, headPos.y);
        ctx.rotate(headAngle);
        ctx.fillStyle = rgba(goldCol, 0.85);
        ctx.beginPath();
        ctx.arc(-headR * 0.66, headR * 0.16, cellSize * 0.032, 0, TWO_PI);
        ctx.arc(headR * 0.66, headR * 0.16, cellSize * 0.032, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      }
    }

    // 8. BICOLOR (Celadon sky mask OR Cyber Mint frost+slate+neon teal)
    else if (pat === 'bicolor') {
      var hoodCol = cols[1] || '#8dbcf4';
      if (cat.id === 'cyber-mint-xiaoying') {
        // Sleek slate-navy shoulder chevrons + neon teal pulse lines
        ctx.save();
        ctx.translate(headPos.x, headPos.y);
        ctx.rotate(headAngle);
        ctx.fillStyle = hoodCol;
        ctx.beginPath();
        ctx.ellipse(-headR * 0.64, -headR * 0.62, headR * 0.42, headR * 0.30, -0.35, 0, TWO_PI);
        ctx.ellipse(headR * 0.64, -headR * 0.62, headR * 0.42, headR * 0.30, 0.35, 0, TWO_PI);
        ctx.fill();
        // Glowing neon-teal forehead diamond badge
        ctx.fillStyle = '#19b8a6';
        ctx.beginPath();
        ctx.moveTo(0, -headR * 0.68);
        ctx.lineTo(headR * 0.11, -headR * 0.54);
        ctx.lineTo(0, -headR * 0.40);
        ctx.lineTo(-headR * 0.11, -headR * 0.54);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        // Neon-teal dorsal spine accent starting from pts[1] (neck/back, NEVER pts[0] face/chin!)
        if (N >= 2) {
          var sub = skel.spineSub || 4;
          var dorsalStart = N >= 3 ? sub : Math.ceil(sub * 0.65);
          var dorsalPts = cPts.length > dorsalStart + 1 ? cPts.slice(dorsalStart) : (N >= 3 ? pts.slice(1) : null);
          if (dorsalPts && dorsalPts.length >= 2) {
            ctx.strokeStyle = rgba('#19b8a6', 0.45);
            strokeSmoothSpine(ctx, dorsalPts, cellSize * 0.05);
          }
        }
      } else {
        // Celadon Blue Wizard: serene sky-blue inverted-V hood + soft saddle
        if (N >= 2) {
          ctx.save();
          ctx.globalAlpha = 0.32;
          ctx.strokeStyle = hoodCol;
          strokeSmoothSpine(ctx, cPts, cellSize * 0.54);
          ctx.restore();
        }
        ctx.save();
        ctx.translate(headPos.x, headPos.y);
        ctx.rotate(headAngle);
        ctx.fillStyle = hoodCol;
        ctx.beginPath();
        ctx.moveTo(0, -headR * 0.30);
        ctx.lineTo(-headR * 1.12, -headR * 0.12);
        ctx.lineTo(-headR * 1.12, -headR * 1.18);
        ctx.lineTo(headR * 1.12, -headR * 1.18);
        ctx.lineTo(headR * 1.12, -headR * 0.12);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // 9. GRADIENT (Starry Night Fei: royal-indigo to ice-periwinkle + twinkling golden stars!)
    else if (pat === 'gradient') {
      var g0 = pts[0];
      var g1 = pts[N - 1];
      var gx1 = N === 1 ? g0.x : g1.x;
      var gy1 = N === 1 ? g0.y + cellSize * 0.5 : g1.y;
      var gradSky = ctx.createLinearGradient(g0.x, g0.y - cellSize * 0.4, gx1, gy1 + cellSize * 0.4);
      gradSky.addColorStop(0, cols[0] || '#2e2f7e');
      gradSky.addColorStop(0.65, cols[1] || '#6e7fd6');
      gradSky.addColorStop(1, cols[2] || '#a9baf2');
      ctx.fillStyle = gradSky;
      ctx.fillRect(-cellSize * 5, -cellSize * 5, cellSize * 10, cellSize * 10);

      // Tiny twinkling 4-point gold stars along the starry coat!
      var twinkle = 0.65 + 0.35 * Math.sin(time * 2.4);
      ctx.fillStyle = rgba('#fff39a', 0.85 * twinkle);
      for (i = 0; i < N; i++) {
        var sp = pts[i];
        drawMiniStar(ctx, sp.x + (i % 2 === 0 ? -cellSize * 0.18 : cellSize * 0.18), sp.y + (i === 0 ? -cellSize * 0.26 : 0.06 * cellSize), cellSize * 0.062);
        if (i > 0) {
          ctx.beginPath();
          ctx.arc(sp.x - (i % 2 === 0 ? -cellSize * 0.16 : cellSize * 0.16), sp.y - cellSize * 0.12, cellSize * 0.025, 0, TWO_PI);
          ctx.fill();
        }
      }
    }

    // Tail rings for striped-tail cats
    if (cat.tailStripes && skel.N >= 2) {
      ctx.save();
      ctx.translate(skel.tailPos.x, skel.tailPos.y);
      ctx.rotate(skel.tailAngle + skel.tailSway);
      ctx.strokeStyle = cat.id === 'cyber-night-blade' ? '#5fe6ff' : (cat.tailTip || cat.furShadow);
      ctx.lineWidth = cellSize * 0.055;
      ctx.lineCap = 'round';
      for (var r = 0; r < 3; r++) {
        var rx = cellSize * (0.14 + r * 0.11);
        ctx.beginPath();
        ctx.moveTo(rx, -cellSize * 0.14);
        ctx.lineTo(rx, cellSize * 0.24);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawMiniStar(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.quadraticCurveTo(cx, cy, cx + r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy + r);
    ctx.quadraticCurveTo(cx, cy, cx - r, cy);
    ctx.quadraticCurveTo(cx, cy, cx, cy - r);
    ctx.closePath();
    ctx.fill();
  }

  // =========================================================================
  // 7. PLUSH 2.5D SHADING, PAWS, EARS & 45-DEG CONFLICT HAZARD STRIPES
  // =========================================================================
  function paintPlushShading(ctx, skel, cat, cellSize, minX, minY, boxW, boxH, maskSlot, pxW, pxH, res, earTwitch) {
    var dark = isDarkCoat(cat);
    var isClassic = cat.id === 'classic';
    var cPts = skel.curvePts || skel.spinePts;
    ctx.save();

    // 1. Broad sunlit plush highlight + cross-body cylindrical top-right highlight along spine
    if (!isClassic) {
      var hiX = minX + boxW * 0.68;
      var hiY = minY + boxH * 0.28;
      var hiR = Math.max(boxW, boxH) * 0.72;
      var hiGrad = ctx.createRadialGradient(hiX, hiY, hiR * 0.05, hiX, hiY, hiR);
      hiGrad.addColorStop(0, dark ? 'rgba(220, 225, 255, 0.13)' : 'rgba(255, 250, 236, 0.26)');
      hiGrad.addColorStop(0.55, dark ? 'rgba(180, 188, 220, 0.04)' : 'rgba(255, 244, 224, 0.08)');
      hiGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = hiGrad;
      ctx.fillRect(minX, minY, boxW, boxH);
    }

    // Feathered cross-body cylindrical volumetric highlight along bent rubber-hose spine
    if (skel.N >= 2 && cPts && cPts.length >= 2) {
      var cylPasses = isClassic
        ? [
          { w: 0.50, col: 'rgba(110, 106, 130, 0.032)' },
          { w: 0.32, col: 'rgba(110, 106, 130, 0.044)' },
          { w: 0.18, col: 'rgba(110, 106, 130, 0.036)' }
        ]
        : (dark
          ? [
            { w: 0.52, col: 'rgba(215, 222, 255, 0.034)' },
            { w: 0.34, col: 'rgba(215, 222, 255, 0.044)' },
            { w: 0.19, col: 'rgba(215, 222, 255, 0.036)' }
          ]
          : [
            { w: 0.54, col: 'rgba(255, 252, 240, 0.085)' },
            { w: 0.36, col: 'rgba(255, 252, 240, 0.095)' },
            { w: 0.20, col: 'rgba(255, 252, 240, 0.085)' }
          ]);
      var offX = cellSize * (isClassic ? 0.13 : 0.10);
      var offY = -cellSize * (isClassic ? 0.15 : 0.12);
      ctx.save();
      ctx.translate(offX, offY);
      for (var cp = 0; cp < cylPasses.length; cp++) {
        ctx.strokeStyle = cylPasses[cp].col;
        strokeSmoothSpine(ctx, cPts, cellSize * cylPasses[cp].w);
        for (var br = 0; br < skel.branchPts.length; br++) {
          var bp = skel.branchPts[br];
          ctx.beginPath();
          ctx.moveTo(bp.parent.x, bp.parent.y);
          ctx.lineTo(bp.x, bp.y);
          ctx.lineCap = 'round';
          ctx.lineWidth = Math.max(1, cellSize * cylPasses[cp].w * 0.9);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 2. Soft bottom-left core plush roll-off shadow
    var shGrad = ctx.createLinearGradient(minX + boxW * 0.85, minY + boxH * 0.12, minX + boxW * 0.12, minY + boxH * 0.92);
    shGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    shGrad.addColorStop(0.68, 'rgba(0, 0, 0, 0)');
    shGrad.addColorStop(1, dark ? 'rgba(4, 4, 8, 0.24)' : rgba(cat.furShadow || '#8c6d5a', 0.18));
    ctx.fillStyle = shGrad;
    ctx.fillRect(minX, minY, boxW, boxH);

    // 3. Soft cheek/head 2.5D spherical pillow highlight
    var hp = skel.headPos;
    var headGrad = ctx.createRadialGradient(
      hp.x + cellSize * 0.11, hp.y - cellSize * 0.15, cellSize * 0.04,
      hp.x, hp.y, cellSize * 0.54
    );
    headGrad.addColorStop(
      0,
      isClassic
        ? 'rgba(110, 106, 130, 0.13)'
        : (dark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 252, 242, 0.28)')
    );
    headGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(hp.x, hp.y, cellSize * 0.56, 0, TWO_PI);
    ctx.fill();

    // 4. Silhouette-hugging 2.5D underside AO, classic velvet rim & 1.2px warm inner contour via maskSlot
    if (maskSlot && pxW > 0 && pxH > 0) {
      var mCtx = maskSlot.ctx;

      // 4a. Soft warm-indigo top-right plush rim sheen for classic velvety midnight black cat
      if (isClassic) {
        mCtx.setTransform(1, 0, 0, 1, 0, 0);
        mCtx.clearRect(0, 0, pxW, pxH);
        mCtx.setTransform(res, 0, 0, res, -minX * res, -minY * res);
        mCtx.globalCompositeOperation = 'source-over';
        drawFullSilhouette(mCtx, skel, cat, cellSize, 'none', earTwitch, 0, '#6E6A82');
        mCtx.globalCompositeOperation = 'destination-out';
        mCtx.save();
        mCtx.translate(-cellSize * 0.075, cellSize * 0.085);
        drawFullSilhouette(mCtx, skel, cat, cellSize, 'none', earTwitch, 0, '#000000');
        mCtx.restore();
        mCtx.globalCompositeOperation = 'source-over';

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 0.095;
        ctx.drawImage(maskSlot.canvas, 0, 0, pxW, pxH, 0, 0, pxW, pxH);
        ctx.restore();
      }

      // 4b. Gentle warm cocoa underside ambient occlusion along bottom-left silhouette edge (2 feathered passes)
      var aoHex = dark ? '#0A080E' : '#4A2B1C';
      var aoShifts = [
        { dx: cellSize * 0.13, dy: -cellSize * 0.15, alpha: dark ? 0.15 : 0.085 },
        { dx: cellSize * 0.06, dy: -cellSize * 0.075, alpha: dark ? 0.15 : 0.085 }
      ];
      for (var ao = 0; ao < aoShifts.length; ao++) {
        mCtx.setTransform(1, 0, 0, 1, 0, 0);
        mCtx.clearRect(0, 0, pxW, pxH);
        mCtx.setTransform(res, 0, 0, res, -minX * res, -minY * res);
        mCtx.globalCompositeOperation = 'source-over';
        drawFullSilhouette(mCtx, skel, cat, cellSize, 'none', earTwitch, 0, aoHex);
        mCtx.globalCompositeOperation = 'destination-out';
        mCtx.save();
        mCtx.translate(aoShifts[ao].dx, aoShifts[ao].dy);
        drawFullSilhouette(mCtx, skel, cat, cellSize, 'none', earTwitch, 0, '#000000');
        mCtx.restore();
        mCtx.globalCompositeOperation = 'source-over';

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = aoShifts[ao].alpha;
        ctx.drawImage(maskSlot.canvas, 0, 0, pxW, pxH, 0, 0, pxW, pxH);
        ctx.restore();
      }

      // 4c. Whisper-soft 1.2px warm inner contour strictly inside clip for plump felt/mochi plush definition
      mCtx.setTransform(1, 0, 0, 1, 0, 0);
      mCtx.clearRect(0, 0, pxW, pxH);
      mCtx.setTransform(res, 0, 0, res, -minX * res, -minY * res);
      mCtx.globalCompositeOperation = 'source-over';
      drawFullSilhouette(mCtx, skel, cat, cellSize, 'none', earTwitch, 0, dark ? '#08060C' : '#4A2B1C');
      mCtx.globalCompositeOperation = 'destination-out';
      drawFullSilhouette(mCtx, skel, cat, cellSize, 'none', earTwitch, -1.2, '#000000');
      mCtx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = dark ? 0.22 : 0.18;
      ctx.drawImage(maskSlot.canvas, 0, 0, pxW, pxH, 0, 0, pxW, pxH);
      ctx.restore();
    }

    // 5. Subtle curled tail inner spiral crease line (matches diag_cats_5x.png)
    if (skel.N >= 2 && (skel.poseType === 'stretch' || skel.poseType === 'curl')) {
      ctx.save();
      ctx.translate(skel.tailPos.x, skel.tailPos.y);
      ctx.rotate(skel.tailAngle + skel.tailSway);
      var turn = skel.tailTurnSign;
      ctx.strokeStyle = dark ? 'rgba(255, 255, 255, 0.14)' : rgba(cat.furShadow || '#6b5548', 0.45);
      ctx.lineWidth = Math.max(1.4, cellSize * 0.024);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cellSize * 0.05, turn * cellSize * 0.14, cellSize * 0.12, turn > 0 ? 0.3 : -2.8, turn > 0 ? 3.8 : 0.7);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function paintEarDetails(ctx, skel, cat, cellSize, earTwitch) {
    var headR = cellSize * 0.465;
    ctx.save();
    ctx.translate(skel.headPos.x, skel.headPos.y);
    ctx.rotate(skel.headAngle);

    for (var s = -1; s <= 1; s += 2) {
      ctx.save();
      if (s === 1 && earTwitch) ctx.rotate(earTwitch * 0.24);
      if (s === -1 && earTwitch) ctx.rotate(-earTwitch * 0.08);

      // Outer ear coat fill (allows contrasting colored ears like Ragdoll, Dopamine, Celadon, Tiger, Mondrian)
      var geom = traceEarPath(ctx, s, headR, cat.earShape, 0);
      var earCol = cat.earOuter || cat.furBase;
      if (cat.id === 'mondrian-pop-cat') {
        earCol = s < 0 ? '#f72b2b' : '#3f6ae9';
      }
      ctx.fillStyle = earCol;
      ctx.fill();

      // Subtle ear tip accent (e.g. Nile gold ear tips, Cyber cyan tips, Starry ice tips)
      if (cat.earTip && cat.id !== 'mondrian-pop-cat' && cat.earTip.toLowerCase() !== earCol.toLowerCase()) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = cat.earTip;
        ctx.beginPath();
        ctx.arc(geom.tipX, geom.tipY + headR * 0.06, headR * 0.25, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      }

      // Soft inner ear tint
      ctx.fillStyle = cat.earInner || '#f4c0c7';
      if (cat.earShape === 'round') {
        ctx.beginPath();
        ctx.arc(geom.innerX, geom.innerY + headR * 0.02, geom.innerR, 0, TWO_PI);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(s * headR * 0.35, -headR * 0.56);
        ctx.quadraticCurveTo(s * headR * 0.56, -headR * 0.92, geom.tipX * 0.90, geom.tipY * 0.84);
        ctx.quadraticCurveTo(s * headR * 0.76, -headR * 0.72, s * headR * 0.74, -headR * 0.42);
        ctx.closePath();
        ctx.fill();
      }

      // Cute ear-tip lynx tuft for tall-eared fluffy cats (Maine Coon)
      if (cat.earShape === 'tall' && cat.tailFluffy) {
        ctx.strokeStyle = cat.earTip || cat.earOuter;
        ctx.lineWidth = Math.max(1.5, cellSize * 0.026);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(geom.tipX, geom.tipY);
        ctx.lineTo(geom.tipX + s * headR * 0.09, geom.tipY - headR * 0.14);
        ctx.stroke();
      }

      // Whisper-soft outer ear rim so upright ears read crisply even when torso sits behind head
      if (skel.isHeadDown) {
        ctx.strokeStyle = isDarkCoat(cat) ? 'rgba(130, 124, 152, 0.26)' : 'rgba(74, 43, 28, 0.22)';
        ctx.lineWidth = Math.max(1.1, cellSize * 0.015);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        traceEarPath(ctx, s, headR, cat.earShape, 0);
        ctx.stroke();
      }

      ctx.restore();
    }
    ctx.restore();
  }

  function drawSinglePaw(ctx, x, y, angle, size, pawColor, padColor, showBeans) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    // Soft paw outline shadow for 2.5D separation
    ctx.fillStyle = 'rgba(60, 34, 24, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.10, size * 1.05, size * 0.80, 0, 0, TWO_PI);
    ctx.fill();

    // Paw fur pad
    ctx.fillStyle = pawColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, size, size * 0.76, 0, 0, TWO_PI);
    ctx.fill();

    if (showBeans) {
      // Main heart/oval toe pad + 3 tiny pink toe beans
      ctx.fillStyle = padColor;
      ctx.beginPath();
      ctx.ellipse(0, size * 0.12, size * 0.38, size * 0.28, 0, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-size * 0.38, -size * 0.20, size * 0.16, 0, TWO_PI);
      ctx.arc(0, -size * 0.30, size * 0.17, 0, TWO_PI);
      ctx.arc(size * 0.38, -size * 0.20, size * 0.16, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();
  }

  function paintPaws(ctx, skel, cat, cellSize, prop) {
    var pawCol = cat.pawColor || cat.furBase;
    var padCol = cat.pawPad || '#f4b4be';
    var headR = cellSize * 0.465;

    ctx.save();
    if (skel.N === 1) {
      // Cute stubby front paws tucked beneath 1x1 chubby kitten chin
      ctx.translate(skel.headPos.x, skel.headPos.y);
      ctx.rotate(skel.headAngle);
      drawSinglePaw(ctx, -cellSize * 0.23, cellSize * 0.35, 0.15, cellSize * 0.135, pawCol, padCol, true);
      drawSinglePaw(ctx, cellSize * 0.23, cellSize * 0.35, -0.15, cellSize * 0.135, pawCol, padCol, true);
      ctx.restore();
      return;
    }

    // Chest / front paws anchored cleanly to shoulders/torso (never overlapping cheeks!)
    if (skel.poseType === 'stretch') {
      // Outstretched stretch-pose shoulder paws with visible toe beans (homage to Gray L-3!)
      var spaws = getStretchPawAnchors(skel, cellSize);
      for (var sp = 0; sp < spaws.length; sp++) {
        var sa = spaws[sp];
        drawSinglePaw(ctx, sa.x, sa.y, sa.angle, sa.pawSize, pawCol, padCol, true);
      }
    } else if (!prop || prop === 'none') {
      var ndx = skel.neckDirX || 0;
      var ndy = typeof skel.neckDirY === 'number' ? skel.neckDirY : 1;
      if (ndy > 0.45) {
        // Head above torso: cozy tucked loaf paws on upper chest right beneath chin
        var px = -ndy;
        var py = ndx;
        var chestX = skel.headPos.x + ndx * cellSize * 0.46;
        var chestY = skel.headPos.y + ndy * cellSize * 0.46;
        drawSinglePaw(ctx, chestX - px * cellSize * 0.19, chestY - py * cellSize * 0.19, skel.headAngle + 0.24, cellSize * 0.125, pawCol, padCol, false);
        drawSinglePaw(ctx, chestX + px * cellSize * 0.19, chestY + py * cellSize * 0.19, skel.headAngle - 0.24, cellSize * 0.125, pawCol, padCol, false);
      } else if (Math.abs(ndx) > 0.55) {
        // Horizontal cat: tucked front paws resting cleanly along lower front shoulder/chest
        drawSinglePaw(ctx, skel.headPos.x + ndx * cellSize * 0.36, skel.headPos.y + cellSize * 0.27, ndx * 0.22, cellSize * 0.12, pawCol, padCol, false);
        drawSinglePaw(ctx, skel.headPos.x + ndx * cellSize * 0.64, skel.headPos.y + cellSize * 0.27, ndx * 0.12, cellSize * 0.115, pawCol, padCol, false);
      } else {
        // Head below torso (upright face): cute stubby paws tucked cleanly beneath chin inside silhouette
        ctx.save();
        ctx.translate(skel.headPos.x, skel.headPos.y);
        ctx.rotate(skel.headAngle);
        drawSinglePaw(ctx, -headR * 0.46, headR * 0.68, 0.22, cellSize * 0.115, pawCol, padCol, false);
        drawSinglePaw(ctx, headR * 0.46, headR * 0.68, -0.22, cellSize * 0.115, pawCol, padCol, false);
        ctx.restore();
      }
    }

    // Branch paws (T4 / T5 outstretched hugging paws with toe beans!)
    for (var b = 0; b < skel.branchPts.length; b++) {
      var bp = skel.branchPts[b];
      var bang = Math.atan2(bp.y - bp.parent.y, bp.x - bp.parent.x) + HALF_PI;
      drawSinglePaw(ctx, bp.x, bp.y, bang, cellSize * 0.16, pawCol, padCol, true);
    }

    // Tiny adorable hind toe-bean peek near the tail end on long noodle cats (homage to Long Black 1x4!)
    if (skel.poseType === 'noodle' && skel.N >= 3) {
      ctx.save();
      ctx.translate(skel.tailPos.x, skel.tailPos.y);
      ctx.rotate(skel.tailAngle);
      drawSinglePaw(ctx, cellSize * 0.04, -cellSize * 0.26, -HALF_PI, cellSize * 0.12, pawCol, padCol, true);
      drawSinglePaw(ctx, cellSize * 0.04, cellSize * 0.26, HALF_PI, cellSize * 0.12, pawCol, padCol, true);
      ctx.restore();
    }

    ctx.restore();
  }

  function paintConflictHazardStripes(ctx, cat, conflictAlpha, conflictScroll, cellSize, minX, minY, boxW, boxH) {
    if (conflictAlpha <= 0.01) return;
    var period = Math.max(14, cellSize * 0.44);
    var stripeW = period * 0.5;
    var diag = Math.hypot(boxW, boxH) + period * 4;
    var cx = minX + boxW * 0.5;
    var cy = minY + boxH * 0.5;
    var offset = ((conflictScroll || 0) % period + period) % period;
    var coatLuma = luma(cat && cat.furBase ? cat.furBase : '#888888');
    var darkCoat = coatLuma < 0.35;
    var primaryCol = '#FF2A3D';
    var altCol = darkCoat ? '#241418' : 'rgba(255, 225, 228, 0.22)';

    ctx.save();
    ctx.globalAlpha = clamp(conflictAlpha * (darkCoat ? 0.82 : 0.84), 0, 0.88);
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI * 0.25); // 45-degree diagonal hazard stripes

    var startX = -diag * 0.5 - period + offset;
    var endX = diag * 0.5 + period;
    var toggle = 0;
    for (var x = startX; x < endX; x += stripeW) {
      ctx.fillStyle = (toggle % 2 === 0) ? primaryCol : altCol;
      ctx.fillRect(x, -diag * 0.5, stripeW + 0.8, diag);
      toggle++;
    }
    ctx.restore();
  }

  // =========================================================================
  // 8. HUGGED PLUSH TOYS (Fish, Yarn, Star, Cushion)
  // =========================================================================
  function drawHuggedProp(ctx, prop, skel, cat, cellSize) {
    if (!prop || prop === 'none' || !skel.propAnchor) return;
    var anchor = skel.propAnchor;
    var pawCol = cat.pawColor || cat.furBase;
    var padCol = cat.pawPad || '#f4b4be';

    ctx.save();
    ctx.translate(anchor.x, anchor.y);
    ctx.rotate(anchor.angle);

    // Subtle soft contact shadow under toy
    ctx.fillStyle = 'rgba(72, 34, 22, 0.18)';
    ctx.beginPath();
    ctx.ellipse(0, cellSize * 0.04, cellSize * 0.34, cellSize * 0.18, 0, 0, TWO_PI);
    ctx.fill();

    if (prop === 'fish') {
      // Adorable sky-blue plush fish (homage to Calico+Fish in reference video!)
      // Tail fin
      ctx.fillStyle = '#2979B5';
      ctx.beginPath();
      ctx.moveTo(cellSize * 0.26, 0);
      ctx.lineTo(cellSize * 0.50, -cellSize * 0.17);
      ctx.quadraticCurveTo(cellSize * 0.42, 0, cellSize * 0.50, cellSize * 0.17);
      ctx.closePath();
      ctx.fill();

      // Fish plush body
      var fg = ctx.createLinearGradient(-cellSize * 0.4, -cellSize * 0.2, cellSize * 0.2, cellSize * 0.2);
      fg.addColorStop(0, '#6CC4F8');
      fg.addColorStop(0.55, '#3E9FE0');
      fg.addColorStop(1, '#2B7BB8');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(-cellSize * 0.04, 0, cellSize * 0.40, cellSize * 0.20, 0, 0, TWO_PI);
      ctx.fill();

      // Cute lighter belly & dorsal stripes
      ctx.fillStyle = 'rgba(225, 246, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-cellSize * 0.06, cellSize * 0.07, cellSize * 0.24, cellSize * 0.08, 0, 0, TWO_PI);
      ctx.fill();

      ctx.strokeStyle = 'rgba(24, 82, 132, 0.45)';
      ctx.lineWidth = Math.max(1.5, cellSize * 0.028);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cellSize * 0.02, -cellSize * 0.15);
      ctx.quadraticCurveTo(cellSize * 0.06, 0, cellSize * 0.02, cellSize * 0.14);
      ctx.moveTo(cellSize * 0.13, -cellSize * 0.12);
      ctx.quadraticCurveTo(cellSize * 0.16, 0, cellSize * 0.13, cellSize * 0.11);
      ctx.stroke();

      // Cute fish eye & smile
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-cellSize * 0.24, -cellSize * 0.04, cellSize * 0.062, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#182433';
      ctx.beginPath();
      ctx.arc(-cellSize * 0.25, -cellSize * 0.04, cellSize * 0.036, 0, TWO_PI);
      ctx.fill();
    } else if (prop === 'yarn') {
      // Cozy crimson plush yarn ball with wool strands
      var yr = cellSize * 0.25;
      var yg = ctx.createRadialGradient(-yr * 0.3, -yr * 0.3, yr * 0.1, 0, 0, yr);
      yg.addColorStop(0, '#FF758F');
      yg.addColorStop(0.65, '#E63B58');
      yg.addColorStop(1, '#B5223C');
      ctx.fillStyle = yg;
      ctx.beginPath();
      ctx.arc(0, 0, yr, 0, TWO_PI);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 224, 232, 0.55)';
      ctx.lineWidth = Math.max(1.4, cellSize * 0.024);
      ctx.beginPath();
      ctx.arc(-yr * 0.2, 0, yr * 0.72, -0.9, 1.0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(yr * 0.18, -yr * 0.12, yr * 0.68, 1.3, 3.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, yr * 0.28, yr * 0.58, 3.4, 5.6);
      ctx.stroke();

      // Trailing loose yarn tail
      ctx.strokeStyle = '#E63B58';
      ctx.lineWidth = Math.max(2, cellSize * 0.032);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(yr * 0.75, yr * 0.55);
      ctx.quadraticCurveTo(yr * 1.25, yr * 0.9, yr * 1.4, yr * 0.45);
      ctx.stroke();
    } else if (prop === 'star') {
      // Puffy golden plush star pillow
      var outerR = cellSize * 0.29;
      var innerR = cellSize * 0.145;
      var sg = ctx.createRadialGradient(-outerR * 0.2, -outerR * 0.25, outerR * 0.08, 0, 0, outerR);
      sg.addColorStop(0, '#FFF199');
      sg.addColorStop(0.55, '#FFD045');
      sg.addColorStop(1, '#E59C20');
      ctx.fillStyle = sg;
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var r = i % 2 === 0 ? outerR : innerR;
        var a = -HALF_PI + (i * Math.PI) / 5;
        var sx = Math.cos(a) * r;
        var sy = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      // Cute kawaii blush on star pillow
      ctx.fillStyle = 'rgba(255, 130, 140, 0.55)';
      ctx.beginPath();
      ctx.arc(-cellSize * 0.065, cellSize * 0.03, cellSize * 0.028, 0, TWO_PI);
      ctx.arc(cellSize * 0.065, cellSize * 0.03, cellSize * 0.028, 0, TWO_PI);
      ctx.fill();
    } else if (prop === 'cushion') {
      // Pastel pink plush paw cushion
      var cw = cellSize * 0.56;
      var ch = cellSize * 0.40;
      var cg = ctx.createLinearGradient(0, -ch * 0.5, 0, ch * 0.5);
      cg.addColorStop(0, '#FFE4EC');
      cg.addColorStop(1, '#FFB4C9');
      ctx.fillStyle = cg;
      roundedRectPath(ctx, -cw * 0.5, -ch * 0.5, cw, ch, cellSize * 0.14);
      ctx.fill();
      ctx.strokeStyle = '#F28AA8';
      ctx.lineWidth = Math.max(1.5, cellSize * 0.022);
      ctx.stroke();
      // Tiny paw emblem on cushion
      ctx.fillStyle = '#FF7FA4';
      ctx.beginPath();
      ctx.ellipse(0, cellSize * 0.03, cellSize * 0.075, cellSize * 0.055, 0, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-cellSize * 0.07, -cellSize * 0.05, cellSize * 0.03, 0, TWO_PI);
      ctx.arc(0, -cellSize * 0.07, cellSize * 0.032, 0, TWO_PI);
      ctx.arc(cellSize * 0.07, -cellSize * 0.05, cellSize * 0.03, 0, TWO_PI);
      ctx.fill();
    }

    // Two adorable cat paws wrapping snugly OVER the toy edges so the cat truly hugs it!
    drawSinglePaw(ctx, -cellSize * 0.25, -cellSize * 0.14, 0.45, cellSize * 0.125, pawCol, padCol, false);
    drawSinglePaw(ctx, cellSize * 0.25, -cellSize * 0.14, -0.45, cellSize * 0.125, pawCol, padCol, false);

    ctx.restore();
  }

  // =========================================================================
  // 9. LIVING FACIAL EXPRESSIONS (Heterochromia, Blink, Gaze, Purr, Conflict)
  // =========================================================================
  function drawHeart(ctx, cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + r * 0.75);
    ctx.bezierCurveTo(cx - r * 1.15, cy + r * 0.10, cx - r * 1.10, cy - r * 0.85, cx, cy - r * 0.25);
    ctx.bezierCurveTo(cx + r * 1.10, cy - r * 0.85, cx + r * 1.15, cy + r * 0.10, cx, cy + r * 0.75);
    ctx.closePath();
    ctx.fill();
  }

  function drawGlossyEye(ctx, cx, cy, rx, ry, topCol, botCol, pupilCol, style, gazeX, gazeY, blinkAmt, isDarkFace, catId) {
    var openFactor = clamp(1 - blinkAmt, 0, 1);

    // Fully blinked shut -> cute curved eyelash arc
    if (openFactor < 0.16) {
      ctx.save();
      ctx.strokeStyle = isDarkFace ? '#F4ECD8' : '#2C201C';
      ctx.lineWidth = Math.max(1.8, rx * 0.24);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.85, cy + ry * 0.06);
      ctx.quadraticCurveTo(cx, cy + ry * 0.42, cx + rx * 0.85, cy + ry * 0.06);
      ctx.stroke();
      ctx.restore();
      return;
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, openFactor);

    // Iconic soft chartreuse glow halo behind classic black cat's glowing wide eyes
    if (catId === 'classic') {
      var glowR = Math.max(rx, ry) * 1.48;
      var glowGrad = ctx.createRadialGradient(0, 0, Math.min(rx, ry) * 0.65, 0, 0, glowR);
      glowGrad.addColorStop(0, 'rgba(218, 246, 72, 0.30)');
      glowGrad.addColorStop(1, 'rgba(218, 246, 72, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, TWO_PI);
      ctx.fill();
    }

    // Clip to eye shape
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, TWO_PI);
    ctx.save();
    ctx.clip();

    // Rich vertical iris gradient (sapphire jewel 3-stop on Ragdoll, vibrant chartreuse on Classic, crystal-clear heterochromia)
    var ig = ctx.createLinearGradient(0, -ry, 0, ry);
    if (catId === 'ragdoll') {
      ig.addColorStop(0, '#1D6CE6');
      ig.addColorStop(0.52, topCol || '#3693f6');
      ig.addColorStop(1, '#BCEBFF');
    } else if (catId === 'classic') {
      ig.addColorStop(0, '#E8FF5A');
      ig.addColorStop(0.58, topCol || '#DEF84B');
      ig.addColorStop(1, botCol || '#A8D41E');
    } else {
      ig.addColorStop(0, topCol);
      ig.addColorStop(1, botCol || topCol);
    }
    ctx.fillStyle = ig;
    ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 2.4);

    // Subtle deeper upper iris ring for glossy anime depth & crystal-clear heterochromia pop
    var topDepth = ctx.createLinearGradient(0, -ry, 0, -ry * 0.10);
    topDepth.addColorStop(0, 'rgba(12, 16, 32, 0.24)');
    topDepth.addColorStop(1, 'rgba(12, 16, 32, 0)');
    ctx.fillStyle = topDepth;
    ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 1.2);

    // Pupil shifted gently with gaze
    var gx = gazeX * rx * 0.24;
    var gy = gazeY * ry * 0.20;
    ctx.fillStyle = pupilCol || '#10141e';
    ctx.beginPath();
    if (style === 'wide') {
      // Iconic KuroCat crisp vertical-oval glowing eye pupil
      ctx.ellipse(gx, gy, rx * 0.42, ry * 0.65, 0, 0, TWO_PI);
    } else if (style === 'sleepy') {
      ctx.ellipse(gx, gy + ry * 0.06, rx * 0.46, ry * 0.54, 0, 0, TWO_PI);
    } else {
      ctx.ellipse(gx, gy, rx * 0.52, ry * 0.56, 0, 0, TWO_PI);
    }
    ctx.fill();

    // Bottom luminous jewel crescent bounce inside iris
    ctx.fillStyle = catId === 'ragdoll' ? 'rgba(218, 246, 255, 0.46)' : 'rgba(255, 255, 255, 0.30)';
    ctx.beginPath();
    ctx.ellipse(0, ry * 0.56, rx * 0.60, ry * 0.26, 0, 0, TWO_PI);
    ctx.fill();

    // Crisp glossy twin white catchlights on ALL eye styles!
    ctx.fillStyle = '#FFFFFF';
    if (style === 'wide') {
      ctx.beginPath();
      ctx.arc(-rx * 0.28 + gx * 0.32, -ry * 0.28 + gy * 0.32, rx * 0.25, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx * 0.25 + gx * 0.20, ry * 0.26 + gy * 0.20, rx * 0.115, 0, TWO_PI);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-rx * 0.28 + gx * 0.30, -ry * 0.28 + gy * 0.30, rx * 0.29, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx * 0.26 + gx * 0.20, ry * 0.26 + gy * 0.20, rx * 0.135, 0, TWO_PI);
      ctx.fill();
    }

    // Sleek half-lidded sleepy eyelid mask (leaves vibrant iris / heterochromia crystal clear)
    if (style === 'sleepy') {
      ctx.fillStyle = isDarkFace ? '#181c28' : '#3a3438';
      ctx.globalAlpha = 0.68;
      ctx.fillRect(-rx * 1.2, -ry * 1.2, rx * 2.4, ry * 0.72);
      ctx.globalAlpha = 1;
    }

    ctx.restore(); // end eye clip

    // Sculpted upper eyelash rim
    ctx.strokeStyle = isDarkFace ? 'rgba(255, 255, 255, 0.22)' : 'rgba(34, 24, 24, 0.80)';
    ctx.lineWidth = Math.max(1.2, rx * 0.145);
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (style === 'sleepy') {
      ctx.moveTo(-rx * 1.05, -ry * 0.44);
      ctx.lineTo(rx * 1.05, -ry * 0.44);
    } else {
      ctx.arc(0, 0, rx * 1.02, Math.PI * 1.12, Math.PI * 1.88);
    }
    ctx.stroke();

    ctx.restore();
  }

  function drawFace(ctx, cat, headR, opts) {
    var dark = isDarkCoat(cat);
    var conflictAmt = opts.conflictAlpha || 0;
    var purrAmt = opts.purrAmt || 0;
    var blinkAmt = opts.blinkAmt || 0;
    var meowOpen = opts.meowOpen || 0;
    var shadowLift = opts.shadowLift || 0;
    var gazeX = opts.localGazeX || 0;
    var gazeY = opts.localGazeY || 0;

    // 1. Cheeks (Rosy ovals or adorable heart cheeks!)
    var baseBlush = cat.blushAlways ? 0.50 : 0.0;
    var blushAlpha = clamp(Math.max(baseBlush, purrAmt * 0.72), 0, 0.78);
    var hasHeartCheeks = cat.secondaryAccessory === 'heart-blush' ||
      cat.id === 'sakura-berry-cat' ||
      cat.id === 'dopamine-mint-cat' ||
      cat.id === 'curly-twins-devon';

    if (blushAlpha > 0.02) {
      ctx.save();
      ctx.fillStyle = rgba(cat.cheekColor || '#f492a6', blushAlpha);
      if (hasHeartCheeks) {
        drawHeart(ctx, -headR * 0.58, headR * 0.24, headR * 0.14);
        drawHeart(ctx, headR * 0.58, headR * 0.24, headR * 0.14);
      } else {
        ctx.beginPath();
        ctx.ellipse(-headR * 0.58, headR * 0.24, headR * 0.19, headR * 0.115, 0, 0, TWO_PI);
        ctx.ellipse(headR * 0.58, headR * 0.24, headR * 0.19, headR * 0.115, 0, 0, TWO_PI);
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Extra-Kawaii Eyes (+15% larger at rest, +22% wider when picked up / dragged!)
    var eyeSpanX = headR * 0.41;
    var eyeY = -headR * 0.06;
    var widen = 1 + clamp(shadowLift * 0.22 + meowOpen * 0.06, 0, 0.25);
    var eyeRx = headR * (cat.eyeStyle === 'sparkle' ? 0.258 : 0.247) * widen;
    var eyeRy = headR * (cat.eyeStyle === 'sparkle' ? 0.282 : 0.259) * widen;

    if (conflictAmt > 0.25) {
      // Flustered angry > < squeezed eyes + furrowed brows!
      ctx.save();
      var strokeCol = dark ? '#FFF4D4' : '#2D1715';
      var rimCol = dark ? '#2D1715' : 'rgba(255,255,255,0.88)';
      var lw = Math.max(2.2, headR * 0.084);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Crisp contrast halo so > < reads cleanly over vivid scarlet conflict stripes!
      for (var pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = pass === 0 ? rimCol : strokeCol;
        ctx.lineWidth = pass === 0 ? lw + 2.4 : lw;
        // Left eye: >
        ctx.beginPath();
        ctx.moveTo(-eyeSpanX - eyeRx * 0.68, eyeY - eyeRy * 0.56);
        ctx.lineTo(-eyeSpanX + eyeRx * 0.60, eyeY);
        ctx.lineTo(-eyeSpanX - eyeRx * 0.68, eyeY + eyeRy * 0.56);
        ctx.stroke();
        // Right eye: <
        ctx.beginPath();
        ctx.moveTo(eyeSpanX + eyeRx * 0.68, eyeY - eyeRy * 0.56);
        ctx.lineTo(eyeSpanX - eyeRx * 0.60, eyeY);
        ctx.lineTo(eyeSpanX + eyeRx * 0.68, eyeY + eyeRy * 0.56);
        ctx.stroke();
      }
      ctx.restore();
    } else if (purrAmt > 0.25) {
      // Melting happy curved ^ ^ smiling eyes (bright luminous on dark cats like reference!)
      ctx.save();
      var purrStroke = dark ? (cat.eyeColor || '#F6E27A') : '#38241E';
      ctx.strokeStyle = purrStroke;
      ctx.lineWidth = Math.max(2.2, headR * 0.084);
      ctx.lineCap = 'round';
      // Left ^
      ctx.beginPath();
      ctx.moveTo(-eyeSpanX - eyeRx * 0.82, eyeY + eyeRy * 0.24);
      ctx.quadraticCurveTo(-eyeSpanX, eyeY - eyeRy * 0.68, -eyeSpanX + eyeRx * 0.82, eyeY + eyeRy * 0.24);
      ctx.stroke();
      // Right ^
      ctx.beginPath();
      ctx.moveTo(eyeSpanX - eyeRx * 0.82, eyeY + eyeRy * 0.24);
      ctx.quadraticCurveTo(eyeSpanX, eyeY - eyeRy * 0.68, eyeSpanX + eyeRx * 0.82, eyeY + eyeRy * 0.24);
      ctx.stroke();
      ctx.restore();
    } else {
      // Left eye
      drawGlossyEye(
        ctx, -eyeSpanX, eyeY, eyeRx, eyeRy,
        cat.eyeColor, cat.eyeColorBottom, cat.pupilColor,
        cat.eyeStyle, gazeX, gazeY, blinkAmt, dark, cat.id
      );
      // Right eye (TRUE HETEROCHROMIA via eyeColorRight / eyeColorRightBottom!)
      drawGlossyEye(
        ctx, eyeSpanX, eyeY, eyeRx, eyeRy,
        cat.eyeColorRight || cat.eyeColor,
        cat.eyeColorRightBottom || cat.eyeColorBottom,
        cat.pupilColor,
        cat.eyeStyle, gazeX, gazeY, blinkAmt, dark, cat.id
      );
    }

    // 3. Cute Tiny Nose
    var noseY = headR * 0.18;
    ctx.save();
    var noseFill = cat.noseColor || '#ec6e80';
    // Ensure black cat's nose stays delicately visible
    if (cat.id === 'classic') noseFill = '#463C4A';
    ctx.fillStyle = noseFill;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.095, noseY - headR * 0.045);
    ctx.lineTo(headR * 0.095, noseY - headR * 0.045);
    ctx.quadraticCurveTo(0, noseY + headR * 0.095, -headR * 0.095, noseY - headR * 0.045);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4. Living Mouth (:3 idle, pink oval 'o' when meowing!)
    var mouthY = headR * 0.26;
    var mouthStroke = dark ? '#EAE3D6' : '#4A342C';
    ctx.save();
    if (meowOpen > 0.08) {
      var mW = headR * (0.11 + meowOpen * 0.08);
      var mH = headR * (0.08 + meowOpen * 0.18);
      ctx.fillStyle = '#D94B68';
      ctx.beginPath();
      ctx.ellipse(0, mouthY + mH * 0.55, mW, mH, 0, 0, TWO_PI);
      ctx.fill();
      // Cute pink little tongue inside open meow mouth
      ctx.fillStyle = '#FFA3B5';
      ctx.beginPath();
      ctx.ellipse(0, mouthY + mH * 0.92, mW * 0.65, mH * 0.48, 0, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = mouthStroke;
      ctx.lineWidth = Math.max(1.4, headR * 0.045);
      ctx.beginPath();
      ctx.ellipse(0, mouthY + mH * 0.55, mW, mH, 0, 0, TWO_PI);
      ctx.stroke();
    } else if (cat.mouthShape === 'flat' && purrAmt < 0.25) {
      ctx.strokeStyle = mouthStroke;
      ctx.lineWidth = Math.max(1.4, headR * 0.046);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-headR * 0.11, mouthY + headR * 0.04);
      ctx.lineTo(headR * 0.11, mouthY + headR * 0.04);
      ctx.stroke();
    } else if (cat.mouthShape === 'smile') {
      ctx.strokeStyle = mouthStroke;
      ctx.lineWidth = Math.max(1.4, headR * 0.048);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-headR * 0.14, mouthY);
      ctx.quadraticCurveTo(0, mouthY + headR * 0.15, headR * 0.14, mouthY);
      ctx.stroke();
    } else if (cat.mouthShape !== 'none' || purrAmt >= 0.25) {
      // Classic adorable :3 cat mouth
      ctx.strokeStyle = mouthStroke;
      ctx.lineWidth = Math.max(1.4, headR * 0.048);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-headR * 0.18, mouthY + headR * 0.03);
      ctx.quadraticCurveTo(-headR * 0.09, mouthY + headR * 0.14, 0, mouthY + headR * 0.02);
      ctx.quadraticCurveTo(headR * 0.09, mouthY + headR * 0.14, headR * 0.18, mouthY + headR * 0.03);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Crisp Whiskers (Curly upward white whiskers for Mocha Miumiu!)
    ctx.save();
    var isCurly = cat.id === 'mocha-miumiu';
    ctx.strokeStyle = isCurly
      ? 'rgba(255, 255, 255, 0.92)'
      : (dark ? 'rgba(232, 230, 224, 0.66)' : 'rgba(82, 58, 48, 0.56)');
    ctx.lineWidth = Math.max(1.15, headR * (isCurly ? 0.044 : 0.034));
    ctx.lineCap = 'round';
    for (var s = -1; s <= 1; s += 2) {
      if (isCurly) {
        ctx.beginPath();
        ctx.moveTo(s * headR * 0.62, headR * 0.10);
        ctx.quadraticCurveTo(s * headR * 0.96, headR * 0.06, s * headR * 1.06, -headR * 0.06);
        ctx.moveTo(s * headR * 0.60, headR * 0.24);
        ctx.quadraticCurveTo(s * headR * 0.95, headR * 0.28, s * headR * 1.04, headR * 0.16);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(s * headR * 0.66, headR * 0.08);
        ctx.lineTo(s * headR * 1.06, headR * 0.02);
        ctx.moveTo(s * headR * 0.66, headR * 0.22);
        ctx.lineTo(s * headR * 1.05, headR * 0.25);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 10. SIGNATURE ACCESSORIES (All 22 Cats Faithful!)
  // =========================================================================
  function drawBowtie(ctx, cx, cy, r, col, isPopArt) {
    ctx.save();
    ctx.translate(cx, cy);
    // Soft drop shadow
    ctx.fillStyle = 'rgba(40, 20, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.16, r * 1.08, r * 0.48, 0, 0, TWO_PI);
    ctx.fill();

    // Left & right bow wings
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-r * 1.05, -r * 0.56);
    ctx.quadraticCurveTo(-r * 1.22, 0, -r * 1.05, r * 0.56);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = isPopArt ? '#ffffff' : col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 1.05, -r * 0.56);
    ctx.quadraticCurveTo(r * 1.22, 0, r * 1.05, r * 0.56);
    ctx.closePath();
    ctx.fill();

    if (isPopArt) {
      ctx.strokeStyle = '#1b1a1e';
      ctx.lineWidth = Math.max(1.2, r * 0.12);
      ctx.stroke();
    }

    // Center bow knot
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(-r * 0.10, -r * 0.10, r * 0.12, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  function drawSingleAccessory(ctx, kind, color, cat, headR, time, compactNeck) {
    if (!kind || kind === 'none' || kind === 'heart-blush') return;

    ctx.save();

    if (kind === 'tophat') {
      // Sleek gentleman silk top hat (优雅Tom叔)
      ctx.translate(0, -headR * 0.90);
      ctx.rotate(-0.06);
      // Brim
      ctx.fillStyle = color || '#1c1e26';
      ctx.beginPath();
      ctx.ellipse(0, headR * 0.08, headR * 0.66, headR * 0.16, 0, 0, TWO_PI);
      ctx.fill();
      // Crown cylinder
      roundedRectPath(ctx, -headR * 0.40, -headR * 0.54, headR * 0.80, headR * 0.62, headR * 0.10);
      ctx.fill();
      // Silk highlight sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.fillRect(-headR * 0.24, -headR * 0.48, headR * 0.14, headR * 0.46);
      // Crimson satin ribbon band
      ctx.fillStyle = '#d93b48';
      ctx.fillRect(-headR * 0.40, -headR * 0.08, headR * 0.80, headR * 0.14);
    }

    else if (kind === 'moon_crown') {
      // Egyptian gold crescent moon forehead emblem (夜砂)
      ctx.translate(0, -headR * 0.54);
      ctx.fillStyle = color || '#f7cc52';
      ctx.beginPath();
      ctx.arc(0, 0, headR * 0.22, 0.25 * Math.PI, 0.75 * Math.PI, false);
      ctx.arc(0, -headR * 0.08, headR * 0.19, 0.72 * Math.PI, 0.28 * Math.PI, true);
      ctx.closePath();
      ctx.fill();
      // Crescent stroke & glowing jade gem inside
      ctx.strokeStyle = color || '#f7cc52';
      ctx.lineWidth = Math.max(1.8, headR * 0.065);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -headR * 0.04, headR * 0.19, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#5eead4';
      ctx.beginPath();
      ctx.arc(0, -headR * 0.02, headR * 0.075, 0, TWO_PI);
      ctx.fill();
    }

    else if (kind === 'crown') {
      // Sakura Calico gold pearl crown OR Ice Princess ice-crystal crown
      var isIce = cat.id === 'ice-snow-princess';
      ctx.translate(0, -headR * 0.86);
      ctx.fillStyle = color || '#f7c948';
      ctx.beginPath();
      ctx.moveTo(-headR * 0.42, headR * 0.14);
      ctx.lineTo(-headR * 0.48, -headR * 0.30);
      ctx.lineTo(-headR * 0.18, -headR * 0.06);
      ctx.lineTo(0, -headR * 0.40);
      ctx.lineTo(headR * 0.18, -headR * 0.06);
      ctx.lineTo(headR * 0.48, -headR * 0.30);
      ctx.lineTo(headR * 0.42, headR * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = isIce ? '#ffffff' : '#d6971c';
      ctx.lineWidth = Math.max(1.2, headR * 0.04);
      ctx.stroke();
      // Pearls / gems at crown peaks
      ctx.fillStyle = isIce ? '#ffffff' : '#fff5f8';
      ctx.beginPath();
      ctx.arc(-headR * 0.48, -headR * 0.32, headR * 0.07, 0, TWO_PI);
      ctx.arc(0, -headR * 0.42, headR * 0.09, 0, TWO_PI);
      ctx.arc(headR * 0.48, -headR * 0.32, headR * 0.07, 0, TWO_PI);
      ctx.fill();
      // Center jewel
      ctx.fillStyle = isIce ? '#00b4f0' : '#ff8fab';
      ctx.beginPath();
      ctx.arc(0, -headR * 0.04, headR * 0.08, 0, TWO_PI);
      ctx.fill();
    }

    else if (kind === 'halo') {
      // Floating strawberry-pink angel halo (粉猫)
      var bob = Math.sin(time * 2.4) * headR * 0.04;
      ctx.translate(0, -headR * 1.18 + bob);
      ctx.strokeStyle = color || '#ff8097';
      ctx.lineWidth = Math.max(2.6, headR * 0.105);
      ctx.beginPath();
      ctx.ellipse(0, 0, headR * 0.52, headR * 0.16, 0, 0, TWO_PI);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = Math.max(1.1, headR * 0.038);
      ctx.beginPath();
      ctx.ellipse(0, -headR * 0.02, headR * 0.48, headR * 0.12, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    }

    else if (kind === 'witch_hat' || kind === 'witch-hat') {
      // Starry dark-purple wizard hat (青瓷蓝)
      ctx.translate(0, -headR * 0.80);
      ctx.rotate(-0.08);
      // Wide brim
      ctx.fillStyle = color || '#2d214a';
      ctx.beginPath();
      ctx.ellipse(0, headR * 0.06, headR * 0.88, headR * 0.22, 0, 0, TWO_PI);
      ctx.fill();
      // Pointed conical crown
      ctx.beginPath();
      ctx.moveTo(-headR * 0.48, headR * 0.04);
      ctx.quadraticCurveTo(-headR * 0.22, -headR * 0.56, headR * 0.16, -headR * 0.94);
      ctx.quadraticCurveTo(headR * 0.34, -headR * 0.44, headR * 0.48, headR * 0.04);
      ctx.closePath();
      ctx.fill();
      // Gold hatband & star charm
      ctx.strokeStyle = '#f5cb5c';
      ctx.lineWidth = Math.max(2, headR * 0.085);
      ctx.beginPath();
      ctx.moveTo(-headR * 0.44, -headR * 0.04);
      ctx.quadraticCurveTo(0, headR * 0.06, headR * 0.44, -headR * 0.04);
      ctx.stroke();
      ctx.fillStyle = '#ffe588';
      drawMiniStar(ctx, -headR * 0.05, -headR * 0.36, headR * 0.14);
    }

    else if (kind === 'glasses') {
      // Delicate golden round wire-frame glasses (青瓷蓝) framed around enlarged kawaii eyes
      var gx = headR * 0.41;
      var gy = -headR * 0.06;
      var gr = headR * 0.315;
      ctx.strokeStyle = color || '#e6be5a';
      ctx.lineWidth = Math.max(1.6, headR * 0.056);
      // Subtle lens tint
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(-gx, gy, gr, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      // Bridge & temple arms
      ctx.beginPath();
      ctx.moveTo(-gx + gr, gy - headR * 0.02);
      ctx.quadraticCurveTo(0, gy - headR * 0.08, gx - gr, gy - headR * 0.02);
      ctx.moveTo(-gx - gr, gy);
      ctx.lineTo(-headR * 0.90, gy - headR * 0.05);
      ctx.moveTo(gx + gr, gy);
      ctx.lineTo(headR * 0.90, gy - headR * 0.05);
      ctx.stroke();
    }

    else if (kind === 'beret') {
      // Warm golden French artist beret (卷卷双生)
      ctx.translate(headR * 0.08, -headR * 0.80);
      ctx.rotate(0.14);
      // Little top beret stem
      ctx.strokeStyle = '#c49022';
      ctx.lineWidth = Math.max(2, headR * 0.07);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -headR * 0.26);
      ctx.lineTo(headR * 0.06, -headR * 0.42);
      ctx.stroke();
      // Plush beret pancake
      ctx.fillStyle = color || '#f2c14e';
      ctx.beginPath();
      ctx.ellipse(0, 0, headR * 0.68, headR * 0.28, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 250, 224, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-headR * 0.14, -headR * 0.08, headR * 0.36, headR * 0.11, -0.1, 0, TWO_PI);
      ctx.fill();
    }

    else if (kind === 'hairclip' || kind === 'fish_clip') {
      // Orange dried-fish hairclip clipped beside right ear (银雾缅因·团团)
      ctx.translate(headR * 0.46, -headR * 0.62);
      ctx.rotate(0.32);
      ctx.fillStyle = color || '#f59e3d';
      ctx.beginPath();
      ctx.ellipse(0, 0, headR * 0.24, headR * 0.13, 0, 0, TWO_PI);
      ctx.fill();
      // Fish tail
      ctx.beginPath();
      ctx.moveTo(headR * 0.18, 0);
      ctx.lineTo(headR * 0.36, -headR * 0.12);
      ctx.lineTo(headR * 0.36, headR * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#3d2412';
      ctx.beginPath();
      ctx.arc(-headR * 0.11, -headR * 0.02, headR * 0.032, 0, TWO_PI);
      ctx.fill();
    }

    else if (kind === 'kiwi_clip') {
      // 3D Kiwi slice hairclip on right ear (猕猴桃布偶猫)
      ctx.translate(headR * 0.50, -headR * 0.66);
      var kr = headR * 0.24;
      // Kiwi peel rim
      ctx.fillStyle = '#75912e';
      ctx.beginPath();
      ctx.arc(0, 0, kr, 0, TWO_PI);
      ctx.fill();
      // Bright green kiwi flesh
      ctx.fillStyle = color || '#abcf53';
      ctx.beginPath();
      ctx.arc(0, 0, kr * 0.84, 0, TWO_PI);
      ctx.fill();
      // Creamy-white kiwi center
      ctx.fillStyle = '#f4fae0';
      ctx.beginPath();
      ctx.ellipse(0, 0, kr * 0.34, kr * 0.28, 0, 0, TWO_PI);
      ctx.fill();
      // Tiny radial black seeds
      ctx.fillStyle = '#242914';
      for (var k = 0; k < 7; k++) {
        var ka = (k * TWO_PI) / 7;
        ctx.beginPath();
        ctx.arc(Math.cos(ka) * kr * 0.54, Math.sin(ka) * kr * 0.54, kr * 0.075, 0, TWO_PI);
        ctx.fill();
      }
    }

    else if (kind === 'sprout') {
      // Lucky two-leaf green sprout (多巴胺 咪)
      ctx.translate(0, -headR * 0.86);
      ctx.strokeStyle = '#47a839';
      ctx.lineWidth = Math.max(2, headR * 0.075);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, headR * 0.10);
      ctx.quadraticCurveTo(0, -headR * 0.16, 0, -headR * 0.30);
      ctx.stroke();
      ctx.fillStyle = color || '#66cc52';
      ctx.beginPath();
      ctx.ellipse(-headR * 0.22, -headR * 0.32, headR * 0.22, headR * 0.12, -0.45, 0, TWO_PI);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(headR * 0.22, -headR * 0.32, headR * 0.22, headR * 0.12, 0.45, 0, TWO_PI);
      ctx.fill();
    }

    else if (kind === 'leaf') {
      // Cozy peach leaf perched on crown (蜜桃猫)
      ctx.translate(0, -headR * 0.86);
      ctx.strokeStyle = '#4c9e3c';
      ctx.lineWidth = Math.max(2, headR * 0.07);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, headR * 0.08);
      ctx.quadraticCurveTo(headR * 0.04, -headR * 0.16, headR * 0.10, -headR * 0.28);
      ctx.stroke();
      ctx.fillStyle = color || '#66cc52';
      ctx.beginPath();
      ctx.ellipse(headR * 0.16, -headR * 0.28, headR * 0.25, headR * 0.13, -0.32, 0, TWO_PI);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = Math.max(1, headR * 0.03);
      ctx.beginPath();
      ctx.moveTo(headR * 0.02, -headR * 0.23);
      ctx.lineTo(headR * 0.32, -headR * 0.33);
      ctx.stroke();
    }

    else if (kind === 'tangerine' || kind === 'fruit') {
      // Plump miniature tangerine sitting on top of head (小橘猫)
      ctx.translate(0, -headR * 0.94);
      var tr = headR * 0.25;
      var tg = ctx.createRadialGradient(-tr * 0.25, -tr * 0.25, tr * 0.1, 0, 0, tr);
      tg.addColorStop(0, '#ffc46b');
      tg.addColorStop(0.6, color || '#ff9f43');
      tg.addColorStop(1, '#dc6c18');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.ellipse(0, 0, tr * 1.12, tr * 0.94, 0, 0, TWO_PI);
      ctx.fill();
      // Tiny green leaf on tangerine
      ctx.fillStyle = '#53b848';
      ctx.beginPath();
      ctx.ellipse(tr * 0.45, -tr * 0.88, tr * 0.52, tr * 0.24, -0.4, 0, TWO_PI);
      ctx.fill();
    }

    else if (kind === 'scarf') {
      // Cozy red knitted wool scarf around neck with neatly tucked end (小橘猫)
      var neckY = compactNeck ? headR * 0.60 : headR * 0.66;
      ctx.translate(0, neckY);
      ctx.fillStyle = color || '#cc2a2a';
      roundedRectPath(ctx, -headR * 0.62, -headR * 0.14, headR * 1.24, headR * 0.28, headR * 0.13);
      ctx.fill();
      // Hanging knit scarf tail on right side (kept snug inside silhouette when head sits below torso)
      var tailH = compactNeck ? headR * 0.28 : headR * 0.40;
      roundedRectPath(ctx, headR * 0.20, headR * 0.05, headR * 0.26, tailH, headR * 0.09);
      ctx.fill();
      // Cozy knit texture ribs
      ctx.strokeStyle = 'rgba(255, 195, 195, 0.35)';
      ctx.lineWidth = Math.max(1.2, headR * 0.04);
      for (var rx = -0.42; rx <= 0.42; rx += 0.21) {
        ctx.beginPath();
        ctx.moveTo(headR * rx, -headR * 0.10);
        ctx.lineTo(headR * rx, headR * 0.10);
        ctx.stroke();
      }
    }

    else if (kind === 'bow' || kind === 'bowtie') {
      var isPop = cat.id === 'mondrian-pop-cat';
      drawBowtie(ctx, 0, compactNeck ? headR * 0.62 : headR * 0.68, headR * 0.26, color || '#d93b48', isPop);
    }

    else if (kind === 'bell') {
      // Pastel pink bow + glossy pearl bell at neck (超萌三花大王)
      var bellY = compactNeck ? headR * 0.62 : headR * 0.68;
      drawBowtie(ctx, 0, bellY, headR * 0.25, color || '#ffd0de', false);
      ctx.fillStyle = '#f7c948';
      ctx.beginPath();
      ctx.arc(0, bellY + headR * 0.14, headR * 0.125, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#fff9d6';
      ctx.beginPath();
      ctx.arc(-headR * 0.04, bellY + headR * 0.10, headR * 0.04, 0, TWO_PI);
      ctx.fill();
    }

    else if (kind === 'collar' || kind === 'pearl_necklace' || kind === 'snowflake_collar' || kind === 'lantern_collar') {
      ctx.translate(0, compactNeck ? headR * 0.60 : headR * 0.65);
      if (kind === 'pearl_necklace') {
        // Sapphire-pearl beaded necklace (多巴胺 咪)
        for (var p = -3; p <= 3; p++) {
          var px = p * headR * 0.16;
          var py = Math.abs(p) * -headR * 0.025;
          ctx.fillStyle = (p === 0) ? '#4f86f7' : (Math.abs(p) % 2 === 1 ? '#ffffff' : (color || '#7fa8eb'));
          ctx.beginPath();
          ctx.arc(px, py, p === 0 ? headR * 0.11 : headR * 0.075, 0, TWO_PI);
          ctx.fill();
        }
      } else {
        // Collar band curve
        ctx.strokeStyle = color || '#bf903d';
        ctx.lineWidth = Math.max(2.2, headR * 0.095);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-headR * 0.56, -headR * 0.06);
        ctx.quadraticCurveTo(0, headR * 0.16, headR * 0.56, -headR * 0.06);
        ctx.stroke();

        if (kind === 'snowflake_collar') {
          // Sparkling ice snowflake charm (冰雪公主)
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = Math.max(1.4, headR * 0.045);
          for (var a = 0; a < 3; a++) {
            var sa = (a * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(-Math.cos(sa) * headR * 0.14, headR * 0.15 - Math.sin(sa) * headR * 0.14);
            ctx.lineTo(Math.cos(sa) * headR * 0.14, headR * 0.15 + Math.sin(sa) * headR * 0.14);
            ctx.stroke();
          }
        } else if (kind === 'lantern_collar') {
          // Silver-framed glowing blue lantern cross charm (星夜小菲)
          ctx.fillStyle = '#dce8ff';
          roundedRectPath(ctx, -headR * 0.12, headR * 0.02, headR * 0.24, headR * 0.28, headR * 0.06);
          ctx.fill();
          ctx.fillStyle = '#53b8ff';
          ctx.fillRect(-headR * 0.075, headR * 0.065, headR * 0.15, headR * 0.19);
        } else {
          // Nile Egyptian blue-gold winged turquoise pendant
          ctx.fillStyle = '#378875';
          ctx.beginPath();
          ctx.moveTo(0, headR * 0.02);
          ctx.lineTo(headR * 0.12, headR * 0.14);
          ctx.lineTo(0, headR * 0.28);
          ctx.lineTo(-headR * 0.12, headR * 0.14);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#f7cc52';
          ctx.lineWidth = Math.max(1.2, headR * 0.04);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  function drawAccessories(ctx, cat, headR, time, compactNeck) {
    // Draw neck accessories slightly before/after cleanly
    drawSingleAccessory(ctx, cat.accessory, cat.accessoryColor, cat, headR, time, compactNeck);
    if (cat.secondaryAccessory) {
      drawSingleAccessory(ctx, cat.secondaryAccessory, cat.secondaryAccessoryColor, cat, headR, time, compactNeck);
    }
  }

  function drawAngerSpark(ctx, headR, conflictAlpha, time) {
    if (conflictAlpha <= 0.25) return;
    var pulse = 1 + Math.sin(time * 18) * 0.08;
    ctx.save();
    ctx.translate(headR * 0.88, -headR * 0.72);
    ctx.scale(pulse, pulse);
    ctx.globalAlpha = clamp((conflictAlpha - 0.25) * 1.4, 0, 1);
    var r = headR * 0.24;
    ctx.lineCap = 'round';
    for (var pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass === 0 ? '#FFFFFF' : '#FF2E43';
      ctx.lineWidth = pass === 0 ? Math.max(3.6, r * 0.48) : Math.max(2.0, r * 0.26);
      // 4 inward anime anger curves
      for (var q = 0; q < 4; q++) {
        ctx.save();
        ctx.rotate(q * HALF_PI);
        ctx.beginPath();
        ctx.moveTo(-r * 0.9, -r * 0.24);
        ctx.quadraticCurveTo(-r * 0.26, -r * 0.26, -r * 0.24, -r * 0.9);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 11. PUBLIC: drawPolyominoCat(ctx, opts)
  // =========================================================================
  function drawPolyominoCat(ctx, opts) {
    if (!ctx || !opts || !opts.rotShape) return;
    var cat = getCat(opts.cat);
    var rotShape = opts.rotShape;
    var cellSize = opts.cellSize || 84;
    var prop = opts.prop || 'none';
    var outlineAlpha = opts.outlineAlpha || 0;
    var conflictAlpha = opts.conflictAlpha || 0;
    var conflictScroll = opts.conflictScroll || 0;
    var bendX = opts.bendX || 0;
    var bendY = opts.bendY || 0;
    var grabT = (typeof opts.grabT === 'number' && isFinite(opts.grabT)) ? opts.grabT : 0.5;
    var breathPhase = opts.breathPhase || 0;
    var blinkAmt = opts.blinkAmt || 0;
    var earTwitch = opts.earTwitch || 0;
    var gazeX = opts.gazeX || 0;
    var gazeY = opts.gazeY || 0;
    var meowOpen = opts.meowOpen || 0;
    var purrAmt = opts.purrAmt || 0;
    var shadowLift = opts.shadowLift || 0;
    var flusterAmt = opts.flusterAmt || 0;
    var time = opts.time || 0;

    // Gentle living breathing & micro purr hum (constant low/high frequencies only)
    var breath = Math.sin(breathPhase);
    var breathAmp = 0.014 + purrAmt * 0.010;
    var scaleX = 1 - breath * breathAmp * 0.65;
    var scaleY = 1 + breath * breathAmp;
    var purrJitterX = purrAmt > 0.05 ? Math.sin(time * 52) * 0.45 * purrAmt : 0;

    var skel = computeSkeleton(rotShape, cellSize, bendX, bendY, time, grabT);

    // Compute tight logical bounding box with generous padding for parabolic 1.45x bend, ears, tail, accessories & outlines
    var halfW = rotShape.width * cellSize * 0.5;
    var halfH = rotShape.height * cellSize * 0.5;
    var pad = cellSize * 1.25 + Math.max(Math.abs(bendX), Math.abs(bendY)) * 1.65;
    var minX = -halfW - pad;
    var minY = -halfH - pad;
    var boxW = (halfW + pad) * 2;
    var boxH = (halfH + pad) * 2;

    var res = getRenderScale(ctx);
    var pxW = Math.ceil(boxW * res);
    var pxH = Math.ceil(boxH * res);
    var maskSlot = getScratch('mask', pxW, pxH);
    var bodySlot = getScratch('body', pxW, pxH);

    ctx.save();
    if (purrJitterX) ctx.translate(purrJitterX, 0);
    ctx.scale(scaleX, scaleY);

    // -----------------------------------------------------------------------
    // LAYER 1: Warm Cocoa Contact Shadow (#5C2A1A) via flat alpha mask
    // -----------------------------------------------------------------------
    var shOffX = lerp(-3, -10, shadowLift);
    var shOffY = lerp(4, 15, shadowLift);
    var shAlpha = lerp(0.24, 0.30, shadowLift);

    if (maskSlot) {
      var mCtx = maskSlot.ctx;
      mCtx.setTransform(1, 0, 0, 1, 0, 0);
      mCtx.clearRect(0, 0, pxW, pxH);
      mCtx.setTransform(res, 0, 0, res, -minX * res, -minY * res);
      drawFullSilhouette(mCtx, skel, cat, cellSize, prop, earTwitch, 0, '#5C2A1A');

      // Two soft concentric passes for feathered shadow without slow ctx.filter
      ctx.save();
      ctx.globalAlpha = shAlpha * 0.38;
      ctx.drawImage(maskSlot.canvas, 0, 0, pxW, pxH, minX + shOffX - 2.2, minY + shOffY + 2.2, boxW + 4.4, boxH + 4.4);
      ctx.globalAlpha = shAlpha * 0.68;
      ctx.drawImage(maskSlot.canvas, 0, 0, pxW, pxH, minX + shOffX, minY + shOffY, boxW, boxH);
      ctx.restore();
    } else {
      ctx.save();
      ctx.translate(shOffX, shOffY);
      ctx.globalAlpha = shAlpha;
      drawFullSilhouette(ctx, skel, cat, cellSize, prop, earTwitch, 0, '#5C2A1A');
      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // LAYER 2: White Sticker Outline (hover/drag ONLY) & Red Conflict Contour
    // -----------------------------------------------------------------------
    var outlineExpand = Math.max(3.6, cellSize * 0.048);
    if (outlineAlpha > 0.01 && conflictAlpha < 0.85) {
      if (maskSlot) {
        var omCtx = maskSlot.ctx;
        omCtx.setTransform(1, 0, 0, 1, 0, 0);
        omCtx.clearRect(0, 0, pxW, pxH);
        omCtx.setTransform(res, 0, 0, res, -minX * res, -minY * res);
        drawFullSilhouette(omCtx, skel, cat, cellSize, prop, earTwitch, outlineExpand, '#FFFFFF');
        ctx.save();
        ctx.globalAlpha = clamp(outlineAlpha, 0, 1);
        ctx.drawImage(maskSlot.canvas, 0, 0, pxW, pxH, minX, minY, boxW, boxH);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = clamp(outlineAlpha, 0, 1);
        drawFullSilhouette(ctx, skel, cat, cellSize, prop, earTwitch, outlineExpand, '#FFFFFF');
        ctx.restore();
      }
    }

    if (conflictAlpha > 0.01) {
      var redExpand = Math.max(3.6, cellSize * 0.048);
      if (maskSlot) {
        var rmCtx = maskSlot.ctx;
        rmCtx.setTransform(1, 0, 0, 1, 0, 0);
        rmCtx.clearRect(0, 0, pxW, pxH);
        rmCtx.setTransform(res, 0, 0, res, -minX * res, -minY * res);
        drawFullSilhouette(rmCtx, skel, cat, cellSize, prop, earTwitch, redExpand, '#FF3347');
        ctx.save();
        ctx.globalAlpha = clamp(conflictAlpha * 1.15, 0, 1);
        ctx.drawImage(maskSlot.canvas, 0, 0, pxW, pxH, minX, minY, boxW, boxH);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = clamp(conflictAlpha, 0, 1);
        drawFullSilhouette(ctx, skel, cat, cellSize, prop, earTwitch, redExpand, '#FF3347');
        ctx.restore();
      }
    }

    // -----------------------------------------------------------------------
    // LAYER 3: Strictly Clipped Body + Coat Patterns + 2.5D Shading + Hazard Stripes
    // -----------------------------------------------------------------------
    if (bodySlot) {
      var bCtx = bodySlot.ctx;
      bCtx.setTransform(1, 0, 0, 1, 0, 0);
      bCtx.clearRect(0, 0, pxW, pxH);
      bCtx.setTransform(res, 0, 0, res, -minX * res, -minY * res);

      // 3a. Solid base coat silhouette (without hugged prop so prop draws cleanly on top)
      bCtx.globalCompositeOperation = 'source-over';
      drawFullSilhouette(bCtx, skel, cat, cellSize, 'none', earTwitch, 0, cat.furBase);

      // 3b. Clipped authentic coat markings (source-atop prevents ANY bleed!)
      bCtx.globalCompositeOperation = 'source-atop';
      paintCoatPattern(bCtx, skel, cat, cellSize, time);

      // 3c. Ear outer/tip/inner details (clipped cleanly inside silhouette before shading)
      paintEarDetails(bCtx, skel, cat, cellSize, earTwitch);

      // 3d. Clipped plush 2.5D cylindrical fur shading + underside AO + 1.2px warm inner contour
      paintPlushShading(bCtx, skel, cat, cellSize, minX, minY, boxW, boxH, maskSlot, pxW, pxH, res, earTwitch);

      // 3e. Paws & pink toe-beans
      paintPaws(bCtx, skel, cat, cellSize, prop);

      // 3f. 45-degree scrolling vivid scarlet conflict hazard stripes strictly clipped to silhouette!
      if (conflictAlpha > 0.01) {
        paintConflictHazardStripes(bCtx, cat, conflictAlpha, conflictScroll, cellSize, minX, minY, boxW, boxH);
      }

      bCtx.globalCompositeOperation = 'source-over';
      ctx.drawImage(bodySlot.canvas, 0, 0, pxW, pxH, minX, minY, boxW, boxH);
    } else {
      // Fallback for non-DOM environments
      drawFullSilhouette(ctx, skel, cat, cellSize, 'none', earTwitch, 0, cat.furBase);
      paintEarDetails(ctx, skel, cat, cellSize, earTwitch);
      paintPaws(ctx, skel, cat, cellSize, prop);
    }

    // -----------------------------------------------------------------------
    // LAYER 4: Hugged Plush Toys (with wrapping front paws on top)
    // -----------------------------------------------------------------------
    if (prop && prop !== 'none') {
      drawHuggedProp(ctx, prop, skel, cat, cellSize);
    }

    // -----------------------------------------------------------------------
    // LAYER 5 & 6: Living Face + Signature Accessories + Conflict Anger Mark
    // -----------------------------------------------------------------------
    var headR = cellSize * 0.465;
    var cosH = Math.cos(-skel.headAngle);
    var sinH = Math.sin(-skel.headAngle);
    var localGazeX = clamp(gazeX * cosH - gazeY * sinH, -1, 1);
    var localGazeY = clamp(gazeX * sinH + gazeY * cosH, -1, 1);

    ctx.save();
    ctx.translate(skel.headPos.x, skel.headPos.y);
    ctx.rotate(skel.headAngle);

    var angryAmt = Math.max(conflictAlpha, flusterAmt);
    drawFace(ctx, cat, headR, {
      conflictAlpha: angryAmt,
      purrAmt: purrAmt,
      blinkAmt: blinkAmt,
      meowOpen: meowOpen,
      shadowLift: shadowLift,
      localGazeX: localGazeX,
      localGazeY: localGazeY
    });

    drawAccessories(ctx, cat, headR, time, skel.isHeadDown);
    drawAngerSpark(ctx, headR, angryAmt, time);

    ctx.restore();
    ctx.restore();
  }

  // =========================================================================
  // 12. PUBLIC: drawCatAvatar(ctx, cat, cx, cy, radius, opts)
  //     Designer Collectible Enamel Badge for the 22-Cat Collection Gallery
  // =========================================================================
  function getAvatarBackdrop(cat) {
    if (isDarkCoat(cat)) {
      return ['#FFF3D6', '#F9DFB8']; // Warm sunlit cream so dark coats pop gloriously
    }
    if (luma(cat.furBase) > 0.88) {
      return ['#F5E8F6', '#E5D3EC']; // Soft dreamy lavender-blush so snow-white coats pop
    }
    return ['#FFF7EB', '#F6E5D0']; // Cozy honey-ivory
  }

  function hasCatAccessory(cat, list) {
    return list.indexOf(cat.accessory) >= 0 || list.indexOf(cat.secondaryAccessory) >= 0;
  }

  function drawCatAvatar(ctx, catInput, cx, cy, radius, opts) {
    if (!ctx) return;
    var cat = getCat(catInput);
    var o = opts || {};
    var time = o.time || 0;
    var purrAmt = o.purrAmt || 0;
    var blinkAmt = o.blinkAmt || 0;
    var unlocked = o.unlocked !== false;
    var showRing = o.showRing !== false;

    // Give tall/floating top accessories generous medallion breathing room (checks primary + secondary!)
    var tallOffsetList = ['tophat', 'witch_hat', 'witch-hat', 'halo', 'sprout', 'crown', 'tangerine', 'fruit', 'leaf', 'beret'];
    var compactHeadList = ['halo', 'witch_hat', 'witch-hat', 'tophat', 'tangerine', 'fruit', 'sprout'];
    var headOffsetY = hasCatAccessory(cat, tallOffsetList) ? radius * 0.22 : radius * 0.10;
    var headR = hasCatAccessory(cat, compactHeadList) ? radius * 0.49 : radius * 0.56;

    ctx.save();
    ctx.translate(cx, cy);

    // 1. Medallion backdrop
    var bgPair = getAvatarBackdrop(cat);
    var bgGrad = ctx.createRadialGradient(-radius * 0.25, -radius * 0.30, radius * 0.10, 0, 0, radius);
    bgGrad.addColorStop(0, o.bg || bgPair[0]);
    bgGrad.addColorStop(1, o.bgBottom || bgPair[1]);

    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, TWO_PI);
    ctx.fillStyle = bgGrad;
    ctx.fill();

    // Clip shoulders & plush portrait neatly inside medallion
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.96, 0, TWO_PI);
    ctx.clip();

    if (!unlocked) {
      ctx.globalAlpha = 0.28;
    }

    // Subtle soft neck/shoulders pillow inside bottom of medallion
    ctx.fillStyle = cat.furBase;
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.80, headR * 1.18, headR * 0.78, 0, 0, TWO_PI);
    ctx.fill();
    if (cat.bellyColor && cat.bellyColor !== cat.furBase) {
      ctx.fillStyle = cat.bellyColor;
      ctx.beginPath();
      ctx.ellipse(0, radius * 0.88, headR * 0.62, headR * 0.56, 0, 0, TWO_PI);
      ctx.fill();
    }

    // Little fluffy tail peeking from side in the badge!
    ctx.save();
    ctx.strokeStyle = cat.tailColor || cat.furBase;
    ctx.lineWidth = headR * (cat.tailFluffy ? 0.34 : 0.24);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headR * 0.72, radius * 0.64);
    ctx.quadraticCurveTo(headR * 1.24, radius * 0.44, headR * 1.12, radius * 0.10);
    ctx.stroke();
    if (cat.tailTip && cat.tailTip !== cat.tailColor) {
      ctx.fillStyle = cat.tailTip;
      ctx.beginPath();
      ctx.arc(headR * 1.12, radius * 0.10, headR * 0.16, 0, TWO_PI);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.translate(0, headOffsetY);

    // Ears
    for (var s = -1; s <= 1; s += 2) {
      var g = traceEarPath(ctx, s, headR, cat.earShape, 0);
      var avEarCol = cat.earOuter || cat.furBase;
      if (cat.id === 'mondrian-pop-cat') {
        avEarCol = s < 0 ? '#f72b2b' : '#3f6ae9';
      }
      ctx.fillStyle = avEarCol;
      ctx.fill();
      if (cat.earTip && cat.id !== 'mondrian-pop-cat' && cat.earTip.toLowerCase() !== avEarCol.toLowerCase()) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = cat.earTip;
        ctx.beginPath();
        ctx.arc(g.tipX, g.tipY + headR * 0.06, headR * 0.24, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = cat.earInner || '#f4c0c7';
      if (cat.earShape === 'round') {
        ctx.beginPath();
        ctx.arc(g.innerX, g.innerY + headR * 0.02, g.innerR, 0, TWO_PI);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(s * headR * 0.35, -headR * 0.56);
        ctx.quadraticCurveTo(s * headR * 0.56, -headR * 0.92, g.tipX * 0.90, g.tipY * 0.84);
        ctx.quadraticCurveTo(s * headR * 0.76, -headR * 0.72, s * headR * 0.74, -headR * 0.42);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Round plush head with clipped authentic coat markings!
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, headR * 1.04, headR * 0.95, 0, 0, TWO_PI);
    ctx.fillStyle = cat.furBase;
    ctx.fill();
    ctx.clip();

    // Synthesize a 1-cell skeleton centered at (0,0) to reuse exact coat pattern logic!
    var miniCell = headR / 0.465;
    var miniSkel = {
      isAvatar: true,
      N: 1,
      spinePts: [{ cx: 0, cy: 0, x: 0, y: 0, w: 0 }],
      branchPts: [],
      quads: [],
      headPos: { x: 0, y: 0 },
      headAngle: 0,
      tailPos: { x: 0, y: 0 },
      tailAngle: 0,
      tailTurnSign: 1,
      tailSway: 0,
      bellySide: 1,
      poseType: 'loaf'
    };
    paintCoatPattern(ctx, miniSkel, cat, miniCell, time);

    // Subtle 2.5D head pillow highlight inside avatar
    var dark = isDarkCoat(cat);
    var hGrad = ctx.createRadialGradient(headR * 0.28, -headR * 0.32, headR * 0.08, 0, 0, headR * 1.15);
    hGrad.addColorStop(0, dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 252, 240, 0.32)');
    hGrad.addColorStop(0.7, 'rgba(255, 255, 255, 0)');
    hGrad.addColorStop(1, dark ? 'rgba(0, 0, 0, 0.22)' : rgba(cat.furShadow || '#7a6354', 0.22));
    ctx.fillStyle = hGrad;
    ctx.fillRect(-headR * 1.2, -headR * 1.2, headR * 2.4, headR * 2.4);
    ctx.restore();

    // Subtle warm ink rim on avatar head so pale cats remain crisp on gallery cards
    ctx.strokeStyle = rgba(cat.outlineColor || '#524840', 0.26);
    ctx.lineWidth = Math.max(1.2, radius * 0.032);
    ctx.beginPath();
    ctx.ellipse(0, 0, headR * 1.04, headR * 0.95, 0, 0, TWO_PI);
    ctx.stroke();

    // Face & Accessories
    var avatarBlushBoost = o.happy ? 0.18 : 0;
    drawFace(ctx, cat, headR, {
      conflictAlpha: 0,
      purrAmt: Math.max(purrAmt, avatarBlushBoost),
      blinkAmt: blinkAmt,
      meowOpen: 0,
      shadowLift: 0,
      localGazeX: 0,
      localGazeY: 0
    });
    drawAccessories(ctx, cat, headR, time);

    ctx.restore(); // end headOffsetY
    ctx.restore(); // end medallion clip

    // Soft glossy glass reflection arc along top of designer badge
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = Math.max(1.5, radius * 0.055);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.87, Math.PI * 1.16, Math.PI * 1.56);
    ctx.stroke();
    ctx.restore();

    // Crisp outer designer badge ring
    if (showRing) {
      ctx.strokeStyle = o.ringColor || (cat.source === 'official' ? '#F3B842' : '#FFFFFF');
      ctx.lineWidth = Math.max(2, radius * 0.075);
      ctx.beginPath();
      ctx.arc(0, 0, radius - ctx.lineWidth * 0.5, 0, TWO_PI);
      ctx.stroke();
    }

    ctx.restore();
  }

  // =========================================================================
  // 13. EXPORT PUBLIC API
  // =========================================================================
  global.CatLoafCats = {
    ROSTER: ROSTER,
    getCat: getCat,
    getVoiceProfile: getVoiceProfile,
    drawPolyominoCat: drawPolyominoCat,
    drawCatAvatar: drawCatAvatar
  };
})(typeof window !== 'undefined' ? window : globalThis);
