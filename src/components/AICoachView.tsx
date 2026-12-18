import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  RotateCcw,
  Video,
  Upload,
  AlertCircle,
  MessageSquare,
  CheckCircle2,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import type {
  ChatMessage,
  CompletedSession,
  DailyWorkout,
  UserProfile,
  VideoFormAnalysis,
} from '../types';
import { askAICoach, analyzeStrikingVideo } from '../lib/apiClient';
import {
  createSpeechRecognition,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  stopSpeaking,
} from '../lib/speech';
import { extractKeyframesFromVideo, type ExtractedFrame } from '../lib/videoFrames';

interface AICoachViewProps {
  profile: UserProfile;
  todayWorkout: DailyWorkout;
  recentSessions: CompletedSession[];
  avoidedExercises: string[];
  recoveryStatus: string;
  messages: ChatMessage[];
  videoAnalyses: VideoFormAnalysis[];
  geminiConfigured: boolean | null;
  pendingPrompt?: string | null;
  onClearPendingPrompt: () => void;
  onAddMessage: (msg: ChatMessage) => void;
  onClearMessages: () => void;
  onSaveVideoAnalysis: (analysis: VideoFormAnalysis) => void;
}

const SUGGESTED_PROMPTS = [
  'Walk me through a clean Muay Thai stance and jab verbally.',
  'How does a teep differ from a front snap kick?',
  'Review my recovery status and today’s workout intensity.',
  'Explain wrestling level changes for a complete beginner.',
  'Give me a 10-minute home shadowboxing rhythm drill.',
];

const MOVEMENT_OPTIONS = [
  'Jab (Lead Straight)',
  'Cross (Rear Straight)',
  '1–2 Combo (Jab–Cross)',
  'Muay Thai Teep (Push Kick)',
  'Fighting Stance & Guard',
  'Beginner Knee Strike',
  'Kickboxing Balance & Pivot',
  'Shadowboxing Round',
  'Wrestling Stance & Level Change',
];

