// routes/analyze.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');

// 1. Import the Google GenAI library
const { GoogleGenerativeAI } = require('@google/generative-ai');

// 2. Initialize the client with your new key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ---
// @route   POST /api/analyze
// @desc    Analyze a job description against a user's resume
// @access  Private (Protected)
// ---
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { jobText } = req.body;
    if (!jobText || jobText.trim() === '') {
      return res.status(400).json({ error: 'Job description text is required.' });
    }

    // 1. Get the user's resume from the database (same as before)
    const user = await User.findById(req.user.id).select('-password');
    if (!user || !user.resumeText || user.resumeText.trim() === '') {
      return res.status(400).json({ error: 'No resume found. Please upload one.' });
    }
    const resumeText = user.resumeText;

    // 2. === THE AI MAGIC (Gemini Version) ===
    console.log("Contacting Google Gemini API...");

    // This prompt is correct and asks for JSON
    const fullPrompt = `
      You are an expert career coach. Compare the following RESUME against the JOB_DESCRIPTION.
      Your response MUST be a valid JSON object with the following exact structure:
      {
        "matchScore": <a number from 0 to 100 representing the match percentage>,
        "scoreReasoning": "<a one-sentence explanation for the score>",
        "strengths": ["...", "..."],
        "weaknesses": ["...", "..."],
        "actionable_tips": ["...", "..."],
        "missingKeywords": ["A list of 3-5 critical keywords or skills from the job description that are NOT present in the resume."]
      }

      RESUME:
      """
      ${resumeText}
      """

      JOB_DESCRIPTION:
      """
      ${jobText}
      """
    `;

    // 3. Make the API call

    // === THIS IS THE FIX ===
    // We must use a specific, available model name.
    // "gemini-1.5-flash-latest" is the correct one.
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash", // <-- THE FIX IS HERE
      generationConfig: {
        responseMimeType: "application/json",
      },
    });
    // === END OF FIX ===

    const result = await model.generateContent(fullPrompt);
    const response = await result.response;
    const aiResponse = response.text();

    console.log("AI analysis received from Gemini.");

    // 4. Parse the JSON string from the AI
    const aiAnalysis = JSON.parse(aiResponse);

    // 5. Send the *real* analysis back
    res.json(aiAnalysis);

  } catch (error) {
    console.error("Error in /analyze route:", error);
    // This will now show any new errors if they occur
    res.status(500).send('Server Error: ' + error.message);
  }
});

module.exports = router;