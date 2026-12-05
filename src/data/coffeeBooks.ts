export type CoffeeMotifKey =
  | 'portafilter'
  | 'spiral'
  | 'plunger'
  | 'coldtower'
  | 'rosette'
  | 'cezve'
  | 'microfoam';

export type CupVesselStyle =
  | 'demitasse'
  | 'fluted-taster'
  | 'glass-press'
  | 'rocks-ice'
  | 'cappuccino-bowl'
  | 'turkish-fincan'
  | 'tulip-ceramic';

export interface CoffeePalette {
  paper: string;
  paperDeep: string;
  paperPale: string;
  ink: string;
  inkSoft: string;
  wall: string;
  shelf: string;
  shelfDark: string;
  light: string;
  fill: string;
}

export interface CoffeeBrewSpec {
  dose: string;
  yield: string;
  ratio: string;
  temp: string;
  time: string;
  grind: string;
  origin: string;
  notes: string[];
  body: number; // 1-5
  clarity: number; // 1-5
  sweetness: number; // 1-5
  acidity: number; // 1-5
}

export interface CoffeeBook {
  id: string;
  title: string;
  roman: string;
  discipline: string;
  note: string;
  deck: string;
  vessel: string;
  capacity: string;
  theme: string;
  motif: string;
  motifKey: CoffeeMotifKey;
  cupStyle: CupVesselStyle;
  hasSteam: boolean;
  liquidColor: string;
  surfaceLabel: string;
  paletteLabel: string;
  color: string;
  accentTone: string;
  foil: string;
  palette: CoffeePalette;
  width: number;
  height: number;
  depth: number;
  chapters: [string, string, string];
  brewSpec: CoffeeBrewSpec;
  seed: number;
}

