import { useState, useEffect } from 'react';
import { ArrowLeft, User, Activity, MessageSquare, AlertOctagon, Zap, Pill, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import alertSound from '@/audio/alarm-327234.mp3';
import { Patient } from '@/data/mockData';
import { Button } from '@/app/components/ui/button';
import { Slider } from '@/app/components/ui/slider';

interface PatientDetailDoctorProps {
  patientId: string;
  onBack: () => void;
}

export function PatientDetailDoctor({ patientId, onBack }: PatientDetailDoctorProps) {
  const navigate = useNavigate();
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [prediction, setPrediction] = useState<string>("Stable");
  const [dailyVitals, setDailyVitals] = useState<any>(null);
  const [height, setHeight] = useState(170);
  const [weight, setWeight] = useState(70);

  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        const response = await fetch(`/api/patients/${patientId}`);
        const data = await response.json();
        if (data.error) {
          setPatient(null);
        } else {
          setPatient(data);
          setHeight(data.height);
          setWeight(data.weight);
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

    const fetchDailyVitals = async () => {
      try {
        const response = await fetch(`/api/patients/${patientId}/vitals`);
        const data = await response.json();
        setDailyVitals(data);
      } catch (error) {
        console.error("Failed to fetch daily vitals:", error);
      }
    };

    const checkStatus = async () => {
      try {
        const historyResponse = await fetch(`/api/patients/${patientId}/vitals/history`);
        const historyData = await historyResponse.json();
        const lastVital = historyData[historyData.length - 1];

        if (!lastVital) return;

        const response = await fetch('/api/check_alerts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            patient_id: patientId,
            vitals: {
              heart_rate: lastVital.heartRate,
              spo2: lastVital.spo2,
              temperature: lastVital.temperature,
              systolic_bp: 120,
              diastolic_bp: 80
            },
            device: { battery: 90, connected: true }
          })
        });
        const data = await response.json();
        setAlerts(data.doctor_alerts || []);
        setPrediction(data.recovery_status || "Stable");

        if ((data.doctor_alerts && data.doctor_alerts.length > 0) || data.recovery_status === "Deteriorating") {
          const audio = new Audio(alertSound);
          audio.play().catch(e => console.log("Audio play failed:", e));
        }
      } catch (e) {
        console.error("Failed to check status:", e);
      }
    };

    fetchDailyVitals();
    checkStatus();
  }, [patientId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="space-y-6 animate-in fade-in duration-300">
        <Button
          onClick={onBack}
          variant="ghost"
          className="flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-all duration-200 hover:translate-x-[-4px]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Patients
        </Button>
        <div className="text-center py-12">
          <p className="text-[#64748B]">Patient not found.</p>
        </div>
      </div>
    );
  }

  const bmi = weight / ((height / 100) ** 2);
  const bmiRounded = Math.round(bmi * 10) / 10;

  const getBMICategory = (bmi: number) => {
    if (bmi < 18.5) return { label: 'Underweight', color: 'text-blue-500', bg: 'bg-blue-50' };
    if (bmi < 25) return { label: 'Healthy', color: 'text-[#22C55E]', bg: 'bg-[#DCFCE7]' };
    if (bmi < 30) return { label: 'Overweight', color: 'text-orange-500', bg: 'bg-orange-50' };
    return { label: 'Obese', color: 'text-red-500', bg: 'bg-red-50' };
  };

  const bmiCategory = getBMICategory(bmi);
  const bmiBarPosition = Math.min(Math.max((bmi - 15) / 25 * 100, 0), 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <Button
        onClick={onBack}
        variant="ghost"
        className="flex items-center gap-2 text-[#64748B] hover:text-[#0F172A] transition-all duration-200 hover:translate-x-[-4px]"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Patients
      </Button>

      {/* Quick Actions Bar */}
      <div className="flex flex-wrap gap-4 animate-in slide-in-from-left-4 duration-500">
        <Button
          onClick={() => navigate(`/medication-management?addPatientId=${patientId}`)}
          className="flex-1 min-w-[200px] h-14 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl shadow-lg border-none flex items-center gap-3 text-lg font-bold transition-all hover:scale-[1.02]"
        >
          <Pill className="w-6 h-6" />
          Add New Prescription
        </Button>
        <Button
          onClick={() => navigate(`/reports?createForPatientId=${patientId}`)}
          className="flex-1 min-w-[200px] h-14 bg-gradient-to-r from-blue-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white rounded-xl shadow-lg border-none flex items-center gap-3 text-lg font-bold transition-all hover:scale-[1.02]"
        >
          <FileText className="w-6 h-6" />
          Generate Medical Report
        </Button>
      </div>

      {alerts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 shadow-sm animate-pulse">
          <h3 className="text-red-800 font-bold flex items-center gap-2 text-lg mb-4">
            <AlertOctagon className="w-6 h-6" />
            CRITICAL ACTION REQUIRED
          </h3>
          <div className="space-y-3">
            {alerts.map((alert, idx) => (
              <div key={idx} className="bg-white/60 p-3 rounded-lg border border-red-100 flex items-start gap-3">
                <Zap className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-red-700">{alert.type}</p>
                  <p className="text-red-600">{alert.message}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex gap-4">
            <Button className="bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-200">
              Review Vitals
            </Button>
            <Button variant="outline" className="border-red-200 text-red-700 hover:bg-red-50">
              Acknowledge
            </Button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300">
        <div className="flex items-start gap-4 mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-[#3B82F6] to-[#22C55E] rounded-full flex items-center justify-center text-white text-2xl font-semibold">
            {patient.name.charAt(0)}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h1 className="text-2xl font-semibold text-[#0F172A]">{patient.name}</h1>
                <p className="text-[#64748B]">{patient.id}</p>
              </div>
              <span
                className={`text-sm font-medium px-4 py-2 rounded-full transition-all duration-300 ${patient.status === 'Stable'
                  ? 'bg-[#DCFCE7] text-[#22C55E]'
                  : patient.status === 'Critical'
                    ? 'bg-red-50 text-red-500'
                    : 'bg-orange-50 text-orange-500'
                  }`}
              >
                {patient.status}
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
              <div className="bg-gray-50 rounded-lg p-3 transition-all duration-300 hover:bg-gray-100">
                <p className="text-sm text-[#64748B] mb-1">Age</p>
                <p className="font-medium text-[#0F172A]">{patient.age} years</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 transition-all duration-300 hover:bg-gray-100">
                <p className="text-sm text-[#64748B] mb-1">Gender</p>
                <p className="font-medium text-[#0F172A]">{patient.gender}</p>
              </div>
              <div className="bg-gradient-to-br from-[#E0F2FE] to-[#DBEAFE] rounded-lg p-3 transition-all duration-300 hover:shadow-md">
                <p className="text-sm text-[#64748B] mb-1">Assigned Doctor</p>
                <p className="font-medium text-[#0F172A]">{patient.assignedDoctor}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-3 transition-all duration-300 hover:bg-gray-100">
                <p className="text-sm text-[#64748B] mb-1">Assigned Nurse</p>
                <p className="font-medium text-[#0F172A]">{patient.assignedNurse}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#3B82F6]" />
          Daily Vitals
        </h2>
        {dailyVitals ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-medium text-[#64748B]">
                    Time Period
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-[#64748B]">
                    Heart Rate
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-[#64748B]">
                    SpO₂
                  </th>
                  <th className="text-left py-3 px-4 text-sm font-medium text-[#64748B]">
                    Temperature
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100 hover:bg-gray-50 transition-all duration-200">
                  <td className="py-4 px-4 font-medium text-[#0F172A]">Morning</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.morning.heartRate} bpm</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.morning.spo2}%</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.morning.temperature}°C</td>
                </tr>
                <tr className="border-b border-gray-100 hover:bg-gray-50 transition-all duration-200">
                  <td className="py-4 px-4 font-medium text-[#0F172A]">Afternoon</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.afternoon.heartRate} bpm</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.afternoon.spo2}%</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.afternoon.temperature}°C</td>
                </tr>
                <tr className="hover:bg-gray-50 transition-all duration-200">
                  <td className="py-4 px-4 font-medium text-[#0F172A]">Evening</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.evening.heartRate} bpm</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.evening.spo2}%</td>
                  <td className="py-4 px-4 text-[#0F172A]">{dailyVitals.evening.temperature}°C</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[#64748B] italic">No vital records found for today.</p>
        )}
      </div>

      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100 hover:shadow-lg transition-all duration-300">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-[#22C55E]" />
          BMI Calculator
        </h2>

        <div className="space-y-6">
          <div>
            <div className="flex justify-between mb-3">
              <label className="text-sm font-medium text-[#0F172A]">Height</label>
              <span className="text-sm font-semibold text-[#3B82F6] transition-all duration-200">{height} cm</span>
            </div>
            <Slider
              value={[height]}
              onValueChange={(value) => setHeight(value[0])}
              min={100}
              max={220}
              step={1}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between mb-3">
              <label className="text-sm font-medium text-[#0F172A]">Weight</label>
              <span className="text-sm font-semibold text-[#22C55E] transition-all duration-200">{weight} kg</span>
            </div>
            <Slider
              value={[weight]}
              onValueChange={(value) => setWeight(value[0])}
              min={30}
              max={150}
              step={1}
              className="w-full"
            />
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-6 text-center border border-gray-100 hover:shadow-md transition-all duration-300">
            <p className="text-sm text-[#64748B] mb-2">Body Mass Index (BMI)</p>
            <p className="text-4xl font-semibold text-[#0F172A] mb-3 transition-all duration-300">{bmiRounded}</p>
            <span className={`inline-block px-4 py-2 rounded-full text-sm font-medium transition-all duration-300 ${bmiCategory.color} ${bmiCategory.bg}`}>
              {bmiCategory.label}
            </span>
          </div>

          <div className="relative">
            <div className="h-3 rounded-full bg-gradient-to-r from-blue-400 via-green-400 via-yellow-400 to-red-400" />
            <div
              className="absolute top-0 w-1 h-3 bg-[#0F172A] rounded-full transition-all duration-300"
              style={{ left: `${bmiBarPosition}%` }}
            />
            <div className="flex justify-between mt-2 text-xs text-[#64748B]">
              <span>15</span>
              <span>18.5</span>
              <span>25</span>
              <span>30</span>
              <span>40</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-br from-[#E0F2FE] to-[#DCFCE7] rounded-xl lg:rounded-2xl p-5 lg:p-6 border border-gray-100 hover:shadow-lg transition-all duration-300">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-3 flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#3B82F6]" />
          AI Recovery Summary & Prediction
        </h2>
        <div className="mb-4 p-4 bg-white/50 rounded-lg border border-white/60">
          <div className="flex items-center justify-between">
            <span className="text-gray-600 font-medium">Model Prediction:</span>
            <span className={`px-3 py-1 rounded-full text-sm font-bold border ${prediction === 'Deteriorating'
              ? 'bg-red-100 text-red-700 border-red-200'
              : 'bg-green-100 text-green-700 border-green-200'
              }`}>
              {prediction.toUpperCase()}
            </span>
          </div>
          {prediction === 'Deteriorating' && (
            <p className="mt-2 text-sm text-red-600 font-medium">
              ⚠️ Early warning signs detected. Check trend consistency.
            </p>
          )}
        </div>
        <p className="text-[#0F172A] leading-relaxed">
          Patient is recovering well with stable vitals throughout the day. Heart rate and SpO₂
          levels are within normal range. Temperature readings show consistent stability.
          Continue current treatment plan and monitor for any changes. BMI indicates {bmiCategory.label.toLowerCase()}
          status - consider nutritional consultation if needed.
        </p>
      </div>
    </div>
  );
}
