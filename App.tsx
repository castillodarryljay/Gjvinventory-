
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { format, subDays } from 'date-fns';
import { Download, FileImage, StickyNote, Save, CheckCircle, Clock, Cloud, Loader2, ArrowLeft, Package, Coins, Camera, ScanLine, Trash2 } from 'lucide-react';

import { InventoryItem, DailySummary, InventoryStatus, CategoryType, Transaction } from './types';
import { 
    getStoredInventory, saveStoredInventory, exportToExcel, 
    getStoredNotes, saveStoredNotes, removeCustomItemFromStorage,
    getStoredStatus, saveDailyStatus, getStatusForDate, parseExcelImport,
    getCurrentShopId
} from './services/storageService';
import { initFirebase, saveDailyDataCloud, subscribeToDailyData } from './services/firebaseService';
import { extractInventoryFromImage } from './services/aiService';
import { MEAT_CATEGORIES, BURGER_CATEGORIES, ITEM_LISTS } from './constants';

import { DateSelector } from './components/DateSelector';
import { InventoryForm } from './components/InventoryForm';
import { InventoryList } from './components/InventoryList';
import { SupplyInventoryTable } from './components/SupplyInventoryTable';
import { SalesEntryTable } from './components/SalesEntryTable';
import { POSView } from './components/POSView'; // Import new POS component
import { CategorySummary } from './components/CategorySummary';
import { ReportModal } from './components/ReportModal';
import { NoteModal } from './components/NoteModal';
import { SettingsModal } from './components/SettingsModal';

interface AppProps {
  shopName: string;
  onExit: () => void;
  initialPosMode?: boolean;
}

