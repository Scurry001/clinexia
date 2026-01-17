import React, { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';

interface SOSLog {
  timestamp: string;
  recipient: string;
  message: string;
  status: string;
}

export function SOSHistoryPanel() {
  const [logs, setLogs] = useState<SOSLog[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = async () => {
    try {
      const response = await fetch('http://127.0.0.1:5000/api/sos_logs');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      setLogs(data);
      setError(null);
    } catch (e) {
      console.error('Failed to fetch SOS logs:', e);
      setError('Unable to load SOS history');
    }
  };

  useEffect(() => {
    fetchLogs();
    const interval = setInterval(fetchLogs, 5000); // refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-top-4 duration-500">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex items-center gap-2">
        <FileText className="w-5 h-5 text-slate-500" />
        <h3 className="font-semibold text-slate-700">SOS Alert History</h3>
      </div>
      {error && (
        <div className="p-4 text-sm text-red-600">{error}</div>
      )}
      <div className="max-h-60 overflow-y-auto">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 sticky top-0">
            <tr>
              <th className="px-4 py-2">Time</th>
              <th className="px-4 py-2">Recipient</th>
              <th className="px-4 py-2">Message</th>
              <th className="px-4 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((log, idx) => (
              <tr key={idx} className="hover:bg-slate-50 transition-colors">
                <td className="px-4 py-2 whitespace-nowrap text-slate-600">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td className="px-4 py-2 font-medium text-slate-800">
                  {log.recipient}
                </td>
                <td className="px-4 py-2 text-slate-600 max-w-xs truncate" title={log.message}>
                  {log.message}
                </td>
                <td className="px-4 py-2">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${log.status === 'Sent'
                        ? 'bg-green-100 text-green-700'
                        : log.status.startsWith('Skipped')
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                  >
                    {log.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
