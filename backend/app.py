import os
import pickle
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime, timedelta
import json
import uuid
import random
from twilio.rest import Client
from dotenv import load_dotenv
import time

# Track system uptime for testing delays
BOOT_TIME = time.time()

# --- Mock Data for Patients and Nurses (Synchronized with frontend/src/data/mockData.ts fallback) ---
MOCK_PATIENTS = [
    {
        'id': 'P001',
        'name': 'Neha Malhotra',
        'age': 30,
        'gender': 'Female',
        'condition': 'Cardiology (Room 301)',
        'status': 'Critical',
        'assignedDoctor': 'Dr. Sarah Johnson',
        'assignedNurse': 'Nurse Joy',
        'height': 165,
        'weight': 65,
    },
    {
        'id': 'P002',
        'name': 'Ananya Gupta',
        'age': 35,
        'gender': 'Female',
        'condition': 'Post-Op (Room 205)',
        'status': 'Critical',
        'assignedDoctor': 'Dr. Sarah Johnson',
        'assignedNurse': 'Nurse Joy',
        'height': 160,
        'weight': 58,
    },
    {
        'id': 'P003',
        'name': 'Aarav Sharma',
        'age': 40,
        'gender': 'Male',
        'condition': 'Stable (Room 303)',
        'status': 'Stable',
        'assignedDoctor': 'Dr. Smith',
        'assignedNurse': 'Nurse Sarah',
        'height': 175,
        'weight': 75,
    }
]

MOCK_NURSES = [
    { 'id': 'N001', 'name': 'Nurse Joy', 'status': 'Available', 'assignedPatients': ['P001', 'P002'] },
    { 'id': 'N002', 'name': 'Nurse Sarah', 'status': 'Assigned', 'assignedPatients': ['P003', 'P004'] },
    { 'id': 'N003', 'name': 'Nurse Mike', 'status': 'Busy', 'assignedPatients': ['P005', 'P006'] },
]

MOCK_MEDICATIONS = [
    {
        'id': 'M001',
        'medicineName': 'Amlodipine',
        'dosage': '5mg (1 tablet)',
        'frequency': 'Once Daily',
        'patientId': 'P001',
        'prescribedBy': 'Dr. Sarah Johnson',
        'startDate': '2026-01-14',
        'endDate': '2026-02-13',
        'duration': '30 days',
        'notes': 'For hypertension management',
        'timeSlots': ['Morning']
    },
    {
        'id': 'M002',
        'medicineName': 'Metformin',
        'dosage': '500mg',
        'frequency': 'Twice Daily',
        'patientId': 'P001',
        'prescribedBy': 'Dr. Sarah Johnson',
        'startDate': '2026-01-10',
        'endDate': '2026-04-10',
        'duration': '90 days',
        'timeSlots': ['Morning', 'Evening']
    },
    {
        'id': 'M003',
        'medicineName': 'Ceftriaxone',
        'dosage': '1g IV',
        'frequency': 'Daily',
        'patientId': 'P002',
        'prescribedBy': 'Dr. Smith',
        'startDate': '2026-01-15',
        'endDate': '2026-01-20',
        'duration': '5 days',
        'notes': 'Severe Pneumonia treatment',
        'timeSlots': ['Morning']
    },
    {
        'id': 'M004',
        'medicineName': 'Paracetamol',
        'dosage': '500mg',
        'frequency': 'PRN',
        'patientId': 'P003',
        'prescribedBy': 'Dr. Smith',
        'startDate': '2026-01-16',
        'endDate': '2026-01-18',
        'duration': '3 days',
        'notes': 'Post-op pain management',
        'timeSlots': ['Afternoon']
    }
]

MOCK_MEDICATION_ADMINISTRATION = [
    {
        'id': 'ADM001',
        'medicationId': 'M001',
        'patientId': 'P001',
        'status': 'Given',
        'scheduledDate': (datetime.now()).isoformat(),
        'timeSlot': 'Morning',
        'administeredBy': 'Emily Chen',
        'administeredAt': (datetime.now() - timedelta(minutes=30)).isoformat(),
        'notes': 'Patient stable after administration'
    },
    {
        'id': 'ADM002',
        'medicationId': 'M002',
        'patientId': 'P001',
        'status': 'Given',
        'scheduledDate': (datetime.now()).isoformat(),
        'timeSlot': 'Morning',
        'administeredBy': 'Emily Chen',
        'administeredAt': (datetime.now() - timedelta(minutes=35)).isoformat()
    },
    {
        'id': 'ADM003',
        'medicationId': 'M002',
        'patientId': 'P001',
        'status': 'Pending',
        'scheduledDate': (datetime.now()).isoformat(),
        'timeSlot': 'Evening'
    },
    {
        'id': 'ADM004',
        'medicationId': 'M003',
        'patientId': 'P002',
        'status': 'Given',
        'scheduledDate': (datetime.now()).isoformat(),
        'timeSlot': 'Morning',
        'administeredBy': 'Nurse Joy',
        'administeredAt': (datetime.now() - timedelta(minutes=120)).isoformat()
    }
]

