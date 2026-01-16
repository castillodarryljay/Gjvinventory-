
import { InventoryItem, CategoryType, InventoryStatus, DailyStatus } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { ITEM_LISTS, BURGER_CATEGORIES, MEAT_CATEGORIES, SALES_ROWS_FDS, SALES_ROWS_SHAKES, SALES_ROWS_ICECREAM, SALES_ROWS_ALACARTE, SALES_ROWS_COMBO, SALES_ROWS_BURGER_FOOTLONG, SALES_ROWS_VANILLA, SalesRowConfig, BURGER_SUPPLY_ITEMS } from '../constants';
import * as XLSX from 'xlsx';

// --- SHOP CONTEXT MANAGEMENT ---
type ShopId = 'meat' | 'burger';
let currentShopId: ShopId = 'meat';

export const setShopId = (id: string) => {
    if (id === 'meat' || id === 'burger') {
        currentShopId = id;
    }
};

export const getCurrentShopId = () => currentShopId;

// Helper to get keys based on shop
const getKeys = () => {
    if (currentShopId === 'meat') {
        return {
            STORAGE: 'market_inventory_data_v1',
            NOTES: 'market_inventory_notes_v1',
            CUSTOM: 'market_inventory_custom_items_v1',
            STATUS: 'market_inventory_status_v1',
            HIDDEN: 'market_inventory_hidden_items_v1'
        };
    } else {
        return {
            STORAGE: 'burger_inventory_data_v1',
            NOTES: 'burger_inventory_notes_v1',
            CUSTOM: 'burger_inventory_custom_items_v1',
            STATUS: 'burger_inventory_status_v1',
            HIDDEN: 'burger_inventory_hidden_items_v1'
        };
    }
};

export const getStoredInventory = (): InventoryItem[] => {
  try {
    const keys = getKeys();
    const data = localStorage.getItem(keys.STORAGE);
    let items: InventoryItem[] = [];
    
    if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
            items = parsed;
        }
    }

    const seenIds = new Set<string>();

    return items.map((item: any) => {
      let id = item.id;
      if (!id || typeof id !== 'string' || seenIds.has(id)) {
        id = uuidv4();
      }
      seenIds.add(id);
      
      const cat = item.category as CategoryType;
      const name = (item.itemName || '').toLowerCase();
      
      let finalUnit = item.unit;

      // Unit Inference Logic
      if (currentShopId === 'meat') {
          if (cat === 'LONGANISA') {
             if (name.includes('skinless')) finalUnit = 'pack';
             else finalUnit = 'kg'; 
          } else if (cat === 'FROZEN') {
             if (!finalUnit) finalUnit = 'pack';
          } else {
             if (!finalUnit) finalUnit = 'kg';
          }
      } else {
          // Burger shop defaults
          if (!finalUnit) finalUnit = 'pcs';
      }

      return {
        ...item,
        id,
        quantity: typeof item.quantity === 'number' && !isNaN(item.quantity) ? item.quantity : 0,
        beginning: typeof item.beginning === 'number' ? item.beginning : 0,
        delivery: typeof item.delivery === 'number' ? item.delivery : 0,
        unit: finalUnit,
        isEndingSet: item.isEndingSet // Load persistence flag
      };
    });
  } catch (error) {
    console.error('Failed to load inventory', error);
    return [];
  }
};

export const saveStoredInventory = (items: InventoryItem[]): void => {
  try {
    const keys = getKeys();
    localStorage.setItem(keys.STORAGE, JSON.stringify(items));
  } catch (error) {
    console.error('Failed to save inventory', error);
  }
};

// --- Status Storage ---

export const getStoredStatus = (): Record<string, DailyStatus> => {
  try {
    const keys = getKeys();
    const data = localStorage.getItem(keys.STATUS);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    return {};
  }
};

export const saveDailyStatus = (date: string, status: InventoryStatus): void => {
  try {
    const keys = getKeys();
    const current = getStoredStatus();
    current[date] = {
      date,
      status,
      lastUpdated: Date.now()
    };
    localStorage.setItem(keys.STATUS, JSON.stringify(current));
  } catch (error) {
    console.error('Failed to save status', error);
  }
};

