export const BIKES = [
  {
    id: 'viper',
    name: 'VIPER 600R',
    subtitle: 'Streetfighter Cân Bằng',
    price: 0,
    color: 0xe11d48,
    accent: 0xfbbf24,
    rimColor: 0xf59e0b,
    stats: { speed: 245, accel: 76, handling: 84, armor: 70 },
    maxSpeedMs: 68, // ~245 km/h
    accelRate: 22,
    turnSpeed: 2.35,
    maxHp: 100,
    fairingStyle: 'sport'
  },
  {
    id: 'shadow',
    name: 'SHADOW ZX-10',
    subtitle: 'Siêu Mô Tô Tốc Độ',
    price: 1200,
    color: 0x06b6d4,
    accent: 0x22d3ee,
    rimColor: 0x38bdf8,
    stats: { speed: 278, accel: 86, handling: 88, armor: 65 },
    maxSpeedMs: 77, // ~278 km/h
    accelRate: 26,
    turnSpeed: 2.5,
    maxHp: 95,
    fairingStyle: 'super'
  },
  {
    id: 'bruiser',
    name: 'IRONCLAD V-MAX',
    subtitle: 'Chiến Mã Hạng Nặng',
    price: 2200,
    color: 0xf97316,
    accent: 0xfacc15,
    rimColor: 0xfb923c,
    stats: { speed: 262, accel: 82, handling: 74, armor: 96 },
    maxSpeedMs: 73,
    accelRate: 24,
    turnSpeed: 2.1,
    maxHp: 145,
    fairingStyle: 'muscle'
  },
  {
    id: 'phantom',
    name: 'PHANTOM APEX',
    subtitle: 'Hyperbike Tối Thượng',
    price: 4500,
    color: 0x8b5cf6,
    accent: 0xf43f5e,
    rimColor: 0xe879f9,
    stats: { speed: 315, accel: 96, handling: 94, armor: 88 },
    maxSpeedMs: 88, // ~315 km/h
    accelRate: 31,
    turnSpeed: 2.7,
    maxHp: 125,
    fairingStyle: 'hyper'
  }
];

export const WEAPONS = [
  {
    id: 'fist',
    name: 'Nắm Đấm & Đá',
    price: 0,
    damage: 20,
    reach: 2.35,
    cooldown: 0.42,
    knockback: 4.8,
    desc: 'Nhanh nhẹn, đá ngang đẩy đối thủ vào xe dân sự.'
  },
  {
    id: 'bat',
    name: 'Gậy Thép Titan',
    price: 600,
    damage: 34,
    reach: 2.85,
    cooldown: 0.52,
    knockback: 7.2,
    desc: 'Tầm đánh xa, lực văng mạnh, dễ hạ gục đối thủ.'
  },
  {
    id: 'chain',
    name: 'Xích Sắt Đường Phố',
    price: 1400,
    damage: 42,
    reach: 3.35,
    cooldown: 0.62,
    knockback: 6.5,
    desc: 'Tầm quất cực rộng, sát thương cao và làm choáng.'
  },
  {
    id: 'taser',
    name: 'Dùi Cui Điện Plasma',
    price: 2600,
    damage: 54,
    reach: 2.95,
    cooldown: 0.5,
    knockback: 8.5,
    desc: 'Sốc điện chí mạng, hất văng đối thủ tức thì.'
  }
];

export const UPGRADES = [
  { id: 'engine', name: 'Động Cơ Turbo', maxLevel: 5, baseCost: 350, desc: '+5% tốc độ tối đa & gia tốc mỗi cấp' },
  { id: 'nitro', name: 'Bình Nitro Kép', maxLevel: 5, baseCost: 300, desc: '+15% dung lượng & lực đẩy Nitro mỗi cấp' },
  { id: 'armor', name: 'Khung Giáp Titan', maxLevel: 5, baseCost: 320, desc: '+18 máu tối đa & giảm sát thương va chạm' },
  { id: 'combat', name: 'Kỹ Thuật Cận Chiến', maxLevel: 5, baseCost: 340, desc: '+12% sát thương đòn đánh & thời gian đỡ đòn' }
];

