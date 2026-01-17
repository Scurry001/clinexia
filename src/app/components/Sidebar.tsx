import { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Activity,
  Bell,
  Settings,
  Menu,
  X,
  Pill,
} from 'lucide-react';
import { cn } from '@/app/components/ui/utils';
import { useNavigate } from 'react-router-dom';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  userRole: 'doctor' | 'nurse';
}

const navItems = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'patients', label: 'Patients', icon: Users },
  { id: 'medications', label: 'Medications', icon: Pill },
  { id: 'reports', label: 'Reports', icon: FileText },
  { id: 'monitoring', label: 'Monitoring', icon: Activity },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ currentPage, onNavigate, userRole }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const toggleMobile = () => setMobileOpen(!mobileOpen);

  const handleNavigate = (page: string) => {
    onNavigate(page); // Keeps parent state in sync if needed, though mostly handled by router now
    setMobileOpen(false);
  };

  const SidebarContent = () => (
    <div
      className={cn(
        'flex flex-col h-full border-r',
        userRole === 'nurse'
          ? 'bg-gradient-to-b from-purple-100 to-purple-50 border-purple-200'
          : 'bg-white border-gray-200'
      )}
    >
      {/* Logo */}
      <div
        className={cn(
          'p-6 border-b',
          userRole === 'nurse' ? 'border-purple-200' : 'border-gray-200'
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center shadow-lg',
                userRole === 'nurse'
                  ? 'bg-gradient-to-br from-purple-500 to-teal-500'
                  : 'bg-gradient-to-br from-[#22C55E] to-[#3B82F6]'
              )}
            >
              <Activity className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-semibold text-[#0F172A]">Clinexia</h1>
          </div>
          <button
            onClick={toggleMobile}
            className="lg:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>
        <p
          className={cn(
            'text-xs font-semibold mt-1 capitalize',
            userRole === 'nurse' ? 'text-purple-600' : 'text-[#64748B]'
          )}
        >
          {userRole} Portal
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentPage === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handleNavigate(item.id)}
              className={cn(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all',
                isActive
                  ? userRole === 'nurse'
                    ? 'bg-gradient-to-r from-purple-100 to-teal-100 text-purple-700 shadow-md border-2 border-purple-300'
                    : 'bg-[#DCFCE7] text-[#22C55E] shadow-sm'
                  : 'text-[#64748B] hover:bg-gray-50'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* User info */}
      <div
        className={cn(
          'p-4 border-t',
          userRole === 'nurse' ? 'border-purple-200' : 'border-gray-200'
        )}
      >
        <div
          className={cn(
            'flex items-center gap-3 p-3 rounded-xl',
            userRole === 'nurse'
              ? 'bg-gradient-to-br from-purple-50 to-teal-50 border-2 border-purple-200'
              : 'bg-gray-50'
          )}
        >
          <div
            className={cn(
              'w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shadow-lg',
              userRole === 'nurse'
                ? 'bg-gradient-to-br from-purple-500 to-teal-500'
                : 'bg-gradient-to-br from-[#3B82F6] to-[#22C55E]'
            )}
          >
            {userRole === 'doctor' ? 'D' : 'N'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#0F172A] truncate">
              {userRole === 'doctor' ? 'Dr. Sarah Johnson' : 'Emily Chen'}
            </p>
            <p
              className={cn(
                'text-xs capitalize font-medium',
                userRole === 'nurse' ? 'text-purple-600' : 'text-[#64748B]'
              )}
            >
              {userRole}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={toggleMobile}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg border border-gray-200"
      >
        <Menu className="w-6 h-6 text-gray-600" />
      </button>

      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-64 h-screen fixed left-0 top-0 z-40">
        <SidebarContent />
      </aside>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={toggleMobile}
        />
      )}

      {/* Mobile sidebar */}
      <aside
        className={cn(
          'lg:hidden fixed left-0 top-0 h-screen w-64 z-50 transform transition-transform duration-300',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <SidebarContent />
      </aside>
    </>
  );
}