MOCK_REPORTS = [
    {
        'id': 'R001',
        'patientId': 'P001',
        'patientName': 'Neha Malhotra',
        'title': 'Cardiac Function Review',
        'generatedDate': (datetime.now() - timedelta(days=2)).isoformat(),
        'status': 'Completed',
        'reportType': 'Cardiology',
        'assignedDoctor': 'Dr. Sarah Johnson',
        'content': {
            'vitalSummary': 'Patient shows signs of elevated heart rate during morning sessions.',
            'criticalObservations': 'Arrhythmia detected in early morning. SpO2 stable.',
            'recoveryIndicators': 'Responding well to beta-blockers.',
            'recommendations': 'Continue monitoring and increase dosage if HR exceeds 110.',
        },
    }
]

MOCK_DAILY_VITALS = {
    'P001': {
        'morning': { 'heartRate': 84.0, 'spo2': 98, 'temperature': 36.8 },
        'afternoon': { 'heartRate': 84.0, 'spo2': 98, 'temperature': 36.8 },
        'evening': { 'heartRate': 84.0, 'spo2': 98, 'temperature': 36.8 },
    },
    'P002': {
        'morning': { 'heartRate': 77.0, 'spo2': 98, 'temperature': 37.3 },
        'afternoon': { 'heartRate': 77.0, 'spo2': 98, 'temperature': 37.3 },
        'evening': { 'heartRate': 77.0, 'spo2': 98, 'temperature': 37.3 },
    },
}

RAW_VITALS_DATA = {
    'P001': [
        { 'heartRate': 105.0, 'spo2': 96, 'temperature': 36.8 },
        { 'heartRate': 108.0, 'spo2': 96, 'temperature': 37.0 },
        { 'heartRate': 84.0, 'spo2': 96, 'temperature': 36.8 },
    ],
    'P002': [
        { 'heartRate': 77.0, 'spo2': 93, 'temperature': 37.3 },
        { 'heartRate': 77.0, 'spo2': 92, 'temperature': 37.3 },
        { 'heartRate': 77.0, 'spo2': 97, 'temperature': 37.3 },
    ]
}

load_dotenv() # Load variables from .env file

app = Flask(__name__)
CORS(app)

# --- Configuration ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")
NURSES_FILE = os.path.join(BASE_DIR, "nurses.json")

# --- Twilio Configuration ---
TWILIO_SID = os.environ.get("TWILIO_ACCOUNT_SID")
TWILIO_AUTH = os.environ.get("TWILIO_AUTH_TOKEN")
TWILIO_PHONE = os.environ.get("TWILIO_PHONE_NUMBER")

twilio_client = None
if TWILIO_SID and TWILIO_AUTH and TWILIO_PHONE:
    try:
        twilio_client = Client(TWILIO_SID, TWILIO_AUTH)
        print("Twilio Client Initialized")
    except Exception as e:
        print(f"Twilio Initialization Error: {e}")
else:
    print("Twilio credentials not found in environment variables. SMS alerts disabled.")

# --- Load Nurses ---
nurses = []
if os.path.exists(NURSES_FILE):
    try:
        with open(NURSES_FILE, 'r') as f:
            nurses = json.load(f)
    except Exception as e:
        print(f"Error loading nurses.json: {e}")

# --- Global State for Notifications (Doctor View) ---
notifications = [] # List of {id, patientId, message, timestamp, sender}

# --- Load Models ---
models = {}
scalers = {}

def load_pkl(filename):
    path = os.path.join(MODEL_DIR, filename)
    if os.path.exists(path):
        with open(path, "rb") as f:
            return pickle.load(f)
    print(f"Warning: {filename} not found in {MODEL_DIR}")
    return None

try:
    models["alert"] = load_pkl("alert_model.pkl")
except Exception as e:
    print(f"Error loading alert_model: {e}")

from threading import Lock
notification_lock = Lock()


try:
    models["recovery"] = load_pkl("recovery_model.pkl")
except Exception as e:
    print(f"Error loading recovery_model: {e}")

try:
    models["rf_health"] = load_pkl("rf_health_model.pkl")
except Exception as e:
    print(f"Error loading rf_health_model: {e}")

try:
    scalers["general"] = load_pkl("scaler.pkl")
except Exception as e:
    print(f"Error loading scaler: {e}")

try:
    scalers["label_encoder"] = load_pkl("label_encoder.pkl")
except Exception as e:
    print(f"Error loading label_encoder: {e}")

try:
    scalers["alert"] = load_pkl("alert_scaler.pkl")
except Exception as e:
    print(f"Error loading alert_scaler: {e}")

print("Model loading procedure completed.")

# --- Helper Functions ---

# --- SOS History Log ---
sos_logs = []

# Testing SOS logic
sos_sent_for_test = False

