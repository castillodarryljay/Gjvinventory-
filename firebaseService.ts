
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';
import { InventoryItem, InventoryStatus, FirebaseConfig } from '../types';

let db: any = null;
let currentShopId = 'meat';

export const setFirebaseShopId = (id: string) => {
    currentShopId = id;
};

// Dynamic collection name
const getCollectionName = () => {
    if (currentShopId === 'meat') return 'market_inventory_daily';
    return `market_inventory_daily_${currentShopId}`;
};

const FIREBASE_CONFIG: FirebaseConfig = {
    apiKey: "AIzaSyCjYss7NDJmUQYACSwFTFbjIPfvzyyfDMY",
    authDomain: "gjv-inventory.firebaseapp.com",
    projectId: "gjv-inventory",
    storageBucket: "gjv-inventory.firebasestorage.app",
    messagingSenderId: "803325242784",
    appId: "1:803325242784:web:1404602cbaef0fcde048c5",
    measurementId: "G-2W4JKJR57J"
};

export const getFirebaseConfig = (): FirebaseConfig | null => {
  return FIREBASE_CONFIG;
};

export const initFirebase = (): boolean => {
  try {
    const app = getApps().length === 0 ? initializeApp(FIREBASE_CONFIG) : getApp();
    db = getFirestore(app);
    console.log("Firebase initialized successfully with project:", FIREBASE_CONFIG.projectId);
    return true;
  } catch (e) {
    console.error("Firebase Init Error", e);
    return false;
  }
};

export const isFirebaseInitialized = () => !!db;

export const saveDailyDataCloud = async (
    date: string, 
    items: InventoryItem[], 
    notes: string, 
    status: InventoryStatus
) => {
    if (!db) return;
    try {
        // Sanitize data to remove 'undefined' values which Firestore does not support.
        // JSON.stringify naturally strips keys with undefined values.
        const payload = JSON.parse(JSON.stringify({
            items,
            notes: notes || '',
            status: status || 'ONGOING',
            lastUpdated: Date.now()
        }));

        await setDoc(doc(db, getCollectionName(), date), payload);
        console.log(`Saved to cloud (${currentShopId}) for date:`, date);
    } catch (e) {
        console.error("Cloud Save Error", e);
        // Don't throw to prevent disrupting UI, just log
    }
};

export const subscribeToDailyData = (
    date: string, 
    onUpdate: (data: { items: InventoryItem[], notes: string, status: InventoryStatus }) => void
) => {
    if (!db) return () => {};
    
    console.log(`Subscribing to cloud (${currentShopId}) date:`, date);
    return onSnapshot(doc(db, getCollectionName(), date), (docSnap) => {
        if (docSnap.exists()) {
            const data = docSnap.data();
            console.log("Received cloud update for:", date);
            onUpdate({
                items: (data.items as InventoryItem[]) || [],
                notes: data.notes || '',
                status: (data.status as InventoryStatus) || 'ONGOING'
            });
        }
    }, (error) => {
        console.error("Cloud Subscription Error", error);
    });
};
