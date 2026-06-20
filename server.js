require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const app = express();
app.use(cors());
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function getFighterStats(fighterName) {
  const headers = {
    'x-rapidapi-key': process.env.RAPIDAPI_KEY,
    'x-rapidapi-host': 'ufc-api5.p.rapidapi.com'
  };
  const name = fighterName.trim();
  const attempts = [
    { url: 'https://ufc-api5.p.rapidapi.com/api/v1/fighters', params: { name } },
    { url: 'https://ufc-api5.p.rapidapi.com/api/v1/search',   params: { query: name } },
  ];
  for (const attempt of attempts) {
    try {
      const response = await axios.get(attempt.url, { params: attempt.params, headers });
      if (response.data) return response.data;
    } catch (error) {
      console.error(`UFC API Error for "${name}":`, error.response?.status);
    }
  }
  return null;
}

// Robustly extract JSON from whatever Gemini returns,
// even if it wraps it in markdown fences or adds preamble text
function extractJSON(raw) {
  // 1. Try parsing directly
  try { return JSON.parse(raw); } catch {}

  // 2. Strip ```json ... ``` or ``` ... ``` fences
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenced) {
    try { return JSON.parse(fenced[1].trim()); } catch {}
  }

  // 3. Find the first { ... } block in the string
  const start = raw.indexOf('{');
  const end   = raw.lastIndexOf('}');
  if (start !== -1 && end !== -1) {
    try { return JSON.parse(raw.slice(start, end + 1)); } catch {}
  }

  throw new Error('Could not extract valid JSON from Gemini response');
}

app.post('/api/analyze', async (req, res) => {
  const { fighter1, fighter2, context } = req.body;
  if (!fighter1 || !fighter2) return res.status(400).json({ error: 'Both fighter names are required' });

  try {
    const [stats1, stats2] = await Promise.all([getFighterStats(fighter1), getFighterStats(fighter2)]);

    const statsData = `
Fighter 1 (${fighter1}): ${stats1 ? JSON.stringify(stats1).substring(0, 300) : 'stats unavailable'}
Fighter 2 (${fighter2}): ${stats2 ? JSON.stringify(stats2).substring(0, 300) : 'stats unavailable'}
${context ? `Context: ${context}` : ''}`.trim();

    // Very explicit prompt with a concrete filled-in example so Gemini knows exactly what to return
    const prompt = `You are a UFC analyst. Analyze ${fighter1} vs ${fighter2}.

${statsData}

Return ONLY a JSON object. No explanation, no markdown, no backticks. Just the raw JSON.

Example of the exact format required:
{
  "analysis": {
    "striking": "Fighter A has sharper hands and better footwork. Fighter B relies on power shots.",
    "grappling": "Fighter B dominates on the mat with elite wrestling. Fighter A prefers to keep it standing.",
    "keyAdvantages": "Fighter A: speed and combinations. Fighter B: takedown offense and top control.",
    "prediction": "Fighter B wins by R3 submission."
  },
  "radarStats": {
    "fighter1": { "striking": 85, "grappling": 72, "stamina": 80, "defense": 78 },
    "fighter2": { "striking": 70, "grappling": 93, "stamina": 88, "defense": 85 }
  },
  "probabilities": {
    "fighter1": 38,
    "fighter2": 62
  }
}

Now write the real analysis for ${fighter1} vs ${fighter2}. All stat values 1-100. Probabilities sum to 100. Return only the JSON object.`;

    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    const raw = result.response.text().trim();

    console.log('--- Gemini raw response ---');
    console.log(raw.substring(0, 500));
    console.log('---');

    const parsed = extractJSON(raw);

    // Validate the shape we need
    if (!parsed.analysis || !parsed.radarStats || !parsed.probabilities) {
      throw new Error(`Missing fields in response. Got keys: ${Object.keys(parsed).join(', ')}`);
    }

    res.json({
      success: true,
      fighter1: { name: fighter1, stats: stats1 },
      fighter2: { name: fighter2, stats: stats2 },
      analysis:      parsed.analysis,
      radarStats:    parsed.radarStats,
      probabilities: parsed.probabilities,
    });

  } catch (error) {
    console.error('Analysis error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/health', (req, res) => res.json({ status: 'running' }));

app.listen(process.env.PORT || 3000, () => {
  console.log(`UFC Fight Analyst on port ${process.env.PORT || 3000}`);
});