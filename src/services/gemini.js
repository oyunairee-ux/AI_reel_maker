import { GoogleGenAI } from '@google/genai';

const API_KEY = (process.env.REACT_APP_GEMINI_API_KEY || '').trim();

const ai = API_KEY ? new GoogleGenAI({ apiKey: API_KEY }) : null;

const MODELS = {
  text: 'gemini-2.5-flash',
  image: 'gemini-2.5-flash-image',
  tts: 'gemini-2.5-flash-preview-tts',
};

export const IMAGE_MODELS = [
  { id: 'gemini-2.5-flash-image', label: 'Gemini 2.5 Flash Image' },
  { id: 'gemini-3-pro-image-preview', label: 'Gemini 3 Pro Image' },
];

export const GEMINI_TTS_VOICES = [
  { id: 'Aoede', name: 'Aoede', tone: 'Breezy, conversational, and intelligent', gender: 'Female' },
  { id: 'Callirrhoe', name: 'Callirrhoe', tone: 'Easy-going, clear, and articulate', gender: 'Female' },
  { id: 'Charon', name: 'Charon', tone: 'Informative, calm, and assured', gender: 'Male' },
  { id: 'Fenrir', name: 'Fenrir', tone: 'Excitable, warm, and approachable', gender: 'Male' },
  { id: 'Kore', name: 'Kore', tone: 'Firm, neutral, and professional', gender: 'Female' },
  { id: 'Leda', name: 'Leda', tone: 'Youthful, professional, and composed', gender: 'Female' },
  { id: 'Orus', name: 'Orus', tone: 'Firm, mature, and resonant', gender: 'Male' },
  { id: 'Puck', name: 'Puck', tone: 'Upbeat, friendly, and energetic (Default)', gender: 'Male' },
  { id: 'Zephyr', name: 'Zephyr', tone: 'Bright, perky, and enthusiastic', gender: 'Female' },
];

/**
 * Load the script-generation prompt from public/prompt_script.txt.
 * The file should contain {{MOVIE_IDEA}} as a placeholder for the user's idea.
 */
async function loadPromptTemplate() {
  const res = await fetch('/prompt_script.txt');
  if (!res.ok) throw new Error('Failed to load prompt_script.txt');
  return res.text();
}

/**
 * Generate a JSON array of scenes from a movie idea.
 * @param {string} movieIdea - The user's movie idea/script idea
 * @returns {Promise<Array<{sceneNumber: number, description: string, narration: string}>>}
 */
export async function generateScenes(movieIdea) {
  if (!ai) throw new Error('API key not configured');
  const template = await loadPromptTemplate();
  const prompt = template.replace(/\{\{MOVIE_IDEA\}\}/g, movieIdea.trim());
  const response = await ai.models.generateContent({
    model: MODELS.text,
    contents: [{ parts: [{ text: prompt }] }],
  });
  const text = response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('No response from Gemini');
  const parsed = JSON.parse(text.replace(/```json\n?|\n?```/g, '').trim());
  return Array.isArray(parsed) ? parsed : [parsed];
}

/**
 * Generate an image from a description using Imagen/Gemini image model.
 *
 * PROMPT CONSTRUCTION:
 * 1. Text prompt: We instruct the model that reference images may be provided (image 1, 2, 3).
 * 2. If the description references "image 1", "image 2", or "image 3", we include the corresponding
 *    anchor images in the API call, in that order (1, 2, 3).
 * 3. Content parts order: [textPrompt, image1Data, image2Data, image3Data] — only images that are
 *    both referenced and provided are included.
 * 4. The text tells the model: "Generate an image based on: {description}. Reference images are
 *    provided below in order: image 1, image 2, image 3. Use them as specified."
 *
 * @param {string} description - Visual description (may reference "image 1", "image 2", "image 3")
 * @param {Array<Blob|null>} anchorImages - Optional [image1, image2, image3] blobs
 * @param {string} modelId - Image model (e.g. gemini-2.5-flash-image, gemini-3-pro-image-preview)
 * @returns {Promise<Blob>} - PNG image blob
 */
