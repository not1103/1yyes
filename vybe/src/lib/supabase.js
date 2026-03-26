import 'react-native-url-polyfill/dist/setup';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://dgeisuuskibmpmdgdrfs.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnZWlzdXVza2libXBtZGdkcmZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ0OTA3MzUsImV4cCI6MjA5MDA2NjczNX0.0JMDwZ9SA394WL84TljnSkcBRPxm9TBt5KX06rVvcGM';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
