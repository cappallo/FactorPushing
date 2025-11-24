import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Controls } from './components/Controls';
import { SimulationRow } from './components/SimulationRow';
import { analyzeNumber, getGreatestPrimeFactor } from './utils/math';
import { analyzeSequenceWithGemini } from './services/geminiService';
import { RowData, SimulationStatus, TargetStrategy } from './types';

// Helper to check if a value is "active" for simulation
const isValueActive = (val: number, treatOneAsActive: boolean) => {
    if (val === 0) return false;
    if (val === 1) return treatOneAsActive;
    // Composite check
    return !analyzeNumber(val).isPrime;
};

// Logic to compute the next row, condensing consecutive operations on the same cell
const computeNextRow = (lastRow: RowData, treatOneAsActive: boolean, strategy: TargetStrategy, hasSink: boolean) => {
    const vals = lastRow.map(d => d.value);
    const totalCells = vals.length;
    
    // If hasSink is true, the last cell is the sink and is NOT an active source candidate.
    // If hasSink is false, all cells are candidates.
    const activeCount = hasSink ? totalCells - 1 : totalCells;

    // Determine the best index to act upon based on the mode
    const getBestIndex = (currentVals: number[]) => {
        if (strategy === 'largest') {
            let maxVal = -1;
            let bestIdx = -1;
            for (let i = 0; i < activeCount; i++) {
                if (isValueActive(currentVals[i], treatOneAsActive)) {
                    if (currentVals[i] > maxVal) {
                        maxVal = currentVals[i];
                        bestIdx = i;
                    }
                }
            }
            return bestIdx;
        } else if (strategy === 'smallest') {
            let minVal = Infinity;
            let bestIdx = -1;
            for (let i = 0; i < activeCount; i++) {
                if (isValueActive(currentVals[i], treatOneAsActive)) {
                    if (currentVals[i] < minVal) {
                        minVal = currentVals[i];
                        bestIdx = i;
                    }
                }
            }
            return bestIdx;
        } else {
            // Standard mode: first active index
            for (let i = 0; i < activeCount; i++) {
                if (isValueActive(currentVals[i], treatOneAsActive)) {
                    return i;
                }
            }
            return -1;
        }
    };

    const activeIndex = getBestIndex(vals);

    if (activeIndex === -1) return null; // Stable state

    // If sink is on, we don't wrap modulo N if we are at the end of the active chain.
    // However, conceptually activeIndex is < activeCount.
    // If activeIndex is activeCount - 1 (the last active cell), it dumps into activeCount (the sink).
    // If not using sink, it wraps modulo activeCount.
    const targetIndex = hasSink ? activeIndex + 1 : (activeIndex + 1) % activeCount;
    
    // Condense steps: continue as long as activeIndex remains the correct choice
    let iterations = 0;
    while (iterations < 1000) { 
        const val = vals[activeIndex];
        const gpf = getGreatestPrimeFactor(val);
        
        vals[activeIndex] -= gpf;
        vals[targetIndex] += gpf;
        iterations++;

        // 1. Is source still active?
        if (!isValueActive(vals[activeIndex], treatOneAsActive)) {
            break;
        }
        
        // 2. Is it still the best candidate?
        const currentBest = getBestIndex(vals);
        if (currentBest !== activeIndex) {
            break;
        }
    }

    const newRow = vals.map(v => analyzeNumber(v));
    return {
        newRow,
        activeIndices: { source: activeIndex, target: targetIndex }
    };
};

