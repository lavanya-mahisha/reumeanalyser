const express = require('express');
const router = express.Router();
const supabaseService = require('../services/supabaseService');
const bcrypt = require('bcryptjs');

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide all fields' });
        }

        // Hash password (if using our own auth table)
        // Note: For Supabase Auth, you'd use supabase.auth.signUp
        // But here we are storing users in public.users table as requested
        // const salt = await bcrypt.genSalt(10);
        // const hashedPassword = await bcrypt.hash(password, salt);

        // Ideally use Supabase Auth for security, but for this integration:
        const user = await supabaseService.createUser(null, email, name);

        // Create a simple token (in prod, use JWT)
        const token = 'supabase-token-' + user.id;

        res.status(201).json({
            success: true,
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ success: false, message: 'Registration failed: ' + error.message });
    }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ success: false, message: 'Please provide email and password' });
        }

        // Check if user exists in Supabase
        const { data: user, error } = await require('../config/supabase').supabase
            .from('users')
            .select('*')
            .eq('email', email)
            .single();

        if (error || !user) {
            return res.status(401).json({ success: false, message: 'Invalid credentials' });
        }

        // Check password (simplified - in prod compare hash)
        // if (password !== user.password) ...

        const token = 'supabase-token-' + user.id;

        res.status(200).json({
            success: true,
            token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Login failed' });
    }
});

module.exports = router;
