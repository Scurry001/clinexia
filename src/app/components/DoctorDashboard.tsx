import { useState, useEffect, useRef } from 'react';
import { cn } from '@/app/components/ui/utils';
import { Users, AlertTriangle, TrendingUp, Activity, Heart, Thermometer, Wind, X, Bell, MessageSquare } from 'lucide-react';
import { Patient, mockPatients } from '@/data/mockData';
import alertSound from '@/audio/alarm-327234.mp3';

export function DoctorDashboard({ onNavigate }: { onNavigate?: (page: string) => void }) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<'all' | 'critical' | 'recovering'>('all');
  const [showVitalAlerts, setShowVitalAlerts] = useState(false);
  const [nurseNotifications, setNurseNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [heardNotifications, setHeardNotifications] = useState<Set<string>>(new Set());
  const [toasts, setToasts] = useState<any[]>([]);
  const [latestVitals, setLatestVitals] = useState<Record<string, any>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);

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

  // Initialize audio and vitals pooling
  useEffect(() => {
    audioRef.current = new Audio(alertSound);
    audioRef.current.loop = true;

    const fetchLatestVitals = async () => {
      try {
        const response = await fetch('/api/monitoring/all_vitals');
        const data = await response.json();
        setLatestVitals(data);
      } catch (error) {
        console.error("Failed to fetch latest vitals:", error);
      }
    };

    fetchLatestVitals();
    const vitalsInterval = setInterval(fetchLatestVitals, 5000);

    return () => {
      audioRef.current?.pause();
      clearInterval(vitalsInterval);
    };
  }, []);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await fetch('/api/doctor/notifications');
        const data = await response.json();
        const notifications = Array.isArray(data) ? data : [];
        setNurseNotifications(notifications);

        const newNotifications = notifications.filter(n => !heardNotifications.has(n.id) && !n.dismissed);

        notifications.forEach(n => {
          if (n.dismissed && !heardNotifications.has(n.id)) {
            setHeardNotifications(prev => new Set(prev).add(n.id));
          }
        });

        if (newNotifications.length > 0) {
          if (audioRef.current && audioRef.current.paused) {
            audioRef.current.play().catch(e => console.log("Audio play failed:", e));
          }

          newNotifications.forEach(n => {
            if (!toasts.find(t => t.id === n.id)) {
              setToasts(prev => [...prev, n]);
              setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== n.id));
              }, 10000);
            }
          });
        } else if (notifications.length === 0 || notifications.every(n => heardNotifications.has(n.id) || n.dismissed)) {
          audioRef.current?.pause();
        }
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 3000);
    return () => clearInterval(interval);
  }, [heardNotifications, toasts]);

  const handleDismissNotification = async (patientId: string, notifId: string) => {
    try {
      await fetch('/api/doctor/dismiss', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patient_id: patientId })
      });
      setHeardNotifications(prev => new Set(prev).add(notifId));
      setToasts(prev => prev.filter(t => t.id !== notifId));
    } catch (e) {
      console.error("Failed to dismiss:", e);
    }
  };

  const totalPatients = patients.length;
  const criticalPatients = patients.filter((p: Patient) => p.status === 'Critical').length;
  const recoveringPatients = patients.filter((p: Patient) => p.status === 'Recovering').length;

  const VITAL_THRESHOLDS = {
    heartRateHigh: 100,
    heartRateLow: 60,
    spo2Low: 94,
    temperatureHigh: 38.0,
  };

  const vitalAlerts = patients.flatMap((patient: Patient) => {
    const alerts = [];
    const vitals = latestVitals[patient.id];

    if (vitals) {
      if (vitals.heartRate > VITAL_THRESHOLDS.heartRateHigh) {
        alerts.push({
          patientId: patient.id,
          patientName: patient.name,
          type: 'High Heart Rate',
          value: `${vitals.heartRate} bpm`,
          severity: 'critical',
          message: `Heart rate elevated above normal range`,
        });
      }
      if (vitals.spo2 < VITAL_THRESHOLDS.spo2Low) {
        alerts.push({
          patientId: patient.id,
          patientName: patient.name,
          type: 'Low SpO₂',
          value: `${vitals.spo2}%`,
          severity: 'critical',
          message: `Oxygen saturation below normal range`,
        });
      }
      if (vitals.temperature >= VITAL_THRESHOLDS.temperatureHigh) {
        alerts.push({
          patientId: patient.id,
          patientName: patient.name,
          type: 'High Temperature',
          value: `${vitals.temperature}°C`,
          severity: 'warning',
          message: `Temperature elevated - possible fever`,
        });
      }
    }

    return alerts;
  });

  const criticalVitalAlertsCount = vitalAlerts.length;

  const displayedPatients = filterStatus === 'all'
    ? patients
    : filterStatus === 'critical'
      ? patients.filter((p: Patient) => p.status === 'Critical')
      : patients.filter((p: Patient) => p.status === 'Recovering');

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="fixed top-24 right-4 z-[100] space-y-3 pointer-events-none">
        {toasts.filter(t => !heardNotifications.has(t.id)).map((toast) => (
          <div key={toast.id} className="pointer-events-auto bg-white rounded-2xl shadow-2xl border-2 border-red-500 p-4 w-72 lg:w-80 animate-in slide-in-from-right duration-500 ring-4 ring-red-100">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center shrink-0 animate-bounce">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-red-900 mb-1 leading-tight">Emergency Signal</h4>
                <p className="text-xs text-red-700 font-semibold mb-2">Patient {toast.patientId}</p>
                <p className="text-xs text-[#64748B] mb-3 line-clamp-2">{toast.message}</p>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleDismissNotification(toast.patientId, toast.id)}
                    className="flex-1 py-1.5 text-[10px] font-bold bg-red-600 text-white rounded-lg hover:bg-red-700 transition-all shadow-md active:scale-95"
                  >
                    Silence Alert
                  </button>
                  <button
                    onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                    className="px-3 py-1.5 text-[10px] font-bold text-gray-500 hover:bg-gray-100 rounded-lg"
                  >
                    Hide
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-in slide-in-from-top-4 duration-500">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A] mb-2">
            Dashboard Overview
          </h1>
          <p className="text-[#64748B]">Welcome back, Dr. Sarah Johnson</p>
        </div>

        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="group relative p-3 bg-white border-2 border-gray-100 rounded-2xl shadow-sm hover:shadow-lg hover:border-[#3B82F6]/30 transition-all duration-300"
          >
            <Bell className={cn(
              "w-6 h-6 transition-colors duration-300",
              nurseNotifications.length > 0 ? "text-[#3B82F6] animate-bounce" : "text-[#64748B] group-hover:text-[#3B82F6]"
            )} />
            {nurseNotifications.length > 0 && (
              <span className="absolute top-2 right-2 flex h-5 w-5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-5 w-5 bg-red-500 border-2 border-white items-center justify-center text-[10px] font-bold text-white">
                  {nurseNotifications.length}
                </span>
              </span>
            )}
          </button>

          {showNotifications && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowNotifications(false)}
              />
              <div className="absolute right-0 mt-2 w-80 lg:w-96 bg-white rounded-2xl shadow-2xl border-2 border-gray-100 p-4 z-50 animate-in fade-in zoom-in-95 duration-200 origin-top-right">
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
                  <h3 className="font-semibold text-[#0F172A]">Nurse Signals</h3>
                  <span className="text-xs font-medium text-[#64748B] bg-gray-100 px-2 py-1 rounded-full">
                    {nurseNotifications.length} New
                  </span>
                </div>
                <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {nurseNotifications.length === 0 ? (
                    <div className="py-8 text-center">
                      <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Bell className="w-6 h-6 text-gray-300" />
                      </div>
                      <p className="text-sm text-gray-500">No new signals from nurses</p>
                    </div>
                  ) : (
                    nurseNotifications.map((note) => (
                      <div key={note.id} className="group/item relative p-3 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-100 hover:border-[#3B82F6]/30 hover:shadow-md transition-all duration-300 cursor-pointer">
                        <div className="flex items-start gap-3">
                          <div className="w-8 h-8 bg-[#E0F2FE] rounded-lg flex items-center justify-center shrink-0 group-hover/item:scale-110 transition-transform duration-300">
                            <Activity className="w-4 h-4 text-[#3B82F6]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start mb-1">
                              <p className="text-sm font-bold text-[#0F172A] truncate">
                                Patient {note.patientId}
                              </p>
                              <span className="text-[10px] text-[#64748B] font-medium whitespace-nowrap ml-2">
                                {new Date(note.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="text-xs text-[#64748B] leading-relaxed group-hover/item:text-gray-700 transition-colors">
                              {note.message}
                            </p>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDismissNotification(note.patientId, note.id);
                              }}
                              disabled={heardNotifications.has(note.id) || note.dismissed}
                              className={cn(
                                "mt-2 px-3 py-1 text-[10px] font-bold rounded-md border-2 transition-all",
                                (heardNotifications.has(note.id) || note.dismissed)
                                  ? "bg-gray-100 text-gray-400 border-gray-200"
                                  : "bg-red-50 text-red-600 border-red-200 hover:bg-red-600 hover:text-white hover:border-red-600"
                              )}
                            >
                              {(heardNotifications.has(note.id) || note.dismissed) ? "Dismissed" : "Silence Alarm (10m)"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-[#E0F2FE] rounded-xl flex items-center justify-center">
              <Users className="w-6 h-6 text-[#3B82F6]" />
            </div>
            <div>
              <p className="text-sm text-[#64748B]">Total Patients</p>
              <p className="text-2xl lg:text-3xl font-semibold text-[#0F172A]">{totalPatients}</p>
            </div>
          </div>
        </div>

        <div onClick={() => setFilterStatus(filterStatus === 'recovering' ? 'all' : 'recovering')} className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100 cursor-pointer">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-[#DCFCE7] rounded-xl flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-[#22C55E]" />
            </div>
            <div>
              <p className="text-sm text-[#64748B]">Recovering</p>
              <p className="text-2xl lg:text-3xl font-semibold text-[#22C55E]">{recoveringPatients}</p>
            </div>
          </div>
        </div>

        <div onClick={() => setFilterStatus(filterStatus === 'critical' ? 'all' : 'critical')} className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100 cursor-pointer">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
              <Activity className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <p className="text-sm text-[#64748B]">Critical Status</p>
              <p className="text-2xl lg:text-3xl font-semibold text-orange-500">{criticalPatients}</p>
            </div>
          </div>
        </div>

        <div onClick={() => setShowVitalAlerts(!showVitalAlerts)} className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100 cursor-pointer">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
              <Bell className="w-6 h-6 text-red-500" />
            </div>
            <div>
              <p className="text-sm text-[#64748B]">Vital Alerts</p>
              <p className="text-2xl lg:text-3xl font-semibold text-red-500">{criticalVitalAlertsCount}</p>
            </div>
          </div>
        </div>
      </div>

      {showVitalAlerts && (
        <div className="bg-red-50 rounded-xl p-6 border-2 border-red-200">
          <h2 className="text-lg font-bold text-red-900 mb-4 flex items-center gap-2">
            <Bell className="w-6 h-6 animate-bounce" />
            Vital Signs Alerts
          </h2>
          <div className="space-y-3">
            {vitalAlerts.map((alert: any, index: number) => (
              <div key={index} className="bg-white rounded-lg p-4 border border-red-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center text-white font-bold">
                    {alert.patientName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{alert.patientName}</h3>
                    <p className="text-sm text-red-600 font-bold">{alert.type}: {alert.value}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Patient Overview</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedPatients.map((patient: Patient) => {
            const vitals = latestVitals[patient.id];
            return (
              <div key={patient.id} className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-[#0F172A]">{patient.name}</h3>
                    <p className="text-xs text-[#64748B]">{patient.id}</p>
                  </div>
                  <span className={cn(
                    "px-2 py-1 rounded-full text-[10px] font-bold uppercase",
                    patient.status === 'Stable' ? "bg-green-100 text-green-700" :
                      patient.status === 'Critical' ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700"
                  )}>
                    {patient.status}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-white p-2 rounded-lg border border-gray-100 text-center">
                    <Heart className="w-3 h-3 text-red-500 mx-auto mb-1" />
                    <p className="text-[10px] text-gray-500">Heart</p>
                    <p className="text-xs font-bold">{vitals?.heartRate || '--'}</p>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-gray-100 text-center">
                    <Activity className="w-3 h-3 text-blue-500 mx-auto mb-1" />
                    <p className="text-[10px] text-gray-500">SpO₂</p>
                    <p className="text-xs font-bold">{vitals?.spo2 || '--'}%</p>
                  </div>
                  <div className="bg-white p-2 rounded-lg border border-gray-100 text-center">
                    <Thermometer className="w-3 h-3 text-orange-500 mx-auto mb-1" />
                    <p className="text-[10px] text-gray-500">Temp</p>
                    <p className="text-xs font-bold">{vitals?.temperature || '--'}°C</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}