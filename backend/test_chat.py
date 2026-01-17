from app import process_chat_query
import unittest

class TestChatbot(unittest.TestCase):
    def test_english_greeting(self):
        response = process_chat_query("Hello there", "en")
        self.assertIn("Hello! I am Clinexia AI", response)

    def test_hindi_greeting(self):
        response = process_chat_query("Namaste", "hi")
        self.assertIn("Namaste! Main Clinexia AI hoon", response)

    def test_english_status(self):
        response = process_chat_query("What is the patient status?", "en")
        # Currently defaults to "All patients are stable" if no alerts
        self.assertTrue("stable" in response or "Alert" in response)

    def test_hindi_status(self):
        response = process_chat_query("Sabhi ki tabiyat kaisi hai", "hi")
        self.assertTrue("samanya" in response or "Alert" in response)

    def test_unknown_intent(self):
        response = process_chat_query("xyz random string", "en")
        self.assertIn("not sure how to answer", response)

if __name__ == '__main__':
    unittest.main()
