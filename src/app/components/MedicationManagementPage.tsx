import { useState } from 'react';
import { 
  Pill, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  User, 
  Calendar,
  Filter,
  Search,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  Activity,
} from 'lucide-react';
import { 
  mockPatients, 
  mockMedications, 
  mockMedicationAdministration,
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
  const [medicationAdmins, setMedicationAdmins] = useState(mockMedicationAdministration);
  const [expandedPatient, setExpandedPatient] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'given'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const isNurse = userRole === 'nurse';
  const isDoctor = userRole === 'doctor';

  const handleMarkAsGiven = (adminId: string, timeSlot: TimeSlot, notes?: string) => {
    setMedicationAdmins((prev) =>
      prev.map((admin) =>
        admin.id === adminId
          ? {
              ...admin,
              status: 'Given' as const,
              administeredBy: 'Emily Chen',
              administeredAt: new Date(),
              notes: notes,
            }
          : admin
      )
    );
  };

  // Get all patients who have medications
  const patientsWithMedications = mockPatients.filter((patient) =>
    mockMedications.some((med) => med.patientId === patient.id)
  );

  // Filter patients based on search query
  const filteredPatients = patientsWithMedications.filter((patient) =>
    patient.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Calculate overall statistics
  const totalMedications = mockMedications.length;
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
  const missedToday = medicationAdmins.filter((admin) => 
    admin.status === 'Missed' && 
    admin.scheduledDate.toDateString() === new Date().toDateString()
  ).length;

  const completionRate = totalDosesToday > 0 ? Math.round((givenToday / totalDosesToday) * 100) : 0;

  const togglePatientExpanded = (patientId: string) => {
    setExpandedPatient(expandedPatient === patientId ? null : patientId);
  };

  const getPatientMedications = (patientId: string): Medication[] => {
    return mockMedications.filter((med) => med.patientId === patientId);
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

  // Filter medications based on status filter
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
        // Show medications that have at least one pending time slot today
        return medAdmins.some((admin) => admin.status === 'Pending');
      }

      if (filterStatus === 'given') {
        // Show medications where all time slots are given today
        return medAdmins.length > 0 && medAdmins.every((admin) => admin.status === 'Given');
      }

      return true;
    });
  };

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
            <div className="hidden md:flex items-center gap-2 px-4 py-2 bg-blue-100 rounded-xl border-2 border-blue-300">
              <User className="w-4 h-4 text-blue-700" />
              <span className="text-sm font-semibold text-blue-700">View Only Mode</span>
            </div>
          )}
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Total Medications */}
          <div className="bg-white rounded-xl p-4 border-2 border-blue-200 shadow-md hover:shadow-lg transition-all duration-300">
            <div className="flex items-center gap-2 mb-2">
              <Pill className="w-5 h-5 text-blue-600" />
              <p className="text-xs font-semibold text-blue-600 uppercase tracking-wide">Total Medications</p>
            </div>
            <p className="text-3xl font-bold text-[#0F172A]">{totalMedications}</p>
            <p className="text-xs text-[#64748B] mt-1">Active prescriptions</p>
          </div>

          {/* Today's Doses */}
          <div className="bg-white rounded-xl p-4 border-2 border-purple-200 shadow-md hover:shadow-lg transition-all duration-300">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-purple-600" />
              <p className="text-xs font-semibold text-purple-600 uppercase tracking-wide">Today's Doses</p>
            </div>
            <p className="text-3xl font-bold text-[#0F172A]">{totalDosesToday}</p>
            <p className="text-xs text-[#64748B] mt-1">Scheduled administrations</p>
          </div>

          {/* Given */}
          <div className="bg-white rounded-xl p-4 border-2 border-green-200 shadow-md hover:shadow-lg transition-all duration-300">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              <p className="text-xs font-semibold text-green-600 uppercase tracking-wide">Given</p>
            </div>
            <p className="text-3xl font-bold text-green-600">{givenToday}</p>
            <p className="text-xs text-[#64748B] mt-1">Successfully administered</p>
          </div>

          {/* Pending */}
          <div className="bg-white rounded-xl p-4 border-2 border-orange-200 shadow-md hover:shadow-lg transition-all duration-300">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-5 h-5 text-orange-600" />
              <p className="text-xs font-semibold text-orange-600 uppercase tracking-wide">Pending</p>
            </div>
            <p className="text-3xl font-bold text-orange-600">{pendingToday}</p>
            <p className="text-xs text-[#64748B] mt-1">Awaiting administration</p>
          </div>

          {/* Completion Rate */}
          <div className="bg-white rounded-xl p-4 border-2 border-teal-200 shadow-md hover:shadow-lg transition-all duration-300">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-teal-600" />
              <p className="text-xs font-semibold text-teal-600 uppercase tracking-wide">Completion Rate</p>
            </div>
            <p className="text-3xl font-bold text-teal-600">{completionRate}%</p>
            <p className="text-xs text-[#64748B] mt-1">Today's progress</p>
          </div>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="bg-white rounded-xl p-5 shadow-sm border-2 border-gray-100">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
            <input
              type="text"
              placeholder="Search patient by name or ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-purple-400 transition-colors duration-200"
            />
          </div>

          {/* Filter */}
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-[#64748B]" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | 'pending' | 'given')}
              className="px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-purple-400 transition-colors duration-200 font-medium"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending Only</option>
              <option value="given">Given Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Patient List with Medications */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-[#0F172A] flex items-center gap-2">
          <User className="w-5 h-5" />
          Patients & Medications ({filteredPatients.length})
        </h2>

        {filteredPatients.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center border-2 border-gray-100">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-gray-400" />
            </div>
            <p className="text-lg font-semibold text-[#0F172A] mb-2">No patients found</p>
            <p className="text-sm text-[#64748B]">Try adjusting your search query</p>
          </div>
        ) : (
          filteredPatients.map((patient) => {
            const isExpanded = expandedPatient === patient.id;
            const patientMedications = getPatientMedications(patient.id);
            const patientAdmins = getPatientAdministrations(patient.id);
            const stats = getPatientStats(patient.id);

            // Apply filter
            if (filterStatus === 'pending' && stats.pending === 0) return null;
            if (filterStatus === 'given' && stats.given === 0) return null;

            return (
              <div
                key={patient.id}
                className="bg-white rounded-xl border-2 border-gray-100 hover:border-purple-300 hover:shadow-lg transition-all duration-300 overflow-hidden"
              >
                {/* Patient Header - Clickable */}
                <button
                  onClick={() => togglePatientExpanded(patient.id)}
                  className="w-full p-5 flex items-center justify-between gap-4 hover:bg-gradient-to-r hover:from-purple-50/50 hover:to-teal-50/50 transition-all duration-300"
                >
                  <div className="flex items-center gap-4 flex-1">
                    {/* Patient Avatar */}
                    <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-teal-500 rounded-xl flex items-center justify-center text-white font-semibold text-xl shadow-lg">
                      {patient.name.charAt(0)}
                    </div>

                    {/* Patient Info */}
                    <div className="flex-1 text-left">
                      <h3 className="text-lg font-semibold text-[#0F172A] mb-1">{patient.name}</h3>
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="text-sm text-[#64748B]">{patient.id}</span>
                        <span className="text-sm text-[#64748B]">•</span>
                        <span className="text-sm text-[#64748B]">{patient.age} years</span>
                        <span className="text-sm text-[#64748B]">•</span>
                        <span className="text-sm font-medium text-purple-600">{patient.condition}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded-full ${
                            patient.status === 'Stable'
                              ? 'bg-green-100 text-green-700 border border-green-300'
                              : patient.status === 'Critical'
                              ? 'bg-red-100 text-red-700 border border-red-300'
                              : 'bg-orange-100 text-orange-700 border border-orange-300'
                          }`}
                        >
                          {patient.status}
                        </span>
                        <span className="text-xs text-[#64748B]">
                          {patientMedications.length} medication{patientMedications.length !== 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Stats and Expand Button */}
                  <div className="flex items-center gap-4">
                    {/* Today's Stats */}
                    <div className="hidden md:flex items-center gap-3">
                      <div className="text-center px-3 py-2 bg-green-50 rounded-lg border border-green-200">
                        <p className="text-xs text-green-600 font-semibold">Given</p>
                        <p className="text-lg font-bold text-green-700">{stats.given}</p>
                      </div>
                      <div className="text-center px-3 py-2 bg-orange-50 rounded-lg border border-orange-200">
                        <p className="text-xs text-orange-600 font-semibold">Pending</p>
                        <p className="text-lg font-bold text-orange-700">{stats.pending}</p>
                      </div>
                      {stats.missed > 0 && (
                        <div className="text-center px-3 py-2 bg-red-50 rounded-lg border border-red-200">
                          <p className="text-xs text-red-600 font-semibold">Missed</p>
                          <p className="text-lg font-bold text-red-700">{stats.missed}</p>
                        </div>
                      )}
                    </div>

                    {/* Expand Icon */}
                    <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                      {isExpanded ? (
                        <ChevronUp className="w-5 h-5 text-purple-600" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-purple-600" />
                      )}
                    </div>
                  </div>
                </button>

                {/* Expanded Medication Details */}
                {isExpanded && (
                  <div className="border-t-2 border-gray-100 p-5 bg-gradient-to-br from-gray-50/50 to-purple-50/30 animate-in slide-in-from-top-2 duration-300">
                    <h4 className="text-sm font-semibold text-[#0F172A] mb-4 flex items-center gap-2">
                      <Pill className="w-4 h-4 text-purple-600" />
                      Medication Details
                      {filterStatus !== 'all' && (
                        <span className="text-xs font-medium text-purple-600 bg-purple-100 px-2 py-1 rounded-full ml-2">
                          Showing {filterStatus} only
                        </span>
                      )}
                    </h4>
                    
                    <div className="space-y-4">
                      {getFilteredMedications(patient.id).length === 0 ? (
                        <div className="bg-white rounded-xl p-8 text-center border-2 border-gray-200">
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                            <Pill className="w-6 h-6 text-gray-400" />
                          </div>
                          <p className="text-sm font-semibold text-[#0F172A] mb-1">No medications found</p>
                          <p className="text-xs text-[#64748B]">
                            No {filterStatus} medications for this patient today
                          </p>
                        </div>
                      ) : (
                        getFilteredMedications(patient.id).map((med) => (
                          <MedicationCard
                            key={med.id}
                            medication={med}
                            administrations={patientAdmins.filter((admin) => admin.medicationId === med.id)}
                            onMarkAsGiven={handleMarkAsGiven}
                            nurseView={isNurse}
                          />
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}