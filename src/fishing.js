export const BOATS = [
  { id: 'raft', name: 'いかだ', min: 0, width: 83, height: 28, waterline: 20, deck: [49, 13] },
  { id: 'wooden', name: '木造船', min: 100, width: 110, height: 45, waterline: 35, deck: [74, 23] },
  { id: 'sailboat', name: 'ヨット', min: 600, width: 141, height: 83, waterline: 72, deck: [106, 58] },
  { id: 'trawler', name: '漁船', min: 1150, width: 165, height: 75, waterline: 60, deck: [125, 47] },
  { id: 'liner', name: '豪華客船', min: 1750, width: 218, height: 95, waterline: 78, deck: [170, 63] },
  { id: 'dreadnought', name: '戦艦', min: 2550, width: 258, height: 96, waterline: 80, deck: [210, 65] }
];

const LOOT = {
  common: [
    { id: 'empty-can', name: '空き缶', junk: true }, { id: 'old-boot', name: 'ブーツ', junk: true }
  ],
  uncommon: [
    { id: 'mackerel', name: 'サバ' }, { id: 'rockfish', name: 'カサゴ' }
  ],
  rare: [
    { id: 'seabream', name: 'マダイ' }, { id: 'flyingfish', name: 'トビウオ' }
  ],
  epic: [
    { id: 'manta', name: 'マンタ' }, { id: 'squid', name: 'ダイオウイカ' }
  ],
  legendary: [
    { id: 'coelacanth', name: 'シーラカンス' },
    { id: 'oarfish', name: 'リュウグウノツカイ' },
    { id: 'whale', name: 'シロナガスクジラ' }
  ]
};

export const CATCHES = Object.values(LOOT).flat();
const previousCommon = [{ id: 'aji', name: 'アジ' }, { id: 'sardine', name: 'イワシ' }];
const catchesById = new Map(CATCHES.map(item => [item.id, item]));
export const boatAt = score => BOATS.findLast(boat => score >= boat.min) ?? BOATS[0];
export const boatImage = boat => './assets/boats/' + boat.id + '.png';
export const catchImage = item => './assets/fish/' + item.id + '.png';

export function catchFor(entry, questionIndex) {
  const pool = LOOT[entry.rarity];
  return entry.outcome === 'correct' && pool ? pool[questionIndex % pool.length] : null;
}

export function recordedCatch(entry, questionIndex) {
  if (entry.outcome !== 'correct') return null;
  const item = catchesById.get(entry.catchId);
  if (item) return item;
  if (entry.rarity === 'common') return previousCommon[questionIndex % previousCommon.length];
  return catchFor(entry, questionIndex);
}
