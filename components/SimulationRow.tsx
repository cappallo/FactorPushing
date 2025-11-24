import React from 'react';
import { RowData } from '../types';
import { Cell } from './Cell';

interface SimulationRowProps {
  data: RowData;
  rowIndex: number;
  activeSourceIndex?: number;
  activeTargetIndex?: number;
  isLastRow: boolean;
  hasSink?: boolean;
}

// Optimized for tighter packing
export const SimulationRow: React.FC<SimulationRowProps> = ({ 
  data, 
  rowIndex, 
  activeSourceIndex, 
  activeTargetIndex,
  isLastRow,
  hasSink
}) => {
  return (
    <div className="flex items-center hover:bg-white/5 transition-colors duration-75 rounded px-1">
      <div className="w-8 text-right mr-2 text-[9px] text-slate-600 font-mono select-none">
        {rowIndex}
      </div>
      <div className="flex flex-wrap gap-0.5">
        {data.map((cellData, idx) => (
          <Cell 
            key={idx} 
            data={cellData}
            isActiveSource={isLastRow && idx === activeSourceIndex}
            isActiveTarget={isLastRow && idx === activeTargetIndex}
            isStable={false}
            isSink={hasSink && idx === data.length - 1}
          />
        ))}
      </div>
    </div>
  );
};