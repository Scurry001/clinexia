import requests
import json

base_url = "http://127.0.0.1:5000/api/check_alerts"

nurse_payload = {
  "patient_id": "test_nurse_1",
  "vitals": { "heart_rate": 110, "spo2": 98, "temperature": 37, "systolic_bp": 120, "diastolic_bp": 80 },
  "device": { "battery": 50, "connected": True },
  "medication": { "missed": False }
}

doctor_payload = {
  "patient_id": "test_doc_1",
  "vitals": { "heart_rate": 130, "spo2": 85, "temperature": 37, "systolic_bp": 80, "diastolic_bp": 50 },
  "device": { "battery": 50, "connected": True },
  "medication": { "missed": False }
}

try:
    print("Testing Nurse Alert...")
    r = requests.post(base_url, json=nurse_payload)
    print(r.status_code)
    print(json.dumps(r.json(), indent=2))
    
    print("\nTesting Doctor Alert...")
    r = requests.post(base_url, json=doctor_payload)
    print(r.status_code)
    print(json.dumps(r.json(), indent=2))

except Exception as e:
    print(f"Request failed: {e}")