export const COFFEE_BOOKS: CoffeeBook[] = [
  {
    id: 'espresso',
    title: 'Espresso',
    roman: 'I',
    discipline: 'High-pressure extraction',
    note: 'Nine bars of pressure, concentrated into velvety crema.',
    deck: 'A tactile study of syrupy Italian espresso: dial the grind to the micron, level the puck, read the tiger-striping flow, and serve in a preheated thick-walled stoneware demitasse.',
    vessel: 'Roast-umber stoneware demitasse · copper rim',
    capacity: '65 ml · heavy-wall porcelain',
    theme: '9 bar · 93 °C · 1:2 yield in 28s',
    motif: 'Tiger-striped golden crema',
    motifKey: 'portafilter',
    cupStyle: 'demitasse',
    hasSteam: true,
    liquidColor: '#25120a',
    surfaceLabel: 'Hazelnut tiger-stripe crema',
    paletteLabel: 'Roast umber · crema · copper',
    color: '#231612',
    accentTone: '#522c1f',
    foil: '#d4844a',
    palette: {
      paper: '#1b1412',
      paperDeep: '#120d0c',
      paperPale: '#f4e8d8',
      ink: '#f6eee6',
      inkSoft: '#c2b3a6',
      wall: '#1b1412',
      shelf: '#3e2217',
      shelfDark: '#1d0f0a',
      light: '#f7d5b0',
      fill: '#a68b7a',
    },
    width: 1.02,
    height: 1.18,
    depth: 1.02,
    chapters: ['Dialing In', 'Puck Architecture', 'Crema & Balance'],
    brewSpec: {
      dose: '18.5 g',
      yield: '37 g',
      ratio: '1 : 2.0',
      temp: '93 °C',
      time: '27 – 30 s',
      grind: 'Fine · 220 μm',
      origin: 'Brazil & Washed Colombia',
      notes: ['Dark Cacao', 'Toasted Hazelnut', 'Caramelized Fig'],
      body: 5,
      clarity: 2,
      sweetness: 4,
      acidity: 3,
    },
    seed: 11,
  },
  {
    id: 'pour-over',
    title: 'Pour-Over',
    roman: 'II',
    discipline: 'Clarity & percolation',
    note: 'Slow spiral pours that reveal delicate florals and terroir.',
    deck: 'An exploration of conical drip brewing: saturate the bed in an even bloom, regulate kettle height and turbulence, and savor tea-like sweetness from a flared terracotta tasting cup.',
    vessel: 'Kiln-terracotta flared tasting cup · gold collar',
    capacity: '250 ml · hand-thrown stoneware',
    theme: '60° cone · 94 °C · 1:16 ratio',
    motif: 'Amber bloom clarity meniscus',
    motifKey: 'spiral',
    cupStyle: 'fluted-taster',
    hasSteam: true,
    liquidColor: '#4c1e0c',
    surfaceLabel: 'Translucent ruby-amber clarity',
    paletteLabel: 'Terracotta · parchment · gold',
    color: '#b84824',
    accentTone: '#e07a3f',
    foil: '#f1c572',
    palette: {
      paper: '#742d1a',
      paperDeep: '#541e10',
      paperPale: '#ffe6c8',
      ink: '#fff1e2',
      inkSoft: '#e5bfa8',
      wall: '#742d1a',
      shelf: '#402015',
      shelfDark: '#1d0d08',
      light: '#ffd39c',
      fill: '#db8c6b',
    },
    width: 1.08,
    height: 1.32,
    depth: 1.08,
    chapters: ['The Bloom', 'Spiral Pouring', 'Drawdown & Clarity'],
    brewSpec: {
      dose: '15 g',
      yield: '250 g',
      ratio: '1 : 16.6',
      temp: '94 °C',
      time: '2:45 – 3:05',
      grind: 'Medium-Fine · 600 μm',
      origin: 'Ethiopia Yirgacheffe',
      notes: ['Bergamot', 'White Peach', 'Jasmine Blossom'],
      body: 2,
      clarity: 5,
      sweetness: 4,
      acidity: 5,
    },
    seed: 22,
  },
  {
    id: 'french-press',
    title: 'French Press',
    roman: 'III',
    discipline: 'Full-immersion steeping',
    note: 'Unfiltered botanical oils, steeped with patience and weight.',
    deck: 'A study of full-immersion extraction: steep coarse grounds in stillness, break the aromatic crust at four minutes, and pour a plush, oil-rich cup into a framed borosilicate tumbler.',
    vessel: 'Borosilicate tumbler · harvest-citron brass frame',
    capacity: '280 ml · double-wall glass',
    theme: 'Mesh plunger · 95 °C · 4 min steep',
    motif: 'Golden aromatic oil shimmer',
    motifKey: 'plunger',
    cupStyle: 'glass-press',
    hasSteam: true,
    liquidColor: '#241209',
    surfaceLabel: 'Oiled immersion sheen',
    paletteLabel: 'Harvest citron · ink · parchment',
    color: '#a8bd08',
    accentTone: '#6d7e0c',
    foil: '#171a15',
    palette: {
      paper: '#bfc922',
      paperDeep: '#9aa416',
      paperPale: '#f1f3ca',
      ink: '#171914',
      inkSoft: '#454d14',
      wall: '#bfc922',
      shelf: '#3b2418',
      shelfDark: '#1c0f09',
      light: '#fff6ce',
      fill: '#dce37e',
    },
    width: 1.0,
    height: 1.44,
    depth: 1.0,
    chapters: ['Immersion', 'Breaking the Crust', 'Velvet Suspension'],
    brewSpec: {
      dose: '30 g',
      yield: '500 g',
      ratio: '1 : 16.5',
      temp: '95 °C',
      time: '4:00 + 4:00 settle',
      grind: 'Coarse · 1000 μm',
      origin: 'Sumatra Mandheling',
      notes: ['Cedar Spice', 'Dark Molasses', 'Roasted Walnut'],
      body: 5,
      clarity: 2,
      sweetness: 4,
      acidity: 2,
    },
    seed: 33,
  },
  {
    id: 'cold-brew',
    title: 'Cold Brew',
    roman: 'IV',
    discipline: 'Overnight cold extraction',
    note: 'Sixteen quiet hours of cold water, yielding low-acid velvet.',
    deck: 'A nocturnal study of slow cold extraction: let time replace heat, dissolve deep cacao aromatics without harshness, and serve crystal-clear over hand-cut ice in a heavy rocks glass.',
    vessel: 'Heavy-base crystal rocks glass · cobalt slate coaster',
    capacity: '240 ml · chilled glassware',
    theme: '4 °C steep · 16 hours · 1:8 concentrate',
    motif: 'Hand-cut ice & dark velvet',
    motifKey: 'coldtower',
    cupStyle: 'rocks-ice',
    hasSteam: false,
    liquidColor: '#1b0d07',
    surfaceLabel: 'Chilled ice-cube meniscus',
    paletteLabel: 'Cobalt · ice mist · silver',
    color: '#1537a1',
    accentTone: '#2b5bd1',
    foil: '#dbe8f1',
    palette: {
      paper: '#142a80',
      paperDeep: '#0b1953',
      paperPale: '#dbe8f1',
      ink: '#f3f5f2',
      inkSoft: '#b5c7e9',
      wall: '#142a80',
      shelf: '#3b2117',
      shelfDark: '#1a0d08',
      light: '#e5edf2',
      fill: '#5f85dc',
    },
    width: 1.06,
    height: 1.38,
    depth: 1.06,
    chapters: ['Time Over Heat', 'Slow Filtration', 'Dilution & Ice'],
    brewSpec: {
      dose: '100 g',
      yield: '800 g',
      ratio: '1 : 8.0 base',
      temp: '4 – 18 °C',
      time: '14 – 16 hours',
      grind: 'Extra Coarse · 1200 μm',
      origin: 'Guatemala Antigua',
      notes: ['Bittersweet Cocoa', 'Black Cherry', 'Vanilla Bean'],
      body: 4,
      clarity: 4,
      sweetness: 5,
      acidity: 1,
    },
    seed: 44,
  },
  {
    id: 'cappuccino',
    title: 'Cappuccino',
    roman: 'V',
    discipline: 'Textured milk harmony',
    note: 'Espresso, steamed milk, and dome microfoam in equal rhythm.',
    deck: 'A classical café study of Cappuccino proportion: stretch cold milk to a glossy microfoam sheen, fold it into a rich double shot, and crown a wide vermilion porcelain bowl with a botanical rosetta.',
    vessel: 'Coffee-cherry wide Italian bowl · ivory glaze',
    capacity: '170 ml · high-fire porcelain',
    theme: '1:1:1 thirds · 60 °C milk · 160 ml cup',
    motif: 'Botanical rosetta latte art',
    motifKey: 'rosette',
    cupStyle: 'cappuccino-bowl',
    hasSteam: true,
    liquidColor: '#c99768',
    surfaceLabel: 'Velvet microfoam rosetta',
    paletteLabel: 'Coffee cherry · cream · blush',
    color: '#c43222',
    accentTone: '#8f1f19',
    foil: '#f2b8b0',
    palette: {
      paper: '#a42b20',
      paperDeep: '#7d1e16',
      paperPale: '#ffe0d5',
      ink: '#fff0e8',
      inkSoft: '#e9bbb2',
      wall: '#a42b20',
      shelf: '#432016',
      shelfDark: '#1f0d08',
      light: '#ffd1bc',
      fill: '#d66d66',
    },
    width: 1.24,
    height: 1.18,
    depth: 1.24,
    chapters: ['The Espresso Base', 'Stretching Microfoam', 'The Classic Pour'],
    brewSpec: {
      dose: '18 g + 120 ml milk',
      yield: '160 ml',
      ratio: '1 : 1 : 1 thirds',
      temp: '60 °C milk',
      time: '28 s shot + 12 s steam',
      grind: 'Fine · 230 μm',
      origin: 'Northern Italian Blend',
      notes: ['Sweet Cream', 'Milk Chocolate', 'Toasted Brioche'],
      body: 4,
      clarity: 2,
      sweetness: 5,
      acidity: 2,
    },
    seed: 55,
  },
  {
    id: 'turkish-coffee',
    title: 'Turkish Coffee',
    roman: 'VI',
    discipline: 'Unfiltered copper craft',
    note: 'Flour-fine grounds simmered slowly inside a hammered cezve.',
    deck: 'A heritage study of ibrik brewing: whisk pulverized coffee with cool water and crushed cardamom, crown the porcelain fincan with rising kaimaki foam, and rest it inside an ornate copper-rose zarf.',
    vessel: 'Porcelain fincan · hammered rose-copper zarf & tray',
    capacity: '75 ml · filigree vessel',
    theme: 'Copper cezve · 1:10 ratio · cardamom foam',
    motif: 'Spiced kaimaki velvet foam',
    motifKey: 'cezve',
    cupStyle: 'turkish-fincan',
    hasSteam: true,
    liquidColor: '#2a150b',
    surfaceLabel: 'Rich kaimaki cardamom foam',
    paletteLabel: 'Spiced coral · rose · oxblood',
    color: '#d43a2f',
    accentTone: '#8a1a22',
    foil: '#ff9ab3',
    palette: {
      paper: '#aa2730',
      paperDeep: '#7d1822',
      paperPale: '#ffe0df',
      ink: '#fff0e9',
      inkSoft: '#efb9b4',
      wall: '#aa2730',
      shelf: '#402016',
      shelfDark: '#1d0d08',
      light: '#ffc3bb',
      fill: '#e46d78',
    },
    width: 1.12,
    height: 1.24,
    depth: 1.12,
    chapters: ['Pulverized Grind', 'Rising Kaimaki Foam', 'Ritual & Cardamom'],
    brewSpec: {
      dose: '7 g',
      yield: '70 ml',
      ratio: '1 : 10.0',
      temp: '92 °C simmer',
      time: '2:15 – 2:45',
      grind: 'Powder-Fine · 75 μm',
      origin: 'Medium-Roast Arabica',
      notes: ['Green Cardamom', 'Dark Plum', 'Velvet Spice'],
      body: 5,
      clarity: 1,
      sweetness: 4,
      acidity: 2,
    },
    seed: 66,
  },
  {
    id: 'flat-white',
    title: 'Flat White',
    roman: 'VII',
    discipline: 'Ristretto & silk microfoam',
    note: 'Tightly pulled ristretto folded seamlessly into wet-paint milk.',
    deck: 'A precision study of the antipodean Flat White: pull a concentrated double ristretto, texture milk with whisper-thin microfoam, and integrate both inside a porcelain-mist tulip cup on turned walnut.',
    vessel: 'Porcelain-mist ceramic tulip cup · walnut coaster',
    capacity: '150 ml · satin matte glaze',
    theme: 'Double ristretto · 58 °C milk · 5 mm foam',
    motif: 'Silky microfoam tulip heart',
    motifKey: 'microfoam',
    cupStyle: 'tulip-ceramic',
    hasSteam: true,
    liquidColor: '#be8a5c',
    surfaceLabel: 'Wet-paint microfoam tulip',
    paletteLabel: 'Porcelain mist · slate · pewter',
    color: '#75a3b8',
    accentTone: '#3c677c',
    foil: '#e8ecea',
    palette: {
      paper: '#7ca2b4',
      paperDeep: '#5c8396',
      paperPale: '#e8f1f3',
      ink: '#102935',
      inkSoft: '#264958',
      wall: '#7ca2b4',
      shelf: '#382017',
      shelfDark: '#1b0e09',
      light: '#eff6f3',
      fill: '#add1df',
    },
    width: 1.12,
    height: 1.24,
    depth: 1.12,
    chapters: ['Double Ristretto', 'Wet-Paint Texture', 'Seamless Integration'],
    brewSpec: {
      dose: '19 g + 110 ml milk',
      yield: '150 ml',
      ratio: '1 : 1.5 ristretto',
      temp: '58 °C milk',
      time: '26 s shot + 10 s steam',
      grind: 'Extra Fine · 200 μm',
      origin: 'Washed Kenya & Brazil',
      notes: ['Salted Caramel', 'Roasted Almond', 'Sweet Berry'],
      body: 4,
      clarity: 3,
      sweetness: 5,
      acidity: 3,
    },
    seed: 77,
  },
];
