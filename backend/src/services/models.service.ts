import { ChatGoogle } from "@langchain/google";
import {ChatMistralAI} from "@langchain/mistralai"
import {ChatCohere} from "@langchain/cohere";
import appConfig from "../config/config.js";

export const geminiModel = new ChatGoogle({
  apiKey: appConfig.GOOGLE_API_KEY,
  model: "gemini-flash-latest",
});


// Fallback to Cohere because Mistral API key has no billing budget (402)
export const mistralModel = new ChatCohere({
  apiKey: appConfig.COHERE_API_KEY,
  model: "command-a-03-2025",
});

export const cohereModel = new ChatCohere({
  apiKey: appConfig.COHERE_API_KEY,
  model: "command-a-03-2025",
});