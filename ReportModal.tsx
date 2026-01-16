
import React, { useRef, useState, useEffect } from 'react';
import { X, Download, Share2 } from 'lucide-react';
import { InventoryItem, CategoryType } from '../types';
import { ITEM_LISTS, BURGER_CATEGORIES, MEAT_CATEGORIES, CATEGORY_COLORS, SALES_ROWS_VANILLA, SALES_ROWS_ALACARTE, SALES_ROWS_FDS, SALES_ROWS_COMBO, SALES_ROWS_BURGER_FOOTLONG, SALES_ROWS_SHAKES, SALES_ROWS_ICECREAM, SalesRowConfig, BURGER_SUPPLY_ITEMS } from '../constants';
import { getCustomItems, getCurrentShopId, getHiddenItems } from '../services/storageService';
import html2canvas from 'html2canvas';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
  dateStr: string;
  note?: string;
}

// Burger Shop Spreadsheet Row
interface BurgerRowProps {
  name: string;
  beg: string | number;
  del: string | number;
  sold: string | number;
  end: string | number;
  isHeader?: boolean;
}

const BurgerRow: React.FC<BurgerRowProps> = ({ name, beg, del, sold, end, isHeader }) => (
  <div className={`flex border-b border-slate-800 text-[10px] ${isHeader ? 'bg-slate-200 font-bold text-center' : ''}`}>
    <div className={`w-[40%] p-1 border-r border-slate-800 leading-tight flex items-center ${isHeader ? 'justify-center' : 'pl-1 uppercase font-bold text-slate-900'}`}>
      {name}
    </div>
    <div className="w-[15%] border-r border-slate-800 p-1 flex items-center justify-center font-bold text-slate-800 bg-white">
      {beg}
    </div>
    <div className="w-[15%] border-r border-slate-800 p-1 flex items-center justify-center font-bold text-slate-800 bg-white">
      {del}
    </div>
    <div className="w-[15%] border-r border-slate-800 p-1 flex items-center justify-center font-bold text-slate-800 bg-yellow-50">
      {sold}
    </div>
    <div className="w-[15%] p-1 flex items-center justify-center font-bold text-indigo-900 bg-white">
      {end}
    </div>
  </div>
);

