import React, { useState, useEffect } from 'react';
import { IMAGE_MODELS, GEMINI_TTS_VOICES } from '../services/gemini';
import AnimatedDots from './AnimatedDots';

function AudioPlayer({ blob }) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (blob) {
      const u = URL.createObjectURL(blob);
      setUrl(u);
      return () => URL.revokeObjectURL(u);
    }
    setUrl(null);
  }, [blob]);
  if (!blob) return <span className="text-slate-500 text-xs">No audio</span>;
  if (!url) return <span className="text-slate-500 text-xs">Loading...</span>;
  return <audio src={url} controls className="w-48 h-8" />;
}

export default function SceneEditor({ scenes, onUpdate, imageModel, onImageModelChange, voiceProvider, onVoiceProviderChange, voice, onVoiceChange, elevenLabsVoices, elevenLabsVoiceId, onElevenLabsVoiceChange, onGenerateImage, onUploadImage, onGenerateAudio, generating, translatedNarrations, showTranslation, targetLanguage, onTranslate, onToggleTranslation, translationLoading }) {
  const isGenerating = generating !== null;
  const [enlargedImage, setEnlargedImage] = useState(null);
  const [enlargedUrl, setEnlargedUrl] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('');

  useEffect(() => {
    if (enlargedImage) {
      const url = URL.createObjectURL(enlargedImage);
      setEnlargedUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setEnlargedUrl(null);
  }, [enlargedImage]);

  const handleTranslate = () => {
    if (selectedLanguage && onTranslate) {
      onTranslate(selectedLanguage);
    }
  };

  // Languages covering all 6 inhabited continents
  const languages = [
    { value: 'Spanish', label: 'Spanish (Americas, Europe)', continent: 'Americas/Europe' },
    { value: 'English', label: 'English (Americas, Europe, Oceania)', continent: 'Global' },
    { value: 'French', label: 'French (N. America, Europe, Africa)', continent: 'Multiple' },
    { value: 'Portuguese', label: 'Portuguese (S. America, Europe)', continent: 'Americas/Europe' },
    { value: 'Mandarin Chinese', label: 'Mandarin Chinese (Asia)', continent: 'Asia' },
    { value: 'Japanese', label: 'Japanese (Asia)', continent: 'Asia' },
    { value: 'Korean', label: 'Korean (Asia)', continent: 'Asia' },
    { value: 'Arabic', label: 'Arabic (Asia, Africa)', continent: 'Asia/Africa' },
    { value: 'Hindi', label: 'Hindi (Asia)', continent: 'Asia' },
    { value: 'Bengali', label: 'Bengali (Asia)', continent: 'Asia' },
    { value: 'Vietnamese', label: 'Vietnamese (Asia)', continent: 'Asia' },
    { value: 'Thai', label: 'Thai (Asia)', continent: 'Asia' },
    { value: 'Tagalog', label: 'Tagalog (Asia/Oceania)', continent: 'Asia/Oceania' },
    { value: 'Indonesian', label: 'Indonesian (Asia/Oceania)', continent: 'Asia/Oceania' },
    { value: 'Swahili', label: 'Swahili (Africa)', continent: 'Africa' },
    { value: 'Amharic', label: 'Amharic (Africa)', continent: 'Africa' },
    { value: 'Hausa', label: 'Hausa (Africa)', continent: 'Africa' },
    { value: 'Yoruba', label: 'Yoruba (Africa)', continent: 'Africa' },
    { value: 'German', label: 'German (Europe)', continent: 'Europe' },
    { value: 'Italian', label: 'Italian (Europe)', continent: 'Europe' },
    { value: 'Russian', label: 'Russian (Europe)', continent: 'Europe' },
    { value: 'Polish', label: 'Polish (Europe)', continent: 'Europe' },
  ];

  return (
    <div className="space-y-6">
      {/* Translation Suite */}
      <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-600">
        <h3 className="text-sm font-semibold text-slate-200 mb-3">Translation Suite</h3>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-slate-400 text-sm">Language:</label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="px-3 py-1.5 rounded bg-slate-700 border border-slate-600 text-slate-200 text-sm min-w-[250px]"
              disabled={translationLoading}
            >
              <option value="">Select a language...</option>
              {languages.map((lang) => (
                <option key={lang.value} value={lang.value}>{lang.label}</option>
              ))}
            </select>
          </div>
          <button
            onClick={handleTranslate}
            disabled={!selectedLanguage || translationLoading || scenes.length === 0}
            className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors min-w-[185px] text-left"
          >
            {translationLoading ? <span>Translating...</span> : 'Translate All Narrations'}
          </button>
          {translatedNarrations.length > 0 && (
            <div className="flex items-center gap-2">
              <label className="text-slate-400 text-sm">Show:</label>
              <button
                onClick={onToggleTranslation}
                className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                  showTranslation 
                    ? 'bg-amber-600 hover:bg-amber-500 text-white' 
                    : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                }`}
              >
                {showTranslation ? `Translated (${targetLanguage})` : 'Original'}
              </button>
              {showTranslation && (
                <span className="text-xs text-amber-400 px-2 py-1 rounded-full bg-amber-900/30 border border-amber-700">
                  Viewing {targetLanguage} translations
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Scene Editor Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead>
            <tr className="border-b border-slate-600 text-slate-400">
              <th className="py-3 px-2">#</th>
              <th className="py-3 px-2">Description</th>
              <th className="py-3 px-2">Narration</th>
              <th className="py-3 px-2">Image</th>
              <th className="py-3 px-2">Audio</th>
            </tr>
          </thead>
          <tbody>
            {scenes.map((scene, i) => (
              <tr key={i} className="border-b border-slate-700/50 hover:bg-slate-800/30">
                <td className="py-2 px-2 text-slate-500">{scene.sceneNumber}</td>
                <td className="py-2 px-2">
                  <textarea
                    value={scene.description}
                    onChange={(e) => onUpdate(i, 'description', e.target.value)}
                    className="w-full min-w-[200px] px-2 py-1 rounded bg-slate-800 border border-slate-600 text-slate-200 text-xs resize-y min-h-[80px]"
                    rows={4}
                  />
                </td>
                <td className="py-2 px-2">
                  <textarea
                    value={showTranslation && translatedNarrations[i] ? translatedNarrations[i] : scene.narration}
                    onChange={(e) => onUpdate(i, 'narration', e.target.value)}
                    disabled={showTranslation}
                    className={`w-full min-w-[200px] px-2 py-1 rounded border text-xs resize-y min-h-[80px] ${
                      showTranslation 
                        ? 'bg-slate-700/50 border-amber-600/50 text-amber-100 cursor-not-allowed' 
                        : 'bg-slate-800 border-slate-600 text-slate-200'
                    }`}
                    rows={4}
                  />
                </td>
                <td className="py-2 px-2">
                  <div className="space-y-1">
                    {scene.imageBlob ? (
                      <button
                        type="button"
                        onClick={() => setEnlargedImage(scene.imageBlob)}
                        className="block w-full text-left"
                      >
                        <img src={URL.createObjectURL(scene.imageBlob)} alt="" className="w-32 h-32 object-cover rounded cursor-pointer hover:opacity-90 transition-opacity" />
                      </button>
                    ) : (
                      <div className="w-32 h-32 rounded bg-slate-700 flex items-center justify-center text-slate-500 text-xs">No image</div>
                    )}
                    <div className="flex gap-1 items-center">
                      <button
                        onClick={() => onGenerateImage(i)}
                        disabled={isGenerating}
                        className="text-xs px-2 py-1 rounded bg-slate-600 hover:bg-slate-500 disabled:opacity-50 w-16 text-left"
                      >
                        {generating === i ? <span>Gen...</span> : 'Generate'}
                      </button>
                      <span className="text-slate-500 text-xs font-medium px-1">OR</span>
                      <label className="text-xs px-2 py-1 rounded bg-blue-600 hover:bg-blue-500 cursor-pointer text-white text-center flex-1">
                        Upload
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) onUploadImage(i, file);
                            e.target.value = '';
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </td>
                <td className="py-2 px-2">
                  <div className="space-y-1">
                    <AudioPlayer blob={scene.audioBlob} />
                    <button
                      onClick={() => {
                        const narrationText = showTranslation && translatedNarrations[i] 
                          ? translatedNarrations[i] 
                          : scene.narration;
                        onGenerateAudio(i, narrationText);
                      }}
                      disabled={isGenerating}
                      className="text-xs px-2 py-1 rounded bg-slate-600 hover:bg-slate-500 disabled:opacity-50 w-20 text-left"
                    >
                      {generating === i ? <span>Gen...</span> : 'Generate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {enlargedImage && enlargedUrl && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setEnlargedImage(null)}
          >
            <button type="button" className="absolute top-4 right-4 text-white text-2xl hover:opacity-80" onClick={() => setEnlargedImage(null)} aria-label="Close">
              ×
            </button>
            <img src={enlargedUrl} alt="" className="max-w-[90vw] max-h-[90vh] object-contain rounded" onClick={(e) => e.stopPropagation()} />
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-sm">Image model:</span>
          <select
            value={imageModel}
            onChange={(e) => onImageModelChange(e.target.value)}
            className="px-2 py-1 rounded bg-slate-700 border border-slate-600 text-slate-200 text-sm"
          >
            {IMAGE_MODELS.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-sm">Voice model:</span>
          <select
            value={voiceProvider}
            onChange={(e) => onVoiceProviderChange(e.target.value)}
            className="px-2 py-1 rounded bg-slate-700 border border-slate-600 text-slate-200 text-sm"
          >
            <option value="gemini">Gemini</option>
            <option value="elevenlabs">ElevenLabs</option>
          </select>
          {voiceProvider === 'gemini' && (
            <select
              value={voice}
              onChange={(e) => onVoiceChange(e.target.value)}
              className="px-2 py-1 rounded bg-slate-700 border border-slate-600 text-slate-200 text-sm min-w-[220px]"
              title={GEMINI_TTS_VOICES.find((v) => v.id === voice)?.tone}
            >
              {GEMINI_TTS_VOICES.map((v) => (
                <option key={v.id} value={v.id} title={`${v.tone} (${v.gender})`}>
                  {v.name} — {v.tone} ({v.gender})
                </option>
              ))}
            </select>
          )}
          {voiceProvider === 'elevenlabs' && (
            <select
              value={elevenLabsVoiceId}
              onChange={(e) => onElevenLabsVoiceChange?.(e.target.value)}
              className="px-2 py-1 rounded bg-slate-700 border border-slate-600 text-slate-200 text-sm min-w-[200px]"
              disabled={!elevenLabsVoices?.length}
            >
              {!elevenLabsVoices?.length ? (
                <option value="">Loading voices...</option>
              ) : (
                elevenLabsVoices.map((v) => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))
              )}
            </select>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
