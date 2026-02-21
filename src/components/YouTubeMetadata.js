import React, { useState, useEffect } from 'react';
import { IMAGE_MODELS } from '../services/gemini';
import AnimatedDots from './AnimatedDots';

export default function YouTubeMetadata({ 
  scenes, 
  anchorImages, 
  youtubeTitle, 
  youtubeDescription, 
  youtubeThumbnail, 
  onGenerateTitle, 
  onGenerateDescription, 
  onGenerateThumbnail,
  loading 
}) {
  const [thumbnailUrl, setThumbnailUrl] = useState(null);
  const [selectedModel, setSelectedModel] = useState('gemini-2.5-flash-image');
  const [copiedTitle, setCopiedTitle] = useState(false);
  const [copiedDescription, setCopiedDescription] = useState(false);

  useEffect(() => {
    if (youtubeThumbnail) {
      const url = URL.createObjectURL(youtubeThumbnail);
      setThumbnailUrl(url);
      return () => URL.revokeObjectURL(url);
    }
    setThumbnailUrl(null);
  }, [youtubeThumbnail]);

  const handleCopyTitle = () => {
    if (youtubeTitle) {
      navigator.clipboard.writeText(youtubeTitle);
      setCopiedTitle(true);
      setTimeout(() => setCopiedTitle(false), 2000);
    }
  };

  const handleCopyDescription = () => {
    if (youtubeDescription) {
      navigator.clipboard.writeText(youtubeDescription);
      setCopiedDescription(true);
      setTimeout(() => setCopiedDescription(false), 2000);
    }
  };

  const handleDownloadThumbnail = () => {
    if (thumbnailUrl) {
      const a = document.createElement('a');
      a.href = thumbnailUrl;
      a.download = 'youtube-thumbnail.png';
      a.click();
    }
  };

  const handleGenerateThumbnail = () => {
    if (onGenerateThumbnail) {
      onGenerateThumbnail(selectedModel);
    }
  };

  const hasScenes = scenes && scenes.length > 0;

  return (
    <div className="space-y-6">
      {/* Title Section */}
      <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-600">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200">YouTube Title</h3>
          <button
            onClick={onGenerateTitle}
            disabled={!hasScenes || loading?.title}
            className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors min-w-[110px] text-left"
          >
            {loading?.title ? <span>Generating...</span> : 'Generate Title'}
          </button>
        </div>
        {youtubeTitle ? (
          <div className="relative">
            <div className="px-3 py-2 rounded bg-slate-800 border border-slate-700 text-slate-100 text-sm min-h-[40px] flex items-center">
              {youtubeTitle}
            </div>
            <button
              onClick={handleCopyTitle}
              className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs transition-colors"
            >
              {copiedTitle ? '✓ Copied' : 'Copy'}
            </button>
          </div>
        ) : (
          <div className="px-3 py-2 rounded bg-slate-800/50 border border-slate-700 text-slate-500 text-sm italic">
            No title generated yet
          </div>
        )}
      </div>

      {/* Description Section */}
      <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-600">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200">YouTube Description</h3>
          <button
            onClick={onGenerateDescription}
            disabled={!hasScenes || loading?.description}
            className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors min-w-[150px] text-left"
          >
            {loading?.description ? <span>Generating...</span> : 'Generate Description'}
          </button>
        </div>
        {youtubeDescription ? (
          <div className="relative">
            <textarea
              value={youtubeDescription}
              readOnly
              className="w-full px-3 py-2 rounded bg-slate-800 border border-slate-700 text-slate-100 text-sm min-h-[120px] resize-y"
              rows={6}
            />
            <button
              onClick={handleCopyDescription}
              className="absolute top-2 right-2 px-2 py-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs transition-colors"
            >
              {copiedDescription ? '✓ Copied' : 'Copy'}
            </button>
          </div>
        ) : (
          <div className="px-3 py-2 rounded bg-slate-800/50 border border-slate-700 text-slate-500 text-sm italic">
            No description generated yet
          </div>
        )}
      </div>

      {/* Thumbnail Section */}
      <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-600">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-200">YouTube Thumbnail</h3>
          <div className="flex items-center gap-2">
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="px-2 py-1 rounded bg-slate-700 border border-slate-600 text-slate-200 text-xs"
              disabled={loading?.thumbnail}
            >
              {IMAGE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id === 'gemini-2.5-flash-image' ? 'Fast (Gemini 2.5 Flash)' : 'Premium (Gemini 3 Pro)'}
                </option>
              ))}
            </select>
            <button
              onClick={handleGenerateThumbnail}
              disabled={!hasScenes || loading?.thumbnail}
              className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 disabled:bg-slate-600 disabled:cursor-not-allowed text-white text-xs font-medium transition-colors min-w-[145px] text-left"
            >
              {loading?.thumbnail ? <span>Generating...</span> : 'Generate Thumbnail'}
            </button>
          </div>
        </div>
        {thumbnailUrl ? (
          <div className="space-y-3">
            <div className="relative rounded overflow-hidden bg-slate-800 border border-slate-700">
              <img 
                src={thumbnailUrl} 
                alt="YouTube Thumbnail" 
                className="w-full h-auto max-h-[300px] object-contain"
              />
            </div>
            <button
              onClick={handleDownloadThumbnail}
              className="w-full px-3 py-2 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium transition-colors"
            >
              Download Thumbnail
            </button>
          </div>
        ) : (
          <div className="px-3 py-16 rounded bg-slate-800/50 border border-slate-700 text-slate-500 text-sm italic text-center">
            No thumbnail generated yet
          </div>
        )}
      </div>

      {!hasScenes && (
        <div className="p-3 rounded-lg bg-amber-900/20 border border-amber-700 text-amber-200 text-sm">
          ⚠ Generate scenes first to enable YouTube metadata generation
        </div>
      )}
    </div>
  );
}
