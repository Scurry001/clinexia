import { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Mic, Volume2 } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';

interface Message {
  role: 'user' | 'bot';
  text: string;
}

export function ChatbotButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState<'en' | 'hi' | null>('en');

  // Directly render chat UI (skip language selection screen)
  // The language can still be changed via the "Change Lang" button in the header.

  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    // Initialize speech recognition if available
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
    }

    // Initial Greeting
    if (language && messages.length === 0) {
      const greeting = language === 'hi'
        ? 'Namaste! Main Clinexia AI hoon. Main aapki swasthya sambandhi jaankari mein madad kar sakta hoon.'
        : 'Hello! I\'m Clinexia AI Assistant. How can I help you check patient status today?';

      setMessages([{ role: 'bot', text: greeting }]);
      speak(greeting, language);
    }
  }, [language]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speak = (text: string, lang: 'en' | 'hi') => {
    if (!('speechSynthesis' in window)) return;

    // Stop any current speaking
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    // Try to find appropriate voice
    const voices = window.speechSynthesis.getVoices();
    let voice = null;

    if (lang === 'hi') {
      voice = voices.find(v => v.lang.includes('hi') || v.name.includes('Hindi'));
    } else {
      voice = voices.find(v => v.lang.includes('en-US') || v.name.includes('English'));
    }

    if (voice) utterance.voice = voice;
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
    utterance.rate = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    if (!recognitionRef.current) {
      alert("Speech recognition not supported in this browser.");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    recognitionRef.current.lang = language === 'hi' ? 'hi-IN' : 'en-US';

    recognitionRef.current.onstart = () => {
      setIsListening(true);
    };

    recognitionRef.current.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setMessage(transcript);
      handleSend(transcript);
    };

    recognitionRef.current.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
    };

    recognitionRef.current.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current.start();
  };

  const handleSend = async (textOverride?: string) => {
    const textToSend = textOverride || message;
    if (!textToSend.trim()) return;

    // Add User Message
    const userMsg: Message = { role: 'user', text: textToSend };
    setMessages(prev => [...prev, userMsg]);
    setMessage('');

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend, language: language || 'en' }),
      });

      const data = await res.json();

      if (data.response) {
        const botMsg: Message = { role: 'bot', text: data.response };
        setMessages(prev => [...prev, botMsg]);
        speak(data.response, language || 'en');
      }
    } catch (error) {
      console.error("Chat API Error:", error);
      const errorMsg = language === 'hi' ? 'Maaf kijiye, kuch gadbad ho gayi.' : 'Sorry, I encountered an error.';
      setMessages(prev => [...prev, { role: 'bot', text: errorMsg }]);
    }
  };

  return (
    <>
      {/* Chatbot popup */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-80 md:w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden flex flex-col h-[500px]">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#22C55E] to-[#3B82F6] p-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-semibold text-white">
                  {language === 'hi' ? 'क्लाइनेक्सिया एआई (Clinexia AI)' : 'Clinexia AI'}
                </h3>
                <p className="text-xs text-white/80">
                  {language === 'hi' ? 'आपका स्वास्थ्य सहायक' : 'Your Health Assistant'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {language && (
                <button
                  onClick={() => setLanguage(null)}
                  className="text-xs text-white/80 hover:text-white underline mr-2"
                >
                  {language === 'hi' ? 'भाषा बदलें' : 'Change Lang'}
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden flex flex-col relative bg-gray-50">
            {!language ? (
              <div className="flex flex-col items-center justify-center h-full space-y-4 p-6">
                <h3 className="text-lg font-semibold text-gray-700 text-center">Select Language / भाषा चुनें</h3>
                <div className="grid grid-cols-2 gap-4 w-full">
                  <button
                    onClick={() => setLanguage('en')}
                    className="p-4 bg-white border border-gray-200 rounded-xl hover:border-blue-500 hover:shadow-md transition-all text-center group"
                  >
                    <span className="text-2xl block mb-2">🇺🇸</span>
                    <span className="font-medium text-gray-700 group-hover:text-blue-600">English</span>
                  </button>
                  <button
                    onClick={() => setLanguage('hi')}
                    className="p-4 bg-white border border-gray-200 rounded-xl hover:border-green-500 hover:shadow-md transition-all text-center group"
                  >
                    <span className="text-2xl block mb-2">🇮🇳</span>
                    <span className="font-medium text-gray-700 group-hover:text-green-600">हिंदी (Hindi)</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] p-3 rounded-xl shadow-sm ${msg.role === 'user'
                          ? 'bg-gradient-to-r from-[#22C55E] to-[#3B82F6] text-white rounded-br-none'
                          : 'bg-white border border-gray-200 text-[#0F172A] rounded-bl-none'
                          }`}
                      >
                        <p className="text-sm">{msg.text}</p>
                      </div>
                    </div>
                  ))}
                  {isSpeaking && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 rounded-full px-3 py-1 flex items-center gap-2">
                        <Volume2 className="w-3 h-3 text-blue-500 animate-pulse" />
                        <span className="text-xs text-gray-500">
                          {language === 'hi' ? 'बोल रहा है...' : 'Speaking...'}
                        </span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-3 bg-white border-t border-gray-200 shrink-0">
                  <div className="flex gap-2 items-end">
                    <button
                      onClick={startListening}
                      className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center transition-all ${isListening
                        ? 'bg-red-500 text-white animate-pulse shadow-red-200 shadow-lg'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      title={language === 'hi' ? 'बोलें' : 'Speak'}
                    >
                      <Mic className="w-5 h-5" />
                    </button>
                    <div className="flex-1 relative">
                      <Input
                        type="text"
                        placeholder={language === 'hi' ? "यहाँ लिखें..." : "Type a message..."}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        className="h-10 rounded-xl pr-2"
                      />
                    </div>
                    <Button
                      onClick={() => handleSend()}
                      disabled={!message.trim()}
                      className="h-10 w-10 p-0 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#3B82F6] hover:opacity-90 shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Floating button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-[#22C55E] to-[#3B82F6] rounded-full shadow-lg flex items-center justify-center hover:scale-110 transition-transform z-40"
      >
        {isOpen ? (
          <X className="w-6 h-6 text-white" />
        ) : (
          <MessageSquare className="w-6 h-6 text-white" />
        )}
      </button>
    </>
  );
}