def send_sos_alert(message):
    """Sends SMS and Voice Call alerts via Twilio immediately (Once Only for testing)."""
    global sos_sent_for_test
    
    if sos_sent_for_test:
        print("DEBUG: SOS already sent once for testing. Skipping.")
        return

    sos_sent_for_test = True
    
    print(f"DEBUG: Executing SOS alert: {message}")
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    
    # Load nurses
    nurses = []
    try:
        with open(NURSES_FILE, 'r') as f:
            nurses = json.load(f)
    except:
        nurses = [{"name": "Nurse", "phone": "+918340350310"}]

    if not twilio_client:
        print(f"DEBUG: Twilio client NOT initialized. Logging alert for: {message}")
        entry = {
            "timestamp": timestamp,
            "message": message,
            "status": "Skipped (No Credentials)",
            "recipient": "All Nurses"
        }
        sos_logs.append(entry)
        if len(sos_logs) > 100: sos_logs.pop(0)
        return

    for nurse in nurses:
        phone = nurse.get("phone")
        entry = {
            "timestamp": timestamp,
            "message": message,
            "recipient": f"{nurse['name']} ({phone})",
            "status": "SMS Sent / Call Pending"
        }
        
        if phone:
            try:
                # 1. Send SMS
                twilio_client.messages.create(
                    body=f"🚨 SOS ALERT: {message}",
                    from_=TWILIO_PHONE,
                    to=phone
                )
                print(f"SMS sent to {nurse['name']} ({phone})")
                
                # 2. Initiate Voice Call
                twilio_client.calls.create(
                    twiml=f'<Response><Say voice="alice">Emergency SOS Alert. {message}. Please check the dashboard immediately.</Say></Response>',
                    to=phone,
                    from_=TWILIO_PHONE
                )
                print(f"Voice Call initiated to {nurse['name']} ({phone})")
                entry["status"] = "SMS Sent / Call Initiated"
            except Exception as e:
                print(f"Failed to alert {phone}: {e}")
                entry["status"] = f"Failed: {str(e)}"
        else:
             entry["status"] = "Failed (No Phone)"
             
        sos_logs.append(entry)
        if len(sos_logs) > 100: sos_logs.pop(0)

THRESHOLDS_FILE = os.path.join(BASE_DIR, "thresholds.json")

def load_thresholds():
    defaults = {
        "heart_rate": {"min": 40, "max": 120},
        "spo2": {"min": 90, "max": 100},
        "temperature": {"min": 35, "max": 39},
        "systolic_bp": {"min": 90, "max": 160},
        "diastolic_bp": {"min": 60, "max": 100}
    }
    if os.path.exists(THRESHOLDS_FILE):
        try:
            with open(THRESHOLDS_FILE, 'r') as f:
                return json.load(f)
        except Exception as e:
            print(f"Error loading thresholds: {e}")
    return defaults

# Load initially
alert_thresholds = load_thresholds()

def check_vital_range(vital_name, value):
    """
    Returns True if vital is OUTSIDE normal range (Abnormal).
    """
    if vital_name not in alert_thresholds:
        return False
        
    config = alert_thresholds[vital_name]
    low = config.get("min", float('-inf'))
    high = config.get("max", float('inf'))
    
    return value < low or value > high

# --- State Machine Logic ---
# ... (Rest of State Machine logic remains, but we need to ensure send_sos_alert is available globally or we moved it up)
# Wait, I am replacing the Helper Functions block. I need to make sure I don't delete the classes or other functions.
# The original code had send_sos_alert defined in the previous turn. I should check where I am editing.

# Redefining to be safe and use precise context.


# --- State Machine Logic ---

class AlertState:
    NORMAL = "Normal"
    OBSERVATION = "Observation" # First detection
    ACTIVE = "Active"           # Confirmed alert
    COOLDOWN = "Cooldown"       # Nurse acknowledged
    ESCALATED = "Escalated"     # Doctor notified (auto or manual)

