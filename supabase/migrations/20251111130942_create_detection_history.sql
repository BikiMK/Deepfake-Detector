/*
  # Deepfake Detection History Schema

  1. New Tables
    - `detection_history`
      - `id` (uuid, primary key) - Unique identifier for each detection
      - `image_name` (text) - Original filename of the uploaded image
      - `result` (text) - Detection result: 'real' or 'fake'
      - `confidence` (numeric) - Confidence score (0-100)
      - `analysis_details` (jsonb) - Detailed analysis metrics
      - `created_at` (timestamptz) - Timestamp of detection
  
  2. Security
    - Enable RLS on `detection_history` table
    - Add policy for anyone to insert detection records
    - Add policy for anyone to read detection records
    
  Note: This is a public demo app, so we allow unauthenticated access to detection history.
*/

CREATE TABLE IF NOT EXISTS detection_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_name text NOT NULL,
  result text NOT NULL CHECK (result IN ('real', 'fake')),
  confidence numeric NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  analysis_details jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE detection_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert detection records"
  ON detection_history FOR INSERT
  TO anon
  WITH CHECK (true);

CREATE POLICY "Anyone can view detection records"
  ON detection_history FOR SELECT
  TO anon
  USING (true);

CREATE INDEX IF NOT EXISTS idx_detection_history_created_at ON detection_history(created_at DESC);