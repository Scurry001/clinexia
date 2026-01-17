import { Search } from 'lucide-react';
import { Patient } from '@/data/mockData';
import { Input } from '@/app/components/ui/input';
import { Button } from '@/app/components/ui/button';
import { useState, useEffect } from 'react';

interface PatientsPageProps {
  onSelectPatient: (patientId: string) => void;
}

export function PatientsPage({ onSelectPatient }: PatientsPageProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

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

  const filteredPatients = patients.filter(
    (patient) =>
      patient.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-[#3B82F6] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A] mb-2">
          Patients
        </h1>
        <p className="text-[#64748B]">Manage and monitor all patients</p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
        <Input
          type="text"
          placeholder="Search by name or patient ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-12 h-12 rounded-xl border-gray-200 bg-white"
        />
      </div>

      {/* Patient cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-6">
        {filteredPatients.map((patient) => (
          <div
            key={patient.id}
            className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
          >
            {/* Patient header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-br from-[#3B82F6] to-[#22C55E] rounded-full flex items-center justify-center text-white font-semibold">
                  {patient.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-[#0F172A]">{patient.name}</h3>
                  <p className="text-sm text-[#64748B]">{patient.id}</p>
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

            {/* Patient details */}
            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-[#64748B]">Age:</span>
                <span className="text-[#0F172A] font-medium">{patient.age} years</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#64748B]">Gender:</span>
                <span className="text-[#0F172A] font-medium">{patient.gender}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#64748B]">Doctor:</span>
                <span className="text-[#0F172A] font-medium">{patient.assignedDoctor}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[#64748B]">Nurse:</span>
                <span className="text-[#0F172A] font-medium">{patient.assignedNurse}</span>
              </div>
            </div>

            {/* View details button */}
            <Button
              onClick={() => onSelectPatient(patient.id)}
              className="w-full h-10 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#3B82F6] hover:opacity-90 transition-opacity text-white"
            >
              View Details
            </Button>
          </div>
        ))}
      </div>

      {filteredPatients.length === 0 && (
        <div className="text-center py-12">
          <p className="text-[#64748B]">No patients found matching your search.</p>
        </div>
      )}
    </div>
  );
}
