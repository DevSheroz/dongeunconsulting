import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { TariffMatrix } from '../../components/finance/TariffMatrix';
import { ShieldCheck, Users, Activity, Settings, Database, Plus, Trash2, Award } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { formatDate } from '../../utils/formatters';

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const centralData = useCentralData();

  const logs = centralData?.logs || [];
  const employees = centralData?.employees || [];
  const leads = centralData?.leads || [];
  const students = centralData?.students || [];
  const contracts = centralData?.contracts || [];

  const safeLogs = Array.isArray(logs) ? logs : [];
  const safeEmployees = Array.isArray(employees) ? employees : [];

  const [activeTab, setActiveTab] = useState<'users' | 'tariffs' | 'logs' | 'settings'>('users');

  return (
    <div className="space-y-6">
      {/* Admin Header */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-rose-400 font-bold text-xs uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4 text-rose-400" />
            <span>Tizim Super Admin Paneli</span>
          </div>
          <h2 className="text-xl font-black mt-1 text-white">DONG-EUN Boshqaruvi va Sozlamalari</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Foydalanuvchilar rollari, tariflar matritsasi va Supabase PostgreSQL xavfsizlik sozlamalari
          </p>
        </div>

        <div className="flex items-center gap-2 bg-rose-500/20 text-rose-300 px-3.5 py-1.5 rounded-full border border-rose-500/30 font-extrabold text-xs">
          <span>To‘liq Admin Ruxsati Faol</span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex border-b border-slate-200 space-x-2 bg-white px-4 rounded-t-xl">
        <button
          onClick={() => setActiveTab('users')}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'users' ? 'border-dongeun-royal text-dongeun-royal' : 'border-transparent text-slate-500'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Foydalanuvchilar & Rollar ({safeEmployees.length} Rol)</span>
        </button>

        <button
          onClick={() => setActiveTab('tariffs')}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'tariffs' ? 'border-dongeun-royal text-dongeun-royal' : 'border-transparent text-slate-500'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Tariflar Matritsasi</span>
        </button>

        <button
          onClick={() => setActiveTab('logs')}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'logs' ? 'border-dongeun-royal text-dongeun-royal' : 'border-transparent text-slate-500'
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>Tizim Activity Loglari</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeTab === 'settings' ? 'border-dongeun-royal text-dongeun-royal' : 'border-transparent text-slate-500'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>Supabase Bazasi Statusi</span>
        </button>
      </div>

      {/* Tab Contents */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase text-slate-800">Mavjud Tizim Xodimlari</h3>
            <Button variant="primary" size="sm" icon={<Plus className="w-4 h-4" />}>
              Yangi Xodim Yaratish
            </Button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
                <tr>
                  <th className="p-3">Username</th>
                  <th className="p-3">F.I.SH</th>
                  <th className="p-3">Tizim Roli</th>
                  <th className="p-3">Telefon</th>
                  <th className="p-3 text-right">Amallar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {safeEmployees.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="p-3 font-mono font-bold text-dongeun-royal">{u.username}</td>
                    <td className="p-3 font-semibold text-slate-900">{u.full_name}</td>
                    <td className="p-3">
                      <span className="bg-blue-100 text-blue-800 text-[10px] font-extrabold px-2 py-0.5 rounded border border-blue-200">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3 font-mono text-slate-500">{u.phone}</td>
                    <td className="p-3 text-right">
                      <Button variant="outline" size="sm">
                        Tahrirlash
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'tariffs' && <TariffMatrix />}

      {activeTab === 'logs' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-extrabold uppercase text-slate-800">Tizimning Barcha Loglari</h3>
          <div className="divide-y divide-slate-100">
            {safeLogs.map((log) => (
              <div key={log.id} className="py-2 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-dongeun-navy">{log.user_name}</span>
                  <span className="text-slate-600 ml-2">{log.action} ({log.entity})</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">{formatDate(log.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase">
            <Database className="w-4 h-4" />
            <span>Markaziy PostgreSQL Baza Sozlamalari</span>
          </div>
          <p className="text-xs text-slate-300">
            Supabase Single Source of Truth va Realtime sinxronizatsiya kanali faol holatda sozlangan.
          </p>
          <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-xs text-slate-400">
            <div>URL: {import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co'}</div>
            <div>STATUS: ONLINE & SYNCHRONIZED</div>
          </div>
        </div>
      )}
    </div>
  );
};
