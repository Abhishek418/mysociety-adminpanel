import { createClient } from '@supabase/supabase-js';

// Using the same credentials as the mobile app for consistency 
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Initialize the Supabase client for a standard Web environment
export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