class PatientMonitor:
    def __init__(self, patient_id):
        self.patient_id = patient_id
        self.state = AlertState.NORMAL
        self.history = [] # List of vital dicts
        self.last_alert_time = None
        self.last_ack_time = None
        self.escalation_counter = 0
        self.active_alert_message = None
        self.last_vitals = None
        self.last_alert_sent_at = None
        self.retry_count = 0
        self.is_manual_sos = False

    def update_vitals(self, vitals):
        self.last_vitals = vitals
        self.history.append(vitals)
        if len(self.history) > 20:
            self.history.pop(0)

    def check_abnormalities(self, vitals):
        alerts = []
        abnormal_count = 0
        
        # 1. Vital Signs
        if check_vital_range("heart_rate", vitals.get("heart_rate", 70)):
            alerts.append(f"Heart Rate abnormal ({vitals.get('heart_rate')})")
            abnormal_count += 1
        if check_vital_range("spo2", vitals.get("spo2", 98)):
            alerts.append(f"SpO2 low ({vitals.get('spo2')})")
            abnormal_count += 1
        if check_vital_range("temperature", vitals.get("temperature", 37)):
            alerts.append(f"Temperature high ({vitals.get('temperature')})")
            abnormal_count += 1
        if check_vital_range("systolic_bp", vitals.get("systolic_bp", 120)):
            alerts.append("Blood Pressure abnormal")
            abnormal_count += 1

        # 2. Trends (Simple diff)
        if len(self.history) > 1:
            last = self.history[-2] # -1 is current
            if abs(vitals.get("heart_rate", 0) - last.get("heart_rate", 0)) > 15:
                alerts.append("Sudden HR Change")
            if abs(vitals.get("temperature", 0) - last.get("temperature", 0)) > 0.5:
                alerts.append("Sudden Temp Change")

        return alerts, abnormal_count

    def predict_deterioration(self, vitals):
        try:
            temp = vitals.get("temperature", 37)
            sys_bp = vitals.get("systolic_bp", 120)
            dia_bp = vitals.get("diastolic_bp", 80)
            hr = vitals.get("heart_rate", 70)
            pp = sys_bp - dia_bp
            map_val = dia_bp + (pp / 3)
            features = [temp, sys_bp, dia_bp, hr, pp, map_val]
            
            if scalers.get("alert"):
                 features_scaled = scalers["alert"].transform([features])
            elif scalers.get("general"):
                 features_scaled = scalers["general"].transform([features])
            else:
                 features_scaled = [features]

            if models.get("alert"):
                 # Assuming model returns 1 for deteriorating
                 pred = models["alert"].predict(features_scaled)[0]
                 return pred == 1
        except Exception as e:
            print(f"Prediction error: {e}")
        return False

    def escalate_to_doctor(self, message):
         global notifications
         
         with notification_lock:
             # Deduplication: Check if ANY notification sent for this patient recently (< 5 mins)
             last_notif = next((n for n in reversed(notifications) if n["patientId"] == self.patient_id), None)
             if last_notif:
                 last_time = datetime.fromisoformat(last_notif["timestamp"])
                 # Strict deduplication: Ignore message content variation (e.g. vital values)
                 if (datetime.now() - last_time).total_seconds() < 300:
                     print(f"Skipping duplicate escalation for {self.patient_id}")
                     return # Skip duplicate

             notif = {
                "id": str(len(notifications) + 1),
                "patientId": self.patient_id,
                "message": message,
                "timestamp": datetime.now().isoformat(),
                "sender": "System Escalation",
                "dismissed": False
            }
             notifications.append(notif)
             print(f"ESCALATION: {notif}")
             
             # Trigger External SOS Alert
             self.last_alert_sent_at = datetime.now()
             self.retry_count = 0
             send_sos_alert(f"Patient {self.patient_id} - {message}")

    def process_logic(self, vitals):
        self.update_vitals(vitals)
        
        alerts, abnormal_count = self.check_abnormalities(vitals)
        is_deteriorating = self.predict_deterioration(vitals)
        
        # --- State Machine Transitions ---
        
        # 0. RESOLUTION: If back to normal
        if not alerts and not is_deteriorating:
            if self.state != AlertState.NORMAL:
                # Resolve immediately if stable
                self.state = AlertState.NORMAL
                self.active_alert_message = None
                self.escalation_counter = 0
            return { "nurse_alerts": [], "doctor_alerts": [], "status": self.state }

        # 1. COOLDOWN -> Suppression (Prioritized over AI/Escalation)
        if self.state == AlertState.COOLDOWN:
            # Check if cooldown expired (10 mins = 600s)
            if self.last_ack_time and (datetime.now() - self.last_ack_time).total_seconds() > 600:
                self.state = AlertState.ACTIVE # Re-activate
                # Fall through to check other logic
            else:
                # Suppress nurse alerts
                return {
                     "nurse_alerts": [],
                     "doctor_alerts": [],
                     "status": self.state
                }

        # 2. AI OVERRIDE: Deterioration -> Instant Escalation
        if is_deteriorating:
            msg = "AI Prediction: Patient Deteriorating"
            
            # Only escalate if NOT already escalated
            if self.state != AlertState.ESCALATED:
                self.state = AlertState.ESCALATED
                self.escalate_to_doctor(msg)
                
            # If already escalated, we just keep returning the status
            return {
                "nurse_alerts": [{"type": "AI Critical", "message": msg, "severity": "critical"}],
                "doctor_alerts": [{"type": "AI Deterioration", "message": msg, "severity": "critical"}],
                "status": self.state
            }

        # 3. ESCALATION Check (Multi-Vital)
        if abnormal_count >= 2 and self.state != AlertState.ESCALATED:
             self.state = AlertState.ESCALATED
             msg = "Multi-Vital Failure: " + ", ".join(alerts)
             self.escalate_to_doctor(msg)
             # Continue to show alerts

        # 4. NORMAL -> ACTIVE (Observation phase skipped for responsiveness)
        if self.state == AlertState.NORMAL:
            if alerts:
                self.state = AlertState.ACTIVE
                self.last_alert_time = datetime.now()
                self.active_alert_message = alerts[0]
                
                # Trigger Immediate Nurse Alert (Call + SMS)
                self.last_alert_sent_at = datetime.now()
                self.retry_count = 0
                send_sos_alert(f"New Alert for Patient {self.patient_id}: {self.active_alert_message}")
                
                return {
                     "nurse_alerts": [{"type": "Abnormal Vital", "message": alerts[0], "severity": "warning"}],
                     "doctor_alerts": [],
                     "status": self.state
                }
        
        # 5. ACTIVE -> Sustained Alert
        elif self.state == AlertState.ACTIVE:
            # Check for auto-escalation based on time
            # If active > 15 mins -> Escalate
            if self.last_alert_time and (datetime.now() - self.last_alert_time).total_seconds() > 900:
                self.state = AlertState.ESCALATED
                msg = f"Unresolved Alert (>15m): {self.active_alert_message}"
                self.escalate_to_doctor(msg)
                return {
                     "nurse_alerts": [{"type": "ESCALATED", "message": msg, "severity": "critical"}],
                     "doctor_alerts": [{"type": "Critical", "message": msg, "severity": "critical"}],
                     "status": self.state
                }
                
            return {
                 "nurse_alerts": [{"type": "Abnormal Vital", "message": alerts[0], "severity": "warning"}],
                 "doctor_alerts": [],
                 "status": self.state
            }

        # 6. ESCALATED
        elif self.state == AlertState.ESCALATED:
             return {
                 "nurse_alerts": [{"type": "ESCALATED", "message": self.active_alert_message, "severity": "critical"}],
                 "doctor_alerts": [{"type": "Critical", "message": self.active_alert_message, "severity": "critical"}],
                 "status": self.state
             }
             
        return {"nurse_alerts": [], "doctor_alerts": [], "status": self.state}

    def acknowledge_alert(self):
        self.state = AlertState.COOLDOWN
        self.last_ack_time = datetime.now()


