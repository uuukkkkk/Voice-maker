import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';

// Setup directories and caching helpers to store TTS audio files and conserve the 10 Requests/Day Free Tier quota
const CACHE_DIR = path.join(process.cwd(), '.tts-cache');
if (!fs.existsSync(CACHE_DIR)) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
}

function getCacheHash(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

function getCachedAudio(hash: string): string | null {
  const filePath = path.join(CACHE_DIR, `${hash}.txt`);
  if (fs.existsSync(filePath)) {
    try {
      console.log(`[TTS Cache] HIT - Serving cached audio for hash: ${hash}`);
      return fs.readFileSync(filePath, 'utf8');
    } catch (e) {
      console.warn(`[TTS Cache] Error reading cache file for hash ${hash}:`, e);
    }
  }
  return null;
}

function saveCachedAudio(hash: string, base64: string) {
  const filePath = path.join(CACHE_DIR, `${hash}.txt`);
  try {
    fs.writeFileSync(filePath, base64, 'utf8');
    console.log(`[TTS Cache] SAVED - Successfully cached audio for hash: ${hash}`);
  } catch (e) {
    console.warn(`[TTS Cache] Failed to write cache file for hash ${hash}:`, e);
  }
}

// Parse and load local environment files to make sure keys from Settings are loaded
function loadEnvKeys() {
  const envFiles = ['.env', '.env.local', '.env.development'];
  for (const envFile of envFiles) {
    try {
      const filePath = path.join(process.cwd(), envFile);
      if (fs.existsSync(filePath)) {
        const content = fs.readFileSync(filePath, 'utf8');
        for (const line of content.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const index = trimmed.indexOf('=');
          if (index > 0) {
            const key = trimmed.substring(0, index).trim();
            let value = trimmed.substring(index + 1).trim();
            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
              value = value.substring(1, value.length - 1);
            }
            
            // CRITICAL FIX: If value is empty or simply a placeholder, do not overwrite anything
            if (!value) continue;

            // Overwrite existing env keys because Settings keys written to .env/.env.local should prioritize over platform defaults
            process.env[key] = value;
          }
        }
      }
    } catch (err) {
      console.warn(`Could not load local env file ${envFile}:`, err);
    }
  }

  // Alias client-provided API key formats if needed
  if (!process.env.GEMINI_API_KEY && process.env.API_KEY) {
    process.env.GEMINI_API_KEY = process.env.API_KEY;
  }
}

// Initial load
loadEnvKeys();

const app = express();
const PORT = 3000;

// Apply JSON body parser with comfortable limits for scripts
app.use(express.json({ limit: '10mb' }));

// Helper to get a safe masked hint of the currently active API key for debugging
function getMaskedApiKey(overrideKey?: string): string {
  const key = overrideKey || process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  if (!key) return 'Not Defined (未設定)';
  if (key.length <= 8) return '**** (Short Key)';
  return `${key.substring(0, 6)}...${key.substring(key.length - 4)} (Length: ${key.length})`;
}

