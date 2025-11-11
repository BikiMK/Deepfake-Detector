import { useEffect, useState } from 'react';
import { History, Clock } from 'lucide-react';
import { supabase, DetectionResult } from '../lib/supabase';

export default function DetectionHistory() {
  const [history, setHistory] = useState<DetectionResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const { data, error } = await supabase
        .from('detection_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl border border-gray-200">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200">
      <div className="flex items-center space-x-2 mb-4">
        <History className="w-5 h-5 text-blue-600" />
        <h3 className="text-xl font-semibold text-gray-900">Recent Detections</h3>
      </div>

      {history.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No detection history yet</p>
      ) : (
        <div className="space-y-3">
          {history.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex-1">
                <p className="font-medium text-gray-900 truncate max-w-xs">
                  {item.image_name}
                </p>
                <div className="flex items-center space-x-2 mt-1">
                  <Clock className="w-3 h-3 text-gray-400" />
                  <p className="text-xs text-gray-500">
                    {new Date(item.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-4">
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold ${
                    item.result === 'fake'
                      ? 'bg-red-100 text-red-700'
                      : 'bg-green-100 text-green-700'
                  }`}
                >
                  {item.result === 'fake' ? 'Fake' : 'Real'}
                </span>
                <span className="text-sm font-medium text-gray-600">
                  {item.confidence}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
