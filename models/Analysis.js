const mongoose = require('mongoose');

const analysisSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false // Allow guest users
    },
    resumeFileName: {
        type: String,
        required: true
    },
    resumePath: {
        type: String,
        required: true
    },
    resumeText: {
        type: String,
        required: true
    },
    jobDescription: {
        type: String,
        required: true
    },
    scores: {
        matchScore: {
            type: Number,
            default: 0
        },
        atsScore: {
            type: Number,
            default: 0
        },
        skillAlignment: {
            type: Number,
            default: 0
        },
        experienceScore: {
            type: Number,
            default: 0
        }
    },
    matchingKeywords: [{
        type: String
    }],
    missingSkills: [{
        skill: String,
        reason: String
    }],
    recommendations: [{
        type: String
    }],
    atsChecks: {
        standardFonts: { type: Boolean, default: true },
        noParsingErrors: { type: Boolean, default: true },
        correctDateFormats: { type: Boolean, default: true },
        noTablesDetected: { type: Boolean, default: true }
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Analysis', analysisSchema);
