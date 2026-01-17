import { useState, useEffect } from 'react';
import { ArrowLeft, Heart, Droplet, Thermometer, Activity, User, AlertCircle, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { Patient, getVitalStatus } from '@/data/mockData';
import { Button } from '@/app/components/ui/button';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from 'recharts';

interface PatientDetailNurseProps {
  patientId: string;
  onBack: () => void;
}

export function PatientDetailNurse({ patientId, onBack }: PatientDetailNurseProps) {
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<any[]>([]);
  const [patientStatus, setPatientStatus] = useState<Patient['status']>('Stable');

  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        const response = await fetch(`/api/patients/${patientId}`);
        const data = await response.json();
        if (data.error) {
          setPatient(null);
        } else {
          setPatient(data);
          setPatientStatus(data.status);
        }
      } catch (error) {
        console.error("Failed to fetch patient detail:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchPatientData();
  }, [patientId]);

  useEffect(() => {
    if (!patientId) return;

    const fetchHistory = async () => {
      try {
        const response = await fetch(`/api/patients/${patientId}/vitals/history`);
        const data = await response.json();
        setHistory(data);
      } catch (error) {
        console.error("Failed to fetch vital history:", error);
      }
    };

    fetchHistory();
    const interval = setInterval(fetchHistory, 3000);
    return () => clearInterval(interval);
  }, [patientId]);

  if (loading || history.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300 text-center py-12">
        <Button onClick={onBack} variant="ghost" className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Patients
        </Button>
        <p className="text-[#64748B]">Patient not found.</p>
      </div>
    );
  }

  const liveVitals = history[history.length - 1];

  const handleMarkStable = () => {
    setPatientStatus('Stable');
  };

  const handleReportCritical = () => {
    setPatientStatus('Critical');
  };

  const handleMarkAttended = () => {
    alert('Marked as attended');
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Button
        onClick={onBack}
        variant="ghost"
        className="flex items-center gap-2 text-purple-600 hover:text-purple-700 transition-all duration-200 hover:translate-x-[-4px] font-semibold"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Patients
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 xl:col-span-3 space-y-6">
          <div className="bg-gradient-to-br from-white to-purple-50 rounded-xl lg:rounded-2xl p-6 shadow-md border-2 border-purple-200 hover:shadow-xl transition-all duration-300 sticky top-6">
            <div className="flex flex-col items-center mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-teal-500 rounded-full flex items-center justify-center text-white mb-4 shadow-lg">
                <User className="w-10 h-10" />
              </div>
              <h2 className="text-xl font-semibold text-[#0F172A] text-center">{patient.name}</h2>
              <p className="text-[#64748B] text-sm">{patient.id}</p>
              <div className="mt-3 flex items-center gap-2 text-sm font-medium text-purple-700 px-3 py-1.5 bg-gradient-to-r from-purple-100 to-teal-100 rounded-full border-2 border-purple-300 shadow-sm">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-500 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                </span>
                LIVE MONITORING
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-sm text-[#64748B]">Room</span>
                <span className="text-sm font-semibold text-[#0F172A]">
                  {patient.id === 'P001' ? '101' : patient.id === 'P002' ? '205' : '303'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-gray-100">
                <span className="text-sm text-[#64748B]">Condition</span>
                <span className="text-sm font-semibold text-[#0F172A]">
                  {patientStatus === 'Critical' ? 'Cardiac Monitoring' : 'General Care'}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-sm text-[#64748B]">Assigned Doctor</span>
                <span className="text-sm font-semibold text-[#0F172A]">{patient.assignedDoctor}</span>
              </div>
            </div>

            <div className="space-y-3">
              <button
                onClick={handleMarkStable}
                className="w-full py-3 px-4 bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#22C55E] hover:text-[#16A34A] rounded-xl font-medium transition-all duration-300 hover:shadow-md"
              >
                Mark as Stable
              </button>
              <button
                onClick={handleReportCritical}
                className="w-full py-3 px-4 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-600 rounded-xl font-medium transition-all duration-300 hover:shadow-md"
              >
                Report Critical
              </button>
              <button
                onClick={handleMarkAttended}
                className="w-full py-3 px-4 bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#3B82F6] hover:text-[#2563EB] rounded-xl font-medium transition-all duration-300 hover:shadow-md"
              >
                Mark Attended
              </button>
            </div>
          </div>

          <AlertsPanel patientId={patientId} vitals={liveVitals} />
        </div>

        <div className="lg:col-span-8 xl:col-span-9 space-y-6">
          <div className="bg-white rounded-xl lg:rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
                  <Heart className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0F172A]">Heart Rate</h3>
                  <span className="text-xs font-medium text-red-500 px-2 py-0.5 bg-red-50 rounded">LIVE</span>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-red-500 animate-pulse" />
                  <span className="text-3xl font-semibold text-[#0F172A]">{liveVitals.heartRate}</span>
                  <span className="text-sm text-[#64748B]">bpm</span>
                </div>
              </div>
            </div>
            <LiveVitalGraph history={history} vitalType="heartRate" color="#EF4444" unit="bpm" height={200} />
          </div>

          <div className="bg-white rounded-xl lg:rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Droplet className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0F172A]">Oxygen Saturation (SpO₂)</h3>
                  <span className="text-xs font-medium text-blue-500 px-2 py-0.5 bg-blue-50 rounded">LIVE</span>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-blue-500 animate-pulse" />
                  <span className="text-3xl font-semibold text-[#0F172A]">{liveVitals.spo2}</span>
                  <span className="text-sm text-[#64748B]">%</span>
                </div>
              </div>
            </div>
            <LiveVitalGraph history={history} vitalType="spo2" color="#3B82F6" unit="%" height={200} />
          </div>

          <div className="bg-white rounded-xl lg:rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-50 rounded-xl flex items-center justify-center">
                  <Thermometer className="w-5 h-5 text-purple-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0F172A]">Body Temperature</h3>
                  <span className="text-xs font-medium text-purple-500 px-2 py-0.5 bg-purple-50 rounded">LIVE</span>
                </div>
              </div>
              <div className="text-right">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-purple-500 animate-pulse" />
                  <span className="text-3xl font-semibold text-[#0F172A]">{liveVitals.temperature}</span>
                  <span className="text-sm text-[#64748B]">°C</span>
                </div>
              </div>
            </div>
            <LiveVitalGraph history={history} vitalType="temperature" color="#A855F7" unit="°C" height={200} />
          </div>
        </div>
      </div>
    </div>
  );
}

function LiveVitalGraph({
  history,
  vitalType,
  color,
  unit,
  height = 180,
}: {
  history: any[];
  vitalType: 'heartRate' | 'spo2' | 'temperature';
  color: string;
  unit: string;
  height?: number;
}) {
  const chartData = history.slice(-20).map((item) => ({
    time: new Date(item.timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }),
    value: item[vitalType],
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData}>
        <defs>
          <linearGradient id={`gradient-${vitalType}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
        <XAxis dataKey="time" stroke="#94A3B8" tick={{ fontSize: 10 }} tickLine={false} />
        <YAxis stroke="#94A3B8" tick={{ fontSize: 12 }} tickLine={false} />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
          }}
          formatter={(value: any) => [`${value} ${unit}`, '']}
        />
        <Area
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={3}
          fill={`url(#gradient-${vitalType})`}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function AlertsPanel({ patientId, vitals }: { patientId: string, vitals: any }) {
  const [alerts, setAlerts] = useState<any[]>([]);

  useEffect(() => {
    if (!vitals) return;

    const fetchAlerts = async () => {
      try {
        const response = await fetch('/api/check_alerts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            patient_id: patientId,
            vitals: {
              heart_rate: vitals.heartRate,
              spo2: vitals.spo2,
              temperature: vitals.temperature,
              systolic_bp: 120,
              diastolic_bp: 80
            },
            device: { battery: 85, connected: true },
            medication: { missed: false }
          })
        });
        const data = await response.json();
        setAlerts(data.nurse_alerts || []);
      } catch (error) {
        console.error("Failed to fetch alerts:", error);
      }
    };

    fetchAlerts();
  }, [vitals, patientId]);

  if (alerts.length === 0) {
    return (
      <div className="bg-green-50 rounded-xl p-4 border border-green-100">
        <div className="flex items-center gap-2 text-green-700">
          <CheckCircle className="w-5 h-5" />
          <span className="font-medium">No Active Alerts</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-orange-100 space-y-3">
      <h3 className="font-semibold text-gray-800 flex items-center gap-2">
        <AlertCircle className="w-5 h-5 text-orange-500" />
        Operational Alerts
      </h3>
      <div className="space-y-2">
        {alerts.map((alert: any, idx: number) => (
          <div key={idx} className={`p-3 rounded-lg border flex items-start gap-3 ${alert.severity === 'warning' ? 'bg-yellow-50 border-yellow-100' : 'bg-blue-50 border-blue-100'}`}>
            {alert.severity === 'warning' ? (
              <AlertTriangle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            )}
            <div>
              <p className={`text-sm font-medium ${alert.severity === 'warning' ? 'text-yellow-800' : 'text-blue-800'}`}>{alert.type}</p>
              <p className={`text-xs ${alert.severity === 'warning' ? 'text-yellow-600' : 'text-blue-600'}`}>{alert.message}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}