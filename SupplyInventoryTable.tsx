
import React, { useState, useEffect, useRef } from 'react';
import { InventoryItem, CategoryType } from '../types';
import { ITEM_LISTS, BURGER_SUPPLY_ITEMS, BURGER_CATEGORIES } from '../constants';
import { v4 as uuidv4 } from 'uuid';
import { Trash2, PlusCircle } from 'lucide-react';
import { saveCustomItemToStorage, removeCustomItemFromStorage, getCustomItems, getHiddenItems, addHiddenItem } from '../services/storageService';

interface SupplyInventoryTableProps {
  items: InventoryItem[];
  previousDayItems: InventoryItem[]; 
  dateStr: string;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem: (id: string) => void;
}

export const SupplyInventoryTable: React.FC<SupplyInventoryTableProps> = ({ items, previousDayItems, dateStr, onUpdateItem, onDeleteItem }) => {
  const [customSupplyItems, setCustomSupplyItems] = useState<string[]>([]);
  const [hiddenItems, setHiddenItems] = useState<string[]>([]);
  const [newItemName, setNewItemName] = useState('');
  
  // Swipe State
  const [swipedItemId, setSwipedItemId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Load items on mount
  useEffect(() => {
    loadLists();
  }, []);

  const loadLists = () => {
    // 1. Hidden Items
    const hidden = getHiddenItems();
    setHiddenItems(hidden);

    // 2. Custom Items
    const allCustom = getCustomItems();
    let mergedCustom: string[] = [];
    
    BURGER_CATEGORIES.forEach(cat => {
        if (allCustom[cat]) {
            mergedCustom = [...mergedCustom, ...allCustom[cat]];
        }
    });
    
    // Filter out standard items
    const uniqueCustom = Array.from(new Set(mergedCustom)).filter(
        name => !BURGER_SUPPLY_ITEMS.map(i => i.toLowerCase()).includes(name.toLowerCase())
    );
    
    setCustomSupplyItems(uniqueCustom);
  };
  
  const handleInputChange = (
    itemName: string, 
    field: 'beginning' | 'delivery' | 'quantity', 
    value: string,
    currentItem?: InventoryItem,
    autoBeginningValue: number = 0
  ) => {
    const numValue = parseFloat(value);
    
    // Find category for this item
    let category: CategoryType = 'BURGER';
    for (const cat of BURGER_CATEGORIES) {
        if (ITEM_LISTS[cat]?.includes(itemName)) {
            category = cat;
            break;
        }
    }
    // Check custom items
    if (category === 'BURGER') {
        const allCustom = getCustomItems();
        for (const cat of BURGER_CATEGORIES) {
            if (allCustom[cat]?.includes(itemName)) {
                category = cat;
                break;
            }
        }
    }

    const baseItem: InventoryItem = currentItem || {
      id: uuidv4(),
      date: dateStr,
      category,
      itemName,
      quantity: 0, 
      beginning: autoBeginningValue, 
      delivery: 0,
      unit: 'pcs',
      timestamp: Date.now()
    };

    // If updating quantity (Ending), mark it as set unless the input was cleared
    const isEndingSet = field === 'quantity' ? (value !== '') : baseItem.isEndingSet;

    const updatedItem = {
      ...baseItem,
      [field]: isNaN(numValue) ? 0 : numValue,
      isEndingSet,
      timestamp: Date.now()
    };

    onUpdateItem(updatedItem);
  };

  const getCategoryColor = (itemName: string) => {
     let cat = 'BURGER';
     for (const c of BURGER_CATEGORIES) {
         if (ITEM_LISTS[c]?.includes(itemName)) {
             cat = c;
             break;
         }
     }
     
     switch(cat) {
         case 'BURGER': return 'bg-orange-50';
         case 'BUNS': return 'bg-yellow-50';
         case 'FRIES': return 'bg-yellow-50';
         case 'DRINKS': return 'bg-blue-50';
         default: return 'bg-white';
     }
  };

  const handleAddItem = (e: React.FormEvent) => {
      e.preventDefault();
      if (!newItemName.trim()) return;
      
      const name = newItemName.trim();
      saveCustomItemToStorage('BURGER', name);
      loadLists();
      setNewItemName('');
  };

  const handleDelete = (itemName: string, currentItem?: InventoryItem) => {
      // 1. Delete data for today if it exists
      if (currentItem) {
          onDeleteItem(currentItem.id);
      }
      
      // 2. Hide/Remove the item from the list
      let wasCustom = false;
      const allCustom = getCustomItems();
      
      // Check if it exists in custom storage and remove it
      for (const cat of BURGER_CATEGORIES) {
         if (allCustom[cat]?.includes(itemName)) {
             removeCustomItemFromStorage(cat, itemName);
             wasCustom = true;
         }
      }

      if (wasCustom) {
          // If it was custom, just reload the lists
          loadLists();
      } else {
          // If it was standard, add to hidden items
          addHiddenItem(itemName);
          setHiddenItems(prev => [...prev, itemName]);
      }

      setSwipedItemId(null);
  };

  // --- TOUCH HANDLERS ---
  const handleTouchStart = (e: React.TouchEvent, itemName: string) => {
    touchStartX.current = e.targetTouches[0].clientX;
    touchStartY.current = e.targetTouches[0].clientY;
    
    if (swipedItemId && swipedItemId !== itemName) {
        setSwipedItemId(null);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent, itemName: string) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    
    const endX = e.changedTouches[0].clientX;
    const endY = e.changedTouches[0].clientY;
    
    const diffX = touchStartX.current - endX; // Positive = Swipe Left
    const diffY = Math.abs(touchStartY.current - endY);

    // If scrolling vertically, ignore swipe
    if (diffY > 30) {
        touchStartX.current = null;
        touchStartY.current = null;
        return;
    }

    // Threshold
    if (diffX > 50) {
        setSwipedItemId(itemName); 
    } else if (diffX < -50) {
        setSwipedItemId(null);
    }
    
    touchStartX.current = null;
    touchStartY.current = null;
  };

  // Filter Items
  const allSupplyItems = [...BURGER_SUPPLY_ITEMS, ...customSupplyItems]
    .filter(name => !hiddenItems.includes(name));

  return (
    <div className="flex flex-col h-full bg-white text-slate-900">
      {/* Table Header */}
      <div className="grid grid-cols-12 gap-1 bg-slate-800 text-white text-[10px] md:text-xs font-bold uppercase p-2 border-b border-slate-700 shrink-0 sticky top-0 z-20 shadow-md">
        <div className="col-span-4 flex items-center pl-2">Particular</div>
        <div className="col-span-2 text-center">Beginning</div>
        <div className="col-span-2 text-center">Delivery</div>
        <div className="col-span-2 text-center text-yellow-300">Sold</div>
        <div className="col-span-2 text-center">Ending</div>
      </div>

      {/* Scrollable Content */}
      <div className="overflow-y-auto flex-1 custom-scrollbar min-h-0 bg-slate-50">
        {allSupplyItems.map((itemName) => {
            const currentItem = items.find(i => 
                i.itemName.toLowerCase() === itemName.toLowerCase()
            );

            const prevItem = previousDayItems.find(i => 
                i.itemName.toLowerCase() === itemName.toLowerCase()
            );
            const autoBeginning = prevItem ? prevItem.quantity : 0;

            const beg = currentItem?.beginning ?? autoBeginning;
            const del = currentItem?.delivery ?? 0;
            const end = currentItem?.quantity ?? 0;
            
            // Only calculate/show sales if Ending has been explicitly set OR if ending is non-zero (for legacy data)
            const isEndingSet = currentItem?.isEndingSet;
            const hasExplicitEnding = isEndingSet === true;
            // Fallback: If no flag (legacy), but quantity > 0, assume it was set.
            const hasLegacyEnding = isEndingSet === undefined && end > 0;
            
            const shouldShowSold = currentItem && (hasExplicitEnding || hasLegacyEnding);

            const sold = shouldShowSold ? (beg + del) - end : null;
            const isNegative = sold !== null && sold < 0;
            const isSwiped = swipedItemId === itemName;

            return (
                <div key={itemName} className="relative overflow-hidden border-b border-slate-200 bg-slate-100 h-[3.25rem]">
                    
                    {/* Background Layer (Delete Button) */}
                    <div className="absolute inset-y-0 right-0 w-32 bg-red-500 flex items-center justify-center z-0">
                         <button 
                            onClick={(e) => {
                                e.stopPropagation();
                                handleDelete(itemName, currentItem);
                            }}
                            className="w-full h-full flex items-center justify-center text-white font-bold"
                        >
                            <Trash2 className="w-5 h-5 mr-1" /> DELETE
                        </button>
                    </div>

                    {/* Foreground Layer (Content) */}
                    <div 
                        onTouchStart={(e) => handleTouchStart(e, itemName)}
                        onTouchEnd={(e) => handleTouchEnd(e, itemName)}
                        className={`
                            relative z-10 grid grid-cols-12 gap-1 p-2 items-center text-xs md:text-sm h-full
                            transition-transform duration-200 ease-out group
                            ${getCategoryColor(itemName)} 
                            ${isSwiped ? '-translate-x-32' : 'translate-x-0'}
                        `}
                    >
                        {/* Item Name */}
                        <div className="col-span-4 font-bold text-slate-700 truncate pr-1 pl-2 uppercase relative flex items-center justify-between">
                            <span className="truncate">{itemName}</span>
                            
                            {/* Desktop Hover Delete */}
                            <button 
                                onClick={(e) => { e.stopPropagation(); handleDelete(itemName, currentItem); }}
                                className="hidden md:flex text-red-400 hover:text-red-600 p-1 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity bg-white/50 rounded-full"
                                title="Remove Item"
                            >
                                <Trash2 className="w-3 h-3" />
                            </button>
                        </div>

                        {/* Beginning Input */}
                        <div className="col-span-2">
                            <input 
                                type="number" 
                                className="w-full bg-white border border-slate-300 rounded px-1 py-1 text-center focus:ring-1 focus:ring-indigo-500 outline-none text-slate-800 font-medium shadow-sm"
                                placeholder="0"
                                value={beg === 0 ? '' : beg}
                                onChange={(e) => handleInputChange(itemName, 'beginning', e.target.value, currentItem, autoBeginning)}
                            />
                        </div>

                        {/* Delivery Input */}
                        <div className="col-span-2">
                            <input 
                                type="number" 
                                className="w-full bg-white border border-slate-300 rounded px-1 py-1 text-center focus:ring-1 focus:ring-indigo-500 outline-none text-slate-800 font-medium shadow-sm"
                                placeholder="0"
                                value={del === 0 ? '' : del}
                                onChange={(e) => handleInputChange(itemName, 'delivery', e.target.value, currentItem, autoBeginning)}
                            />
                        </div>

                        {/* Sold (Calculated) */}
                        <div className={`col-span-2 text-center font-black text-sm ${isNegative ? 'text-red-500' : 'text-slate-800'}`}>
                            {sold !== null ? sold : '-'}
                        </div>

                        {/* Ending Input */}
                        <div className="col-span-2">
                            <input 
                                type="number" 
                                className="w-full bg-white border border-slate-300 rounded px-1 py-1 text-center font-bold text-indigo-900 focus:ring-2 focus:ring-indigo-500 outline-none shadow-sm"
                                placeholder="0"
                                value={end === 0 && !hasExplicitEnding ? '' : end}
                                onChange={(e) => handleInputChange(itemName, 'quantity', e.target.value, currentItem, autoBeginning)}
                            />
                        </div>
                    </div>
                </div>
            );
        })}

        {/* Add New Item Row */}
        <div className="p-3 bg-white border-t border-slate-200">
            <form onSubmit={handleAddItem} className="flex gap-2">
                <input 
                    type="text" 
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="Add new supply item..."
                    style={{ backgroundColor: 'white', color: 'black' }}
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none placeholder:text-slate-400 font-bold"
                />
                <button 
                    type="submit"
                    disabled={!newItemName.trim()}
                    className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 shadow-sm"
                >
                    <PlusCircle className="w-4 h-4" /> Add
                </button>
            </form>
        </div>

        {/* Safe area at bottom for mobile scrolling */}
        <div className="h-24 md:h-10"></div>
      </div>
    </div>
  );
};