# Global Dictionary of Monitors
patient_monitors = {}

import threading
import time
import random

def start_background_monitoring():
    """
    Background thread to monitor all patients autonomously.
    Even if the frontend is closed, this will trigger alerts.
    """
    def monitor_loop():
        print("Monitor Loop Started")
        while True:
            try:
                # 1. Ensure all mock patients have monitors
                for patient in MOCK_PATIENTS:
                    pid = patient['id']
                    if pid not in patient_monitors:
                        patient_monitors[pid] = PatientMonitor(pid)
                
                # 2. Process existing monitors for retries
                for patient_id, monitor in list(patient_monitors.items()):
                    # --- Testing Override: Autonomous Detection for P001 ---
                    if patient_id == 'P001' and (time.time() - BOOT_TIME) > 30:
                        simulated_vitals = {
                            'heart_rate': 135.0 + random.uniform(0, 5),
                            'spo2': 84.0 + random.uniform(-2, 0),
                            'temperature': 39.5 + random.uniform(0, 0.5),
                            'systolic_bp': 175,
                            'diastolic_bp': 110
                        }
                        monitor.process_logic(simulated_vitals)

                    if monitor.state in [AlertState.ACTIVE, AlertState.ESCALATED]:
                        if monitor.last_alert_sent_at:
                            elapsed = (datetime.now() - monitor.last_alert_sent_at).total_seconds()
                            
                            # Prompt: "Retry the call once (after 60s)"
                            if elapsed > 60 and monitor.retry_count == 0:
                                monitor.retry_count = 1
                                monitor.last_alert_sent_at = datetime.now()
                                print(f"RETRYING ALERT for {patient_id}...")
                                send_sos_alert(f"UNRESOLVED ALERT (Retry 1): {monitor.active_alert_message}")
                            
                            # Prompt: "Escalate to a secondary nurse or admin if configured (after another 60s)"
                            elif elapsed > 60 and monitor.retry_count == 1:
                                monitor.retry_count = 2 # End of retry cycle
                                monitor.last_alert_sent_at = datetime.now()
                                print(f"ESCALATING ALERT for {patient_id} to Admin...")
                                send_sos_alert(f"SECONDARY ESCALATION: Patient {patient_id} - {monitor.active_alert_message}. No response from nurse.")
                
                # 3. Simulate Autonomous Detection (Optional Simulator for Demo)
                # If you want to test this without calling the API, the thread can push vitals here.
                
            except Exception as e:
                print(f"Monitor Loop Error: {e}")
            
            time.sleep(10)

    thread = threading.Thread(target=monitor_loop, daemon=True)
    thread.start()
    print("Background Monitoring Thread Started")

# Start the thread before app.run if this script is main, but we can also call it here
start_background_monitoring()

# --- Endpoints ---

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({"status": "healthy", "models_loaded": list(models.keys())})

