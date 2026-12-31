export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

const rawApiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '').trim();
const useDevProxy = import.meta.env.DEV && !rawApiUrl;
export const API_URL = useDevProxy ? '' : rawApiUrl;
export const HAS_BACKEND = Boolean(rawApiUrl) || useDevProxy;
export const SHEET_RANGE = 'A:I';
// With VITE_SHEETS_SERVICE_ACCOUNT=true the API reads the sheets with its own service
// account, so login asks only for name and email and Google shows no warning.
export const SHEETS_VIA_SERVICE_ACCOUNT = HAS_BACKEND && import.meta.env.VITE_SHEETS_SERVICE_ACCOUNT === 'true';
const BASE_SCOPES = 'openid email profile https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email';
export const SCOPES = SHEETS_VIA_SERVICE_ACCOUNT
  ? BASE_SCOPES
  : `https://www.googleapis.com/auth/spreadsheets ${BASE_SCOPES}`;

export const PROFILE_PRIMARY_ID = 'primary';
export const PROFILE_SECONDARY_ID = 'secondary';
export const PROFILE_TERTIARY_ID = 'tertiary';

// Neutral names. The real ones, like every other personal value, come from the API after login
// (PRIVATE_CONFIG on the server): anything read from import.meta.env is public.
export const PROFILE_LABELS = {
  [PROFILE_PRIMARY_ID]: 'Perfil 1',
  [PROFILE_SECONDARY_ID]: 'Perfil 2',
  [PROFILE_TERTIARY_ID]: 'Perfil 3',
};

export const PROFILE_EMOJIS = {
  [PROFILE_PRIMARY_ID]: '🙂',
  [PROFILE_SECONDARY_ID]: '😊',
  [PROFILE_TERTIARY_ID]: '👥',
};
