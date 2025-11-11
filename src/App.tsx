import { useState } from 'react';
import { Shield, AlertTriangle } from 'lucide-react';
import ImageUploader from './components/ImageUploader';
import ResultDisplay from './components/ResultDisplay';
import DetectionHistory from './components/DetectionHistory';
import { analyzeImageWithAI } from './utils/aiDetector';
import { supabase, AnalysisDetails } from './lib/supabase';

interface AnalysisResult {
  result: 'real' | 'fake';
  confidence: number;
  details: AnalysisDetails;
}

function App() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [refreshHistory, setRefreshHistory] = useState(0);

  const handleImageSelect = async (file: File) => {
    setIsAnalyzing(true);
    setResult(null);

    try {
      const analysis = await analyzeImageWithAI(file);

      setResult(analysis);

      await supabase.from('detection_history').insert({
        image_name: file.name,
        result: analysis.result,
        confidence: analysis.confidence,
        analysis_details: analysis.details,
      });

      setRefreshHistory((prev) => prev + 1);
    } catch (error) {
      console.error('Analysis error:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <header className="text-center mb-12">
          <div className="flex items-center justify-center space-x-3 mb-4">
            <Shield className="w-12 h-12 text-blue-600" />
            <h1 className="text-5xl font-bold text-gray-900">
              Deepfake Detector
            </h1>
          </div>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Advanced AI-powered image analysis to detect deepfakes and AI-generated content
          </p>
        </header>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-8 flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-yellow-800">
            <p className="font-semibold">Detection Disclaimer</p>
            <p className="mt-1">
              This tool uses heuristic analysis and should be used as a guide only.
              For critical applications, professional forensic analysis is recommended.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <ImageUploader
            onImageSelect={handleImageSelect}
            isAnalyzing={isAnalyzing}
          />

          {result && (
            <ResultDisplay
              result={result.result}
              confidence={result.confidence}
              details={result.details}
            />
          )}
        </div>

        <DetectionHistory key={refreshHistory} />

        <footer className="text-center mt-12 text-gray-500 text-sm">
          <p>
            Powered by advanced image analysis algorithms and machine learning
          </p>
        </footer>
      </div>
    </div>
  );
}

export default App;
