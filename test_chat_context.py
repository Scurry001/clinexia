import requests
import json

url = "http://127.0.0.1:5000/api/chat"
headers = {"Content-Type": "application/json"}
data = {"message": "How is Neha Malhotra doing?"}

try:
    print(f"Sending request to {url}...")
    response = requests.post(url, headers=headers, json=data, timeout=60)
    print(f"Status Code: {response.status_code}")
    try:
        print(f"Response: {json.dumps(response.json(), indent=2)}")
    except:
        print(f"Raw Response: {response.text}")
except Exception as e:
    print(f"Error: {e}")