export async function generateImage(description, anchorImages = [], modelId = MODELS.image) {
  if (!ai) throw new Error('API key not configured');

  const refs = [];
  const desc = (description || '').toLowerCase();
  if (desc.includes('image 1') && anchorImages[0]) refs.push(1);
  if (desc.includes('image 2') && anchorImages[1]) refs.push(2);
  if (desc.includes('image 3') && anchorImages[2]) refs.push(3);

  const parts = [];
  const promptPrefix = refs.length > 0
    ? `Generate a vertical image (1080x1920px, 9:16 aspect ratio) perfect for social media reels based on this description. Reference images are provided below in order as image 1, image 2, image 3. Use them according to the description.\n\nDescription: `
    : 'Generate a vertical image (1080x1920px, 9:16 aspect ratio) perfect for social media reels. Description: ';
  parts.push({ text: promptPrefix + description });

  for (const n of refs) {
    const blob = anchorImages[n - 1];
    if (!blob) continue;
    const base64 = await blobToBase64(blob);
    const mime = blob.type || 'image/png';
    parts.push({ inlineData: { mimeType: mime, data: base64 } });
  }

  const response = await ai.models.generateContent({
    model: modelId,
    contents: [{ parts }],
    config: { 
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: {
        aspectRatio: '9:16',
        outputImageSize: { width: 1080, height: 1920 }
      }
    },
  });
  const outParts = response?.candidates?.[0]?.content?.parts || [];
  for (const part of outParts) {
    if (part.inlineData?.data) {
      const bytes = Uint8Array.from(atob(part.inlineData.data), c => c.charCodeAt(0));
      return new Blob([bytes], { type: part.inlineData.mimeType || 'image/png' });
    }
  }
  throw new Error('No image in response');
}

async function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result.split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

/**
 * Generate audio from text using Gemini TTS.
 * @param {string} text - Narration text
 * @param {string} voice - One of Kore, Aoede, Callirrhoe
 * @returns {Promise<Blob>} - WAV audio blob
 */
export async function generateTTSGemini(text, voice = 'Kore') {
  if (!ai) throw new Error('API key not configured');
  const validIds = GEMINI_TTS_VOICES.map((v) => v.id);
  const voiceName = validIds.includes(voice) ? voice : 'Kore';
  const response = await ai.models.generateContent({
    model: MODELS.tts,
    contents: [{ parts: [{ text }] }],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName },
        },
      },
    },
  });
  const data = response?.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!data) throw new Error('No audio in response');
  const pcm = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  return pcmToWav(pcm, 24000, 1);
}

/**
 * Fetch all available voices from ElevenLabs.
 * @returns {Promise<Array<{id: string, name: string}>>}
 */
