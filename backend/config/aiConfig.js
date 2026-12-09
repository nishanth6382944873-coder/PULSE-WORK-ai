const { GoogleGenAI } = require("@google/genai");

function getGeminiClient() {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured in .env");
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  });
}

function getGeminiModel() {
  return process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
}

module.exports = { getGeminiClient, getGeminiModel };
