import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

// Dados públicos do projeto (os mesmos do app web em docs/config.js).
export const SUPABASE_URL = 'https://hjutnarjzuatbjfrmixt.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_DoqjvpwQ9X027XSfU0Vz5Q_lXSdJbLm';
// Links de confirmação de e-mail e nova senha abrem a versão web.
export const SITE_URL = 'https://emersondias5.github.io/aprova-ai/';

export const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// Renova a sessão só com o app aberto.
AppState.addEventListener('change', (st) => {
  if (st === 'active') sb.auth.startAutoRefresh();
  else sb.auth.stopAutoRefresh();
});
