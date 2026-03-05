/**
 * Supabase Configuration
 * 
 * This file initializes and exports the Supabase client for use throughout the application.
 * Make sure to set your SUPABASE_URL and SUPABASE_ANON_KEY in the .env file.
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

let supabase = null;
let supabaseAdmin = null;

try {
    // Basic validation to prevent immediate crash
    if (!supabaseUrl || !supabaseUrl.startsWith('http')) {
        console.warn('⚠️  Invalid SUPABASE_URL. Supabase features will be disabled.');
    } else {
        supabase = createClient(supabaseUrl, supabaseAnonKey, {
            auth: {
                autoRefreshToken: true,
                persistSession: true,
                detectSessionInUrl: false
            }
        });

        // Admin client with service role key (for server-side operations)
        if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
            supabaseAdmin = createClient(supabaseUrl, process.env.SUPABASE_SERVICE_ROLE_KEY, {
                auth: {
                    autoRefreshToken: false,
                    persistSession: false
                }
            });
        }
    }
} catch (error) {
    console.warn('⚠️  Failed to initialize Supabase client:', error.message);
}

// Test connection
const testConnection = async () => {
    if (!supabase) return;

    try {
        const { data, error } = await supabase.from('users').select('count', { count: 'exact', head: true });
        if (error) {
            console.warn('⚠️  Supabase connection issue:', error.message);
        } else {
            console.log('✅ Supabase connected successfully');
        }
    } catch (err) {
        console.warn('⚠️  Supabase connection test failed:', err.message);
    }
};

// Run connection test if initialized
if (supabase) {
    testConnection();
}

module.exports = {
    supabase,
    supabaseAdmin
};
