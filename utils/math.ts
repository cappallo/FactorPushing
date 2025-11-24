import { Factor, NumberData } from '../types';

// Simple trial division for factorization suitable for frontend demo numbers.
// Returns an array of Factors.
export const getPrimeFactors = (n: number): Factor[] => {
  if (n <= 1) return [];
  
  const factors: Factor[] = [];
  let d = 2;
  let temp = n;

  while (d * d <= temp) {
    if (temp % d === 0) {
      let count = 0;
      while (temp % d === 0) {
        count++;
        temp /= d;
      }
      factors.push({ prime: d, power: count });
    }
    d++;
  }
  if (temp > 1) {
    factors.push({ prime: temp, power: 1 });
  }
  return factors;
};

export const getGreatestPrimeFactor = (n: number): number => {
  if (n === 0) return 0;
  if (n === 1) return 1; // Per problem statement
  const factors = getPrimeFactors(n);
  if (factors.length === 0) return n; // Should not happen for n > 1
  return factors[factors.length - 1].prime;
};

export const analyzeNumber = (n: number): NumberData => {
  const factors = getPrimeFactors(n);
  const isZero = n === 0;
  const isOne = n === 1;
  // A number is prime if it has exactly one factor with power 1, and that factor is itself.
  // Or simply, checks if factors.length === 1 and power === 1.
  const isPrime = !isZero && !isOne && (factors.length === 1 && factors[0].power === 1);

  return {
    value: n,
    factors,
    isPrime,
    isOne,
    isZero
  };
};

export const formatFactorization = (data: NumberData): string => {
  if (data.isZero) return "0";
  if (data.isOne) return "1";
  if (data.isPrime) return `${data.value}`;
  
  return data.factors
    .map(f => f.power > 1 ? `${f.prime}²` /* Simple superscript logic could go here */ : `${f.prime}`)
    .map(s => s.replace(/2$/, '²').replace(/3$/, '³').replace(/([0-9]+)$/, '^{$1}')) // basic latex-ish visually
    .join(' × ');
};

// Better superscript function for display
export const renderSuperscript = (num: number): string => {
  const supers = "⁰¹²³⁴⁵⁶⁷⁸⁹";
  return num.toString().split('').map(d => supers[parseInt(d)]).join('');
};

export const formatPretty = (data: NumberData): string => {
   if (data.isZero) return "0";
   if (data.isOne) return "1";
   if (data.isPrime) return `${data.value}`;
   
   return data.factors
     .map(f => f.power > 1 ? `${f.prime}${renderSuperscript(f.power)}` : `${f.prime}`)
     .join(' × ');
};