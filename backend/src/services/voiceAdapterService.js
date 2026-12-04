import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { AiProviderError, classifyProviderFailure } from "./aiService.js";

export const getVoiceProviderCapabilities = () => ({
  defaultAdapter: "web_speech",
  adapters: [
    {
      id: "web_speech",
      label: "Browser Web Speech API",
      enabled: true,
      supportsStreamingMic: true,
      supportsTts: true,
      notes: "Runs locally via browser SpeechRecognition & SpeechSynthesis with manual transcript editing fallback."
    },
    {
      id: "gemini_live",
      label: "Gemini Live Ephemeral Token",
      enabled: Boolean(env.geminiLiveEnabled),
      model: env.geminiLiveModel,
      notes: env.geminiLiveEnabled
        ? "Server-issued constrained ephemeral tokens enabled."
        : "Disabled on server (set GEMINI_LIVE_ENABLED=true when Gemini Live quota is configured)."
    }
  ]
});

export const issueGeminiLiveEphemeralToken = async () => {
  if (!env.geminiLiveEnabled) {
    throw new AiProviderError(
      "Gemini Live direct audio tokens are disabled on this server; using Web Speech turn-based studio.",
      "LIVE_VOICE_DISABLED",
      503
    );
  }

  if (!env.geminiApiKey) {
    throw new AiProviderError(
      "Gemini API key is missing for Live session tokens.",
      "AI_AUTH_FAILED",
      503
    );
  }

  try {
    const liveClient = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: { apiVersion: "v1alpha" }
    });
    const expireTime = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    const token = await liveClient.authTokens.create({
      config: {
        uses: 1,
        expireTime
      }
    });
    return {
      adapter: "gemini_live",
      model: env.geminiLiveModel,
      token: token?.name || "",
      expireTime
    };
  } catch (error) {
    const classified = classifyProviderFailure(error?.message);
    throw new AiProviderError(classified.message, classified.code, classified.statusCode);
  }
};