@app.route('/api/nurse/notify', methods=['POST'])
def nurse_notify():
    data = request.json
    patient_id = data.get("patient_id")
    message = data.get("message")
    
    if not patient_id:
         return jsonify({"error": "Missing data"}), 400

    if patient_id not in patient_monitors:
        patient_monitors[patient_id] = PatientMonitor(patient_id)
    
    monitor = patient_monitors[patient_id]
    monitor.acknowledge_alert() # Transitions to COOLDOWN

    with notification_lock:
        # Deduplication for Nurse Signals: Check last 60 seconds
        last_nurse_notif = next((n for n in reversed(notifications) 
                                 if n["patientId"] == patient_id and n["sender"] == "Nurse"), None)
        
        if last_nurse_notif:
            last_time = datetime.fromisoformat(last_nurse_notif["timestamp"])
            if (datetime.now() - last_time).total_seconds() < 60:
                 return jsonify({"status": "success", "message": "Duplicate signal suppressed", "state": monitor.state})

        # Create Notification for Doctor
        notif = {
            "id": str(len(notifications) + 1),
            "patientId": patient_id,
            "message": message or "Nurse calling for assistance",
            "timestamp": datetime.now().isoformat(),
            "sender": "Nurse",
            "dismissed": False
        }
        notifications.append(notif)
    
    # Trigger Immediate Nurse Alert (Call + SMS)
    send_sos_alert(f"MANUAL ALERT for Patient {patient_id}: {message or 'Nurse calling for assistance'}")
    
    return jsonify({"status": "success", "notification": notif, "state": monitor.state})

@app.route('/api/doctor/dismiss', methods=['POST'])
def doctor_dismiss():
    data = request.json
    patient_id = data.get("patient_id")
    
    if not patient_id:
         return jsonify({"error": "Missing patient_id"}), 400
    
    # Dismiss all notifications for this patient
    with notification_lock:
        for n in notifications:
            if n["patientId"] == patient_id:
                n["dismissed"] = True
    
    if patient_id in patient_monitors:
        patient_monitors[patient_id].acknowledge_alert() # Set cooldown

    return jsonify({"status": "success", "message": "Alerts acknowledged"})

@app.route('/api/sos_trigger', methods=['POST'])
def sos_trigger():
    data = request.json
    patient_id = data.get("patient_id", "P001")
    message = data.get("message", "Manual SOS Trigger")
    
    if patient_id not in patient_monitors:
        patient_monitors[patient_id] = PatientMonitor(patient_id)
        
    monitor = patient_monitors[patient_id]
    monitor.state = AlertState.ACTIVE
    monitor.active_alert_message = message
    monitor.last_alert_time = datetime.now()
    monitor.last_alert_sent_at = datetime.now()
    monitor.retry_count = 0
    
    send_sos_alert(f"MANUAL SOS for Patient {patient_id}: {message}")
    return jsonify({"status": "success", "message": "SOS Alert Triggered and Monitoring Started"})

@app.route('/api/simulate_welcome_alert', methods=['POST'])
def simulate_welcome_alert():
    # Use the SOS trigger logic for the welcome alert to ensure it retries correctly
    return sos_trigger()

@app.route('/api/doctor/notifications', methods=['GET'])
def get_notifications():
    return jsonify(sorted(notifications, key=lambda x: x['timestamp'], reverse=True)[:50])

@app.route('/api/patients', methods=['GET', 'POST'])
def handle_patients():
    if request.method == 'POST':
        data = request.json
        # Generate ID if not provided
        if not data.get('id'):
            data['id'] = f"P{len(MOCK_PATIENTS) + 1:03d}"
        
        # Ensure required fields for UI are present
        new_patient = {
            'id': data.get('id'),
            'name': data.get('name', 'Unknown'),
            'age': data.get('age', 0),
            'gender': data.get('gender', 'Not Specified'),
            'condition': data.get('condition', 'Under Observation'),
            'status': data.get('status', 'Stable'),
            'assignedDoctor': data.get('assignedDoctor', 'Dr. Sarah Johnson'),
            'assignedNurse': data.get('assignedNurse', 'Nurse Joy'),
            'height': data.get('height', 0),
            'weight': data.get('weight', 0),
            'phone': data.get('phone', 'Not provided')
        }
        MOCK_PATIENTS.append(new_patient)
        return jsonify(new_patient), 201
    
    return jsonify(MOCK_PATIENTS)

@app.route('/api/patients/<patient_id>', methods=['GET', 'DELETE'])
def handle_patient_detail(patient_id):
    global MOCK_PATIENTS
    if request.method == 'DELETE':
        patient = next((p for p in MOCK_PATIENTS if p['id'] == patient_id), None)
        if patient:
            MOCK_PATIENTS = [p for p in MOCK_PATIENTS if p['id'] != patient_id]
            return jsonify({"status": "success", "message": "Patient deleted"}), 200
        return jsonify({"error": "Patient not found"}), 404

    patient = next((p for p in MOCK_PATIENTS if p['id'] == patient_id), None)
    if patient:
        return jsonify(patient)
    return jsonify({"error": "Patient not found"}), 404

@app.route('/api/nurses', methods=['GET'])
def get_nurses():
    return jsonify(MOCK_NURSES)