export async function fetchElevenLabsVoices() {
  const apiKey = (process.env.REACT_APP_ELEVENLABS_API_KEY || '').trim();
  if (!apiKey) throw new Error('ElevenLabs API key required');

  const res = await fetch('https://api.elevenlabs.io/v1/voices', {
    method: 'GET',
    headers: { 'xi-api-key': apiKey },
  });

  if (!res.ok) throw new Error('Failed to fetch ElevenLabs voices');

  const data = await res.json();
  return data.voices
    .map((v) => ({ id: v.voice_id, name: v.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Generate audio from text using ElevenLabs TTS.
 * @param {string} text - Narration text
 * @param {string} voiceId - ElevenLabs voice ID
 * @returns {Promise<Blob>} - MP3 audio blob
 */
export async function generateTTSElevenLabs(text, voiceId) {
  const apiKey = (process.env.REACT_APP_ELEVENLABS_API_KEY || '').trim();
  if (!apiKey) throw new Error('ElevenLabs API key required in .env');
  if (!voiceId) throw new Error('Select an ElevenLabs voice');
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': apiKey,
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({ text, model_id: 'eleven_v3' }),
  });
  if (!res.ok) {
    const err = await res.text();
    const msg = res.status === 401
      ? `ElevenLabs 401: Invalid API key or voice. Check your .env (REACT_APP_ELEVENLABS_API_KEY) and restart the dev server. Response: ${err}`
      : `ElevenLabs error: ${res.status} ${err}`;
    throw new Error(msg);
  }
  return await res.blob();
}

/**
 * Generate TTS - dispatches to Gemini or ElevenLabs based on provider.
 * @param {string} text - Narration text
 * @param {string} provider - 'gemini' or 'elevenlabs'
 * @param {string} voice - For Gemini: Kore, Aoede, Callirrhoe. For ElevenLabs: voice ID
 */
export async function generateTTS(text, provider = 'gemini', voice = 'Kore') {
  if (provider === 'elevenlabs') return generateTTSElevenLabs(text, voice);
  return generateTTSGemini(text, voice);
}

/**
 * Translate all scene narrations to a target language.
 * @param {Array} scenes - Array of scene objects with narration field
 * @param {string} targetLanguage - Target language name (e.g., "Spanish", "French", "Mandarin Chinese")
 * @returns {Promise<Array<string>>} - Array of translated narrations in same order
 */
export async function translateNarrations(scenes, targetLanguage) {
  if (!ai) throw new Error('API key not configured');
  if (!scenes || scenes.length === 0) throw new Error('No scenes to translate');
  
  const narrations = scenes.map(s => s.narration || '').filter(n => n.trim());
  if (narrations.length === 0) throw new Error('No narrations found');
  
  const prompt = `Translate the following narrations to ${targetLanguage}. Preserve any emotion tags in square brackets like [excited] or [whispering]. Return ONLY the translated narrations separated by the delimiter "|||" with no additional text, explanations, or numbering.

Narrations to translate:
${narrations.map((n, i) => `${i + 1}. ${n}`).join('\n')}

Return format: translation1|||translation2|||translation3`;

  const response = await ai.models.generateContent({
    model: MODELS.text,
    contents: [{ parts: [{ text: prompt }] }],
  });
  
  const text = response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error('No response from Gemini');
  
  // Split by delimiter and clean up
  const translated = text.split('|||').map(t => t.trim());
  
  // Ensure we have the same number of translations as original narrations
  if (translated.length !== narrations.length) {
    console.warn(`Translation count mismatch: expected ${narrations.length}, got ${translated.length}`);
  }
  
  return translated;
}

/**
 * Generate a catchy YouTube title based on the movie script and images.
 * @param {Array} scenes - Array of scene objects
 * @param {Array<Blob|null>} anchorImages - Optional anchor images
 * @returns {Promise<string>} - YouTube title (under 100 characters)
 */
export async function generateYouTubeTitle(scenes, anchorImages = []) {
  if (!ai) throw new Error('API key not configured');
  if (!scenes || scenes.length === 0) throw new Error('No scenes available');
  
  const scriptSummary = scenes.map(s => 
    `Scene ${s.sceneNumber}: ${s.description || s.narration}`
  ).join('\n');
  
  const parts = [{ 
    text: `Create a catchy, engaging YouTube title (under 100 characters) for this video content:\n\n${scriptSummary}\n\nReturn ONLY the title text with no quotes, explanations, or additional formatting.` 
  }];
  
  // Include anchor images if available
  for (let i = 0; i < 3; i++) {
    const img = anchorImages[i];
    if (img) {
      const base64 = await blobToBase64(img);
      parts.push({ inlineData: { mimeType: img.type || 'image/png', data: base64 } });
    }
  }
  
  const response = await ai.models.generateContent({
    model: MODELS.text,
    contents: [{ parts }],
  });
  
  const title = response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!title) throw new Error('No title generated');
  
  // Remove quotes if present
  return title.replace(/^["']|["']$/g, '').substring(0, 100);
}

/**
 * Generate a detailed YouTube description with timestamps.
 * @param {Array} scenes - Array of scene objects
 * @param {Array<Blob|null>} anchorImages - Optional anchor images
 * @returns {Promise<string>} - YouTube description with timestamps
 */
export async function generateYouTubeDescription(scenes, anchorImages = []) {
  if (!ai) throw new Error('API key not configured');
  if (!scenes || scenes.length === 0) throw new Error('No scenes available');
  
  const scriptDetail = scenes.map(s => 
    `Scene ${s.sceneNumber}:\nDescription: ${s.description}\nNarration: ${s.narration}`
  ).join('\n\n');
  
  const parts = [{ 
    text: `Create an engaging YouTube video description for this content. Include:\n1. A compelling opening paragraph\n2. Scene-by-scene timestamps (estimate 5-10 seconds per scene)\n3. Relevant hashtags at the end\n\nVideo content:\n${scriptDetail}\n\nReturn the complete description ready to paste into YouTube.` 
  }];
  
  // Include anchor images if available
  for (let i = 0; i < 3; i++) {
    const img = anchorImages[i];
    if (img) {
      const base64 = await blobToBase64(img);
      parts.push({ inlineData: { mimeType: img.type || 'image/png', data: base64 } });
    }
  }
  
  const response = await ai.models.generateContent({
    model: MODELS.text,
    contents: [{ parts }],
  });
  
  const description = response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!description) throw new Error('No description generated');
  
  return description;
}

/**
 * Generate an eye-catching YouTube thumbnail image.
 * @param {Array} scenes - Array of scene objects
 * @param {Array<Blob|null>} anchorImages - Optional anchor images
 * @param {string} modelId - Image model ID (default: gemini-2.5-flash-image)
 * @returns {Promise<Blob>} - Thumbnail image blob
 */
export async function generateYouTubeThumbnail(scenes, anchorImages = [], modelId = 'gemini-2.5-flash-image') {
  if (!ai) throw new Error('API key not configured');
  if (!scenes || scenes.length === 0) throw new Error('No scenes available');
  
  // Create a compelling thumbnail prompt based on the most visually interesting scene
  const mostInterestingScene = scenes[0]; // Could be enhanced with better selection logic
  const scriptContext = scenes.slice(0, 3).map(s => s.description).join('. ');
  
  const parts = [{ 
    text: `Create a bold, eye-catching vertical YouTube Shorts thumbnail image (1080x1920px, 9:16 aspect ratio). Style: vibrant colors, high contrast, dynamic composition. Content should be based on: ${scriptContext}. Make it visually striking and click-worthy for social media reels.` 
  }];
  
  // Include anchor images as style reference
  for (let i = 0; i < 3; i++) {
    const img = anchorImages[i];
    if (img) {
      const base64 = await blobToBase64(img);
      parts.push({ inlineData: { mimeType: img.type || 'image/png', data: base64 } });
    }
  }
  
  const response = await ai.models.generateContent({
    model: modelId,
    contents: [{ parts }],
    config: { 
      responseModalities: ['TEXT', 'IMAGE'],
      imageConfig: {
        aspectRatio: '9:16',
        outputImageSize: { width: 1080, height: 1920 }
      }
    },
  });
  
  const outParts = response?.candidates?.[0]?.content?.parts || [];
  for (const part of outParts) {
    if (part.inlineData?.data) {
      const bytes = Uint8Array.from(atob(part.inlineData.data), c => c.charCodeAt(0));
      return new Blob([bytes], { type: part.inlineData.mimeType || 'image/png' });
    }
  }
  throw new Error('No thumbnail image in response');
}

function pcmToWav(pcm, sampleRate = 24000, numChannels = 1) {
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcm.length;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  return new Blob([header, pcm], { type: 'audio/wav' });
}

