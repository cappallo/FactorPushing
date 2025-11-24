import React from 'react';
import { NumberData } from '../types';
import { formatPretty } from '../utils/math';

interface CellProps {
  data: NumberData;
  isActiveSource: boolean;
  isActiveTarget: boolean;
  isStable: boolean;
  isSink?: boolean;
}

export const Cell: React.FC<CellProps> = ({ data, isActiveSource, isActiveTarget, isStable, isSink }) => {
  // Determine styles based on number properties
  let bgColor = "bg-slate-800";
  let borderColor = "border-slate-700";
  let textColor = "text-slate-300";
  let ringColor = "";

  if (isActiveSource) {
    bgColor = "bg-red-900/40";
    borderColor = "border-red-500";
    textColor = "text-red-100";
    ringColor = "ring-2 ring-red-500 ring-offset-1 ring-offset-slate-900";
  } else if (isActiveTarget) {
    bgColor = "bg-emerald-900/40";
    borderColor = "border-emerald-500";
    textColor = "text-emerald-100";
    ringColor = "ring-2 ring-emerald-500 ring-offset-1 ring-offset-slate-900";
  } else if (isSink) {
    bgColor = "bg-slate-900";
    borderColor = "border-slate-600 border-dashed";
    textColor = "text-slate-500";
  } else if (data.isPrime) {
    bgColor = "bg-blue-900/20";
    borderColor = "border-blue-500/30";
    textColor = "text-blue-300";
  } else if (data.isOne) {
    bgColor = "bg-slate-800/30";
    borderColor = "border-slate-800";
    textColor = "text-slate-600";
  } else {
    // Composite
    textColor = "text-amber-200";
    borderColor = "border-amber-700/30";
  }

  // Reduced size: w-7 h-6 (28px x 24px)
  return (
    <div className={`
      relative group flex items-center justify-center 
      w-7 h-6
      border rounded-[2px] transition-colors duration-100
      ${bgColor} ${borderColor} ${textColor} ${ringColor}
      select-none
    `}>
      <span className="text-[11px] font-mono font-bold truncate px-0.5 leading-none">
        {data.value}
      </span>
      
      {/* Tooltip / Factored form */}
      {!isSink && !data.isPrime && !data.isOne && !data.isZero && (
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 opacity-0 group-hover:opacity-100 transition-opacity z-50 pointer-events-none">
          <div className="bg-slate-900 text-[10px] text-white px-2 py-1 rounded border border-slate-600 font-mono whitespace-nowrap shadow-lg">
            {formatPretty(data)}
          </div>
        </div>
      )}
       
       {/* Tiny indicator for prime */}
       {data.isPrime && !isSink && (
         <div className="absolute top-0 right-0 w-1 h-1 bg-blue-500 rounded-full opacity-60"></div>
       )}
    </div>
  );
};