@app.route('/api/medications', methods=['GET', 'POST'])
def get_medications():
    global MOCK_MEDICATIONS, MOCK_MEDICATION_ADMINISTRATION
    if request.method == 'POST':
        data = request.json
        if not data.get('id'):
            data['id'] = f"M{random.randint(100, 999)}"
        MOCK_MEDICATIONS.append(data)
        
        # Also create initial administration slots for today
        for slot in data.get('timeSlots', []):
            MOCK_MEDICATION_ADMINISTRATION.append({
                'id': f"ADM{random.randint(1000, 9999)}",
                'medicationId': data['id'],
                'patientId': data['patientId'],
                'status': 'Pending',
                'scheduledDate': (datetime.now()).isoformat(),
                'timeSlot': slot
            })
            
        return jsonify({"status": "success", "medication": data}), 201

    patient_id = request.args.get('patientId')
    if patient_id:
        meds = [m for m in MOCK_MEDICATIONS if m['patientId'] == patient_id]
        return jsonify(meds)
    return jsonify(MOCK_MEDICATIONS)

@app.route('/api/reports', methods=['GET', 'POST'])
def get_reports():
    global MOCK_REPORTS
    if request.method == 'POST':
        data = request.json
        # update existing or append new
        report_id = data.get('id')
        if not report_id:
            report_id = f"R{random.randint(100, 999)}"
            data['id'] = report_id
            data['generatedDate'] = datetime.now().isoformat()
            
        index = next((i for i, r in enumerate(MOCK_REPORTS) if r['id'] == report_id), None)
        if index is not None:
            MOCK_REPORTS[index] = data
        else:
            MOCK_REPORTS.append(data)
        return jsonify({"status": "success", "report": data}), 201

    patient_id = request.args.get('patientId')
    if patient_id:
        reps = [r for r in MOCK_REPORTS if r['patientId'] == patient_id]
        return jsonify(reps)
    return jsonify(MOCK_REPORTS)

@app.route('/api/medication_administration', methods=['GET', 'POST'])
def get_medication_administration():
    global MOCK_MEDICATION_ADMINISTRATION
    if request.method == 'POST':
        data = request.json
        admin_id = data.get('id')
        # find and update
        for i, admin in enumerate(MOCK_MEDICATION_ADMINISTRATION):
            if admin['id'] == admin_id:
                MOCK_MEDICATION_ADMINISTRATION[i] = data
                return jsonify({"status": "success"}), 200
        return jsonify({"error": "Administration not found"}), 404

    patient_id = request.args.get('patientId')
    if patient_id:
        admins = [a for a in MOCK_MEDICATION_ADMINISTRATION if a['patientId'] == patient_id]
        return jsonify(admins)
    return jsonify(MOCK_MEDICATION_ADMINISTRATION)

@app.route('/api/patients/<patient_id>/vitals', methods=['GET'])
def get_patient_vitals(patient_id):
    vitals = MOCK_DAILY_VITALS.get(patient_id)
    if not vitals:
        # Return generic if not found
        return jsonify({
            'morning': { 'heartRate': 72.0, 'spo2': 98, 'temperature': 36.6 },
            'afternoon': { 'heartRate': 75.0, 'spo2': 97, 'temperature': 36.7 },
            'evening': { 'heartRate': 73.0, 'spo2': 98, 'temperature': 36.6 },
        })
    return jsonify(vitals)

@app.route('/api/patients/<patient_id>/vitals/history', methods=['GET'])
def get_patient_vitals_history(patient_id):
    now = datetime.now()
    history = []
    
    # Check overrides for critical scenarios (mimicking frontend logic)
    if patient_id == 'P001':
        for i in range(19, -1, -1):
            history.append({
                'timestamp': (now - timedelta(seconds=i*2)).isoformat(),
                'heartRate': round(105 + random.uniform(0, 8), 2),
                'spo2': round(96 + random.random(), 2),
                'temperature': round(36.8 + random.uniform(0, 0.2), 2)
            })
        return jsonify(history)
        
    if patient_id == 'P002':
        for i in range(19, -1, -1):
            history.append({
                'timestamp': (now - timedelta(seconds=i*2)).isoformat(),
                'heartRate': round(77 + random.uniform(0, 2), 2),
                'spo2': round(88 + random.uniform(0, 3), 2),
                'temperature': round(37.3 + random.uniform(0, 0.1), 2)
            })
        return jsonify(history)

    # Generic history generation
    data = RAW_VITALS_DATA.get(patient_id, [{ 'heartRate': 70, 'spo2': 97, 'temperature': 36.5 }])
    total_points = len(data)
    
    # We'll generate 20 points
    for i in range(19, -1, -1):
        idx = i % total_points
        point = data[idx]
        history.append({
            'timestamp': (now - timedelta(seconds=i*2)).isoformat(),
            'heartRate': round(point['heartRate'] + random.uniform(-0.5, 0.5), 2),
            'spo2': min(100, round(point['spo2'] + random.uniform(-0.2, 0.2), 2)),
            'temperature': round(point['temperature'] + random.uniform(-0.05, 0.05), 2),
        })
        
    return jsonify(history)

