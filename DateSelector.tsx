import React, { useRef, useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Keyboard, Check, X } from 'lucide-react';
import { format, addDays, subDays, parse, isValid } from 'date-fns';

interface DateSelectorProps {
  selectedDate: Date;
  onDateChange: (date: Date) => void;
}

export const DateSelector: React.FC<DateSelectorProps> = ({ selectedDate, onDateChange }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typedValue, setTypedValue] = useState('');
  const [error, setError] = useState(false);

  const handlePrevDay = () => onDateChange(subDays(selectedDate, 1));
  const handleNextDay = () => onDateChange(addDays(selectedDate, 1));

  const handleDateInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (val) {
      const [year, month, day] = val.split('-').map(Number);
      const newDate = new Date(year, month - 1, day);
      onDateChange(newDate);
    }
  };

  const startTyping = (e: React.MouseEvent) => {
    e.stopPropagation();
    setTypedValue(format(selectedDate, 'MM/dd/yyyy'));
    setIsTyping(true);
    setError(false);
  };

  const cancelTyping = () => {
    setIsTyping(false);
    setError(false);
  };

  const applyTypedDate = () => {
    // Try multiple formats: MM/dd/yyyy or yyyy-MM-dd
    let parsedDate = parse(typedValue, 'MM/dd/yyyy', new Date());
    if (!isValid(parsedDate)) {
      parsedDate = parse(typedValue, 'yyyy-MM-dd', new Date());
    }

    if (isValid(parsedDate)) {
      onDateChange(parsedDate);
      setIsTyping(false);
      setError(false);
    } else {
      setError(true);
      // Brief vibration on error if supported
      if (navigator.vibrate) navigator.vibrate(50);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') applyTypedDate();
    if (e.key === 'Escape') cancelTyping();
  };

  return (
    <div className="flex items-center justify-between bg-white p-4 shadow-sm rounded-lg mb-4 border border-slate-200 relative">
      {/* Navigation - Prev */}
      <button 
        onClick={handlePrevDay}
        className="p-2 rounded-full hover:bg-slate-100 active:bg-slate-200 transition-colors z-20"
        aria-label="Previous Day"
      >
        <ChevronLeft className="w-6 h-6 text-slate-600" />
      </button>

      {/* Date Display and Picker Wrapper */}
      <div className="relative flex flex-col items-center group min-w-[200px]">
        <span className="text-sm text-slate-500 font-medium">Viewing Inventory For</span>
        
        {isTyping ? (
          <div className="flex items-center gap-1 mt-1 animate-in fade-in zoom-in-95 duration-200">
            <input 
              type="text"
              autoFocus
              value={typedValue}
              onChange={(e) => { setTypedValue(e.target.value); setError(false); }}
              onKeyDown={handleKeyDown}
              placeholder="MM/DD/YYYY"
              className={`w-32 px-2 py-1 text-center font-bold text-slate-800 border-2 rounded-lg outline-none transition-colors ${
                error ? 'border-red-400 bg-red-50' : 'border-indigo-400 bg-indigo-50'
              }`}
            />
            <button onClick={applyTypedDate} className="p-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
              <Check className="w-4 h-4" />
            </button>
            <button onClick={cancelTyping} className="p-1.5 bg-slate-200 text-slate-600 rounded-lg hover:bg-slate-300 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="relative mt-1 px-3 py-1 rounded-lg group-hover:bg-slate-100 transition-colors flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-600" />
            
            <span className="text-xl font-bold text-slate-800 border-b-2 border-dotted border-slate-300 group-hover:border-indigo-400">
              {format(selectedDate, 'MMM dd, yyyy')}
            </span>

            <button 
              onClick={startTyping}
              className="p-1.5 hover:bg-white rounded-md text-slate-400 hover:text-indigo-600 transition-all ml-1 z-20"
              title="Type date manually"
            >
              <Keyboard className="w-4 h-4" />
            </button>

            {/* Native Input Overlay (for Mobile/Tablets) */}
            <input 
              ref={inputRef}
              type="date"
              value={format(selectedDate, 'yyyy-MM-dd')}
              onChange={handleDateInputChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              aria-label="Select Date"
            />
          </div>
        )}
        
        <div className="absolute -bottom-5 text-[10px] text-indigo-600 opacity-0 group-hover:opacity-100 transition-opacity font-bold pointer-events-none whitespace-nowrap">
            {isTyping ? 'Press Enter to Apply' : 'Click to pick or type date'}
        </div>
      </div>

      {/* Navigation - Next */}
      <button 
        onClick={handleNextDay}
        className="p-2 rounded-full hover:bg-slate-100 active:bg-slate-200 transition-colors z-20"
        aria-label="Next Day"
      >
        <ChevronRight className="w-6 h-6 text-slate-600" />
      </button>
    </div>
  );
};