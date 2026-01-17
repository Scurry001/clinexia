import pandas as pd
import os
import io

# Setup paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CSV_PATH = os.path.join(BASE_DIR, "src", "data", "final.csv")
MOCK_DATA_PATH = os.path.join(BASE_DIR, "src", "data", "mockData.ts")

def generate_mock_data():
    try:
        if not os.path.exists(CSV_PATH):
            print(f"Error: {CSV_PATH} not found.")
            return

        # Attempt to read CSV with handling for encoding
        try:
            df = pd.read_csv(CSV_PATH, encoding='utf-8')
        except UnicodeDecodeError:
             df = pd.read_csv(CSV_PATH, encoding='cp1252')

        # Get unique patients
        unique_patients = df['Patient_Name'].unique()

        # ... (previous code setup) ...
        
        # Limit to first 200 rows per patient to avoid TS file becoming too huge (10MB+) if CSV is massive
        # 200 seconds is enough for a demo loop
        
        patients_ts = "export const mockPatients: Patient[] = [\n"
        daily_vitals_ts = "export const mockDailyVitals: Record<string, any> = {\n"
        raw_data_ts = "const rawVitalsData: Record<string, any[]> = {\n"
        
        for i, patient_name in enumerate(unique_patients):
            patient_df = df[df['Patient_Name'] == patient_name]
            last_record = patient_df.iloc[-1]
            p_id = f"P{str(i+1).zfill(3)}"
            
            # Patient Info
            # Force specific distribution for first 5 patients as requested
            # 2 Critical, 2 Stable, 1 Recovering
            if i == 0: status = 'Critical'
            elif i == 1: status = 'Critical'
            elif i == 2: status = 'Stable'
            elif i == 3: status = 'Stable'
            elif i == 4: status = 'Recovering'
            else:
                # Default fallback for others
                status = last_record.get('Target_Health_Status', 'Stable')
                if status == 'Unhealthy': status = 'Critical'
                elif status not in ['Stable', 'Critical', 'Recovering']: status = 'Stable'
            room = last_record.get('Room_No', 'Unknown')
            
            patients_ts += f"""  {{
    id: '{p_id}',
    name: '{patient_name}',
    age: {30 + i * 5},
    gender: 'Female',
    condition: 'Monitoring (Room {room})',
    status: '{status}',
    assignedDoctor: 'Dr. Smith',
    assignedNurse: 'Nurse Joy',
    height: 165,
    weight: 65,
  }},\n"""

            # Vitals Snapshot
            temp_col = [c for c in patient_df.columns if 'Temperature' in c][0]
            def get_vital(row):
                return f"{{ heartRate: {row.get('Heart_Rate (bpm)', 70)}, spo2: 98, temperature: {row.get(temp_col, 37)} }}"

            daily_vitals_ts += f"  {p_id}: {{\n"
            daily_vitals_ts += f"    morning: {get_vital(patient_df.iloc[0])},\n"
            daily_vitals_ts += f"    afternoon: {get_vital(patient_df.iloc[len(patient_df)//2])},\n"
            daily_vitals_ts += f"    evening: {get_vital(last_record)},\n"
            daily_vitals_ts += "  },\n"
            
            # Raw Data for Graphs (Take up to 300 points)
            raw_data_ts += f"  '{p_id}': [\n"
            subset = patient_df.head(300)
            for _, row in subset.iterrows():
                # Mock SpO2 since it's missing
                raw_data_ts += f"    {{ heartRate: {row.get('Heart_Rate (bpm)', 70)}, spo2: {96 + (i%3)}, temperature: {row.get(temp_col, 37)} }},\n"
            raw_data_ts += "  ],\n"

        patients_ts += "];\n"
        daily_vitals_ts += "};\n"
        raw_data_ts += "};\n"

        # Static TS parts
        header = """export type Patient = {
  id: string;
  name: string;
  age: number;
  gender: string;
  condition: string;
  status: 'Stable' | 'Critical' | 'Recovering';
  assignedDoctor: string;
  assignedNurse: string;
  height: number;
  weight: number;
};

export type Medication = {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  patientId: string;
};

export type TimeSlot = 'Morning' | 'Afternoon' | 'Evening';

export type MedicalReport = {
  id: string;
  patientId: string;
  patientName: string;
  title: string;
  generatedDate: Date;
  status: 'Completed' | 'Pending';
  reportType: string;
  assignedDoctor: string;
  content: {
    vitalSummary?: string;
    criticalObservations?: string;
    recoveryIndicators?: string;
    recommendations?: string;
  };
};

export type MedicationAdministration = {
  id: string;
  medicationId: string;
  patientId: string;
  status: 'Pending' | 'Given' | 'Missed';
  scheduledDate: Date;
  administeredBy?: string;
  administeredAt?: Date;
  notes?: string;
};
"""



        static_data = """
export const mockNurses = [
  { id: 'N001', name: 'Nurse Joy', status: 'Available', assignedPatients: ['P001', 'P002'] },
  { id: 'N002', name: 'Nurse Sarah', status: 'Assigned', assignedPatients: ['P003', 'P004'] },
  { id: 'N003', name: 'Nurse Mike', status: 'Busy', assignedPatients: ['P005', 'P006'] },
];

export const mockAlerts = [
  {
    id: 'A001',
    patientName: 'Neha Malhotra',
    type: 'Critical',
    message: 'High heart rate detected (102 bpm)',
    timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
  },
  {
    id: 'A002',
    patientName: 'Ananya Gupta',
    type: 'Warning',
    message: 'SpO2 slightly low (95%)',
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    id: 'A003',
    patientName: 'Aarav Sharma',
    type: 'Critical',
    message: 'Temperature spike detected (39.5°C)',
    timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
  },
];

export const mockNotifications = [
  {
    id: 'n1',
    type: 'alert',
    title: 'High Heart Rate',
    message: 'Patient Neha Malhotra reported heart rate of 104 bpm.',
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
    read: false,
  },
  {
    id: 'n2',
    type: 'update',
    title: 'Lab Results available',
    message: 'Blood work results for P002 are ready for review.',
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    read: true,
  },
];


export const mockMedicalReports: MedicalReport[] = [
  {
    id: 'R001',
    patientId: 'P001',
    patientName: 'Neha Malhotra',
    title: 'Cardiac Function Review',
    generatedDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
    status: 'Completed',
    reportType: 'Cardiology',
    assignedDoctor: 'Dr. Sarah Johnson',
    content: {
      vitalSummary: 'Patient shows signs of elevated heart rate during morning sessions.',
      criticalObservations: 'Arrhythmia detected in early morning. SpO2 stable.',
      recoveryIndicators: 'Responding well to beta-blockers.',
      recommendations: 'Continue monitoring and increase dosage if HR exceeds 110.',
    },
  },
  {
    id: 'R002',
    patientId: 'P002',
    patientName: 'Ananya Gupta',
    title: 'Post-Op Recovery Status',
    generatedDate: new Date(Date.now() - 1000 * 60 * 60 * 5),
    status: 'Pending',
    reportType: 'General',
    assignedDoctor: 'Dr. Sarah Johnson',
    content: {
      vitalSummary: 'Stable vitals post-operation.',
    },
  },
];

export const mockMedications: Medication[] = [
  { id: 'M001', name: 'Amoxicillin', dosage: '500mg', frequency: '3 times daily', patientId: 'P001' },
];

export const mockMedicationAdministration: MedicationAdministration[] = [
  {
    id: 'ADM001',
    medicationId: 'M001',
    patientId: 'P001',
    status: 'Pending',
    scheduledDate: new Date(),
  },
];
"""

        graph_logic = """
export const generateLiveVitalsHistory = (patientId: string) => {
  const data = rawVitalsData[patientId];
  if (!data || data.length === 0) {
      // Fallback if no data
      const history = [];
      const now = Date.now();
      for (let i = 20; i >= 0; i--) {
        history.push({
          timestamp: now - i * 3000,
          heartRate: 70 + Math.random() * 10,
          spo2: 97 + Math.random() * 2,
          temperature: 36.5 + Math.random() * 0.5,
        });
      }
      return history;
  }

  // Cycle through real data based on time
  const history = [];
  const now = Date.now();
  const totalPoints = data.length;
  // Change point every 3 seconds to match graph update rate
  const globalIndex = Math.floor(Date.now() / 3000); 
  
  for (let i = 19; i >= 0; i--) {
    const idx = (globalIndex - i) % totalPoints;
    const safeIdx = idx < 0 ? idx + totalPoints : idx;
    const point = data[safeIdx];
    history.push({
      timestamp: now - i * 3000,
      heartRate: point.heartRate,
      spo2: point.spo2,
      temperature: point.temperature,
    });
  }
  return history;
};

export const getVitalStatus = (type: string, value: number) => {
  if (type === 'heartRate') return value > 100 || value < 60 ? 'Critical' : 'Normal';
  if (type === 'spo2') return value < 95 ? 'Critical' : 'Normal';
  if (type === 'temperature') return value > 37.5 || value < 36 ? 'Critical' : 'Normal';
  return 'Normal';
};
"""
        
        # Combine
        full_content = header + "\n" + patients_ts + "\n" + static_data + "\n" + raw_data_ts + "\n" + graph_logic + "\n" + daily_vitals_ts
        
        with open(MOCK_DATA_PATH, "w", encoding='utf-8') as f:
            f.write(full_content)
            
        print(f"Successfully updated {MOCK_DATA_PATH} with live data from {CSV_PATH}")

    except Exception as e:
        print(f"Error generating data: {e}")


if __name__ == "__main__":
    generate_mock_data()
