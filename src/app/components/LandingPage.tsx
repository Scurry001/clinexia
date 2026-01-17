import { Stethoscope, UserCircle2, Users } from 'lucide-react';
import { Button } from './ui/button';
import { useNavigate } from 'react-router-dom';

export function LandingPage() {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex flex-col items-center justify-center p-4">
            <div className="text-center space-y-4 mb-12 animate-in fade-in zoom-in duration-500">
                <div className="flex items-center justify-center gap-3 mb-4">
                    <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
                        <Stethoscope className="w-8 h-8 text-white" />
                    </div>
                </div>
                <h1 className="text-4xl font-bold text-slate-900 tracking-tight">Clinexia Healthcare</h1>
                <p className="text-lg text-slate-600 max-w-md mx-auto">
                    Advanced patient monitoring and management system for modern healthcare facilities.
                </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 w-full max-w-4xl">
                <RoleCard
                    icon={<UserCircle2 className="w-10 h-10 text-blue-600" />}
                    title="Doctor"
                    description="Access patient records, verify alerts, and manage treatments."
                    color="bg-blue-50 border-blue-100 hover:border-blue-300"
                    onClick={() => navigate('/login?role=doctor')}
                />

                <RoleCard
                    icon={<Users className="w-10 h-10 text-teal-600" />}
                    title="Nurse"
                    description="Monitor vitals, respond to alerts, and update patient status."
                    color="bg-teal-50 border-teal-100 hover:border-teal-300"
                    onClick={() => navigate('/login?role=nurse')}
                />

                <RoleCard
                    icon={<Users className="w-10 h-10 text-purple-600" />}
                    title="Receptionist"
                    description="Manage appointments, patient registration, and administrative tasks."
                    color="bg-purple-50 border-purple-100 hover:border-purple-300"
                    onClick={() => navigate('/login?role=receptionist')}
                />
            </div>
        </div>
    );
}

function RoleCard({ icon, title, description, color, onClick }: any) {
    return (
        <button
            onClick={onClick}
            className={`p-8 rounded-2xl border-2 text-left transition-all duration-300 hover:scale-105 hover:shadow-xl ${color} bg-white`}
        >
            <div className="mb-6">{icon}</div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">{title}</h3>
            <p className="text-slate-600">{description}</p>
        </button>
    );
}
