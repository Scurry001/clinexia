import { Activity, AlertTriangle } from 'lucide-react';
import { type Patient } from '@/data/mockData';
import { useState, useEffect } from 'react';

export function MonitoringPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [latestVitals, setLatestVitals] = useState<Record<string, any>>({});

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const response = await fetch('/api/patients');
        const data = await response.json();
        setPatients(data);
      } catch (error) {
        console.error("Failed to fetch patients:", error);
      } finally {
        setLoading(false);
      }
    };
    const fetchLatestVitals = async () => {
      try {
        const response = await fetch('/api/monitoring/all_vitals');
        const data = await response.json();
        setLatestVitals(data);
      } catch (error) {
        console.error("Failed to fetch latest vitals:", error);
      }
    };

    fetchPatients();
    fetchLatestVitals();
    const interval = setInterval(fetchLatestVitals, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A] mb-2">
          Monitoring
        </h1>
        <p className="text-[#64748B]">System-wide patient monitoring overview</p>
      </div>

      {/* Alert banner */}
      <div className="bg-gradient-to-r from-orange-50 to-red-50 rounded-xl lg:rounded-2xl p-5 lg:p-6 border border-orange-200">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-6 h-6 text-orange-500" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A] mb-2">
              Active Monitoring Status
            </h2>
            <p className="text-[#64748B]">
              All patients are being actively monitored. {patients.filter(p => p.status === 'Critical').length} patients require immediate attention.
            </p>
          </div>
        </div>
      </div>

      {/* Patient monitoring grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {patients.map((patient) => {
          const vitals = latestVitals[patient.id] || { heartRate: '--', spo2: '--', temperature: '--' };

          return (
            <div
              key={patient.id}
              className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100"
            >
              {/* Patient header */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-[#3B82F6] to-[#22C55E] rounded-full flex items-center justify-center text-white font-semibold text-sm">
                    {patient.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium text-[#0F172A] text-sm">{patient.name}</p>
                    <p className="text-xs text-[#64748B]">{patient.id}</p>
                  </div>
                </div>
                <span
                  className={`text-xs font-medium px-2 py-1 rounded-full ${patient.status === 'Stable'
                    ? 'bg-[#DCFCE7] text-[#22C55E]'
                    : patient.status === 'Critical'
                      ? 'bg-red-50 text-red-500'
                      : 'bg-orange-50 text-orange-500'
                    }`}
                >
                  {patient.status}
                </span>
              </div>

              {/* Vital stats */}
              <div className="space-y-2">
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded-lg">
                  <span className="text-xs text-[#64748B]">Heart Rate</span>
                  <span className="text-sm font-medium text-[#0F172A]">
                    {vitals.heartRate} bpm
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded-lg">
                  <span className="text-xs text-[#64748B]">SpO₂</span>
                  <span className="text-sm font-medium text-[#0F172A]">
                    {vitals.spo2}%
                  </span>
                </div>
                <div className="flex justify-between items-center p-2 bg-gray-50 rounded-lg">
                  <span className="text-xs text-[#64748B]">Temperature</span>
                  <span className="text-sm font-medium text-[#0F172A]">
                    {vitals.temperature}°C
                  </span>
                </div>
              </div>

              {/* Assigned staff */}
              <div className="mt-4 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2 text-xs text-[#64748B]">
                  <Activity className="w-3 h-3" />
                  <span>{patient.assignedNurse} monitoring</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
