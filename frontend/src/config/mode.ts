/**
 * Global application mode switch.
 * Defaults to standalone Demo Mode so `npm run dev` opens directly to the
 * interactive student workspace without requiring backend servers or API keys.
 * Set VITE_DEMO_MODE=false to connect to the FastAPI + Supabase backend.
 */
export const DEMO_MODE: boolean = import.meta.env.VITE_DEMO_MODE !== 'false'
export const DEMO_STORAGE_KEY = 'finwise:standalone-demo:v1'
