import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Plus,
  User,
  Phone,
  IdCard,
  Database,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  LogOut,
  Activity,
  Users,
  Sparkles,
} from 'lucide-react';

interface Patient {
  id: string;
  name: string;
  phone: string;
}

interface ReceptionistDashboardProps {
  onLogout: () => void;
}

export function ReceptionistDashboard({ onLogout }: ReceptionistDashboardProps) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddPatient, setShowAddPatient] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPatientList, setShowPatientList] = useState(true);
  const [patientToDelete, setPatientToDelete] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Form state for adding new patient
  const [newPatient, setNewPatient] = useState({
    name: '',
    id: '',
    phone: '',
  });

  const [searchResults, setSearchResults] = useState<Patient[]>([]);
  const [showResults, setShowResults] = useState(false);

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

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    const results = patients.filter(
      (p) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.phone && p.phone.includes(searchQuery))
    );
    setSearchResults(results);
    setShowResults(true);
  };

  const handleAddPatient = async () => {
    if (!newPatient.name.trim()) {
      alert('Please enter patient name');
      return;
    }

    try {
      const response = await fetch('/api/patients', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: newPatient.name,
          id: newPatient.id,
          phone: newPatient.phone || 'Not provided',
        }),
      });

      if (response.ok) {
        await fetchPatients();
        setNewPatient({ name: '', id: '', phone: '' });
        setShowAddPatient(false);
        alert('Patient added successfully!');
      } else {
        alert('Failed to add patient');
      }
    } catch (error) {
      console.error("Error adding patient:", error);
      alert('Error adding patient');
    }
  };

  const handleDeletePatient = (id: string) => {
    setPatientToDelete(id);
    setShowDeleteModal(true);
  };

  const confirmDeletePatient = async () => {
    if (patientToDelete) {
      try {
        const response = await fetch(`/api/patients/${patientToDelete}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          await fetchPatients();
          setPatientToDelete(null);
          setShowDeleteModal(false);
          alert('Patient deleted successfully!');
        } else {
          alert('Failed to delete patient');
        }
      } catch (error) {
        console.error("Error deleting patient:", error);
        alert('Error deleting patient');
      }
    }
  };

  const cancelDeletePatient = () => {
    setPatientToDelete(null);
    setShowDeleteModal(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/50 to-cyan-50/40 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-blue-400/10 to-cyan-400/10 rounded-full blur-3xl"
          animate={{
            scale: [1, 1.2, 1],
            opacity: [0.3, 0.5, 0.3],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        <motion.div
          className="absolute bottom-0 left-0 w-96 h-96 bg-gradient-to-tr from-cyan-400/10 to-blue-400/10 rounded-full blur-3xl"
          animate={{
            scale: [1.2, 1, 1.2],
            opacity: [0.5, 0.3, 0.5],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      </div>

      {/* Header */}
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="bg-white/90 backdrop-blur-xl border-b border-gray-200/60 sticky top-0 z-50 shadow-lg shadow-blue-500/5"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#0F172A]">Clinexia</h1>
                <p className="text-xs text-[#64748B] font-semibold">Receptionist Portal</p>
              </div>
            </div>

            {/* User Info & Logout */}
            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-right">
                <p className="text-sm font-semibold text-[#0F172A]">Receptionist</p>
                <p className="text-xs text-[#64748B]">Patient Management</p>
              </div>
              <button
                onClick={onLogout}
                className="inline-flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl font-semibold hover:bg-red-100 transition-all duration-300 border-2 border-red-200"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        {/* Page Title */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200, delay: 0.3 }}
              className="w-12 h-12 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center shadow-lg"
            >
              <Users className="w-6 h-6 text-white" />
            </motion.div>
            <div>
              <h2 className="text-3xl font-bold text-[#0F172A]">Patient Management</h2>
              <p className="text-[#64748B]">Search, register, and manage patient records</p>
            </div>
          </div>
        </motion.div>

        {/* Patient Entry / Search Section */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mb-8"
        >
          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border-2 border-gray-100 p-6 lg:p-8 hover:shadow-2xl transition-all duration-300">
            {/* Card Header */}
            <div className="mb-6">
              <motion.div
                whileHover={{ rotate: [0, -10, 10, -10, 0] }}
                transition={{ duration: 0.5 }}
                className="inline-flex items-center justify-center w-14 h-14 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl mb-3 shadow-lg"
              >
                <Database className="w-7 h-7 text-white" />
              </motion.div>
              <h3 className="text-2xl font-bold text-[#0F172A] mb-2">
                Find or Register a Patient
              </h3>
              <p className="text-[#64748B]">
                Patient information entered here becomes available to doctors and nurses
              </p>
            </div>

            {/* Search Patient */}
            <div className="mb-6">
              <label className="block text-sm font-semibold text-[#0F172A] mb-3">
                Search Existing Patient
              </label>
              <div className="flex gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                  <input
                    type="text"
                    placeholder="Enter patient name, ID, or phone number..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                    className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-all text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                </div>
                <button
                  onClick={handleSearch}
                  className="px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
                >
                  Search
                </button>
              </div>

              {/* Search Results */}
              {showResults && (
                <div className="mt-4 p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
                  {searchResults.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-[#0F172A] mb-3">
                        Found {searchResults.length} patient(s):
                      </p>
                      {searchResults.map((patient) => (
                        <div
                          key={patient.id}
                          className="bg-white p-3 rounded-lg border border-blue-200 flex items-center justify-between"
                        >
                          <div>
                            <p className="font-semibold text-[#0F172A]">{patient.name}</p>
                            <p className="text-sm text-[#64748B]">
                              {patient.id} • {patient.phone}
                            </p>
                          </div>
                          <CheckCircle2 className="w-5 h-5 text-blue-500" />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[#64748B] text-center">
                      No patients found. Try adding a new patient below.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t-2 border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-white text-[#64748B] font-semibold">OR</span>
              </div>
            </div>

            {/* Add New Patient */}
            <div>
              {!showAddPatient ? (
                <button
                  onClick={() => setShowAddPatient(true)}
                  className="w-full py-4 border-2 border-dashed border-gray-300 rounded-xl text-[#64748B] font-semibold hover:border-blue-500 hover:text-blue-600 hover:bg-blue-50 transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Add New Patient
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-lg font-bold text-[#0F172A]">Add New Patient</h4>
                    <button
                      onClick={() => setShowAddPatient(false)}
                      className="text-sm text-[#64748B] hover:text-[#0F172A] font-semibold"
                    >
                      Cancel
                    </button>
                  </div>

                  {/* Patient Name */}
                  <div>
                    <label className="block text-sm font-semibold text-[#0F172A] mb-2">
                      Patient Name *
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                      <input
                        type="text"
                        placeholder="Enter full name"
                        value={newPatient.name}
                        onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                        className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  {/* Patient ID (Optional) */}
                  <div>
                    <label className="block text-sm font-semibold text-[#0F172A] mb-2">
                      Patient ID <span className="text-[#64748B] font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <IdCard className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                      <input
                        type="text"
                        placeholder="Auto-generated if left blank"
                        value={newPatient.id}
                        onChange={(e) => setNewPatient({ ...newPatient, id: e.target.value })}
                        className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  {/* Phone Number */}
                  <div>
                    <label className="block text-sm font-semibold text-[#0F172A] mb-2">
                      Phone Number <span className="text-[#64748B] font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#64748B]" />
                      <input
                        type="tel"
                        placeholder="+1 (555) 123-4567"
                        value={newPatient.phone}
                        onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                        className="w-full pl-12 pr-4 py-3 border-2 border-gray-200 rounded-xl focus:border-blue-500 focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  {/* Add Button */}
                  <button
                    onClick={handleAddPatient}
                    className="w-full py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    Add Patient
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Manage All Patients Section */}
        <div>
          <div className="text-center mb-6">
            <button
              onClick={() => setShowPatientList(!showPatientList)}
              className="inline-flex items-center gap-2 px-6 py-3 bg-white border-2 border-gray-200 rounded-xl font-semibold text-[#0F172A] hover:border-blue-500 hover:bg-blue-50 transition-all duration-300 shadow-lg"
            >
              <Database className="w-5 h-5" />
              {showPatientList ? 'Hide Patient Database' : 'View & Manage All Patients'}
              <ChevronDown className={`w-4 h-4 transition-transform ${showPatientList ? 'rotate-180' : ''}`} />
            </button>
            <p className="text-sm text-[#64748B] mt-3">
              {patients.length} patient{patients.length !== 1 ? 's' : ''} in database
            </p>
          </div>

          {/* Patient List */}
          <AnimatePresence>
            {showPatientList && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-xl border-2 border-gray-100 p-6 lg:p-8"
              >
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-blue-500" />
                    Patient Database
                  </h3>
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200 }}
                    className="px-3 py-1.5 bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-700 rounded-full text-sm font-bold border-2 border-blue-300 shadow-sm"
                  >
                    {patients.length} Total
                  </motion.span>
                </div>

                {patients.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-12"
                  >
                    <Database className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-[#64748B] text-lg">No patients in database</p>
                    <p className="text-sm text-[#94A3B8] mt-2">Add patients using the form above</p>
                  </motion.div>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                    {patients.map((patient, index) => (
                      <motion.div
                        key={patient.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05, duration: 0.3 }}
                        whileHover={{ scale: 1.02, x: 4 }}
                        className="bg-gradient-to-br from-white to-blue-50/40 rounded-xl p-4 border-2 border-gray-200 hover:border-blue-400 hover:shadow-lg transition-all duration-300 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                              <motion.div
                                whileHover={{ rotate: 360 }}
                                transition={{ duration: 0.5 }}
                                className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center flex-shrink-0 shadow-md"
                              >
                                <User className="w-5 h-5 text-white" />
                              </motion.div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-[#0F172A]">{patient.name}</h4>
                                  <span className="px-2 py-0.5 bg-gradient-to-r from-blue-100 to-cyan-100 text-blue-700 rounded-md text-xs font-semibold border border-blue-300">
                                    {patient.id}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-[#64748B] mt-1">
                                  <Phone className="w-3.5 h-3.5" />
                                  {patient.phone}
                                </div>
                              </div>
                            </div>
                          </div>
                          <motion.button
                            whileHover={{ scale: 1.1 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => handleDeletePatient(patient.id)}
                            className="flex-shrink-0 p-2.5 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all duration-300 border-2 border-red-200 hover:border-red-300 shadow-sm hover:shadow-md"
                            title="Delete Patient"
                          >
                            <Trash2 className="w-4 h-4" />
                          </motion.button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 lg:p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-300 border-2 border-red-100">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-7 h-7 text-red-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-[#0F172A]">Delete Patient?</h3>
                <p className="text-sm text-[#64748B] mt-1">This action cannot be undone</p>
              </div>
            </div>

            <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4 mb-6">
              <p className="text-sm text-red-900">
                <strong>Warning:</strong> Deleting this patient will permanently remove them from the database. They will no longer be visible in doctor and nurse dashboards.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={cancelDeletePatient}
                className="flex-1 px-6 py-3 bg-gray-100 text-[#0F172A] rounded-xl font-semibold hover:bg-gray-200 transition-all duration-300 border-2 border-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeletePatient}
                className="flex-1 px-6 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-all duration-300 shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                Delete Patient
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}