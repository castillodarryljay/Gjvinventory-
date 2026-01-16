import React, { useState, useEffect } from 'react';
import { X, Trash2, AlertCircle } from 'lucide-react';
import { getCustomItems, removeCustomItemFromStorage } from '../services/storageService';
import { CategoryType } from '../types';

interface ManageItemsModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: CategoryType;
  onUpdate: () => void; // Trigger parent to reload items
}

export const ManageItemsModal: React.FC<ManageItemsModalProps> = ({ isOpen, onClose, category, onUpdate }) => {
  const [items, setItems] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadItems();
    }
  }, [isOpen, category]);

  const loadItems = () => {
    const allCustom = getCustomItems();
    setItems(allCustom[category] || []);
  };

  const handleDelete = (itemName: string) => {
    if (confirm(`Remove "${itemName}" from the ${category} custom list?`)) {
      removeCustomItemFromStorage(category, itemName);
      loadItems();
      onUpdate();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="font-bold text-lg text-slate-800">Manage {category} Items</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-slate-400">
              <AlertCircle className="w-8 h-8 mb-2 opacity-50" />
              <p className="text-sm">No custom items added for {category} yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-slate-500 font-semibold uppercase mb-2">My Custom Items</p>
              {items.map(item => (
                <div key={item} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="font-medium text-slate-700">{item}</span>
                  <button 
                    onClick={() => handleDelete(item)}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="p-4 border-t border-slate-100 bg-slate-50 text-center">
            <button 
                onClick={onClose}
                className="text-sm font-bold text-slate-600 hover:text-slate-900"
            >
                Done
            </button>
        </div>
      </div>
    </div>
  );
};