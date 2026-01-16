
import React, { useState, useEffect, useMemo } from 'react';
import { InventoryItem } from '../types';
import { SALES_ROWS_VANILLA, SALES_ROWS_ALACARTE, SALES_ROWS_FDS, SALES_ROWS_COMBO, SALES_ROWS_BURGER_FOOTLONG, SALES_ROWS_SHAKES, SALES_ROWS_ICECREAM, SalesRowConfig } from '../constants';
import { v4 as uuidv4 } from 'uuid';
import { Plus, Trash2, Tag, Coins, User, List, PlusCircle, Check, ChevronDown, Minus, CreditCard } from 'lucide-react';
import { getCustomItems, saveCustomItemToStorage } from '../services/storageService';

// --- CONFIGURATION ---
const DEFAULT_ADDONS: Record<string, number> = {
    'Coleslaw': 5,
    'Egg': 15,
    'Cheese': 5,
    'Patties': 10,
    'Ham': 10
};

const DEFAULT_EXPENSES = [
    'Egg',
    'Cabbage',
    'Dishwashing',
    'Zonrox',
    'Powder soap',
    'Fries flavoring',
    'MANGO',
    'ICE',
    'WATER',
    'PLASTIC'
];

const DEFAULT_ONLINE_PAYMENTS = [
    'GCASH'
];

interface SalesEntryTableProps {
  items: InventoryItem[];
  dateStr: string;
  onUpdateItem: (item: InventoryItem) => void;
  onDeleteItem?: (id: string) => void;
}

interface SectionManagerProps {
    title: string;
    type: 'ADDON' | 'EXPENSE' | 'CREDIT' | 'ONLINE';
    data: InventoryItem[];
    total: number;
    icon: React.ReactNode;
    dateStr: string;
    onUpdateItem: (item: InventoryItem) => void;
    onDeleteItem?: (id: string) => void;
}

