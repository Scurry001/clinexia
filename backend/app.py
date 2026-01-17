import os
import pickle
import numpy as np
import pandas as pd
from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
import json

app = Flask(__name__)
CORS(app)

# --- Configuration ---
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "models")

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

THRESHOLDS_FILE = os.path.join(BASE_DIR, "thresholds.json")

def load_thresholds():
    defaults = {
        "heart_rate": {"min": 50, "max": 99},
        "spo2": {"min": 92, "max": 100},
        "temperature": {"min": 35, "max": 38},
        "systolic_bp": {"min": 90, "max": 140},
        "diastolic_bp": {"min": 60, "max": 90}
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

@app.route('/api/doctor/notifications', methods=['GET'])
def get_notifications():
    return jsonify(sorted(notifications, key=lambda x: x['timestamp'], reverse=True)[:50])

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

if __name__ == '__main__':
    app.run(debug=True, port=5000)
