import requests
import json

url = "http://127.0.0.1:5000/api/check_alerts"
data = {
    "patient_id": "P001",
    "vitals": {
        "heart_rate": 105,
        "spo2": 96,
        "temperature": 36.8,
        "systolic_bp": 120,
        "diastolic_bp": 80
    },
    "device": {"battery": 85, "connected": True},
    "medication": {"missed": False}
}

try:
    response = requests.post(url, json=data)
    print(f"Status Code: {response.status_code}")
    print("Response JSON:")
    print(json.dumps(response.json(), indent=2))
except Exception as e:
    print(f"Error: {e}")
