import { useState } from 'react';
import { UserCircle2, Stethoscope, HeartPulse, Users, ArrowLeft } from 'lucide-react';
import { Button } from '@/app/components/ui/button';
import { Input } from '@/app/components/ui/input';

interface LoginPageProps {
  onLogin: (role: 'doctor' | 'nurse' | 'receptionist') => void;
  selectedRole?: 'doctor' | 'nurse' | 'receptionist' | null;
  onBackToHome?: () => void;
}

export function LoginPage({ onLogin, selectedRole: initialRole = null, onBackToHome }: LoginPageProps) {
  const [selectedRole, setSelectedRole] = useState<'doctor' | 'nurse' | 'receptionist' | null>(initialRole);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = () => {
    if (selectedRole && username && password) {
      onLogin(selectedRole);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#F9FAFB] via-[#E0F2FE] to-[#DCFCE7] flex items-center justify-center p-4 animate-in fade-in duration-500">
      <div className="w-full max-w-md">
        {/* Logo and title */}
        <div className="text-center mb-8 animate-in slide-in-from-top-8 duration-700">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#22C55E] to-[#3B82F6] rounded-2xl mb-4 shadow-lg hover:scale-110 transition-transform duration-300">
            <HeartPulse className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-semibold text-[#0F172A] mb-2">Clinexia</h1>
          <p className="text-[#64748B]">Smart Healthcare System</p>
        </div>

        {/* Login card */}
        <div className="bg-white rounded-2xl shadow-lg p-8 space-y-6 animate-in slide-in-from-bottom-8 duration-700 hover:shadow-xl transition-all">
          <div>
            <h2 className="text-xl font-semibold text-[#0F172A] mb-2">
              Welcome Back
            </h2>
            <p className="text-sm text-[#64748B]">
              Please select your role and sign in to continue
            </p>
          </div>

          {/* Role selection */}
          <div>
            <label className="text-sm font-medium text-[#0F172A] mb-3 block">
              Select Role
            </label>
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => setSelectedRole('doctor')}
                className={`p-4 rounded-xl border-2 transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                  selectedRole === 'doctor'
                    ? 'border-[#22C55E] bg-[#DCFCE7] scale-105'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Stethoscope
                  className={`w-8 h-8 mx-auto mb-2 transition-all duration-300 ${
                    selectedRole === 'doctor' ? 'text-[#22C55E]' : 'text-[#64748B]'
                  }`}
                />
                <p
                  className={`text-sm font-medium transition-colors duration-300 ${
                    selectedRole === 'doctor' ? 'text-[#22C55E]' : 'text-[#64748B]'
                  }`}
                >
                  Doctor
                </p>
              </button>

              <button
                onClick={() => setSelectedRole('nurse')}
                className={`p-4 rounded-xl border-2 transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                  selectedRole === 'nurse'
                    ? 'border-[#3B82F6] bg-[#E0F2FE] scale-105'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <UserCircle2
                  className={`w-8 h-8 mx-auto mb-2 transition-all duration-300 ${
                    selectedRole === 'nurse' ? 'text-[#3B82F6]' : 'text-[#64748B]'
                  }`}
                />
                <p
                  className={`text-sm font-medium transition-colors duration-300 ${
                    selectedRole === 'nurse' ? 'text-[#3B82F6]' : 'text-[#64748B]'
                  }`}
                >
                  Nurse
                </p>
              </button>

              <button
                onClick={() => setSelectedRole('receptionist')}
                className={`p-4 rounded-xl border-2 transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${
                  selectedRole === 'receptionist'
                    ? 'border-[#FF9900] bg-[#FFF9DB] scale-105'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <Users
                  className={`w-8 h-8 mx-auto mb-2 transition-all duration-300 ${
                    selectedRole === 'receptionist' ? 'text-[#FF9900]' : 'text-[#64748B]'
                  }`}
                />
                <p
                  className={`text-sm font-medium transition-colors duration-300 ${
                    selectedRole === 'receptionist' ? 'text-[#FF9900]' : 'text-[#64748B]'
                  }`}
                >
                  Receptionist
                </p>
              </button>
            </div>
          </div>

          {/* Login form */}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-[#0F172A] mb-2 block">
                Username
              </label>
              <Input
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full transition-all duration-200 focus:ring-2 focus:ring-[#3B82F6]/20"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-[#0F172A] mb-2 block">
                Password
              </label>
              <Input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full transition-all duration-200 focus:ring-2 focus:ring-[#3B82F6]/20"
              />
            </div>

            <Button
              onClick={handleLogin}
              disabled={!selectedRole || !username || !password}
              className="w-full bg-gradient-to-r from-[#22C55E] to-[#3B82F6] text-white py-6 rounded-xl font-medium hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none"
            >
              Sign In
            </Button>
          </div>

          {onBackToHome && (
            <div className="text-center">
              <button
                onClick={onBackToHome}
                className="inline-flex items-center gap-1 text-sm text-[#64748B] hover:text-[#3B82F6] transition-colors duration-300 font-medium"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Home
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}