import React, { useState } from 'react';
import { Sparkles, Send, BrainCircuit, Activity, AlertTriangle, ShieldCheck, RefreshCw, X } from 'lucide-react';
import { Patient } from '../types';
import { translations, LanguageType } from '../translations';
import { callAssistantChat } from '../services/aiService';

interface GeminiAssistantPanelProps {
  activePatient: Patient | null;
  language?: LanguageType;
  onClose?: () => void;
}

export default function GeminiAssistantPanel({ activePatient, language = 'en', onClose }: GeminiAssistantPanelProps) {
  const t = translations[language];

  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAskAssistant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError('');
    setResponse('');

    try {
      const chatResponse = await callAssistantChat(
        query,
        activePatient,
        activePatient?.id
      );

      setResponse(chatResponse);
    } catch (err: any) {
      console.error('Co-pilot assistant request failed:', err);
      setError(
        err?.response?.data?.error || err?.message || t.aiOffline
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePredefinedQuery = (btnType: 'care' | 'lab' | 'dose') => {
    if (btnType === 'care') {
      setQuery(t.aiPromptCarePlan);
    } else if (btnType === 'lab') {
      setQuery(t.aiPromptLab);
    } else {
      setQuery(t.aiPromptDose);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-850 shadow-xl p-5 font-sans space-y-4" id="gemini-copilot-card">
      <div className="flex items-center gap-2 pb-2.5 border-b border-gray-50 dark:border-slate-800/60 justify-between">
        <div className="flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-clinical-blue dark:text-indigo-400" />
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">{t.aiTitle}</h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="bg-clinical-blue/10 text-clinical-blue dark:bg-indigo-500/10 dark:text-indigo-300 px-2 py-0.5 rounded-full text-[10px] font-bold">
            {t.aiActive}
          </span>
          {onClose && (
            <button
              onClick={onClose}
              type="button"
              className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
              title="Close Panel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <p className="text-xs text-on-surface-variant dark:text-slate-300 leading-relaxed">
        {t.aiDesc}
      </p>

      {activePatient ? (
        <div className="bg-bg-light dark:bg-slate-800/60 rounded-xl p-3 border border-clinical-blue-fixed/20 dark:border-indigo-500/10 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-slate-350">
            <Activity className="w-4 h-4 text-clinical-blue dark:text-indigo-400" />
            <span>{t.aiContextFocused} <strong className="text-gray-900 dark:text-white font-bold">{activePatient.fullName}</strong></span>
          </div>
          <span className="text-[10px] font-bold text-gray-400 dark:text-slate-400 font-mono uppercase">{activePatient.bedNumber}</span>
        </div>
      ) : (
        <div className="bg-gray-50 dark:bg-slate-800/40 rounded-xl p-3 border border-dashed border-gray-200 dark:border-slate-700 text-xs text-gray-400 dark:text-slate-400 font-medium">
          {t.aiNoContext}
        </div>
      )}

      {/* Predefined prompt templates */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => handlePredefinedQuery('care')}
          className="bg-gray-100 hover:bg-gray-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 transition-all text-[10px] font-bold text-gray-700 dark:text-slate-300 px-2.5 py-1 rounded"
        >
          {t.aiBtnCarePlan}
        </button>
        <button
          type="button"
          onClick={() => handlePredefinedQuery('lab')}
          className="bg-gray-100 hover:bg-gray-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 transition-all text-[10px] font-bold text-gray-700 dark:text-slate-300 px-2.5 py-1 rounded"
        >
          {t.aiBtnLab}
        </button>
        <button
          type="button"
          onClick={() => handlePredefinedQuery('dose')}
          className="bg-gray-100 hover:bg-gray-200 dark:bg-slate-800/80 dark:hover:bg-slate-700 transition-all text-[10px] font-bold text-gray-700 dark:text-slate-300 px-2.5 py-1 rounded"
        >
          {t.aiBtnDose}
        </button>
      </div>

      {/* Assistant message window */}
      {(response || loading || error) && (
        <div className="border border-gray-100 dark:border-slate-800 rounded-xl p-4 bg-gray-50/50 dark:bg-slate-950/40 max-h-[300px] overflow-y-auto custom-scrollbar space-y-3">
          {loading && (
            <div className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-slate-400 animate-pulse">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-clinical-blue dark:text-indigo-400" />
              <span>{t.aiLoading}</span>
            </div>
          )}

          {error && (
            <div className="text-xs font-semibold text-clinical-red bg-clinical-red-container/10 p-3 rounded-lg border border-clinical-red/20 flex gap-2 items-start leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-clinical-red flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {response && (
            <div className="text-xs text-gray-800 dark:text-slate-200 space-y-2 leading-relaxed">
              <div className="font-bold text-gray-900 dark:text-white border-b border-gray-200 dark:border-slate-800 pb-1 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                <ShieldCheck className="w-4 h-4 text-clinical-green" /> {t.aiSynthesis}
              </div>
              <div className="whitespace-pre-line font-medium leading-relaxed">{response}</div>
              <p className="text-[10px] text-gray-400 dark:text-slate-500 italic pt-2 border-t border-gray-100 dark:border-slate-800/80">
                {t.aiDisclaimer}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Chat Form */}
      <form onSubmit={handleAskAssistant} className="flex gap-2">
        <input
          type="text"
          placeholder={t.aiPlaceholder}
          className="flex-1 px-3 py-2.5 border border-gray-200 dark:border-slate-800/85 rounded-xl focus:outline-none focus:ring-2 focus:ring-clinical-blue dark:focus:ring-indigo-500/50 text-xs font-semibold bg-white dark:bg-slate-950 text-gray-900 dark:text-white"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="px-3 py-2.5 bg-clinical-blue dark:bg-indigo-600 hover:bg-clinical-blue-container dark:hover:bg-indigo-700 text-white rounded-xl shadow transition-all hover:shadow-md disabled:opacity-50 flex items-center justify-center cursor-pointer pointer-events-auto"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
