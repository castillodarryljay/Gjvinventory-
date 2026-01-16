import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { X, Sparkles, ChefHat, Loader2, Info } from 'lucide-react';
import { InventoryItem } from '../types';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: InventoryItem[];
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({ isOpen, onClose, items }) => {
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerateTips = async () => {
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) {
        throw new Error("API Key not configured");
      }

      const ai = new GoogleGenAI({ apiKey });
      
      const inventoryList = items.map(i => `- ${i.itemName} (${i.quantity} ${i.unit})`).join('\n');
      const prompt = `You are a helpful assistant for a Filipino market vendor. 
      I have the following unsold inventory left for the day:
      ${inventoryList}
      
      Please suggest 3 popular Filipino dishes or cooking ideas I can suggest to customers to help me sell these specific items.
      Also, provide a short 1-sentence "Sales Pitch" I can shout out or say to customers.
      
      Keep it brief, friendly, and practical.`;

      const result = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
      });

      setResponse(result.text || "No tips generated.");
    } catch (err) {
      console.error(err);
      setError("Failed to generate tips. Please check your internet connection or API key.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-violet-600 to-indigo-600 flex justify-between items-center text-white shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-300" />
            <h3 className="font-bold text-lg">AI Selling Tips</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          {!response && !loading && !error && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
              <div className="bg-indigo-100 p-4 rounded-full">
                <ChefHat className="w-12 h-12 text-indigo-600" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-lg">Need Sales Ideas?</h4>
                <p className="text-sm text-slate-500 max-w-xs mx-auto mt-2">
                  Our AI can analyze your remaining stock and suggest recipes or sales pitches to help you sell out!
                </p>
              </div>
              <button 
                onClick={handleGenerateTips}
                className="bg-indigo-600 text-white font-bold py-3 px-8 rounded-full shadow-lg shadow-indigo-200 hover:bg-indigo-700 hover:scale-105 transition-all flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Generate Tips
              </button>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center h-full space-y-4">
              <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
              <p className="text-sm font-medium text-slate-600 animate-pulse">Consulting the AI Chef...</p>
            </div>
          )}

          {error && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-2 text-red-500">
              <Info className="w-8 h-8" />
              <p className="text-sm font-bold">{error}</p>
              <button onClick={handleGenerateTips} className="text-xs underline hover:text-red-700">Try Again</button>
            </div>
          )}

          {response && (
            <div className="prose prose-sm prose-indigo max-w-none">
              <div className="whitespace-pre-wrap font-medium text-slate-700 leading-relaxed">
                {response}
              </div>
              <div className="mt-6 pt-4 border-t border-slate-200 flex justify-center">
                 <button 
                   onClick={handleGenerateTips}
                   className="text-indigo-600 text-xs font-bold flex items-center gap-1 hover:underline"
                 >
                   <Sparkles className="w-3 h-3" /> Generate New Tips
                 </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};