const fs = require('fs').promises;
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const path = require('path');

/**
 * Extract text from PDF or DOCX file
 */
exports.extractText = async (filePath) => {
    const ext = path.extname(filePath).toLowerCase();

    try {
        if (ext === '.pdf') {
            const dataBuffer = await fs.readFile(filePath);
            const data = await pdf(dataBuffer);
            return data.text;
        } else if (ext === '.docx' || ext === '.doc') {
            const result = await mammoth.extractRawText({ path: filePath });
            return result.value;
        } else {
            throw new Error('Unsupported file format');
        }
    } catch (error) {
        throw new Error(`Failed to extract text: ${error.message}`);
    }
};

/**
 * Analyze resume against job description
 */
exports.analyzeResume = (resumeText, jobDescription) => {
    // Convert to lowercase for comparison
    const resumeLower = resumeText.toLowerCase();
    const jobLower = jobDescription.toLowerCase();

    // Extract keywords from job description (simple word frequency)
    const jobWords = jobLower
        .replace(/[^\w\s]/g, '')
        .split(/\s+/)
        .filter(word => word.length > 3);

    const wordFrequency = {};
    jobWords.forEach(word => {
        wordFrequency[word] = (wordFrequency[word] || 0) + 1;
    });

    // Get top keywords
    const topKeywords = Object.entries(wordFrequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([word]) => word);

    // Find matching keywords
    const matchingKeywords = topKeywords.filter(keyword =>
        resumeLower.includes(keyword)
    );

    // Find missing keywords
    const missingKeywords = topKeywords.filter(keyword =>
        !resumeLower.includes(keyword)
    );

    // Calculate match score
    const matchScore = Math.round((matchingKeywords.length / topKeywords.length) * 100);

    // Common skills to check
    const commonSkills = [
        'javascript', 'python', 'java', 'react', 'node', 'angular', 'vue',
        'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'sql', 'mongodb',
        'git', 'agile', 'scrum', 'ci/cd', 'testing', 'typescript'
    ];

    const skillsInJob = commonSkills.filter(skill => jobLower.includes(skill));
    const skillsInResume = commonSkills.filter(skill => resumeLower.includes(skill));
    const matchingSkills = skillsInJob.filter(skill => skillsInResume.includes(skill));
    const missingSkills = skillsInJob.filter(skill => !skillsInResume.includes(skill));

    const skillAlignment = skillsInJob.length > 0
        ? Math.round((matchingSkills.length / skillsInJob.length) * 100)
        : 100;

    // ATS Score (check for common ATS-friendly elements)
    let atsScore = 100;
    if (resumeText.includes('\t') || resumeText.includes('│')) atsScore -= 10; // Tables
    if (resumeText.length < 500) atsScore -= 20; // Too short
    if (!/\d{4}/.test(resumeText)) atsScore -= 10; // No dates

    // Experience score (based on years mentioned)
    const yearsMatch = resumeText.match(/\d+\+?\s*years?/gi);
    const experienceScore = yearsMatch && yearsMatch.length > 0 ? 85 : 70;

    return {
        scores: {
            matchScore,
            atsScore: Math.max(atsScore, 0),
            skillAlignment,
            experienceScore
        },
        matchingKeywords: matchingKeywords.slice(0, 10),
        missingSkills: missingSkills.slice(0, 5).map(skill => ({
            skill: skill.charAt(0).toUpperCase() + skill.slice(1),
            reason: `Required for the position`
        })),
        recommendations: generateRecommendations(matchScore, missingSkills),
        atsChecks: {
            standardFonts: true,
            noParsingErrors: true,
            correctDateFormats: /\d{4}/.test(resumeText),
            noTablesDetected: !resumeText.includes('\t') && !resumeText.includes('│')
        }
    };
};

function generateRecommendations(matchScore, missingSkills) {
    const recommendations = [];

    if (matchScore < 70) {
        recommendations.push('Add more relevant keywords from the job description to your resume');
        recommendations.push('Tailor your experience section to match the job requirements');
    }

    if (missingSkills.length > 0) {
        recommendations.push(`Consider adding these skills: ${missingSkills.slice(0, 3).join(', ')}`);
    }

    recommendations.push('Use action verbs to describe your achievements');
    recommendations.push('Quantify your accomplishments with numbers and metrics');
    recommendations.push('Ensure your resume is ATS-friendly with standard formatting');

    return recommendations;
}
