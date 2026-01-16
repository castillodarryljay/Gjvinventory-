
import { CategoryType } from './types';

// Meat Shop Config
export const MEAT_CATEGORIES: CategoryType[] = ['BABOY', 'MANOK', 'FROZEN', 'LONGANISA'];

// Burger Shop Config (Extracted from Image)
export const BURGER_CATEGORIES: CategoryType[] = [
  'BURGER', 
  'BUNS', 
  'FRIES', 
  'SHAKE', 
  'ICE CREAM', 
  'CONDIMENTS', 
  'DRINKS',
  'SUPPLIES' 
];

// Combined for type safety, but UI will select based on shop
export const CATEGORIES: CategoryType[] = [...MEAT_CATEGORIES, ...BURGER_CATEGORIES, 'SALES'];

// Exact order from the physical form image
export const BURGER_SUPPLY_ITEMS = [
    'Burger Patties',
    'Footlong',
    'Hotdog',
    'Chicken Patties',
    'Ham',
    'Egg',
    'Burger Buns',
    'Footlong Buns',
    'Fries Cups Small (260cc)',
    'Fries Cups Medium (320cc)',
    'Fries Cups Large (390cc)',
    'Fries Cups X-Large (520cc)',
    'Cups Small 8oz',
    'Cups Midium 12oz',
    'Cups Large 16oz',
    'Shake Cups Large (22oz)',
    'Large Cups (22oz paper)',
    'Nuggets',
    'French Fries',
    'Cheese Sticks',
    'Burger Cheese',
    'Condense',
    'All Purpose',
    'Ice Cream Cone',
    'Premix Mango',
    'Premix Vanilla',
    'Ice Tea',
    'Coke 1.5',
    'Sprite 1.5',
    'Blue Berry',
    'Green Apple',
    'Blue Lemonade',
    'Four Season',
    'Strawberry',
    'Wintermelon',
    'Botled Water',
    'Mismo = Coke/Sprite/Royal/M. Dew',
    'Minute Maid',
    'INJOY CUP',
    '3N1 MIX',
    'CHOCO MIX',
    'MACCHIATO MIX',
    'OK CHEESE',
    'BAMBIE WRAPPER',
    'CHOCO SYRUP',
    'GRAHAM',
    'STRAWBERRY JAM',
    'BLUEBERRY JAM',
    'NATA',
    'COFFEE',
    'SUGAR',
    'CREAMER',
    'WONDER MAYO',
    'CRUMBS MAYO',
    'CATSUP',
    'HOT SAUCE'
];

export const ITEM_LISTS: Record<CategoryType, string[]> = {
  // --- MEAT SHOP ---
  BABOY: [
    'Ribs', 'Pigue', 'Kasim', 'Pork Chop', 'Liempo', 'Pata', 'Atay'
  ],
  MANOK: [
    'Buo', 'Paa', 'Pakpak', 'Drumstick', 'Atay', 'Balunan', 'Thigh & Leg', 'Pitso'
  ],
  FROZEN: [
    'Bacon Vida', 'Bossing Cheesedog 12/pc', 'Bossing Hotdog 12/pc', 'Burger Patties CDO',
    'Chicken Ball', 'Crispy Burger', 'Fish Ball', 'Footlong Holiday 18/pc', 'Ham CDO',
    'Ham Pinya', 'Hungarian Cheese', 'Kikiam Orlian', 'Kikiam Small', 'Nuggets Purefoods',
    'Siomai Small', 'Skinless Chicken', 'Skinless Garlic', 'Skinless Hamonado',
    'Squid Ball Small', 'Star Nuggets', 'TJ Cheesedog Jumbo 12/pc', 'TJ Chicken Hotdog',
    'TJ Classic Hotdog 8/pc', 'TJ Hotdog Jumbo 15/pc', 'TJ Hotdog King Size 19/pc',
    'Tocino (Pampanga) Big', 'Tocino (Pampanga) Small', 'Tocino Fantastic Big',
    'Tocino Fantastic Small', 'Fish Fillet'
  ],
  LONGANISA: [
    'Hamonado Big', 'Hamonado Small', 'Garlic Big', 'Garlic Small', 'Skinless 55', 'Cebu'
  ],

  // --- BURGER SHOP ---
  // Note: Items are categorized for the "Add Item" UI, but Report/Supply Table use BURGER_SUPPLY_ITEMS for order.
  BURGER: [
    'Burger Patties',
    'Footlong',
    'Hotdog',
    'Chicken Patties',
    'Ham',
    'Egg'
  ],
  BUNS: [
    'Burger Buns',
    'Footlong Buns'
  ],
  FRIES: [
    'Fries Cups Small (260cc)',
    'Fries Cups Medium (320cc)',
    'Fries Cups Large (390cc)',
    'Fries Cups X-Large (520cc)',
    'Nuggets',
    'French Fries',
    'Cheese Sticks'
  ],
  SHAKE: [
    'Cups Small 8oz',
    'Cups Midium 12oz',
    'Cups Large 16oz',
    'Shake Cups Large (22oz)',
    'Large Cups (22oz paper)',
    'Premix Mango',
    'Premix Vanilla'
  ],
  'ICE CREAM': [
    'Ice Cream Cone'
  ],
  CONDIMENTS: [
    'Burger Cheese',
    'Condense',
    'All Purpose'
  ],
  DRINKS: [
    'Ice Tea',
    'Coke 1.5',
    'Sprite 1.5',
    'Blue Berry',
    'Green Apple',
    'Blue Lemonade',
    'Four Season',
    'Strawberry',
    'Wintermelon',
    'Botled Water',
    'Mismo = Coke/Sprite/Royal/M. Dew',
    'Minute Maid'
  ],
  SUPPLIES: [], 
  SALES: [] // Placeholder
};

