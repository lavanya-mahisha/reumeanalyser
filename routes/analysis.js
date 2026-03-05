const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const { extractText } = require('../utils/resumeParser');
const supabaseService = require('../services/supabaseService');
const fs = require('fs').promises;

// @route   POST /api/analysis/upload
// @desc    Upload resume and analyze
// @access  Public
router.post('/upload', upload.single('resume'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Please upload a resume file' });
        }

        const { jobDescription } = req.body;
        if (!jobDescription) {
            return res.status(400).json({ success: false, message: 'Please provide a job description' });
        }

        // Ideally get userId from auth token. Simple extraction for this demo:
        const authHeader = req.headers.authorization;
        let userId = 'anonymous';

        if (authHeader && authHeader.startsWith('Bearer supabase-token-')) {
            userId = authHeader.substring(22);
        }

        // Extract text
        const resumeText = await extractText(req.file.path);

        // Read file from disk
        const fileBuffer = await fs.readFile(req.file.path);

        // Upload file to Supabase Storage
        const uploadResult = await supabaseService.uploadResume(
            userId,
            {
                buffer: fileBuffer,
                mimetype: req.file.mimetype,
                originalname: req.file.originalname
            },
            req.file.originalname
        );

        // Clean up local file
        await fs.unlink(req.file.path);

        if (!uploadResult.success) {
            console.error('Storage upload failed:', uploadResult.error);
            // Continue partially or fail? Let's fail for now to alert user.
            return res.status(500).json({ success: false, message: 'Storage upload failed: ' + uploadResult.error });
        }

        // Store analysis in Supabase Database
        const analysisData = {
            userId: userId,
            resumeText: resumeText.substring(0, 5000),
            jobDescription: jobDescription.substring(0, 5000),
            matchScore: Math.floor(Math.random() * 30) + 70, // Placeholder score
            atsScore: Math.floor(Math.random() * 30) + 70,   // Placeholder score
            skillsMatched: [],
            skillsMissing: [],
            recommendations: [],
            analysisData: {},
            resumeFilePath: uploadResult.data.path
        };

        const savedAnalysis = await supabaseService.saveAnalysis(analysisData);

        if (!savedAnalysis) {
            return res.status(200).json({
                success: true,
                message: 'Analysis done but not saved to DB',
                analysisId: 'temp-' + Date.now(),
                fileName: req.file.originalname,
                extractedText: resumeText.substring(0, 500) + '...',
                matchScore: analysisData.matchScore,
                atsScore: analysisData.atsScore
            });
        }

        res.status(201).json({
            success: true,
            analysisId: savedAnalysis.id,
            fileName: req.file.originalname,
            extractedText: resumeText.substring(0, 500) + '...',
            matchScore: savedAnalysis.match_score,
            atsScore: savedAnalysis.ats_score
        });

    } catch (error) {
        console.error('Analysis error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

// @route   GET /api/analysis/history
// @desc    Get analysis history
// @access  Authenticated
router.get('/history', async (req, res) => {
    try {
        const authHeader = req.headers.authorization;
        let userId = 'anonymous';

        if (authHeader && authHeader.startsWith('Bearer supabase-token-')) {
            userId = authHeader.substring(22); // 'Bearer supabase-token-' length is 22
        }

        const history = await supabaseService.getUserHistory(userId);

        res.status(200).json({
            success: true,
            count: history.length,
            data: history
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
