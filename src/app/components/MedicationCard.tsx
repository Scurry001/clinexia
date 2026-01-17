import { useState } from 'react';
import { Pill, Clock, CheckCircle2, Circle, Calendar, AlertCircle, User } from 'lucide-react';
import type { Medication, MedicationAdministration, TimeSlot } from '@/data/mockData';

interface MedicationCardProps {
  medication: Medication;
  administrations: MedicationAdministration[];
  onMarkAsGiven: (adminId: string, timeSlot: TimeSlot, notes?: string) => void;
  nurseView?: boolean;
}

const TIME_SLOT_ICONS: Record<TimeSlot, string> = {
  Morning: '🌅',
  Afternoon: '☀️',
  Evening: '🌆',
  Night: '🌙',
};

const TIME_SLOT_COLORS: Record<TimeSlot, string> = {
  Morning: 'from-amber-400 to-orange-500',
  Afternoon: 'from-yellow-400 to-amber-500',
  Evening: 'from-orange-500 to-pink-500',
  Night: 'from-indigo-500 to-purple-600',
};

export function MedicationCard({ medication, administrations, onMarkAsGiven, nurseView = false }: MedicationCardProps) {
  const [expandedSlot, setExpandedSlot] = useState<TimeSlot | null>(null);
  const [noteText, setNoteText] = useState('');

  const getTimeSlotAdministration = (timeSlot: TimeSlot): MedicationAdministration | undefined => {
    return administrations.find(
      (admin) => admin.medicationId === medication.id && admin.timeSlot === timeSlot
    );
  };

  const handleMarkAsGiven = (timeSlot: TimeSlot) => {
    const admin = getTimeSlotAdministration(timeSlot);
    if (admin && admin.status === 'Pending') {
      onMarkAsGiven(admin.id, timeSlot, noteText || undefined);
      setNoteText('');
      setExpandedSlot(null);
    }
  };

  const daysRemaining = Math.ceil((medication.endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));

  return (
    <div className="bg-white rounded-xl border-2 border-gray-100 hover:border-[#A855F7]/30 hover:shadow-lg transition-all duration-300 overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#A855F7]/10 via-[#14B8A6]/10 to-[#A855F7]/10 p-4 border-b-2 border-gray-100">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-start gap-3 flex-1">
            <div className="w-12 h-12 bg-gradient-to-br from-[#A855F7] to-[#14B8A6] rounded-xl flex items-center justify-center shadow-lg flex-shrink-0">
              <Pill className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-[#0F172A] mb-1">{medication.medicineName}</h3>
              <p className="text-sm text-[#64748B] mb-1">{medication.dosage}</p>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-medium px-2 py-1 rounded-full bg-[#14B8A6]/20 text-[#14B8A6] border border-[#14B8A6]/30">
                  {medication.frequency}
                </span>
                <span className="text-xs font-medium px-2 py-1 rounded-full bg-purple-100 text-[#A855F7] border border-purple-200">
                  {daysRemaining} days remaining
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Prescription Info */}
        <div className="bg-white/60 rounded-lg p-3 space-y-2">
          <div className="flex items-center gap-2 text-xs">
            <User className="w-3 h-3 text-[#64748B]" />
            <span className="text-[#64748B]">Prescribed by:</span>
            <span className="font-semibold text-[#0F172A]">{medication.prescribedBy}</span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Calendar className="w-3 h-3 text-[#64748B]" />
            <span className="text-[#64748B]">Duration:</span>
            <span className="font-semibold text-[#0F172A]">
              {medication.duration} days ({medication.startDate.toLocaleDateString()} - {medication.endDate.toLocaleDateString()})
            </span>
          </div>
          {medication.notes && (
            <div className="flex items-start gap-2 text-xs">
              <AlertCircle className="w-3 h-3 text-[#A855F7] flex-shrink-0 mt-0.5" />
              <span className="text-[#64748B]">Note:</span>
              <span className="font-medium text-[#A855F7]">{medication.notes}</span>
            </div>
          )}
        </div>
      </div>

      {/* Time Slots */}
      <div className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-4 h-4 text-[#64748B]" />
          <h4 className="text-sm font-semibold text-[#0F172A]">Administration Schedule</h4>
        </div>
        
        <div className="space-y-2">
          {medication.timeSlots.map((timeSlot) => {
            const admin = getTimeSlotAdministration(timeSlot);
            const isGiven = admin?.status === 'Given';
            const isPending = admin?.status === 'Pending';
            const isMissed = admin?.status === 'Missed';
            const isExpanded = expandedSlot === timeSlot;

            return (
              <div key={timeSlot} className="space-y-2">
                <div
                  className={`rounded-xl border-2 transition-all duration-300 ${
                    isGiven
                      ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300'
                      : isMissed
                      ? 'bg-gradient-to-r from-red-50 to-orange-50 border-red-300'
                      : 'bg-gradient-to-r from-purple-50 to-teal-50 border-purple-200 hover:border-[#A855F7] hover:shadow-md'
                  }`}
                >
                  <div className="p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 flex-1">
                        <div className={`w-10 h-10 bg-gradient-to-br ${TIME_SLOT_COLORS[timeSlot]} rounded-lg flex items-center justify-center text-xl shadow-md`}>
                          {TIME_SLOT_ICONS[timeSlot]}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-[#0F172A] mb-0.5">{timeSlot}</p>
                          <p className="text-xs text-[#64748B]">{medication.dosage}</p>
                        </div>
                      </div>

                      {/* Status */}
                      <div className="flex items-center gap-2">
                        {isGiven ? (
                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <p className="text-xs font-semibold text-green-700 flex items-center gap-1">
                                <CheckCircle2 className="w-4 h-4" />
                                Given
                              </p>
                              {admin.administeredAt && (
                                <p className="text-[10px] text-green-600">
                                  {admin.administeredAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                              )}
                              {admin.administeredBy && (
                                <p className="text-[10px] text-green-600">by {admin.administeredBy}</p>
                              )}
                            </div>
                          </div>
                        ) : isMissed ? (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-red-600 flex items-center gap-1">
                              <AlertCircle className="w-4 h-4" />
                              Missed
                            </span>
                          </div>
                        ) : nurseView ? (
                          <button
                            onClick={() => setExpandedSlot(isExpanded ? null : timeSlot)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-300 shadow-md hover:shadow-lg ${
                              isExpanded
                                ? 'bg-[#A855F7] text-white'
                                : 'bg-white text-[#A855F7] border-2 border-[#A855F7] hover:bg-[#A855F7] hover:text-white'
                            }`}
                          >
                            <Circle className="w-4 h-4" />
                            {isExpanded ? 'Cancel' : 'Mark as Given'}
                          </button>
                        ) : (
                          <span className="text-xs font-semibold text-orange-600 flex items-center gap-1 bg-orange-100 px-3 py-1.5 rounded-full border border-orange-300">
                            <Clock className="w-3 h-3" />
                            Pending
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Show administration notes if given */}
                    {isGiven && admin?.notes && (
                      <div className="mt-3 pt-3 border-t border-green-200">
                        <div className="bg-white/80 rounded-lg p-2">
                          <p className="text-xs text-green-700">
                            <span className="font-semibold">Note:</span> {admin.notes}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Expanded form to mark as given */}
                {isExpanded && nurseView && isPending && (
                  <div className="bg-gradient-to-br from-purple-50 to-teal-50 rounded-xl p-4 border-2 border-[#A855F7] animate-in slide-in-from-top-2 duration-300 shadow-lg">
                    <h5 className="text-sm font-semibold text-[#0F172A] mb-3 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#14B8A6]" />
                      Confirm Administration
                    </h5>
                    
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-medium text-[#64748B] mb-1 block">
                          Add Note (Optional)
                        </label>
                        <textarea
                          value={noteText}
                          onChange={(e) => setNoteText(e.target.value)}
                          placeholder="e.g., Patient stable after dose, no adverse reactions..."
                          className="w-full px-3 py-2 border-2 border-gray-200 rounded-lg text-sm focus:outline-none focus:border-[#A855F7] transition-colors duration-200 resize-none"
                          rows={2}
                        />
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleMarkAsGiven(timeSlot)}
                          className="flex-1 bg-gradient-to-r from-[#14B8A6] to-[#10b981] hover:from-[#0d9488] hover:to-[#059669] text-white font-semibold py-2.5 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Confirm & Mark as Given
                        </button>
                        <button
                          onClick={() => {
                            setExpandedSlot(null);
                            setNoteText('');
                          }}
                          className="px-4 py-2.5 bg-white hover:bg-gray-50 text-gray-600 font-semibold rounded-lg border-2 border-gray-300 transition-all duration-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
