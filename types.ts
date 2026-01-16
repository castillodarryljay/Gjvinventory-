
export type CategoryType = 
  // Meat Shop
  | 'BABOY' | 'MANOK' | 'FROZEN' | 'LONGANISA' 
  // Burger Shop
  | 'BURGER' | 'BUNS' | 'FRIES' | 'SHAKE' | 'ICE CREAM' | 'CONDIMENTS' | 'DRINKS' | 'SUPPLIES' | 'SALES';

export type InventoryStatus = 'ONGOING' | 'SAVED' | 'EDITED';

export interface InventoryItem {
  id: string;
  date: string; // YYYY-MM-DD
  category: CategoryType;
  itemName: string;
  quantity: number; // This represents "ENDING" or "CURRENT STOCK"
  
  // New optional fields for the Ledger/Spreadsheet view
  beginning?: number; 
  delivery?: number;
  
  // Track if the ending quantity was explicitly set by the user (to distinguish 0 from unset)
  isEndingSet?: boolean;

  unit: string; // Custom unit (e.g., kg, pcs, pack)
  timestamp: number;
}

export interface DailySummary {
  category: CategoryType;
  totalQuantity: number;
  itemCount: number;
}

export interface DailyStatus {
  date: string;
  status: InventoryStatus;
  lastUpdated: number;
}

export interface FirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId?: string;
}

// --- POS TYPES ---
export interface TransactionItem {
    name: string;
    variant: string;
    fullName: string;
    qty: number;
    price: number;
}

export interface Transaction {
    id: string;
    orderNumber?: number; // Daily incremental order number
    timestamp: number;
    items: TransactionItem[];
    total: number;
    isVoided?: boolean;
}