const App: React.FC<AppProps> = ({ shopName, onExit, initialPosMode = false }) => {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  const [isLoaded, setIsLoaded] = useState(false);
  const [customItemsVersion, setCustomItemsVersion] = useState(0);
  const [currentStatus, setCurrentStatus] = useState<InventoryStatus>('ONGOING');
  
  // Burger Shop View Mode
  const [burgerView, setBurgerView] = useState<'supply' | 'sales'>('supply');

  // Cloud State
  const [isCloudConnected, setIsCloudConnected] = useState(false);
  const isRemoteUpdate = useRef(false);
  
  // Modal States
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isNoteOpen, setIsNoteOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // AI Scan State
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const selectedDateStr = format(selectedDate, 'yyyy-MM-dd');
  
  // Calculate Previous Day for Auto-fill
  const prevDate = subDays(selectedDate, 1);
  const prevDateStr = format(prevDate, 'yyyy-MM-dd');

  const dailyNote = notes[selectedDateStr] || '';
  const currentShopId = getCurrentShopId();
  const isBurgerShop = currentShopId === 'burger';

  // DETERMINE ACTIVE CATEGORIES BASED ON SHOP
  const activeCategories: CategoryType[] = useMemo(() => {
      return isBurgerShop ? BURGER_CATEGORIES : MEAT_CATEGORIES;
  }, [isBurgerShop]); 

  // Loading function
  const loadData = () => {
    const data = getStoredInventory();
    const storedNotes = getStoredNotes();
    setInventory(data);
    setNotes(storedNotes);
    setIsLoaded(true);
    
    // Update status for the date
    const status = getStatusForDate(selectedDateStr);
    setCurrentStatus(status);
  };

  // Initialization Effect
  useEffect(() => {
    // 1. Load Local Data
    loadData();

    // 2. Init Firebase
    const connected = initFirebase();
    setIsCloudConnected(connected);
  }, []);

  // Update Status when Date Changes
  useEffect(() => {
      if (isLoaded) {
        const status = getStatusForDate(selectedDateStr);
        setCurrentStatus(status);
      }
  }, [selectedDateStr, isLoaded]);

  // Persist LocalStorage
  useEffect(() => {
    if (isLoaded) {
      saveStoredInventory(inventory);
    }
  }, [inventory, isLoaded]);

  useEffect(() => {
    if (isLoaded) {
      saveStoredNotes(notes);
    }
  }, [notes, isLoaded]);

  // Derived Data
  const dailyItems = useMemo(() => {
    return inventory
      .filter(item => item.date === selectedDateStr)
      .sort((a, b) => b.timestamp - a.timestamp); 
  }, [inventory, selectedDateStr]);

  const previousDayItems = useMemo(() => {
    return inventory.filter(item => item.date === prevDateStr);
  }, [inventory, prevDateStr]);

  const summaries: DailySummary[] = useMemo(() => {
    return activeCategories.map(cat => {
      const catItems = dailyItems.filter(item => item.category === cat);
      return {
        category: cat,
        totalQuantity: catItems.reduce((sum, item) => sum + item.quantity, 0),
        itemCount: catItems.length
      };
    });
  }, [dailyItems, activeCategories]);

  // --- CLOUD SYNC LOGIC ---
  useEffect(() => {
    if (!isCloudConnected || !isLoaded) return;

    const unsubscribe = subscribeToDailyData(selectedDateStr, (data) => {
        isRemoteUpdate.current = true;
        setInventory(prev => {
            const otherItems = prev.filter(i => i.date !== selectedDateStr);
            return [...otherItems, ...data.items];
        });
        if (data.notes) setNotes(prev => ({ ...prev, [selectedDateStr]: data.notes }));
        if (data.status) {
            setCurrentStatus(data.status);
            saveDailyStatus(selectedDateStr, data.status);
        }
        setTimeout(() => { isRemoteUpdate.current = false; }, 100);
    });
    return () => unsubscribe();
  }, [selectedDateStr, isCloudConnected, isLoaded]);

  useEffect(() => {
    if (!isCloudConnected || !isLoaded) return;
    if (isRemoteUpdate.current) return;
    const timeoutId = setTimeout(() => {
        saveDailyDataCloud(selectedDateStr, dailyItems, dailyNote, currentStatus);
    }, 1500); 
    return () => clearTimeout(timeoutId);
  }, [dailyItems, dailyNote, currentStatus, selectedDateStr, isCloudConnected, isLoaded]);


  // --- ACTIONS ---

  const handleSaveDay = () => {
      const newStatus = 'SAVED';
      setCurrentStatus(newStatus);
      saveDailyStatus(selectedDateStr, newStatus);
      if (navigator.vibrate) navigator.vibrate([50, 50, 50]);
  };

  const updateStatus = () => {
      if (currentStatus === 'SAVED') {
          const newStatus = 'EDITED';
          setCurrentStatus(newStatus);
          saveDailyStatus(selectedDateStr, newStatus);
      }
  };

  // Generic Update Item (used by Supply Table and POS)
  // FIX: Use functional update to prevent race conditions during rapid updates (e.g. POS checkout)
  const handleUpdateItem = (updatedItem: InventoryItem) => {
      setInventory(prev => {
          const otherItems = prev.filter(i => i.id !== updatedItem.id);
          return [...otherItems, updatedItem];
      });
      updateStatus();
  };

  // Handle Cancel Transaction from POS
  const handleCancelTransaction = (transaction: Transaction) => {
      setInventory(prev => {
        const next = [...prev];
        
        transaction.items.forEach(txItem => {
          // Robust Item Name Resolution (Case Insensitive)
          // The POS saves items as "Name - Variant" in fullName.
          
          let targetName = txItem.fullName;
          
          // IMPORTANT: Strip flavor info for specific items so we match the base inventory item
          // This must match the logic in POSView's processSale
          if (txItem.name === 'SHAKE' || txItem.name === 'SPL SHAKE' || txItem.name === 'ICE CREAM') {
               // Remove " (FLAVOR)" from end. e.g. "SHAKE - Small (MANGO)" -> "SHAKE - Small"
               targetName = txItem.fullName.replace(/\s\(.*\)$/, '');
          }

          // Fallback if fullName is missing (legacy data)
          if (!targetName) {
              targetName = `${txItem.name} - ${txItem.variant}`;
          }

          const targetNameLower = targetName.toLowerCase();

          // Find index of the item in the FULL inventory list
          // We must match date, category 'SALES', and name
          const existingIndex = next.findIndex(i => 
              i.date === selectedDateStr && 
              i.category === 'SALES' && 
              i.itemName.toLowerCase() === targetNameLower
          );

          if (existingIndex !== -1) {
             const current = next[existingIndex];
             // Subtract quantity
             const newQty = current.quantity - txItem.qty;
             const finalQty = newQty < 0 ? 0 : newQty;

             next[existingIndex] = {
                 ...current,
                 quantity: finalQty,
                 timestamp: Date.now()
             };
          } else {
              console.warn("Void Order: Could not find inventory item to revert:", targetName);
          }
        });
        
        return next;
      });

      // Update status to EDITED
      setCurrentStatus('EDITED');
      saveDailyStatus(selectedDateStr, 'EDITED');
  };

  const handleImportExcel = async (file: File) => {
      try {
          const importedItems = await parseExcelImport(file, selectedDateStr);
          if (importedItems.length === 0) {
              alert("No valid inventory items found in the Excel file.");
              return;
          }
          const otherItems = inventory.filter(i => i.date !== selectedDateStr);
          const newInventory = [...otherItems, ...importedItems];
          setInventory(newInventory);
          setCurrentStatus('EDITED');
          saveDailyStatus(selectedDateStr, 'EDITED');
          alert(`Successfully imported ${importedItems.length} items to ${selectedDateStr}.`);
          setIsSettingsOpen(false);
      } catch (error) {
          console.error(error);
          alert("Failed to parse Excel file. Please ensure it matches the report format.");
      }
  };

  const handleImportImage = async (file: File) => {
    setIsProcessingImage(true);
    try {
      const extractedItems = await extractInventoryFromImage(file, selectedDateStr);
      if (extractedItems.length === 0) {
        alert("Could not detect items.");
        return;
      }
      setInventory(prev => {
        const otherItems = prev.filter(i => i.date !== selectedDateStr);
        // Smart merge: update existing items for this day, append new ones
        const currentItems = prev.filter(i => i.date === selectedDateStr).map(i => ({...i}));
        
        extractedItems.forEach(newItem => {
            const index = currentItems.findIndex(e => e.category === newItem.category && e.itemName.toLowerCase() === newItem.itemName.toLowerCase());
            if (index !== -1) {
                // Update
                currentItems[index].quantity = newItem.quantity;
                if (newItem.beginning) currentItems[index].beginning = newItem.beginning;
                if (newItem.delivery) currentItems[index].delivery = newItem.delivery;
                currentItems[index].unit = newItem.unit;
                currentItems[index].timestamp = Date.now();
            } else {
                currentItems.push(newItem);
            }
        });
        return [...otherItems, ...currentItems];
      });
      setCurrentStatus('EDITED');
      saveDailyStatus(selectedDateStr, 'EDITED');
      alert(`Processed ${extractedItems.length} items.`);
    } catch (error) {
      console.error(error);
      alert("Failed to analyze image. Please try again.");
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleTriggerImageUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImportImage(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleAddItem = (newItem: InventoryItem) => {
    const updatedInventory = [newItem, ...inventory];
    setInventory(updatedInventory);
    updateStatus();
  };

  const handleDeleteItem = (id: string) => {
    const itemToDelete = inventory.find(i => i.id === id);
    if (itemToDelete) {
      const standardItems = ITEM_LISTS[itemToDelete.category] || [];
      if (!standardItems.some(s => s.toLowerCase() === itemToDelete.itemName.toLowerCase())) {
        removeCustomItemFromStorage(itemToDelete.category, itemToDelete.itemName);
        setCustomItemsVersion(v => v + 1);
      }
    }
    const updatedInventory = inventory.filter(item => item.id !== id);
    setInventory(updatedInventory);
    updateStatus();
  };

  const handleBulkDeleteItems = (ids: string[]) => {
     const updatedInventory = inventory.filter(item => !ids.includes(item.id));
    setInventory(updatedInventory);
    updateStatus();
  };

  const handleEditItem = (id: string, newQuantity: number) => {
    const updatedInventory = inventory.map(item => item.id === id ? { ...item, quantity: newQuantity } : item);
    setInventory(updatedInventory);
    updateStatus();
  };

  const handleBulkEditItems = (ids: string[], newQuantity: number) => {
    const updatedInventory = inventory.map(item => ids.includes(item.id) ? { ...item, quantity: newQuantity } : item);
    setInventory(updatedInventory);
    updateStatus();
  };

  const handleSaveNote = (noteContent: string) => {
    setNotes(prev => ({ ...prev, [selectedDateStr]: noteContent }));
    updateStatus();
  };

  const handleExport = () => {
    exportToExcel(dailyItems, selectedDateStr, dailyNote);
  };

  // --- RENDER POS VIEW ---
  if (initialPosMode && isBurgerShop) {
      return (
        <POSView 
            dateStr={selectedDateStr} 
            items={dailyItems} 
            onUpdateItem={handleUpdateItem} 
            onCancelTransaction={handleCancelTransaction}
            onExit={onExit} 
        />
      );
  }

  // --- RENDER STANDARD VIEW ---
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center md:p-6 lg:p-8 transition-all md:h-screen md:overflow-hidden">
      {/* Hidden File Input for Burger Shop Action */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        className="hidden" 
      />

      {isProcessingImage && (
        <div className="fixed inset-0 z-[60] bg-black/80 flex flex-col items-center justify-center text-white">
            <Loader2 className="w-12 h-12 animate-spin mb-4 text-indigo-400" />
            <p className="text-xl font-bold">Scanning Inventory...</p>
            <p className="text-sm opacity-70 mt-2">Extracting items via AI</p>
        </div>
      )}

      <div className="w-full max-w-md md:max-w-7xl bg-white min-h-screen md:h-full md:rounded-[2rem] shadow-2xl relative flex flex-col overflow-hidden">
        
        {/* Header */}
        <header className="bg-indigo-600 text-white p-4 pt-6 pb-12 md:pb-6 md:shrink-0 rounded-b-[2.5rem] md:rounded-none shadow-lg relative z-0">
          <div className="flex justify-between items-start mb-2 max-w-7xl mx-auto w-full">
            <div className="flex items-center gap-3">
               <button onClick={onExit} className="bg-indigo-500/50 p-2 rounded-lg hover:bg-indigo-500 transition-colors">
                 <ArrowLeft className="w-5 h-5 text-white" />
               </button>
               <div className="flex items-center gap-3">
                   <div onClick={() => setIsSettingsOpen(true)} className="cursor-pointer group">
                    <h1 className="text-2xl font-extrabold tracking-tight group-hover:text-indigo-100 transition-colors">{shopName}</h1>
                    <p className="text-indigo-100 text-sm font-medium opacity-90 flex items-center gap-1">
                        {isCloudConnected ? <span className="text-emerald-300">Online</span> : <span className="text-red-300">Offline</span>}
                    </p>
                   </div>
               </div>
            </div>
            
            <div className="flex gap-3 items-start">
                <div className="flex flex-col items-end gap-2">
                    <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1 shadow-sm ${currentStatus === 'SAVED' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {currentStatus === 'SAVED' ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {currentStatus}
                    </div>
                    {currentStatus !== 'SAVED' && (
                        <button onClick={handleSaveDay} className="bg-white/20 hover:bg-white/30 text-white border border-white/50 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1">
                            <Save className="w-4 h-4" /> SAVE
                        </button>
                    )}
                </div>
            </div>
          </div>
        </header>

        {/* Content Container */}
        <main className={`px-4 md:px-8 relative z-10 pb-24 md:pb-0 -mt-8 md:mt-0 flex-1 md:overflow-hidden flex flex-col`}>
          
          <DateSelector selectedDate={selectedDate} onDateChange={setSelectedDate} />

          {isBurgerShop ? (
              // --- BURGER SHOP LAYOUT ---
              <div className="flex flex-col h-full overflow-hidden">
                  {/* Top Blocks Navigation */}
                  <div className="grid grid-cols-2 gap-4 mb-3 shrink-0">
                      <button 
                        onClick={() => setBurgerView('supply')}
                        className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${burgerView === 'supply' ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg scale-[1.02]' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                      >
                          <Package className="w-8 h-8" />
                          <span className="font-bold text-lg">SUPPLY</span>
                      </button>
                      <button 
                        onClick={() => setBurgerView('sales')}
                        className={`p-4 rounded-xl border-2 flex flex-col items-center gap-2 transition-all ${burgerView === 'sales' ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg scale-[1.02]' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                      >
                          <Coins className="w-8 h-8" />
                          <span className="font-bold text-lg">SALES</span>
                      </button>
                  </div>

                  {/* HEADER BAR */}
                  <div className="flex items-center justify-between bg-white p-3 rounded-t-xl border-b border-slate-100 shadow-sm shrink-0">
                      <div className="flex items-center gap-2 px-2">
                        {burgerView === 'supply' ? <Package className="w-5 h-5 text-indigo-500" /> : <Coins className="w-5 h-5 text-emerald-500" />}
                        <span className="font-bold text-slate-700 text-sm uppercase">
                            {burgerView === 'supply' ? 'Supply Inventory' : 'Sales Entry'}
                        </span>
                      </div>
                  </div>

                  {/* Main Content Area */}
                  <div className="flex-1 min-h-0 bg-slate-50 rounded-b-xl overflow-hidden shadow-inner border border-slate-200 border-t-0">
                      {burgerView === 'supply' ? (
                          <SupplyInventoryTable 
                            items={dailyItems} 
                            previousDayItems={previousDayItems}
                            dateStr={selectedDateStr} 
                            onUpdateItem={handleUpdateItem}
                            onDeleteItem={handleDeleteItem}
                          />
                      ) : (
                          // Sales View 
                          <SalesEntryTable 
                            items={dailyItems} 
                            dateStr={selectedDateStr} 
                            onUpdateItem={handleUpdateItem}
                            onDeleteItem={handleDeleteItem}
                          />
                      )}
                  </div>
              </div>
          ) : (
             // --- MEAT SHOP LAYOUT (Legacy) ---
            <div className="md:grid md:grid-cols-12 md:gap-8 lg:gap-12 md:h-full">
                <div className="md:col-span-5 lg:col-span-4 space-y-4 md:space-y-6 md:h-full md:overflow-y-auto md:py-6 custom-scrollbar">
                    <CategorySummary summaries={summaries} />
                    <div className="space-y-4">
                        <InventoryForm 
                        selectedDate={selectedDate} 
                        onAddItem={handleAddItem}
                        customItemsVersion={customItemsVersion}
                        activeCategories={activeCategories}
                        />
                         <button 
                            onClick={() => setIsNoteOpen(true)}
                            className="hidden md:flex w-full items-center justify-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold py-3 px-4 rounded-xl border border-indigo-100 transition-colors"
                            >
                            <StickyNote className="w-5 h-5" />
                            {dailyNote ? 'Edit Daily Note' : 'Add Daily Note'}
                        </button>
                    </div>
                </div>

                <div className="md:col-span-7 lg:col-span-8 flex flex-col md:h-full md:py-6 md:overflow-hidden">
                    <div className="flex-1 min-h-0">
                        <InventoryList 
                        items={dailyItems} 
                        onDelete={handleDeleteItem} 
                        onEdit={handleEditItem} 
                        onBulkEdit={handleBulkEditItems}
                        onBulkDelete={handleBulkDeleteItems}
                        />
                    </div>
                </div>
            </div>
          )}

        </main>

        {/* Mobile Sticky Footer */}
        <div className="fixed bottom-0 left-0 right-0 z-20 flex justify-center pointer-events-none md:hidden">
          <div className="w-full max-w-md bg-white border-t border-slate-200 p-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] pointer-events-auto flex gap-2">
            <button onClick={() => setIsReportOpen(true)} className="flex-1 flex items-center justify-center gap-2 bg-slate-800 text-white font-bold py-3 px-4 rounded-xl shadow-md active:scale-95">
              <FileImage className="w-5 h-5" /> PREVIEW
            </button>
            <button onClick={handleExport} className="flex-[2] flex items-center justify-center gap-2 bg-green-600 text-white font-bold py-3 px-4 rounded-xl shadow-md active:scale-95">
              <Download className="w-5 h-5" /> EXPORT EXCEL
            </button>
          </div>
        </div>

        {/* Modals */}
        <ReportModal isOpen={isReportOpen} onClose={() => setIsReportOpen(false)} items={dailyItems} dateStr={selectedDateStr} note={dailyNote} />
        <NoteModal isOpen={isNoteOpen} onClose={() => setIsNoteOpen(false)} onSave={handleSaveNote} initialNote={dailyNote} />
        <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onImportExcel={handleImportExcel} onImportImage={handleImportImage} currentDateStr={selectedDateStr} />

      </div>
    </div>
  );
};

export default App;
