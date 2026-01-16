
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Plus, Minus, Check, List, ChevronDown, PlusCircle, Settings2 } from 'lucide-react';
import { ITEM_LISTS, CATEGORY_COLORS } from '../constants';
import { CategoryType, InventoryItem } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { format } from 'date-fns';
import { getCustomItems, saveCustomItemToStorage, getCurrentShopId } from '../services/storageService';
import { ManageItemsModal } from './ManageItemsModal';

interface InventoryFormProps {
  selectedDate: Date;
  onAddItem: (item: InventoryItem) => void;
  customItemsVersion?: number;
  activeCategories: CategoryType[];
}

const COMMON_UNITS = ['kg', 'pcs', 'pack', 'grams', 'lbs', 'box', 'tray'];

export const InventoryForm: React.FC<InventoryFormProps> = ({ selectedDate, onAddItem, customItemsVersion = 0, activeCategories }) => {
  const [category, setCategory] = useState<CategoryType>(activeCategories[0]);
  const [itemName, setItemName] = useState<string>('');
  const [quantityStr, setQuantityStr] = useState<string>('');
  const [unit, setUnit] = useState<string>('kg');
  const [isCustomItem, setIsCustomItem] = useState(false);
  const [showUnitDropdown, setShowUnitDropdown] = useState(false);
  const [customItems, setCustomItems] = useState<Record<string, string[]>>({});
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  
  const unitWrapperRef = useRef<HTMLDivElement>(null);
  const currentShopId = getCurrentShopId();

  const loadCustomItems = () => {
    setCustomItems(getCustomItems());
  };

  useEffect(() => {
    loadCustomItems();
  }, [customItemsVersion]);
  
  // Reset category if not in active list (e.g., switched shop)
  useEffect(() => {
      if (!activeCategories.includes(category)) {
          setCategory(activeCategories[0]);
      }
  }, [activeCategories]);

  const availableItems = useMemo(() => {
    const standard = ITEM_LISTS[category] || [];
    const custom = customItems[category] || [];
    return Array.from(new Set([...standard, ...custom]));
  }, [category, customItems]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (unitWrapperRef.current && !unitWrapperRef.current.contains(event.target as Node)) {
        setShowUnitDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isCustomItem) {
      if (availableItems.length > 0) {
        if (!itemName || !availableItems.includes(itemName)) {
             setItemName(availableItems[0]);
        }
      } else {
        setItemName('');
      }
    } else {
      if (!itemName) setItemName('');
    }

    // --- ENHANCED UNIT LOGIC ---
    const lowerName = (itemName || '').toLowerCase();
    
    if (currentShopId === 'meat') {
        if (category === 'FROZEN') {
            setUnit('pack');
        } else if (category === 'LONGANISA') {
            if (lowerName.includes('skinless')) {
                setUnit('pack');
            } else {
                setUnit('kg');
            }
        } else {
            setUnit('kg');
        }
    } else {
        // Burger Shop Defaults
        setUnit('pcs'); 
    }
  }, [category, isCustomItem, availableItems, itemName, currentShopId]);

  const isWeightCategory = currentShopId === 'meat' && category !== 'FROZEN';

  const handleIncrement = () => {
    const current = parseFloat(quantityStr) || 0;
    setQuantityStr((current + 1).toString());
  };

  const handleDecrement = () => {
    const current = parseFloat(quantityStr) || 0;
    setQuantityStr((current - 1).toString());
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qtyValue = parseFloat(quantityStr);
    
    if (isNaN(qtyValue) || qtyValue === 0 || !itemName.trim() || !unit.trim()) return;

    const finalItemName = itemName.trim();

    const newItem: InventoryItem = {
      id: uuidv4(),
      date: format(selectedDate, 'yyyy-MM-dd'),
      category,
      itemName: finalItemName,
      quantity: qtyValue,
      unit: unit.trim(),
      timestamp: Date.now(),
    };

    onAddItem(newItem);
    
    if (isCustomItem) {
        saveCustomItemToStorage(category, finalItemName);
        loadCustomItems();
        setItemName('');
    }

    setQuantityStr('');
  };

  const handleSelectUnit = (u: string) => {
    setUnit(u);
    setShowUnitDropdown(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-100 p-4 mb-6">
      <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
        <Plus className="w-5 h-5 mr-2 text-indigo-600" />
        Add Inventory
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {activeCategories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`py-2 px-2 rounded-md text-[10px] md:text-xs font-bold transition-all ${
                category === cat 
                  ? CATEGORY_COLORS[cat] + ' ring-2 ring-offset-1 ring-slate-300 shadow-sm scale-[1.02]' 
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div>
          <div className="flex justify-between items-end mb-1.5">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide">
              {isCustomItem ? 'Type New Item Name' : 'Select Item'}
            </label>
            <div className="flex gap-2">
                {!isCustomItem && (
                    <button
                        type="button"
                        onClick={() => setIsManageModalOpen(true)}
                        className="text-xs flex items-center font-bold px-2 py-1 rounded transition-colors bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700"
                        title="Manage Custom Items"
                    >
                        <Settings2 className="w-3 h-3 mr-1" /> List
                    </button>
                )}
                <button 
                  type="button"
                  onClick={() => setIsCustomItem(!isCustomItem)}
                  className={`text-xs flex items-center font-bold px-2 py-1 rounded transition-colors ${
                    isCustomItem 
                      ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      : 'bg-indigo-50 text-indigo-600 hover:text-indigo-800'
                  }`}
                >
                  {isCustomItem ? (
                    <>
                      <List className="w-3 h-3 mr-1" /> Select Existing
                    </>
                  ) : (
                    <>
                      <PlusCircle className="w-3 h-3 mr-1" /> Add New Item
                    </>
                  )}
                </button>
            </div>
          </div>
          
          {isCustomItem ? (
             <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder={`New ${category} item...`}
              className="w-full p-3 bg-white border border-slate-300 rounded-lg text-lg font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none placeholder:font-normal"
              autoFocus
            />
          ) : (
            <div className="relative">
              <select
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="w-full p-3 pr-10 bg-slate-50 border border-slate-300 rounded-lg text-lg font-medium text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none appearance-none truncate"
              >
                {availableItems.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-slate-500">
                <ChevronDown className="w-5 h-5" />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <div className="flex-1 min-w-0">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Quantity
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleDecrement}
                className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-lg bg-slate-100 text-slate-600 active:bg-slate-200 active:scale-95 transition-all border border-slate-200"
              >
                <Minus className="w-5 h-5" />
              </button>
              
              <input
                type="number"
                step={isWeightCategory ? "0.01" : "1"}
                value={quantityStr}
                onChange={(e) => setQuantityStr(e.target.value)}
                placeholder="0"
                className="flex-1 w-full h-10 text-center text-xl font-bold text-slate-800 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
              />

              <button
                type="button"
                onClick={handleIncrement}
                className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-lg bg-slate-100 text-slate-600 active:bg-slate-200 active:scale-95 transition-all border border-slate-200"
              >
                <Plus className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="w-24 flex-shrink-0" ref={unitWrapperRef}>
             <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Unit
            </label>
            <div className="relative">
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                onFocus={() => setShowUnitDropdown(true)}
                className="w-full h-10 px-2 text-center font-bold text-slate-700 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="Unit"
              />
              <button 
                type="button"
                onClick={() => setShowUnitDropdown(!showUnitDropdown)}
                className="absolute right-0 top-0 bottom-0 px-1 flex items-center justify-center text-slate-400 hover:text-slate-600"
              >
                <ChevronDown className="w-3 h-3" />
              </button>

              {showUnitDropdown && (
                <div className="absolute top-full right-0 mt-1 w-32 bg-white border border-slate-200 rounded-lg shadow-xl z-50 max-h-48 overflow-y-auto">
                  {COMMON_UNITS.map(u => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => handleSelectUnit(u)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 text-slate-700 font-medium border-b border-slate-50 last:border-0"
                    >
                      {u}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={!quantityStr || parseFloat(quantityStr) === 0 || !itemName}
          className={`w-full py-4 rounded-xl flex items-center justify-center text-lg font-bold text-white shadow-md transition-all active:scale-[0.98] ${
            quantityStr && parseFloat(quantityStr) !== 0 && itemName
              ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200' 
              : 'bg-slate-300 cursor-not-allowed'
          }`}
        >
          <Check className="w-6 h-6 mr-2" />
          {isCustomItem ? 'ADD NEW ITEM' : 'ADD TO LIST'}
        </button>
      </form>

      <ManageItemsModal 
        isOpen={isManageModalOpen}
        onClose={() => setIsManageModalOpen(false)}
        category={category}
        onUpdate={loadCustomItems}
      />
    </div>
  );
};