export const getStatusForDate = (date: string): InventoryStatus => {
  const all = getStoredStatus();
  return all[date]?.status || 'ONGOING';
};

// --- Notes Storage ---

export const getStoredNotes = (): Record<string, string> => {
  try {
    const keys = getKeys();
    const data = localStorage.getItem(keys.NOTES);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Failed to load notes', error);
    return {};
  }
};

export const saveStoredNotes = (notes: Record<string, string>): void => {
  try {
    const keys = getKeys();
    localStorage.setItem(keys.NOTES, JSON.stringify(notes));
  } catch (error) {
    console.error('Failed to save notes', error);
  }
};

// --- Custom Items Storage ---

export const getCustomItems = (): Record<string, string[]> => {
  try {
    const keys = getKeys();
    const data = localStorage.getItem(keys.CUSTOM);
    return data ? JSON.parse(data) : {};
  } catch (error) {
    console.error('Failed to load custom items', error);
    return {};
  }
};

export const saveCustomItemToStorage = (category: string, itemName: string): void => {
  try {
    const keys = getKeys();
    const current = getCustomItems();
    const catList = current[category] || [];
    if (!catList.some(i => i.toLowerCase() === itemName.toLowerCase())) {
      catList.push(itemName);
      current[category] = catList;
      localStorage.setItem(keys.CUSTOM, JSON.stringify(current));
    }
  } catch (error) {
    console.error('Failed to save custom item', error);
  }
};

export const removeCustomItemFromStorage = (category: string, itemName: string): void => {
  try {
    const keys = getKeys();
    const current = getCustomItems();
    const catList = current[category] || [];
    const newList = catList.filter(i => i !== itemName);
    current[category] = newList;
    localStorage.setItem(keys.CUSTOM, JSON.stringify(current));
  } catch (error) {
    console.error('Failed to remove custom item', error);
  }
};

// --- Hidden Items Storage (For standard items deleted by user) ---

export const getHiddenItems = (): string[] => {
  try {
    const keys = getKeys();
    const data = localStorage.getItem(keys.HIDDEN);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    return [];
  }
};

export const addHiddenItem = (itemName: string): void => {
  try {
     const keys = getKeys();
     const current = getHiddenItems();
     if (!current.includes(itemName)) {
         current.push(itemName);
         localStorage.setItem(keys.HIDDEN, JSON.stringify(current));
     }
  } catch (error) { console.error(error); }
};

// --- EXCEL EXPORT LOGIC ---