const App: React.FC = () => {
  const [n, setN] = useState<number>(5);
  const [history, setHistory] = useState<RowData[]>([]);
  const [status, setStatus] = useState<SimulationStatus>(SimulationStatus.IDLE);
  const [activeIndices, setActiveIndices] = useState<{ source: number; target: number } | null>(null);
  const [treatOneAsActive, setTreatOneAsActive] = useState<boolean>(false);
  const [targetStrategy, setTargetStrategy] = useState<TargetStrategy>('first');
  const [hasSink, setHasSinkState] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [stepProgress, setStepProgress] = useState<number | null>(null);
  
  // AI Analysis State
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);

  // Refs for scrolling and state management
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const historySetRef = useRef<Set<string>>(new Set());

  // Initialize simulation
  const initialize = useCallback((size: number, useSink: boolean) => {
    const initialRow: RowData = Array.from({ length: size }, (_, i) => {
      const val = 2 * i + 1; // 1, 3, 5...
      return analyzeNumber(val);
    });
    
    if (useSink) {
        initialRow.push(analyzeNumber(0)); // Sink starts at 0
    }

    setHistory([initialRow]);
    setStatus(SimulationStatus.IDLE);
    historySetRef.current = new Set();
    historySetRef.current.add(JSON.stringify(initialRow.map(d => d.value)));
    setActiveIndices(null);
    setAiAnalysis(null);
    setStepProgress(null);
  }, []);

  useEffect(() => {
    initialize(n, hasSink);
  }, [n, hasSink, initialize]);

  // Wrapper for checkbox to reset sim when changed
  const setHasSink = (val: boolean) => {
      setHasSinkState(val);
      // Logic handled in useEffect dependency
  };

  // Scroll to bottom when history updates (only if not running in batch mode)
  useEffect(() => {
    if (status !== SimulationStatus.RUNNING && endRef.current) {
        endRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [history, status]);

  // Single Step Logic
  const performStep = useCallback(() => {
    setHistory(prev => {
      if (prev.length === 0) return prev;
      const lastRow = prev[prev.length - 1];
      
      const nextState = computeNextRow(lastRow, treatOneAsActive, targetStrategy, hasSink);
      
      if (!nextState) {
        setStatus(SimulationStatus.COMPLETED_STABLE);
        return prev;
      }

      const { newRow, activeIndices } = nextState;
      const rowKey = JSON.stringify(newRow.map(d => d.value));
      historySetRef.current.add(rowKey);
      
      setActiveIndices(activeIndices);
      return [...prev, newRow];
    });
  }, [treatOneAsActive, targetStrategy, hasSink]);

  // Handler for manual step
  const handleStep = () => {
    if (status === SimulationStatus.RUNNING) return;
    performStep();
  };

  // Run Loop (Batch Processing)
  useEffect(() => {
    if (status !== SimulationStatus.RUNNING) return;

    let isActive = true;
    let localHistory = [...history]; // Work on a copy
    let localActiveIndices = activeIndices;
    let animationFrameId: number;
    
    // NOTE: historySetRef is mutable and persists across renders, so we use it directly.

    const runBatch = () => {
      if (!isActive) return;

      const startTime = performance.now();
      let stepsThisFrame = 0;
      let stop = false;
      let finalStatus = SimulationStatus.RUNNING;

      // Process in chunks of up to 20ms to allow UI updates (progress bar)
      while (performance.now() - startTime < 20 && stepsThisFrame < 500) {
          if (localHistory.length >= 3000) {
              stop = true;
              finalStatus = SimulationStatus.COMPLETED_MAX_STEPS;
              break;
          }

          const lastRow = localHistory[localHistory.length - 1];
          const nextState = computeNextRow(lastRow, treatOneAsActive, targetStrategy, hasSink);

          // Stability Check
          if (!nextState) {
              stop = true;
              finalStatus = SimulationStatus.COMPLETED_STABLE;
              localActiveIndices = null;
              break;
          }

          const { newRow, activeIndices } = nextState;
          const rowKey = JSON.stringify(newRow.map(d => d.value));

          // Cycle Check
          if (historySetRef.current.has(rowKey)) {
              localHistory.push(newRow); // Push the cycling state so user sees it
              stop = true;
              finalStatus = SimulationStatus.COMPLETED_CYCLE;
              localActiveIndices = activeIndices;
              break;
          }

          historySetRef.current.add(rowKey);
          localHistory.push(newRow);
          localActiveIndices = activeIndices;
          stepsThisFrame++;
      }

      if (stop) {
          setHistory(localHistory);
          setActiveIndices(localActiveIndices);
          setStatus(finalStatus);
          setStepProgress(null);
      } else {
          setStepProgress(localHistory.length);
          animationFrameId = requestAnimationFrame(runBatch);
      }
    };

    animationFrameId = requestAnimationFrame(runBatch);

    return () => {
      isActive = false;
      cancelAnimationFrame(animationFrameId);
      // Save whatever progress we made if paused or unmounted
      if (status === SimulationStatus.RUNNING) { 
        setHistory(localHistory);
        setActiveIndices(localActiveIndices);
        setStepProgress(null);
      }
    };
  }, [status, treatOneAsActive, targetStrategy, hasSink]); // Re-run if status toggles to RUNNING

  // Stability monitor for single steps (Run loop handles its own checks)
  useEffect(() => {
      if (status === SimulationStatus.RUNNING) return;
      if (history.length === 0) return;

      const lastRow = history[history.length - 1];
      // Note: we only check active cells (excluding sink) for stability
      const activeCells = hasSink ? lastRow.slice(0, -1) : lastRow;
      const isStable = activeCells.every(c => !isValueActive(c.value, treatOneAsActive));
      
      // If we are IDLE but state is actually stable/cycle (e.g. from manual steps)
      if (status === SimulationStatus.IDLE) {
          if (isStable) {
             // Optional: auto-complete if manually stepped into stability? 
             // Better to let user click step and see "it does nothing" or handle in step logic.
             // The step logic already sets COMPLETED_STABLE if computeNextRow returns null.
          }
      }
  }, [history, status, treatOneAsActive, hasSink]);

  const handleRun = () => setStatus(SimulationStatus.RUNNING);
  const handlePause = () => setStatus(SimulationStatus.PAUSED);
  const handleReset = () => initialize(n, hasSink);

  const handleAnalyze = async () => {
    setIsAnalyzing(true);
    const result = await analyzeSequenceWithGemini(history, n);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  const lastRow = history.length > 0 ? history[history.length-1] : [];
  const currentSum = lastRow.reduce((acc, curr) => acc + curr.value, 0);
  const maxVal = lastRow.length > 0 ? Math.max(...lastRow.map(c => c.value)) : 0;

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-white font-sans overflow-hidden">
      
      <Controls 
        n={n} 
        setN={setN} 
        status={status} 
        onStep={handleStep} 
        onRun={handleRun} 
        onPause={handlePause}
        onReset={handleReset}
        onAnalyze={handleAnalyze}
        isAnalyzing={isAnalyzing}
        treatOneAsActive={treatOneAsActive}
        setTreatOneAsActive={setTreatOneAsActive}
        targetStrategy={targetStrategy}
        setTargetStrategy={setTargetStrategy}
        hasSink={hasSink}
        setHasSink={setHasSink}
        zoom={zoom}
        setZoom={setZoom}
      />

      {/* Main Content Area */}
      <div className="flex-1 relative overflow-hidden flex flex-col">
        
        {/* Visualization Canvas */}
        <div 
            ref={scrollContainerRef}
            className="flex-1 overflow-auto p-4 cursor-grab active:cursor-grabbing bg-slate-950/50"
        >
            {/* When Running, hide the grid and show progress overlay */}
            {status === SimulationStatus.RUNNING ? (
               <div className="flex flex-col items-center justify-center h-full text-slate-400 gap-4">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
                  <div className="text-xl font-medium text-emerald-100">Simulating...</div>
                  <div className="text-sm font-mono bg-slate-900 px-3 py-1 rounded border border-slate-700">
                    Step: {stepProgress ?? history.length}
                  </div>
               </div>
            ) : (
                <div 
                    style={{ 
                        transform: `scale(${zoom})`, 
                        transformOrigin: 'top left',
                        width: 'fit-content'
                    }}
                >
                    <div className="flex flex-col gap-0.5 min-w-max pb-20">
                        {history.map((row, idx) => (
                            <SimulationRow 
                                key={idx} 
                                data={row} 
                                rowIndex={idx} 
                                activeSourceIndex={activeIndices?.source}
                                activeTargetIndex={activeIndices?.target}
                                isLastRow={idx === history.length - 1}
                                hasSink={hasSink}
                            />
                        ))}
                        <div ref={endRef} className="h-4" />
                    </div>
                </div>
            )}
        </div>

        {/* Floating AI Analysis Panel */}
        {aiAnalysis && (
            <div className="absolute top-4 right-4 max-w-sm bg-slate-900/95 backdrop-blur shadow-2xl border border-purple-500/50 rounded-lg p-4 animate-fadeIn z-20">
                <div className="flex justify-between items-start mb-2">
                    <h3 className="text-purple-300 font-bold text-sm flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                        </svg>
                        Gemini Insight
                    </h3>
                    <button onClick={() => setAiAnalysis(null)} className="text-slate-500 hover:text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>
                <p className="text-slate-200 text-xs leading-relaxed font-light">
                    {aiAnalysis}
                </p>
            </div>
        )}
      </div>

      {/* Footer Stats Bar */}
      <div className="h-8 bg-slate-900 border-t border-slate-700 flex items-center px-4 justify-between text-[10px] md:text-xs font-mono text-slate-400 select-none">
         <div className="flex items-center gap-4">
             <div>Status: <span className={status === SimulationStatus.RUNNING ? "text-emerald-400" : "text-white"}>{status}</span></div>
             <div className="hidden md:block text-slate-600">|</div>
             <div>Steps: <span className="text-white">{status === SimulationStatus.RUNNING ? (stepProgress ?? history.length) : (history.length - 1)}</span></div>
             <div className="hidden md:block text-slate-600">|</div>
             <div>Sum: <span className="text-blue-300">{currentSum}</span></div>
             <div className="hidden md:block text-slate-600">|</div>
             <div>Max: <span className="text-amber-300">{maxVal}</span></div>
         </div>
         <div className="flex items-center gap-2">
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-blue-500/50"></div>Prime</span>
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-amber-500/50"></div>Composite</span>
            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-slate-500/50"></div>One</span>
            {hasSink && <span className="flex items-center gap-1"><div className="w-2 h-2 border border-dashed border-slate-500 bg-slate-900"></div>Sink</span>}
         </div>
      </div>
    </div>
  );
};

export default App;