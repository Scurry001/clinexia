import { useState, useEffect, useRef } from 'react';
import { cn } from '@/app/components/ui/utils';
import { Users, AlertTriangle, TrendingUp, Activity, Heart, Thermometer, Wind, X, Bell, MessageSquare } from 'lucide-react';
import { mockPatients, mockNurses, mockAlerts, mockDailyVitals, Patient, Nurse } from '@/data/mockData';
import alertSound from '@/audio/alarm-327234.mp3';

export function DoctorDashboard({ onNavigate }: { onNavigate?: (page: string) => void }) {
  const [filterStatus, setFilterStatus] = useState<'all' | 'critical' | 'recovering'>('all');
  const [showVitalAlerts, setShowVitalAlerts] = useState(false);
  const [hiddenTooltips, setHiddenTooltips] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartPos, setDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [nurseNotifications, setNurseNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [heardNotifications, setHeardNotifications] = useState<Set<string>>(new Set());
  const [toasts, setToasts] = useState<any[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio
  useEffect(() => {
    audioRef.current = new Audio(alertSound);
    audioRef.current.loop = true;
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await fetch('http://127.0.0.1:5000/api/doctor/notifications');
        const data = await response.json();
        const notifications = Array.isArray(data) ? data : [];
        setNurseNotifications(notifications);

        // Check for NEW notifications to ring/toast
        const newNotifications = notifications.filter(n => !heardNotifications.has(n.id) && !n.dismissed);

        // Sync backend dismissed state to local state to prevent re-ringing on refresh
        notifications.forEach(n => {
          if (n.dismissed && !heardNotifications.has(n.id)) {
            setHeardNotifications(prev => new Set(prev).add(n.id));
          }
        });

        if (newNotifications.length > 0) {
          // Play ring if not already ringing? 
          // Actually, let's ring if there are ANY un-dismissed notifications?
          // The user said "give doctor option to turn off".
          // So if there's any un-dismissed Notification, ring.
          if (audioRef.current && audioRef.current.paused) {
            audioRef.current.play().catch(e => console.log("Audio play failed:", e));
          }

          // Trigger toasts for the new ones
          newNotifications.forEach(n => {
            if (!toasts.find(t => t.id === n.id)) {
              setToasts(prev => [...prev, n]);
              // Auto-remove toast after 10s
              setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== n.id));
              }, 10000);
            }
          });
        } else if (notifications.length === 0 || notifications.every(n => heardNotifications.has(n.id) || n.dismissed)) {
          // Stop ring if all are heard/dismissed
          audioRef.current?.pause();
        }
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 3000); // Polling faster (3s) for alerts
    return () => clearInterval(interval);
  }, [heardNotifications, toasts]);

  const handleDismissNotification = async (patientId: string, notifId: string) => {
    try {
      await fetch('http://127.0.0.1:5000/api/doctor/dismiss', {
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

  const totalPatients = mockPatients.length;
  const criticalPatients = mockPatients.filter((p: Patient) => p.status === 'Critical').length;
  const recoveringPatients = mockPatients.filter((p: Patient) => p.status === 'Recovering').length;

  // Define vital thresholds
  const VITAL_THRESHOLDS = {
    heartRateHigh: 100,
    heartRateLow: 60,
    spo2Low: 94,
    temperatureHigh: 38.0,
  };

  // Check for abnormal vitals and create alerts
  const vitalAlerts = mockPatients.flatMap((patient: Patient) => {
    const alerts = [];
    const vitals = mockDailyVitals[patient.id]?.afternoon;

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

  // Filter patients based on selected status
  const displayedPatients = filterStatus === 'all'
    ? mockPatients
    : filterStatus === 'critical'
      ? mockPatients.filter((p: Patient) => p.status === 'Critical')
      : mockPatients.filter((p: Patient) => p.status === 'Recovering');

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Toast Popups */}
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

      {/* Header */}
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

          {/* Notifications Dropdown */}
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
                {nurseNotifications.length > 0 && (
                  <button
                    onClick={() => onNavigate?.('notifications')}
                    className="w-full mt-4 py-2 text-xs font-semibold text-[#3B82F6] hover:bg-[#E0F2FE] rounded-lg transition-colors border-t border-gray-100 pt-4"
                  >
                    View All Notifications
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 cursor-pointer">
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

        <div
          onClick={() => setFilterStatus(filterStatus === 'recovering' ? 'all' : 'recovering')}
          className={`bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border-2 transition-all duration-300 cursor-pointer ${filterStatus === 'recovering'
            ? 'border-green-400 bg-green-50 shadow-xl scale-105 ring-4 ring-green-100'
            : 'border-green-200 hover:border-green-300 hover:shadow-lg hover:-translate-y-1'
            }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${filterStatus === 'recovering' ? 'bg-[#22C55E] shadow-lg' : 'bg-[#DCFCE7]'
              }`}>
              <TrendingUp className={`w-6 h-6 ${filterStatus === 'recovering' ? 'text-white animate-pulse' : 'text-[#22C55E]'}`} />
            </div>
            <div>
              <p className={`text-sm font-medium ${filterStatus === 'recovering' ? 'text-green-700' : 'text-[#64748B]'}`}>
                Recovering
              </p>
              <p className={`text-2xl lg:text-3xl font-semibold ${filterStatus === 'recovering' ? 'text-green-700' : 'text-[#22C55E]'}`}>
                {recoveringPatients}
              </p>
            </div>
          </div>
          {filterStatus === 'recovering' && (
            <div className="mt-2 flex items-center gap-2 text-xs font-semibold text-green-700 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#22C55E]"></span>
              </span>
              SHOWING RECOVERING PATIENTS
            </div>
          )}
        </div>

        <div
          onClick={() => setFilterStatus(filterStatus === 'critical' ? 'all' : 'critical')}
          className={`bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border-2 transition-all duration-300 cursor-pointer ${filterStatus === 'critical'
            ? 'border-orange-400 bg-orange-50 shadow-xl scale-105 ring-4 ring-orange-100'
            : 'border-orange-200 hover:border-orange-300 hover:shadow-lg hover:-translate-y-1'
            }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${filterStatus === 'critical' ? 'bg-orange-500 shadow-lg' : 'bg-orange-50'
              }`}>
              <Activity className={`w-6 h-6 ${filterStatus === 'critical' ? 'text-white animate-pulse' : 'text-orange-500'}`} />
            </div>
            <div>
              <p className={`text-sm font-medium ${filterStatus === 'critical' ? 'text-orange-700' : 'text-[#64748B]'}`}>
                Critical Status
              </p>
              <p className={`text-2xl lg:text-3xl font-semibold ${filterStatus === 'critical' ? 'text-orange-700' : 'text-orange-500'}`}>
                {criticalPatients}
              </p>
            </div>
          </div>
          {filterStatus === 'critical' && (
            <div className="mt-2 flex items-center gap-2 text-xs font-semibold text-orange-700 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500"></span>
              </span>
              SHOWING CRITICAL PATIENTS ONLY
            </div>
          )}
        </div>

        <div
          onClick={() => setShowVitalAlerts(!showVitalAlerts)}
          className={`bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border-2 transition-all duration-300 cursor-pointer ${showVitalAlerts
            ? 'border-red-400 bg-red-50 shadow-xl scale-105 ring-4 ring-red-100'
            : 'border-red-200 hover:border-red-300 hover:shadow-lg hover:-translate-y-1'
            }`}
        >
          <div className="flex items-center gap-3 mb-3">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${showVitalAlerts ? 'bg-red-500 shadow-lg' : 'bg-red-50'
              }`}>
              <Bell className={`w-6 h-6 ${showVitalAlerts ? 'text-white animate-pulse' : 'text-red-500'}`} />
            </div>
            <div>
              <p className={`text-sm font-medium ${showVitalAlerts ? 'text-red-700' : 'text-[#64748B]'}`}>
                Vital Alerts
              </p>
              <p className={`text-2xl lg:text-3xl font-semibold ${showVitalAlerts ? 'text-red-700' : 'text-red-500'}`}>
                {criticalVitalAlertsCount}
              </p>
            </div>
          </div>
          {showVitalAlerts && (
            <div className="mt-2 flex items-center gap-2 text-xs font-semibold text-red-700 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              SHOWING PATIENTS WITH VITAL ALERTS
            </div>
          )}
        </div>
      </div>

      {/* Critical Patients Banner - Only show when filtering */}
      {filterStatus === 'critical' && (
        <div className="bg-gradient-to-r from-red-100 via-red-50 to-orange-50 rounded-xl lg:rounded-2xl p-5 lg:p-6 border-2 border-red-300 shadow-lg animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-500 rounded-xl flex items-center justify-center shadow-lg">
                <Activity className="w-6 h-6 text-white animate-pulse" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-red-900 mb-1">
                  Critical Patients Alert
                </h2>
                <p className="text-sm text-red-700">
                  Showing {displayedPatients.length} critical patient{displayedPatients.length !== 1 ? 's' : ''} requiring immediate attention
                </p>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setFilterStatus('all');
              }}
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-red-50 text-red-600 font-semibold rounded-xl transition-all duration-300 shadow-md hover:shadow-lg border-2 border-red-300"
            >
              <X className="w-4 h-4" />
              Show All Patients
            </button>
          </div>
        </div>
      )}

      {/* Recovering Patients Banner */}
      {filterStatus === 'recovering' && (
        <div className="bg-gradient-to-r from-green-100 via-green-50 to-emerald-50 rounded-xl lg:rounded-2xl p-5 lg:p-6 border-2 border-green-300 shadow-lg animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-[#22C55E] rounded-xl flex items-center justify-center shadow-lg">
                <TrendingUp className="w-6 h-6 text-white animate-pulse" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-green-900 mb-1">
                  Recovering Patients
                </h2>
                <p className="text-sm text-green-700">
                  Showing {displayedPatients.length} patient{displayedPatients.length !== 1 ? 's' : ''} on the path to recovery
                </p>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setFilterStatus('all');
              }}
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-green-50 text-green-600 font-semibold rounded-xl transition-all duration-300 shadow-md hover:shadow-lg border-2 border-green-300"
            >
              <X className="w-4 h-4" />
              Show All Patients
            </button>
          </div>
        </div>
      )}

      {/* Vital Alerts Dropdown Panel */}
      {showVitalAlerts && (
        <div className="bg-gradient-to-r from-red-100 via-red-50 to-pink-100 rounded-xl lg:rounded-2xl p-5 lg:p-6 border-2 border-red-400 shadow-lg animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-red-600 rounded-xl flex items-center justify-center shadow-lg">
                <Bell className="w-6 h-6 text-white animate-pulse" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-red-900 mb-1">
                  🔔 Vital Signs Alert System
                </h2>
                <p className="text-sm text-red-800">
                  {criticalVitalAlertsCount} abnormal vital sign{criticalVitalAlertsCount !== 1 ? 's' : ''} detected requiring immediate attention
                </p>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowVitalAlerts(false);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-white hover:bg-red-50 text-red-600 font-semibold rounded-xl transition-all duration-300 shadow-md hover:shadow-lg border-2 border-red-400"
            >
              <X className="w-4 h-4" />
              Close
            </button>
          </div>

          {/* Vital Alerts List */}
          <div className="space-y-3">
            {vitalAlerts.length === 0 ? (
              <div className="bg-white rounded-xl p-6 text-center border-2 border-green-200">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <TrendingUp className="w-8 h-8 text-green-600" />
                </div>
                <p className="text-lg font-semibold text-green-900 mb-1">All Clear!</p>
                <p className="text-sm text-green-700">All patients have normal vital signs</p>
              </div>
            ) : (
              vitalAlerts.map((alert: any, index: number) => {
                const patient = mockPatients.find((p: Patient) => p.id === alert.patientId);
                const vitals = mockDailyVitals[alert.patientId]?.afternoon;

                return (
                  <div
                    key={`${alert.patientId}-${alert.type}-${index}`}
                    className="bg-white rounded-xl p-4 border-2 border-red-200 hover:border-red-400 hover:shadow-lg transition-all duration-300 cursor-pointer group"
                  >
                    <div className="flex items-start justify-between gap-4 mb-3">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-12 h-12 bg-gradient-to-br from-red-500 to-orange-500 rounded-full flex items-center justify-center text-white font-semibold shadow-lg group-hover:scale-110 transition-transform duration-300">
                          {alert.patientName.charAt(0)}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-[#0F172A] mb-1">{alert.patientName}</h3>
                          <p className="text-xs text-[#64748B]">{patient?.id} • {patient?.condition}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className={`text-xs font-semibold px-3 py-1 rounded-full ${alert.severity === 'critical'
                          ? 'bg-red-500 text-white animate-pulse'
                          : 'bg-orange-500 text-white'
                          }`}>
                          {alert.severity === 'critical' ? '🚨 CRITICAL' : '⚠️ WARNING'}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {patient?.status}
                        </span>
                      </div>
                    </div>

                    {/* Alert Details */}
                    <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-lg p-3 mb-3 border border-red-200">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-red-900 mb-1">{alert.type}</p>
                          <p className="text-xs text-red-700 mb-2">{alert.message}</p>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-red-600">Current Value:</span>
                            <span className="text-sm font-bold text-red-900 bg-white px-2 py-1 rounded-md border border-red-300">
                              {alert.value}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Current Vitals Summary */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className={`rounded-lg p-2 border-2 ${vitals && vitals.heartRate > VITAL_THRESHOLDS.heartRateHigh
                        ? 'bg-red-50 border-red-400'
                        : 'bg-gray-50 border-gray-200'
                        }`}>
                        <div className="flex items-center gap-1 mb-1">
                          <Heart className={`w-3 h-3 ${vitals && vitals.heartRate > VITAL_THRESHOLDS.heartRateHigh
                            ? 'text-red-600'
                            : 'text-red-500'
                            }`} />
                          <p className="text-[10px] text-[#64748B] font-medium">Heart Rate</p>
                        </div>
                        <p className={`text-sm font-bold ${vitals && vitals.heartRate > VITAL_THRESHOLDS.heartRateHigh
                          ? 'text-red-700'
                          : 'text-[#0F172A]'
                          }`}>
                          {vitals?.heartRate}
                        </p>
                        <p className="text-[10px] text-[#64748B]">bpm</p>
                      </div>

                      <div className={`rounded-lg p-2 border-2 ${vitals && vitals.spo2 < VITAL_THRESHOLDS.spo2Low
                        ? 'bg-red-50 border-red-400'
                        : 'bg-gray-50 border-gray-200'
                        }`}>
                        <div className="flex items-center gap-1 mb-1">
                          <Wind className={`w-3 h-3 ${vitals && vitals.spo2 < VITAL_THRESHOLDS.spo2Low
                            ? 'text-red-600'
                            : 'text-[#3B82F6]'
                            }`} />
                          <p className="text-[10px] text-[#64748B] font-medium">SpO₂</p>
                        </div>
                        <p className={`text-sm font-bold ${vitals && vitals.spo2 < VITAL_THRESHOLDS.spo2Low
                          ? 'text-red-700'
                          : 'text-[#0F172A]'
                          }`}>
                          {vitals?.spo2}
                        </p>
                        <p className="text-[10px] text-[#64748B]">%</p>
                      </div>

                      <div className={`rounded-lg p-2 border-2 ${vitals && vitals.temperature >= VITAL_THRESHOLDS.temperatureHigh
                        ? 'bg-red-50 border-red-400'
                        : 'bg-gray-50 border-gray-200'
                        }`}>
                        <div className="flex items-center gap-1 mb-1">
                          <Thermometer className={`w-3 h-3 ${vitals && vitals.temperature >= VITAL_THRESHOLDS.temperatureHigh
                            ? 'text-red-600'
                            : 'text-orange-500'
                            }`} />
                          <p className="text-[10px] text-[#64748B] font-medium">Temp</p>
                        </div>
                        <p className={`text-sm font-bold ${vitals && vitals.temperature >= VITAL_THRESHOLDS.temperatureHigh
                          ? 'text-red-700'
                          : 'text-[#0F172A]'
                          }`}>
                          {vitals?.temperature}
                        </p>
                        <p className="text-[10px] text-[#64748B]">°C</p>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <button className="w-full bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 text-white font-semibold py-2 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2">
                        <Activity className="w-4 h-4" />
                        View Patient Details
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Patient Overview Cards - Simplified */}
      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-[#0F172A]">
            {filterStatus === 'critical'
              ? 'Critical Patients'
              : filterStatus === 'recovering'
                ? 'Recovering Patients'
                : 'Patient Overview'}
          </h2>
          {filterStatus === 'critical' && (
            <span className="text-sm font-semibold text-red-600 bg-red-100 px-3 py-1 rounded-full border border-red-300">
              {displayedPatients.length} Critical
            </span>
          )}
          {filterStatus === 'recovering' && (
            <span className="text-sm font-semibold text-green-700 bg-green-100 px-3 py-1 rounded-full border border-green-300">
              {displayedPatients.length} Recovering
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayedPatients.map((patient: Patient) => {
            const vitals = mockDailyVitals[patient.id]?.afternoon;
            return (
              <div
                key={patient.id}
                className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-4 border border-gray-100 hover:shadow-md hover:border-[#3B82F6]/30 transition-all duration-300 cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-[#3B82F6] to-[#22C55E] rounded-full flex items-center justify-center text-white font-semibold group-hover:scale-110 transition-transform duration-300">
                      {patient.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-[#0F172A]">{patient.name}</h3>
                      <p className="text-xs text-[#64748B]">{patient.id}</p>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-medium px-3 py-1 rounded-full ${patient.status === 'Stable'
                      ? 'bg-[#DCFCE7] text-[#22C55E]'
                      : patient.status === 'Critical'
                        ? 'bg-red-50 text-red-500'
                        : 'bg-orange-50 text-orange-500'
                      }`}
                  >
                    {patient.status}
                  </span>
                </div>

                {/* Disease/Condition Display */}
                <div className="mb-3 bg-gradient-to-br from-blue-50 to-green-50 rounded-lg p-2.5 border border-blue-100">
                  <div className="flex items-start gap-2">
                    <div className="w-6 h-6 bg-[#3B82F6] rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Activity className="w-3.5 h-3.5 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] text-[#64748B] font-semibold uppercase tracking-wide mb-0.5">Diagnosis</p>
                      <p className="text-xs font-semibold text-[#0F172A] leading-tight">{patient.condition}</p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="bg-white rounded-lg p-2 border border-gray-100">
                    <div className="flex items-center gap-1 mb-1">
                      <Heart className="w-3 h-3 text-red-500" />
                      <p className="text-[10px] text-[#64748B]">Heart</p>
                    </div>
                    <p className="text-sm font-semibold text-[#0F172A]">{vitals?.heartRate}</p>
                    <p className="text-[10px] text-[#64748B]">bpm</p>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-gray-100">
                    <div className="flex items-center gap-1 mb-1">
                      <Wind className="w-3 h-3 text-[#3B82F6]" />
                      <p className="text-[10px] text-[#64748B]">SpO₂</p>
                    </div>
                    <p className="text-sm font-semibold text-[#0F172A]">{vitals?.spo2}</p>
                    <p className="text-[10px] text-[#64748B]">%</p>
                  </div>
                  <div className="bg-white rounded-lg p-2 border border-gray-100">
                    <div className="flex items-center gap-1 mb-1">
                      <Thermometer className="w-3 h-3 text-orange-500" />
                      <p className="text-[10px] text-[#64748B]">Temp</p>
                    </div>
                    <p className="text-sm font-semibold text-[#0F172A]">{vitals?.temperature}</p>
                    <p className="text-[10px] text-[#64748B]">°C</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-2 border-t border-gray-100">
                  <div>
                    <p className="text-[#64748B] mb-0.5">Doctor</p>
                    <p className="text-[#0F172A] font-medium">{patient.assignedDoctor}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[#64748B] mb-0.5">Nurse</p>
                    <p className="text-[#0F172A] font-medium">{patient.assignedNurse}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Nurse Availability */}
      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-4">
          Nurse Availability
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {mockNurses.map((nurse: Nurse) => {
            // Get patient details for this nurse
            const assignedPatientDetails = mockPatients.filter((patient: Patient) =>
              nurse.assignedPatients?.includes(patient.id)
            );

            return (
              <div
                key={nurse.id}
                className="relative flex items-center justify-between p-3 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-100 hover:shadow-md hover:border-[#3B82F6]/30 transition-all duration-300 cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-2 h-2 rounded-full ${nurse.status === 'Available'
                      ? 'bg-[#22C55E] animate-pulse'
                      : nurse.status === 'Assigned'
                        ? 'bg-[#3B82F6]'
                        : 'bg-red-500'
                      }`}
                  />
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">{nurse.name}</p>
                    <p className="text-xs text-[#64748B]">
                      {nurse.assignedPatients?.length || 0} patients
                    </p>
                  </div>
                </div>

                {/* Hover Tooltip */}
                {assignedPatientDetails.length > 0 && !hiddenTooltips.has(nurse.id) && (
                  <div
                    className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 z-50"
                    onMouseDown={(e) => {
                      setDragStartPos({ x: e.clientX, y: e.clientY });
                      setIsDragging(false);
                    }}
                    onMouseMove={(e) => {
                      if (dragStartPos) {
                        const distance = Math.sqrt(
                          Math.pow(e.clientX - dragStartPos.x, 2) +
                          Math.pow(e.clientY - dragStartPos.y, 2)
                        );
                        if (distance > 10) {
                          setIsDragging(true);
                        }
                      }
                    }}
                    onMouseUp={(e) => {
                      if (isDragging) {
                        setHiddenTooltips(prev => new Set(prev).add(nurse.id));
                      }
                      setDragStartPos(null);
                      setIsDragging(false);
                    }}
                    onMouseLeave={() => {
                      // Reset tooltip visibility when mouse leaves the nurse card area
                      setTimeout(() => {
                        setHiddenTooltips(prev => {
                          const newSet = new Set(prev);
                          newSet.delete(nurse.id);
                          return newSet;
                        });
                      }, 1000);
                    }}
                  >
                    <div className="bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white rounded-xl shadow-2xl p-4 min-w-[280px] border-2 border-[#3B82F6] animate-in slide-in-from-bottom-2 duration-300 select-none">
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-xs font-semibold text-[#3B82F6] uppercase tracking-wide flex items-center gap-2">
                          <div className="w-2 h-2 bg-[#3B82F6] rounded-full animate-pulse"></div>
                          Assigned Patients ({assignedPatientDetails.length})
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setHiddenTooltips(prev => new Set(prev).add(nurse.id));
                          }}
                          className="w-5 h-5 flex items-center justify-center rounded-full hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-all duration-200"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="space-y-3 max-h-[280px] overflow-y-auto">
                        {assignedPatientDetails.map((patient: Patient, index: number) => (
                          <div
                            key={patient.id}
                            className="group/item pb-3 border-b border-gray-700/50 last:border-0 last:pb-0 hover:bg-white/5 rounded-lg p-2 -mx-2 transition-all duration-300"
                            style={{
                              animation: `slideIn 0.3s ease-out ${index * 0.1}s both`
                            }}
                          >
                            <div className="flex items-start justify-between gap-3 mb-2">
                              <div className="flex items-center gap-2 flex-1">
                                <div className="w-8 h-8 bg-gradient-to-br from-[#3B82F6] to-[#22C55E] rounded-full flex items-center justify-center text-xs font-semibold shadow-lg group-hover/item:scale-110 transition-transform duration-300">
                                  {patient.name.charAt(0)}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-semibold truncate group-hover/item:text-[#3B82F6] transition-colors duration-300">
                                    {patient.name}
                                  </p>
                                  <p className="text-[10px] text-gray-400">{patient.id}</p>
                                </div>
                              </div>
                              <span
                                className={`text-[10px] font-medium px-2 py-1 rounded-full whitespace-nowrap shadow-sm ${patient.status === 'Stable'
                                  ? 'bg-[#22C55E]/20 text-[#22C55E] border border-[#22C55E]/30'
                                  : patient.status === 'Critical'
                                    ? 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                                    : 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                                  }`}
                              >
                                {patient.status}
                              </span>
                            </div>

                            {/* Disease Information */}
                            <div className="ml-10 space-y-1">
                              <div className="flex items-center gap-2 text-[11px]">
                                <div className="w-1 h-1 bg-[#3B82F6] rounded-full"></div>
                                <span className="text-gray-400">Condition:</span>
                                <span className="text-white font-medium">{patient.condition}</span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px]">
                                <div className="w-1 h-1 bg-[#22C55E] rounded-full"></div>
                                <span className="text-gray-400">Age:</span>
                                <span className="text-white font-medium">{patient.age} years</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Enhanced Arrow with glow */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[2px]">
                        <div className="w-3 h-3 bg-gradient-to-br from-[#0F172A] to-[#1E293B] border-b-2 border-r-2 border-[#3B82F6] rotate-45 shadow-lg"></div>
                      </div>

                      {/* Glow effect */}
                      <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#3B82F6]/10 via-transparent to-[#22C55E]/10 pointer-events-none"></div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Nurse Notifications Section */}
      {nurseNotifications.length > 0 && (
        <div className="bg-indigo-50 rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border-2 border-indigo-200 animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg">
              <MessageSquare className="w-5 h-5 text-white animate-pulse" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-indigo-900">Nurse Notifications</h2>
              <p className="text-sm text-indigo-700">Messages from nursing staff regarding patients</p>
            </div>
          </div>
          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-2">
            {nurseNotifications.map((note) => (
              <div key={note.id} className="bg-white p-3 rounded-lg border border-indigo-100 shadow-sm flex items-start gap-3">
                <div className="w-2 h-2 mt-2 rounded-full bg-indigo-500 shrink-0" />
                <div className="flex-1">
                  <div className="flex justify-between items-start">
                    <p className="font-semibold text-indigo-900 text-sm">Patient ID: {note.patientId}</p>
                    <span className="text-[10px] text-indigo-400 font-medium">
                      {new Date(note.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{note.message}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Alerts */}
      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Recent Alerts</h2>
        <div className="space-y-3">
          {mockAlerts.slice(0, 4).map((alert: any) => (
            <div
              key={alert.id}
              className="flex items-start gap-4 p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-100 hover:shadow-md hover:border-red-200 transition-all duration-300 cursor-pointer group"
            >
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300 ${alert.type === 'Critical'
                  ? 'bg-red-100'
                  : alert.type === 'Warning'
                    ? 'bg-orange-100'
                    : 'bg-blue-100'
                  }`}
              >
                <AlertTriangle
                  className={`w-5 h-5 ${alert.type === 'Critical'
                    ? 'text-red-500'
                    : alert.type === 'Warning'
                      ? 'text-orange-500'
                      : 'text-blue-500'
                    }`}
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="font-medium text-[#0F172A] text-sm">{alert.patientName}</p>
                  <span
                    className={`text-xs font-medium px-2 py-1 rounded-full flex-shrink-0 ${alert.type === 'Critical'
                      ? 'bg-red-100 text-red-600'
                      : alert.type === 'Warning'
                        ? 'bg-orange-100 text-orange-600'
                        : 'bg-blue-100 text-blue-600'
                      }`}
                  >
                    {alert.type}
                  </span>
                </div>
                <p className="text-sm text-[#64748B] mb-2">{alert.message}</p>
                <p className="text-xs text-[#64748B]">
                  {new Date(alert.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}