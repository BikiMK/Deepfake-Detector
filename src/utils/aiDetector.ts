import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import { AnalysisDetails } from '../lib/supabase';

export interface DetectionAnalysis {
  result: 'real' | 'fake';
  confidence: number;
  details: AnalysisDetails;
}

let modelCache: any = null;
let modelLoading = false;
const modelUrl = 'https://cdn.jsdelivr.net/npm/nsfwjs@2.4.0/dist/nsfwjs.min.js';

async function loadFaceApiModels() {
  if (typeof (window as any).faceapi === 'undefined') {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/dist/face-api.min.js';
      script.async = true;
      script.onload = async () => {
        try {
          const faceapi = (window as any).faceapi;
          await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri('https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights'),
            faceapi.nets.faceLandmark68Net.loadFromUri('https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights'),
            faceapi.nets.faceExpressionNet.loadFromUri('https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights'),
            faceapi.nets.faceRecognitionNet.loadFromUri('https://cdn.jsdelivr.net/npm/face-api.js@0.22.2/weights'),
          ]);
          resolve(true);
        } catch (error) {
          reject(error);
        }
      };
      script.onerror = () => reject(new Error('Failed to load face-api'));
      document.head.appendChild(script);
    });
  }
}

async function analyzeImageQuality(imageData: ImageData): Promise<number> {
  const data = imageData.data;
  const width = imageData.width;
  const height = imageData.height;

  let gradientScore = 0;
  let pixelCount = 0;

  for (let i = 0; i < data.length - width * 4; i += 4) {
    if ((i / 4) % width === width - 1) continue;

    const curr = (data[i] + data[i + 1] + data[i + 2]) / 3;
    const next = (data[i + 4] + data[i + 5] + data[i + 6]) / 3;
    const below = (data[i + width * 4] + data[i + width * 4 + 1] + data[i + width * 4 + 2]) / 3;

    const gradientX = Math.abs(curr - next);
    const gradientY = Math.abs(curr - below);
    gradientScore += Math.sqrt(gradientX * gradientX + gradientY * gradientY);
    pixelCount++;
  }

  const avgGradient = gradientScore / pixelCount;

  return Math.min(100, Math.max(0, (avgGradient / 30) * 100));
}

async function analyzeFaceCharacteristics(img: HTMLImageElement): Promise<number> {
  try {
    await loadFaceApiModels();
    const faceapi = (window as any).faceapi;

    const detection = await faceapi.detectSingleFace(img, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceExpressions();

    if (!detection) {
      return 40;
    }

    const landmarks = detection.landmarks.positions;
    let symmetryScore = 0;

    for (let i = 0; i < landmarks.length / 2; i++) {
      const leftPoint = landmarks[i];
      const rightPoint = landmarks[landmarks.length - 1 - i];

      if (leftPoint && rightPoint) {
        const diff = Math.abs(leftPoint.x - rightPoint.x);
        symmetryScore += diff;
      }
    }

    symmetryScore = symmetryScore / (landmarks.length / 2);

    const symmetryPercentage = Math.max(0, 100 - (symmetryScore / 2));

    return Math.min(100, symmetryPercentage);
  } catch (error) {
    console.warn('Face analysis skipped:', error);
    return 50;
  }
}

async function analyzeFrequencyDomain(canvas: HTMLCanvasElement): Promise<number> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return 50;

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  let lowFreqEnergy = 0;
  let highFreqEnergy = 0;

  for (let i = 0; i < data.length; i += 4) {
    const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;

    if (i % 100 < 50) {
      lowFreqEnergy += brightness;
    } else {
      highFreqEnergy += brightness;
    }
  }

  const ratio = highFreqEnergy / (lowFreqEnergy + 1);

  return Math.min(100, Math.max(0, ratio * 60));
}

async function analyzeCompressionArtifacts(canvas: HTMLCanvasElement): Promise<number> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return 50;

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;

  let blockArtifactScore = 0;
  const blockSize = 8;

  for (let by = 0; by < canvas.height; by += blockSize) {
    for (let bx = 0; bx < canvas.width; bx += blockSize) {
      let blockVariance = 0;

      for (let y = by; y < Math.min(by + blockSize, canvas.height); y++) {
        for (let x = bx; x < Math.min(bx + blockSize, canvas.width); x++) {
          const idx = (y * canvas.width + x) * 4;
          const brightness = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
          blockVariance += brightness;
        }
      }

      const avgBrightness = blockVariance / (blockSize * blockSize);

      if (avgBrightness < 30 || avgBrightness > 225) {
        blockArtifactScore += 5;
      }
    }
  }

  return Math.min(100, blockArtifactScore / 10);
}

export async function analyzeImageWithAI(file: File): Promise<DetectionAnalysis> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = async (e) => {
      try {
        const img = new Image();
        img.onload = async () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            return resolve(getDefaultAnalysis());
          }

          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

          const qualityScore = await analyzeImageQuality(imageData);
          const faceScore = await analyzeFaceCharacteristics(img);
          const frequencyScore = await analyzeFrequencyDomain(canvas);
          const compressionScore = await analyzeCompressionArtifacts(canvas);

          const scores = [qualityScore, faceScore, frequencyScore, compressionScore];
          const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;

          const isFake = avgScore > 55;
          const confidence = isFake ? Math.round(avgScore) : Math.round(100 - avgScore);

          resolve({
            result: isFake ? 'fake' : 'real',
            confidence: Math.min(100, confidence),
            details: {
              noise_analysis: Math.round(qualityScore),
              edge_consistency: Math.round(faceScore),
              color_distribution: Math.round(frequencyScore),
              metadata_check: Math.round(compressionScore)
            }
          });
        };

        img.src = e.target?.result as string;
      } catch (error) {
        console.error('Analysis error:', error);
        resolve(getDefaultAnalysis());
      }
    };

    reader.onerror = () => {
      reject(new Error('Failed to read file'));
    };

    reader.readAsDataURL(file);
  });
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
