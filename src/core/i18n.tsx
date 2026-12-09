import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { EclipseKind, MoonPhaseKey, SeasonKey, TideKind } from './astro-sim';
import type { EpochId } from './bigbang-sim';
import type { BHStageId, RemnantKind } from './blackhole-sim';
import type { GameStatus, ModuleKind } from './station-sim';
import type { KnowledgeRuleId } from '../labs/space-station/knowledge';

export type Locale = 'zh' | 'en';

const STORAGE_KEY = 'spacelab:locale';

function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'zh';
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved === 'zh' || saved === 'en') return saved;
  return navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

export interface MoonPhaseCopy {
  name: string;
  desc: string;
}

export interface MissionCopy {
  title: string;
  hint: string;
  fact: string;
}

export interface PresetCopy {
  label: string;
  shortDesc: string;
}

export interface Dictionary {
  docTitle: string;
  hub: {
    subtitle: string;
    lab1: string;
    lab2: string;
    lab3: string;
    lab4: string;
    navAria: string;
  };
  telemetry: {
    heading: string;
    seasonNorth: string;
    noSeasons: string;
    subsolarLat: string;
    moonLat: string;
    realInclinationTag: string;
    coplanarTag: string;
    tideStrength: string;
    tideSpringShort: string;
    tideNeapShort: string;
    tideModerateShort: string;
  };
  seasons: Record<SeasonKey, string>;
  solarTerms: {
    vernal: string;
    summer: string;
    autumnal: string;
    winter: string;
    northMid: string;
    southMid: string;
    equator: string;
  };
  polar: {
    noTilt: string;
    northDay: string;
    northNight: string;
    twilight: string;
  };
  eclipse: Record<EclipseKind, { label: string; detail: (useRealInclination: boolean) => string }>;
  moonWidget: {
    heading: string;
    hemisphereTag: string;
    canvasAria: string;
    agePrefix: string;
    dayUnit: string;
    litPrefix: string;
  };
  moonPhases: Record<MoonPhaseKey, MoonPhaseCopy>;
  camera: {
    heading: string;
    earth: string;
    overview: string;
    north: string;
    side: string;
  };
  toggles: {
    heading: string;
    axis: string;
    tides: string;
    shadows: string;
    orbits: string;
    inclination: string;
    axialTilt: string;
  };
  presets: {
    heading: string;
    items: Record<string, PresetCopy>;
  };
  missions: {
    heading: string;
    items: Record<string, MissionCopy>;
  };
  timeline: {
    pause: string;
    play: string;
    resetTitle: string;
    speedLabel: string;
    speedUnit: string;
    yearSliderLabel: string;
    yearDayPrefix: string;
    yearDaySuffix: string;
    lunarSliderLabel: string;
    canvasHint: string;
    sceneAria: string;
  };
  sceneLabels: {
    vernal: string;
    summer: string;
    autumnal: string;
    winter: string;
  };
  formatDate: (month: number, day: number) => string;
  tideLabel: Record<TideKind, string>;
  bigBang: {
    telemetryHeading: string;
    ageLabel: string;
    tempLabel: string;
    scaleLabel: string;
    stageLabel: string;
    compositionHeading: string;
    compEnergy: string;
    compH: string;
    compHe: string;
    compHeavy: string;
    compNoteCosmic: string;
    compNoteRocky: string;
    epochsHeading: string;
    actionsHeading: string;
    btnReplayBang: string;
    btnSupernova: string;
    btnComets: string;
    autoPlay: string;
    pause: string;
    sliderLabel: string;
    canvasHint: string;
    sceneAria: string;
    missionsHeading: string;
    epochs: Record<
      EpochId,
      {
        shortTitle: string;
        title: string;
        ageText: string;
        tempText: string;
        scaleText: string;
        summary: string;
        scienceTip: string;
      }
    >;
    missions: Record<string, MissionCopy>;
  };
  blackHole: {
    telemetryHeading: string;
    massHeading: string;
    massUnit: string;
    fatePredictLabel: string;
    remnantMassLabel: string;
    rsLabel: string;
    escapeLabel: string;
    balanceHeading: string;
    gravityLabel: string;
    pressureLabel: string;
    stagesHeading: string;
    actionsHeading: string;
    btnLightRays: string;
    btnFeedMatter: string;
    btnCollapseNow: string;
    toggleLensing: string;
    toggleJets: string;
    autoPlay: string;
    pause: string;
    sliderLabel: string;
    canvasHint: string;
    sceneAria: string;
    missionsHeading: string;
    remnants: Record<RemnantKind, { name: string; tag: string; desc: string }>;
    stages: Record<BHStageId, { shortTitle: string; title: string; summary: string; tip: string }>;
    missions: Record<string, MissionCopy>;
  };
  station: {
    heading: string;
    goalBanner: string;
    sunlightTag: string;
    eclipseTag: string;
    orbitCounter: string;
    budgetLabel: string;
    scienceLabel: string;
    powerLabel: string;
    batteryLabel: string;
    tempLabel: string;
    o2Label: string;
    altLabel: string;
    crewLabel: string;
    propellantLabel: string;
    buildHeading: string;
    dockHint: string;
    reboostBtn: string;
    reboostNoFuel: string;
    pause: string;
    play: string;
    reset: string;
    rulesHeading: string;
    modules: Record<ModuleKind, { name: string; stat: string; tip: string }>;
    rules: Record<KnowledgeRuleId, { title: string; desc: string }>;
    debrief: Record<Exclude<GameStatus, 'playing'>, { title: string; summary: string; lesson: string }>;
  };
}

