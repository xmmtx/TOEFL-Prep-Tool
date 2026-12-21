export type QwenVoicePool = "authoritative" | "young" | "service";

export type QwenVoicePoolMembers = {
  readonly female: readonly string[];
  readonly male: readonly string[];
};

export const QWEN_VOICE_POOLS: Readonly<Record<QwenVoicePool, QwenVoicePoolMembers>> = {
  authoritative: {
    female: [
      "adult female voice, clear and measured, neutral North American English",
      "adult female voice, calm and precise, neutral British English",
      "adult female voice, confident and articulate, neutral Australian English",
    ],
    male: [
      "adult male voice, clear and measured, neutral North American English",
      "adult male voice, calm and precise, neutral British English",
      "adult male voice, confident and articulate, neutral Australian English",
    ],
  },
  young: {
    female: [
      "young adult female voice, bright and natural, neutral North American English",
      "young adult female voice, warm and relaxed, neutral British English",
      "young adult female voice, lively and clear, neutral Australian English",
    ],
    male: [
      "young adult male voice, bright and natural, neutral North American English",
      "young adult male voice, warm and relaxed, neutral British English",
      "young adult male voice, lively and clear, neutral Australian English",
    ],
  },
  service: {
    female: [
      "adult female voice, warm and welcoming, neutral North American English",
      "adult female voice, friendly and composed, neutral British English",
      "adult female voice, helpful and conversational, neutral Australian English",
    ],
    male: [
      "adult male voice, warm and welcoming, neutral North American English",
      "adult male voice, friendly and composed, neutral British English",
      "adult male voice, helpful and conversational, neutral Australian English",
    ],
  },
};

export const QWEN_VOICE_POOL_NAMES: readonly QwenVoicePool[] = ["authoritative", "young", "service"];