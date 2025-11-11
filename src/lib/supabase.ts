import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface DetectionResult {
  id: string;
  image_name: string;
  result: 'real' | 'fake';
  confidence: number;
  analysis_details: AnalysisDetails;
  created_at: string;
}

export interface AnalysisDetails {
  noise_analysis: number;
  edge_consistency: number;
  color_distribution: number;
  metadata_check: number;
}
