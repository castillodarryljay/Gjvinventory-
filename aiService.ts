
import { GoogleGenAI, Type } from "@google/genai";
import { InventoryItem, CategoryType } from "../types";
import { v4 as uuidv4 } from 'uuid';
import { ITEM_LISTS } from '../constants';
import { getCustomItems, getCurrentShopId } from './storageService';

const SALES_NAMES = [
  "Vanilla Choco", "Vanilla Strawberry", "Vanilla Blueberry", "Vanilla Coke Float", "Vanilla Coffee Float", "Mango Cheese",
  "CHICKEN NUGGETS", "FRIES", "CHEESE STICKS", "BOTLED WATER", "MISMO", "MOUNTAIN DEW",
  "FD 1", "FD 2", "FD 3", "FD 4", "FD 5",
  "EFD", "BFD", "BCFD", "HFD", "BEFD", "CBFD", "FLFD",
  "BURGER", "BUR + CHEESE", "BURGER + EGG", "CHICKEN BR.", "HAM SANDWICH", "FOOTLONG", "EGG SANDWICH", "HD SANDWICH", "HD STICK",
  "SHAKE", "SPL SHAKE", "FRUIT SODA",
  "ICE CREAM", "PLAIN ICE CREAM", "CONE", "TOTAL EXPENSES"
];

export const extractInventoryFromImage = async (
  imageFile: File, 
  targetDate: string
): Promise<InventoryItem[]> => {
  let apiKey = '';
  try {
    if (typeof process !== 'undefined' && process.env && process.env.API_KEY) {
      apiKey = process.env.API_KEY;
    }
  } catch (e) {}

  if (!apiKey && typeof window !== 'undefined' && (window as any).process?.env?.API_KEY) {
    apiKey = (window as any).process.env.API_KEY;
  }
  
  if (!apiKey) {
    console.error("API Key is missing.");
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey });
  const currentShopId = getCurrentShopId();
  
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1]; 
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(imageFile);
  });

  // Dynamic Prompt based on Shop Type
  let prompt = '';

  if (currentShopId === 'burger') {
      prompt = `
      Analyze this image of a Burger Shop inventory list. It may contain a Supply Table, a Sales Table, or both.

      1. **Supply Table**: Look for columns like Particular, Beginning, Delivery, Sold, Ending.
         - Extract 'Particular' as 'itemName'.
         - Extract 'Ending' as 'quantity'. If empty, calculate (Beginning + Delivery - Sold).
         - Category: Infer (BURGER, BUNS, FRIES, SHAKE, ICE CREAM, CONDIMENTS, DRINKS). Default 'BURGER'.
         - Unit: Default 'pcs'.

      2. **Sales Table**: Look for columns like Item, S, M, L, Total (or Amount).
         - Extract rows as category 'SALES'.
         - **Crucial**: If the table has S, M, L columns, create SEPARATE items for each size found.
         - Name format must be EXACTLY: "ItemName - Small", "ItemName - Medium", "ItemName - Large" (e.g., "SHAKE - Large").
         - If the table has just Name and Qty (e.g. FD 1), use "ItemName - Small" as default or just "ItemName" if it's a known code like FD 1.
         - Valid Item Names: ${SALES_NAMES.join(', ')}.
         - Quantity is the count/number sold.

      Return a single JSON array of items.
      `;
  } else {
      // Meat Shop Prompt
      prompt = `
      Analyze this image of a Meat Shop inventory list.
      Extract items exactly. Categories: BABOY, MANOK, FROZEN, LONGANISA.
      Unit Rules:
      - FROZEN: 'pack'
      - LONGANISA: if 'skinless' in name -> 'pack', else 'kg'
      - BABOY/MANOK: 'kg'
      
      Return JSON array with: category, itemName, quantity, unit.
      `;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: imageFile.type, data: base64Data } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              category: { type: Type.STRING },
              itemName: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
              beginning: { type: Type.NUMBER },
              delivery: { type: Type.NUMBER },
              unit: { type: Type.STRING },
            },
            required: ["itemName", "quantity"],
          },
        },
      }
    });

    const text = response.text;
    if (!text) return [];
    
    const data = JSON.parse(text);

    // Normalization Helper
    const normalizeName = (category: string, rawName: string): string => {
        const cleanRaw = rawName.trim().toLowerCase();
        
        // SALES SPECIAL HANDLING
        if (category === 'SALES') {
            // If the name is exactly in our list (case-insensitive), return correct casing
            const exactMatch = SALES_NAMES.find(s => s.toLowerCase() === cleanRaw);
            if (exactMatch) return exactMatch;
            
            // If it ends with - Small/Medium/Large, check the base
            const sizeMatch = cleanRaw.match(/(.*) - (small|medium|large|xl)$/);
            if (sizeMatch) {
                 const base = sizeMatch[1];
                 const size = sizeMatch[2]; // small, medium, etc
                 const baseMatch = SALES_NAMES.find(s => s.toLowerCase() === base);
                 if (baseMatch) {
                     // Capitalize size first letter
                     const sizeCap = size.charAt(0).toUpperCase() + size.slice(1);
                     return `${baseMatch} - ${sizeCap}`;
                 }
            }
            return rawName.trim(); // Fallback
        }

        const standardList = ITEM_LISTS[category as CategoryType] || [];
        const sortedStandard = [...standardList].sort((a, b) => b.length - a.length);
        
        const match = sortedStandard.find(s => {
            const sLow = s.toLowerCase();
            if (sLow === cleanRaw) return true;
            if (sLow.includes(cleanRaw) && cleanRaw.length > 3) return true;
            if (cleanRaw.includes(sLow) && sLow.length > 3) return true;
            return false;
        });
        
        if (match) return match;
        const customList = getCustomItems()[category] || [];
        const customMatch = customList.find(c => c.toLowerCase() === cleanRaw);
        if (customMatch) return customMatch;
        return rawName.trim();
    };
    
    return data.map((item: any) => {
      let category = (item.category || (currentShopId === 'burger' ? 'BURGER' : 'BABOY')).toUpperCase();
      if (category === 'LONGGANISA') category = 'LONGANISA'; 
      
      const normalizedItemName = normalizeName(category, item.itemName);
      
      let finalUnit = item.unit || (currentShopId === 'burger' ? 'pcs' : 'kg');
      const nameLower = normalizedItemName.toLowerCase();
      
      if (currentShopId === 'meat') {
          if (category === 'LONGANISA') {
            finalUnit = nameLower.includes('skinless') ? 'pack' : 'kg';
          } else if (category === 'FROZEN') {
            finalUnit = 'pack';
          }
      }

      return {
        id: uuidv4(),
        date: targetDate,
        category: category as CategoryType,
        itemName: normalizedItemName,
        quantity: Number(item.quantity || 0),
        beginning: Number(item.beginning || 0),
        delivery: Number(item.delivery || 0),
        unit: finalUnit,
        timestamp: Date.now(),
        isEndingSet: true // Mark as set for AI extracted data
      };
    });

  } catch (error) {
    console.error("AI Extraction Error:", error);
    throw new Error("Failed to extract data from image.");
  }
};
