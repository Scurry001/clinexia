import { useState, useEffect, useRef, useMemo } from 'react';
import { Heart, Thermometer, Activity, AlertTriangle, AlertCircle, Volume2, VolumeX, UserPlus, CheckCircle } from 'lucide-react';
import { getVitalStatus } from '@/data/mockData';
import alertSound from '@/audio/alarm-327234.mp3';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
import { Patient } from '@/data/mockData';

interface VitalData {
  heartRate: number;
  spo2: number;
  temperature: number;
  timestamp: number;
}

interface Alert {
  patientId: string;
  patientName: string;
  message: string;
  isTreated: boolean;
  type?: string;
}


export function NurseDashboard() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  // Show ALL patients, sorted by critical condition
  const allPatients = useMemo(() => [...patients].sort((a, b) => {
    const statusPriority: Record<Patient['status'], number> = { 'Critical': 0, 'Recovering': 1, 'Stable': 2 };
    return statusPriority[a.status] - statusPriority[b.status];
  }), [patients]);

  const allPatientIds = useMemo(() => allPatients.map((p: Patient) => p.id), [allPatients]);

  // Fetch Patients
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
    fetchPatients();
  }, []);

  // Audio Ref for persistent control
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio on mount
  useEffect(() => {
    audioRef.current = new Audio(alertSound);
    audioRef.current.loop = true; // Loop the alert sound
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const [liveVitals, setLiveVitals] = useState<Record<string, VitalData>>({});
  const [activeAlerts, setActiveAlerts] = useState<Alert[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [notifiedAlerts, setNotifiedAlerts] = useState<Map<string, number>>(new Map()); // patientId -> timestamp
  const [treatedPatients, setTreatedPatients] = useState<Record<string, number>>({}); // Local UI state: patientId -> timestamp
  // ... (keep logic for notify/treat same)

  // Notify Doctor - Persist to Backend
  const handleNotifyDoctor = async (patientId: string, alertMsg: string) => {
    try {
      await fetch('/api/nurse/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: patientId, message: alertMsg })
      });
      // Store timestamp for 10-minute suppression
      setNotifiedAlerts(prev => {
        const next = new Map(prev);
        next.set(patientId, Date.now());
        return next;
      });
      alert(`Doctor notified for patient ${patientId}. Alarm silenced for 10 minutes.`);
    } catch (e) {
      console.error("Failed to notify doctor:", e);
    }
  };

  // Mark Treated - Persist to Backend
  const handleMarkTreated = async (patientId: string) => {
    try {
      await fetch('/api/nurse/treat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: patientId })
      });
      setTreatedPatients(prev => ({ ...prev, [patientId]: Date.now() }));
      // Optionally mute sound or remove alert visually immediately?
      // Let's keep the alert but mark it distinctively
    } catch (e) {
      console.error("Failed to mark treated:", e);
    }
  };

  useEffect(() => {
    const fetchLatestVitals = async () => {
      try {
        const response = await fetch('/api/monitoring/all_vitals');
        const data = await response.json();
        setLiveVitals(data);
        return data;
      } catch (error) {
        console.error("Failed to fetch latest vitals:", error);
        return null;
      }
    };

    const checkAlerts = async (currentVitals: Record<string, any>) => {
      const newAlerts: any[] = [];
      const promises = allPatientIds.map(async (id: string) => {
        const vitals = currentVitals[id];
        if (!vitals) return;

        try {
          const response = await fetch('/api/check_alerts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              patient_id: id,
              vitals: {
                heart_rate: vitals.heartRate,
                spo2: vitals.spo2,
                temperature: vitals.temperature,
                systolic_bp: 120, // mock
                diastolic_bp: 80
              },
              device: { battery: 85, connected: true },
              medication: { missed: false }
            })
          });
          const data = await response.json();
          const isTreated = data.is_treated || false;

          if (data.nurse_alerts && data.nurse_alerts.length > 0) {
            data.nurse_alerts.forEach((alert: any) => {
              newAlerts.push({
                ...alert,
                patientId: id,
                patientName: patients.find((p: Patient) => p.id === id)?.name,
                isTreated: isTreated
              });
            });
          }
        } catch (error) {
          console.error(`Failed to check alerts for ${id}:`, error);
        }
      });

      await Promise.all(promises);

      // --- LOCAL ALERT FALLBACK REMOVED ---
      // We strictly rely on the backend (check_alerts) to manage alert state + cooldowns.

      // Filter out duplicate alerts if backend sends multiple
      const uniqueAlerts = newAlerts.filter((alert, index, self) =>
        index === self.findIndex((a) => (
          a.patientId === alert.patientId && a.message === alert.message
        ))
      );

      setActiveAlerts(uniqueAlerts);

      // Audio Control Logic
      const audibleAlerts = newAlerts.filter(a => {
        // Is marked treated within 15 mins?
        const isTreatedRecently = treatedPatients[a.patientId] && (Date.now() - treatedPatients[a.patientId] < 900000);

        // Is notified doctor within 10 mins?
        const lastNotified = notifiedAlerts.get(a.patientId);
        const isNotifiedRecently = lastNotified && (Date.now() - lastNotified < 600000);

        return !a.isTreated && !isTreatedRecently && !isNotifiedRecently;
      });

      if (audioRef.current) {
        if (audibleAlerts.length > 0 && !isMuted) {
          // Play only if not already playing or paused
          // .play() is promised based, checking paused is safer
          if (audioRef.current.paused) {
            audioRef.current.play().catch(e => console.log("Audio play failed:", e));
          }
        } else {
          // Stop immediately
          if (!audioRef.current.paused) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0; // Reset to start
          }
        }
      }
    };

    // Simulate live updates
    const interval = setInterval(async () => {
      const currentVitals = await fetchLatestVitals();
      if (currentVitals) {
        checkAlerts(currentVitals);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [allPatientIds, isMuted, treatedPatients, notifiedAlerts]); // Added dependencies properly

  // Get room number based on patient ID
  const getRoomNumber = (patientId: string) => {
    const roomMap: Record<string, string> = {
      'P001': '301',
      'P002': '205',
      'P003': '303',
      'P004': '102',
      'P005': '204',
      'P006': '301',
    };
    return roomMap[patientId] || '000';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header with Nurse Theme */}
      <div className="animate-in slide-in-from-top-4 duration-500 bg-gradient-to-r from-purple-50 to-teal-50 rounded-2xl p-6 border-2 border-purple-200">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-teal-500 rounded-xl flex items-center justify-center shadow-lg">
            <Activity className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A]">
              Live Monitoring
            </h1>
            <p className="text-[#64748B]">Real-time patient vitals monitoring</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 mt-4">
          <div className="flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
            </span>
            <span className="text-sm font-semibold text-purple-700">Nurse Portal Active</span>
          </div>
          <div className="flex items-center gap-2 ml-auto flex-wrap">
            <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg border-2 border-purple-200 shadow-sm">
              <span className="text-xs font-semibold text-[#64748B]">Total:</span>
              <span className="text-sm font-bold text-[#0F172A]">{allPatients.length}</span>
            </div>
            <div className="flex items-center gap-2 bg-red-50 px-3 py-1.5 rounded-lg border-2 border-red-300 shadow-sm">
              <span className="w-2 h-2 bg-red-500 rounded-full"></span>
              <span className="text-xs font-semibold text-red-700">Critical:</span>
              <span className="text-sm font-bold text-red-700">
                {allPatients.filter((p: Patient) => p.status === 'Critical').length}
              </span>
            </div>
            <div className="flex items-center gap-2 bg-orange-50 px-3 py-1.5 rounded-lg border-2 border-orange-300 shadow-sm">
              <span className="w-2 h-2 bg-orange-500 rounded-full"></span>
              <span className="text-xs font-semibold text-orange-700">Recovering:</span>
              <span className="text-sm font-bold text-orange-700">
                {allPatients.filter((p: Patient) => p.status === 'Recovering').length}
              </span>
            </div>
            <div className="flex items-center gap-2 bg-teal-50 px-3 py-1.5 rounded-lg border-2 border-teal-300 shadow-sm">
              <span className="w-2 h-2 bg-teal-500 rounded-full"></span>
              <span className="text-xs font-semibold text-teal-700">Stable:</span>
              <span className="text-sm font-bold text-teal-700">
                {allPatients.filter((p: Patient) => p.status === 'Stable').length}
              </span>
            </div>
          </div>
        </div>
      </div>

      {activeAlerts.length > 0 && (
        <div className="animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-xl shadow-md flex flex-col gap-4">

            {/* Top Row: Icon, Title, Mute Toggle */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 rounded-full shrink-0 animate-pulse">
                  <AlertTriangle className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-red-800">
                    Active Alerts Detected ({activeAlerts.length})
                  </h3>
                  <p className="text-sm text-red-600">Immediate attention needed</p>
                </div>
              </div>

              <button
                onClick={() => setIsMuted(!isMuted)}
                className="flex items-center gap-2 px-3 py-2 bg-white border border-red-200 rounded-lg shadow-sm hover:bg-gray-50 transition-colors text-sm font-medium text-gray-700"
              >
                {isMuted ? <VolumeX className="w-5 h-5 text-gray-500" /> : <Volume2 className="w-5 h-5 text-red-500" />}
                {isMuted ? "Unmute Sound" : "Mute Sound"}
              </button>
            </div>

            {/* Alert List with Notify Buttons */}
            <div className="space-y-2 bg-white/50 p-4 rounded-lg border border-red-100">
              {activeAlerts.map((alert, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-white rounded border border-red-100 shadow-sm">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                    <div>
                      <span className="font-bold text-gray-800 mr-2">{alert.patientName}:</span>
                      <span className="text-red-700">{alert.message}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleMarkTreated(alert.patientId)}
                      disabled={alert.isTreated || !!treatedPatients[alert.patientId]}
                      className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors border ${alert.isTreated || !!treatedPatients[alert.patientId]
                        ? "bg-teal-100 text-teal-700 border-teal-200 cursor-default"
                        : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50 shadow-sm"
                        }`}
                    >
                      <CheckCircle className="w-4 h-4" />
                      {alert.isTreated || !!treatedPatients[alert.patientId] ? "Treatment Given" : "Mark Treated"}
                    </button>

                    <button
                      onClick={() => handleNotifyDoctor(alert.patientId, alert.message)}
                      disabled={notifiedAlerts.has(alert.patientId)}
                      className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors border ${notifiedAlerts.has(alert.patientId)
                        ? "bg-green-100 text-green-700 border-green-200 cursor-default"
                        : "bg-red-600 text-white border-red-700 hover:bg-red-700 shadow-sm"
                        }`}
                    >
                      <UserPlus className="w-4 h-4" />
                      {notifiedAlerts.has(alert.patientId) ? "Doctor Notified" : "Notify Doctor"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Patient monitoring cards */}
      <div className="space-y-6">
        {allPatients.map((patient: Patient, index: number) => {
          const vitals = liveVitals[patient.id];
          if (!vitals) return null;

          getVitalStatus('heartRate', vitals.heartRate);
          getVitalStatus('spo2', vitals.spo2);
          getVitalStatus('temperature', vitals.temperature);

          return (
            <div
              key={patient.id}
              className="bg-gradient-to-br from-white to-purple-50/30 rounded-xl lg:rounded-2xl p-6 shadow-md border-2 border-purple-100 hover:shadow-xl hover:border-purple-300 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Patient Header */}
              <div className="flex items-start justify-between mb-6">
                <div className="flex-1">
                  <h2 className="text-xl font-semibold text-[#0F172A] mb-1">
                    {patient.name}
                  </h2>
                  <p className="text-sm text-[#64748B] mb-2">
                    Room {getRoomNumber(patient.id)} · {patient.assignedDoctor}
                  </p>
                  {/* Disease/Condition Display - Nurse Theme */}
                  <div className="inline-flex items-center gap-2 bg-gradient-to-br from-purple-50 to-teal-50 rounded-lg px-3 py-1.5 border-2 border-purple-300 mt-1 shadow-sm">
                    <Activity className="w-4 h-4 text-purple-600" />
                    <div>
                      <span className="text-[10px] text-purple-700 font-semibold uppercase tracking-wide">Diagnosis: </span>
                      <span className="text-xs font-semibold text-[#0F172A]">{patient.condition}</span>
                    </div>
                  </div>
                </div>
                <span
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all duration-300 shadow-sm ${patient.status === 'Stable'
                    ? 'bg-teal-100 text-teal-700 border-2 border-teal-300'
                    : patient.status === 'Critical'
                      ? 'bg-red-50 text-red-500 border-2 border-red-300 animate-pulse'
                      : 'bg-orange-50 text-orange-500 border-2 border-orange-300'
                    }`}
                >
                  {patient.status}
                </span>
              </div>

              {/* Current Vitals - 3 boxes with Nurse Theme */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {/* Heart Rate */}
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border-2 border-purple-300 transition-all duration-300 hover:shadow-lg hover:scale-105">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Heart className="w-5 h-5 text-purple-600" />
                      <span className="text-sm font-medium text-purple-900">Heart Rate</span>
                    </div>
                    <span className="relative flex items-center gap-1.5 text-xs font-semibold text-purple-600 bg-white px-2.5 py-1 rounded-full shadow-md">
                      <span className="relative flex h-2 w-2">
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-500"></span>
                      </span>
                      LIVE
                    </span>
                  </div>
                  <div className="mt-2">
                    <span className="text-4xl font-semibold text-purple-900">
                      {vitals.heartRate}
                    </span>
                    <span className="text-sm text-purple-700 ml-2">bpm</span>
                  </div>
                </div>

                {/* SpO2 */}
                <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl p-4 border-2 border-teal-300 transition-all duration-300 hover:shadow-lg hover:scale-105">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Activity className="w-5 h-5 text-teal-600" />
                      <span className="text-sm font-medium text-teal-900">SpO₂</span>
                    </div>
                    <span className="relative flex items-center gap-1.5 text-xs font-semibold text-teal-600 bg-white px-2.5 py-1 rounded-full shadow-md">
                      <span className="relative flex h-2 w-2">
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
                      </span>
                      LIVE
                    </span>
                  </div>
                  <div className="mt-2">
                    <span className="text-4xl font-semibold text-teal-900">
                      {vitals.spo2}
                    </span>
                    <span className="text-sm text-teal-700 ml-2">%</span>
                  </div>
                </div>

                {/* Temperature */}
                <div className="bg-gradient-to-br from-pink-50 to-pink-100 rounded-xl p-4 border-2 border-pink-300 transition-all duration-300 hover:shadow-lg hover:scale-105">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Thermometer className="w-5 h-5 text-pink-600" />
                      <span className="text-sm font-medium text-pink-900">Temperature</span>
                    </div>
                    <span className="relative flex items-center gap-1.5 text-xs font-semibold text-pink-600 bg-white px-2.5 py-1 rounded-full shadow-md">
                      <span className="relative flex h-2 w-2">
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-pink-500"></span>
                      </span>
                      LIVE
                    </span>
                  </div>
                  <div className="mt-2">
                    <span className="text-4xl font-semibold text-pink-900">
                      {vitals.temperature}
                    </span>
                    <span className="text-sm text-pink-700 ml-2">°F</span>
                  </div>
                </div>
              </div>

              {/* Trend Charts - 3 small graphs with Nurse Theme */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Heart Rate Trend */}
                <div className="bg-purple-50 rounded-xl p-4 border-2 border-purple-200">
                  <h3 className="text-sm font-medium text-purple-700 mb-3">Heart Rate Trend</h3>
                  <MiniVitalGraph
                    patientId={patient.id}
                    vitalType="heartRate"
                    color="#A855F7"
                  />
                </div>

                {/* SpO2 Trend */}
                <div className="bg-teal-50 rounded-xl p-4 border-2 border-teal-200">
                  <h3 className="text-sm font-medium text-teal-700 mb-3">SpO₂ Trend</h3>
                  <MiniVitalGraph
                    patientId={patient.id}
                    vitalType="spo2"
                    color="#14B8A6"
                  />
                </div>

                {/* Temperature Trend */}
                <div className="bg-pink-50 rounded-xl p-4 border-2 border-pink-200">
                  <h3 className="text-sm font-medium text-pink-700 mb-3">Temperature Trend</h3>
                  <MiniVitalGraph
                    patientId={patient.id}
                    vitalType="temperature"
                    color="#EC4899"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MiniVitalGraph({
  patientId,
  vitalType,
  color,
}: {
  patientId: string;
  vitalType: 'heartRate' | 'spo2' | 'temperature';
  color: string;
}) {
  const [data, setData] = useState<any[]>([]);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await fetch(`/api/patients/${patientId}/vitals/history`);
        const history = await response.json();
        const chartData = history.slice(-15).map((item: any) => ({
          time: new Date(item.timestamp).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          value: item[vitalType === 'heartRate' ? 'heartRate' : vitalType === 'spo2' ? 'spo2' : 'temperature'],
        }));
        setData(chartData);
      } catch (e) {
        console.error("Failed to fetch history for graph:", e);
      }
    };

    fetchHistory();
    const interval = setInterval(fetchHistory, 5000);

    return () => clearInterval(interval);
  }, [patientId, vitalType]);

  return (
    <ResponsiveContainer width="100%" height={100}>
      <LineChart data={data}>
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2}
          dot={false}
          animationDuration={0}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

