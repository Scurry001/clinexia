import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FileText, Calendar, User, CheckCircle, Clock, TrendingUp, FileBarChart, Activity, ArrowLeft, Plus, X } from 'lucide-react';
import { type MedicalReport, type Patient } from '@/data/mockData';

export function ReportsPage() {
  const [reports, setReports] = useState<MedicalReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<MedicalReport | null>(null);
  const [filterStatus, setFilterStatus] = useState<'All' | 'Completed' | 'Pending'>('All');
  const [patients, setPatients] = useState<Patient[]>([]);

  // Create Report Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newReport, setNewReport] = useState({
    patientId: '',
    title: '',
    content: '',
    type: 'Clinical Summary' as any
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [rRes, pRes] = await Promise.all([
          fetch('/api/reports'),
          fetch('/api/patients')
        ]);
        const rData = await rRes.json();
        const pData = await pRes.json();

        setReports(rData.map((r: any) => ({
          ...r,
          generatedDate: new Date(r.generatedDate)
        })));
        setPatients(pData);
      } catch (error) {
        console.error("Failed to fetch reports:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const location = useLocation();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const pid = params.get('createForPatientId');
    if (pid) {
      setNewReport(prev => ({ ...prev, patientId: pid }));
      setShowCreateModal(true);
    }
  }, [location]);

  const totalReports = reports.length;
  const pendingReports = reports.filter(r => r.status === 'Pending').length;
  const uniquePatients = new Set(reports.map(r => r.patientId)).size;

  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const reportsThisWeek = reports.filter(r => r.generatedDate >= oneWeekAgo).length;

  const filteredReports = reports.filter(report => {
    if (filterStatus === 'All') return true;
    return report.status === filterStatus;
  });

  const handleViewReport = (report: MedicalReport) => {
    setSelectedReport(report);
  };

  const handleBackToList = () => {
    setSelectedReport(null);
  };

  const handleExaminePatient = (patientId: string) => {
    console.log('Examining patient:', patientId);
  };

  const handleCompleteReport = async (reportId: string) => {
    const report = reports.find(r => r.id === reportId);
    if (!report) return;

    const updatedReport = {
      ...report,
      status: 'Completed' as const,
    };

    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedReport)
      });

      if (response.ok) {
        setReports(prev => prev.map(r => r.id === reportId ? updatedReport : r));
        setSelectedReport(updatedReport);
      } else {
        alert("Failed to update report status on server.");
      }
    } catch (e) {
      console.error("Failed to update report:", e);
    }
  };

  const handleSaveReport = async () => {
    if (!newReport.patientId || !newReport.title || !newReport.content) {
      alert("Please fill in all required fields.");
      return;
    }

    try {
      const response = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newReport,
          status: 'Pending'
        })
      });

      if (response.ok) {
        const data = await response.json();
        setReports(prev => [{ ...data.report, generatedDate: new Date(data.report.generatedDate) }, ...prev]);
        setShowCreateModal(false);
        setNewReport({
          patientId: '',
          title: '',
          content: '',
          type: 'Clinical Summary'
        });
        alert("Report created successfully.");
      } else {
        alert("Failed to create report.");
      }
    } catch (e) {
      console.error("Error creating report:", e);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (selectedReport) {
    return (
      <ReportDetailView
        report={selectedReport}
        onBack={handleBackToList}
        onExamine={handleExaminePatient}
        onComplete={handleCompleteReport}
      />
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="animate-in slide-in-from-top-4 duration-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A] mb-2">
            Medical Reports
          </h1>
          <p className="text-[#64748B]">
            Access and manage all patient medical documentation
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
        >
          <Plus className="w-5 h-5" />
          Create New Report
        </button>
      </div>

      {/* Summary Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {/* Total Reports */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl lg:rounded-2xl p-6 border-2 border-blue-200 shadow-sm hover:shadow-lg transition-all duration-300 animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: '0ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="bg-white/80 p-3 rounded-xl">
              <FileText className="w-6 h-6 text-[#3B82F6]" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl lg:text-4xl font-bold text-[#0F172A]">{totalReports}</p>
            <p className="text-sm text-[#64748B]">Total Reports</p>
          </div>
        </div>

        {/* Reports This Week */}
        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl lg:rounded-2xl p-6 border-2 border-green-200 shadow-sm hover:shadow-lg transition-all duration-300 animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: '100ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="bg-white/80 p-3 rounded-xl">
              <TrendingUp className="w-6 h-6 text-[#22C55E]" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl lg:text-4xl font-bold text-[#0F172A]">{reportsThisWeek}</p>
            <p className="text-sm text-[#64748B]">Reports This Week</p>
          </div>
        </div>

        {/* Pending Reports */}
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl lg:rounded-2xl p-6 border-2 border-orange-200 shadow-sm hover:shadow-lg transition-all duration-300 animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: '200ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="bg-white/80 p-3 rounded-xl">
              <Clock className="w-6 h-6 text-orange-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl lg:text-4xl font-bold text-[#0F172A]">{pendingReports}</p>
            <p className="text-sm text-[#64748B]">Pending Reports</p>
          </div>
        </div>

        {/* Total Patients Covered */}
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl lg:rounded-2xl p-6 border-2 border-purple-200 shadow-sm hover:shadow-lg transition-all duration-300 animate-in fade-in slide-in-from-bottom-4" style={{ animationDelay: '300ms' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="bg-white/80 p-3 rounded-xl">
              <User className="w-6 h-6 text-purple-500" />
            </div>
          </div>
          <div className="space-y-1">
            <p className="text-3xl lg:text-4xl font-bold text-[#0F172A]">{uniquePatients}</p>
            <p className="text-sm text-[#64748B]">Patients Covered</p>
          </div>
        </div>
      </div>

      {/* Filter Buttons */}
      <div className="flex gap-3 flex-wrap animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '400ms' }}>
        <button
          onClick={() => setFilterStatus('All')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${filterStatus === 'All'
            ? 'bg-[#3B82F6] text-white shadow-md'
            : 'bg-white text-[#64748B] border border-gray-200 hover:border-[#3B82F6] hover:text-[#3B82F6]'
            }`}
        >
          All Reports
        </button>
        <button
          onClick={() => setFilterStatus('Completed')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${filterStatus === 'Completed'
            ? 'bg-[#22C55E] text-white shadow-md'
            : 'bg-white text-[#64748B] border border-gray-200 hover:border-[#22C55E] hover:text-[#22C55E]'
            }`}
        >
          Completed
        </button>
        <button
          onClick={() => setFilterStatus('Pending')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 ${filterStatus === 'Pending'
            ? 'bg-orange-500 text-white shadow-md'
            : 'bg-white text-[#64748B] border border-gray-200 hover:border-orange-500 hover:text-orange-500'
            }`}
        >
          Pending
        </button>
      </div>

      {/* Recent Reports List */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-[#0F172A]">Recent Reports</h2>

        <div className="space-y-4">
          {filteredReports.map((report, index) => (
            <div
              key={report.id}
              className="bg-white rounded-xl lg:rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:border-[#3B82F6]/30 transition-all duration-300 cursor-pointer animate-in fade-in slide-in-from-bottom-4"
              style={{ animationDelay: `${index * 50}ms` }}
              onClick={() => handleViewReport(report)}
            >
              {/* Report Header */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl ${report.status === 'Completed'
                    ? 'bg-green-100'
                    : 'bg-orange-100'
                    }`}>
                    <FileBarChart className={`w-6 h-6 ${report.status === 'Completed'
                      ? 'text-[#22C55E]'
                      : 'text-orange-500'
                      }`} />
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-lg font-semibold text-[#0F172A]">
                      {report.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#64748B]">
                      <div className="flex items-center gap-1.5">
                        <User className="w-4 h-4" />
                        <span className="font-medium text-[#0F172A]">{report.patientName}</span>
                        <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                          {report.patientId}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4" />
                        <span>{new Date(report.generatedDate).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap ${report.status === 'Completed'
                    ? 'bg-[#DCFCE7] text-[#22C55E]'
                    : 'bg-orange-50 text-orange-500'
                    }`}>
                    {report.status === 'Completed' ? (
                      <span className="flex items-center gap-1.5">
                        <CheckCircle className="w-4 h-4" />
                        Completed
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-4 h-4" />
                        Pending
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Report Meta Info */}
              <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-gray-100">
                <div className="flex items-center gap-2 text-sm">
                  <Activity className="w-4 h-4 text-[#64748B]" />
                  <span className="text-[#64748B]">Type:</span>
                  <span className="font-medium text-[#0F172A]">{report.reportType}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <User className="w-4 h-4 text-[#64748B]" />
                  <span className="text-[#64748B]">Doctor:</span>
                  <span className="font-medium text-[#0F172A]">{report.assignedDoctor}</span>
                </div>
              </div>
            </div>
          ))}

          {filteredReports.length === 0 && (
            <div className="bg-white rounded-xl lg:rounded-2xl p-12 text-center border border-gray-200">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-[#64748B]">No {filterStatus.toLowerCase()} reports found</p>
            </div>
          )}
        </div>
      </div>

      {/* Create Report Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                  <FileText className="text-blue-600 w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-[#0F172A]">Generate New Report</h3>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-6 h-6 text-[#64748B]" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-sm font-bold text-[#64748B]">Patient *</label>
                  <select
                    className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-blue-400 bg-white"
                    value={newReport.patientId}
                    onChange={e => setNewReport({ ...newReport, patientId: e.target.value })}
                  >
                    <option value="">Select Patient</option>
                    {patients.map(p => <option key={p.id} value={p.id}>{p.name} ({p.id})</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-bold text-[#64748B]">Report Type</label>
                  <select
                    className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-blue-400 bg-white"
                    value={newReport.type}
                    onChange={e => setNewReport({ ...newReport, type: e.target.value as any })}
                  >
                    <option value="Clinical Summary">Clinical Summary</option>
                    <option value="Lab Results Analysis">Lab Results Analysis</option>
                    <option value="Discharge Summary">Discharge Summary</option>
                    <option value="Progress Note">Progress Note</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-bold text-[#64748B]">Report Title *</label>
                <input
                  className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-blue-400"
                  placeholder="e.g. Weekly Neurological Assessment"
                  value={newReport.title}
                  onChange={e => setNewReport({ ...newReport, title: e.target.value })}
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-bold text-[#64748B]">Content *</label>
                <textarea
                  className="w-full px-4 py-2 border-2 border-gray-100 rounded-xl outline-none focus:border-blue-400 h-48 resize-none"
                  placeholder="Detailed findings and recommendations..."
                  value={newReport.content}
                  onChange={e => setNewReport({ ...newReport, content: e.target.value })}
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-3">
              <button
                onClick={() => setShowCreateModal(false)}
                className="flex-1 py-3 border-2 border-gray-100 rounded-xl font-bold text-[#64748B] hover:bg-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveReport}
                className="flex-1 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg hover:bg-blue-700 transition-colors"
              >
                Create Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ReportDetailView({
  report,
  onBack,
  onExamine,
  onComplete
}: {
  report: MedicalReport;
  onBack: () => void;
  onExamine: (patientId: string) => void;
  onComplete: (reportId: string) => void;
}) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Back Button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-[#3B82F6] hover:text-[#2563EB] transition-colors duration-200 group"
      >
        <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform duration-200" />
        <span className="font-medium">Back to Reports</span>
      </button>

      {/* Report Header */}
      <div className="bg-white rounded-xl lg:rounded-2xl p-6 lg:p-8 shadow-sm border border-gray-100 animate-in slide-in-from-top-4 duration-500">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-6">
          <div className="space-y-3">
            <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A]">
              {report.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#3B82F6]" />
                <span className="font-semibold text-[#0F172A] text-base">{report.patientName}</span>
                <span className="bg-gray-100 px-3 py-1 rounded-full text-xs font-medium">
                  {report.patientId}
                </span>
              </div>

              <div className="flex items-center gap-2 text-[#64748B]">
                <Calendar className="w-4 h-4" />
                <span>Generated: {new Date(report.generatedDate).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm">
              <span className="text-[#64748B]">Report Type:</span>
              <span className="bg-blue-50 text-[#3B82F6] px-3 py-1 rounded-full font-medium">
                {report.reportType}
              </span>
              <span className="text-[#64748B]">•</span>
              <span className="text-[#64748B]">Assigned to:</span>
              <span className="font-medium text-[#0F172A]">{report.assignedDoctor}</span>
            </div>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3">
            <span className={`px-5 py-2 rounded-full text-sm font-semibold ${report.status === 'Completed'
              ? 'bg-[#DCFCE7] text-[#22C55E]'
              : 'bg-orange-50 text-orange-500'
              }`}>
              {report.status === 'Completed' ? (
                <span className="flex items-center gap-2">
                  <CheckCircle className="w-4 h-4" />
                  Completed
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Pending Review
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Vital Summary */}
        {report.content.vitalSummary && (
          <div className="bg-white rounded-xl lg:rounded-2xl p-6 shadow-sm border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-blue-100 p-2 rounded-lg">
                <Activity className="w-5 h-5 text-[#3B82F6]" />
              </div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Vital Summary</h3>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              {report.content.vitalSummary}
            </p>
          </div>
        )}

        {/* Critical Observations */}
        {report.content.criticalObservations && (
          <div className="bg-white rounded-xl lg:rounded-2xl p-6 shadow-sm border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${report.content.criticalObservations.toLowerCase().includes('no critical')
                ? 'bg-green-100'
                : 'bg-red-100'
                }`}>
                <FileBarChart className={`w-5 h-5 ${report.content.criticalObservations.toLowerCase().includes('no critical')
                  ? 'text-[#22C55E]'
                  : 'text-red-500'
                  }`} />
              </div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Critical Observations</h3>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              {report.content.criticalObservations}
            </p>
          </div>
        )}

        {/* Recovery Indicators */}
        {report.content.recoveryIndicators && (
          <div className="bg-white rounded-xl lg:rounded-2xl p-6 shadow-sm border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-green-100 p-2 rounded-lg">
                <TrendingUp className="w-5 h-5 text-[#22C55E]" />
              </div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Recovery Indicators</h3>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              {report.content.recoveryIndicators}
            </p>
          </div>
        )}

        {/* Recommendations */}
        {report.content.recommendations && (
          <div className="bg-white rounded-xl lg:rounded-2xl p-6 shadow-sm border border-gray-100 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '400ms' }}>
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-purple-100 p-2 rounded-lg">
                <CheckCircle className="w-5 h-5 text-purple-500" />
              </div>
              <h3 className="text-lg font-semibold text-[#0F172A]">Recommendations</h3>
            </div>
            <p className="text-[#64748B] leading-relaxed">
              {report.content.recommendations}
            </p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500" style={{ animationDelay: '500ms' }}>
        {report.status === 'Pending' ? (
          <button
            onClick={() => onComplete(report.id)}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium bg-[#22C55E] text-white hover:bg-[#16A34A] shadow-md hover:shadow-lg transition-all duration-300"
          >
            <CheckCircle className="w-5 h-5" />
            Mark as Completed
          </button>
        ) : (
          <button
            onClick={() => onExamine(report.patientId)}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium bg-[#3B82F6] text-white hover:bg-[#2563EB] shadow-md hover:shadow-lg transition-all duration-300"
          >
            <User className="w-5 h-5" />
            Examine Patient
          </button>
        )}

        <button
          onClick={() => onExamine(report.patientId)}
          className="flex-1 flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium border-2 border-[#3B82F6] text-[#3B82F6] hover:bg-[#3B82F6] hover:text-white transition-all duration-300"
        >
          <FileText className="w-5 h-5" />
          View Patient Profile
        </button>
      </div>

      {report.status === 'Pending' && (
        <div className="bg-orange-50 border-2 border-orange-200 rounded-xl p-4 animate-in fade-in duration-500">
          <p className="text-sm text-orange-700">
            <strong>Note:</strong> This report is pending completion. Patient examination will be available once the report is marked as completed.
          </p>
        </div>
      )}
    </div>
  );
}