export const TRACKS = [
  {
    id: 'coastal',
    name: 'ĐẠI LỘ HOÀNG HÔN',
    subtitle: 'Ven Biển · 4.2 KM',
    length: 4200,
    difficulty: 1,
    prize1st: 900,
    trafficDensity: 0.7,
    policeAggro: 0.6,
    skyTop: '#0f172a',
    skyMid: '#7c2d12',
    skyHorizon: '#fb923c',
    fogColor: 0x451a2b,
    sunColor: 0xff9e44,
    ambientColor: 0x6b4c7a,
    roadTint: 0x1e222b,
    hasOcean: true,
    theme: 'coastal'
  },
  {
    id: 'neon',
    name: 'SIÊU ĐÔ THỊ NEON',
    subtitle: 'Cao Tốc Đêm · 5.4 KM',
    length: 5400,
    difficulty: 2,
    prize1st: 1650,
    trafficDensity: 0.95,
    policeAggro: 0.95,
    skyTop: '#030712',
    skyMid: '#1e1b4b',
    skyHorizon: '#0ea5e9',
    fogColor: 0x090d24,
    sunColor: 0x38bdf8,
    ambientColor: 0x312e81,
    roadTint: 0x111827,
    hasOcean: false,
    theme: 'neon'
  },
  {
    id: 'canyon',
    name: 'HẺM NÚI TỬ THẦN',
    subtitle: 'Sa Mạc Hoàng Hôn · 6.5 KM',
    length: 6500,
    difficulty: 3,
    prize1st: 2800,
    trafficDensity: 1.15,
    policeAggro: 1.25,
    skyTop: '#1c1917',
    skyMid: '#9a3412',
    skyHorizon: '#facc15',
    fogColor: 0x431c10,
    sunColor: 0xfde047,
    ambientColor: 0x78350f,
    roadTint: 0x262120,
    hasOcean: false,
    theme: 'canyon'
  }
];

export const RIVAL_PROFILES = [
  { name: 'KAI "BLADE"', color: 0xef4444, jacket: 0x991b1b, weapon: 'bat', skill: 0.86 },
  { name: 'LUNA_X', color: 0xec4899, jacket: 0x831843, weapon: 'chain', skill: 0.91 },
  { name: 'REX TITAN', color: 0x22c55e, jacket: 0x14532d, weapon: 'bat', skill: 0.82 },
  { name: 'ZERO-9', color: 0x3b82f6, jacket: 0x1e3a8a, weapon: 'taser', skill: 0.95 },
  { name: 'VEXOR', color: 0xa855f7, jacket: 0x581c87, weapon: 'chain', skill: 0.89 },
  { name: 'DRIFT KING', color: 0xeab308, jacket: 0x713f12, weapon: 'fist', skill: 0.84 },
  { name: 'SCARLET', color: 0xf43f5e, jacket: 0x881337, weapon: 'bat', skill: 0.88 },
  { name: 'GHOST RIDER', color: 0x14b8a6, jacket: 0x134e4a, weapon: 'taser', skill: 0.97 }
];

const SAVE_KEY = 'road_fury_3d_save_v1';

export function loadSave() {
  const defaults = {
    cash: 500,
    selectedBike: 'viper',
    unlockedBikes: ['viper'],
    selectedWeapon: 'fist',
    unlockedWeapons: ['fist'],
    selectedTrack: 'coastal',
    upgrades: { engine: 0, nitro: 0, armor: 0, combat: 0 },
    settings: {
      music: true,
      sfx: true,
      autoGas: true,
      gyro: false,
      bloom: true
    },
    stats: { races: 0, wins: 0, takedowns: 0 }
  };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      upgrades: { ...defaults.upgrades, ...(parsed.upgrades || {}) },
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
      stats: { ...defaults.stats, ...(parsed.stats || {}) }
    };
  } catch {
    return defaults;
  }
}

export function writeSave(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