// Special Config for Sales Table
export interface SalesRowConfig {
    name: string;
    displayPrices: string; // Display text for price hint
    prices: {
        small?: number; // Used as the primary/single price for FDs
        medium?: number;
        large?: number;
        xl?: number;
    };
    hasSmall?: boolean;
    hasMedium?: boolean;
    hasLarge?: boolean;
    hasXL?: boolean;
}

export const SALES_ROWS_VANILLA: SalesRowConfig[] = [
    { 
        name: 'Vanilla Choco', 
        displayPrices: '(30,40,60)', 
        prices: { small: 30, medium: 40, large: 60 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'Vanilla Strawberry', 
        displayPrices: '(40,60,80)', 
        prices: { small: 40, medium: 60, large: 80 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'Vanilla Blueberry', 
        displayPrices: '(40,60,80)', 
        prices: { small: 40, medium: 60, large: 80 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'Vanilla Coke Float', 
        displayPrices: '(M35) (L55)', 
        prices: { medium: 35, large: 55 },
        hasSmall: false, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'Vanilla Coffee Float', 
        displayPrices: '(M35) (L55)', 
        prices: { medium: 35, large: 55 },
        hasSmall: false, hasMedium: true, hasLarge: true 
    },
];

export const SALES_ROWS_ALACARTE: SalesRowConfig[] = [
    { 
        name: 'CHICKEN NUGGETS', 
        displayPrices: '(P45,P55,P65)', 
        prices: { small: 45, medium: 55, large: 65 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'FRIES', 
        displayPrices: '(P35,P45,P55,P100)', 
        prices: { small: 35, medium: 45, large: 55, xl: 100 },
        hasSmall: true, hasMedium: true, hasLarge: true, hasXL: true 
    },
    { 
        name: 'CHEESE STICKS', 
        displayPrices: '(P40,P50,P60)', 
        prices: { small: 40, medium: 50, large: 60 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'BOTLED WATER', 
        displayPrices: '', 
        prices: { small: 10 }, 
        hasSmall: true, hasMedium: false, hasLarge: false 
    },
    { 
        name: 'MISMO / MOUNTAIN DEW', 
        displayPrices: '', 
        prices: { small: 25 }, 
        hasSmall: true, hasMedium: false, hasLarge: false 
    }
];

export const SALES_ROWS_FDS: SalesRowConfig[] = [
    { name: 'FD 1', displayPrices: '(P40)', prices: { small: 40 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'FD 2', displayPrices: '(P50)', prices: { small: 50 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'FD 3', displayPrices: '(P55)', prices: { small: 55 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'FD 4', displayPrices: '(P55)', prices: { small: 55 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'FD 5', displayPrices: '(P65)', prices: { small: 65 }, hasSmall: true, hasMedium: false, hasLarge: false }
];

export const SALES_ROWS_COMBO: SalesRowConfig[] = [
    { name: 'EFD', displayPrices: '(P60)', prices: { small: 60 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'BFD', displayPrices: '(P55)', prices: { small: 55 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'BCFD', displayPrices: '(P60)', prices: { small: 60 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'HFD', displayPrices: '(P60)', prices: { small: 60 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'BEFD', displayPrices: '(P75)', prices: { small: 75 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'CBFD', displayPrices: '(P75)', prices: { small: 75 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'FLFD', displayPrices: '(P75)', prices: { small: 75 }, hasSmall: true, hasMedium: false, hasLarge: false }
];

export const SALES_ROWS_BURGER_FOOTLONG: SalesRowConfig[] = [
    { name: 'BURGER', displayPrices: '(P40)', prices: { small: 40 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'BUR + CHEESE', displayPrices: '(P50)', prices: { small: 50 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'BURGER + EGG', displayPrices: '(P65)', prices: { small: 65 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'CHICKEN BR.', displayPrices: '(P40)', prices: { small: 40 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'HAM SANDWICH', displayPrices: '(P25)', prices: { small: 25 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'FOOTLONG', displayPrices: '(P40)', prices: { small: 40 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'EGG SANDWICH', displayPrices: '(P25)', prices: { small: 25 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'HD SANDWICH', displayPrices: '(P30)', prices: { small: 30 }, hasSmall: true, hasMedium: false, hasLarge: false },
    { name: 'HD STICK', displayPrices: '(P20)', prices: { small: 20 }, hasSmall: true, hasMedium: false, hasLarge: false },
];

export const SALES_ROWS_SHAKES: SalesRowConfig[] = [
    { 
        name: 'SHAKE', 
        displayPrices: '(S35, M45, L55)', 
        prices: { small: 35, medium: 45, large: 55 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'SPL SHAKE', 
        displayPrices: '(S45, M65, L80)', 
        prices: { small: 45, medium: 65, large: 80 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'FRUIT SODA', 
        displayPrices: '(S35, L55)', 
        prices: { small: 35, large: 55 },
        hasSmall: true, hasMedium: false, hasLarge: true 
    },
    { 
        name: 'Mango Cheese', 
        displayPrices: '(40,50,65)', 
        prices: { small: 40, medium: 50, large: 65 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    }
];

export const SALES_ROWS_ICECREAM: SalesRowConfig[] = [
    { 
        name: 'ICE CREAM', 
        displayPrices: '(S45, M65, L80)', 
        prices: { small: 45, medium: 65, large: 80 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'PLAIN ICE CREAM', 
        displayPrices: '(S35, M45, L55)', 
        prices: { small: 35, medium: 45, large: 55 },
        hasSmall: true, hasMedium: true, hasLarge: true 
    },
    { 
        name: 'CONE', 
        displayPrices: '(P20)', 
        prices: { small: 20 },
        hasSmall: true, hasMedium: false, hasLarge: false 
    },
];

export const CATEGORY_COLORS: Record<CategoryType, string> = {
  // Meat
  BABOY: 'bg-rose-500 hover:bg-rose-600 text-white',
  MANOK: 'bg-amber-500 hover:bg-amber-600 text-white',
  FROZEN: 'bg-sky-500 hover:bg-sky-600 text-white',
  LONGANISA: 'bg-orange-500 hover:bg-orange-600 text-white',
  
  // Burger
  BURGER: 'bg-orange-600 hover:bg-orange-700 text-white',
  BUNS: 'bg-yellow-500 hover:bg-yellow-600 text-white',
  FRIES: 'bg-yellow-400 hover:bg-yellow-500 text-white',
  SHAKE: 'bg-pink-500 hover:bg-pink-600 text-white',
  'ICE CREAM': 'bg-pink-400 hover:bg-pink-500 text-white',
  CONDIMENTS: 'bg-slate-500 hover:bg-slate-600 text-white',
  DRINKS: 'bg-blue-500 hover:bg-blue-600 text-white',
  SUPPLIES: 'bg-gray-500 hover:bg-gray-600 text-white',
  SALES: 'bg-emerald-500 hover:bg-emerald-600 text-white'
};

export const CATEGORY_BG_LIGHT: Record<CategoryType, string> = {
  // Meat
  BABOY: 'bg-rose-50 border-rose-200 text-rose-800',
  MANOK: 'bg-amber-50 border-amber-200 text-amber-800',
  FROZEN: 'bg-sky-50 border-sky-200 text-sky-800',
  LONGANISA: 'bg-orange-50 border-orange-200 text-orange-800',

  // Burger
  BURGER: 'bg-orange-50 border-orange-200 text-orange-800',
  BUNS: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  FRIES: 'bg-yellow-50 border-yellow-200 text-yellow-800',
  SHAKE: 'bg-pink-50 border-pink-200 text-pink-800',
  'ICE CREAM': 'bg-pink-50 border-pink-200 text-pink-800',
  CONDIMENTS: 'bg-slate-50 border-slate-200 text-slate-800',
  DRINKS: 'bg-blue-50 border-blue-200 text-blue-800',
  SUPPLIES: 'bg-gray-50 border-gray-200 text-gray-800',
  SALES: 'bg-emerald-50 border-emerald-200 text-emerald-800'
};