export const AICoachView: React.FC<AICoachViewProps> = ({
  profile,
  todayWorkout,
  recentSessions,
  avoidedExercises,
  recoveryStatus,
  messages,
  videoAnalyses,
  geminiConfigured,
  pendingPrompt,
  onClearPendingPrompt,
  onAddMessage,
  onClearMessages,
  onSaveVideoAnalysis,
}) => {
  const [tab, setTab] = useState<'chat' | 'video'>('chat');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Voice mode state
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastAssistantText, setLastAssistantText] = useState('');
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Video analysis state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [videoDuration, setVideoDuration] = useState(0);
  const [extractedFrames, setExtractedFrames] = useState<ExtractedFrame[]>([]);
  const [focusMovement, setFocusMovement] = useState(MOVEMENT_OPTIONS[2]);
  const [videoNotes, setVideoNotes] = useState('');
  const [videoStage, setVideoStage] = useState<'idle' | 'extracting' | 'analyzing'>('idle');
  const [videoError, setVideoError] = useState<string | null>(null);
  const [latestAnalysis, setLatestAnalysis] = useState<VideoFormAnalysis | null>(
    videoAnalyses[0] ?? null
  );

  const micSupported = isSpeechRecognitionSupported();
  const ttsSupported = isSpeechSynthesisSupported();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if (pendingPrompt) {
      setTab('chat');
      setInput(pendingPrompt);
      onClearPendingPrompt();
    }
  }, [pendingPrompt, onClearPendingPrompt]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      stopSpeaking();
    };
  }, []);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || loading) return;

    setErrorMsg(null);
    setInput('');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: clean,
      timestamp: new Date().toISOString(),
    };
    onAddMessage(userMsg);
    setLoading(true);

    try {
      const historyPayload = [...messages, userMsg].slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await askAICoach({
        message: clean,
        history: historyPayload.slice(0, -1),
        context: {
          profile: {
            name: profile.name,
            age: profile.age,
            heightCm: profile.heightCm,
            weightKg: profile.weightKg,
            experience: profile.experience,
            equipment: profile.equipment,
            dailyTimeMinutes: profile.dailyTimeMinutes,
            injuriesOrLimitations: profile.injuriesOrLimitations,
            currentPainAreas: profile.currentPainAreas,
            coachingStyle: profile.ai.coachingStyle,
          },
          todayWorkout: {
            day: todayWorkout.day,
            title: todayWorkout.title,
            disciplines: todayWorkout.disciplines,
            intensity: todayWorkout.intensity,
            durationMinutes: todayWorkout.durationMinutes,
          },
          recentSessions: recentSessions.slice(0, 5).map((s) => ({
            date: s.date.slice(0, 10),
            title: s.title,
            completionPercent: s.completionPercent,
            difficulty: s.feedback.difficultyRating,
            fatigue: s.feedback.fatigueRating,
            painReported: s.feedback.painReported,
          })),
          avoidedExercises,
          recoveryStatus,
        },
      });

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toISOString(),
      };
      onAddMessage(assistantMsg);
      setLastAssistantText(res.reply);

      if (profile.voice.autoReadResponses && profile.voice.speechOutputEnabled && ttsSupported) {
        speakText(res.reply, {
          rate: profile.voice.speechRate,
          voiceURI: profile.voice.selectedVoiceURI,
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
          onError: () => setIsSpeaking(false),
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI coach right now.');
    } finally {
      setLoading(false);
    }
  };

  const togglePushToTalk = () => {
    setVoiceError(null);
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    if (!micSupported) {
      setVoiceError('Speech recognition is not supported in this browser. Type your message below.');
      return;
    }
    stopSpeaking();
    setIsSpeaking(false);
    setInterimText('');
    const rec = createSpeechRecognition({
      onInterim: (t) => setInterimText(t),
      onTranscript: (finalText) => {
        setInterimText('');
        setIsListening(false);
        void sendMessage(finalText);
      },
      onError: (msg) => {
        setVoiceError(msg);
        setIsListening(false);
      },
      onEnd: () => setIsListening(false),
    });
    if (!rec) {
      setVoiceError('Could not start voice input. Please use text input.');
      return;
    }
    recognitionRef.current = rec;
    try {
      rec.start();
      setIsListening(true);
    } catch {
      setVoiceError('Microphone is busy or blocked. Check browser permissions.');
      setIsListening(false);
    }
  };

  const handleVideoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoError(null);
    if (!file.type.startsWith('video/')) {
      setVideoError('Please select a valid video file (MP4, WebM, or MOV).');
      return;
    }
    if (file.size > 40 * 1024 * 1024) {
      setVideoError('Please keep workout clips under 40 MB (10–30 seconds works best for form review).');
      return;
    }

    setSelectedFile(file);
    setExtractedFrames([]);
    setVideoStage('extracting');
    try {
      const result = await extractKeyframesFromVideo(file, 5);
      setVideoDuration(result.durationSec);
      setExtractedFrames(result.frames);
    } catch (err) {
      setVideoError(
        err instanceof Error ? err.message : 'Failed to extract frames from this video.'
      );
    } finally {
      setVideoStage('idle');
    }
  };

  const handleAnalyzeVideo = async () => {
    if (!selectedFile || extractedFrames.length === 0) return;
    setVideoError(null);
    setVideoStage('analyzing');
    try {
      const res = await analyzeStrikingVideo({
        fileName: selectedFile.name,
        durationSec: videoDuration,
        focusMovement,
        userNotes: videoNotes,
        frames: extractedFrames.map((f) => ({
          timeLabel: f.timeLabel,
          dataBase64: f.dataBase64,
          mimeType: f.mimeType,
        })),
        profile: {
          experience: profile.experience,
          heightCm: profile.heightCm,
          weightKg: profile.weightKg,
          injuriesOrLimitations: profile.injuriesOrLimitations,
        },
      });
      setLatestAnalysis(res.analysis);
      onSaveVideoAnalysis(res.analysis);
      onAddMessage({
        id: `vid-msg-${Date.now()}`,
        role: 'assistant',
        kind: 'video-analysis',
        content: `Form analysis complete for "${selectedFile.name}" (${focusMovement}): ${res.analysis.summary}`,
        timestamp: new Date().toISOString(),
        videoAnalysis: res.analysis,
      });
    } catch (err) {
      setVideoError(
        err instanceof Error
          ? err.message
          : 'Could not analyze video right now. Your extracted keyframes remain visible above.'
      );
    } finally {
      setVideoStage('idle');
    }
  };

  const speakLast = () => {
    const target =
      lastAssistantText ||
      [...messages].reverse().find((m) => m.role === 'assistant')?.content ||
      '';
    if (!target) return;
    speakText(target, {
      rate: profile.voice.speechRate,
      voiceURI: profile.voice.selectedVoiceURI,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="space-y-5 animate-view-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Context-aware coaching · Voice push-to-talk · Video form review
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 mt-0.5">
            AI MMA Coach
          </h1>
        </div>

        {/* Mode switch */}
        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('chat')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'chat' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Coach & Voice
          </button>
          <button
            type="button"
            onClick={() => setTab('video')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'video' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Video Form Analysis
          </button>
        </div>
      </div>

      {geminiConfigured === false && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <span>
            Live AI coaching requires <code className="font-mono font-semibold">GEMINI_API_KEY</code> on the server (<code className="font-mono">.env.local</code> locally or Environment Variables on Vercel). Until set, your workouts, animated library, timers, progress logs, and local frame extraction continue working normally.
          </span>
        </div>
      )}

      {tab === 'chat' ? (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col min-h-[540px] max-h-[72vh]">
          {/* Thread header */}
          <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-[#FBFBFD]">
            <div className="text-xs text-slate-600">
              Aware of <strong className="text-slate-900">{todayWorkout.title}</strong>
              <span className="mx-2 text-slate-300">·</span>
              {recentSessions.length} logged sessions
              <span className="mx-2 text-slate-300">·</span>
              {recoveryStatus}
            </div>
            <div className="flex items-center gap-1.5">
              {ttsSupported && (
                <>
                  {isSpeaking ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setIsSpeaking(false);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 text-[#D9381E] hover:bg-slate-50"
                    >
                      <VolumeX className="w-3.5 h-3.5" />
                      Stop Voice
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={speakLast}
                      disabled={messages.filter((m) => m.role === 'assistant').length === 0}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Repeat Reply
                    </button>
                  )}
                </>
              )}
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={onClearMessages}
                  aria-label="Clear chat history"
                  className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="py-6 space-y-5">
                <div className="max-w-lg">
                  <p className="text-sm font-semibold text-slate-900">
                    Ask your coach anything — by text or push-to-talk voice.
                  </p>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    Get beginner explanations for Muay Thai, boxing, wrestling basics, workout modifications, or verbal step-by-step exercise walkthroughs.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendMessage(prompt)}
                      className="px-3 py-2 text-xs font-medium text-left rounded-lg border border-slate-200 bg-[#F7F8FA] text-slate-800 hover:bg-slate-100 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-slate-900 text-white'
                        : 'bg-[#F3F5F8] text-slate-900 border border-slate-200'
                    }`}
                  >
                    <p>{msg.content}</p>
                    {msg.role === 'assistant' && ttsSupported && (
                      <button
                        type="button"
                        onClick={() =>
                          speakText(msg.content, {
                            rate: profile.voice.speechRate,
                            voiceURI: profile.voice.selectedVoiceURI,
                            onStart: () => setIsSpeaking(true),
                            onEnd: () => setIsSpeaking(false),
                            onError: () => setIsSpeaking(false),
                          })
                        }
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#D9381E]"
                      >
                        <Volume2 className="w-3 h-3" />
                        Listen
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl bg-[#F3F5F8] border border-slate-200 text-xs text-slate-500">
                  Coach is thinking...
                </div>
              </div>
            )}

            {interimText && (
              <div className="flex justify-end">
                <div className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-600 text-xs italic">
                  Hearing: &ldquo;{interimText}&rdquo;
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{errorMsg}</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Composer + explicit push-to-talk button */}
          <div className="p-3.5 border-t border-slate-200 bg-white space-y-2">
            {voiceError && (
              <p className="text-[11px] text-amber-800 px-1">{voiceError}</p>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={togglePushToTalk}
                aria-label={isListening ? 'Stop voice input' : 'Push to talk'}
                title={micSupported ? 'Push-to-talk (never listens continuously)' : 'Voice input unsupported in this browser'}
                className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                  isListening
                    ? 'bg-[#D9381E] border-[#D9381E] text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? 'Listening... tap mic when done' : 'Ask about form, combos, soreness, or your plan...'}
                className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-[#F7F8FA] text-slate-900 placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message to AI coach"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
            <p className="text-[11px] text-slate-400 px-1">
              Push-to-talk only activates after clicking the microphone button. {micSupported ? 'Voice input supported in this browser.' : 'Text chat fallback active (speech input unsupported here).'}
            </p>
          </div>
        </div>
      ) : (
        /* VIDEO FORM ANALYSIS TAB */
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Upload Striking Clip for Form Analysis
              </h2>
              <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                Your browser extracts 5 sequential keyframes locally using HTML5 canvas so you can inspect your movement timeline immediately and send lightweight snapshots to Gemini for structured technique feedback. Filming from a bright 45° front-side angle showing head to feet works best.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Movement focus</span>
                <select
                  value={focusMovement}
                  onChange={(e) => setFocusMovement(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                >
                  {MOVEMENT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Optional note for coach</span>
                <input
                  type="text"
                  value={videoNotes}
                  onChange={(e) => setVideoNotes(e.target.value)}
                  placeholder="e.g., Am I dropping my right hand on the jab?"
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white text-slate-900"
                />
              </label>
            </div>

            {/* File upload drop zone */}
            <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 rounded-xl bg-[#F7F8FA] hover:bg-slate-100/70 transition-colors cursor-pointer text-center">
              <Upload className="w-6 h-6 text-slate-500 mb-2" />
              <span className="text-sm font-semibold text-slate-900">
                {selectedFile ? selectedFile.name : 'Choose a short workout video (MP4, WebM, MOV)'}
              </span>
              <span className="text-xs text-slate-500 mt-1">
                {selectedFile
                  ? `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB · ${videoDuration ? `${videoDuration}s clip` : 'Processing...'}`
                  : 'Best results: 8–30 seconds, max 40 MB, full body visible'}
              </span>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => void handleVideoFileChange(e)}
                className="sr-only"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs text-slate-600">
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-slate-200">
                <strong className="text-slate-900 block mb-0.5">1. Camera angle</strong>
                Place phone chest-high at a 45° front-side angle showing head through both feet.
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-slate-200">
                <strong className="text-slate-900 block mb-0.5">2. Clear space</strong>
                Ensure a bright background and clutter-free mat area with zero wall impact.
              </div>
              <div className="p-3 rounded-lg bg-[#F7F8FA] border border-slate-200">
                <strong className="text-slate-900 block mb-0.5">3. Pace & length</strong>
                Throw 3–5 controlled reps over 8–20 seconds so each keyframe captures clean form.
              </div>
            </div>

            {videoStage === 'extracting' && (
              <p className="text-xs text-slate-600">Extracting sequential keyframes in your browser...</p>
            )}

            {/* Extracted keyframe timeline */}
            {extractedFrames.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-800">
                    Extracted Keyframes ({extractedFrames.length} moments)
                  </p>
                  <button
                    type="button"
                    disabled={videoStage === 'analyzing'}
                    onClick={() => void handleAnalyzeVideo()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#D9381E] text-white hover:bg-[#BE2F18] disabled:opacity-50 transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    {videoStage === 'analyzing' ? 'Analyzing form...' : 'Analyze Striking Form'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {extractedFrames.map((frame) => (
                    <div
                      key={frame.timeLabel}
                      className="rounded-lg overflow-hidden border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={frame.dataUrl}
                        alt={`Extracted frame at ${frame.timeLabel}`}
                        className="w-full h-28 object-cover"
                      />
                      <div className="px-2 py-1 text-[11px] font-mono-num text-slate-600 bg-white border-t border-slate-100 text-center">
                        {frame.timeLabel}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {videoError && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{videoError}</span>
              </div>
            )}
          </div>

          {/* Latest analysis display */}
          {latestAnalysis && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">
                    {latestAnalysis.fileName} · {latestAnalysis.frameCountAnalyzed} keyframes ·{' '}
                    {new Date(latestAnalysis.analyzedAt).toLocaleDateString()}
                  </p>
                  <h3 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
                    Form Review: {latestAnalysis.focusMovement}
                  </h3>
                </div>
                {ttsSupported && (
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        `${latestAnalysis.summary}. Priority corrections: ${latestAnalysis.priorityCorrections.join('. ')}`,
                        { rate: profile.voice.speechRate }
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Read Feedback
                  </button>
                )}
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{latestAnalysis.summary}</p>
              <p className="text-xs text-slate-500 italic">{latestAnalysis.confidenceNote}</p>

              {/* 4 biomechanical checkpoints */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(
                  [
                    ['Guard Check', latestAnalysis.guardCheck],
                    ['Stance & Footwork', latestAnalysis.stanceAndFootwork],
                    ['Hip Rotation & Balance', latestAnalysis.hipRotationAndBalance],
                    ['Breathing & Tempo', latestAnalysis.breathingAndTempo],
                  ] as const
                ).map(([title, text]) => (
                  <div key={title} className="p-4 rounded-xl bg-[#F7F8FA] border border-slate-200">
                    <h4 className="text-xs font-bold text-slate-900 mb-1">{title}</h4>
                    <p className="text-xs text-slate-600 leading-relaxed">{text}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-2">What Went Well</h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {latestAnalysis.strengths.map((s) => (
                      <li key={s} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-900 mb-2">Priority Corrections</h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {latestAnalysis.priorityCorrections.map((c) => (
                      <li key={c} className="flex items-start gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {latestAnalysis.timestampedObservations.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <h4 className="text-xs font-bold text-slate-900 mb-2">Frame-by-Frame Notes</h4>
                  <div className="divide-y divide-slate-100">
                    {latestAnalysis.timestampedObservations.map((obs, i) => (
                      <div key={i} className="py-2 flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                        <span className="font-mono-num font-semibold text-[#D9381E] w-14 shrink-0">
                          {obs.timeLabel}
                        </span>
                        <span className="text-slate-700 flex-1">{obs.observation}</span>
                        <span className="text-slate-500 italic">{obs.cue}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="p-3.5 rounded-lg bg-[#F7F8FA] border border-slate-200 text-xs text-slate-700 space-y-1">
                <p className="font-semibold text-slate-900">Recommended Solo Drills</p>
                <p>{latestAnalysis.recommendedDrills.join(' · ')}</p>
              </div>
            </div>
          )}

          {/* Previous saved video analyses */}
          {videoAnalyses.length > 1 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Saved Form Reviews</h3>
              <div className="divide-y divide-slate-100">
                {videoAnalyses.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLatestAnalysis(item)}
                    className="w-full py-2.5 flex items-center justify-between text-left text-xs hover:bg-slate-50 px-2 rounded-md"
                  >
                    <span className="font-medium text-slate-900">
                      {item.focusMovement} — {item.fileName}
                    </span>
                    <span className="font-mono-num text-slate-500">
                      {new Date(item.analyzedAt).toLocaleDateString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
