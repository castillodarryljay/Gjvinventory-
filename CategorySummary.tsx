import React from 'react';
import { DailySummary } from '../types';
import { CATEGORY_COLORS } from '../constants';

interface CategorySummaryProps {
  summaries: DailySummary[];
}

export const CategorySummary: React.FC<CategorySummaryProps> = ({ summaries }) => {
  if (summaries.length === 0) return null;

  return (
    <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 mb-6">
      {summaries.map((summary) => {
        // Format logic: If integer, show as is. If float, cap at 2 decimals and strip trailing zeros.
        const formattedQty = Number.isInteger(summary.totalQuantity)
          ? summary.totalQuantity
          : parseFloat(summary.totalQuantity.toFixed(2));

        return (
          <div 
            key={summary.category}
            className={`${CATEGORY_COLORS[summary.category]} rounded-lg p-3 flex flex-col items-center text-center shadow-sm transition-transform hover:scale-105`}
          >
            <span className="text-xs font-bold uppercase tracking-wider opacity-90 mb-1">
              {summary.category}
            </span>
            <span className="text-2xl font-extrabold leading-none">
              {formattedQty}
            </span>
            <span className="text-[10px] opacity-80 mt-1">
              {summary.itemCount} items
            </span>
          </div>
        );
      })}
    </div>
  );
};