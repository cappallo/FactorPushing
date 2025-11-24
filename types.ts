export interface Factor {
  prime: number;
  power: number;
}

export interface NumberData {
  value: number;
  factors: Factor[];
  isPrime: boolean;
  isOne: boolean;
  isZero: boolean;
}

export type RowData = NumberData[];

export enum SimulationStatus {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  PAUSED = 'PAUSED',
  COMPLETED_STABLE = 'COMPLETED_STABLE',
  COMPLETED_CYCLE = 'COMPLETED_CYCLE',
  COMPLETED_MAX_STEPS = 'COMPLETED_MAX_STEPS',
}

export interface SimulationState {
  history: RowData[];
  status: SimulationStatus;
  stepCount: number;
  cycleDetectedAt?: number;
}

export type TargetStrategy = 'first' | 'largest' | 'smallest';
