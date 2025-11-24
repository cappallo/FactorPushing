import React from 'react';
import { SimulationStatus, TargetStrategy } from '../types';

interface ControlsProps {
  n: number;
  setN: (n: number) => void;
  status: SimulationStatus;
  onStep: () => void;
  onRun: () => void;
  onPause: () => void;
  onReset: () => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  treatOneAsActive: boolean;
  setTreatOneAsActive: (val: boolean) => void;
  targetStrategy: TargetStrategy;
  setTargetStrategy: (val: TargetStrategy) => void;
  hasSink: boolean;
  setHasSink: (val: boolean) => void;
  zoom: number;
  setZoom: (z: number) => void;
}

export const Controls: React.FC<ControlsProps> = ({
  n,
  setN,
  status,
  onStep,
  onRun,
  onPause,
  onReset,
  onAnalyze,
  isAnalyzing,
  treatOneAsActive,
  setTreatOneAsActive,
  targetStrategy,
  setTargetStrategy,
  hasSink,
  setHasSink,
  zoom,
  setZoom
}) => {
  const isRunning = status === SimulationStatus.RUNNING;
  const isFinished = 
    status === SimulationStatus.COMPLETED_STABLE || 
    status === SimulationStatus.COMPLETED_CYCLE ||
    status === SimulationStatus.COMPLETED_MAX_STEPS;

  return (
    <div className="z-30 bg-slate-900 border-b border-slate-700 shadow-md p-2">
      <div className="w-full flex flex-col xl:flex-row items-center justify-between gap-3 px-2">
        
        {/* Input Section */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label htmlFor="n-input" className="text-slate-300 font-medium text-sm">N:</label>
            <input
              id="n-input"
              type="number"
              min="2"
              max="50"
              value={n}
              onChange={(e) => setN(Math.max(2, Math.min(100, parseInt(e.target.value) || 2)))}
              disabled={status !== SimulationStatus.IDLE && status !== SimulationStatus.COMPLETED_STABLE && status !== SimulationStatus.COMPLETED_CYCLE && status !== SimulationStatus.COMPLETED_MAX_STEPS} 
              className="bg-slate-800 border border-slate-600 text-white px-2 py-1 rounded w-16 text-center text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50"
            />
          </div>

          <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
             <input 
                 id="treat-one-active"
                 type="checkbox"
                 checked={treatOneAsActive}
                 onChange={(e) => setTreatOneAsActive(e.target.checked)}
                 disabled={isRunning}
                 className="w-3 h-3 rounded border-slate-600 bg-slate-800 text-blue-600 focus:ring-blue-500 cursor-pointer"
             />
             <label htmlFor="treat-one-active" className={`text-xs select-none cursor-pointer ${isRunning ? 'text-slate-500' : 'text-slate-300'}`}>
                 Act on 1s
             </label>
          </div>

          <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
             <input 
                 id="has-sink"
                 type="checkbox"
                 checked={hasSink}
                 onChange={(e) => setHasSink(e.target.checked)}
                 disabled={isRunning}
                 className="w-3 h-3 rounded border-slate-600 bg-slate-800 text-purple-600 focus:ring-purple-500 cursor-pointer"
             />
             <label htmlFor="has-sink" className={`text-xs select-none cursor-pointer ${isRunning ? 'text-slate-500' : 'text-slate-300'}`}>
                 Sink
             </label>
          </div>

          <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
            <label htmlFor="strategy-select" className="text-xs text-slate-400">Strategy:</label>
            <select
                id="strategy-select"
                value={targetStrategy}
                onChange={(e) => setTargetStrategy(e.target.value as TargetStrategy)}
                disabled={isRunning}
                className="bg-slate-800 border border-slate-600 text-white text-xs py-1 pl-1 pr-6 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-50 disabled:text-slate-500"
            >
                <option value="first">First Active</option>
                <option value="largest">Target Largest</option>
                <option value="smallest">Target Smallest</option>
            </select>
          </div>
          
           {/* Zoom Control */}
           <div className="flex items-center gap-2 border-l border-slate-700 pl-3">
            <span className="text-xs text-slate-400">Zoom:</span>
            <input 
              type="range" 
              min="0.2" 
              max="4" 
              step="0.1" 
              value={zoom}
              onChange={(e) => setZoom(parseFloat(e.target.value))}
              className="w-24 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            />
            <span className="text-xs text-slate-500 w-8 text-right">{Math.round(zoom * 100)}%</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onReset}
            className="px-3 py-1 bg-slate-700 hover:bg-slate-600 text-white text-sm rounded font-medium transition-colors"
          >
            Reset
          </button>
          
          <button
            onClick={onStep}
            disabled={isRunning || isFinished}
            className="px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm rounded font-medium transition-colors"
          >
            Step
          </button>

          {!isRunning ? (
            <button
              onClick={onRun}
              disabled={isFinished}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm rounded font-medium transition-colors flex items-center gap-1"
            >
              <span>Run</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
          ) : (
             <button
              onClick={onPause}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white text-sm rounded font-medium transition-colors flex items-center gap-1"
            >
              <span>Pause</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </button>
          )}

          <button
             onClick={onAnalyze}
             disabled={isAnalyzing}
             className="ml-2 px-3 py-1 bg-purple-700 hover:bg-purple-600 disabled:bg-purple-900 disabled:opacity-70 text-white text-sm rounded font-medium transition-colors flex items-center gap-1 border border-purple-500"
          >
            {isAnalyzing ? (
               <svg className="animate-spin h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
               </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            )}
            <span className="hidden sm:inline">AI Insight</span>
            <span className="sm:hidden">AI</span>
          </button>

        </div>
      </div>
    </div>
  );
};