const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const MESSAGES: Record<Locale, Dictionary> = {
  zh: {
    docTitle: 'SpaceLab · 太空科普互动实验室',
    hub: {
      subtitle: '太空宇宙科普互动实验室',
      lab1: '01 · 日月地三体关系',
      lab2: '02 · 大爆炸到地球诞生',
      lab3: '03 · 黑洞的诞生',
      lab4: '04 · 空间站建设',
      navAria: '科普实验导航',
    },
    telemetry: {
      heading: '实时天文遥测',
      seasonNorth: '北半球季节',
      noSeasons: '无四季',
      subsolarLat: '太阳直射纬度',
      moonLat: '月球白道黄纬',
      realInclinationTag: '5.14° 真实倾角',
      coplanarTag: '0° 共面实验',
      tideStrength: '海洋潮汐强度',
      tideSpringShort: '天文大潮',
      tideNeapShort: '天文小潮',
      tideModerateShort: '常规中潮',
    },
    seasons: {
      spring: '春季',
      summer: '夏季',
      autumn: '秋季',
      winter: '冬季',
    },
    solarTerms: {
      vernal: '春分附近 · 昼夜等长',
      summer: '夏至附近 · 北半球白昼最长',
      autumnal: '秋分附近 · 昼夜等长',
      winter: '冬至附近 · 北半球白昼最短',
      northMid: '太阳直射北半球中低纬',
      southMid: '太阳直射南半球中低纬',
      equator: '太阳直射赤道附近',
    },
    polar: {
      noTilt: '无倾角 · 全球终年昼夜平分',
      northDay: '北极极昼 · 南极极夜',
      northNight: '北极极夜 · 南极极昼',
      twilight: '极圈晨昏交替',
    },
    eclipse: {
      none: {
        label: '无交食',
        detail: (useReal) =>
          useReal
            ? '月球因 5.14° 白道倾角略偏离黄道面，阴影未击中目标'
            : '当前未处于新月或满月共线位置',
      },
      'solar-total': {
        label: '日全食发生中！',
        detail: () => '月球运行至日地正中且靠近交点，本影精准投射到地球昼半球',
      },
      'solar-partial': {
        label: '日偏食发生中',
        detail: () => '月球半影掠过地球表面，太阳圆面被遮挡一部分',
      },
      'lunar-total': {
        label: '月全食 · 红月亮！',
        detail: () => '月球完全进入地球本影，地球大气折射红光将月面染成铜红色',
      },
      'lunar-partial': {
        label: '月偏食发生中',
        detail: () => '月球边缘切入地球本影，月面出现弧形暗缺',
      },
    },
    moonWidget: {
      heading: '地球实景月相',
      hemisphereTag: '北半球视角',
      canvasAria: '地球视角实时月相',
      agePrefix: '月龄',
      dayUnit: '天',
      litPrefix: '照亮',
    },
    moonPhases: {
      new: { name: '新月（朔）', desc: '月球位于日地之间，暗面朝向地球，几乎不可见' },
      'waxing-crescent': { name: '蛾眉月', desc: '傍晚出现在西方低空，右侧亮起一弯细弧' },
      'first-quarter': { name: '上弦月', desc: '月面右半边被照亮，日地月呈 90° 直角' },
      'waxing-gibbous': { name: '盈凸月', desc: '亮面超过一半并继续变圆，午后升起' },
      full: { name: '满月（望）', desc: '地球位于日月之间，整个近月面被阳光完全照亮' },
      'waning-gibbous': { name: '亏凸月', desc: '满月之后右侧开始变暗，深夜升起' },
      'last-quarter': { name: '下弦月', desc: '月面左半边被照亮，黎明时高挂中天' },
      'waning-crescent': { name: '残月', desc: '黎明前出现在东方天空，左侧仅剩纤细亮弧' },
    },
    camera: {
      heading: '镜头视角',
      earth: '追随地球',
      overview: '太阳系全景',
      north: '北极俯视',
      side: '黄道平视',
    },
    toggles: {
      heading: '科学实验开关',
      axis: '地轴与赤道圈（23.44°）',
      tides: '海洋潮汐隆起层',
      shadows: '地球/月球本影锥',
      orbits: '轨道线与二分二至标尺',
      inclination: '真实 5.14° 白道倾角',
      axialTilt: '启用 23.44° 黄赤交角',
    },
    presets: {
      heading: '经典天象一键直达',
      items: {
        'solar-eclipse': { label: '日全食', shortDesc: '新月且位于白道交点，月球本影落向地球' },
        'lunar-eclipse': { label: '月全食·红月亮', shortDesc: '满月穿过地球本影，大气散射折射出铜红色月面' },
        'summer-solstice': { label: '夏至·极昼', shortDesc: '太阳直射北回归线 23.44°N，北极迎来极昼' },
        'winter-solstice': { label: '冬至·极夜', shortDesc: '太阳直射南回归线 23.44°S，北极陷入极夜' },
        'spring-tide': { label: '满月天文大潮', shortDesc: '日月地三球一线，海洋引力隆起达到峰值' },
        'neap-tide': { label: '上弦月小潮', shortDesc: '日月夹角 90°，引力相互削弱，潮差最小' },
      },
    },
    missions: {
      heading: '互动探索任务',
      items: {
        'summer-solstice': {
          title: '① 找到北半球夏至（北极极昼）',
          hint: '拖动“地球公转日期”滑块，让太阳直射点超过 21°N',
          fact: '原理：地轴倾斜 23.44° 且方向不变，夏至时北极朝向太阳，北极圈内出现 24 小时极昼。',
        },
        'spring-tide': {
          title: '② 触发一次“满月天文大潮”',
          hint: '开启“海洋潮汐”并将月相调至满月（约第 14.8 天）',
          fact: '原理：满月/新月时日月地成一线，太阳与月球引潮力叠加，形成潮差最大的天文大潮。',
        },
        'solar-eclipse': {
          title: '③ 制造一次“日全食”',
          hint: '在春分/秋分交点附近把月球移至新月（可点快捷预设或微调滑块）',
          fact: '原理：月球直径虽只有太阳的 1/400，但距离也恰是太阳的 1/400，视直径几乎相等才造就日全食。',
        },
        'blood-moon': {
          title: '④ 观测“红月亮”月全食',
          hint: '让满月穿过地球本影锥，观察月球变红',
          fact: '原理：地球大气会散射蓝光、把波长更长的红光折射进地影内部，把满月染成铜红色。',
        },
        'inclination-experiment': {
          title: '⑤ 探索“为何不是每月都有日食”',
          hint: '关闭“真实 5.14° 白道倾角”，观察月球轨道与黄道面重合后的变化',
          fact: '原理：正是因为月球白道与黄道存在 5.14° 夹角，多数新月/满月都会从地影上方或下方擦肩而过。',
        },
      },
    },
    timeline: {
      pause: '暂停演化',
      play: '继续运行',
      resetTitle: '重置到初始春末状态',
      speedLabel: '流速',
      speedUnit: '天/s',
      yearSliderLabel: '地球公转日期（四季与二分二至）',
      yearDayPrefix: '第',
      yearDaySuffix: '天',
      lunarSliderLabel: '月球朔望周期（月相 · 潮汐 · 交食精调）',
      canvasHint: '鼠标左键拖拽旋转 · 滚轮缩放 · 右键平移 · 随时切换“黄道平视”观察 5.14° 白道倾角',
      sceneAria: '日月地三体3D互动场景',
    },
    sceneLabels: {
      vernal: '春分 · 3/21',
      summer: '夏至 · 6/21',
      autumnal: '秋分 · 9/23',
      winter: '冬至 · 12/21',
    },
    formatDate: (month, day) => `${month}月${day}日`,
    tideLabel: {
      spring: '天文大潮（日月引力叠加）',
      moderate: '常规中潮',
      neap: '天文小潮（日月引力垂直抵消）',
    },
    bigBang: {
      telemetryHeading: '宇宙演化遥测',
      ageLabel: '宇宙年龄 / 距今',
      tempLabel: '特征温度',
      scaleLabel: '典型尺度',
      stageLabel: '当前纪元',
      compositionHeading: '物质与元素演化',
      compEnergy: '纯能量',
      compH: '氢 H',
      compHe: '氦 He',
      compHeavy: '重元素 C/O/Si/Fe',
      compNoteCosmic: '宇宙大尺度平均丰度：最初仅有氢和氦',
      compNoteRocky: '太阳星云内盘：重元素富集形成岩石行星',
      epochsHeading: '宇宙八大纪元',
      actionsHeading: '互动宇宙实验',
      btnReplayBang: '重放奇点大爆炸',
      btnSupernova: '引爆超新星',
      btnComets: '召唤冰彗星送水',
      autoPlay: '自动演进',
      pause: '暂停演进',
      sliderLabel: '宇宙演化对数时间轴（0 → 98 亿年）',
      canvasHint: '拖拽旋转 3D 宇宙 · 滚轮缩放 · 拖动底部时间轴自由穿越 138 亿年演化史',
      sceneAria: '宇宙大爆炸到地球诞生 3D 互动场景',
      missionsHeading: '宇宙起源探索任务',
      epochs: {
        inflation: {
          shortTitle: '1. 奇点暴胀',
          title: '奇点与宇宙暴胀',
          ageText: 'T = 0 → 10⁻³² 秒',
          tempText: '10³² K',
          scaleText: '亚原子 → 橘子大',
          summary: '时空本身在极短瞬间以指数级暴胀，量子涨落被拉大成未来星系的种子。',
          scienceTip: '大爆炸不是“在空间里爆炸”，而是空间本身在每一处同时膨胀。',
        },
        nucleosynthesis: {
          shortTitle: '2. 核合成',
          title: '夸克汤与原初核合成',
          ageText: 'T = 1 微秒 → 3 分钟',
          tempText: '10¹² → 10⁹ K',
          scaleText: '数光年炽热等离子体',
          summary: '宇宙迅速冷却，夸克结合为质子和中子，并在 3 分钟内聚变出约 75% 氢与 25% 氦。',
          scienceTip: '此时宇宙里还没有碳、氧、铁，因此还无法诞生任何岩石行星或生命。',
        },
        cmb: {
          shortTitle: '3. 微波背景',
          title: '复合与宇宙微波背景（CMB）',
          ageText: 'T = 38 万年',
          tempText: '3,000 K',
          scaleText: '约 4,200 万光年',
          summary: '电子与原子核结合成中性原子，混沌的等离子体雾气散去，宇宙发出第一缕自由传播的光。',
          scienceTip: '这束古老的光被空间膨胀拉长成了今天射电望远镜观测到的 2.7K 微波背景辐射。',
        },
        'first-stars': {
          shortTitle: '4. 第一代恒星',
          title: '宇宙黎明与第一代恒星',
          ageText: 'T = 2 亿年',
          tempText: '星际 ~60 K',
          scaleText: '宇宙网纤维结构',
          summary: '暗物质与氢气沿宇宙网引力坍缩，点亮了质量高达太阳百倍的炽热蓝白色第一代恒星。',
          scienceTip: '第一代恒星寿命极短（仅几百万年），它们是宇宙中最早的重元素工厂。',
        },
        supernovae: {
          shortTitle: '5. 超新星锻造',
          title: '超新星爆发与星尘扩散',
          ageText: 'T = 10–80 亿年',
          tempText: '核心 10¹⁰ K',
          scaleText: '银河系星际云',
          summary: '大质量恒星走向终点发生超新星爆发，把内部聚变出的碳、氧、硅、铁抛洒进星际空间。',
          scienceTip: '你血液里的铁、骨骼里的钙、地球的岩石，全都是远古超新星的遗骸。',
        },
        'solar-nebula': {
          shortTitle: '6. 原行星盘',
          title: '太阳星云坍缩与原行星盘',
          ageText: 'T = 92 亿年 · 距今 46 亿年',
          tempText: '盘心 2,500 K',
          scaleText: '太阳系尺度（~100 AU）',
          summary: '富含重元素的分子云在引力下旋转坍缩，中心点燃年轻的太阳，周围扁平化为原行星盘。',
          scienceTip: '角动量守恒让旋转星云压扁成盘——这也是太阳系八大行星几乎共面的原因。',
        },
        accretion: {
          shortTitle: '7. 熔岩撞击',
          title: '行星吸积与忒伊亚大撞击',
          ageText: 'T = 92.5 亿年 · 距今 45.4 亿年',
          tempText: '地表 1,800 K',
          scaleText: '地月系统尺度',
          summary: '尘埃聚合成星子并剧烈碰撞，熔岩原始地球成形；火星大小的“忒伊亚”斜撞地球，溅出的碎屑环凝聚成月球。',
          scienceTip: '这次惊天大撞击不仅造就了月球，还赋予了地球约 23.4° 的自转轴倾角与四季！',
        },
        'blue-earth': {
          shortTitle: '8. 蓝色地球',
          title: '冷却、海洋与蓝色地球诞生',
          ageText: 'T = 98 亿年 · 距今 40 亿年',
          tempText: '地表 ~290 K',
          scaleText: '直径 12,742 km',
          summary: '岩浆海冷却结出岩石地壳，火山脱气与冰彗星撞击带来充沛水源，原始海洋与大气诞生，一颗蔚蓝星球在宇宙中亮起。',
          scienceTip: '地球恰好位于太阳宜居带内，液态水得以长期留存，为随后生命的出现铺平道路。',
        },
      },
      missions: {
        'witness-bang': {
          title: '① 见证奇点大爆炸与暴胀',
          hint: '点击“重放奇点大爆炸”或将时间轴拉回起点（0%）',
          fact: '已解锁：宇宙诞生于 138 亿年前的一次极速空间暴胀，而非在已有空间中炸开。',
        },
        'witness-cmb': {
          title: '② 捕获 38 万年宇宙微波背景',
          hint: '将时间轴移至第 3 纪元“微波背景”，观察宇宙从浑浊变透明',
          fact: '已解锁：CMB 是人类能直接看到的最古老宇宙“婴儿照”。',
        },
        'trigger-supernova': {
          title: '③ 手动引爆超新星锻造重元素',
          hint: '点击右侧“引爆超新星”按钮，播撒碳/氧/铁星尘',
          fact: '已解锁：超新星爆发提供了构筑岩石行星与生命所需的全部重元素。',
        },
        'witness-disk': {
          title: '④ 观察太阳原行星盘旋转成形',
          hint: '推进到第 6 纪元“原行星盘”，观察旋转吸积盘与原太阳',
          fact: '已解锁：太阳吸收了星云 99.86% 的质量，剩余 0.14% 碎屑造就了八大行星。',
        },
        'deliver-water': {
          title: '⑤ 召唤冰彗星见证蓝色地球诞生',
          hint: '到达第 8 纪元“蓝色地球”并点击“召唤冰彗星送水”',
          fact: '已解锁：火山释放水蒸气 + 冰彗星/富水小行星撞击，共同孕育了地球蔚蓝海洋！',
        },
      },
    },
    blackHole: {
      telemetryHeading: '恒星坍缩遥测',
      massHeading: '初始恒星质量（决定最终命运）',
      massUnit: 'M☉',
      fatePredictLabel: '预测终极归宿',
      remnantMassLabel: '致密残骸质量',
      rsLabel: '史瓦西半径 Rₛ',
      escapeLabel: '表面逃逸速度',
      balanceHeading: '恒星力学拔河',
      gravityLabel: '向内自身引力',
      pressureLabel: '向外核聚变辐射压',
      stagesHeading: '恒星死亡六阶段',
      actionsHeading: '广义相对论互动实验',
      btnLightRays: '发射光子束（看光线弯曲）',
      btnFeedMatter: '投喂伴星气体（潮汐撕裂）',
      btnCollapseNow: '重演铁核引力坍缩',
      toggleLensing: '引力透镜光环 & 光子球',
      toggleJets: '相对论性极轴喷流',
      autoPlay: '自动演化',
      pause: '暂停演化',
      sliderLabel: '恒星演化到黑洞诞生时间轴',
      canvasHint: '拖拽旋转 3D 视角 · 调高/调低恒星质量对比白矮星、中子星与黑洞命运 · 发射光子束观察引力透镜',
      sceneAria: '黑洞诞生与广义相对论 3D 互动场景',
      missionsHeading: '黑洞探索任务',
      remnants: {
        'white-dwarf': {
          name: '白矮星',
          tag: '< 8 M☉ · 温和谢幕',
          desc: '类似太阳的中小质量恒星不会爆发超新星，外层吹散成绚丽行星状星云，中心留下地球大小的炽热碳氧白矮星。',
        },
        'neutron-star': {
          name: '中子星（脉冲星）',
          tag: '8–20 M☉ · 宇宙灯塔',
          desc: '铁核坍缩后被中子简并压刹住，压缩成直径仅约 20 km 的超高密度球体，高速自转并沿磁极扫出强烈脉冲光束。',
        },
        'black-hole': {
          name: '恒星级黑洞',
          tag: '≥ 20 M☉ · 时空深渊',
          desc: '引力彻底碾压一切简并压，核心无限坍缩并形成连光都无法逃逸的事件视界，周围旋转吸积盘因引力透镜上下弯曲！',
        },
      },
      stages: {
        'main-sequence': {
          shortTitle: '1. 主序巨星',
          title: '主序期 · 引力与核聚变平衡',
          summary: '恒星核心剧烈将氢聚变为氦，向外的辐射压与向内的万有引力达成精妙平衡，稳定闪耀。',
          tip: '质量越大的恒星燃烧越猛烈：28 倍太阳质量的蓝巨星寿命只有几百万年，远短于太阳的 100 亿年。',
        },
        supergiant: {
          shortTitle: '2. 超巨星膨胀',
          title: '红超巨星 · 洋葱壳层聚变',
          summary: '核心氢耗尽后开始逐层聚变氦、碳、氧、氖、硅，外层包膜剧烈膨胀成巨大的红色超巨星。',
          tip: '每一层聚变都在为更重的元素铺路，直到最内层开始合成铁。',
        },
        'iron-core': {
          shortTitle: '3. 铁核危机',
          title: '铁核形成 · 核聚变戛然而止',
          summary: '铁是最稳定的原子核，聚变铁不但不释放能量反而吸收能量——恒星核心的“引擎”瞬间熄火！',
          tip: '从硅聚变出整个铁核只需约 1 天，随后平衡彻底瓦解。',
        },
        collapse: {
          shortTitle: '4. 引力坍缩',
          title: '核心毫秒级自由落体坍缩',
          summary: '失去辐射压支撑后，巨大铁核在不到 0.25 秒内以近 1/4 光速向中心疯狂塌缩！',
          tip: '如果恒星初始质量 ≥ 20 M☉，连中子简并压也挡不住引力，时空曲率走向极致。',
        },
        supernova: {
          shortTitle: '5. 超新星爆发',
          title: '核心反弹 · 极超新星爆发',
          summary: '外层物质砸向致密核心并被海量中微子激波向外掀翻，亮度瞬间可匹敌整座星系！',
          tip: '这是宇宙中最壮观的烟花，同时也是新生黑洞或中子星的“产房”。',
        },
        remnant: {
          shortTitle: '6. 终极归宿',
          title: '黑洞 / 致密星正式诞生',
          summary: '尘埃落定，恒星质量决定了最终产物：白矮星、脉冲中子星，或拥有事件视界与炽热吸积盘的黑洞！',
          tip: '拖动左侧“初始恒星质量”滑块，或点击右侧“发射光子束”“投喂伴星气体”亲自做广义相对论实验。',
        },
      },
      missions: {
        'birth-bh': {
          title: '① 孕育一颗恒星级黑洞',
          hint: '保持质量 ≥ 20 M☉，将时间轴推至“6. 终极归宿”',
          fact: '已解锁：大质量恒星铁核坍缩超越奥本海默极限，逃逸速度达 1.00 c，事件视界诞生！',
        },
        'compare-wd': {
          title: '② 看看太阳（1 M☉）会变成黑洞吗？',
          hint: '在终极归宿阶段把质量滑块拉到 < 8 M☉（如 1 M☉）',
          fact: '已解锁：太阳质量远远不够，约 50 亿年后只会温和演化成一颗白矮星，绝不会变成黑洞。',
        },
        'compare-ns': {
          title: '③ 制造一颗旋转脉冲中子星',
          hint: '在终极归宿阶段把质量调到 8–20 M☉（如 12 M☉）',
          fact: '已解锁：中子星一茶匙物质就重达数亿吨，强磁场两极扫出周期性电磁灯塔光束！',
        },
        'shoot-photons': {
          title: '④ 发射光子束观察引力透镜与吞噬',
          hint: '黑洞诞生后，点击右侧“发射光子束（看光线弯曲）”',
          fact: '已解锁：大质量弯曲时空让掠过黑洞的光线偏折，而跨过事件视界的光子则永远无法逃逸。',
        },
        'feed-disk': {
          title: '⑤ 投喂伴星气体触发潮汐撕裂',
          hint: '点击右侧“投喂伴星气体”，观察螺旋吸积流与喷流增亮',
          fact: '已解锁：黑洞本身不发光，但剧烈摩擦升温的吸积盘与相对论喷流能让它成为宇宙最亮灯塔之一。',
        },
      },
    },
    station: {
      heading: '轨道空间站遥测',
      goalBanner: '通关目标：达成 100 科研点并安全度过至少 2 圈近地轨道昼夜循环',
      sunlightTag: '光照区 · 太阳能发电中',
      eclipseTag: '地球阴影区 · 太阳能归零！',
      orbitCounter: '已完成圈数',
      budgetLabel: '发射预算',
      scienceLabel: '科研进度',
      powerLabel: '净电力',
      batteryLabel: '蓄电池余量',
      tempLabel: '舱内温度',
      o2Label: '氧气储备',
      altLabel: '轨道高度',
      crewLabel: '宇航员 / 实验舱',
      propellantLabel: '推进剂',
      buildHeading: '选择舱段 → 点击画布绿色对接口安装',
      dockHint: '点击发光绿色对接口对接舱段 · 每达成 25/50/75 科研点自动获批 $22M 科研拨款',
      reboostBtn: '点火抬升轨道 (+32 km)',
      reboostNoFuel: '燃料不足（需安装推进舱）',
      pause: '暂停轨道',
      play: '继续运行',
      reset: '重新建造',
      rulesHeading: '已掌握的航天工程法则',
      modules: {
        core: { name: '天和核心舱', stat: '初始中枢 · 1 人', tip: '自带少量供电、散热与生保，提供 4 个初始对接口' },
        solar: { name: '太阳能翼', stat: '+9 kW · 高阻力', tip: '仅在光照区发电！面积大，会显著加快轨道大气阻力衰减' },
        battery: { name: '蓄电池舱', stat: '+55 kWh · +1.2热', tip: '白天蓄电、地影区放电保命，空间站撑过黑夜的关键' },
        radiator: { name: '红外散热翼', stat: '-8.5 kWth 散热', tip: '太空真空无空气对流，必须靠红外辐射板把舱内废热排向宇宙' },
        eclss: { name: '生保节点舱', stat: '+4.5 O₂ · -2.2 kW', tip: '循环再生氧气与水，支撑更多宇航员驻留' },
        habitat: { name: '宇航员居住舱', stat: '+2 宇航员 · 耗氧', tip: '增加驻留宇航员，让科学实验舱满载运转' },
        lab: { name: '科学实验舱', stat: '+4.2 科研/s · 高热', tip: '每座需 2 名宇航员、耗电 3.6 kW 并产生大量废热' },
        thruster: { name: '推进补给舱', stat: '+45 燃料 · 解锁抬轨', tip: '补充推进剂并支持点击“点火抬升轨道”对抗大气阻力' },
      },
      rules: {
        'eclipse-battery': {
          title: '① 地影断电与蓄电池',
          desc: '成功用蓄电池安全撑过一整次地球阴影区（太阳能发电为 0 kW）。',
        },
        'vacuum-radiator': {
          title: '② 真空绝热与红外散热',
          desc: '太空没有空气对流，利用红外散热翼把高温舱段成功降回安全温区。',
        },
        'eclss-balance': {
          title: '③ 生命维持与人力配比',
          desc: '配齐居住舱、生保舱与实验舱，让驻留宇航员在氧气正循环下开展科研。',
        },
        'orbital-drag': {
          title: '④ 高层大气阻力与抬轨',
          desc: '体验大型太阳翼带来的轨道衰减，并用推进舱点火完成一次轨道抬升。',
        },
        'modular-science': {
          title: '⑤ 建成可持续轨道实验室',
          desc: '平衡五大子系统并达到 100 科研点与 2 圈轨道运行，赢得建造胜利！',
        },
      },
      debrief: {
        won: {
          title: '轨道空间站建成 · 任务大获全胜！',
          summary: '你的空间站成功平衡了光照/地影供电、真空散热、生保循环与大气阻力抬轨，成为长期运行的太空前哨！',
          lesson: '核心工程启示：真实空间站（如国际空间站与天宫空间站）正是能量、热控、生保与轨道力学四者精密耦合的杰作。',
        },
        'lost-power': {
          title: '地影断电失联 · 任务失败',
          summary: '空间站进入地球阴影区后太阳能发电归零，蓄电池电量耗尽导致全站停摆。',
          lesson: '航天物理复盘：近地轨道每 90 分钟就有约 35 分钟在地球阴影中，必须搭配足够的「蓄电池舱」渡过黑夜。',
        },
        'lost-heat': {
          title: '真空热失控 · 任务失败',
          summary: '实验舱与设备持续产热导致舱内温度突破 92°C 临界线。',
          lesson: '航天物理复盘：太空是真空保温瓶，没有空气对流帮你降温！高功耗舱段必须配「红外散热翼」向外辐射排热。',
        },
        'lost-o2': {
          title: '环控生保氧气耗尽 · 任务失败',
          summary: '驻留宇航员消耗的氧气超过了生保系统再生速度，舱内供氧告罄。',
          lesson: '航天物理复盘：扩建居住舱增加人手前，务必同步增加「生保节点舱（ECLSS）」并确保其不断电。',
        },
        'lost-orbit': {
          title: '轨道衰减坠入大气层 · 任务失败',
          summary: '稀薄高层大气阻力不断拖慢空间站，高度跌破 330 km 再入烧毁。',
          lesson: '航天物理复盘：400 km 轨道并非绝对真空，大片太阳能翼会显著增大迎风阻力，必须装「推进补给舱」定期点火抬升轨道。',
        },
      },
    },
  },

  en: {
    docTitle: 'SpaceLab · Interactive Space Science',
    hub: {
      subtitle: 'Interactive Space & Astronomy Lab',
      lab1: '01 · Sun–Earth–Moon',
      lab2: '02 · Big Bang → Earth',
      lab3: '03 · Birth of a Black Hole',
      lab4: '04 · Station Builder',
      navAria: 'SpaceLab navigation',
    },
    telemetry: {
      heading: 'Live Telemetry',
      seasonNorth: 'Northern Season',
      noSeasons: 'No Seasons',
      subsolarLat: 'Subsolar Latitude',
      moonLat: 'Lunar Latitude',
      realInclinationTag: '5.14° True Tilt',
      coplanarTag: '0° Coplanar',
      tideStrength: 'Ocean Tide Force',
      tideSpringShort: 'Spring Tide',
      tideNeapShort: 'Neap Tide',
      tideModerateShort: 'Moderate Tide',
    },
    seasons: {
      spring: 'Spring',
      summer: 'Summer',
      autumn: 'Autumn',
      winter: 'Winter',
    },
    solarTerms: {
      vernal: 'Near Vernal Equinox · Equal day/night',
      summer: 'Near Summer Solstice · Longest day (N)',
      autumnal: 'Near Autumn Equinox · Equal day/night',
      winter: 'Near Winter Solstice · Shortest day (N)',
      northMid: 'Sun overhead in Northern tropics',
      southMid: 'Sun overhead in Southern tropics',
      equator: 'Sun overhead near Equator',
    },
    polar: {
      noTilt: '0° tilt · Equal day/night year-round',
      northDay: 'Arctic Polar Day · Antarctic Night',
      northNight: 'Arctic Polar Night · Antarctic Day',
      twilight: 'Polar twilight transition',
    },
    eclipse: {
      none: {
        label: 'No Eclipse',
        detail: (useReal) =>
          useReal
            ? "Moon's 5.14° orbital tilt carries its shadow above or below alignment"
            : 'Sun, Earth, and Moon are not currently aligned at New or Full Moon',
      },
      'solar-total': {
        label: 'Total Solar Eclipse!',
        detail: () => "Moon aligns directly between Sun and Earth near a node, casting its umbra onto Earth",
      },
      'solar-partial': {
        label: 'Partial Solar Eclipse',
        detail: () => 'Lunar penumbra sweeps across Earth, partially covering the solar disc',
      },
      'lunar-total': {
        label: 'Total Lunar Eclipse · Blood Moon!',
        detail: () => "Moon enters Earth's umbra; Earth's atmosphere refracts red sunlight onto the lunar disc",
      },
      'lunar-partial': {
        label: 'Partial Lunar Eclipse',
        detail: () => "Edge of the Moon dips into Earth's dark umbral shadow",
      },
    },
    moonWidget: {
      heading: 'Earth-View Moon Phase',
      hemisphereTag: 'Northern View',
      canvasAria: 'Live Moon phase as seen from Earth',
      agePrefix: 'Age',
      dayUnit: 'd',
      litPrefix: 'Lit',
    },
    moonPhases: {
      new: { name: 'New Moon', desc: 'Moon sits between Earth and Sun; its unlit side faces us' },
      'waxing-crescent': { name: 'Waxing Crescent', desc: 'Slender sunlit arc glows on the right in the evening west' },
      'first-quarter': { name: 'First Quarter', desc: 'Right half is illuminated; Sun–Earth–Moon form a 90° angle' },
      'waxing-gibbous': { name: 'Waxing Gibbous', desc: 'More than half lit and growing fuller each evening' },
      full: { name: 'Full Moon', desc: 'Earth sits between Sun and Moon; entire near side is sunlit' },
      'waning-gibbous': { name: 'Waning Gibbous', desc: 'Begins darkening on the right limb after Full Moon' },
      'last-quarter': { name: 'Last Quarter', desc: 'Left half is illuminated; rides high at dawn' },
      'waning-crescent': { name: 'Waning Crescent', desc: 'Delicate glowing sliver on the left before sunrise' },
    },
    camera: {
      heading: 'Camera View',
      earth: 'Follow Earth',
      overview: 'Solar System',
      north: 'North Pole',
      side: 'Ecliptic Edge',
    },
    toggles: {
      heading: 'Lab Controls',
      axis: 'Earth Axis & Equator (23.44°)',
      tides: 'Ocean Tidal Bulge',
      shadows: 'Umbra Shadow Cones',
      orbits: 'Orbits & Season Markers',
      inclination: 'True 5.14° Lunar Orbit Tilt',
      axialTilt: '23.44° Earth Axial Tilt',
    },
    presets: {
      heading: 'One-Click Phenomena',
      items: {
        'solar-eclipse': { label: 'Solar Eclipse', shortDesc: 'New Moon at an orbital node casts its umbra onto Earth' },
        'lunar-eclipse': { label: 'Blood Moon', shortDesc: "Full Moon enters Earth's shadow and glows copper-red" },
        'summer-solstice': { label: 'Summer Solstice', shortDesc: 'Sun overhead at 23.44°N; Arctic Polar Day' },
        'winter-solstice': { label: 'Winter Solstice', shortDesc: 'Sun overhead at 23.44°S; Arctic Polar Night' },
        'spring-tide': { label: 'Spring Tide', shortDesc: 'Full Moon alignment amplifies gravitational ocean bulge' },
        'neap-tide': { label: 'Neap Tide', shortDesc: '90° quarter-moon angle minimizes tidal range' },
      },
    },
    missions: {
      heading: 'Discovery Missions',
      items: {
        'summer-solstice': {
          title: '1. Find Northern Summer Solstice',
          hint: 'Scrub the Annual Orbit slider until Subsolar Latitude exceeds 21°N',
          fact: "Why: Earth's 23.44° tilted axis points toward Polaris all year, leaning the Arctic into 24h sunlight in June.",
        },
        'spring-tide': {
          title: '2. Trigger a Full-Moon Spring Tide',
          hint: 'Enable Ocean Tidal Bulge and move the Moon to Full Moon (~14.8 d)',
          fact: 'Why: At Full or New Moon, solar and lunar gravity pull along the same line, producing peak Spring Tides.',
        },
        'solar-eclipse': {
          title: '3. Align a Total Solar Eclipse',
          hint: 'Place a New Moon near an equinox node (or use the Solar Eclipse preset)',
          fact: 'Why: The Moon is ~400× smaller than the Sun but also ~400× closer, making their apparent sizes match.',
        },
        'blood-moon': {
          title: '4. Observe a Copper Blood Moon',
          hint: "Guide the Full Moon into Earth's umbral cone to watch it turn red",
          fact: "Why: Earth's atmosphere scatters blue light and bends longer red wavelengths into the shadow cone.",
        },
        'inclination-experiment': {
          title: '5. Why Not Eclipses Every Month?',
          hint: 'Toggle off "True 5.14° Lunar Orbit Tilt" to compare coplanar vs. tilted orbits',
          fact: "Why: Because the Moon's orbit is tilted 5.14° to the ecliptic, it usually passes above or below Earth's shadow.",
        },
      },
    },
    timeline: {
      pause: 'Pause',
      play: 'Play',
      resetTitle: 'Reset to initial spring state',
      speedLabel: 'Speed',
      speedUnit: 'd/s',
      yearSliderLabel: 'Earth Annual Orbit (Seasons)',
      yearDayPrefix: 'Day',
      yearDaySuffix: '',
      lunarSliderLabel: 'Synodic Lunar Cycle (Phases & Eclipses)',
      canvasHint: 'Left-drag to orbit · Scroll to zoom · Right-drag to pan · Try "Ecliptic Edge" to inspect the 5.14° tilt',
      sceneAria: 'Sun-Earth-Moon interactive 3D scene',
    },
    sceneLabels: {
      vernal: 'Vernal Eq. · Mar 21',
      summer: 'Summer Sol. · Jun 21',
      autumnal: 'Autumn Eq. · Sep 23',
      winter: 'Winter Sol. · Dec 21',
    },
    formatDate: (month, day) => `${MONTHS_EN[month - 1]} ${day}`,
    tideLabel: {
      spring: 'Spring Tide (aligned gravity)',
      moderate: 'Moderate Tide',
      neap: 'Neap Tide (90° offset)',
    },
    bigBang: {
      telemetryHeading: 'Cosmic Telemetry',
      ageLabel: 'Cosmic Age / Ago',
      tempLabel: 'Temperature',
      scaleLabel: 'Characteristic Scale',
      stageLabel: 'Current Epoch',
      compositionHeading: 'Elemental Evolution',
      compEnergy: 'Energy',
      compH: 'Hydrogen H',
      compHe: 'Helium He',
      compHeavy: 'Heavy (C/O/Si/Fe)',
      compNoteCosmic: 'Cosmic average: early universe had only H & He',
      compNoteRocky: 'Inner solar disk: heavy elements form rocky worlds',
      epochsHeading: '8 Cosmic Epochs',
      actionsHeading: 'Interactive Triggers',
      btnReplayBang: 'Replay Big Bang',
      btnSupernova: 'Trigger Supernova',
      btnComets: 'Send Icy Comets',
      autoPlay: 'Auto Evolve',
      pause: 'Pause',
      sliderLabel: 'Logarithmic Cosmic Timeline (0 → 9.8 Gyr)',
      canvasHint: 'Drag to orbit 3D cosmos · Scroll to zoom · Scrub timeline across 13.8 billion years',
      sceneAria: 'Big Bang to Birth of Earth interactive 3D scene',
      missionsHeading: 'Origin Discovery Missions',
      epochs: {
        inflation: {
          shortTitle: '1. Inflation',
          title: 'Singularity & Cosmic Inflation',
          ageText: 'T = 0 → 10⁻³² s',
          tempText: '10³² K',
          scaleText: 'Subatomic → Grapefruit',
          summary: 'Spacetime itself expands exponentially in a fraction of a second, stretching quantum ripples into future galaxies.',
          scienceTip: 'The Big Bang was not an explosion in space — it was space itself expanding everywhere at once.',
        },
        nucleosynthesis: {
          shortTitle: '2. Nuclei',
          title: 'Quark Plasma & Nucleosynthesis',
          ageText: 'T = 1 µs → 3 min',
          tempText: '10¹² → 10⁹ K',
          scaleText: 'Light-years of plasma',
          summary: 'Cooling quarks bind into protons and neutrons, fusing within 3 minutes into ~75% Hydrogen and ~25% Helium.',
          scienceTip: 'Zero carbon, oxygen, or iron exists yet — rocky planets and life are still impossible.',
        },
        cmb: {
          shortTitle: '3. CMB Light',
          title: 'Recombination & Cosmic Microwave Background',
          ageText: 'T = 380,000 yr',
          tempText: '3,000 K',
          scaleText: '~42M light-years',
          summary: 'Electrons join nuclei to form neutral atoms; the glowing fog clears and the first light streams freely across space.',
          scienceTip: 'Stretched by cosmic expansion, this ancient afterglow is the 2.7 K microwave background we detect today.',
        },
        'first-stars': {
          shortTitle: '4. First Stars',
          title: 'Cosmic Dawn & First Stars',
          ageText: 'T = 200 Myr',
          tempText: 'Space ~60 K',
          scaleText: 'Cosmic Web Filaments',
          summary: 'Hydrogen collapses along dark-matter filaments, igniting colossal blue-white Population III stars.',
          scienceTip: 'These short-lived giants burned out in just millions of years — acting as the first heavy-element forges.',
        },
        supernovae: {
          shortTitle: '5. Supernovae',
          title: 'Supernovae & Star Dust',
          ageText: 'T = 1 – 8 Gyr',
          tempText: 'Core 10¹⁰ K',
          scaleText: 'Milky Way ISM',
          summary: 'Massive stars detonate as supernovae, seeding interstellar clouds with carbon, oxygen, silicon, and iron.',
          scienceTip: 'Every iron atom in your blood and every rock beneath your feet was forged inside an ancient dying star.',
        },
        'solar-nebula': {
          shortTitle: '6. Proto-Disk',
          title: 'Solar Nebula & Protoplanetary Disk',
          ageText: 'T = 9.2 Gyr · 4.6 Ga',
          tempText: 'Core 2,500 K',
          scaleText: 'Solar System (~100 AU)',
          summary: 'An enriched gas cloud collapses under gravity, igniting our young Sun surrounded by a spinning disk of dust and ice.',
          scienceTip: 'Conservation of angular momentum flattens the cloud into a disk — why all planets orbit in nearly one plane.',
        },
        accretion: {
          shortTitle: '7. Impact',
          title: 'Accretion & Theia Giant Impact',
          ageText: 'T = 9.25 Gyr · 4.54 Ga',
          tempText: 'Surface 1,800 K',
          scaleText: 'Earth–Moon System',
          summary: 'Molten planetesimals collide to form lava-covered Proto-Earth; Mars-sized Theia strikes obliquely, throwing up debris that forms the Moon.',
          scienceTip: 'This giant impact not only created our Moon, it also gave Earth its 23.4° axial tilt and seasons!',
        },
        'blue-earth': {
          shortTitle: '8. Blue Earth',
          title: 'Cooling, Oceans & Birth of Blue Earth',
          ageText: 'T = 9.8 Gyr · 4.0 Ga',
          tempText: 'Surface ~290 K',
          scaleText: '12,742 km diameter',
          summary: 'Magma crusts solidify while volcanic outgassing and icy comets deliver water, awakening Earth’s blue oceans and clouds.',
          scienceTip: 'Positioned in the Sun’s habitable zone, Earth retained liquid water — setting the stage for life.',
        },
      },
      missions: {
        'witness-bang': {
          title: '1. Witness the Big Bang & Inflation',
          hint: 'Click "Replay Big Bang" or scrub timeline back to 0%',
          fact: 'Unlocked: Our universe began 13.8 billion years ago with rapid inflation of space itself.',
        },
        'witness-cmb': {
          title: '2. Capture the 380,000-yr CMB Glow',
          hint: 'Explore Epoch 3 (CMB Light) as the opaque plasma fog clears',
          fact: 'Unlocked: The CMB is the oldest light in the universe — a baby photo of the cosmos.',
        },
        'trigger-supernova': {
          title: '3. Detonate a Supernova for Heavy Elements',
          hint: 'Click "Trigger Supernova" to scatter C, O, Si, and Fe stardust',
          fact: 'Unlocked: Supernovae forged the rocky elements needed to build Earth and life.',
        },
        'witness-disk': {
          title: '4. Watch the Solar Protoplanetary Disk',
          hint: 'Advance to Epoch 6 (Proto-Disk) to see the spinning accretion disk',
          fact: 'Unlocked: The Sun took 99.86% of the nebula’s mass; the remaining 0.14% built every planet.',
        },
        'deliver-water': {
          title: '5. Send Icy Comets to Birth Blue Earth',
          hint: 'Reach Epoch 8 (Blue Earth) and click "Send Icy Comets"',
          fact: 'Unlocked: Volcanic steam and icy impacts filled Earth’s primordial blue oceans!',
        },
      },
    },
    blackHole: {
      telemetryHeading: 'Collapse Telemetry',
      massHeading: 'Initial Stellar Mass (Sets Fate)',
      massUnit: 'M☉',
      fatePredictLabel: 'Predicted Fate',
      remnantMassLabel: 'Remnant Mass',
      rsLabel: 'Schwarzschild Rₛ',
      escapeLabel: 'Escape Velocity',
      balanceHeading: 'Hydrostatic Tug-of-War',
      gravityLabel: 'Inward Gravity',
      pressureLabel: 'Outward Fusion Pressure',
      stagesHeading: '6 Stages of Star Death',
      actionsHeading: 'Relativity Experiments',
      btnLightRays: 'Shoot Light Rays (Lensing)',
      btnFeedMatter: 'Feed Companion Gas',
      btnCollapseNow: 'Replay Core Collapse',
      toggleLensing: 'Gravitational Lensing & Photon Ring',
      toggleJets: 'Relativistic Polar Jets',
      autoPlay: 'Auto Evolve',
      pause: 'Pause',
      sliderLabel: 'Stellar Collapse to Black Hole Timeline',
      canvasHint: 'Drag to orbit 3D · Adjust Stellar Mass to compare White Dwarf, Pulsar & Black Hole · Shoot Light Rays!',
      sceneAria: 'Birth of a Black Hole interactive 3D scene',
      missionsHeading: 'Black Hole Missions',
      remnants: {
        'white-dwarf': {
          name: 'White Dwarf',
          tag: '< 8 M☉ · Gentle Fade',
          desc: 'Sun-like stars shed a glowing planetary nebula and leave behind a hot Earth-sized carbon–oxygen White Dwarf.',
        },
        'neutron-star': {
          name: 'Neutron Star (Pulsar)',
          tag: '8–20 M☉ · Cosmic Lighthouse',
          desc: 'Neutron degeneracy halts collapse into a ~20 km ultra-dense spinning sphere sweeping twin magnetic beams.',
        },
        'black-hole': {
          name: 'Stellar Black Hole',
          tag: '≥ 20 M☉ · Event Horizon',
          desc: 'Gravity overwhelms every known force, carving an event horizon where even light cannot escape, ringed by a lensed accretion disk!',
        },
      },
      stages: {
        'main-sequence': {
          shortTitle: '1. Giant Star',
          title: 'Main Sequence · Gravity vs. Fusion',
          summary: 'Fierce hydrogen fusion pushes outward against crushing gravity, keeping the massive blue star in balance.',
          tip: 'Heavier stars burn far faster: a 28 M☉ blue giant lives only a few million years vs. the Sun’s 10 billion.',
        },
        supergiant: {
          shortTitle: '2. Supergiant',
          title: 'Red Supergiant · Onion-Shell Fusion',
          summary: 'As core hydrogen runs dry, concentric shells fuse helium, carbon, oxygen, and silicon while the outer envelope balloons.',
          tip: 'Each heavier fuel burns hotter and faster until an inert iron core builds at the center.',
        },
        'iron-core': {
          shortTitle: '3. Iron Crisis',
          title: 'Iron Core · Fusion Engine Stalls',
          summary: 'Fusing iron absorbs energy rather than releasing it — the star’s outward fusion support shuts off abruptly!',
          tip: 'Silicon fuses into a full iron core in roughly one single day before catastrophic collapse begins.',
        },
        collapse: {
          shortTitle: '4. Collapse',
          title: 'Millisecond Gravitational Implosion',
          summary: 'Without radiation pressure, the massive iron core plunges inward at nearly 25% the speed of light in under 0.25 seconds!',
          tip: 'Above ~20 M☉, even neutron degeneracy pressure fails and spacetime collapses into a black hole.',
        },
        supernova: {
          shortTitle: '5. Supernova',
          title: 'Core Bounce · Hypernova Detonation',
          summary: 'Infalling outer layers rebound off the ultra-dense core and blast outward, briefly outshining an entire galaxy!',
          tip: 'This titanic detonation forges heavy elements while birthing a compact stellar remnant at its heart.',
        },
        remnant: {
          shortTitle: '6. Final Fate',
          title: 'Black Hole / Compact Remnant Born',
          summary: 'The smoke clears to reveal your star’s fate: White Dwarf, spinning Pulsar, or a full relativistic Black Hole!',
          tip: 'Slide Initial Stellar Mass to compare all three fates, or shoot light rays and feed gas into the accretion disk.',
        },
      },
      missions: {
        'birth-bh': {
          title: '1. Birth a Stellar-Mass Black Hole',
          hint: 'Keep mass ≥ 20 M☉ and reach Stage 6 (Final Fate)',
          fact: 'Unlocked: Above the TOV limit, escape velocity hits 1.00 c and an Event Horizon forms!',
        },
        'compare-wd': {
          title: '2. Will Our Sun (1 M☉) Become a Black Hole?',
          hint: 'At Stage 6, drag Stellar Mass below 8 M☉ (e.g. 1 M☉)',
          fact: 'Unlocked: Our Sun is far too light — it will gently become a White Dwarf, never a black hole.',
        },
        'compare-ns': {
          title: '3. Forge a Spinning Pulsar Neutron Star',
          hint: 'At Stage 6, set Stellar Mass between 8 and 20 M☉ (e.g. 12 M☉)',
          fact: 'Unlocked: A single teaspoon of neutron star matter weighs hundreds of millions of tons!',
        },
        'shoot-photons': {
          title: '4. Bend & Capture Light Rays',
          hint: 'With a Black Hole formed, click "Shoot Light Rays (Lensing)"',
          fact: 'Unlocked: Warped spacetime bends passing photons (lensing) and traps any ray crossing the Event Horizon.',
        },
        'feed-disk': {
          title: '5. Feed Companion Gas (Spaghettification)',
          hint: 'Click "Feed Companion Gas" to trigger tidal spiral infall & brighter jets',
          fact: 'Unlocked: Black holes emit no light themselves, yet superheated accretion disks shine brilliantly.',
        },
      },
    },
    station: {
      heading: 'Station Telemetry',
      goalBanner: 'Goal: Reach 100 Science Points & survive at least 2 full LEO Day/Eclipse orbits',
      sunlightTag: 'Sunlight · Solar Active',
      eclipseTag: 'Earth Eclipse · Solar 0 kW!',
      orbitCounter: 'Orbits',
      budgetLabel: 'Budget',
      scienceLabel: 'Science',
      powerLabel: 'Net Power',
      batteryLabel: 'Battery',
      tempLabel: 'Thermal',
      o2Label: 'Oxygen',
      altLabel: 'Altitude',
      crewLabel: 'Crew / Labs',
      propellantLabel: 'Fuel',
      buildHeading: 'Pick Module → Click Green Port',
      dockHint: 'Click any glowing green port to dock · Earn +$22M research grants at 25 / 50 / 75 SP',
      reboostBtn: 'Fire Reboost (+32 km)',
      reboostNoFuel: 'Low Fuel (Add Thruster)',
      pause: 'Pause',
      play: 'Resume',
      reset: 'Restart',
      rulesHeading: 'Engineering Laws Mastered',
      modules: {
        core: { name: 'Core Hub', stat: 'Starter · 1 Crew', tip: 'Base power, O2 & 4 initial docking ports' },
        solar: { name: 'Solar Array', stat: '+9 kW · High Drag', tip: 'Sunlight only! Large wings increase upper-atmosphere drag' },
        battery: { name: 'Battery Bank', stat: '+55 kWh · +1.2 Heat', tip: 'Stores daytime power to survive Earth eclipses' },
        radiator: { name: 'IR Radiator', stat: '-8.5 kWth Cooling', tip: 'Rejects trapped heat via infrared radiation in vacuum' },
        eclss: { name: 'ECLSS O₂ Node', stat: '+4.5 O₂ · -2.2 kW', tip: 'Recycles air & water for a growing astronaut crew' },
        habitat: { name: 'Crew Habitat', stat: '+2 Crew · Uses O₂', tip: 'Houses astronauts needed to staff Science Labs' },
        lab: { name: 'Science Lab', stat: '+4.2 SP/s · Hot!', tip: 'Needs 2 crew, 3.6 kW power, and heavy thermal cooling' },
        thruster: { name: 'Thruster Port', stat: '+45 Fuel · Reboost', tip: 'Adds propellant so you can fire Reboost against orbital drag' },
      },
      rules: {
        'eclipse-battery': {
          title: '1. Eclipse Blackout & Batteries',
          desc: 'Survive a full Earth-shadow pass where solar power drops to 0 kW.',
        },
        'vacuum-radiator': {
          title: '2. Vacuum Thermos & Radiators',
          desc: 'Cool down a heating station using infrared thermal radiators.',
        },
        'eclss-balance': {
          title: '3. Crew & ECLSS Life Support',
          desc: 'Staff a Science Lab with astronauts while keeping positive O2 recycling.',
        },
        'orbital-drag': {
          title: '4. Atmospheric Drag & Reboost',
          desc: 'Counter LEO drag by firing a Thruster Reboost burn.',
        },
        'modular-science': {
          title: '5. Self-Sustaining Orbital Lab',
          desc: 'Balance every subsystem to hit 100 SP & 2 orbits for victory!',
        },
      },
      debrief: {
        won: {
          title: 'Orbital Station Complete · Victory!',
          summary: 'Your station mastered eclipse power, vacuum cooling, crew life support, and orbital drag!',
          lesson: 'Key Insight: Real space stations like ISS and Tiangong are tight balancing acts between power, heat, oxygen, and drag.',
        },
        'lost-power': {
          title: 'Eclipse Blackout · Mission Failed',
          summary: 'Solar output dropped to 0 kW in Earth’s shadow and batteries ran dry.',
          lesson: 'Physics Debrief: LEO stations spend ~40% of every 90-min orbit in darkness — always pair Solar Arrays with Battery Banks!',
        },
        'lost-heat': {
          title: 'Vacuum Thermal Meltdown · Mission Failed',
          summary: 'Trapped waste heat pushed cabin temperatures past 92°C.',
          lesson: 'Physics Debrief: Vacuum has zero air convection! High-power labs require Infrared Radiators to dump heat into space.',
        },
        'lost-o2': {
          title: 'Life Support O₂ Depleted · Mission Failed',
          summary: 'Astronaut oxygen consumption exceeded ECLSS recycling capacity.',
          lesson: 'Physics Debrief: Before expanding Crew Habitats, dock enough powered ECLSS Life Support nodes.',
        },
        'lost-orbit': {
          title: 'Atmospheric Re-entry · Mission Failed',
          summary: 'Residual thermosphere drag pulled your station below 330 km.',
          lesson: 'Physics Debrief: Even at 400 km, large solar wings experience drag — dock a Thruster module and fire Reboost burns regularly!',
        },
      },
    },
  },
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  toggleLocale: () => void;
  t: Dictionary;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const toggleLocale = () => setLocale(locale === 'zh' ? 'en' : 'zh');
  const t = MESSAGES[locale];

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    document.title = t.docTitle;
  }, [locale, t.docTitle]);

  return (
    <I18nContext.Provider value={{ locale, setLocale, toggleLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useLocale(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useLocale must be used inside I18nProvider');
  return ctx;
}
