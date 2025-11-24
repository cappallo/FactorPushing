import { GoogleGenAI } from "@google/genai";
import { RowData } from "../types";

// Note: In a real app, strict environment variable handling would be robust.
// We assume process.env.API_KEY is available as per instructions.

const getAIClient = () => {
  if (!process.env.API_KEY) {
    console.warn("Gemini API Key is missing.");
    return null;
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

export const analyzeSequenceWithGemini = async (history: RowData[], n: number): Promise<string> => {
  const client = getAIClient();
  if (!client) {
    return "API Key missing. Please configure your environment.";
  }

  // Construct a prompt describing the math problem
  const currentRow = history[history.length - 1];
  const rowValues = currentRow.map(c => c.value).join(", ");
  
  const prompt = `
    I am running a mathematical simulation. 
    There are ${n} cells. The values started at odd numbers 1, 3, 5...
    Rule: Find the first non-prime/non-1 number x, subtract its greatest prime factor (gpf), and add that gpf to the next cell (wrapping around).
    
    Current Step: ${history.length - 1}
    Current Values: [${rowValues}]
    
    Please provide a brief, insightful mathematical analysis of this state. 
    1. Is it close to stabilizing (all primes/1s)?
    2. Do you see any interesting cycles or growth patterns?
    3. What is the sum of the row, and is it invariant? (Hint: It should be invariant).
    
    Keep the response concise (under 100 words).
  `;

  try {
    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Failed to retrieve AI analysis. Please check your API key and connection.";
  }
};