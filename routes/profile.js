// routes/profile.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const PDFParser = require('pdf2json');
const authMiddleware = require('../middleware/authMiddleware');
const User = require('../models/User');

// Configure Multer to store the file in memory
// We don't need to save the file, just read it
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// ---
// @route   POST /api/profile/upload-resume
// @desc    Upload a resume PDF, parse it, and save the text
// @access  Private
// ---
// routes/profile.js

// ... (keep all the 'require' statements at the top) ...
// const pdfParse = require('pdf-parse'); // <-- MAKE SURE THIS IS DELETED

router.post('/upload-resume', [authMiddleware, upload.single('resume')], (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const dataBuffer = req.file.buffer;

    // 1. Create a new parser instance from pdf2json
    const pdfParser = new PDFParser();

    // 2. Set up an error handler for the parser
    pdfParser.on('pdfParser_error', (errData) => {
      // === THIS IS THE NEW PART ===
      // Check for the specific error message
      if (errData.parserError && errData.parserError.toString().includes('Invalid XRef')) {
        return res.status(400).json({ 
          error: 'This PDF is corrupted or in an unsupported format. Please try re-saving it or use a different file.' 
        });
      }
      
      // Fallback for any other parsing errors
      return res.status(500).json({ error: 'Server error parsing PDF.' });
    });

    // 3. Set up the success handler
    pdfParser.on('pdfParser_dataReady', (pdfData) => {
      // 4. Extract the text. pdf2json returns a complex object.
      // This line flattens it all into a single string.
      const resumeText = pdfData.Pages.flatMap(page => 
          page.Texts.flatMap(text => 
              text.R.map(r => r.T)
          )
      ).join(' ');

      if (!resumeText || resumeText.trim() === '') {
        return res.status(400).json({ error: 'Could not extract text from PDF.' });
      }

      // 5. Save the text to the user.
      // We do this inside an async function.
      (async () => {
        try {
          const user = await User.findById(req.user.id);
          if (!user) {
            return res.status(404).json({ error: 'User not found.' });
          }

          // The text is sometimes URL-encoded, this cleans it.
         user.resumeText = decodeURIComponent(resumeText);
         user.resumeFilename = req.file.originalname; // <-- Save the original filename
         await user.save();

        res.json({ 
          success: true, 
          message: 'Resume uploaded and parsed successfully!',
          resumeSnippet: user.resumeText.substring(0, 100) + '...',
          resumeFilename: user.resumeFilename // <-- Return the new filename
        });
        } catch (dbError) {
          console.error("Database Save Error:", dbError);
          res.status(500).json({ error: 'Server error saving resume.' });
        }
      })(); // Immediately call the async function
    });

    // 6. Start parsing the file buffer
    pdfParser.parseBuffer(dataBuffer);

  } catch (error) {
    console.error("Main Upload Error:", error);
    res.status(500).json({ error: 'Server error processing file.' });
  }
});

module.exports = router;