const SectionManager: React.FC<SectionManagerProps> = ({ 
    title, 
    type, 
    data, 
    total, 
    icon,
    dateStr,
    onUpdateItem,
    onDeleteItem
}) => {
    // Form State
    const [isCustomEntry, setIsCustomEntry] = useState(false);
    const [itemName, setItemName] = useState('');
    const [price, setPrice] = useState(''); // Price (Addon) or Amount (Expense/Credit/Online)
    const [qty, setQty] = useState('1');    // Qty (Addon only)
    
    // Suggestion State
    const [availableOptions, setAvailableOptions] = useState<string[]>([]);
    
    const prefix = type === 'ADDON' ? 'ADDON: ' : type === 'EXPENSE' ? 'EXPENSE: ' : type === 'CREDIT' ? 'CREDIT: ' : 'ONLINE: ';
    // Map internal type to storage key categories
    const storageCategory = type === 'ADDON' ? 'SALES_ADDON' : type === 'EXPENSE' ? 'SALES_EXPENSE' : type === 'CREDIT' ? 'SALES_CREDIT' : 'SALES_ONLINE';

    // Load custom items from storage and merge with defaults
    const loadOptions = () => {
        const allCustom = getCustomItems();
        const storedList = allCustom[storageCategory] || [];
        
        let defaults: string[] = [];
        if (type === 'ADDON') {
            defaults = Object.keys(DEFAULT_ADDONS);
        } else if (type === 'EXPENSE') {
            defaults = DEFAULT_EXPENSES;
        } else if (type === 'ONLINE') {
            defaults = DEFAULT_ONLINE_PAYMENTS;
        }

        // Merge defaults with stored custom items, removing duplicates
        let mergedList = Array.from(new Set([...defaults, ...storedList]));
        
        // CLEANUP: Explicitly remove legacy GCASH entries from ADDON list if they exist in storage
        if (type === 'ADDON') {
            mergedList = mergedList.filter(name => {
                const upper = name.toUpperCase();
                return !upper.includes('GCASH') && !upper.includes('G-CASH');
            });
        }

        // Sort alphabetically
        const sortedList = mergedList.sort((a, b) => a.localeCompare(b));
        setAvailableOptions(sortedList);
        
        // Auto-select first option if available and not in custom mode
        if (!isCustomEntry && sortedList.length > 0 && !itemName) {
            handleItemSelection(sortedList[0]);
        }
    };

    // Reload options when type, mode, or DATE changes (to ensure persistence across dates)
    useEffect(() => {
        loadOptions();
    }, [type, isCustomEntry, dateStr]);

    // Handle Item Selection (Auto-set price for defaults)
    const handleItemSelection = (name: string) => {
        setItemName(name);
        if (type === 'ADDON' && DEFAULT_ADDONS[name] !== undefined) {
            setPrice(DEFAULT_ADDONS[name].toString());
        } else if (type === 'ADDON' && !isCustomEntry) {
             // Reset price if switching to a non-default item in list mode
             setPrice('');
        }
    };

    const isDefaultAddon = type === 'ADDON' && !isCustomEntry && DEFAULT_ADDONS[itemName] !== undefined;

    const handleAdd = (e: React.FormEvent) => {
        e.preventDefault();
        if (!itemName) return;

        const val1 = parseFloat(price) || 0; 
        const val2 = parseFloat(qty) || 0;
        const id = uuidv4();
        
        let finalBeg = 0;
        let finalQty = 0;

        if (type === 'ADDON') {
             // Add-on: beginning = Price, quantity = Qty
             finalBeg = val1; 
             finalQty = val2;
        } else {
             // Expense/Credit/Online: beginning = 1 (multiplier), quantity = Amount
             finalBeg = 1;
             finalQty = val1;
        }
        
        const newItem: InventoryItem = {
            id,
            date: dateStr,
            category: 'SALES',
            itemName: prefix + itemName.trim(),
            quantity: finalQty, 
            beginning: finalBeg, 
            unit: 'dynamic',
            timestamp: Date.now()
        };
        
        onUpdateItem(newItem);

        // Save to custom list if it's a new custom entry
        if (isCustomEntry) {
            saveCustomItemToStorage(storageCategory, itemName.trim());
            
            // Reload options immediately
            const allCustom = getCustomItems();
            const storedList = allCustom[storageCategory] || [];
            let defaults: string[] = [];
            if (type === 'ADDON') defaults = Object.keys(DEFAULT_ADDONS);
            else if (type === 'EXPENSE') defaults = DEFAULT_EXPENSES;
            else if (type === 'ONLINE') defaults = DEFAULT_ONLINE_PAYMENTS;
            
            let mergedList = Array.from(new Set([...defaults, ...storedList, itemName.trim()]));
            
            // CLEANUP for reload as well
            if (type === 'ADDON') {
                mergedList = mergedList.filter(name => {
                    const upper = name.toUpperCase();
                    return !upper.includes('GCASH') && !upper.includes('G-CASH');
                });
            }

            const sortedList = mergedList.sort((a, b) => a.localeCompare(b));
            setAvailableOptions(sortedList);
            
            setItemName('');
        }

        // Reset fields
        if (type !== 'ADDON' || isCustomEntry) {
            setPrice(''); 
        }

        if (!isDefaultAddon) {
             setPrice('');
        }
        setQty('1');
    };

    const handleDelete = (id: string) => {
        if (onDeleteItem) onDeleteItem(id);
    };

    // Styling configuration
    const isAddon = type === 'ADDON';
    const isCredit = type === 'CREDIT';
    const isExpense = type === 'EXPENSE';
    const isOnline = type === 'ONLINE';
    
    let headerColor = 'bg-emerald-600';
    let headerText = 'text-white';
    let formBg = 'bg-emerald-50';
    let buttonColor = 'bg-emerald-600 hover:bg-emerald-700';

    if (isExpense) {
        headerColor = 'bg-rose-600';
        formBg = 'bg-rose-50';
        buttonColor = 'bg-rose-600 hover:bg-rose-700';
    } else if (isCredit) {
        headerColor = 'bg-amber-600';
        formBg = 'bg-amber-50';
        buttonColor = 'bg-amber-600 hover:bg-amber-700';
    } else if (isOnline) {
        headerColor = 'bg-blue-600';
        formBg = 'bg-blue-50';
        buttonColor = 'bg-blue-600 hover:bg-blue-700';
    }

    return (
      <div className="mb-6 last:mb-0 shadow-sm rounded-lg overflow-hidden border border-slate-200">
           {/* Header */}
           <div className={`${headerColor} ${headerText} p-3 font-bold text-sm text-center uppercase tracking-wide flex items-center justify-center gap-2`}>
              {icon} {title}
           </div>
           
           {/* List of Added Items */}
           <div className="bg-white">
               {data.length > 0 ? (
                   <table className="w-full text-sm text-left border-collapse table-fixed">
                      <thead className="bg-slate-50 text-slate-700 font-bold border-b border-slate-200 text-xs uppercase">
                          <tr>
                              <th className="p-3 w-[45%]">Name</th>
                              {isAddon ? (
                                  <>
                                      <th className="p-3 w-[20%] text-center">Price</th>
                                      <th className="p-3 w-[15%] text-center">Qty</th>
                                  </>
                              ) : (
                                  <th className="p-3 w-[35%] text-center">Amount</th>
                              )}
                              <th className="p-3 w-[20%] text-right">Total</th>
                              <th className="p-3 w-[10%]"></th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                          {data.map(item => {
                              const p = item.beginning || 0;
                              const q = item.quantity || 0;
                              const rowTotal = isAddon ? (p * q) : q;
                              const displayName = item.itemName.replace(prefix, '');

                              return (
                                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                      <td className="p-3 font-bold text-slate-800 truncate">{displayName}</td>
                                      {isAddon ? (
                                          <>
                                              <td className="p-3 text-center text-slate-600">₱{p}</td>
                                              <td className="p-3 text-center font-bold bg-slate-50">{q}</td>
                                          </>
                                      ) : (
                                          <td className="p-3 text-center text-slate-600">₱{q}</td>
                                      )}
                                      <td className="p-3 text-right font-bold text-slate-700">₱{rowTotal.toLocaleString()}</td>
                                      <td className="p-3 text-center">
                                          <button onClick={() => handleDelete(item.id)} className="text-red-400 hover:text-red-600 transition-colors p-1 rounded hover:bg-red-50">
                                              <Trash2 className="w-4 h-4" />
                                          </button>
                                      </td>
                                  </tr>
                              );
                          })}
                      </tbody>
                      <tfoot className="bg-slate-100 font-bold border-t border-slate-200">
                          <tr>
                              <td colSpan={isAddon ? 3 : 2} className="p-3 text-right uppercase text-xs text-slate-500">Subtotal:</td>
                              <td className="p-3 text-right text-slate-900 text-base font-black">₱{total.toLocaleString()}</td>
                              <td></td>
                          </tr>
                      </tfoot>
                   </table>
               ) : (
                   <div className="p-4 text-center text-slate-400 text-sm italic bg-slate-50/50">
                       No items added yet.
                   </div>
               )}
           </div>

           {/* Add Item Form (Meat Shop Structure) */}
           <div className={`p-4 ${formBg} border-t border-slate-200`}>
               <div className="flex justify-between items-end mb-2">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {isCustomEntry ? 'Enter New Item Name' : 'Select Item'}
                    </label>
                    <button 
                        type="button"
                        onClick={() => { 
                            setIsCustomEntry(!isCustomEntry); 
                            setItemName('');
                            setPrice('');
                        }}
                        className="text-xs flex items-center font-bold text-indigo-600 hover:text-indigo-800 transition-colors bg-white px-2 py-1 rounded shadow-sm border border-indigo-100"
                    >
                        {isCustomEntry ? (
                            <><List className="w-3 h-3 mr-1" /> Select Existing</>
                        ) : (
                            <><PlusCircle className="w-3 h-3 mr-1" /> Add New</>
                        )}
                    </button>
               </div>

               <form onSubmit={handleAdd} className="space-y-3">
                    {/* Name Input/Select */}
                    {isCustomEntry ? (
                        <input
                            type="text"
                            value={itemName}
                            onChange={(e) => setItemName(e.target.value)}
                            placeholder={isCredit ? "Borrower Name..." : isOnline ? "Method / Payer..." : "Item Name..."}
                            className="w-full p-3 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none"
                            autoFocus
                        />
                    ) : (
                        <div className="relative">
                            <select
                                value={itemName}
                                onChange={(e) => handleItemSelection(e.target.value)}
                                className="w-full p-3 pr-10 bg-white border border-slate-300 rounded-lg text-sm font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none appearance-none"
                            >
                                <option value="" disabled>-- Select --</option>
                                {availableOptions.map(opt => (
                                    <option key={opt} value={opt}>
                                        {opt} 
                                        {type === 'ADDON' && DEFAULT_ADDONS[opt] ? ` (₱${DEFAULT_ADDONS[opt]})` : ''}
                                    </option>
                                ))}
                            </select>
                            <div className="absolute inset-y-0 right-0 flex items-center px-3 pointer-events-none text-slate-500">
                                <ChevronDown className="w-4 h-4" />
                            </div>
                        </div>
                    )}

                    {/* Number Inputs */}
                    <div className="flex gap-2">
                        {/* Price Input - Hide if using Default Addon */}
                        {!isDefaultAddon && (
                            <div className="flex-1">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                    {isAddon ? 'Price' : 'Amount'}
                                </label>
                                <input
                                    type="number"
                                    step="any"
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                    placeholder="0.00"
                                    className="w-full p-3 bg-white border border-slate-300 rounded-lg text-center font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 outline-none"
                                />
                            </div>
                        )}
                        
                        {/* If it IS a default addon, show a read-only badge */}
                        {isDefaultAddon && (
                             <div className="flex items-center justify-center px-4 bg-slate-100 border border-slate-200 rounded-lg">
                                 <span className="text-sm font-bold text-slate-600">
                                     @{price}
                                 </span>
                             </div>
                        )}
                        
                        {isAddon && (
                            <div className="flex-1">
                                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                    Quantity
                                </label>
                                <div className="flex items-center">
                                    <button type="button" onClick={() => setQty((parseFloat(qty) - 1).toString())} className="p-3 bg-slate-200 rounded-l-lg hover:bg-slate-300"><Minus className="w-4 h-4"/></button>
                                    <input
                                        type="number"
                                        value={qty}
                                        onChange={(e) => setQty(e.target.value)}
                                        className="w-full p-3 bg-white border-y border-slate-300 text-center font-bold text-slate-800 outline-none"
                                    />
                                    <button type="button" onClick={() => setQty((parseFloat(qty) + 1).toString())} className="p-3 bg-slate-200 rounded-r-lg hover:bg-slate-300"><Plus className="w-4 h-4"/></button>
                                </div>
                            </div>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={!itemName || !price}
                        className={`w-full py-3 rounded-lg flex items-center justify-center text-sm font-bold text-white shadow-md transition-all active:scale-[0.98] ${!itemName || !price ? 'bg-slate-400 cursor-not-allowed' : buttonColor}`}
                    >
                        <Check className="w-5 h-5 mr-2" />
                        ADD TO LIST
                    </button>
               </form>
           </div>
      </div>
    );
};

export const SalesEntryTable: React.FC<SalesEntryTableProps> = ({ items, dateStr, onUpdateItem, onDeleteItem }) => {

  const handleInputChange = (
    baseName: string, 
    size: 'Small' | 'Medium' | 'Large' | 'XL', 
    value: string
  ) => {
    const numValue = parseFloat(value);
    const itemName = `${baseName} - ${size}`; // Unique key
    
    // Find existing item
    const currentItem = items.find(i => 
        i.category === 'SALES' && 
        i.itemName === itemName
    );

    const newItem: InventoryItem = currentItem ? {
        ...currentItem,
        quantity: isNaN(numValue) ? 0 : numValue,
        timestamp: Date.now()
    } : {
        id: uuidv4(),
        date: dateStr,
        category: 'SALES',
        itemName: itemName,
        quantity: isNaN(numValue) ? 0 : numValue,
        unit: 'count',
        timestamp: Date.now()
    };

    onUpdateItem(newItem);
  };

  const getQty = (baseName: string, size: string) => {
      const itemName = `${baseName} - ${size}`;
      const item = items.find(i => i.category === 'SALES' && i.itemName === itemName);
      return item ? item.quantity : 0;
  };

  const getDisplayValue = (baseName: string, size: string) => {
      const qty = getQty(baseName, size);
      return qty > 0 ? qty : '';
  };

  const calculateRowTotal = (row: SalesRowConfig) => {
    const sQty = getQty(row.name, 'Small');
    const mQty = getQty(row.name, 'Medium');
    const lQty = getQty(row.name, 'Large');
    const xlQty = getQty(row.name, 'XL');

    const sPrice = row.prices.small || 0;
    const mPrice = row.prices.medium || 0;
    const lPrice = row.prices.large || 0;
    const xlPrice = row.prices.xl || 0;

    return (sQty * sPrice) + (mQty * mPrice) + (lQty * lPrice) + (xlQty * xlPrice);
  };

  // Calculate Section Totals
  const calculateSectionTotal = (rows: SalesRowConfig[]) => {
      return rows.reduce((sum, row) => sum + calculateRowTotal(row), 0);
  };

  // --- DYNAMIC SECTIONS LOGIC ---

  const getDynamicItems = (prefix: string) => {
      return items.filter(i => i.category === 'SALES' && i.itemName.startsWith(prefix));
  };

  const addons = getDynamicItems('ADDON: ');
  const expenses = getDynamicItems('EXPENSE: ');
  const credits = getDynamicItems('CREDIT: ');
  const onlineItems = getDynamicItems('ONLINE: ');

  // Calculate Dynamic Totals
  const calculateDynamicTotal = (items: InventoryItem[]) => {
      return items.reduce((sum, item) => {
          const price = item.beginning || 0; 
          const qty = item.quantity || 0;
          return sum + (price * qty);
      }, 0);
  };

  const addonsTotal = calculateDynamicTotal(addons);
  const expensesTotal = calculateDynamicTotal(expenses);
  const creditsTotal = calculateDynamicTotal(credits);
  const onlineTotal = calculateDynamicTotal(onlineItems);

  const vanillaTotal = calculateSectionTotal(SALES_ROWS_VANILLA);
  const alacarteTotal = calculateSectionTotal(SALES_ROWS_ALACARTE);
  const fdsTotal = calculateSectionTotal(SALES_ROWS_FDS);
  const comboTotal = calculateSectionTotal(SALES_ROWS_COMBO);
  const burgerFootlongTotal = calculateSectionTotal(SALES_ROWS_BURGER_FOOTLONG);
  const shakesTotal = calculateSectionTotal(SALES_ROWS_SHAKES);
  const iceCreamTotal = calculateSectionTotal(SALES_ROWS_ICECREAM);

  const globalGrandTotal = vanillaTotal + alacarteTotal + fdsTotal + comboTotal + burgerFootlongTotal + shakesTotal + iceCreamTotal + addonsTotal;
  // Remittance = Sales - Expenses - Credits - Online Payment
  const remittance = globalGrandTotal - expensesTotal - creditsTotal - onlineTotal;


  const renderTable = (
      title: string, 
      rows: SalesRowConfig[], 
      showXL: boolean, 
      isSimple: boolean = false,
      subtitles?: { s?: string, m?: string, l?: string, xl?: string },
      footerLabel?: string,
      sectionTotalValue?: number
    ) => {
    
    const sectionTotal = sectionTotalValue ?? calculateSectionTotal(rows);
    
    const totalWidthClass = 'w-[18%]';
    let itemWidthClass = 'w-[40%]';
    let sizeWidthClass = 'w-[14%]';

    if (showXL) {
        itemWidthClass = 'w-[30%]';
        sizeWidthClass = 'w-[13%]';
    }
    
    if (isSimple) {
        itemWidthClass = 'w-[50%]';
    }

    return (
    <div className="mb-6 last:mb-0">
         <div className="bg-emerald-600 text-white p-3 font-bold text-sm text-center uppercase tracking-wide rounded-t-lg shadow-sm">
            {title}
         </div>
         <div className="border border-slate-200 border-t-0 rounded-b-lg overflow-hidden shadow-sm">
             <table className="w-full text-sm text-left border-collapse table-fixed">
                <thead className="bg-emerald-50 text-emerald-900 font-bold border-b border-emerald-200">
                    <tr>
                        <th className={`p-2 ${itemWidthClass} truncate align-bottom`}>Item</th>
                        {isSimple ? (
                            <th className="p-2 text-center w-[32%] align-bottom">Qty</th>
                        ) : (
                            <>
                                <th className={`p-1 text-center ${sizeWidthClass} align-top`}>
                                    <div>S</div>
                                    {subtitles?.s && <div className="text-[10px] font-extrabold text-emerald-700 leading-none mt-1">{subtitles.s}</div>}
                                </th>
                                <th className={`p-1 text-center ${sizeWidthClass} align-top`}>
                                    <div>M</div>
                                    {subtitles?.m && <div className="text-[10px] font-extrabold text-emerald-700 leading-none mt-1">{subtitles.m}</div>}
                                </th>
                                <th className={`p-1 text-center ${sizeWidthClass} align-top`}>
                                    <div>L</div>
                                    {subtitles?.l && <div className="text-[10px] font-extrabold text-emerald-700 leading-none mt-1">{subtitles.l}</div>}
                                </th>
                                {showXL && <th className={`p-1 text-center ${sizeWidthClass} align-top`}>
                                    <div>XL</div>
                                    {subtitles?.xl && <div className="text-[10px] font-extrabold text-emerald-700 leading-none mt-1">{subtitles.xl}</div>}
                                </th>}
                            </>
                        )}
                        <th className={`p-2 text-center ${totalWidthClass} align-bottom`}>Total ₱</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                    {rows.map((row) => {
                        const rowRevenue = calculateRowTotal(row);
                        return (
                            <tr key={row.name} className="hover:bg-slate-50 transition-colors">
                                <td className="p-2 align-middle">
                                    <div className="font-bold text-slate-800 text-xs md:text-sm leading-tight">
                                        {row.name}
                                        {row.displayPrices && <div className="font-normal text-slate-500 text-[10px] mt-0.5">{row.displayPrices}</div>}
                                    </div>
                                </td>
                                {isSimple ? (
                                    <td className="p-1 align-middle">
                                        <input 
                                            type="number"
                                            placeholder="-"
                                            className="w-full h-10 bg-white border border-slate-200 rounded-md text-center font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none p-0 text-base"
                                            value={getDisplayValue(row.name, 'Small')}
                                            onChange={(e) => handleInputChange(row.name, 'Small', e.target.value)}
                                        />
                                    </td>
                                ) : (
                                    <>
                                        <td className="p-1 align-middle">
                                            {row.hasSmall !== false && (
                                                <input 
                                                    type="number"
                                                    placeholder="-"
                                                    className="w-full h-10 bg-white border border-slate-200 rounded-md text-center font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none p-0 text-base"
                                                    value={getDisplayValue(row.name, 'Small')}
                                                    onChange={(e) => handleInputChange(row.name, 'Small', e.target.value)}
                                                />
                                            )}
                                        </td>
                                        <td className="p-1 align-middle">
                                            {row.hasMedium !== false && (
                                                <input 
                                                    type="number"
                                                    placeholder="-"
                                                    className="w-full h-10 bg-white border border-slate-200 rounded-md text-center font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none p-0 text-base"
                                                    value={getDisplayValue(row.name, 'Medium')}
                                                    onChange={(e) => handleInputChange(row.name, 'Medium', e.target.value)}
                                                />
                                            )}
                                        </td>
                                        <td className="p-1 align-middle">
                                            {row.hasLarge !== false && (
                                                <input 
                                                    type="number"
                                                    placeholder="-"
                                                    className="w-full h-10 bg-white border border-slate-200 rounded-md text-center font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none p-0 text-base"
                                                    value={getDisplayValue(row.name, 'Large')}
                                                    onChange={(e) => handleInputChange(row.name, 'Large', e.target.value)}
                                                />
                                            )}
                                        </td>
                                        {showXL && (
                                            <td className="p-1 align-middle">
                                                {row.hasXL && (
                                                    <input 
                                                        type="number"
                                                        placeholder={undefined}
                                                        className="w-full h-10 bg-white border border-slate-200 rounded-md text-center font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500 outline-none p-0 text-base"
                                                        value={getDisplayValue(row.name, 'XL')}
                                                        onChange={(e) => handleInputChange(row.name, 'XL', e.target.value)}
                                                    />
                                                )}
                                            </td>
                                        )}
                                    </>
                                )}
                                <td className="p-1 text-center font-black text-emerald-700 bg-emerald-50/50 text-xs md:text-sm align-middle">
                                    {rowRevenue > 0 ? rowRevenue.toLocaleString() : '-'}
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
                {/* SECTION FOOTER */}
                <tfoot className="bg-slate-200 font-black border-t-2 border-slate-400">
                    <tr>
                        <td colSpan={isSimple ? 2 : (showXL ? 5 : 4)} className="p-3 text-right uppercase text-xs text-slate-700">
                            {footerLabel || `Total ${title}:`}
                        </td>
                        <td className="p-3 text-center text-emerald-900 text-sm md:text-base">
                            ₱ {sectionTotal.toLocaleString()}
                        </td>
                    </tr>
                </tfoot>
            </table>
         </div>
    </div>
    );
  };

  return (
    <div className="bg-white flex flex-col h-full">
      <div className="flex-1 overflow-auto custom-scrollbar pb-16 bg-slate-50/50">
          <div className="p-2 md:p-4">
            {renderTable("SALES FOR VANILLA FLAVOR", SALES_ROWS_VANILLA, false, false, undefined, undefined, vanillaTotal)}
            {renderTable("ALA CARTE", SALES_ROWS_ALACARTE, true, false, undefined, undefined, alacarteTotal)}
            {renderTable("SALES FOR FD'S", SALES_ROWS_FDS, false, true, undefined, "GRAND TOTAL", fdsTotal)}
            {renderTable("COMBO MEAL", SALES_ROWS_COMBO, false, true, undefined, "GRAND TOTAL", comboTotal)}
            {renderTable("SALES FOR BURGER AND FOOTLONG", SALES_ROWS_BURGER_FOOTLONG, false, true, undefined, "GRAND TOTAL", burgerFootlongTotal)}
            {renderTable("SALES FOR DRINKS & SHAKES", SALES_ROWS_SHAKES, false, false, { s: '12oz', m: '16oz', l: '22oz' }, undefined, shakesTotal)}
            {renderTable("MANGO/CONE", SALES_ROWS_ICECREAM, false, false, { s: '8oz', m: '12oz', l: '16oz' }, undefined, iceCreamTotal)}

            {/* NEW ADD-ONS SECTION */}
            <SectionManager 
                title="ADD-ONS" 
                type="ADDON" 
                data={addons} 
                total={addonsTotal} 
                icon={<Tag className="w-4 h-4" />}
                dateStr={dateStr}
                onUpdateItem={onUpdateItem}
                onDeleteItem={onDeleteItem}
            />

             {/* NEW EXPENSES SECTION */}
             <SectionManager 
                title="EXPENSES" 
                type="EXPENSE" 
                data={expenses} 
                total={expensesTotal} 
                icon={<Coins className="w-4 h-4" />}
                dateStr={dateStr}
                onUpdateItem={onUpdateItem}
                onDeleteItem={onDeleteItem}
            />

            {/* NEW CREDIT / UTANG SECTION */}
            <SectionManager 
                title="CREDITS / UTANG" 
                type="CREDIT" 
                data={credits} 
                total={creditsTotal} 
                icon={<User className="w-4 h-4" />}
                dateStr={dateStr}
                onUpdateItem={onUpdateItem}
                onDeleteItem={onDeleteItem}
            />

            {/* NEW ONLINE PAYMENT SECTION */}
            <SectionManager 
                title="ONLINE PAYMENT" 
                type="ONLINE" 
                data={onlineItems} 
                total={onlineTotal} 
                icon={<CreditCard className="w-4 h-4" />}
                dateStr={dateStr}
                onUpdateItem={onUpdateItem}
                onDeleteItem={onDeleteItem}
            />

            {/* TOTAL GROSS SALES / EXPENSES / REMITTANCE SECTION */}
            <div className="mb-6 last:mb-0">
                <div className="bg-slate-700 text-white p-3 font-bold text-sm text-center uppercase tracking-wide rounded-t-lg">
                    TOTAL GROSS SALES / EXPENSES
                </div>
                <div className="border border-slate-300 border-t-0 rounded-b-lg overflow-hidden bg-white">
                    <table className="w-full text-sm text-left border-collapse">
                        <tbody className="divide-y divide-slate-100">
                            <tr className="bg-slate-50 border-b border-slate-200">
                                <td className="p-3 font-black text-slate-800 w-[70%] text-sm">TOTAL SALES + ADD ON</td>
                                <td className="p-3 text-right font-black text-emerald-700 text-lg">₱ {globalGrandTotal.toLocaleString()}</td>
                            </tr>
                            <tr className="hover:bg-slate-50">
                                <td className="p-3 font-bold text-slate-700 text-xs md:text-sm">TOTAL EXPENSES (Calculated)</td>
                                <td className="p-3 text-right font-bold text-red-600 text-base">
                                   - ₱ {expensesTotal.toLocaleString()}
                                </td>
                            </tr>
                            <tr className="hover:bg-slate-50">
                                <td className="p-3 font-bold text-slate-700 text-xs md:text-sm">TOTAL CREDITS / UTANG</td>
                                <td className="p-3 text-right font-bold text-amber-600 text-base">
                                   - ₱ {creditsTotal.toLocaleString()}
                                </td>
                            </tr>
                            <tr className="hover:bg-slate-50">
                                <td className="p-3 font-bold text-slate-700 text-xs md:text-sm">TOTAL ONLINE PAYMENT</td>
                                <td className="p-3 text-right font-bold text-blue-600 text-base">
                                   - ₱ {onlineTotal.toLocaleString()}
                                </td>
                            </tr>
                            <tr className="bg-slate-200 border-t-2 border-slate-400">
                                <td className="p-3 font-black text-slate-800 uppercase text-sm md:text-base">TOTAL REMITTANCE</td>
                                <td className="p-3 text-right font-black text-xl md:text-2xl text-indigo-900">₱ {remittance.toLocaleString()}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
          </div>
          {/* Safe Area */}
          <div className="h-10"></div>
      </div>
      
      {/* Sticky Footer Summary */}
      <div className="bg-slate-800 text-white p-4 flex justify-between items-center text-sm shadow-lg relative z-20 shrink-0 sticky bottom-0">
          <div className="flex flex-col">
            <span className="font-bold uppercase tracking-wider text-xs opacity-70">Gross Sales</span>
            <span className="font-black text-lg text-emerald-400">₱ {globalGrandTotal.toLocaleString()}</span>
          </div>
          <div className="h-8 w-px bg-slate-600 mx-2"></div>
           <div className="flex flex-col items-end">
            <span className="font-bold uppercase tracking-wider text-xs opacity-70">Remittance</span>
            <span className="font-black text-2xl text-white">₱ {remittance.toLocaleString()}</span>
          </div>
      </div>
    </div>
  );
};
