import React, { useState, useRef } from 'react';
import { Trash2, Edit2, Search, X, Save, ListChecks, CheckSquare, Square, AlertCircle } from 'lucide-react';
import { InventoryItem } from '../types';
import { CATEGORY_BG_LIGHT } from '../constants';

interface InventoryListProps {
  items: InventoryItem[];
  onDelete: (id: string) => void;
  onEdit: (id: string, newQuantity: number) => void;
  onBulkEdit: (ids: string[], newQuantity: number) => void;
  onBulkDelete: (ids: string[]) => void;
}

export const InventoryList: React.FC<InventoryListProps> = ({ items, onDelete, onEdit, onBulkEdit, onBulkDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editQtyStr, setEditQtyStr] = useState<string>('');
  
  // Bulk Edit State
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkQty, setBulkQty] = useState<string>('');

  // Gesture State
  const [swipedItemId, setSwipedItemId] = useState<string | null>(null);
  const touchStartX = useRef<number | null>(null);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isLongPressing = useRef(false);

  const filteredItems = items.filter(item => 
    item.itemName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Single Edit Handlers
  const startEditing = (item: InventoryItem) => {
    if (isSelectionMode) return;
    setEditingId(item.id);
    setEditQtyStr(item.quantity.toString());
    setSwipedItemId(null); // Close any swipe
  };

  const saveEdit = (id: string) => {
    const qty = parseFloat(editQtyStr);
    // ALLOW NEGATIVE VALUES: Removed check for >= 0
    if (!isNaN(qty)) {
      onEdit(id, qty);
    }
    setEditingId(null);
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  // Bulk Edit Handlers
  const toggleSelectionMode = () => {
    setIsSelectionMode(!isSelectionMode);
    setSelectedIds(new Set());
    setBulkQty('');
    setEditingId(null);
    setSwipedItemId(null);
  };

  const toggleSelection = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkSubmit = () => {
    const qty = parseFloat(bulkQty);
    // ALLOW NEGATIVE VALUES: Removed check for >= 0
    if (!isNaN(qty)) {
      onBulkEdit(Array.from(selectedIds), qty);
      setIsSelectionMode(false);
      setSelectedIds(new Set());
      setBulkQty('');
    }
  };

  const handleBulkDeleteAction = () => {
      if (navigator.vibrate) navigator.vibrate(50);
      onBulkDelete(Array.from(selectedIds));
      setIsSelectionMode(false);
      setSelectedIds(new Set());
      setBulkQty('');
  };

  // Gesture Handlers
  const handleTouchStart = (e: React.TouchEvent, item: InventoryItem) => {
    // Disable gestures in selection mode or if currently editing this item
    if (isSelectionMode || editingId === item.id) return;

    touchStartX.current = e.targetTouches[0].clientX;
    isLongPressing.current = false;

    // Reset other swipes
    if (swipedItemId && swipedItemId !== item.id) {
      setSwipedItemId(null);
    }

    // Start Long Press Timer
    longPressTimer.current = setTimeout(() => {
      isLongPressing.current = true;
      if (navigator.vibrate) navigator.vibrate(50);
      startEditing(item);
    }, 600); // 600ms for long press
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartX.current) return;
    
    // Check distance
    const currentX = e.targetTouches[0].clientX;
    const diff = Math.abs(currentX - touchStartX.current);

    // If moved more than 10px, it's a scroll or swipe, cancel long press
    if (diff > 10 && longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleTouchEnd = (e: React.TouchEvent, id: string) => {
    // Clear long press timer
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }

    // If it was a long press, stop here (action already triggered)
    if (isLongPressing.current) {
      e.preventDefault(); // Prevent click
      return;
    }

    if (touchStartX.current === null) return;

    const endX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - endX; // Positive = Swipe Left

    // Swipe Threshold
    if (diff > 60) {
      setSwipedItemId(id); // Open Delete
    } else if (diff < -60) {
      setSwipedItemId(null); // Close
    } else if (Math.abs(diff) < 10) {
      // Tap detected (close swipe if tapping same item)
      if (swipedItemId === id) {
        setSwipedItemId(null);
      }
    }
    
    touchStartX.current = null;
  };

  // Handle deletion safely
  const handleSwipeDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    onDelete(id);
    setSwipedItemId(null);
  };

  return (
    <div className="flex flex-col gap-4 md:h-full">
      {/* Search and Bulk Toggle Bar */}
      <div className="flex gap-2 shrink-0">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            placeholder="Search items..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            disabled={isSelectionMode}
            className={`block w-full pl-10 pr-3 py-3 border rounded-lg leading-5 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm transition-colors ${
              isSelectionMode ? 'bg-slate-100 border-slate-200 text-slate-400' : 'bg-white border-slate-300'
            }`}
          />
          {searchTerm && !isSelectionMode && (
            <button 
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center"
            >
              <X className="h-5 w-5 text-slate-400 hover:text-slate-600" />
            </button>
          )}
        </div>
        
        <button
          onClick={toggleSelectionMode}
          className={`px-3 py-2 rounded-lg border transition-all flex items-center justify-center ${
            isSelectionMode 
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' 
              : 'bg-white text-slate-500 border-slate-300 hover:bg-slate-50'
          }`}
          title={isSelectionMode ? "Cancel Selection" : "Select Multiple"}
        >
          {isSelectionMode ? <X className="w-5 h-5" /> : <ListChecks className="w-5 h-5" />}
        </button>
      </div>

      {/* Bulk Edit Panel */}
      {isSelectionMode && (
        <div className="bg-slate-800 text-white p-3 rounded-xl shadow-lg animate-in fade-in slide-in-from-top-2 border border-slate-700 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold tracking-wide text-indigo-200">
              {selectedIds.size} ITEMS SELECTED
            </span>
            <button 
              onClick={() => {
                const allIds = filteredItems.map(i => i.id);
                if (selectedIds.size === allIds.length && allIds.length > 0) {
                  setSelectedIds(new Set());
                } else {
                  setSelectedIds(new Set(allIds));
                }
              }}
              className="text-xs font-bold bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded transition-colors"
            >
              {selectedIds.size > 0 && selectedIds.size === filteredItems.length ? 'DESELECT ALL' : 'SELECT ALL'}
            </button>
          </div>
          <div className="flex gap-2">
            <input 
              type="number"
              step="any" 
              value={bulkQty} 
              onChange={e => setBulkQty(e.target.value)} 
              placeholder="#"
              className="w-20 p-2 rounded-lg text-slate-900 font-bold text-center outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <button 
              onClick={handleBulkSubmit}
              disabled={selectedIds.size === 0 || bulkQty === ''}
              className="flex-1 bg-indigo-500 hover:bg-indigo-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors shadow-sm"
            >
              UPDATE
            </button>
            <button 
              onClick={handleBulkDeleteAction}
              disabled={selectedIds.size === 0}
              className="bg-red-500 hover:bg-red-400 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2 px-4 rounded-lg transition-colors shadow-sm flex items-center justify-center"
              title="Delete Selected"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="text-center py-10 bg-slate-50 rounded-lg border-2 border-dashed border-slate-200">
          <p className="text-slate-500 font-medium">No items added yet for this date.</p>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-slate-500">No items match your search.</p>
        </div>
      ) : (
        /* List */
        <div className="space-y-3 pb-20 md:pb-0 overflow-x-hidden md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-4 md:space-y-0 md:overflow-y-auto md:flex-1 md:content-start md:pr-2 custom-scrollbar">
          {filteredItems.map((item) => {
            const isSelected = selectedIds.has(item.id);
            // Unit fallback logic if needed, though storage guarantees it
            const unit = item.unit || (item.category !== 'FROZEN' ? 'kg' : 'pcs/pack');
            const isSwiped = swipedItemId === item.id;
            const isNegative = item.quantity < 0;
            
            return (
              <div 
                key={item.id} 
                className="relative h-20 rounded-lg select-none group shrink-0"
              >
                {/* Background Layer (Delete) */}
                <div className={`absolute inset-0 bg-red-500 rounded-lg flex items-center justify-end pr-6 transition-all duration-200 ${isSwiped ? 'opacity-100' : 'opacity-0'}`}>
                   <button 
                     onClick={(e) => handleSwipeDelete(e, item.id)}
                     className="flex items-center text-white font-bold animate-in fade-in slide-in-from-right-4"
                   >
                     <Trash2 className="w-6 h-6 mr-2" />
                     DELETE
                   </button>
                </div>

                {/* Desktop Hover Delete (visible only on md+) */}
                {!isSelectionMode && !editingId && (
                    <button 
                        onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                        className="hidden md:flex absolute -top-2 -right-2 bg-red-100 text-red-600 p-1.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:bg-red-200"
                        title="Delete"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                )}

                {/* Foreground Layer (Content) */}
                <div 
                  onTouchStart={(e) => handleTouchStart(e, item)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={(e) => handleTouchEnd(e, item.id)}
                  onClick={() => isSelectionMode && toggleSelection(item.id)}
                  onContextMenu={(e) => e.preventDefault()} // Prevent native menu
                  className={`
                    relative h-full bg-white rounded-lg border flex items-center justify-between p-4 transition-transform duration-200 ease-out z-10
                    ${isSwiped ? '-translate-x-32' : 'translate-x-0'}
                    ${isSelectionMode ? 'cursor-pointer hover:bg-slate-50' : ''}
                    ${isSelected ? 'ring-2 ring-indigo-500 bg-indigo-50 border-indigo-200' : CATEGORY_BG_LIGHT[item.category]}
                  `}
                >
                  <div className="flex items-center flex-1 gap-3 overflow-hidden">
                    {/* Selection Checkbox */}
                    {isSelectionMode && (
                      <div className="flex-shrink-0 text-indigo-600 transition-transform active:scale-90">
                        {isSelected ? (
                          <CheckSquare className="w-6 h-6 fill-indigo-100" />
                        ) : (
                          <Square className="w-6 h-6 text-slate-400" />
                        )}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full bg-white bg-opacity-60 border border-black/5 text-slate-700`}>
                          {item.category}
                        </span>
                      </div>
                      <h3 className={`font-bold text-lg truncate ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>
                        {item.itemName}
                      </h3>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pl-2">
                    {editingId === item.id ? (
                      <div className="flex items-center bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden" onClick={e => e.stopPropagation()}>
                         <input 
                          type="number"
                          step="any"
                          value={editQtyStr}
                          onChange={(e) => setEditQtyStr(e.target.value)}
                          className="w-20 p-2 text-center font-bold text-slate-900 outline-none"
                          autoFocus
                          onBlur={cancelEdit} 
                        />
                        <div className="flex border-l border-slate-200">
                          <button onMouseDown={(e) => { e.preventDefault(); saveEdit(item.id); }} className="p-2 hover:bg-green-50 text-green-600">
                            <Save className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-right cursor-pointer" onClick={() => startEditing(item)}>
                        <span className={`text-2xl font-black mr-1 ${isSelected ? 'text-indigo-700' : isNegative ? 'text-red-600' : 'text-slate-700'}`}>
                          {item.quantity}
                        </span>
                        <span className="text-xs font-semibold opacity-70">
                          {unit}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      
      {/* Help Text */}
      {!isSelectionMode && items.length > 0 && (
         <div className="shrink-0 text-center text-xs text-slate-400 pb-4 md:pb-0 flex items-center justify-center gap-4">
            <span className="flex items-center"><Edit2 className="w-3 h-3 mr-1"/> Tap quantity to edit</span>
            <span className="w-1 h-1 rounded-full bg-slate-300"></span>
            <span className="flex items-center"><Trash2 className="w-3 h-3 mr-1"/> Swipe or hover to delete</span>
         </div>
      )}
    </div>
  );
};