import { User, Lock, Shield, LogOut } from 'lucide-react';
import { Input } from '@/app/components/ui/input';
import { Button } from '@/app/components/ui/button';
import { useState } from 'react';

interface SettingsPageProps {
  userRole: 'doctor' | 'nurse' | 'receptionist' | null;
  onLogout: () => void;
}

export function SettingsPage({ userRole, onLogout }: SettingsPageProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const userName = userRole === 'doctor' ? 'Dr. Sarah Johnson' : userRole === 'nurse' ? 'Emily Chen' : 'Jessica Wong';
  const userEmail = userRole === 'doctor' ? 'sarah.johnson@clinexia.health' : userRole === 'nurse' ? 'emily.chen@clinexia.health' : 'jessica.wong@clinexia.health';

  const handlePasswordChange = () => {
    if (newPassword !== confirmPassword) {
      alert('Passwords do not match!');
      return;
    }
    if (newPassword.length < 8) {
      alert('Password must be at least 8 characters long!');
      return;
    }
    alert('Password changed successfully!');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-semibold text-[#0F172A] mb-2">
          Settings & Security
        </h1>
        <p className="text-[#64748B]">Manage your account and security settings</p>
      </div>

      {/* Profile Information */}
      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-[#E0F2FE] rounded-xl flex items-center justify-center">
            <User className="w-6 h-6 text-[#3B82F6]" />
          </div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Profile Information</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-[#0F172A] mb-2 block">
              Full Name
            </label>
            <Input
              type="text"
              value={userName}
              disabled
              className="h-12 rounded-xl bg-gray-50"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-[#0F172A] mb-2 block">
              Email Address
            </label>
            <Input
              type="email"
              value={userEmail}
              disabled
              className="h-12 rounded-xl bg-gray-50"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-[#0F172A] mb-2 block">
              Role
            </label>
            <div className="h-12 rounded-xl bg-gray-50 border border-gray-200 flex items-center px-4">
              <span className="capitalize font-medium text-[#0F172A]">{userRole}</span>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-[#0F172A] mb-2 block">
              Employee ID
            </label>
            <Input
              type="text"
              value={userRole === 'doctor' ? 'DOC-2024-001' : userRole === 'nurse' ? 'NUR-2024-015' : 'REC-2024-055'}
              disabled
              className="h-12 rounded-xl bg-gray-50"
            />
          </div>
        </div>
      </div>

      {/* Change Password */}
      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-[#DCFCE7] rounded-xl flex items-center justify-center">
            <Lock className="w-6 h-6 text-[#22C55E]" />
          </div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Change Password</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-[#0F172A] mb-2 block">
              Current Password
            </label>
            <Input
              type="password"
              placeholder="Enter current password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="h-12 rounded-xl"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-[#0F172A] mb-2 block">
              New Password
            </label>
            <Input
              type="password"
              placeholder="Enter new password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-12 rounded-xl"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-[#0F172A] mb-2 block">
              Confirm New Password
            </label>
            <Input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="h-12 rounded-xl"
            />
          </div>

          <Button
            onClick={handlePasswordChange}
            disabled={!currentPassword || !newPassword || !confirmPassword}
            className="w-full md:w-auto h-12 px-8 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#3B82F6] hover:opacity-90 transition-opacity text-white"
          >
            Update Password
          </Button>
        </div>
      </div>

      {/* Active Sessions */}
      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-orange-500" />
          </div>
          <h2 className="text-lg font-semibold text-[#0F172A]">Active Sessions</h2>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <p className="font-medium text-[#0F172A]">Current Session</p>
              <p className="text-sm text-[#64748B]">Chrome on Windows · Last active: Now</p>
            </div>
            <span className="text-xs font-medium px-3 py-1 bg-[#DCFCE7] text-[#22C55E] rounded-full">
              Active
            </span>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <p className="font-medium text-[#0F172A]">Mobile Device</p>
              <p className="text-sm text-[#64748B]">Safari on iPhone · Last active: 2 hours ago</p>
            </div>
            <button className="text-sm text-red-500 hover:text-red-600 font-medium">
              Revoke
            </button>
          </div>
        </div>
      </div>

      {/* Logout */}
      <div className="bg-white rounded-xl lg:rounded-2xl p-5 lg:p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
            <LogOut className="w-6 h-6 text-red-500" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A]">Sign Out</h2>
            <p className="text-sm text-[#64748B]">Sign out of your Clinexia account</p>
          </div>
        </div>
        <Button
          onClick={onLogout}
          className="w-full md:w-auto h-12 px-8 rounded-xl bg-red-500 hover:bg-red-600 text-white"
        >
          Sign Out
        </Button>
      </div>
    </div>
  );
}
