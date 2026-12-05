export const REGIONS = [
  { id: 'entrance', name: '月あかりの入口', min: 0, accent: '#f1d5a1' },
  { id: 'moss', name: '苔むす石窟', min: 600, accent: '#c0df92' },
  { id: 'crystal', name: '蒼晶の洞', min: 1400, accent: '#88e5ef' },
  { id: 'temple', name: '忘れられた神殿', min: 2400, accent: '#ffd28d' },
  { id: 'abyss', name: '底なしの深淵', min: 3400, accent: '#e2baff' }
];
export const regionAt = depth => REGIONS.findLast(region => depth >= region.min) ?? REGIONS[0];
