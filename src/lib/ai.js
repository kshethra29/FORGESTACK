import { genAI } from './gemini';
import { supabase } from './supabase';

const PROVIDER = import.meta.env.VITE_AI_PROVIDER || 'gemini';
const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;

/**
 * Analyzes spreadsheet rows to identify column mapping using AI.
 * First attempts to use a Supabase Edge Function (Backend logic).
 * Falls back to local AI processing if the function fails or is not deployed.
 */
export async function analyzeSpreadsheetSchema(sampleRows) {
  // 1. Try calling the Supabase Edge Function (Backend Logic)
  try {
    const { data, error } = await supabase.functions.invoke('analyze-attendance', {
      body: { sampleRows }
    });

    if (error) throw error;
    if (data) return data;
  } catch (backendError) {
    console.warn("Backend Edge Function failed or not deployed. Falling back to local AI logic.", backendError);
  }

  // 2. Fallback to Local AI Logic (Frontend Logic)
    const prompt = `
    Analyze the following rows from a spreadsheet containing student attendance data.
    The first few rows might be empty or contain irregular headers.
    
    CRITICAL TASKS:
    1. Identify the index (0-based) of the column containing the Student Name.
    2. Identify the index (0-based) of the column containing the USN (University Serial Number).
    3. Identify all session/attendance columns. 
    4. For each session column, infer the date. 
       - Some headers might be valid dates (e.g., "05/10/2024").
       - Some might be Excel serial dates (numbers like 46238).
       - Some might be empty or just say "Session 1".
       - If dates are missing or ambiguous, use the provided Schedule Context: "${sampleRows.scheduleContext || 'Not provided'}".
       - If you infer a date based on the schedule, mark it as "inferred".

    Return JSON format strictly matching this schema:
    {
      "headerRowIndex": integer,
      "nameColIndex": integer,
      "usnColIndex": integer,
      "sessionColumns": [
        { 
          "index": integer, 
          "originalHeader": string|number|null, 
          "isSerialDate": boolean, 
          "suggestedDate": "YYYY-MM-DD" | null,
          "inferenceReason": string | null
        }
      ]
    }

    Here is the data (array of arrays):
    ${JSON.stringify(sampleRows.data || sampleRows)}
  `;

  if (PROVIDER === 'openrouter') {
    if (!OPENROUTER_API_KEY || OPENROUTER_API_KEY === 'YOUR_OPENROUTER_API_KEY_HERE') {
      throw new Error("OpenRouter API key is missing or invalid. Please check your .env.local file.");
    }

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        "model": "openrouter/free",
        "max_tokens": 8000,
        "messages": [
          {
            "role": "user",
            "content": prompt + "\n\nCRITICAL INSTRUCTION: Return ONLY the raw JSON object. Do not include any introductory or concluding text. Do not wrap it in markdown block quotes."
          }
        ]
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`OpenRouter Error: ${response.status} - ${errText}`);
    }

    const resData = await response.json();
    let rawContent = resData.choices?.[0]?.message?.content;
    
    if (!rawContent) {
      throw new Error(`OpenRouter returned empty content.`);
    }
    
    const firstBrace = rawContent.indexOf('{');
    const lastBrace = rawContent.lastIndexOf('}');
    
    if (firstBrace !== -1 && lastBrace !== -1 && lastBrace >= firstBrace) {
      rawContent = rawContent.substring(firstBrace, lastBrace + 1);
    }

    return JSON.parse(rawContent);
  } else {
    const model = genAI.getGenerativeModel({ 
      model: "gemini-1.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
      }
    });

    const result = await model.generateContent(prompt);
    return JSON.parse(result.response.text());
  }
}
