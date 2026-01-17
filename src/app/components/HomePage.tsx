import { useState } from 'react';
import { motion } from 'motion/react';
import { 
  ArrowRight,
  Stethoscope,
  Activity,
  FileText,
  ChevronDown,
  Database,
  LogIn,
  Shield,
  User,
} from 'lucide-react';

interface HomePageProps {
  onNavigateToLogin: (role?: 'doctor' | 'nurse' | 'receptionist') => void;
}

export function HomePage({ onNavigateToLogin }: HomePageProps) {
  const [showLoginDropdown, setShowLoginDropdown] = useState(false);

  return (
    <div 
      className="min-h-screen relative flex flex-col overflow-hidden bg-gradient-to-br from-slate-900 via-green-900 to-blue-900"
    >
      {/* 3D Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Animated Gradient Orbs */}
        <motion.div
          className="absolute top-0 left-0 w-[600px] h-[600px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(34, 197, 94, 0.3) 0%, transparent 70%)',
            filter: 'blur(60px)',
          }}
          animate={{
            x: [0, 100, 0],
            y: [0, 150, 0],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        
        <motion.div
          className="absolute top-1/4 right-0 w-[700px] h-[700px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.3) 0%, transparent 70%)',
            filter: 'blur(70px)',
          }}
          animate={{
            x: [0, -150, 0],
            y: [0, 100, 0],
            scale: [1.2, 1, 1.2],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
        
        <motion.div
          className="absolute bottom-0 left-1/3 w-[500px] h-[500px] rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(6, 182, 212, 0.25) 0%, transparent 70%)',
            filter: 'blur(50px)',
          }}
          animate={{
            x: [0, -100, 0],
            y: [0, -120, 0],
            scale: [1, 1.3, 1],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />

        {/* Floating 3D Spheres */}
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-4 h-4 rounded-full"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${
                i % 3 === 0 ? 'rgba(34, 197, 94, 0.6)' : 
                i % 3 === 1 ? 'rgba(59, 130, 246, 0.6)' : 
                'rgba(6, 182, 212, 0.6)'
              }, transparent)`,
              boxShadow: `0 0 20px ${
                i % 3 === 0 ? 'rgba(34, 197, 94, 0.4)' : 
                i % 3 === 1 ? 'rgba(59, 130, 246, 0.4)' : 
                'rgba(6, 182, 212, 0.4)'
              }`,
              left: `${(i * 7) % 100}%`,
              top: `${(i * 11) % 100}%`,
            }}
            animate={{
              y: [0, -30, 0],
              x: [0, Math.sin(i) * 20, 0],
              scale: [1, 1.5, 1],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{
              duration: 3 + i * 0.5,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.2,
            }}
          />
        ))}

        {/* Grid Pattern Overlay */}
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              linear-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px),
              linear-gradient(90deg, rgba(255, 255, 255, 0.05) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />

        {/* Radial Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
      </div>
      
      {/* Content wrapper */}
      <div className="relative z-10 flex flex-col min-h-screen">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-lg border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-blue-500 rounded-xl flex items-center justify-center shadow-lg">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold text-[#0F172A]">Clinexia</h1>
            </div>

            {/* Navigation */}
            <nav className="hidden md:flex items-center gap-6">
              <button className="text-sm font-semibold text-[#64748B] hover:text-green-600 transition-colors">
                About
              </button>
              <button className="text-sm font-semibold text-[#64748B] hover:text-green-600 transition-colors">
                Contact
              </button>
              <button className="text-sm font-semibold text-[#64748B] hover:text-green-600 transition-colors">
                Help
              </button>
              <div className="relative">
                {/* Login button removed */}
                {showLoginDropdown && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    <button
                      onClick={() => { onNavigateToLogin('doctor'); setShowLoginDropdown(false); }}
                      className="w-full text-left px-4 py-3 text-sm font-medium text-[#0F172A] hover:bg-green-50 transition-colors flex items-center gap-2"
                    >
                      <Stethoscope className="w-4 h-4 text-green-600" />
                      Login as Doctor
                    </button>
                    <button
                      onClick={() => { onNavigateToLogin('nurse'); setShowLoginDropdown(false); }}
                      className="w-full text-left px-4 py-3 text-sm font-medium text-[#0F172A] hover:bg-purple-50 transition-colors border-t border-gray-100 flex items-center gap-2"
                    >
                      <Activity className="w-4 h-4 text-purple-600" />
                      Login as Nurse
                    </button>
                    <button
                      onClick={() => { onNavigateToLogin('receptionist'); setShowLoginDropdown(false); }}
                      className="w-full text-left px-4 py-3 text-sm font-medium text-[#0F172A] hover:bg-blue-50 transition-colors border-t border-gray-100 flex items-center gap-2"
                    >
                      <User className="w-4 h-4 text-blue-600" />
                      Login as Receptionist
                    </button>
                  </div>
                )}
              </div>
            </nav>

            {/* Mobile Menu Button */}
            <div className="md:hidden relative">
              <button
                onClick={() => setShowLoginDropdown(!showLoginDropdown)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-xl font-semibold shadow-lg"
              >
                <LogIn className="w-4 h-4" />
                Login
              </button>
              {showLoginDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden z-50">
                  <button
                    onClick={() => { onNavigateToLogin('doctor'); setShowLoginDropdown(false); }}
                    className="w-full text-left px-4 py-3 text-sm font-medium text-[#0F172A] hover:bg-green-50 transition-colors flex items-center gap-2"
                  >
                    <Stethoscope className="w-4 h-4 text-green-600" />
                    Login as Doctor
                  </button>
                  <button
                    onClick={() => { onNavigateToLogin('nurse'); setShowLoginDropdown(false); }}
                    className="w-full text-left px-4 py-3 text-sm font-medium text-[#0F172A] hover:bg-purple-50 transition-colors border-t border-gray-100 flex items-center gap-2"
                  >
                    <Activity className="w-4 h-4 text-purple-600" />
                    Login as Nurse
                  </button>
                  <button
                    onClick={() => { onNavigateToLogin('receptionist'); setShowLoginDropdown(false); }}
                    className="w-full text-left px-4 py-3 text-sm font-medium text-[#0F172A] hover:bg-blue-50 transition-colors border-t border-gray-100 flex items-center gap-2"
                  >
                    <User className="w-4 h-4 text-blue-600" />
                    Login as Receptionist
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-16 w-full">
        {/* Hero Section */}
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left Side - Text Content */}
          <div className="animate-in fade-in slide-in-from-left-8 duration-700">
            <motion.h2 
              className="text-4xl lg:text-5xl xl:text-6xl font-bold text-white mb-6 leading-tight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              Welcome to{' '}
              <span className="bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
                Clinexia
              </span>
            </motion.h2>
            <motion.p 
              className="text-lg lg:text-xl text-gray-200 mb-8 leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              Smart, role-based healthcare monitoring for hospitals
            </motion.p>
            <motion.button
              onClick={() => onNavigateToLogin()}
              className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-xl font-semibold shadow-xl hover:shadow-2xl hover:scale-105 transition-all duration-300 text-lg"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Proceed to Login
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          </div>

          {/* Right Side - 3D Visual Element */}
          <motion.div 
            className="animate-in fade-in slide-in-from-right-8 duration-700"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1 }}
          >
            <div className="relative h-[400px] flex items-center justify-center">
              {/* 3D Card Stack */}
              <motion.div
                className="absolute w-64 h-80 bg-gradient-to-br from-green-500/20 to-blue-500/20 backdrop-blur-xl rounded-3xl border border-white/20 shadow-2xl"
                animate={{
                  rotateY: [0, 10, 0],
                  rotateX: [0, -5, 0],
                }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                style={{
                  transformStyle: 'preserve-3d',
                  perspective: '1000px',
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent rounded-3xl" />
                
                {/* Inner Content */}
                <div className="relative h-full flex flex-col items-center justify-center p-6">
                  <motion.div
                    animate={{
                      scale: [1, 1.1, 1],
                      rotate: [0, 5, 0],
                    }}
                    transition={{
                      duration: 4,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    className="w-20 h-20 bg-gradient-to-br from-green-400 to-blue-400 rounded-2xl flex items-center justify-center shadow-xl mb-4"
                  >
                    <Activity className="w-10 h-10 text-white" />
                  </motion.div>
                  <h3 className="text-white font-bold text-xl mb-2">Clinexia</h3>
                  <p className="text-gray-200 text-sm text-center">Healthcare Excellence</p>
                </div>
              </motion.div>

              {/* Floating Elements Around Card */}
              {[...Array(6)].map((_, i) => (
                <motion.div
                  key={i}
                  className="absolute w-3 h-3 bg-gradient-to-br from-green-400 to-blue-400 rounded-full"
                  style={{
                    left: `${50 + Math.cos(i * Math.PI / 3) * 150}px`,
                    top: `${50 + Math.sin(i * Math.PI / 3) * 150}px`,
                  }}
                  animate={{
                    y: [0, -20, 0],
                    opacity: [0.4, 1, 0.4],
                    scale: [1, 1.5, 1],
                  }}
                  transition={{
                    duration: 2 + i * 0.3,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: i * 0.2,
                  }}
                />
              ))}
            </div>
          </motion.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white/90 backdrop-blur-sm border-t border-gray-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-[#64748B] text-sm">
            <p className="mb-2">© 2025 Clinexia. All rights reserved.</p>
            <p>Smart healthcare management for modern hospitals</p>
          </div>
        </div>
      </footer>
      </div>
    </div>
  );
}