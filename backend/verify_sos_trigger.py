import requests
import time

URL = "http://localhost:5000/api/check_alerts"

# Critical vitals to trigger escalation
critical_vitals = {
    "patient_id": "test_patient_sos",
    "vitals": {
        "heart_rate": 160, # High
        "spo2": 85,       # Low
        "temperature": 40,# High
        "systolic_bp": 180,
        "diastolic_bp": 110
    }
}

try:
    print("Sending critical vitals...")
    response = requests.post(URL, json=critical_vitals)
    print("Response:", response.json())
    
    # Send again to ensure escalation (logic requires multiple abnormalities or deterioration)
    # The logic in app.py:
    # 1. Abnormal count >= 2 -> Escalate
    # 2. Deterioration -> Escalate
    
    # We have 3 abnormalities (HR, SpO2, Temp), so it should escalate immediately.
    
except Exception as e:
    print(f"Error: {e}")
