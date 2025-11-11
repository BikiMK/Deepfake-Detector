import { CheckCircle, AlertCircle, Activity } from 'lucide-react';
import { AnalysisDetails } from '../lib/supabase';

interface ResultDisplayProps {
  result: 'real' | 'fake';
  confidence: number;
  details: AnalysisDetails;
}

export default function ResultDisplay({ result, confidence, details }: ResultDisplayProps) {
  const isFake = result === 'fake';

  return (
    <div className="w-full mt-8 space-y-6">
      <div
        className={`p-8 rounded-xl border-2 ${
          isFake
            ? 'bg-red-50 border-red-300'
            : 'bg-green-50 border-green-300'
        }`}
      >
        <div className="flex items-center space-x-4">
          {isFake ? (
            <AlertCircle className="w-16 h-16 text-red-600" />
          ) : (
            <CheckCircle className="w-16 h-16 text-green-600" />
          )}
          <div>
            <h2 className="text-3xl font-bold text-gray-900">
              {isFake ? 'AI Generated / Fake' : 'Real Image'}
            </h2>
            <p className="text-lg text-gray-600 mt-1">
              Confidence: {confidence}%
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <div className="flex items-center space-x-2 mb-4">
          <Activity className="w-5 h-5 text-blue-600" />
          <h3 className="text-xl font-semibold text-gray-900">
            Analysis Details
          </h3>
        </div>

        <div className="space-y-4">
          <AnalysisBar
            label="Noise Analysis"
            value={details.noise_analysis}
            description="Examines digital noise patterns typical in AI-generated images"
          />
          <AnalysisBar
            label="Edge Consistency"
            value={details.edge_consistency}
            description="Checks for unnatural edge artifacts and inconsistencies"
          />
          <AnalysisBar
            label="Color Distribution"
            value={details.color_distribution}
            description="Analyzes color uniformity and distribution patterns"
          />
          <AnalysisBar
            label="Metadata Check"
            value={details.metadata_check}
            description="Examines file metadata for suspicious indicators"
          />
        </div>
      </div>
    </div>
  );
}

function AnalysisBar({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  const getColor = (val: number) => {
    if (val >= 70) return 'bg-red-500';
    if (val >= 50) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-sm font-semibold text-gray-900">{value}%</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-3">
        <div
          className={`h-3 rounded-full transition-all duration-500 ${getColor(
            value
          )}`}
          style={{ width: `${value}%` }}
        ></div>
      </div>
      <p className="text-xs text-gray-500 mt-1">{description}</p>
    </div>
  );
}
