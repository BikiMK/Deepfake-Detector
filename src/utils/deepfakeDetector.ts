import { AnalysisDetails } from '../lib/supabase';

export interface DetectionAnalysis {
  result: 'real' | 'fake';
  confidence: number;
  details: AnalysisDetails;
}

export async function analyzeImage(file: File): Promise<DetectionAnalysis> {
  return new Promise((resolve) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
          resolve(getDefaultAnalysis());
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        const noiseScore = analyzeNoise(imageData);
        const edgeScore = analyzeEdgeConsistency(imageData);
        const colorScore = analyzeColorDistribution(imageData);
        const metadataScore = analyzeMetadata(file);

        const avgScore = (noiseScore + edgeScore + colorScore + metadataScore) / 4;

        const isFake = avgScore > 60;
        const confidence = isFake ? avgScore : (100 - avgScore);

        resolve({
          result: isFake ? 'fake' : 'real',
          confidence: Math.round(confidence),
          details: {
            noise_analysis: Math.round(noiseScore),
            edge_consistency: Math.round(edgeScore),
            color_distribution: Math.round(colorScore),
            metadata_check: Math.round(metadataScore)
          }
        });
      };

      img.src = e.target?.result as string;
    };

    reader.readAsDataURL(file);
  });
}

function analyzeNoise(imageData: ImageData): number {
  const data = imageData.data;
  let noiseLevel = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const avg = (r + g + b) / 3;
    const variance = Math.abs(r - avg) + Math.abs(g - avg) + Math.abs(b - avg);
    noiseLevel += variance;
  }

  const normalizedNoise = (noiseLevel / (data.length / 4)) / 255 * 100;

  return normalizedNoise < 5 ? 75 : 35;
}

function analyzeEdgeConsistency(imageData: ImageData): number {
  const data = imageData.data;
  const width = imageData.width;
  let edgeInconsistency = 0;

  for (let i = 0; i < data.length - width * 4; i += 4) {
    if ((i / 4) % width === 0) continue;

    const curr = (data[i] + data[i + 1] + data[i + 2]) / 3;
    const right = (data[i + 4] + data[i + 5] + data[i + 6]) / 3;
    const bottom = (data[i + width * 4] + data[i + width * 4 + 1] + data[i + width * 4 + 2]) / 3;

    const edgeDiff = Math.abs(curr - right) + Math.abs(curr - bottom);
    edgeInconsistency += edgeDiff;
  }

  const normalizedEdge = (edgeInconsistency / (data.length / 4)) / 255 * 100;

  return normalizedEdge > 20 ? 65 : 40;
}

function analyzeColorDistribution(imageData: ImageData): number {
  const data = imageData.data;
  const colorBuckets = new Array(16).fill(0);

  for (let i = 0; i < data.length; i += 4) {
    const bucket = Math.floor(((data[i] + data[i + 1] + data[i + 2]) / 3) / 16);
    colorBuckets[bucket]++;
  }

  const totalPixels = data.length / 4;
  let uniformity = 0;

  for (const count of colorBuckets) {
    const ratio = count / totalPixels;
    uniformity += Math.abs(ratio - 0.0625);
  }

  return uniformity < 0.5 ? 70 : 30;
}

function analyzeMetadata(file: File): number {
  const hasStandardMetadata = file.lastModified && file.size > 0;

  const isSuspiciousSize = file.size % 1024 === 0;

  const hasRecentModification = Date.now() - file.lastModified < 86400000;

  let score = 50;

  if (!hasStandardMetadata) score += 20;
  if (isSuspiciousSize) score += 15;
  if (hasRecentModification) score -= 10;

  return Math.max(0, Math.min(100, score));
}

function getDefaultAnalysis(): DetectionAnalysis {
  return {
    result: 'real',
    confidence: 50,
    details: {
      noise_analysis: 50,
      edge_consistency: 50,
      color_distribution: 50,
      metadata_check: 50
    }
  };
}
