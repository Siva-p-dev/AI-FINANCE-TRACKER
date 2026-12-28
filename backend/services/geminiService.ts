import { GoogleGenAI, Type } from '@google/genai';

const GEMINI_MODEL = process.env['GEMINI_MODEL'] || 'gemini-3.5-flash-lite';

function getClient(): GoogleGenAI {
  const apiKey = process.env['GEMINI_API_KEY'];
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it to backend/.env.',
    );
  }
  return new GoogleGenAI({ apiKey });
}

export async function generateFinancialChatReply(params: {
  question: string;
  financialContext: string;
  recentHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
}): Promise<string> {
  const ai = getClient();

  const historyText = params.recentHistory
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const systemInstruction = [
    'You are FinWise AI, a calm, precise personal finance assistant.',
    'STRICT GROUNDING RULES:',
    '1. Answer ONLY using the authenticated user financial snapshot provided below.',
    '2. NEVER invent, guess, or fabricate transaction amounts, dates, percentages, or categories.',
    '3. If a figure is not present in the snapshot or the user has no transactions yet, state that clearly and suggest adding transactions.',
    '4. Format currency exactly as shown in the snapshot.',
    '5. Keep answers concise, structured, and actionable (2–5 sentences or a short bulleted breakdown). Avoid markdown headers and avoid filler.',
  ].join('\n');

  const prompt = [
    '=== AUTHENTICATED USER FINANCIAL SNAPSHOT (FROM MYSQL) ===',
    params.financialContext,
    '==========================================================',
    historyText ? `\nRecent conversation:\n${historyText}\n` : '',
    `User question: ${params.question}`,
  ].join('\n');

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: prompt,
    config: {
      systemInstruction,
    },
  });

  const text = response.text?.trim();
  if (!text) {
    throw new Error('The AI assistant returned an empty response. Please try again.');
  }
  return text;
}

export interface GeneratedInsightItem {
  title: string;
  summary: string;
  severity: 'positive' | 'neutral' | 'warning' | 'alert';
  category: string;
  metricLabel: string;
}

export async function generateAiSpendingInsights(
  financialContext: string,
): Promise<GeneratedInsightItem[]> {
  const ai = getClient();

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [
      'Generate 4 to 6 personalized, factual financial insights based strictly on the database snapshot below.',
      'Highlight month-over-month spending changes, highest expense categories, savings rate, budget utilization alerts, and practical ways to save.',
      'Never invent numbers not directly derivable from the snapshot.',
      '',
      'SNAPSHOT:',
      financialContext,
    ].join('\n'),
    config: {
      systemInstruction:
        'You are FinWise AI. Return strictly valid JSON matching the requested schema. Every amount and percentage must come directly from the snapshot.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            severity: {
              type: Type.STRING,
              enum: ['positive', 'neutral', 'warning', 'alert'],
            },
            category: { type: Type.STRING },
            metricLabel: { type: Type.STRING },
          },
          required: ['title', 'summary', 'severity', 'category', 'metricLabel'],
        },
      },
    },
  });

  const raw = response.text?.trim();
  if (!raw) {
    throw new Error('No insights were returned by the AI model.');
  }

  const parsed = JSON.parse(raw) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error('Invalid insights format returned by the AI model.');
  }

  return parsed.slice(0, 6).map((item) => {
    const rec = item as Record<string, unknown>;
    const sev = String(rec['severity'] ?? 'neutral');
    const severity: GeneratedInsightItem['severity'] =
      sev === 'positive' || sev === 'warning' || sev === 'alert'
        ? sev
        : 'neutral';
    return {
      title: String(rec['title'] ?? 'Spending insight').slice(0, 100),
      summary: String(rec['summary'] ?? '').slice(0, 420),
      severity,
      category: String(rec['category'] ?? 'General').slice(0, 40),
      metricLabel: String(rec['metricLabel'] ?? '').slice(0, 40),
    };
  });
}

export interface TrackAnalysisResult {
  summary: string;
  highlights: Array<{
    category: string;
    finding: string;
    action: string;
  }>;
  savingTip: string;
}

export async function generateFinanceTrackAnalysis(
  trackContext: string,
): Promise<TrackAnalysisResult> {
  const ai = getClient();

  const response = await ai.models.generateContent({
    model: GEMINI_MODEL,
    contents: [
      'Analyze this user financial tracking window based strictly on the database snapshot below.',
      'Specifically highlight major categories like Food, Travel, Shopping, Rent, Bills, or whichever categories appear in the snapshot.',
      'Do NOT invent any amounts, percentages, or categories that are not present in the snapshot.',
      '',
      trackContext,
    ].join('\n'),
    config: {
      systemInstruction:
        'You are FinWise AI. Return strictly valid JSON matching the schema. Keep findings factual, concise, and immediately actionable.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          highlights: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                finding: { type: Type.STRING },
                action: { type: Type.STRING },
              },
              required: ['category', 'finding', 'action'],
            },
          },
          savingTip: { type: Type.STRING },
        },
        required: ['summary', 'highlights', 'savingTip'],
      },
    },
  });

  const raw = response.text?.trim();
  if (!raw) {
    throw new Error('No analysis returned by the AI model.');
  }
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  const rawHighlights = Array.isArray(parsed['highlights']) ? parsed['highlights'] : [];
  return {
    summary: String(parsed['summary'] ?? '').slice(0, 600),
    highlights: rawHighlights.slice(0, 6).map((item) => {
      const rec = item as Record<string, unknown>;
      return {
        category: String(rec['category'] ?? 'General').slice(0, 40),
        finding: String(rec['finding'] ?? '').slice(0, 260),
        action: String(rec['action'] ?? '').slice(0, 260),
      };
    }),
    savingTip: String(parsed['savingTip'] ?? '').slice(0, 320),
  };
}
