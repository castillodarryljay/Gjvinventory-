
import React, { useRef, useState, useEffect } from 'react';
import { X, Upload, FileSpreadsheet, HelpCircle, ChevronLeft, Calendar, PlusCircle, Edit2, Trash2, Save, FileText, CheckSquare, Cloud, Info, ScanLine, Camera } from 'lucide-react';
import { getFirebaseConfig } from '../services/firebaseService';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportExcel: (file: File) => void;
  onImportImage: (file: File) => void;
  onConfigUpdate?: () => void;
  currentDateStr: string;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, onImportExcel, onImportImage, currentDateStr }) => {
  const excelInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState<'menu' | 'instructions'>('menu');
  const firebaseConfig = getFirebaseConfig();

  useEffect(() => {
    if (isOpen) {
      setView('menu');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTriggerExcelImport = () => excelInputRef.current?.click();
  const handleTriggerImageImport = () => imageInputRef.current?.click();

  const handleExcelFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          onImportExcel(file);
      }
      if (excelInputRef.current) excelInputRef.current.value = '';
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          onImportImage(file);
          onClose();
      }
      if (imageInputRef.current) imageInputRef.current.value = '';
  };

  const renderInstructionItem = (icon: React.ReactNode, title: string, text: string) => (
    <div className="flex gap-3 items-start border-b border-slate-100 pb-3 last:border-0">
      <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg shrink-0 mt-0.5">
        {icon}
      </div>
      <div>
        <h5 className="font-bold text-slate-800 text-sm">{title}</h5>
        <p className="text-xs text-slate-600 leading-relaxed mt-0.5">{text}</p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-xl w-full max-w-sm shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 sticky top-0 z-10 shrink-0">
          {view !== 'menu' ? (
             <button 
                onClick={() => setView('menu')}
                className="flex items-center gap-1 text-sm font-bold text-slate-600 hover:text-indigo-600 transition-colors"
             >
                <ChevronLeft className="w-5 h-5" />
                Back
             </button>
          ) : (
             <h3 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                Menu
             </h3>
          )}
          
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        
        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {view === 'menu' && (
            <div className="p-5 space-y-6">
              
              {/* Instructions Link */}
              <button
                onClick={() => setView('instructions')}
                className="w-full flex items-center gap-4 bg-indigo-50 hover:bg-indigo-100 p-4 rounded-xl border border-indigo-100 transition-colors group"
              >
                <div className="p-3 bg-white text-indigo-600 rounded-full shadow-sm group-hover:scale-110 transition-transform">
                   <HelpCircle className="w-6 h-6" />
                </div>
                <div className="text-left">
                  <h4 className="font-bold text-indigo-900">How to Use App</h4>
                  <p className="text-xs text-indigo-700/70">Learn features & tips</p>
                </div>
              </button>

              <hr className="border-slate-100" />

              {/* Data Import Section */}
              <div className="space-y-3">
                 <h4 className="font-bold text-slate-700 flex items-center gap-2 text-sm">
                    <FileSpreadsheet className="w-4 h-4" />
                    Data Management
                 </h4>
                
                {/* AI Scan */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                     <p className="text-xs text-slate-600 mb-2">
                        Scan handwritten inventory list (AI)
                    </p>
                    {/* Removed capture="environment" to allow upload */}
                    <input type="file" ref={imageInputRef} onChange={handleImageFileChange} accept="image/*" className="hidden" />
                    <button onClick={handleTriggerImageImport} className="w-full bg-white border border-slate-300 text-indigo-600 text-sm font-bold py-2.5 rounded-lg hover:bg-slate-50 shadow-sm flex items-center justify-center gap-2">
                         <Camera className="w-4 h-4" /> AI Scan / Upload
                    </button>
                </div>

                {/* Excel Import */}
                <div className="bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <p className="text-xs text-slate-600 mb-2">
                        Import .xlsx report for <b>{currentDateStr}</b>.
                    </p>
                    <input type="file" ref={excelInputRef} onChange={handleExcelFileChange} accept=".xlsx, .xls" className="hidden" />
                    <button onClick={handleTriggerExcelImport} className="w-full bg-white border border-slate-300 text-slate-700 text-sm font-bold py-2.5 rounded-lg hover:bg-slate-50 shadow-sm flex items-center justify-center gap-2">
                        <Upload className="w-4 h-4" /> Import Excel
                    </button>
                </div>
              </div>

              {/* Cloud Status */}
              <div className="space-y-2">
                 <h4 className="font-bold text-slate-700 flex items-center gap-2 text-sm">
                    <Cloud className="w-4 h-4" />
                    Cloud Sync Status
                 </h4>
                 <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-100 text-xs flex items-start gap-2">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                        <p className="font-bold">Connected to: {firebaseConfig?.projectId}</p>
                        <p className="opacity-80">Data syncs automatically.</p>
                    </div>
                 </div>
              </div>
            </div>
          )}

          {view === 'instructions' && (
            <div className="p-5 space-y-4">
              <div className="text-center mb-4">
                <h4 className="font-bold text-xl text-slate-800">Feature Guide</h4>
                <p className="text-xs text-slate-500">Master your inventory workflow</p>
              </div>

              {renderInstructionItem(
                <ScanLine className="w-5 h-5" />,
                "Smart Scan",
                "Use the 'Camera' button in the menu to take a picture of your handwritten list."
              )}

              {renderInstructionItem(
                <Calendar className="w-5 h-5" />,
                "Select Date",
                "Use the arrow keys at the top to navigate between days."
              )}

              {renderInstructionItem(
                <PlusCircle className="w-5 h-5" />,
                "Add Inventory",
                "Select a category, choose an item, set quantity/unit, and tap 'ADD'."
              )}

              {renderInstructionItem(
                <Edit2 className="w-5 h-5" />,
                "Quick Edit",
                "Tap the quantity number on any item to edit it instantly."
              )}

              {renderInstructionItem(
                <Trash2 className="w-5 h-5" />,
                "Delete Item",
                "Swipe any item row to the left to reveal the delete button."
              )}

              {renderInstructionItem(
                <CheckSquare className="w-5 h-5" />,
                "Bulk Actions",
                "Tap the checklist icon next to the search bar to select multiple items."
              )}

              {renderInstructionItem(
                <FileText className="w-5 h-5" />,
                "Daily Notes",
                "Tap 'Add Daily Note' (sticky note icon) to save reminders."
              )}

              {renderInstructionItem(
                <Save className="w-5 h-5" />,
                "Save Status",
                "Tap 'SAVE' to mark the day as completed."
              )}

               {renderInstructionItem(
                <FileSpreadsheet className="w-5 h-5" />,
                "Export & Reports",
                "Use 'PREVIEW' to generate an image summary or 'EXPORT EXCEL'."
              )}
            </div>
          )}
        </div>
        
        <div className="p-4 bg-slate-50 text-center text-xs text-slate-400 shrink-0 border-t border-slate-100">
          Market Inventory Mate • v2.5.0 (Connected)
        </div>

      </div>
    </div>
  );
};