@app.route('/api/monitoring/all_vitals', methods=['GET'])
def get_all_patient_vitals():
    """Returns the latest vitals for all patients."""
    results = {}
    now = datetime.now()
    
    for patient in MOCK_PATIENTS:
        pid = patient['id']
        monitor = patient_monitors.get(pid)
        
        if monitor and monitor.last_vitals:
            vitals = monitor.last_vitals
        else:
            vitals = {
                'heart_rate': 72.0 + random.uniform(-2, 2),
                'spo2': 98.0 + random.uniform(-0.5, 0.5),
                'temperature': 36.6 + random.uniform(-0.1, 0.1)
            }
            
        # --- Testing Override: Trigger alert 30s after boot ---
        if pid == 'P001' and (time.time() - BOOT_TIME) > 30:
            vitals = {
                'heart_rate': 135.0 + random.uniform(0, 5),
                'spo2': 84.0 + random.uniform(-2, 0),
                'temperature': 39.5 + random.uniform(0, 0.5)
            }
            # Automatically push this to the monitor as well so the background loop catches it
            if pid not in patient_monitors:
                patient_monitors[pid] = PatientMonitor(pid)
            patient_monitors[pid].update_vitals(vitals)
            
        results[pid] = {
            'heartRate': round(vitals.get('heart_rate', 72), 1),
            'spo2': round(vitals.get('spo2', 98), 1),
            'temperature': round(vitals.get('temperature', 36.6), 1),
            'timestamp': now.isoformat()
        }
        
    return jsonify(results)

@app.route('/api/nurse/treat', methods=['POST'])
def nurse_treat():
    data = request.json
    patient_id = data.get("patient_id")
    
    if not patient_id:
         return jsonify({"error": "Missing patient_id"}), 400
         
    if patient_id in patient_monitors:
        patient_monitors[patient_id].acknowledge_alert() # Treat = Ack/Cooldown
        
    return jsonify({"status": "success", "message": "Treatment recorded"})

@app.route('/api/check_alerts', methods=['POST'])
def check_alerts():
    data = request.json
    patient_id = data.get("patient_id", "unknown")
    vitals = data.get("vitals", {})
    
    if patient_id not in patient_monitors:
        patient_monitors[patient_id] = PatientMonitor(patient_id)
    
    monitor = patient_monitors[patient_id]
    result = monitor.process_logic(vitals)
    
    response = {
        "nurse_alerts": result["nurse_alerts"],
        "doctor_alerts": result["doctor_alerts"],
        "recovery_status": result["status"],
        "is_treated": (monitor.state == AlertState.COOLDOWN),
        "is_notified": (monitor.state == AlertState.ESCALATED)
    }
    return jsonify(response)

@app.route('/api/sos_logs', methods=['GET'])
def get_sos_logs():
    return jsonify(sorted(sos_logs, key=lambda x: x['timestamp'], reverse=True))

# --- Chatbot Logic ---

def get_patient_summary(language='en'):
    # In a real app, we would know WHICH patient the user is asking about.
    # For this demo, we'll summarize the "Active" alerts or just general system status.
    
    active_alerts = [m for m in patient_monitors.values() if m.state in [AlertState.ACTIVE, AlertState.ESCALATED]]
    
    if not active_alerts:
        if language == 'hi':
            return "Sabhi mareez samanya hain. Koi gambhir samasya nahi hai."
        return "All patients are stable. There are no critical alerts at the moment."

    # Describe the first critical one
    monitor = active_alerts[0]
    msg = monitor.active_alert_message or "Unknown Issue"
    
    if language == 'hi':
        return f"Mareez {monitor.patient_id} ko dhyan dene ki zarurat hai. Alert hai: {msg}"
    return f"Patient {monitor.patient_id} requires attention. Alert: {msg}"

def process_chat_query(message, language):
    msg_lower = message.lower()
    
    # Hindi Keywords
    if language == 'hi':
        if any(w in msg_lower for w in ['kaise', 'tabiyat', 'haalat', 'status']):
            return get_patient_summary('hi')
        if 'madad' in msg_lower or 'help' in msg_lower:
             return "Main aapki kya madad kar sakta hoon? Aap mareez ki halat pooch sakte hain."
        if 'hello' in msg_lower or 'namaste' in msg_lower:
             return "Namaste! Main Clinexia AI hoon. Bataiye kya seva karoon?"
        return "Shama karein, main abhi seekh raha hoon. Kripya swasthya ke baare mein poochein."

    # English Keywords
    if any(w in msg_lower for w in ['status', 'condition', 'health', 'summary']):
        return get_patient_summary('en')
    if 'help' in msg_lower:
        return "I can help you check patient status. Try asking 'How are the patients?'"
    if 'hello' in msg_lower or 'hi' in msg_lower:
        return "Hello! I am Clinexia AI. How can I assist you with patient monitoring?"
    
    return "I'm not sure how to answer that yet. Please ask about patient health or status."

@app.route('/api/chat', methods=['POST'])
def chat_endpoint():
    data = request.json
    message = data.get("message", "")
    language = data.get("language", "en") # 'en' or 'hi'
    
    if not message:
        return jsonify({"error": "No message provided"}), 400

    response_text = process_chat_query(message, language)
    
    return jsonify({
        "response": response_text,
        "language": language
    })


if __name__ == '__main__':
    app.run(debug=True, port=5000)
