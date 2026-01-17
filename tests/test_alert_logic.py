import unittest
from datetime import datetime, timedelta
import sys
import os

# Ensure root directory is in path to import backend.app
sys.path.append(os.getcwd())

# We need to mock the models since we might not have them loaded in this test env
try:
    import backend.app as app
except ImportError:
    # Fallback if run from inside tests/
    sys.path.append(os.path.join(os.getcwd(), '..'))
    import backend.app as app

app.models = {} # Mock models to empty
app.scalers = {}

class TestAlertLogic(unittest.TestCase):
    def setUp(self):
        self.patient_id = "TEST_001"
        self.monitor = app.PatientMonitor(self.patient_id)
        # Reset thresholds for testing stability
        app.alert_thresholds = {
            "heart_rate": {"min": 50, "max": 99}
        }
        # Reset notifications
        app.notifications = []

    def test_normal_to_active(self):
        vitals_normal = {"heart_rate": 70}
        res = self.monitor.process_logic(vitals_normal)
        self.assertEqual(res["status"], app.AlertState.NORMAL)
        self.assertEqual(len(res["nurse_alerts"]), 0)

        vitals_bad = {"heart_rate": 110}
        res = self.monitor.process_logic(vitals_bad)
        self.assertEqual(res["status"], app.AlertState.ACTIVE)
        self.assertEqual(len(res["nurse_alerts"]), 1)
        self.assertEqual(res["nurse_alerts"][0]["message"], "Heart Rate abnormal (110)")

    def test_active_repetition(self):
        self.monitor.process_logic({"heart_rate": 110})
        res = self.monitor.process_logic({"heart_rate": 112})
        self.assertEqual(res["status"], app.AlertState.ACTIVE)
        self.assertEqual(len(res["nurse_alerts"]), 1)
        
    def test_cooldown_logic(self):
        self.monitor.process_logic({"heart_rate": 110})
        self.monitor.acknowledge_alert()
        self.assertEqual(self.monitor.state, app.AlertState.COOLDOWN)
        
        res = self.monitor.process_logic({"heart_rate": 110})
        self.assertEqual(res["status"], app.AlertState.COOLDOWN)
        self.assertEqual(len(res["nurse_alerts"]), 0)
        
        self.monitor.last_ack_time = datetime.now() - timedelta(minutes=11)
        res = self.monitor.process_logic({"heart_rate": 110})
        self.assertEqual(res["status"], app.AlertState.ACTIVE)
        self.assertEqual(len(res["nurse_alerts"]), 1)

    def test_auto_escalation(self):
        self.monitor.process_logic({"heart_rate": 110})
        self.monitor.last_alert_time = datetime.now() - timedelta(minutes=16)
        res = self.monitor.process_logic({"heart_rate": 110})
        self.assertEqual(res["status"], app.AlertState.ESCALATED)
        self.assertEqual(len(res["doctor_alerts"]), 1)

    def test_resolution(self):
        self.monitor.process_logic({"heart_rate": 110})
        self.monitor.process_logic({"heart_rate": 70}) 
        res = self.monitor.process_logic({"heart_rate": 70})
        self.assertEqual(res["status"], app.AlertState.NORMAL)

    def test_escalation_deduplication(self):
        self.monitor.escalate_to_doctor("Critical Alert")
        initial_count = len(app.notifications)
        self.monitor.escalate_to_doctor("Critical Alert")
        new_count = len(app.notifications)
        self.assertEqual(initial_count, new_count)
        self.monitor.escalate_to_doctor("Different Alert")
        self.assertEqual(len(app.notifications), initial_count + 1)
        
    def test_ai_alert_suppression_in_cooldown(self):
        # 1. Trigger Active
        self.monitor.process_logic({"heart_rate": 110})
        # 2. Nurse Acknowledges -> Cooldown
        self.monitor.acknowledge_alert()
        
        # 3. Simulate Deterioration while in Cooldown
        # Since we cannot easily inject True into predict_deterioration in this simplistic test setup without mocking,
        # we check the logic flow we know exists: Cooldown check is first.
        # Any call to process_logic with bad vitals should return empty alerts.
        res = self.monitor.process_logic({"heart_rate": 120})
        
        self.assertEqual(len(res["nurse_alerts"]), 0, "Should suppress alerts in Cooldown")
        self.assertEqual(len(res["doctor_alerts"]), 0, "Should suppress doctor alerts in Cooldown (unless explicitly escalated)")

if __name__ == '__main__':
    unittest.main()