export const exportToExcel = (items: InventoryItem[], dateStr: string, note?: string): void => {
  
  if (currentShopId === 'burger') {
      const data: any[][] = [];
      const MAX_ROWS = 250; 
      const MAX_COLS = 12; // A to L
      
      // Init Grid
      for(let i=0; i<MAX_ROWS; i++) {
          data[i] = new Array(MAX_COLS).fill('');
      }

      // --- HEADER ---
      data[0][0] = "GIAN'S BURGER & ICE CREAM HOUSE (FACUNDO)";
      data[0][6] = `DATE: ${dateStr}`;

      // --- LEFT COLUMN: SUPPLY ---
      const HEADERS = ['PARTICULAR', 'BEGINNING', 'DELIVERY', 'SOLD', 'ENDING'];
      HEADERS.forEach((h, i) => data[1][i] = h);

      let supplyRowIdx = 2;
      // Use BURGER_SUPPLY_ITEMS for correct order
      const supplyList = [...BURGER_SUPPLY_ITEMS];
      
      // Add custom non-sales items not in the list
      const renderedItems = new Set(supplyList.map(i => i.toLowerCase()));
      items.forEach(item => {
        if (item.category !== 'SALES' && !renderedItems.has(item.itemName.toLowerCase())) {
             supplyList.push(item.itemName);
             renderedItems.add(item.itemName.toLowerCase());
        }
      });

      supplyList.forEach(itemName => {
           // Find item regardless of category (excluding SALES)
           const item = items.find(i => i.category !== 'SALES' && i.itemName.toLowerCase() === itemName.toLowerCase());
           
           const beg = item?.beginning || 0;
           const del = item?.delivery || 0;
           const end = item?.quantity || 0;
           const sold = (beg + del) - end;

           data[supplyRowIdx][0] = itemName;
           data[supplyRowIdx][1] = beg === 0 ? '' : beg;
           data[supplyRowIdx][2] = del === 0 ? '' : del;
           data[supplyRowIdx][3] = sold === 0 ? '' : sold;
           data[supplyRowIdx][4] = end === 0 ? '' : end;
           supplyRowIdx++;
      });

      // --- BOTTOM LEFT: VANILLA SALES ---
      const vanillaStartRow = supplyRowIdx + 1;
      data[vanillaStartRow][0] = "SALES FOR VANILLA FLAVOR";
      data[vanillaStartRow+1][0] = "Item"; data[vanillaStartRow+1][1] = "Sm"; data[vanillaStartRow+1][2] = "Md"; data[vanillaStartRow+1][3] = "Lg"; data[vanillaStartRow+1][4] = "Total";
      
      let vRow = vanillaStartRow + 2;
      let vanillaTotal = 0;
      
      const getSalesQty = (name: string, size: string) => {
         const i = items.find(x => x.category === 'SALES' && x.itemName === `${name} - ${size}`);
         return i ? i.quantity : 0;
      };

      SALES_ROWS_VANILLA.forEach(row => {
          const s = getSalesQty(row.name, 'Small');
          const m = getSalesQty(row.name, 'Medium');
          const l = getSalesQty(row.name, 'Large');
          const rev = (s * (row.prices.small||0)) + (m * (row.prices.medium||0)) + (l * (row.prices.large||0));
          vanillaTotal += rev;

          data[vRow][0] = row.name;
          data[vRow][1] = s || '';
          data[vRow][2] = m || '';
          data[vRow][3] = l || '';
          data[vRow][4] = rev || '';
          vRow++;
      });
      data[vRow][3] = "TOTAL:";
      data[vRow][4] = vanillaTotal;


      // --- RIGHT COLUMN: SALES ---
      let salesRowIdx = 1;
      let grandTotalRevenue = 0;

      const renderSalesSection = (title: string, rows: SalesRowConfig[]) => {
          data[salesRowIdx][6] = title;
          salesRowIdx++;
          let sectionTotal = 0;

          rows.forEach(row => {
               // Check if it's Shake/Ice Cream to expand sizes
               if (['SHAKE', 'ICE CREAM', 'SPL SHAKE', 'PLAIN ICE CREAM', 'FRUIT SODA'].includes(row.name) || row.name.includes('NUGGETS') || row.name.includes('FRIES')) {
                   const sizes = [
                      {l:'Small', p: row.prices.small}, 
                      {l:'Medium', p: row.prices.medium}, 
                      {l:'Large', p: row.prices.large},
                      {l:'XL', p: row.prices.xl}
                    ].filter(x => x.p !== undefined);
                   
                   sizes.forEach(s => {
                       const qty = getSalesQty(row.name, s.l);
                       const rev = qty * (s.p || 0);
                       sectionTotal += rev;
                       data[salesRowIdx][6] = `${row.name} ${s.l} (P${s.p})`;
                       data[salesRowIdx][7] = qty || '';
                       data[salesRowIdx][8] = rev || '';
                       salesRowIdx++;
                   });
               } else {
                   // Standard Row
                   const qty = getSalesQty(row.name, 'Small');
                   const rev = qty * (row.prices.small || 0);
                   sectionTotal += rev;
                   data[salesRowIdx][6] = `${row.name} ${row.displayPrices}`;
                   data[salesRowIdx][7] = qty || '';
                   data[salesRowIdx][8] = rev || '';
                   salesRowIdx++;
               }
          });
          data[salesRowIdx][7] = "GRAND TOTAL";
          data[salesRowIdx][8] = sectionTotal;
          grandTotalRevenue += sectionTotal;
          salesRowIdx += 2; // Spacer
      };

      renderSalesSection("SALES FOR FD'S", SALES_ROWS_FDS);
      renderSalesSection("SALES FOR DRINKS, SHAKES AND ICE CREAM", [...SALES_ROWS_SHAKES, ...SALES_ROWS_ICECREAM, ...SALES_ROWS_ALACARTE]);
      renderSalesSection("COMBO MEAL", SALES_ROWS_COMBO);
      renderSalesSection("SALES FOR BURGER AND FOOTLONG", SALES_ROWS_BURGER_FOOTLONG);

      // --- DYNAMIC ADDONS ---
      const addons = items.filter(i => i.category === 'SALES' && i.itemName.startsWith('ADDON: '));
      if (addons.length > 0) {
          data[salesRowIdx][6] = "ADD-ONS";
          salesRowIdx++;
          let addonsTotal = 0;
          addons.forEach(item => {
               const price = item.beginning || 0;
               const qty = item.quantity || 0;
               const total = price * qty;
               const name = item.itemName.replace('ADDON: ', '');
               addonsTotal += total;
               data[salesRowIdx][6] = `${name} (P${price})`;
               data[salesRowIdx][7] = qty;
               data[salesRowIdx][8] = total;
               salesRowIdx++;
          });
          data[salesRowIdx][7] = "TOTAL"; data[salesRowIdx][8] = addonsTotal;
          grandTotalRevenue += addonsTotal;
          salesRowIdx += 2;
      }

      // --- DYNAMIC EXPENSES ---
      const expenses = items.filter(i => i.category === 'SALES' && i.itemName.startsWith('EXPENSE: '));
      let expensesTotal = 0;
      if (expenses.length > 0) {
          data[salesRowIdx][6] = "EXPENSES";
          salesRowIdx++;
          expenses.forEach(item => {
               const amount = item.quantity || 0; // Amount stored in quantity for expenses
               const name = item.itemName.replace('EXPENSE: ', '');
               expensesTotal += amount;
               data[salesRowIdx][6] = name;
               data[salesRowIdx][8] = amount;
               salesRowIdx++;
          });
           data[salesRowIdx][7] = "TOTAL"; data[salesRowIdx][8] = expensesTotal;
           salesRowIdx += 2;
      }

      // --- DYNAMIC CREDITS ---
      const credits = items.filter(i => i.category === 'SALES' && i.itemName.startsWith('CREDIT: '));
      let creditsTotal = 0;
      if (credits.length > 0) {
          data[salesRowIdx][6] = "CREDITS / UTANG";
          salesRowIdx++;
          credits.forEach(item => {
               const amount = item.quantity || 0; // Amount stored in quantity for credits
               const name = item.itemName.replace('CREDIT: ', '');
               creditsTotal += amount;
               data[salesRowIdx][6] = name;
               data[salesRowIdx][8] = amount;
               salesRowIdx++;
          });
           data[salesRowIdx][7] = "TOTAL"; data[salesRowIdx][8] = creditsTotal;
           salesRowIdx += 2;
      }

      // --- DYNAMIC ONLINE PAYMENT (Formerly GCASH) ---
      const online = items.filter(i => i.category === 'SALES' && i.itemName.startsWith('ONLINE: '));
      let onlineTotal = 0;
      if (online.length > 0) {
          data[salesRowIdx][6] = "ONLINE PAYMENT";
          salesRowIdx++;
          online.forEach(item => {
               const amount = item.quantity || 0;
               const name = item.itemName.replace('ONLINE: ', '');
               onlineTotal += amount;
               data[salesRowIdx][6] = name;
               data[salesRowIdx][8] = amount;
               salesRowIdx++;
          });
           data[salesRowIdx][7] = "TOTAL"; data[salesRowIdx][8] = onlineTotal;
           salesRowIdx += 2;
      }

      // --- BOTTOM RIGHT: TOTALS ---
      const finalGross = grandTotalRevenue + vanillaTotal;

      data[salesRowIdx][6] = "TOTAL GROSS SALES / EXPENSES";
      salesRowIdx++;
      data[salesRowIdx][6] = "TOTAL SALES + ADD ON"; data[salesRowIdx][8] = finalGross; salesRowIdx++;
      data[salesRowIdx][6] = "TOTAL EXPENSES"; data[salesRowIdx][8] = expensesTotal; salesRowIdx++;
      
      if (creditsTotal > 0) {
          data[salesRowIdx][6] = "TOTAL CREDITS"; data[salesRowIdx][8] = creditsTotal; salesRowIdx++;
      }
      if (onlineTotal > 0) {
          data[salesRowIdx][6] = "TOTAL ONLINE"; data[salesRowIdx][8] = onlineTotal; salesRowIdx++;
      }
      
      data[salesRowIdx][6] = "TOTAL REMITTANCE"; data[salesRowIdx][8] = finalGross - expensesTotal - creditsTotal - onlineTotal; salesRowIdx++;


      // CLEANUP & WRITE
      const finalData = data.slice(0, Math.max(supplyRowIdx, vRow, salesRowIdx) + 5); // Trim end

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(finalData);
      
      // Column Widths
      ws['!cols'] = [
        { wch: 25 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, { wch: 10 }, // Supply
        { wch: 2 }, // Spacer
        { wch: 35 }, { wch: 8 }, { wch: 12 } // Sales
      ];

      XLSX.utils.book_append_sheet(wb, ws, "Inventory");
      XLSX.writeFile(wb, `${currentShopId}_inventory_${dateStr}.xlsx`);

  } else {
      // --- MEAT SHOP LEGACY EXPORT (Preserved) ---
      const data: any[][] = [];
      data.push([`INVENTORY REPORT (MEAT SHOP) - ${dateStr}`]);
      data.push([]); 
      data.push(['PARTICULAR', 'KILO', '', 'PARTICULAR', 'KILO']); // Add Headers

      const getListForCategory = (category: CategoryType) => {
        const standardList = ITEM_LISTS[category] || [];
        const customList = getCustomItems()[category] || [];
        const inventoryItems = items.filter(i => i.category === category).map(i => i.itemName);
        return Array.from(new Set([...standardList, ...customList, ...inventoryItems])).sort();
      };

      const getQtyString = (category: CategoryType, itemName: string) => {
        const relevantItems = items.filter(i => i.category === category && i.itemName.toLowerCase() === itemName.toLowerCase());
        if (relevantItems.length > 0) {
          const totalQuantity = relevantItems.reduce((sum, item) => sum + item.quantity, 0);
          if (totalQuantity !== 0) {
             let unit = relevantItems[0].unit || 'kg';
             if (category === 'FROZEN') unit = 'pack';
             const isWholeUnit = unit.includes('pack') || unit.includes('pcs');
             const formattedQty = isWholeUnit ? totalQuantity.toFixed(0) : totalQuantity.toFixed(2);
             return `${formattedQty} ${unit}`;
          }
        }
        return '';
    };

      const leftRows: any[] = [];
      const rightRows: any[] = [];

      leftRows.push({ name: 'BABOY', qty: 'TIRA', isHeader: true });
      getListForCategory('BABOY').forEach(name => leftRows.push({ name, qty: getQtyString('BABOY', name) }));
      leftRows.push({ name: '', qty: '' });

      leftRows.push({ name: 'LONGANISA', qty: 'TIRA', isHeader: true });
      getListForCategory('LONGANISA').forEach(name => leftRows.push({ name, qty: getQtyString('LONGANISA', name) }));
      leftRows.push({ name: '', qty: '' });

      leftRows.push({ name: 'MANOK', qty: 'TIRA', isHeader: true });
      getListForCategory('MANOK').forEach(name => leftRows.push({ name, qty: getQtyString('MANOK', name) }));

      rightRows.push({ name: 'FROZEN', qty: 'TIRA', isHeader: true });
      getListForCategory('FROZEN').forEach(name => {
           if (name === 'Fillet') { rightRows.push({ name: '', qty: '' }); rightRows.push({ name: '', qty: '' }); }
           rightRows.push({ name, qty: getQtyString('FROZEN', name) });
      });

      const maxRows = Math.max(leftRows.length, rightRows.length);
      for(let i=0; i<maxRows; i++) {
          const left = leftRows[i] || { name: '', qty: '' };
          const right = rightRows[i] || { name: '', qty: '' };
          data.push([left.name, left.qty, '', right.name, right.qty]);
      }
      
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.aoa_to_sheet(data);
      ws['!cols'] = [{ wch: 26 }, { wch: 8 }, { wch: 2 }, { wch: 26 }, { wch: 8 }];
      XLSX.utils.book_append_sheet(wb, ws, "Inventory");
      XLSX.writeFile(wb, `${currentShopId}_inventory_${dateStr}.xlsx`);
  }
};

export const parseExcelImport = async (file: File, dateStr: string): Promise<InventoryItem[]> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const data = e.target?.result;
                if (!data) {
                    reject(new Error("Empty file"));
                    return;
                }
                const workbook = XLSX.read(data, { type: 'array' });
                const sheetName = workbook.SheetNames[0];
                const sheet = workbook.Sheets[sheetName];
                const rows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });
                
                const items: InventoryItem[] = [];
                const timestamp = Date.now();

                if (currentShopId === 'burger') {
                    // Burger Shop Import Logic
                    rows.forEach((row: any[]) => {
                        if (!row || row.length === 0) return;

                        // Supply Side (Column A)
                        const itemName = row[0];
                        if (typeof itemName === 'string' && itemName) {
                           for (const cat of BURGER_CATEGORIES) {
                               const list = ITEM_LISTS[cat] || [];
                               const custom = getCustomItems()[cat] || [];
                               if (list.includes(itemName) || custom.includes(itemName)) {
                                   const beg = typeof row[1] === 'number' ? row[1] : 0;
                                   const del = typeof row[2] === 'number' ? row[2] : 0;
                                   const end = typeof row[4] === 'number' ? row[4] : 0;
                                   
                                   items.push({
                                       id: uuidv4(),
                                       date: dateStr,
                                       category: cat as CategoryType,
                                       itemName: itemName,
                                       quantity: end,
                                       beginning: beg,
                                       delivery: del,
                                       unit: 'pcs',
                                       timestamp,
                                       isEndingSet: true // Mark as set since it came from a report
                                   });
                                   break;
                               }
                           }
                        }
                    });

                } else {
                    // Meat Shop Import Logic
                    const parseQty = (val: any): number => {
                        if (typeof val === 'number') return val;
                        if (typeof val === 'string') {
                            const match = val.match(/([\d\.]+)/);
                            if (match) return parseFloat(match[1]);
                        }
                        return 0;
                    };
                    
                    rows.forEach((row: any[]) => {
                        // Left Column
                        const name1 = row[0];
                        const qty1 = row[1];
                        if (typeof name1 === 'string' && name1 && name1 !== 'PARTICULAR' && !name1.includes('INVENTORY REPORT')) {
                            const q = parseQty(qty1);
                             for (const cat of MEAT_CATEGORIES) {
                               const list = ITEM_LISTS[cat] || [];
                               const custom = getCustomItems()[cat] || [];
                               if (list.includes(name1) || custom.includes(name1)) {
                                   items.push({
                                       id: uuidv4(),
                                       date: dateStr,
                                       category: cat as CategoryType,
                                       itemName: name1,
                                       quantity: q,
                                       unit: 'kg', // Default
                                       timestamp,
                                       isEndingSet: true
                                   });
                                   break;
                               }
                             }
                        }
                        
                         // Right Column
                        const name2 = row[3];
                        const qty2 = row[4];
                        if (typeof name2 === 'string' && name2) {
                             const q = parseQty(qty2);
                             for (const cat of MEAT_CATEGORIES) {
                               const list = ITEM_LISTS[cat] || [];
                               const custom = getCustomItems()[cat] || [];
                               if (list.includes(name2) || custom.includes(name2)) {
                                   items.push({
                                       id: uuidv4(),
                                       date: dateStr,
                                       category: cat as CategoryType,
                                       itemName: name2,
                                       quantity: q,
                                       unit: 'kg', // Default
                                       timestamp,
                                       isEndingSet: true
                                   });
                                   break;
                               }
                             }
                        }
                    });
                }
                
                resolve(items);
            } catch (err) {
                reject(err);
            }
        };
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
    });
};
