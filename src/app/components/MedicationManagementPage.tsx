import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Pill,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
  Filter,
  Search,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Plus,
  X,
} from 'lucide-react';
import {
  type Medication,
  type MedicationAdministration,
  type TimeSlot,
  type Patient,
} from '@/data/mockData';
import { MedicationCard } from './MedicationCard';

interface MedicationManagementPageProps {
  userRole: 'doctor' | 'nurse';
}

export function MedicationManagementPage({ userRole }: MedicationManagementPageProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [medicationAdmins, setMedicationAdmins] = useState<MedicationAdministration[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedPatient, setExpandedPatient] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'given'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // New Prescription Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPrescription, setNewPrescription] = useState({
    patientId: '',
    medicineName: '',
    dosage: '',
    frequency: 'Daily',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    duration: '',
    notes: '',
    timeSlots: [] as TimeSlot[]
  });

  const isNurse = userRole === 'nurse';
  const isDoctor = userRole === 'doctor';

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [pRes, mRes, aRes] = await Promise.all([
          fetch('/api/patients'),
          fetch('/api/medications'),
          fetch('/api/medication_administration')
        ]);
        const pData = await pRes.json();
        const mData = await mRes.json();
        const aData = await aRes.json();

        setPatients(pData);
        setMedications(mData.map((m: any) => ({
          ...m,
          startDate: new Date(m.startDate),
          endDate: new Date(m.endDate)
        })));
        setMedicationAdmins(aData.map((a: any) => ({
          ...a,
          scheduledDate: new Date(a.scheduledDate),
          administeredAt: a.administeredAt ? new Date(a.administeredAt) : undefined
        })));
      } catch (error) {
        console.error("Failed to fetch medication data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const pid = params.get('addPatientId');
    if (pid) {
      setNewPrescription(prev => ({ ...prev, patientId: pid }));
      setShowAddModal(true);
    }
  }, [location]);

  const handleMarkAsGiven = async (adminId: string, _timeSlot: TimeSlot, notes?: string) => {
    const admin = medicationAdmins.find(a => a.id === adminId);
    if (!admin) return;

    const updatedAdmin = {
      ...admin,
      status: 'Given' as const,
      administeredBy: 'Emily Chen',
      administeredAt: new Date().toISOString(),
      notes: notes,
    };

    try {
      const response = await fetch('/api/medication_administration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedAdmin)
      });

      if (response.ok) {
        setMedicationAdmins((prev) =>
          prev.map((a) => a.id === adminId ? { ...updatedAdmin, administeredAt: new Date(updatedAdmin.administeredAt) as any } : a)
        );
      } else {
        alert("Failed to update medication status on server.");
      }
    } catch (e) {
      console.error("Failed to update medication:", e);
    }
  };

  const patientsWithMedications = patients.filter((patient) =>
    medications.some((med) => med.patientId === patient.id)
  );

  const filteredPatients = patientsWithMedications.filter((patient) =>
    patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalMedications = medications.length;
  const totalDosesToday = medicationAdmins.filter((admin) =>
    admin.scheduledDate.toDateString() === new Date().toDateString()
  ).length;
  const givenToday = medicationAdmins.filter((admin) =>
    admin.status === 'Given' &&
    admin.scheduledDate.toDateString() === new Date().toDateString()
  ).length;
  const pendingToday = medicationAdmins.filter((admin) =>
    admin.status === 'Pending' &&
    admin.scheduledDate.toDateString() === new Date().toDateString()
  ).length;

  const completionRate = totalDosesToday > 0 ? Math.round((givenToday / totalDosesToday) * 100) : 0;

  const togglePatientExpanded = (patientId: string) => {
    setExpandedPatient(expandedPatient === patientId ? null : patientId);
  };

  const getPatientMedications = (patientId: string): Medication[] => {
    return medications.filter((med) => med.patientId === patientId);
  };

  const handleSavePrescription = async () => {
    if (!newPrescription.patientId || !newPrescription.medicineName || !newPrescription.dosage) {
      alert("Please fill in all required fields.");
      return;
    }

    try {
      const response = await fetch('/api/medications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPrescription)
      });

      if (response.ok) {
        const data = await response.json();
        setMedications(prev => [...prev, data.medication]);

        // Refresh administrations to see the new slots
        const aRes = await fetch('/api/medication_administration');
        const aData = await aRes.json();
        setMedicationAdmins(aData.map((a: any) => ({
          ...a,
          scheduledDate: new Date(a.scheduledDate),
          administeredAt: a.administeredAt ? new Date(a.administeredAt) : undefined
        })));

        setShowAddModal(false);
        setNewPrescription({
          patientId: '',
          medicineName: '',
          dosage: '',
          frequency: 'Daily',
          startDate: new Date().toISOString().split('T')[0],
          endDate: '',
          duration: '',
          notes: '',
          timeSlots: []
        });
        alert("Prescription added successfully.");
      } else {
        alert("Failed to save prescription.");
      }
    } catch (e) {
      console.error("Error saving prescription:", e);
    }
  };

  const getPatientAdministrations = (patientId: string): MedicationAdministration[] => {
    return medicationAdmins.filter((admin) => admin.patientId === patientId);
  };

  const getPatientStats = (patientId: string) => {
    const patientAdmins = medicationAdmins.filter((admin) =>
      admin.patientId === patientId &&
      admin.scheduledDate.toDateString() === new Date().toDateString()
    );
    const given = patientAdmins.filter((admin) => admin.status === 'Given').length;
    const pending = patientAdmins.filter((admin) => admin.status === 'Pending').length;
    const missed = patientAdmins.filter((admin) => admin.status === 'Missed').length;

    return { total: patientAdmins.length, given, pending, missed };
  };

  const getFilteredMedications = (patientId: string): Medication[] => {
    const patientMedications = getPatientMedications(patientId);

    if (filterStatus === 'all') {
      return patientMedications;
    }

    return patientMedications.filter((med) => {
      const medAdmins = medicationAdmins.filter((admin) =>
        admin.medicationId === med.id &&
        admin.scheduledDate.toDateString() === new Date().toDateString()
      );

      if (filterStatus === 'pending') {
        return medAdmins.some((admin) => admin.status === 'Pending');
      }

      if (filterStatus === 'given') {
        return medAdmins.length > 0 && medAdmins.every((admin) => admin.status === 'Given');
      }

      return true;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="animate-in slide-in-from-top-4 duration-500 bg-gradient-to-r from-purple-50 to-teal-50 rounded-2xl p-6 border-2 border-purple-200 shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-teal-500 rounded-xl flex items-center justify-center shadow-lg">
            <Pill className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A]">
              💊 Medication Management
            </h1>
            <p className="text-[#64748B]">
              {isDoctor ? 'View medication adherence and administration status' : 'Manage and administer medications for all patients'}
            </p>
          </div>
          {isDoctor && (
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-purple-600 to-teal-600 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
              >
                <Plus className="w-4 h-4" />
                Add Prescription
              </button>
              <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-blue-100 rounded-xl border-2 border-blue-300">
                <User className="w-4 h-4 text-blue-700" />
                <span className="text-sm font-semibold text-blue-700">View Only Mode</span>
              </div>
            </div>
          )}
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Total Medications */}
          <div className="bg-white/80 rounded-xl p-4 border border-blue-200 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-2">
              <Pill className="w-4 h-4 text-blue-600" />
              <p className="text-xs font-semibold text-blue-600 uppercase">Total Drugs</p>
            </div>
            <p className="text-2xl font-bold text-[#0F172A]">{totalMedications}</p>
          </div>

          <div className="bg-white/80 rounded-xl p-4 border border-purple-200 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-purple-600" />
              <p className="text-xs font-semibold text-purple-600 uppercase">Today's Doses</p>
            </div>
            <p className="text-2xl font-bold text-[#0F172A]">{totalDosesToday}</p>
          </div>

          <div className="bg-white/80 rounded-xl p-4 border border-green-200 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-green-600" />
              <p className="text-xs font-semibold text-green-600 uppercase">Given</p>
            </div>
            <p className="text-2xl font-bold text-green-600">{givenToday}</p>
          </div>

          <div className="bg-white/80 rounded-xl p-4 border border-orange-200 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-4 h-4 text-orange-600" />
              <p className="text-xs font-semibold text-orange-600 uppercase">Pending</p>
            </div>
            <p className="text-2xl font-bold text-orange-600">{pendingToday}</p>
          </div>

          <div className="bg-white/80 rounded-xl p-4 border border-teal-200 shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-teal-600" />
              <p className="text-xs font-semibold text-teal-600 uppercase">Rate</p>
            </div>
            <p className="text-2xl font-bold text-teal-600">{completionRate}%</p>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search patients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-100 rounded-xl focus:border-purple-300 focus:outline-none transition-colors"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-[#64748B]" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="px-4 py-2.5 border-2 border-gray-100 rounded-xl focus:border-purple-300 focus:outline-none bg-white font-medium"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="given">Given</option>
            </select>
          </div>
        </div>
      </div>

      {/* Patient List */}
      <div className="space-y-4">
        {filteredPatients.map((patient) => {
          const isExpanded = expandedPatient === patient.id;
          const patientAdmins = getPatientAdministrations(patient.id);
          const stats = getPatientStats(patient.id);

          return (
            <div key={patient.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden transition-all duration-300 hover:shadow-md">
              <button
                onClick={() => togglePatientExpanded(patient.id)}
                className="w-full p-4 flex items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-teal-500 rounded-xl flex items-center justify-center text-white font-bold shadow-sm">
                    {patient.name.charAt(0)}
                  </div>
                  <div className="text-left">
                    <h3 className="font-bold text-[#0F172A]">{patient.name}</h3>
                    <p className="text-xs text-[#64748B] flex items-center gap-2">
                      {patient.id} • <span className="text-purple-600 font-medium">{patient.condition}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex items-center gap-2">
                    <div className="px-3 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-full border border-green-100">
                      {stats.given} Given
                    </div>
                    <div className="px-3 py-1 bg-orange-50 text-orange-700 text-xs font-bold rounded-full border border-orange-100">
                      {stats.pending} Pending
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp className="w-5 h-5 text-[#64748B]" /> : <ChevronDown className="w-5 h-5 text-[#64748B]" />}
                </div>
              </button>

              {isExpanded && (
                <div className="p-4 bg-gray-50/50 border-t border-gray-50 animate-in slide-in-from-top-2 duration-200">
                  <div className="space-y-3">
                    {getFilteredMedications(patient.id).map((med) => (
                      <MedicationCard
                        key={med.id}
                        medication={med}
                        administrations={patientAdmins.filter(a => a.medicationId === med.id)}
                        onMarkAsGiven={handleMarkAsGiven}
                        nurseView={isNurse}
                      />
                    ))}
                    {getFilteredMedications(patient.id).length === 0 && (
                      <p className="text-center py-4 text-sm text-[#64748B] italic">No medications matching criteria.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Prescription Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-[#0F172A]">New Prescription</h3>
              <button onClick={() => setShowAddModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-[#64748B]" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-bold text-[#64748B]">Patient</label>
                  <select
                    className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-purple-400"
                    value={newPrescription.patientId}
                    onChange={e => setNewPrescription({ ...newPrescription, patientId: e.target.value })}
                  >
                    <option value="">Select Patient</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-bold text-[#64748B]">Medicine Name</label>
                  <input
                    className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-purple-400"
                    value={newPrescription.medicineName}
                    onChange={e => setNewPrescription({ ...newPrescription, medicineName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-bold text-[#64748B]">Dosage</label>
                  <input
                    className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-purple-400"
                    value={newPrescription.dosage}
                    onChange={e => setNewPrescription({ ...newPrescription, dosage: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-bold text-[#64748B]">Frequency</label>
                  <select
                    className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-purple-400"
                    value={newPrescription.frequency}
                    onChange={e => setNewPrescription({ ...newPrescription, frequency: e.target.value })}
                  >
                    <option value="Daily">Daily</option>
                    <option value="Twice Daily">Twice Daily</option>
                    <option value="Thrice Daily">Thrice Daily</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-[#64748B]">Time Slots</label>
                <div className="flex gap-4">
                  {['Morning', 'Afternoon', 'Evening'].map(slot => (
                    <label key={slot} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newPrescription.timeSlots.includes(slot as any)}
                        onChange={e => {
                          const slots = e.target.checked
                            ? [...newPrescription.timeSlots, slot as any]
                            : newPrescription.timeSlots.filter(s => s !== slot);
                          setNewPrescription({ ...newPrescription, timeSlots: slots });
                        }}
                      />
                      <span className="text-sm font-medium">{slot}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-bold text-[#64748B]">Clinical Notes</label>
                <textarea
                  className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-purple-400 h-24 resize-none"
                  value={newPrescription.notes}
                  onChange={e => setNewPrescription({ ...newPrescription, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-3">
              <button
                onClick={() => setShowAddModal(false)}
                className="flex-1 py-3 border-2 border-gray-200 rounded-xl font-bold text-[#64748B]"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePrescription}
                className="flex-1 py-3 bg-purple-600 text-white rounded-xl font-bold shadow-lg hover:bg-purple-700 transition-colors"
              >
                Save Prescription
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}