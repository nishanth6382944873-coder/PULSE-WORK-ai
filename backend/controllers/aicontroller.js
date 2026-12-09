const { getGeminiClient, getGeminiModel } = require("../config/aiconfig");

// POST /api/ai/generate
const generateResponse = async (req, res) => {
  try {
    const { prompt } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: "Prompt is required"
      });
    }

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: getGeminiModel(),
      contents: prompt.trim()
    });

    res.status(200).json({
      success: true,
      response: response.text
    });
  } catch (error) {
    console.error("Gemini Error:", error.message);

    res.status(500).json({
      success: false,
      message: error.message || "Failed to generate task summary"
    });
  }
};

module.exports = { generateResponse };
