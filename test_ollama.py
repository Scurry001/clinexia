import requests
try:
    resp = requests.post('http://localhost:11434/api/generate', 
                        json={'model': 'llama3', 'prompt': 'hi', 'stream': False},
                        timeout=10)
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json().get('response')}")
except Exception as e:
    print(f"Error: {e}")
