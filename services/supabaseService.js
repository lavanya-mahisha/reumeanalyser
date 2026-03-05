const { supabase, supabaseAdmin } = require('../config/supabase');

class SupabaseService {
    // ---- USER AUTHENTICATION & MANAGEMENT ----

    // Create or update user in our public.users table
    async createUser(authUserId, email, name) {
        try {
            // Check if user already exists
            const { data: existingUser } = await supabase
                .from('users')
                .select('*')
                .eq('email', email)
                .single();

            if (existingUser) {
                // Update last login
                await supabase
                    .from('users')
                    .update({ last_login: new Date() })
                    .eq('id', existingUser.id);
                return existingUser;
            }

            // Create new user
            const { data, error } = await supabase
                .from('users')
                .insert([
                    {
                        email,
                        name,
                        last_login: new Date(),
                        password_hash: 'dummy_hash_default' // Required by your DB schema
                    }
                ])
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error creating user:', error);
            throw error;
        }
    }

    // Get user by ID
    async getUserById(userId) {
        try {
            const { data, error } = await supabase
                .from('users')
                .select('*')
                .eq('id', userId)
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error fetching user:', error);
            return null;
        }
    }

    // ---- RESUME ANALYSIS STORAGE ----

    // Save analysis result
    async saveAnalysis(analysisData) {
        try {
            const { data, error } = await supabase
                .from('resume_analyses')
                .insert([{
                    user_id: analysisData.userId,
                    resume_text: analysisData.resumeText,
                    job_description: analysisData.jobDescription,
                    match_score: analysisData.matchScore,
                    ats_score: analysisData.atsScore,
                    skills_matched: analysisData.skillsMatched,
                    skills_missing: analysisData.skillsMissing,
                    recommendations: analysisData.recommendations,
                    analysis_data: analysisData, // Store full JSON for future reference
                    resume_file_path: analysisData.resumeFilePath
                }])
                .select()
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error saving analysis:', error);
            // Don't throw - fallback to returning local object if DB fails
            return null;
        }
    }

    // Get user's analysis history
    async getUserHistory(userId) {
        try {
            const { data, error } = await supabase
                .from('resume_analyses')
                .select('id, created_at, match_score, ats_score, resume_file_path, analysis_data')
                .eq('user_id', userId)
                .order('created_at', { ascending: false })
                .limit(20);

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error fetching history:', error);
            return [];
        }
    }

    // Get specific analysis
    async getAnalysisById(analysisId) {
        try {
            const { data, error } = await supabase
                .from('resume_analyses')
                .select('*')
                .eq('id', analysisId)
                .single();

            if (error) throw error;
            return data;
        } catch (error) {
            console.error('Error fetching analysis:', error);
            return null;
        }
    }

    // ---- FILE STORAGE ----

    // Upload resume file to Supabase Storage
    async uploadResume(userId, file, fileName) {
        try {
            const filePath = `resumes/${userId}/${Date.now()}_${fileName}`;

            // Handle file object structure (buffer vs original)
            const fileBody = file.buffer || file;
            const contentType = file.mimetype || 'application/octet-stream';

            const { data, error } = await supabase.storage
                .from('resume-files')
                .upload(filePath, fileBody, {
                    contentType: contentType,
                    upsert: false
                });

            if (error) throw error;

            // Get public URL
            const { data: urlData } = supabase.storage
                .from('resume-files')
                .getPublicUrl(filePath);

            return {
                success: true,
                data: {
                    path: filePath,
                    url: urlData.publicUrl
                }
            };
        } catch (error) {
            console.error('Error uploading resume:', error);
            return { success: false, error: error.message };
        }
    }

    // Delete file
    async deleteFile(path) {
        try {
            const { data, error } = await supabase.storage
                .from('resume-files')
                .remove([path]);

            if (error) throw error;
            return true;
        } catch (error) {
            console.error('Error deleting file:', error);
            return false;
        }
    }
}

module.exports = new SupabaseService();
