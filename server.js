require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, '../'))); // Serve frontend files

// Request logging middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
});

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/analysis', require('./routes/analysis'));

// Basic API endpoint
app.get('/api/message', (req, res) => {
    res.json({
        success: true,
        message: 'Backend connected successfully!',
        features: [
            'Resume Upload & Parsing',
            'AI-Powered Analysis',
            'User Authentication',
            'Analysis History',
            'ATS Score Calculation'
        ]
    });
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({
        success: true,
        status: 'Server is running',
        timestamp: new Date().toISOString()
    });
});

// Config endpoint - serves public Supabase credentials
app.get('/api/config', (req, res) => {
    res.json({
        success: true,
        config: {
            supabaseUrl: process.env.SUPABASE_URL || '',
            supabaseAnonKey: process.env.SUPABASE_ANON_KEY || ''
        }
    });
});

// Serve frontend pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../index.html'));
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        message: err.message || 'Server Error'
    });
});



app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║           🚀 Resume AI Server Running                     ║
║                                                            ║
║           📍 URL: http://localhost:${PORT}                    ║
║           🕐 Started: ${new Date().toLocaleString()}      ║
║                                                            ║
║           ✨ Features Enabled:                            ║
║              • Resume Upload & Parsing                     ║
║              • AI Analysis Engine                          ║
║              • User Authentication                         ║
║              • Analysis History                            ║
║              • ATS Score Calculation                       ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
    `);
});