// Dynamically initializer for Google GenAI on every call to support live API key updates from Settings or client override
function getAI(customApiKey?: string): GoogleGenAI {
  loadEnvKeys();
  const key = customApiKey || process.env.GEMINI_API_KEY || process.env.API_KEY;
  if (!key) {
    throw new Error(
      '【APIキー未設定】Gemini APIキーが設定されていません。\n' +
      '画面右上の「Settings」(ギアアイコン ⚙️) から [GEMINI_API_KEY] または [API_KEY] に有効なAPIキーを設定してください。\n' +
      'またはルートディレクトリに「.env.local」ファイルを作成し、\n' +
      'GEMINI_API_KEY=あなたのキー\n' +
      'と記述してください。'
    );
  }
  
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// 1. Health check routing - extended to show currently active API Key mask
app.get('/api/health', (req, res) => {
  // Check if query or headers specify a custom client key
  const customKey = String(req.query.customApiKey || req.headers['x-custom-api-key'] || '');
  const keysWithHints = Object.keys(process.env).filter(k => k.includes('KEY') || k.includes('API') || k.includes('GEMINI'));
  res.json({ 
    status: 'ok', 
    serverTime: new Date().toISOString(),
    apiKeyHint: getMaskedApiKey(customKey),
    detectedEnvKeys: keysWithHints
  });
});

// Helper to uniformize error handling, especially for Gemini API quota/rate-limit issues
function handleBackendTtsError(error: any, res: any, defaultMsg: string) {
  const errString = String(error.message || '').toLowerCase() + ' ' + String(error.stack || '').toLowerCase() + ' ' + JSON.stringify(error).toLowerCase();
  
  const isQuota = errString.includes('429') || 
                  errString.includes('quota') || 
                  errString.includes('resource_exhausted') || 
                  errString.includes('rate limit') || 
                  errString.includes('exceeded') ||
                  (error.status && error.status === 'RESOURCE_EXHAUSTED');
  
  if (isQuota) {
    return res.status(429).json({
      error: `【Gemini API 429 Quota Exceeded】Google Gemini API (gemini-3.1-flash-tts) の無料利用枠制限（1回10リクエスト制限）に達しました。時間をおいて再試行するか、画面右上の「Settings」(ギアアイコン ⚙️) からご自身の有効キー [GEMINI_API_KEY] をご設定、または時間をおいて再度お試しください。`
    });
  }
  
  res.status(500).json({ error: error.message || defaultMsg });
}

// 2. AI Casting Director route (proxies old client-side Finder)
app.post('/api/cast', async (req, res) => {
  const { query, voices } = req.body;
  if (!query) {
    return res.status(400).json({ error: 'Query is required' });
  }

  try {
    const simplifiedVoices = voices.map((v: any) => ({
      name: v.name,
      gender: v.analysis.gender,
      pitch: v.analysis.pitch,
      characteristics: v.analysis.characteristics,
    }));

    const prompt = `
      You are an expert voice casting director.
      
      Available Voices Data:
      ${JSON.stringify(simplifiedVoices)}

      User Request: "${query}"

      IMPORTANT: any voice can do any accent or emotion by simply prompting for it in the director's note.

      Task:
      1. Select the top 3 voices from the available list that best match the user's request.
      2. Create a detailed System Instruction that defines the persona/character.
      3. Write a brief sample text paragraph (2-3 sentences).

      PROMPT STRUCTURE (Markdown):
      Ensure you use double newlines (\\n\\n) between sections so it renders correctly as markdown headers.

      ## Audio Profile
      Establishes a persona for the voice, defining a character identity, archetype and any other characteristics like age, background etc.
      
      ## Scene
      Sets the stage. Describes both the physical environment and the "vibe".
      
      ## Director's Notes
      Performance guidance where you can break down which instructions are important for your virtual talent to take note of. Examples are style, breathing, pacing, articulation and accent.
      
      ## Sample context
      Gives the model a contextual starting point, so your virtual actor enters the scene you set up naturally.
      
      ## Transcript
      The text that the model will speak out.
    `;

    const customApiKey = req.body.customApiKey || req.headers['x-custom-api-key'] || '';
    const response = await getAI(customApiKey).models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedVoices: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Array of exactly 3 voice names',
            },
            systemInstruction: {
              type: Type.STRING,
              description: 'System prompt. Formatted as Markdown with newlines.',
            },
            sampleText: {
              type: Type.STRING,
              description: 'Sample text',
            },
          },
        },
      },
    });

    const text = response.text || '{}';
    res.json(JSON.parse(text));
  } catch (error: any) {
    console.error('Casting Director Error:', error);
    res.status(500).json({ error: error.message || 'Casting analysis failed' });
  }
});

