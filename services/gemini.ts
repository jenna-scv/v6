
import { GoogleGenAI, Type } from "@google/genai";
import { Review, AnalysisResult } from '../types';

export const analyzeReviews = async (
  currentReviews: Review[], 
  previousReviews: Review[],
  clientName: string, 
  targetPeriod: { year: number, quarter: number }
): Promise<AnalysisResult> => {
  // Ensure the AI client is initialized exactly as required by the SDK guidelines
  // and created right before the call to pick up the most recent key state.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const today = new Date();
  
  const targetData = currentReviews.slice(0, 40).map(r => `[${r.rating} Stars] "${r.text}"`).join("\n");
  const historyData = previousReviews.slice(0, 20).map(r => `[${r.rating} Stars] "${r.text}"`).join("\n");

  const prompt = `
    You are a Senior Reputation Manager at Brindle Digital.
    Current Date: ${today.toDateString()}
    Reporting Period: Q${targetPeriod.quarter} ${targetPeriod.year}
    Client: "${clientName}"

    INSTRUCTIONS:
    Analyze these reviews for an apartment complex. 
    1. Focus on specific staff mentions or maintenance trends.
    2. The tone should be professional, data-driven, and "Brindle-style".

    Current Reviews:
    ${targetData || "None."}

    Recent History:
    ${historyData || "None."}
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            trends: { type: Type.ARRAY, items: { type: Type.STRING } },
            opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
            wins: { type: Type.ARRAY, items: { type: Type.STRING } },
            executiveSummary: { type: Type.ARRAY, items: { type: Type.STRING } },
            seoImpact: { type: Type.STRING },
            quotes: { 
              type: Type.ARRAY, 
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  text: { type: Type.STRING },
                  author: { type: Type.STRING }
                },
                required: ["category", "text", "author"]
              }
            },
            emailContent: {
              type: Type.OBJECT,
              properties: {
                feedbackHighlights: { type: Type.STRING },
                opportunities: { type: Type.STRING }
              },
              required: ["feedbackHighlights", "opportunities"]
            }
          },
          required: ["trends", "opportunities", "wins", "executiveSummary", "seoImpact", "quotes", "emailContent"]
        },
        temperature: 0.4,
      }
    });

    const text = response.text;
    if (!text) throw new Error("The AI returned an empty response.");

    return JSON.parse(text);
  } catch (error: any) {
    console.error("Gemini Analysis Error:", error);
    
    // Recovery Logic: If the error is specifically about the API Key
    if (error.message?.includes("API Key not found") || 
        error.message?.includes("API key not valid") || 
        error.message?.includes("Requested entity was not found")) {
      
      if (typeof window !== 'undefined' && (window as any).aistudio) {
        await (window as any).aistudio.openSelectKey();
      }
    }

    throw error;
  }
};