export const ReportModal: React.FC<ReportModalProps> = ({ isOpen, onClose, items, dateStr, note }) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [customItems, setCustomItems] = useState<Record<string, string[]>>({});
  const [hiddenItems, setHiddenItems] = useState<string[]>([]);
  const currentShopId = getCurrentShopId();
  const isBurgerShop = currentShopId === 'burger';
  
  // Totals State
  let grandTotalRevenue = 0;
  let vanillaTotal = 0;
  let alacarteTotal = 0;

  useEffect(() => {
    if (isOpen) {
      setCustomItems(getCustomItems());
      setHiddenItems(getHiddenItems());
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // --- DATA HELPERS ---
  const getSalesQty = (baseName: string, size: string) => {
      const itemName = `${baseName} - ${size}`;
      const item = items.find(i => i.category === 'SALES' && i.itemName === itemName);
      return item ? item.quantity : 0;
  };

  const getSalesDisplay = (baseName: string, size: string) => {
      const qty = getSalesQty(baseName, size);
      return qty > 0 ? qty : '';
  };

  const calculateRowRevenue = (row: SalesRowConfig) => {
    const sQty = getSalesQty(row.name, 'Small');
    const mQty = getSalesQty(row.name, 'Medium');
    const lQty = getSalesQty(row.name, 'Large');
    const xlQty = getSalesQty(row.name, 'XL');
    return (sQty * (row.prices.small || 0)) + (mQty * (row.prices.medium || 0)) + (lQty * (row.prices.large || 0)) + (xlQty * (row.prices.xl || 0));
  };

  // --- DYNAMIC ITEMS HELPERS ---
  const getDynamicItems = (prefix: string) => {
    return items.filter(i => i.category === 'SALES' && i.itemName.startsWith(prefix));
  };
  
  const addons = getDynamicItems('ADDON: ');
  const expenses = getDynamicItems('EXPENSE: ');
  const credits = getDynamicItems('CREDIT: ');
  const onlineItems = getDynamicItems('ONLINE: ');
  
  // Addons: Price (beginning) * Qty (quantity)
  const addonsTotal = addons.reduce((sum, item) => {
      const price = item.beginning || 0;
      const qty = item.quantity || 0;
      return sum + (price * qty);
  }, 0);

  // Expenses & Credits: Amount stored in quantity
  const expensesTotal = expenses.reduce((sum, item) => {
      return sum + (item.quantity || 0); 
  }, 0);

  const creditsTotal = credits.reduce((sum, item) => {
      return sum + (item.quantity || 0);
  }, 0);

  const onlineTotal = onlineItems.reduce((sum, item) => {
      return sum + (item.quantity || 0);
  }, 0);


  // --- RENDERERS ---

  const renderBurgerSupplyRows = () => {
    let rows: React.ReactElement[] = [];
    
    // 1. Start with Standard List
    let supplyList = [...BURGER_SUPPLY_ITEMS];

    // 2. Merge Custom Items from Storage
    // We iterate through all Burger-related categories to find custom items
    BURGER_CATEGORIES.forEach(cat => {
        const catCustoms = customItems[cat] || [];
        catCustoms.forEach(name => {
             // Avoid duplicates if already in standard list
             if (!supplyList.some(s => s.toLowerCase() === name.toLowerCase())) {
                 supplyList.push(name);
             }
        });
    });

    // 3. Merge Ad-hoc Items from Daily Data
    // (Items that might not be in storage but exist in today's data)
    const renderedItems = new Set(supplyList.map(i => i.toLowerCase()));
    items.forEach(item => {
        if (item.category !== 'SALES' && !renderedItems.has(item.itemName.toLowerCase())) {
             supplyList.push(item.itemName);
             renderedItems.add(item.itemName.toLowerCase());
        }
    });

    // 4. Filter out Hidden Items (Deleted by user)
    supplyList = supplyList.filter(name => !hiddenItems.includes(name));

    // 5. Render
    supplyList.forEach(itemName => {
            const item = items.find(i => i.category !== 'SALES' && i.itemName.toLowerCase() === itemName.toLowerCase());
            
            const beg = item?.beginning || 0;
            const del = item?.delivery || 0;
            const end = item?.quantity || 0;
            const hasData = item !== undefined;
            const sold = (beg + del) - end;

            rows.push(
                <BurgerRow 
                key={itemName} name={itemName}
                beg={hasData && beg !== 0 ? beg : ''}
                del={hasData && del !== 0 ? del : ''}
                sold={hasData && sold !== 0 ? sold : ''}
                end={hasData && end !== 0 ? end : ''}
                />
            );
    });
    
    return rows;
  };

  const renderSalesListSection = (title: string, rows: SalesRowConfig[], totalRef: { val: number }, colorClass: string = 'bg-[#92d050]') => {
      let sectionTotal = 0;
      const content = rows.map(row => {
          const qty = getSalesDisplay(row.name, 'Small');
          const revenue = calculateRowRevenue(row);
          sectionTotal += revenue;
          return (
              <div key={row.name} className="flex border-b border-slate-800 text-[9px] items-center">
                  <div className="flex-1 p-0.5 border-r border-slate-800 font-bold pl-1">
                      {row.name} <span className="font-normal opacity-75">{row.displayPrices}</span>
                  </div>
                  <div className="w-8 p-0.5 text-center border-r border-slate-800 bg-white">{qty}</div>
                  <div className="w-12 p-0.5 text-center font-bold bg-slate-50">{revenue > 0 ? revenue.toLocaleString() : ''}</div>
              </div>
          );
      });
      
      totalRef.val = sectionTotal;
      grandTotalRevenue += sectionTotal;

      return (
          <div className="mb-0">
              <div className={`${colorClass} text-black font-bold text-center text-[10px] py-0.5 border-b border-slate-800 border-t border-slate-800`}>
                  {title}
              </div>
              {content}
              <div className="flex border-b-2 border-slate-800 text-[11px] font-black bg-slate-200">
                    <div className="flex-1 p-0.5 border-r border-slate-800 text-right pr-2 uppercase">GRAND TOTAL</div>
                    <div className="w-20 p-0.5 text-center text-black border-l border-slate-800">{sectionTotal > 0 ? sectionTotal.toLocaleString() : ''}</div>
              </div>
          </div>
      );
  };

  const renderExpandedSalesSection = (title: string, rows: SalesRowConfig[], totalRef: { val: number }) => {
      let sectionTotal = 0;
      
      const content = rows.map(row => {
          const sizes = [
              { label: 'Small', price: row.prices.small, hint: row.name === 'SHAKE' ? '12oz' : (row.name === 'ICE CREAM' ? '8oz' : 'Small') },
              { label: 'Medium', price: row.prices.medium, hint: row.name === 'SHAKE' ? '16oz' : (row.name === 'ICE CREAM' ? '12oz' : 'Medium') },
              { label: 'Large', price: row.prices.large, hint: row.name === 'SHAKE' ? '22oz' : (row.name === 'ICE CREAM' ? '16oz' : 'Large') }
          ].filter(s => s.price !== undefined);

          return sizes.map(size => {
              const qty = getSalesQty(row.name, size.label);
              const revenue = qty * (size.price || 0);
              sectionTotal += revenue;
              
              const displayName = `${size.label.toUpperCase()} ${size.hint !== size.label ? size.hint : ''} (P${size.price})`;
              
              return (
                <div key={`${row.name}-${size.label}`} className="flex border-b border-slate-800 text-[9px] items-center">
                    <div className="flex-1 p-0.5 border-r border-slate-800 font-bold pl-1 text-slate-700">
                        {row.name} - {displayName}
                    </div>
                    <div className="w-8 p-0.5 text-center border-r border-slate-800 bg-white">{qty > 0 ? qty : ''}</div>
                    <div className="w-12 p-0.5 text-center font-bold bg-slate-50">{revenue > 0 ? revenue.toLocaleString() : ''}</div>
                </div>
              );
          });
      });

      totalRef.val = sectionTotal;
      grandTotalRevenue += sectionTotal;

      return (
        <div className="mb-0">
            <div className="bg-[#92d050] text-black font-bold text-center text-[10px] py-0.5 border-b border-slate-800 border-t border-slate-800">
                {title}
            </div>
            {content}
            <div className="flex border-b-2 border-slate-800 text-[11px] font-black bg-slate-200">
                <div className="flex-1 p-0.5 border-r border-slate-800 text-right pr-2 uppercase">GRAND TOTAL</div>
                <div className="w-20 p-0.5 text-center text-black border-l border-slate-800">{sectionTotal > 0 ? sectionTotal.toLocaleString() : ''}</div>
            </div>
        </div>
      );
  };

  const renderAddonsSection = () => {
      if (addons.length === 0) return null;
      grandTotalRevenue += addonsTotal;
      return (
        <div className="mb-0">
            <div className="bg-[#92d050] text-black font-bold text-center text-[10px] py-0.5 border-b border-slate-800 border-t border-slate-800">
                ADD-ONS
            </div>
            {addons.map(item => {
                const price = item.beginning || 0;
                const qty = item.quantity || 0;
                const total = price * qty;
                const name = item.itemName.replace('ADDON: ', '');
                return (
                    <div key={item.id} className="flex border-b border-slate-800 text-[9px] items-center">
                         <div className="flex-1 p-0.5 border-r border-slate-800 font-bold pl-1">{name} (P{price})</div>
                         <div className="w-8 p-0.5 text-center border-r border-slate-800 bg-white">{qty}</div>
                         <div className="w-12 p-0.5 text-center font-bold bg-slate-50">{total.toLocaleString()}</div>
                    </div>
                );
            })}
             <div className="flex border-b-2 border-slate-800 text-[11px] font-black bg-slate-200">
                <div className="flex-1 p-0.5 border-r border-slate-800 text-right pr-2 uppercase">TOTAL</div>
                <div className="w-20 p-0.5 text-center text-black border-l border-slate-800">{addonsTotal.toLocaleString()}</div>
            </div>
        </div>
      );
  };

   const renderExpensesSection = () => {
      if (expenses.length === 0) return null;
      return (
        <div className="mb-0">
            <div className="bg-red-200 text-black font-bold text-center text-[10px] py-0.5 border-b border-slate-800 border-t border-slate-800">
                EXPENSES
            </div>
            {expenses.map(item => {
                const amount = item.quantity || 0;
                const name = item.itemName.replace('EXPENSE: ', '');
                return (
                    <div key={item.id} className="flex border-b border-slate-800 text-[9px] items-center">
                         <div className="flex-1 p-0.5 border-r border-slate-800 font-bold pl-1">{name}</div>
                         <div className="w-20 p-0.5 text-center font-bold bg-white text-red-700">{amount.toLocaleString()}</div>
                    </div>
                );
            })}
             <div className="flex border-b-2 border-slate-800 text-[11px] font-black bg-red-50 text-red-800">
                <div className="flex-1 p-0.5 border-r border-slate-800 text-right pr-2 uppercase">TOTAL</div>
                <div className="w-20 p-0.5 text-center border-l border-slate-800">{expensesTotal.toLocaleString()}</div>
            </div>
        </div>
      );
  };

  const renderCreditsSection = () => {
      if (credits.length === 0) return null;
      return (
        <div className="mb-0">
            <div className="bg-amber-200 text-black font-bold text-center text-[10px] py-0.5 border-b border-slate-800 border-t border-slate-800">
                CREDITS / UTANG
            </div>
            {credits.map(item => {
                const amount = item.quantity || 0;
                const name = item.itemName.replace('CREDIT: ', '');
                return (
                    <div key={item.id} className="flex border-b border-slate-800 text-[9px] items-center">
                         <div className="flex-1 p-0.5 border-r border-slate-800 font-bold pl-1">{name}</div>
                         <div className="w-20 p-0.5 text-center font-bold bg-white text-amber-700">{amount.toLocaleString()}</div>
                    </div>
                );
            })}
             <div className="flex border-b-2 border-slate-800 text-[11px] font-black bg-amber-50 text-amber-800">
                <div className="flex-1 p-0.5 border-r border-slate-800 text-right pr-2 uppercase">TOTAL</div>
                <div className="w-20 p-0.5 text-center border-l border-slate-800">{creditsTotal.toLocaleString()}</div>
            </div>
        </div>
      );
  };

  const renderOnlineSection = () => {
      if (onlineItems.length === 0) return null;
      return (
        <div className="mb-0">
            <div className="bg-blue-200 text-black font-bold text-center text-[10px] py-0.5 border-b border-slate-800 border-t border-slate-800">
                ONLINE PAYMENT
            </div>
            {onlineItems.map(item => {
                const amount = item.quantity || 0;
                const name = item.itemName.replace('ONLINE: ', '');
                return (
                    <div key={item.id} className="flex border-b border-slate-800 text-[9px] items-center">
                         <div className="flex-1 p-0.5 border-r border-slate-800 font-bold pl-1">{name}</div>
                         <div className="w-20 p-0.5 text-center font-bold bg-white text-blue-700">{amount.toLocaleString()}</div>
                    </div>
                );
            })}
             <div className="flex border-b-2 border-slate-800 text-[11px] font-black bg-blue-50 text-blue-800">
                <div className="flex-1 p-0.5 border-r border-slate-800 text-right pr-2 uppercase">TOTAL</div>
                <div className="w-20 p-0.5 text-center border-l border-slate-800">{onlineTotal.toLocaleString()}</div>
            </div>
        </div>
      );
  };

  // --- MEAT SHOP RENDER HELPER ---
  const renderMeatShopReport = () => {
    // Helper to get formatted quantity string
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

    // Helper to get list of items for a category
    const getListForCategory = (category: CategoryType) => {
        const standardList = ITEM_LISTS[category] || [];
        const customList = customItems[category] || [];
        const inventoryItems = items.filter(i => i.category === category).map(i => i.itemName);
        // Merge and unique
        return Array.from(new Set([...standardList, ...customList, ...inventoryItems])).sort();
    };

    const renderCategoryBlock = (category: CategoryType, title: string) => (
        <div className="mb-4">
            <div className={`font-bold text-center text-white text-sm py-1 mb-1 uppercase ${CATEGORY_COLORS[category]?.split(' ')[0] || 'bg-slate-700'}`}>
                {title}
            </div>
            <table className="w-full text-xs">
                <tbody>
                    {getListForCategory(category).map(name => {
                        const qty = getQtyString(category, name);
                        // For preview, we generally want to see items that have values, 
                        // but if we want to match the "original" blank form style, we can list all.
                        // Let's list all so user can see what they missed or what is empty.
                        return (
                             <tr key={name} className="border-b border-slate-200">
                                <td className="py-1 pl-1 font-medium text-slate-700">{name}</td>
                                <td className="py-1 pr-1 text-right font-bold text-slate-900">{qty || '-'}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );

    return (
        <div className="flex flex-col md:flex-row gap-4 p-4 border-2 border-slate-800 min-h-[800px] bg-white text-slate-900">
             {/* Left Column */}
             <div className="flex-1 space-y-2">
                {renderCategoryBlock('BABOY', 'BABOY (TIRA)')}
                {renderCategoryBlock('LONGANISA', 'LONGGANISA (TIRA)')}
                {renderCategoryBlock('MANOK', 'MANOK (TIRA)')}
             </div>
             
             {/* Right Column */}
             <div className="flex-1 space-y-2 md:border-l-2 md:border-slate-800 md:pl-4">
                {renderCategoryBlock('FROZEN', 'FROZEN GOODS (TIRA)')}
                
                {note && (
                    <div className="mt-8 border-2 border-yellow-200 bg-yellow-50 p-3 rounded-lg">
                        <h4 className="font-bold text-yellow-800 text-xs mb-1 uppercase">Daily Note:</h4>
                        <p className="text-xs text-slate-700 whitespace-pre-wrap">{note}</p>
                    </div>
                )}
             </div>
        </div>
    );
  };


  const handleDownloadImage = async () => {
    if (reportRef.current) {
      try {
        const clone = reportRef.current.cloneNode(true) as HTMLElement;
        const PAGE_WIDTH = 816;
        
        // Force styles on clone to ensure full height is rendered (no scroll)
        clone.style.width = `${PAGE_WIDTH}px`; 
        clone.style.height = 'auto'; 
        clone.style.minHeight = 'auto';
        clone.style.maxHeight = 'none';
        clone.style.overflow = 'visible'; 
        clone.style.position = 'fixed';
        clone.style.top = '0';
        clone.style.left = '-9999px';
        clone.style.zIndex = '-1000';
        clone.style.boxShadow = 'none';
        
        document.body.appendChild(clone);

        // Get the full height of the content after rendering
        const contentHeight = clone.scrollHeight;

        const canvas = await html2canvas(clone, { 
            scale: 2, 
            backgroundColor: '#ffffff', 
            width: PAGE_WIDTH, 
            height: contentHeight, // Force canvas height to match content
            windowWidth: PAGE_WIDTH,
            windowHeight: contentHeight, // Trick browser to render full length
            scrollY: 0,
            x: 0,
            y: 0,
            useCORS: true
        });
        document.body.removeChild(clone);
        
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = `${currentShopId}_Inventory_${dateStr}.png`;
        link.click();
      } catch (err) {
        console.error(err);
        alert("Failed to generate image.");
      }
    }
  };

  // Create refs to hold section totals
  const fdsTotalRef = { val: 0 };
  const comboTotalRef = { val: 0 };
  const burgerTotalRef = { val: 0 };
  const drinksTotalRef = { val: 0 };
  // Reset
  grandTotalRevenue = 0; 
  vanillaTotal = 0;
  alacarteTotal = 0;

  // Pre-calculate Vanilla
  SALES_ROWS_VANILLA.forEach(row => { vanillaTotal += calculateRowRevenue(row); });
  SALES_ROWS_ALACARTE.forEach(row => { alacarteTotal += calculateRowRevenue(row); });

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl flex flex-col relative my-8">
        
        <div className="p-3 border-b border-slate-100 flex justify-between items-center bg-slate-50 sticky top-0 z-20 rounded-t-2xl">
          <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
            <Share2 className="w-5 h-5 text-indigo-600" />
            Report Preview
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X className="w-5 h-5" /></button>
        </div>

        {/* 
          Main Scroll Container 
          - Removed overflow-auto from here to let the page scroll naturally vertically.
          - Kept overflow-x-auto to allow horizontal scroll on mobile for the wide paper.
          - Centered the content.
        */}
        <div className="bg-slate-200 p-4 overflow-x-auto flex justify-center">
          {/* 
            Container with flexible height. 
          */}
          <div ref={reportRef} className="bg-white p-6 shadow-lg text-slate-900 w-[816px] h-auto flex flex-col box-border relative mx-auto" style={{ fontFamily: 'Arial, sans-serif' }}>
            
            {/* Header */}
            <div className="flex justify-between items-end border-b-2 border-slate-800 pb-1 mb-2">
                <div className="bg-slate-300 px-2 py-0.5 text-xs font-bold border border-slate-500">
                    {isBurgerShop ? "GIAN'S BURGER & ICE CREAM HOUSE" : "MEAT SHOP INVENTORY"}
                </div>
                {isBurgerShop && <div className="text-xs font-bold mr-4">(FACUNDO)</div>}
                <div className="text-xs font-bold border-b border-black w-48 text-left pl-1">
                    DATE: {dateStr}
                </div>
            </div>

            {/* MEAT SHOP RENDERING */}
            {!isBurgerShop && renderMeatShopReport()}


            {/* BURGER SHOP RENDERING */}
            {isBurgerShop && (
                <div className="flex-1 flex flex-col md:flex-row border-2 border-slate-800">
                    {/* LEFT COLUMN: SUPPLY + VANILLA */}
                    <div className="w-full md:w-[60%] border-r-2 border-slate-800 flex flex-col">
                        <BurgerRow name="PARTICULAR" beg="BEGINNING" del="DELIVERY" sold="SOLD" end="ENDING" isHeader />
                        {renderBurgerSupplyRows()}
                        
                        {/* Vanilla Sales Section */}
                        <div className="border-t-2 border-slate-800 mt-2">
                            <div className="bg-[#92d050] text-black font-bold text-center text-[10px] py-1 border-b border-slate-800">
                                SALES FOR VANILLA FLAVOR
                            </div>
                            <div className="flex border-b border-slate-800 text-[10px] font-bold bg-slate-200">
                                <div className="flex-1 p-0.5 border-r border-slate-800 pl-1">Item</div>
                                <div className="w-8 p-0.5 text-center border-r border-slate-800">Sm</div>
                                <div className="w-8 p-0.5 text-center border-r border-slate-800">Md</div>
                                <div className="w-8 p-0.5 text-center border-r border-slate-800">Lg</div>
                                <div className="w-12 p-0.5 text-center">Total</div>
                            </div>
                            {SALES_ROWS_VANILLA.map(row => {
                                const rev = calculateRowRevenue(row);
                                return (
                                <div key={row.name} className="flex border-b border-slate-800 text-[9px]">
                                    <div className="flex-1 p-0.5 border-r border-slate-800 font-bold pl-1">{row.name}</div>
                                    <div className="w-8 p-0.5 text-center border-r border-slate-800">{getSalesDisplay(row.name, 'Small')}</div>
                                    <div className="w-8 p-0.5 text-center border-r border-slate-800">{getSalesDisplay(row.name, 'Medium')}</div>
                                    <div className="w-8 p-0.5 text-center border-r border-slate-800">{getSalesDisplay(row.name, 'Large')}</div>
                                    <div className="w-12 p-0.5 text-center font-bold bg-slate-50">{rev > 0 ? rev.toLocaleString() : ''}</div>
                                </div>
                            )})}
                            <div className="flex text-[11px] font-black bg-slate-200 h-6 items-center border-b-2 border-slate-800">
                                <div className="flex-1 text-right pr-2 uppercase">TOTAL:</div>
                                <div className="w-12 text-center text-black">{vanillaTotal > 0 ? vanillaTotal.toLocaleString() : ''}</div>
                            </div>
                        </div>

                        {/* Filler for the rest of the left column */}
                        <div className="flex-1 bg-white min-h-[50px]"></div>
                    </div>

                    {/* RIGHT COLUMN: SALES */}
                    <div className="w-full md:w-[40%] flex flex-col">
                        {renderSalesListSection("SALES FOR FD'S", SALES_ROWS_FDS, fdsTotalRef)}
                        
                        {renderExpandedSalesSection("SALES FOR DRINKS, SHAKES AND ICE CREAM", [...SALES_ROWS_SHAKES, ...SALES_ROWS_ICECREAM, ...SALES_ROWS_ALACARTE], drinksTotalRef)}

                        {renderSalesListSection("COMBO MEAL", SALES_ROWS_COMBO, comboTotalRef)}
                        
                        {renderSalesListSection("SALES FOR BURGER AND FOOTLONG", SALES_ROWS_BURGER_FOOTLONG, burgerTotalRef)}

                        {/* NEW SECTIONS */}
                        {renderAddonsSection()}
                        {renderExpensesSection()}
                        {renderCreditsSection()}
                        {renderOnlineSection()}

                        {/* Spacer to push totals down */}
                        <div className="flex-1 min-h-[20px]"></div>

                        {/* Totals Section */}
                        <div className="mt-auto border-t-2 border-slate-800">
                            <div className="bg-[#8064a2] text-white font-bold text-center text-[10px] py-1 border-b border-slate-800">
                                TOTAL GROSS SALES / EXPENSES
                            </div>
                            {(() => {
                                const finalGross = grandTotalRevenue + vanillaTotal; 
                                return (
                                    <>
                                        <div className="flex border-b border-slate-800 text-[11px] bg-slate-100">
                                            <div className="flex-1 p-1 border-r border-slate-800 font-black pl-2">TOTAL SALES + ADD ON</div>
                                            <div className="w-20 p-1 text-right pr-2 font-black text-base">{finalGross.toLocaleString()}</div>
                                        </div>
                                        <div className="flex border-b border-slate-800 text-[11px]">
                                            <div className="flex-1 p-1 border-r border-slate-800 font-bold pl-2">TOTAL EXPENSES</div>
                                            <div className="w-20 p-1 text-right pr-2 text-red-600 font-bold">{expensesTotal > 0 ? expensesTotal.toLocaleString() : ''}</div>
                                        </div>
                                        {creditsTotal > 0 && (
                                            <div className="flex border-b border-slate-800 text-[11px]">
                                                <div className="flex-1 p-1 border-r border-slate-800 font-bold pl-2">TOTAL CREDITS</div>
                                                <div className="w-20 p-1 text-right pr-2 text-amber-600 font-bold">{creditsTotal.toLocaleString()}</div>
                                            </div>
                                        )}
                                        {onlineTotal > 0 && (
                                            <div className="flex border-b border-slate-800 text-[11px]">
                                                <div className="flex-1 p-1 border-r border-slate-800 font-bold pl-2">TOTAL ONLINE</div>
                                                <div className="w-20 p-1 text-right pr-2 text-blue-600 font-bold">{onlineTotal.toLocaleString()}</div>
                                            </div>
                                        )}
                                        <div className="flex text-[12px] bg-slate-200 border-t border-slate-800">
                                            <div className="flex-1 p-1 border-r border-slate-800 font-black pl-2 text-indigo-900 uppercase">TOTAL REMITTANCE</div>
                                            <div className="w-20 p-1 text-right pr-2 font-black text-lg text-indigo-900">{(finalGross - expensesTotal - creditsTotal - onlineTotal).toLocaleString()}</div>
                                        </div>
                                    </>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            )}
            
            <div className="mt-2 text-[9px] text-center text-slate-400">Generated by Market Inventory Mate</div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-white grid grid-cols-2 gap-3 z-10 sticky bottom-0 rounded-b-2xl">
           <button onClick={onClose} className="py-3 rounded-xl font-bold text-slate-600 hover:bg-slate-100 border border-slate-200">Close</button>
          <button onClick={handleDownloadImage} className="py-3 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md">
            <Download className="w-5 h-5 inline-block mr-2" /> Save Image
          </button>
        </div>
      </div>
    </div>
  </div>
  );
};