// 3. Single Speaker TTS Service
app.post('/api/tts', async (req, res) => {
  const { text, voiceName, customNote, customApiKey } = req.body;
  if (!text || !voiceName) {
    return res.status(400).json({ error: 'Text and voiceName are required' });
  }

  // Create a unique cache hash based on parameters
  const cacheKeyInput = `single:${voiceName}:${(customNote || '').trim()}:${text.trim()}`;
  const cacheHash = getCacheHash(cacheKeyInput);

  try {
    // Check cache first
    const cachedData = getCachedAudio(cacheHash);
    if (cachedData) {
      return res.json({ audio: cachedData, cached: true });
    }

    // Add custom directing instruction if available
    const promptText = customNote 
      ? `[Directing instruction: ${customNote}] Read the following text: ${text}`
      : text;

    const finalApiKey = customApiKey || req.headers['x-custom-api-key'] || '';
    const response = await getAI(finalApiKey).models.generateContent({
      model: 'gemini-3.1-flash-tts-preview',
      contents: [{ parts: [{ text: promptText }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('No audio data received from Gemini TTS API.');
    }

    // Save to server-side cache for future repeat hits
    saveCachedAudio(cacheHash, base64Audio);

    res.json({ audio: base64Audio, cached: false });
  } catch (error: any) {
    console.error('TTS Audio Generation Error:', error);
    handleBackendTtsError(error, res, 'Failed to generate audio sample');
  }
});

// 4. Multi-Speaker Custom Dialogue TTS Service
app.post('/api/multi-tts', async (req, res) => {
  const { lines, speaker1Voice, speaker2Voice, speakers, pacing, customApiKey } = req.body;

  if (!lines || !Array.isArray(lines) || lines.length === 0) {
    return res.status(400).json({ error: 'Dialogue lines are required' });
  }

  // Create a unique multi-speaker cache hash based on all dialogue configurations
  const simplifiedLines = lines.map((l: any) => `${l.role || 'speaker1'}:${(l.text || '').trim()}`).join('\n');
  const simplifiedSpeakers = (speakers || []).map((s: any) => `${s.id || ''}:${s.voiceName || ''}`).sort().join(',');
  const cacheKeyInput = `multi:${pacing || 'normal'}:${speaker1Voice || 'Autonoe'}:${speaker2Voice || 'Fenrir'}:${simplifiedSpeakers}:${simplifiedLines}`;
  const cacheHash = getCacheHash(cacheKeyInput);

  try {
    // Check cache first
    const cachedData = getCachedAudio(cacheHash);
    if (cachedData) {
      return res.json({ audio: cachedData, cached: true });
    }

    const isBrisk = pacing === 'brisk';
    const isRelaxed = pacing === 'relaxed';

    // To comply with Gemini's strict rule "the number of enabled_voices must equal 2", 
    // we dynamic map any arbitrary number of user speakers in the script down to exactly 'Speaker1' and 'Speaker2'.
    const uniqueRolesInLines = Array.from(new Set(lines.map((l: any) => l.role || 'speaker1')));

    const roleToSpeakerMap: Record<string, string> = {};
    uniqueRolesInLines.forEach((role, index) => {
      if (index === 0) {
        roleToSpeakerMap[role] = 'Speaker1';
      } else if (index === 1) {
        roleToSpeakerMap[role] = 'Speaker2';
      } else {
        // Fallback for 3+ characters: alternate them to fit the 2-speaker model
        roleToSpeakerMap[role] = (index % 2 === 0) ? 'Speaker1' : 'Speaker2';
      }
    });

    const getVoiceForRole = (roleId: string) => {
      if (speakers && Array.isArray(speakers)) {
        const found = speakers.find((s: any) => s.id === roleId);
        if (found && found.voiceName) return found.voiceName;
      }
      if (roleId === 'speaker1') return speaker1Voice || 'Autonoe';
      if (roleId === 'speaker2') return speaker2Voice || 'Fenrir';
      return 'Kore';
    };

    const speaker1ActiveVoice = uniqueRolesInLines[0] ? getVoiceForRole(uniqueRolesInLines[0]) : (speaker1Voice || 'Autonoe');
    const speaker2ActiveVoice = uniqueRolesInLines[1] ? getVoiceForRole(uniqueRolesInLines[1]) : (speaker2Voice || 'Fenrir');

    // Build the dynamic dialogue script lines using only Speaker1/Speaker2 cues
    const linesPrompt = lines.map((line: any) => {
      const rawRole = line.role || 'speaker1';
      const mappedSpeaker = roleToSpeakerMap[rawRole] || 'Speaker1';
      
      // Adjust pauses to keep under 2 minutes if brisk pacing is requested
      let cleanText = line.text;
      if (isBrisk) {
        // Brisk pacing: shorter, crisper pause for '……' to hit the sub-2min mark
        cleanText = cleanText.replace(/……/g, '、');
      } else if (isRelaxed) {
        // Relaxed pacing: deeper and longer pauses
        cleanText = cleanText.replace(/……/g, ', ... , ... , ');
      } else {
        // Normal pacing: standard cue/pause
        cleanText = cleanText.replace(/……/g, ', ... , ');
      }
      
      return `${mappedSpeaker}: ${cleanText}`;
    }).join('\n');

    let pacingInstruction = '';
    if (isBrisk) {
      pacingInstruction = `
        IMPORTANT VOICE DIRECTIVES (TIMING CONSTRAINTS):
        - The total dialogue MUST fit tightly within 2 minutes (120 seconds) total duration.
        - Speak clearly and fluently at a crisp, swift, and professional corporate video pitch (やや早口・プロフェッショナルでテキパキとした解説トーン).
        - Avoid long trailing silences or overly heavy pauses between dialogue lines. Transitions should be fast and tight.
      `;
    } else if (isRelaxed) {
      pacingInstruction = `
        VOICE DIRECTIVES:
        - Speak in a calm, highly deliberate, thoughtful, and unhurried manner (ゆったりとした聞き取りやすいスピード).
        - Express deep emotion, warm reassurance, and spacious pauses.
      `;
    } else {
      pacingInstruction = `
        VOICE DIRECTIVES:
        - Speak in a natural, moderate, comfortable standard corporate narration speed (標準的で心地よい速度).
        - Maintain professional clarity and reassuring confidence.
      `;
    }

    const finalPrompt = `
      Please convert the following Japanese dialogue script into speech.
      Read with natural emotional tones, appropriate pauses, and lifelike expressions.

      ${pacingInstruction}

      ${linesPrompt}
    `;

    // Always output exactly 2 configurations to appease the Gemini 3.1-flash-tts multi-speaker model restriction
    const speakerVoiceConfigs = [
      {
        speaker: 'Speaker1',
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: speaker1ActiveVoice },
        },
      },
      {
        speaker: 'Speaker2',
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: speaker2ActiveVoice },
        },
      },
    ];

    const finalApiKey = customApiKey || req.headers['x-custom-api-key'] || '';
    const response = await getAI(finalApiKey).models.generateContent({
      model: 'gemini-3.1-flash-tts-preview',
      contents: [{ parts: [{ text: finalPrompt }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: speakerVoiceConfigs,
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('No audio data received from Gemini Multi-Speaker TTS API.');
    }

    // Save to server-side cache for future repeats
    saveCachedAudio(cacheHash, base64Audio);

    res.json({ audio: base64Audio, cached: false });
  } catch (error: any) {
    console.error('Multi-TTS Audio Generation Error:', error);
    handleBackendTtsError(error, res, 'Failed to generate multi-speaker narration');
  }
});

// Server boot-up and Vite configuration
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Express and Vite server running on http://localhost:${PORT}`);
  });
}

start();
