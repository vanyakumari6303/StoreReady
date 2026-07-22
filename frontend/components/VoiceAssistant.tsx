"use client";

import React, { useState, useEffect, useRef } from "react";
import { Mic, MicOff, X, Volume2, VolumeX, Send, RefreshCw, Sparkles, CheckCircle2 } from "lucide-react";
import client from "@/lib/api/client";

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

declare global {
  interface Window {
    SpeechRecognition: { new (): SpeechRecognition };
    webkitSpeechRecognition: { new (): SpeechRecognition };
  }
}

export default function VoiceAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [replyMessage, setReplyMessage] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);

  // Initialize SpeechRecognition
  useEffect(() => {
    if (typeof window !== "undefined") {
      const SpeechRecognitionConstructor =
        window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognitionConstructor) {
        const rec = new SpeechRecognitionConstructor();
        rec.continuous = false;
        rec.interimResults = false;
        rec.lang = "en-IN"; // Set language locale supporting mixed English/Hindi accents

        rec.onstart = () => {
          setIsListening(true);
          setError("");
        };

        rec.onresult = (event: SpeechRecognitionEvent) => {
          const resultText = event.results[0][0].transcript;
          setTranscript(resultText);
          handleSubmitCommand(resultText);
        };

        rec.onerror = (event: SpeechRecognitionErrorEvent) => {
          console.error("Speech Recognition Error:", event.error);
          setError(`Mic error: ${event.error}. Please type below.`);
          setIsListening(false);
        };

        rec.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = rec;
      }
    }
  }, []);

  const toggleListen = async () => {
    if (!recognitionRef.current) {
      setError("Web Speech API not supported in this browser. Please type your command below.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      return;
    }

    // Check if we are on an insecure HTTP context (not localhost)
    const isInsecureContext =
      typeof window !== "undefined" &&
      window.location.protocol === "http:" &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1";

    if (isInsecureContext) {
      setError(
        "Microphone requires a secure connection (HTTPS). You can still type commands in the text box below."
      );
      return;
    }

    // Pre-check microphone permission before starting recognition
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Permission granted — stop the stream immediately (we only needed the grant)
      stream.getTracks().forEach((t) => t.stop());
    } catch (permErr: unknown) {
      const error = permErr as { name?: string; message?: string };
      if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
        setError(
          "Microphone access was denied. Please allow mic permissions in your browser settings, then try again."
        );
      } else {
        setError(`Mic error: ${error.message}. Please type your command below.`);
      }
      return;
    }

    // All clear — start speech recognition
    setTranscript("");
    setReplyMessage("");
    recognitionRef.current.start();
  };

  const speakText = (text: string) => {
    if (!speechEnabled || typeof window === "undefined" || !window.speechSynthesis) return;

    // Stop ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    // Auto-detect Hindi locale for Hindi output
    if (/[\u0900-\u097F]/.test(text)) {
      utterance.lang = "hi-IN";
    } else {
      utterance.lang = "en-IN";
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  async function handleSubmitCommand(commandText: string) {
    if (!commandText.trim()) return;
    setLoading(true);
    setReplyMessage("");
    try {
      const res = await client.post("/voice/parse", { text: commandText });
      const data = res.data;
      
      setReplyMessage(data.message);
      speakText(data.message);

      // Trigger automatic UI refresh if stock/order was successfully updated
      if (data.success) {
        setTimeout(() => {
          window.location.reload();
        }, 2200);
      }
    } catch (e: unknown) {
      const error = e as { response?: { data?: { detail?: string } } };
      const errMsg = error.response?.data?.detail || "Voice command processing failed.";
      setReplyMessage(errMsg);
      speakText(errMsg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {/* Floating Microphone Trigger Icon */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-40 p-4 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xl hover:scale-110 transition-all flex items-center justify-center border border-indigo-500/25 animate-pulse"
        aria-label="Open Voice Assistant"
      >
        <Mic className="w-6 h-6" />
      </button>

      {/* Slide-Up Voice Console Panel Drawer */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-full max-w-[340px] bg-zinc-950 border border-zinc-800 text-white rounded-3xl shadow-2xl p-5 space-y-4 animate-in slide-in-from-bottom duration-200">
          
          {/* Header Actions */}
          <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-indigo-400 animate-spin" />
              <span className="text-xs font-black uppercase tracking-wider text-indigo-400">Voice Assistant</span>
            </div>
            <div className="flex items-center gap-1.5">
              {/* Toggle Audio Output Speaking Mode */}
              <button
                onClick={() => {
                  setSpeechEnabled(!speechEnabled);
                  if (speechEnabled) window.speechSynthesis?.cancel();
                }}
                className="p-1.5 rounded-lg hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors"
                title="Toggle Voice Response"
              >
                {speechEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              {/* Close Console */}
              <button
                onClick={() => {
                  setIsOpen(false);
                  window.speechSynthesis?.cancel();
                }}
                className="p-1.5 rounded-lg hover:bg-zinc-900 text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* Interactive Mic Status Display */}
          <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 rounded-2xl bg-zinc-900/60 border border-zinc-900">
            <button
              onClick={toggleListen}
              className={`p-6 rounded-full relative flex items-center justify-center transition-all ${
                isListening 
                  ? "bg-rose-600 animate-ping text-white" 
                  : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
              }`}
            >
              {isListening ? <MicOff className="w-7 h-7" /> : <Mic className="w-7 h-7" />}
            </button>
            
            <div className="space-y-1">
              <p className="text-xs font-bold text-zinc-450 uppercase tracking-wider">
                {isListening ? "Listening Accent..." : "Tap Mic & Speak"}
              </p>
              <p className="text-[10px] text-zinc-500 font-semibold leading-relaxed">
                Accepts English &amp; Hindi (mixed syntax) commands.
              </p>
            </div>
          </div>

          {/* User input transcription panel */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Transcription text</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Or type e.g. update stock of item to 50..."
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmitCommand(transcript)}
                className="w-full pl-3 pr-10 py-2.5 rounded-xl border border-zinc-800 bg-zinc-900/40 text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <button
                onClick={() => handleSubmitCommand(transcript)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-zinc-800 text-indigo-400 hover:text-indigo-200 transition-all"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Status logs */}
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-900/50 space-y-1.5">
              <p className="text-[10px] font-bold text-rose-400">{error}</p>
              {(error.includes("HTTPS") || error.includes("denied")) && (
                <p className="text-[10px] text-zinc-400 font-semibold leading-relaxed">
                  💡 <span className="text-indigo-400 font-bold">Tip:</span> You can still control your store by typing commands below — it works exactly the same!
                </p>
              )}
            </div>
          )}

          {/* Reply Text Output Panel */}
          {loading && (
            <div className="flex items-center justify-center gap-2 p-3 text-xs font-semibold text-indigo-400 bg-indigo-950/20 border border-indigo-900/50 rounded-xl">
              <RefreshCw className="w-4 h-4 animate-spin" /> Intent Analysis...
            </div>
          )}

          {replyMessage && (
            <div className="p-3.5 rounded-2xl bg-zinc-900/90 border border-zinc-800 flex items-start gap-2.5">
              <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500 flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="block text-[9px] font-bold text-zinc-500 uppercase tracking-wider">System Action Response</span>
                <p className="text-xs font-extrabold text-zinc-150 leading-relaxed">{replyMessage}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
