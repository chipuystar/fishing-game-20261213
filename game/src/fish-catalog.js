// Species, spots and gear for Neon Lagoon. Every fish is drawn from these
// numbers, so a species looks like itself in the water, on the line and in the log.
export const SPOTS = [
  { id: 'reeds', name: 'REED SHALLOWS', key: '1', depth: '0.8 M', tint: '#19e3c2',
    blurb: 'Warm shallows. Quick bites, small fish, perfect for combos.',
    biteWait: [0.7, 1.8], power: 0.75 },
  { id: 'channel', name: 'MOON CHANNEL', key: '2', depth: '3.5 M', tint: '#38b6ff',
    blurb: 'The current runs silver here. Heavier fish, honest fights.',
    biteWait: [1.2, 2.8], power: 1.0 },
  { id: 'deep', name: 'DEEP GLOW', key: '3', depth: '9 M', tint: '#ff4fd8',
    blurb: 'Bioluminescent trench. Rare giants that test your line.',
    biteWait: [1.8, 3.6], power: 1.45 },
];

export const SPECIES = [
  { id: 'ember', name: 'Ember Tetra', spot: 'reeds', rarity: 'COMMON', kg: [0.2, 0.7],
    coins: 14, fight: 0.55, body: '#ff8a3d', fin: '#ffd23d', stripe: '#fff3c4', glow: '#ff9a3d' },
  { id: 'reed', name: 'Reed Darter', spot: 'reeds', rarity: 'COMMON', kg: [0.4, 1.1],
    coins: 20, fight: 0.7, body: '#2fe6a7', fin: '#0e9f7a', stripe: '#d8fff0', glow: '#2fe6a7' },
  { id: 'lantern', name: 'Lantern Perch', spot: 'reeds', rarity: 'RARE', kg: [0.8, 1.9],
    coins: 46, fight: 0.9, body: '#ffd23d', fin: '#ff8a3d', stripe: '#7a3b00', glow: '#ffd23d' },
  { id: 'moon', name: 'Moonfin Trout', spot: 'channel', rarity: 'COMMON', kg: [1.0, 2.6],
    coins: 38, fight: 1.0, body: '#7fd8ff', fin: '#2b7fff', stripe: '#eaf9ff', glow: '#38b6ff' },
  { id: 'copper', name: 'Copper Koi', spot: 'channel', rarity: 'RARE', kg: [1.6, 3.8],
    coins: 78, fight: 1.15, body: '#ff6b4a', fin: '#ffd23d', stripe: '#fff0d6', glow: '#ff8a3d' },
  { id: 'velvet', name: 'Velvet Eel', spot: 'channel', rarity: 'EPIC', kg: [2.2, 4.6],
    coins: 130, fight: 1.35, body: '#9b5cff', fin: '#ff4fd8', stripe: '#f3e8ff', glow: '#9b5cff', eel: true },
  { id: 'abyss', name: 'Abyss Lanternfish', spot: 'deep', rarity: 'RARE', kg: [2.5, 5.5],
    coins: 120, fight: 1.3, body: '#2743c7', fin: '#38e8ff', stripe: '#bffcff', glow: '#38e8ff' },
  { id: 'magma', name: 'Magma Grouper', spot: 'deep', rarity: 'EPIC', kg: [4.5, 9.0],
    coins: 220, fight: 1.6, body: '#c72b4a', fin: '#ff8a3d', stripe: '#ffd23d', glow: '#ff4f6d' },
  { id: 'aurora', name: 'Aurora Leviathan', spot: 'deep', rarity: 'LEGENDARY', kg: [9.0, 16.0],
    coins: 520, fight: 2.0, body: '#12d6c3', fin: '#ff4fd8', stripe: '#ffffff', glow: '#7dffea' },
];

export const RARITY_COLORS = {
  COMMON: '#9fe8ff', RARE: '#38b6ff', EPIC: '#ff4fd8', LEGENDARY: '#ffd23d',
};

export const GEAR = [
  { id: 'rod', name: 'CARBON ROD', icon: 'ROD', max: 4, base: 60,
    blurb: 'Faster reel, calmer tension spikes.' },
  { id: 'line', name: 'GLOW LINE', icon: 'LINE', max: 4, base: 50,
    blurb: 'Wider safe tension zone before a snap.' },
  { id: 'lure', name: 'PRISM LURE', icon: 'LURE', max: 4, base: 70,
    blurb: 'Rarer fish notice your cast sooner.' },
];

export const QUESTS = [
  { text: 'CATCH 3 FISH', goal: 3, metric: 'catches', reward: 40 },
  { text: 'EARN 250 COINS FROM FISH', goal: 250, metric: 'earned', reward: 80 },
  { text: 'LAND A RARE OR BETTER', goal: 1, metric: 'rare', reward: 90 },
  { text: 'CATCH 8 FISH BEFORE NIGHT', goal: 8, metric: 'catches', reward: 150 },
  { text: 'EARN 900 COINS FROM FISH', goal: 900, metric: 'earned', reward: 250 },
];

export function speciesForSpot(spotId, lureLevel, rand) {
  const pool = SPECIES.filter((s) => s.spot === spotId);
  const weights = pool.map((s, i) => {
    const base = [62, 30, 8][i] ?? 10;
    const rareBoost = i === pool.length - 1 ? lureLevel * 7 : i * lureLevel * 2;
    return base + rareBoost;
  });
  let roll = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}

export function rollWeight(species, rand) {
  const [lo, hi] = species.kg;
  const skew = Math.pow(rand(), 1.35);
  return Math.round((lo + (hi - lo) * skew) * 10) / 10;
}

export function fishValue(species, kg, perfect) {
  const sizeBonus = 1 + (kg - species.kg[0]) / Math.max(0.1, species.kg[1] - species.kg[0]);
  return Math.round(species.coins * sizeBonus * (perfect ? 1.5 : 1));
}
