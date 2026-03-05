import { useEffect, useState } from 'react';
import { Users, BedDouble, Activity, TrendingUp } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Stats {
  totalPatients: number;
  activeAdmissions: number;
  availableRooms: number;
  todayAdmissions: number;
}

export function Dashboard({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [stats, setStats] = useState<Stats>({
    totalPatients: 0,
    activeAdmissions: 0,
    availableRooms: 0,
    todayAdmissions: 0,
  });
  const [recentAdmissions, setRecentAdmissions] = useState<any[]>([]);

  useEffect(() => {
    loadStats();
    loadRecentAdmissions();
  }, []);

  const loadStats = async () => {
    const { data: patients } = await supabase.from('patients').select('id');
    const { data: admissions } = await supabase
      .from('admissions')
      .select('id, admission_date')
      .eq('status', 'Admitted');
    const { data: rooms } = await supabase
      .from('rooms')
      .select('id')
      .eq('status', 'Available');

    const today = new Date().toISOString().split('T')[0];
    const todayAdmissions = admissions?.filter(a =>
      a.admission_date.startsWith(today)
    ).length || 0;

    setStats({
      totalPatients: patients?.length || 0,
      activeAdmissions: admissions?.length || 0,
      availableRooms: rooms?.length || 0,
      todayAdmissions,
    });
  };

  const loadRecentAdmissions = async () => {
    const { data } = await supabase
      .from('admissions')
      .select(`
        *,
        patients (full_name, patient_number),
        rooms (room_number, room_type)
      `)
      .order('admission_date', { ascending: false })
      .limit(5);
    setRecentAdmissions(data || []);
  };

  const statCards = [
    {
      title: 'Total Patients',
      value: stats.totalPatients,
      icon: Users,
      color: 'bg-blue-500',
      textColor: 'text-blue-700',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Active Admissions',
      value: stats.activeAdmissions,
      icon: Activity,
      color: 'bg-green-500',
      textColor: 'text-green-700',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Available Rooms',
      value: stats.availableRooms,
      icon: BedDouble,
      color: 'bg-orange-500',
      textColor: 'text-orange-700',
      bgColor: 'bg-orange-50',
    },
    {
      title: 'Today Admissions',
      value: stats.todayAdmissions,
      icon: TrendingUp,
      color: 'bg-purple-500',
      textColor: 'text-purple-700',
      bgColor: 'bg-purple-50',
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-600 mt-1">Welcome to DocPulse Patient Management System</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.title} className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">{stat.title}</p>
                  <p className="text-3xl font-bold text-slate-900 mt-2">{stat.value}</p>
                </div>
                <div className={`${stat.bgColor} p-3 rounded-lg`}>
                  <Icon className={`w-6 h-6 ${stat.textColor}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => onNavigate('admissions')}
              className="px-4 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
            >
              New Admission
            </button>
            <button
              onClick={() => onNavigate('patients')}
              className="px-4 py-3 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors"
            >
              Add Patient
            </button>
            <button
              onClick={() => onNavigate('rooms')}
              className="px-4 py-3 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors"
            >
              Manage Rooms
            </button>
            <button
              onClick={() => onNavigate('billing')}
              className="px-4 py-3 bg-slate-100 text-slate-700 rounded-lg font-medium hover:bg-slate-200 transition-colors"
            >
              View Bills
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Recent Admissions</h2>
          <div className="space-y-3">
            {recentAdmissions.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-4">No recent admissions</p>
            ) : (
              recentAdmissions.map((admission: any) => (
                <div key={admission.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div>
                    <p className="font-medium text-slate-900">{admission.patients?.full_name}</p>
                    <p className="text-xs text-slate-500">{admission.patients?.patient_number}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-700">{admission.rooms?.room_number}</p>
                    <p className="text-xs text-slate-500">{admission.rooms?.room_type}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
