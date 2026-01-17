import requests
import json
import time

BASE_URL = "http://127.0.0.1:5000/api"

def test_persistence():
    print("1. Creating a nurse alert...")
    # 1. Create Alert
    resp = requests.post(f"{BASE_URL}/nurse/notify", json={
        "patient_id": "PTestPersistence",
        "message": "Persistence Test Alert"
    })
    print(f"Notify Response: {resp.status_code}")
    if resp.status_code != 200:
        print("Failed to notify")
        return

    # 2. Verify it is initially NOT dismissed
    resp = requests.get(f"{BASE_URL}/doctor/notifications")
    notifs = resp.json()
    my_notif = next((n for n in notifs if n["patientId"] == "PTestPersistence" and n["message"] == "Persistence Test Alert"), None)
    
    if not my_notif:
        print("Notification not found!")
        return
    
    print(f"Initial State: Dismissed = {my_notif.get('dismissed')}")
    assert my_notif.get("dismissed") == False, "Should not be dismissed yet"

    # 3. Dismiss it
    print("2. Dismissing alert...")
    resp = requests.post(f"{BASE_URL}/doctor/dismiss", json={
        "patient_id": "PTestPersistence"
    })
    print(f"Dismiss Response: {resp.status_code}")
    
    # 4. Verify it IS dismissed on server (Simulating 'Refresh')
    print("3. Checking server state (Simulating page refresh)...")
    resp = requests.get(f"{BASE_URL}/doctor/notifications")
    notifs = resp.json()
    my_notif = next((n for n in notifs if n["patientId"] == "PTestPersistence" and n["message"] == "Persistence Test Alert"), None)
    
    print(f"Final State: Dismissed = {my_notif.get('dismissed')}")
    assert my_notif.get("dismissed") == True, "Should be dismissed on server"
    
    print("SUCCESS: Notification persistence verified!")

if __name__ == "__main__":
    try:
        test_persistence()
    except Exception as e:
        print(f"Test failed: {e}")
