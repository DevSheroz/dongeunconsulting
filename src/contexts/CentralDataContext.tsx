import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  Lead,
  Student,
  Contract,
  Payment,
  DocumentItem,
  RoadmapStage,
  ActivityLog,
  LeadStatus,
  NotificationItem,
  UserRole,
  StageStatus,
  FollowUp,
  University,
  Consultant,
  Expense,
  SalesScript,
  QuizQuestion,
} from '../types';
import {
  supabase,
  isSupabaseConfigured,
  createStaffUser,
  resetStaffPassword,
  updateStaffRole,
  deleteStaffUser,
  CreateUserInput,
  CreateUserResult,
  ProvisionableRole,
} from '../lib/supabase';
import { migrateLocalStores, purgeRetiredKeys, fetchCollection, upsertRow, deleteRow } from '../lib/cloudSync';
import { RealtimePostgresChangesPayload } from '@supabase/supabase-js';
import { OFFICIAL_ROADMAP_STAGES, OFFICIAL_DOCUMENT_TYPES, generateTempPassword } from '../utils/formatters';
import { useNotifications } from './NotificationContext';
import { useAuth } from './AuthContext';
import { isReadOnlyRole, READ_ONLY_MESSAGE } from '../lib/permissions';

/** How many activity_logs rows the periodic sync keeps in memory (newest first). */
const RECENT_LOG_LIMIT = 50;

/** Full re-sync interval while the tab is visible; realtime covers the gaps. */
const FALLBACK_SYNC_MS = 5 * 60 * 1000;
/** Focus/visibility events closer together than this share one sync. */
const MIN_RESYNC_GAP_MS = 10 * 1000;

/**
 * A student's 16 stages from whatever consulting_progress rows exist. A stage
 * with no row is 'Boshlanmagan' - the only default the table can back up. The
 * screen used to invent its own (stage 1 'Jarayonda', or stages derived from
 * "N-bosqich" in notes) that were never written, so they "reset" on reload.
 */
const fullRoadmap = (studentId: string, rows: RoadmapStage[] = []): RoadmapStage[] =>
  OFFICIAL_ROADMAP_STAGES.map((stageName, idx) => {
    const stageNum = idx + 1;
    const match = rows.find((st) => st && st.stage_number === stageNum);
    if (match) return match;
    return {
      id: `rm_${studentId}_${stageNum}`,
      student_id: studentId,
      stage_number: stageNum,
      stage_name: stageName,
      status: 'Boshlanmagan' as StageStatus,
      percentage: 0,
      updated_at: new Date().toISOString(),
    };
  });

/** Set only by convertLeadToStudent; see updateLeadStatus. */
const CONVERTED_STATUS: LeadStatus = 'Talabaga Aylantirildi';

/**
 * What a lead conversion produced. The window that started it shows the
 * outcome, so the operator only hands out credentials that actually work.
 */
export interface ConvertLeadResult {
  student: Student | null;
  /** True only when a new login account was created for the student. */
  accountCreated: boolean;
  /** Why no account was created, when one was expected. */
  accountError?: string;
  /** The lead matched a student who already existed; nothing new was made. */
  existing?: boolean;
}

export interface EmployeeRecord {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  username: string;
  password?: string;
  role: UserRole;
  specialization: string;
  status: 'Active' | 'Inactive';
  avatar_url?: string;
  created_at: string;
}

export interface TariffChangeRequest {
  id: string;
  student_id: string;
  student_name: string;
  old_package: string;
  new_package: string;
  new_price: string;
  numeric_price: number;
  reason?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requested_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

// Initial Mock Seed Data
// Seed arrays removed: every record the app renders is a database row.

interface CentralDataContextType {
  employees: EmployeeRecord[];
  leads: Lead[];
  students: Student[];
  contracts: Contract[];
  payments: Payment[];
  logs: ActivityLog[];
  /** Row count of activity_logs; `logs` holds only the newest RECENT_LOG_LIMIT. */
  logsTotal: number;
  tariffRequests: TariffChangeRequest[];
  universities: University[];
  consultants: Consultant[];
  followUps: FollowUp[];
  expenses: Expense[];
  salesScripts: SalesScript[];
  quizQuestions: QuizQuestion[];
  loading: boolean;
  saveEmployee: (empData: Omit<EmployeeRecord, 'id' | 'created_at'> & { id?: string }) => Promise<CreateUserResult>;
  deleteEmployee: (id: string) => Promise<CreateUserResult>;
  createUser: (input: CreateUserInput) => Promise<CreateUserResult>;
  resetPassword: (userId: string, password: string) => Promise<CreateUserResult>;
  refreshEmployees: () => Promise<void>;
  addLead: (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>, actorName?: string) => Promise<Lead>;
  updateLeadStatus: (leadId: string, newStatus: LeadStatus, actorName?: string) => Promise<void>;
  /** Local mirror of a column rename; the database already moved the leads (ON UPDATE CASCADE). */
  applyLeadStatusRename: (oldName: string, newName: string) => void;
  // Both are provided by the context but were never declared here, so every
  // consumer of them failed to typecheck.
  updateLead: (leadId: string, updatedData: Partial<Lead>, actorName?: string) => Promise<void>;
  deleteLead: (leadId: string, actorName?: string) => Promise<void>;
  convertLeadToStudent: (
    leadId: string,
    actorName?: string,
    customUsername?: string,
    customPassword?: string,
    customContractAmount?: number,
    customEmail?: string,
    customTariffName?: string
  ) => Promise<ConvertLeadResult>;
  getStudentRoadmap: (studentId: string) => RoadmapStage[];
  updateRoadmapStage: (studentId: string, stageNumber: number, newStatus: RoadmapStage['status'], percentage: number, actorName?: string) => void;
  getStudentDocuments: (studentId: string) => DocumentItem[];
  updateDocumentStatus: (studentId: string, docType: string, newStatus: DocumentItem['status'], notes?: string, actorName?: string, fileName?: string) => void;

  addPayment: (paymentData: Omit<Payment, 'id'>, actorName?: string) => Promise<CreateUserResult>;
  updateContract: (
    contractId: string,
    changes: Partial<Contract>,
    actorName?: string
  ) => Promise<CreateUserResult>;
  addFollowUp: (followUp: Omit<FollowUp, 'id' | 'created_at'>) => Promise<FollowUp>;
  updateFollowUp: (id: string, updates: Partial<FollowUp>) => Promise<void>;
  deleteFollowUp: (id: string) => Promise<void>;
  addExpense: (expenseData: Omit<Expense, 'id' | 'created_at'>) => void;
  updateExpense: (id: string, updatedData: Partial<Expense>, actorName?: string) => void;
  deleteExpense: (id: string, actorName?: string) => Promise<{ success: boolean; error?: string }>;
  addSalesScript: (scriptData: Omit<SalesScript, 'id'>, actorName?: string) => void;
  addQuizQuestion: (questionData: Omit<QuizQuestion, 'id'>, actorName?: string) => void;
  submitTariffChangeRequest: (studentId: string, studentName: string, oldPackage: string, newPackage: string, newPriceDisplay: string, numericPrice: number, reason?: string) => void;
  approveTariffChangeRequest: (requestId: string, reviewerName?: string) => Promise<CreateUserResult>;
  rejectTariffChangeRequest: (requestId: string, reviewerName?: string) => void;
  updateStudent: (updatedStudent: Student, actorName?: string) => Promise<void>;
  deleteStudent: (studentId: string, actorName?: string) => Promise<CreateUserResult>;
  logActivity: (userName: string, action: string, entity: string, entityId?: string, prev?: any, next?: any) => void;
}

const CentralDataContext = createContext<CentralDataContextType | undefined>(undefined);

export const CentralDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { addNotification } = useNotifications();

  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);

  const [leads, setLeads] = useState<Lead[]>([]);

  const [students, setStudents] = useState<Student[]>([]);

  const [contracts, setContracts] = useState<Contract[]>([]);

  const [payments, setPayments] = useState<Payment[]>([]);

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  // Ids already counted in logsTotal, so a row seen both locally and via realtime counts once.
  const seenLogIds = useRef(new Set<string>());

  const [tariffRequests, setTariffRequests] = useState<TariffChangeRequest[]>([]);

  const [roadmaps, setRoadmaps] = useState<Record<string, RoadmapStage[]>>({});

  const [documents, setDocuments] = useState<Record<string, DocumentItem[]>>({});

  /**
   * Removes a student and everything the database deletes with it (contracts,
   * payments, roadmap, documents - all ON DELETE CASCADE) from local state.
   * Used by this device's own delete and by the realtime DELETE from others.
   */
  const dropStudentLocally = useCallback((studentId: string) => {
    setStudents((prev) => (Array.isArray(prev) ? prev : []).filter((s) => s.id !== studentId));
    setContracts((prev) => (Array.isArray(prev) ? prev : []).filter((c) => c.student_id !== studentId));
    setPayments((prev) => (Array.isArray(prev) ? prev : []).filter((p) => p.student_id !== studentId));
    setRoadmaps((prev) => {
      if (!(studentId in prev)) return prev;
      const { [studentId]: _gone, ...rest } = prev;
      return rest;
    });
    setDocuments((prev) => {
      if (!(studentId in prev)) return prev;
      const { [studentId]: _gone, ...rest } = prev;
      return rest;
    });
  }, []);

  const [universities, setUniversities] = useState<University[]>([]);
  const { user } = useAuth();
  const [consultants, setConsultants] = useState<Consultant[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);

  const [expenses, setExpenses] = useState<Expense[]>([]);

  const [salesScripts, setSalesScripts] = useState<SalesScript[]>([]);

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);

  const [loading, setLoading] = useState(false);

  // Realtime Broadcast Channel & Window Storage Event Listener
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      try {
        if (e.key === 'dongeun_employees' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setEmployees(parsed);
        }
        if (e.key === 'dongeun_tariff_requests' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setTariffRequests(parsed);
        }
        if (e.key === 'dongeun_roadmaps' && e.newValue) {
          setRoadmaps(JSON.parse(e.newValue));
        }
        if (e.key === 'dongeun_documents' && e.newValue) {
          setDocuments(JSON.parse(e.newValue));
        }
        if (e.key === 'dongeun_payments' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setPayments(parsed);
        }
        if (e.key === 'dongeun_contracts' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setContracts(parsed);
        }
        if (e.key === 'dongeun_students' && e.newValue) {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setStudents(parsed);
        }
      } catch {}
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const logActivity = async (userName: string, action: string, entity: string, entityId?: string, prev?: any, next?: any) => {
    // The id is minted here so this local copy and the realtime echo an ADMIN
    // receives are the same row, now that the insert no longer reads it back.
    const newLog: ActivityLog = {
      id: crypto.randomUUID(),
      user_name: userName,
      action,
      entity,
      entity_id: entityId,
      prev_value: prev,
      new_value: next,
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const dbPayload: any = {
          id: newLog.id,
          user_name: userName,
          action,
          entity,
          entity_id: entityId ? String(entityId) : null,
          prev_value: prev ? prev : null,
          new_value: next ? next : null,
        };
        // No .select(): only ADMIN, DIRECTOR and ACCOUNTANT read activity_logs, so asking for the
        // row back made the whole insert fail (403) for every other role.
        const { error } = await supabase.from('activity_logs').insert([dbPayload]);
        if (error) console.error('[Supabase ERROR] Activity log insert failed:', error);
      } catch (err) {
        console.error('[Supabase Exception] Activity log insert exception:', err);
      }
    }

    setLogs((prevLogs) =>
      [newLog, ...(Array.isArray(prevLogs) ? prevLogs.filter((l) => l.id !== newLog.id) : [])].slice(0, RECENT_LOG_LIMIT)
    );
    if (!seenLogIds.current.has(newLog.id)) {
      seenLogIds.current.add(newLog.id);
      setLogsTotal((n) => n + 1);
    }
  };

  /** When the last "session expired" alert was shown, so a burst of refused writes alerts once. */
  const lastSessionAlert = useRef(0);

  /**
   * A write was refused. It used to be logged to the console only, while the
   * screen kept showing the change - so it looked saved until the next reload.
   * A 401 means this tab is sending requests with no session (it was signed out
   * elsewhere, or its refresh token was revoked): nothing it sends will be
   * saved, so sign it out locally and let the login page take over.
   */
  const reportSaveFailure = (what: string, error: any, status?: number) => {
    console.error(`[Supabase ERROR] ${what} failed:`, error);
    const text = `${error?.code || ''} ${error?.message || ''}`;
    if (status === 401 || /PGRST30[123]|JWT/i.test(text)) {
      if (Date.now() - lastSessionAlert.current > 5000) {
        lastSessionAlert.current = Date.now();
        alert('Sessiya tugagan - o‘zgarish saqlanmadi. Iltimos, tizimga qayta kiring.');
      }
      supabase?.auth.signOut({ scope: 'local' });
      return;
    }
    alert(`${what} saqlanmadi: ${error?.message || 'server bilan aloqa yo‘q'}. Qayta urinib ko‘ring.`);
  };

  // Save Employee with Automatic Cascading Updates Across All CRM Modules
  const saveEmployee = async (
    empData: Omit<EmployeeRecord, 'id' | 'created_at'> & { id?: string }
  ): Promise<CreateUserResult> => {
    let oldEmp: EmployeeRecord | undefined;
    if (empData.id) {
      oldEmp = employees.find((e) => e.id === empData.id);
    }

    // A role change goes through admin-update-role: the column is not writable
    // from the browser, so without this the dropdown would update local state
    // and revert on reload. The function re-checks that the caller is an ADMIN
    // and refuses to remove the last one.
    if (empData.id && oldEmp && empData.role !== oldEmp.role) {
      const roleResult = await updateStaffRole(empData.id, empData.role as ProvisionableRole);
      if (!roleResult.success) {
        console.error('[Sync] Rolni o‘zgartirishda xatolik:', roleResult.error);
        return roleResult;
      }
      // Becoming a CONSULTANT creates a consultants row server-side; load it
      // now rather than at the next sync, so they can be assigned students.
      if (empData.role === 'CONSULTANT' && isSupabaseConfigured() && supabase) {
        const { data: dbCons } = await supabase.from('consultants').select('*');
        if (dbCons) setConsultants(dbCons as Consultant[]);
      }
    }

    // Persist the profile fields before touching local state - previously only
    // the position was sent, so name/phone/username reverted on reload.
    // `email` is left out on purpose: it is the login in auth.users, which
    // this update cannot reach. `.select()` makes an update that RLS filtered
    // to zero rows visible instead of a silent no-op.
    let saved: Partial<EmployeeRecord> = {};
    if (empData.id && isSupabaseConfigured() && supabase) {
      const { data, error } = await supabase
        .from('users')
        .update({
          full_name: empData.full_name,
          phone: empData.phone,
          username: empData.username,
          specialization: empData.specialization,
          updated_at: new Date().toISOString(),
        })
        .eq('id', empData.id)
        .select('id, full_name, phone, username, specialization');
      if (error || !data || data.length === 0) {
        const message =
          error?.code === '23505'
            ? 'Bu login (username) allaqachon band.'
            : error?.message || 'Yangilash uchun ruxsat yo‘q yoki xodim topilmadi.';
        console.error('[Sync] Xodim ma’lumotlarini saqlashda xatolik:', error || data);
        return { success: false, error: message };
      }
      saved = {
        full_name: data[0].full_name ?? empData.full_name,
        phone: data[0].phone ?? empData.phone,
        username: data[0].username ?? empData.username,
        specialization: data[0].specialization ?? empData.specialization,
      };
    }

    const newEmpId = empData.id || 'emp_' + Date.now();
    const updatedEmpRecord: EmployeeRecord = {
      ...empData,
      ...saved,
      id: newEmpId,
      created_at: oldEmp ? oldEmp.created_at : new Date().toISOString(),
    };

    // Update employees state
    setEmployees((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      if (empData.id) {
        return safe.map((e) => (e.id === empData.id ? updatedEmpRecord : e));
      }
      return [updatedEmpRecord, ...safe];
    });

    // CASCADING UPDATE: If full_name or role changed, propagate across all CRM modules!
    const oldName = oldEmp ? oldEmp.full_name : '';
    const newName = empData.full_name;

    if (newName && oldName && oldName !== newName) {
      // 1. Update Leads responsible_name
      setLeads((prev) =>
        (Array.isArray(prev) ? prev : []).map((l) => {
          if (l.responsible_name === oldName || l.responsible_name?.includes(oldName)) {
            return { ...l, responsible_name: newName };
          }
          return l;
        })
      );

      // 2. Update Students consultant_name
      setStudents((prev) =>
        (Array.isArray(prev) ? prev : []).map((s) => {
          if (s.consultant_name === oldName || s.consultant_name?.includes(oldName)) {
            return { ...s, consultant_name: newName };
          }
          return s;
        })
      );

      // 3. Rename the consultant on their groups, server-side so every device sees it.
      (async () => {
        const dbGroups = await fetchCollection<any>('groups');
        for (const g of dbGroups || []) {
          const matches = g.consultant_name === oldName || g.consultant_name?.includes(oldName);
          if (matches) await upsertRow('groups', { ...g, consultant_name: newName });
        }
      })();

      // 4. Update Logs user_name
      setLogs((prev) =>
        (Array.isArray(prev) ? prev : []).map((log) => {
          if (log.user_name === oldName || (oldName && log.user_name?.includes(oldName))) {
            return { ...log, user_name: newName };
          }
          return log;
        })
      );
    }

    // Refresh the cached session only when the signed-in person edited
    // themselves. This used to match on username, name or merely the role,
    // so editing another admin rewrote your own session with their details.
    if (empData.id) {
      try {
        const savedAuth = localStorage.getItem('dongeun_auth_user');
        if (savedAuth && savedAuth !== 'undefined') {
          const parsedAuth = JSON.parse(savedAuth);
          if (parsedAuth && parsedAuth.id === empData.id) {
            const updatedAuth = {
              ...parsedAuth,
              full_name: newName,
              role: empData.role,
              phone: empData.phone,
              email: empData.email,
            };
            localStorage.setItem('dongeun_auth_user', JSON.stringify(updatedAuth));
            window.dispatchEvent(new Event('dongeun_user_updated'));
          }
        }
      } catch {}
    }

    logActivity(
      'Admin',
      oldEmp ? `Xodim Ma'lumotlari Yangilandi: ${empData.full_name}` : `Yangi Xodim Yaratildi: ${empData.full_name}`,
      'Employees',
      newEmpId,
      oldEmp,
      updatedEmpRecord
    );
    return { success: true };
  };

  /**
   * public.users is the authoritative staff list once Supabase is connected -
   * localStorage only ever held browser-local ghosts that could not log in.
   * `specialization` (MUTAXASSISLIK / LAVOZIMI) is read from public.users;
   * there is no status column, so that one is a cosmetic default.
   */
  const refreshEmployees = useCallback(async () => {
    if (!isSupabaseConfigured() || !supabase) return;
    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) {
        console.error('[Sync] Xodimlar ro‘yxatini olishda xatolik:', error);
        return;
      }
      if (Array.isArray(data)) {
        setEmployees(
          data.map((u: any) => ({
            id: u.id,
            full_name: u.full_name || '',
            phone: u.phone || '',
            email: u.email || '',
            username: u.username || '',
            role: u.role,
            specialization: u.specialization || '-',
            status: 'Active' as const,
            avatar_url: u.avatar_url || undefined,
            created_at: u.created_at || new Date().toISOString(),
          }))
        );
      }
    } catch (err) {
      console.error('[Sync] Xodimlar ro‘yxati istisnosi:', err);
    }
  }, []);

  /**
   * Creates a genuinely loginable account. Unlike saveEmployee this reaches the
   * server: the Edge Function creates the auth.users credential AND the
   * public.users profile, so the person can sign in from any device.
   */
  const createUser = useCallback(
    async (input: CreateUserInput): Promise<CreateUserResult> => {
      const result = await createStaffUser(input);
      if (result.success) {
        await refreshEmployees();
        logActivity('ADMIN', `Yangi foydalanuvchi yaratildi: ${input.full_name} (${input.role})`, 'Users', result.user?.id);
        addNotification({
          target_role: 'ADMIN',
          title: 'Foydalanuvchi yaratildi',
          message: `${input.full_name} (${input.role}) tizimga kira oladi.`,
          type: 'success',
        });
      }
      return result;
    },
    [refreshEmployees, addNotification]
  );

  /**
   * Changes an employee's real login password. saveEmployee cannot do this -
   * it only touches profile fields, so a password typed into the edit form
   * used to go nowhere.
   */
  const resetPassword = useCallback(
    async (userId: string, password: string): Promise<CreateUserResult> => {
      const result = await resetStaffPassword(userId, password);
      if (result.success) {
        const emp = (Array.isArray(employees) ? employees : []).find((e) => e.id === userId);
        logActivity('ADMIN', `Parol almashtirildi: ${emp?.full_name || userId}`, 'Users', userId);
      }
      return result;
    },
    [employees]
  );

  /**
   * Deletes the account for real (credential + profile), not just from this
   * browser's list. Previously this only filtered local state, so the person
   * reappeared on the next load and - more importantly - could still log in.
   */
  const deleteEmployee = async (id: string): Promise<CreateUserResult> => {
    const emp = (Array.isArray(employees) ? employees : []).find((e) => e.id === id);

    if (!isSupabaseConfigured() || !supabase) {
      setEmployees((prev) => (Array.isArray(prev) ? prev : []).filter((e) => e.id !== id));
      return { success: true };
    }

    const result = await deleteStaffUser(id);
    if (!result.success) {
      addNotification({
        target_role: 'ADMIN',
        title: 'O‘chirilmadi',
        message: result.error || 'Foydalanuvchini o‘chirib bo‘lmadi.',
        type: 'error',
      });
      return result;
    }

    setEmployees((prev) => (Array.isArray(prev) ? prev : []).filter((e) => e.id !== id));
    // Mirror what the database cascades: the consultants row goes with the
    // user, and their students' consultant_id is SET NULL.
    const goneConsultantIds = new Set(
      (Array.isArray(consultants) ? consultants : []).filter((c) => c.user_id === id).map((c) => c.id)
    );
    if (goneConsultantIds.size > 0) {
      setConsultants((prev) => (Array.isArray(prev) ? prev : []).filter((c) => !goneConsultantIds.has(c.id)));
      setStudents((prev) =>
        (Array.isArray(prev) ? prev : []).map((s) =>
          s.consultant_id && goneConsultantIds.has(s.consultant_id)
            ? { ...s, consultant_id: undefined, consultant_name: undefined }
            : s
        )
      );
    }
    if (emp) {
      logActivity('Admin', `Xodim O'chirildi: ${emp.full_name}`, 'Employees', id, emp, null);
    }
    // Re-read the list so it matches the server even if this browser's copy
    // had drifted.
    await refreshEmployees();
    return result;
  };

  /**
   * Supabase Initial Fetch & Realtime Synchronization Listener
   *
   * Keyed on the signed-in user. It used to run once, when the page first
   * opened - which is normally on /login, signed out - so RLS returned nothing
   * and the stores loaded only here (staff, expenses, tariff requests,
   * scripts, quizzes) stayed empty until a manual reload. For the same reason
   * one person's data survived in memory after they logged out and someone
   * else logged in. Now every sign-in, sign-out or account switch starts from
   * empty state and loads again as the new user.
   */
  const userId = user?.id ?? null;
  // Sales scripts are staff-only under RLS; a student's request would only
  // ever come back empty, so it is not sent.
  const isStudent = user?.role === 'STUDENT';
  useEffect(() => {
    setEmployees([]);
    setLeads([]);
    setStudents([]);
    setContracts([]);
    setPayments([]);
    setLogs([]);
    setLogsTotal(0);
    seenLogIds.current.clear();
    setTariffRequests([]);
    setRoadmaps({});
    setDocuments({});
    setUniversities([]);
    setConsultants([]);
    setFollowUps([]);
    setExpenses([]);
    setSalesScripts([]);
    setQuizQuestions([]);

    // Signed out: RLS would return nothing anyway, so don't ask.
    if (!isSupabaseConfigured() || !supabase || !userId) return;

    const fetchInitialDataFromSupabase = async () => {
      // A missing session means signed out. This previously tried to sign in
      // with a shared hardcoded password and, failing that, called signUp() -
      // which minted unconfirmed accounts and exhausted the email quota.
      // AuthContext owns the session now; the queries below simply return
      // nothing under RLS when there isn't one.

      setLoading(true);
      try {
        // 1. Fetch Leads from Supabase PostgreSQL
        const { data: dbLeads, error: leadsErr } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
        if (leadsErr) {
          console.error('[Supabase Sync ERROR] Fetching leads failed:', leadsErr);
        } else if (dbLeads) {
          setLeads(dbLeads as Lead[]);
        }

        // 2. Fetch Students
        const { data: dbStudents, error: stErr } = await supabase.from('students').select('*').order('created_at', { ascending: false });
        if (stErr) {
          console.error('[Supabase Sync ERROR] Fetching students failed:', stErr);
        } else if (dbStudents) {
          setStudents(dbStudents as Student[]);
        }

        // 3. Fetch Contracts
        const { data: dbContracts, error: cErr } = await supabase.from('contracts').select('*').order('created_at', { ascending: false });
        if (cErr) {
          console.error('[Supabase Sync ERROR] Fetching contracts failed:', cErr);
        } else if (dbContracts) {
          setContracts(dbContracts as Contract[]);
        }

        // 4. Fetch Payments
        const { data: dbPayments, error: pErr } = await supabase.from('payments').select('*').order('created_at', { ascending: false });
        if (pErr) {
          console.error('[Supabase Sync ERROR] Fetching payments failed:', pErr);
        } else if (dbPayments) {
          setPayments(dbPayments as Payment[]);
        }

        // 5. Fetch Activity Logs - only the newest few plus the total. The table is
        // append-only and never pruned, so fetching all of it on every sync grew
        // without bound; /admin/activity pages through the rest server-side.
        const { data: dbLogs, error: logErr, count: logCount } = await supabase
          .from('activity_logs')
          .select('*', { count: 'exact' })
          .order('created_at', { ascending: false })
          .limit(RECENT_LOG_LIMIT);
        if (logErr) {
          console.error('[Supabase Sync ERROR] Fetching activity_logs failed:', logErr);
        } else if (dbLogs) {
          setLogs(dbLogs as ActivityLog[]);
          setLogsTotal(logCount ?? dbLogs.length);
          (dbLogs as ActivityLog[]).forEach((l) => seenLogIds.current.add(l.id));
        }

        // 6. Fetch Follow-Ups
        const { data: dbFollowUps, error: fuErr } = await supabase.from('follow_ups').select('*').order('created_at', { ascending: false });
        if (fuErr) {
          console.error('[Supabase Sync ERROR] Fetching follow_ups failed:', fuErr);
        } else if (dbFollowUps) {
          setFollowUps(dbFollowUps as FollowUp[]);
        }

        // 7. Audit & Update Consultant record (Sardor Rahimov -> Botirali Kholikov) specifically in public.consultants
        try {
          const { error: cUpErr } = await supabase
            .from('consultants')
            .update({ full_name: 'Botirali Kholikov' })
            .eq('full_name', 'Sardor Rahimov');
          if (cUpErr) console.warn('[Supabase Warning] Consultant update warning:', cUpErr);
        } catch (e) {}

        const { data: dbCons, error: consErr } = await supabase.from('consultants').select('*');
        if (consErr) {
          console.error('[Supabase Sync ERROR] Fetching consultants failed:', consErr);
        } else if (dbCons && dbCons.length > 0) {
          setConsultants(dbCons as Consultant[]);
        }

        // 8. Fetch Universities. The catalogue is reference data owned by
        // the database; the app carries no copy of it.
        const { data: dbUni, error: uniErr } = await supabase
          .from('universities')
          .select('*')
          .order('number', { ascending: true });
        if (uniErr) {
          console.error('[Supabase Sync ERROR] Fetching universities failed:', uniErr);
        } else if (dbUni) {
          setUniversities(dbUni as University[]);
        }

        // 9. Fetch Consulting Progress (16-Stage Roadmap) for Multi-Device (Phone <-> PC) Sync
        const { data: dbProgress, error: progErr } = await supabase.from('consulting_progress').select('*');
        if (progErr) {
          console.error('[Supabase Sync ERROR] Fetching consulting_progress failed:', progErr);
        } else if (dbProgress && dbProgress.length > 0) {
          const grouped: Record<string, RoadmapStage[]> = {};
          dbProgress.forEach((row: any) => {
            if (!grouped[row.student_id]) grouped[row.student_id] = [];
            grouped[row.student_id].push({
              id: row.id || `rm_${row.student_id}_${row.stage_number}`,
              student_id: row.student_id,
              stage_number: Number(row.stage_number),
              stage_name: row.stage_name || `Bosqich ${row.stage_number}`,
              status: row.status,
              percentage: Number(row.percentage || 0),
              updated_at: row.updated_at || new Date().toISOString(),
            });
          });

          setRoadmaps((prev) => {
            const next = { ...prev };
            Object.keys(grouped).forEach((sId) => {
              next[sId] = fullRoadmap(sId, grouped[sId]);
            });
            return next;
          });
        }
        /**
         * 9b. Fetch the document checklist.
         *
         * This read did not exist. setDocuments() was only ever called by
         * updateDocumentStatus(), so the map started empty on every load and
         * getStudentDocuments() fell back to synthesising all 14 entries as
         * 'Required'. A consultant's ticks reached the table but nobody ever
         * read them back: the student saw 0/14, and the consultant's own
         * screen reverted on refresh.
         */
        const { data: dbDocs, error: docsErr } = await supabase.from('documents').select('*');
        if (docsErr) {
          console.error('[Supabase Sync ERROR] Fetching documents failed:', docsErr);
        } else if (dbDocs && dbDocs.length > 0) {
          const groupedDocs: Record<string, DocumentItem[]> = {};
          dbDocs.forEach((row: any) => {
            if (!row?.student_id) return;
            if (!groupedDocs[row.student_id]) groupedDocs[row.student_id] = [];
            groupedDocs[row.student_id].push({
              id: row.id,
              student_id: row.student_id,
              doc_type: row.doc_type,
              status: row.status,
              file_name: row.file_url || undefined,
              file_url: row.file_url || undefined,
              notes: row.notes || undefined,
              updated_at: row.updated_at || new Date().toISOString(),
            });
          });
          setDocuments((prev) => ({ ...prev, ...groupedDocs }));
        }
      } catch (err) {
        console.error('[Supabase Sync Exception] Initial load failed:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialDataFromSupabase();
    refreshEmployees();

    /**
     * The four stores below had no table until now, so this browser may be
     * holding the only copy. Upload before reading, or the fetch would return
     * an empty table and overwrite good local data with nothing.
     */
    const syncCloudOnlyStores = async () => {
      await migrateLocalStores();

      const [dbRequests, dbExpenses, dbScripts, dbQuizzes] = await Promise.all([
        fetchCollection<TariffChangeRequest>('tariff_requests'),
        fetchCollection<Expense>('expenses'),
        isStudent ? Promise.resolve(null) : fetchCollection<SalesScript>('sales_scripts'),
        fetchCollection<QuizQuestion>('quiz_questions'),
      ]);

      /**
       * Only a non-empty result replaces local state. null means the read
       * failed, and [] means the table is still empty - which during this
       * table is genuinely empty. That distinction is only safe because
       * migrateLocalStores() is awaited above: by this point anything this
       * browser was the last holder of has already been uploaded, so an empty
       * result means empty, not "not migrated yet".
       */
      if (dbRequests) setTariffRequests(dbRequests);
      if (dbExpenses) setExpenses(dbExpenses);
      if (dbScripts) setSalesScripts(dbScripts);
      if (dbQuizzes) setQuizQuestions(dbQuizzes);

      // Only now, with everything safely server-side, clear the old keys.
      purgeRetiredKeys();
    };
    syncCloudOnlyStores();

    // 10. Fallback sync. Realtime carries changes as they happen; this only
    // catches what it cannot: tables without a realtime handler, and anything
    // missed while the tab was hidden or offline. It ran every 3 seconds,
    // refetching nine tables per open tab (~20 requests a minute each), which
    // used most of the free plan's egress. Hidden tabs do not poll at all; a tab
    // that becomes visible or regains focus syncs at once.
    let realtimeDropped = false;
    let lastSync = Date.now();
    const syncNow = () => {
      // Focus and visibilitychange usually fire together; one sync is enough.
      if (Date.now() - lastSync < MIN_RESYNC_GAP_MS) return;
      lastSync = Date.now();
      fetchInitialDataFromSupabase();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') syncNow();
    };

    // 11. Realtime Subscriptions for PostgreSQL tables
    const channel = supabase
      .channel('public-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'leads' }, (payload: RealtimePostgresChangesPayload<Lead>) => {
        if (payload.eventType === 'INSERT') {
          const newLead = payload.new as Lead;
          setLeads((prev) => [newLead, ...(Array.isArray(prev) ? prev.filter((l) => l.id !== newLead.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedLead = payload.new as Lead;
          setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === updatedLead.id ? updatedLead : l)));
        } else if (payload.eventType === 'DELETE') {
          const deletedId = (payload.old as Lead).id;
          setLeads((prev) => (Array.isArray(prev) ? prev : []).filter((l) => l.id !== deletedId));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'students' }, (payload: RealtimePostgresChangesPayload<Student>) => {
        if (payload.eventType === 'INSERT') {
          const newStudent = payload.new as Student;
          setStudents((prev) => [newStudent, ...(Array.isArray(prev) ? prev.filter((s) => s.id !== newStudent.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedStudent = payload.new as Student;
          setStudents((prev) => (Array.isArray(prev) ? prev : []).map((s) => (s.id === updatedStudent.id ? updatedStudent : s)));
        } else if (payload.eventType === 'DELETE') {
          // Without this a student deleted on one device stayed on every other
          // until the next full sync, so each person seemed to have to delete
          // it themselves. The row's contracts, payments, roadmap and documents
          // go with it (ON DELETE CASCADE), so they leave local state too.
          const delId = (payload.old as Student)?.id;
          if (delId) dropStudentLocally(delId);
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contracts' }, (payload: RealtimePostgresChangesPayload<Contract>) => {
        if (payload.eventType === 'INSERT') {
          const newContract = payload.new as Contract;
          setContracts((prev) => [newContract, ...(Array.isArray(prev) ? prev.filter((c) => c.id !== newContract.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedContract = payload.new as Contract;
          setContracts((prev) => (Array.isArray(prev) ? prev : []).map((c) => (c.id === updatedContract.id ? updatedContract : c)));
        } else if (payload.eventType === 'DELETE') {
          const delId = (payload.old as Contract)?.id;
          if (delId) setContracts((prev) => (Array.isArray(prev) ? prev : []).filter((c) => c.id !== delId));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, (payload: RealtimePostgresChangesPayload<Payment>) => {
        if (payload.eventType === 'INSERT') {
          const newPayment = payload.new as Payment;
          setPayments((prev) => [newPayment, ...(Array.isArray(prev) ? prev.filter((p) => p.id !== newPayment.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedPayment = payload.new as Payment;
          setPayments((prev) => (Array.isArray(prev) ? prev : []).map((p) => (p.id === updatedPayment.id ? updatedPayment : p)));
        } else if (payload.eventType === 'DELETE') {
          const delId = (payload.old as Payment)?.id;
          if (delId) setPayments((prev) => (Array.isArray(prev) ? prev : []).filter((p) => p.id !== delId));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'follow_ups' }, (payload: RealtimePostgresChangesPayload<FollowUp>) => {
        if (payload.eventType === 'INSERT') {
          const newFu = payload.new as FollowUp;
          setFollowUps((prev) => [newFu, ...(Array.isArray(prev) ? prev.filter((f) => f.id !== newFu.id) : [])]);
        } else if (payload.eventType === 'UPDATE') {
          const updatedFu = payload.new as FollowUp;
          setFollowUps((prev) => (Array.isArray(prev) ? prev : []).map((f) => (f.id === updatedFu.id ? updatedFu : f)));
        } else if (payload.eventType === 'DELETE') {
          const delId = (payload.old as FollowUp).id;
          setFollowUps((prev) => (Array.isArray(prev) ? prev : []).filter((f) => f.id !== delId));
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'consulting_progress' }, (payload: RealtimePostgresChangesPayload<any>) => {
        const row = payload.new as any;
        if (row && row.student_id) {
          const sId = row.student_id;
          const stageNum = Number(row.stage_number);
          setRoadmaps((prev) => {
            // Built out to 16 first: a student with no rows yet has no entry,
            // and mapping over nothing dropped the change.
            const current = fullRoadmap(sId, prev[sId]);
            const updated = current.map((st) =>
              st.stage_number === stageNum
                ? { ...st, id: row.id || st.id, status: row.status, percentage: Number(row.percentage || 0), updated_at: row.updated_at }
                : st
            );
            return { ...prev, [sId]: updated };
          });
        }
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'documents' }, (payload: RealtimePostgresChangesPayload<any>) => {
        // So a student watching their checklist sees a tick land without
        // having to reload.
        const row = payload.new as any;
        if (!row?.student_id || !row?.doc_type) return;
        const sId = row.student_id;
        setDocuments((prev) => {
          const current = prev[sId] || [];
          const withoutIt = current.filter((d) => d.doc_type !== row.doc_type);
          return {
            ...prev,
            [sId]: [
              ...withoutIt,
              {
                id: row.id,
                student_id: sId,
                doc_type: row.doc_type,
                status: row.status,
                file_name: row.file_url || undefined,
                file_url: row.file_url || undefined,
                notes: row.notes || undefined,
                updated_at: row.updated_at || new Date().toISOString(),
              },
            ],
          };
        });
      })
      // ADMIN, DIRECTOR and ACCOUNTANT only under RLS; other roles receive nothing here. Deletions
      // (the nightly retention job) are left to the next full sync.
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'activity_logs' }, (payload: RealtimePostgresChangesPayload<ActivityLog>) => {
        const row = payload.new as ActivityLog;
        if (!row?.id) return;
        // Our own entries arrive here too, after logActivity() has already
        // counted them.
        if (seenLogIds.current.has(row.id)) return;
        seenLogIds.current.add(row.id);
        setLogsTotal((n) => n + 1);
        setLogs((prev) => [row, ...(Array.isArray(prev) ? prev : [])].slice(0, RECENT_LOG_LIMIT));
      })
      .subscribe((status: string) => {
        // Realtime does not replay what happened while the socket was down, so
        // a reconnect is followed by a full sync. The first SUBSCRIBED is the
        // initial connection, already covered by the load above.
        if (status === 'SUBSCRIBED') {
          if (realtimeDropped) syncNow();
          realtimeDropped = false;
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          realtimeDropped = true;
        }
      });

    window.addEventListener('focus', syncNow);
    document.addEventListener('visibilitychange', handleVisibility);
    const syncInterval = setInterval(() => {
      if (document.visibilityState === 'visible') syncNow();
    }, FALLBACK_SYNC_MS);

    return () => {
      window.removeEventListener('focus', syncNow);
      document.removeEventListener('visibilitychange', handleVisibility);
      clearInterval(syncInterval);
      supabase.removeChannel(channel);
    };
    // refreshEmployees and the setters are stable; userId is the only trigger.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, isStudent]);

  const addLead = async (leadData: Omit<Lead, 'id' | 'created_at' | 'updated_at'>, actorName: string = 'Operator'): Promise<Lead> => {
    const VALID_LEAD_SOURCES = ['Call Center', 'Instagram', 'Telegram', 'Tavsiya', 'Website', 'Boshqa', 'Other', 'Referral', 'Friend', 'Acquaintance', 'Banner', 'Unknown'];
    const sanitizedLeadSource = leadData.lead_source && VALID_LEAD_SOURCES.includes(leadData.lead_source) ? leadData.lead_source : 'Website';

    // 1. Prepare sanitized DB payload
    const dbPayload: any = {
      first_name: leadData.first_name,
      last_name: leadData.last_name,
      phone: leadData.phone,
      telegram: leadData.telegram || null,
      dob: leadData.dob || null,
      interested_program: leadData.interested_program,
      topik_level: leadData.topik_level || 'Yo‘q',
      ska_level: leadData.ska_level || 'Yo‘q',
      ielts_score: leadData.ielts_score || 'Yo‘q',
      desired_university: leadData.desired_university || null,
      desired_universities: leadData.desired_universities || [],
      desired_university_ids: leadData.desired_university_ids || [],
      desired_major: leadData.desired_major || null,
      lead_source: sanitizedLeadSource,
      // A new lead cannot start out converted (see updateLeadStatus).
      status: leadData.status && leadData.status !== CONVERTED_STATUS ? leadData.status : 'Yangi Murojaat',
      responsible_name: leadData.responsible_name || actorName,
      notes: leadData.notes || null,
      call_attempts: Array.isArray(leadData.call_attempts) ? leadData.call_attempts : [],
    };

    let createdRecord: Lead = {
      ...leadData,
      id: 'l_' + Date.now(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured() && supabase) {
      let dbInsertError: any = null;

      try {
        // Attempt insert with .select() for authenticated users
        const { data, error } = await supabase.from('leads').insert([dbPayload]).select();
        if (error) {
          // Expected for the public survey: anon may insert but not read back,
          // so retry as a pure insert (satisfies the anon INSERT policy).
          const { error: insertOnlyErr } = await supabase.from('leads').insert([dbPayload]);
          if (insertOnlyErr) dbInsertError = insertOnlyErr;
        } else if (data && data.length > 0) {
          createdRecord = data[0] as Lead;
        }
      } catch (err: any) {
        dbInsertError = err;
      }

      if (dbInsertError) {
        console.error('[Supabase Sync ERROR] Failed to insert lead into public.leads:', dbInsertError);
        throw new Error(dbInsertError.message || dbInsertError.details || 'Lid saqlanmadi');
      }
    }

    setLeads((prev) => [createdRecord, ...(Array.isArray(prev) ? prev.filter((l) => l.id !== createdRecord.id) : [])]);
    
    try {
      logActivity(actorName, 'Yangi Lead Yaratildi', 'Leads', createdRecord.id, null, createdRecord);
    } catch {}

    try {
      addNotification({
        target_role: 'CALL_CENTER',
        title: 'Yangi lid qabul qilindi',
        message: `${createdRecord.first_name} ${createdRecord.last_name} (${createdRecord.lead_source}) CRM tizimiga qo‘shildi.`,
        type: 'info',
      });
    } catch {}

    return createdRecord;
  };

  const updateLeadStatus = async (leadId: string, newStatus: LeadStatus, actorName: string = 'Xodim') => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const target = safeLeads.find((l) => l.id === leadId);
    if (!target) return;

    // Only convertLeadToStudent may set this status - it is what creates the
    // student, contract and login. The database refuses it too.
    if (newStatus === CONVERTED_STATUS && target.status !== CONVERTED_STATUS) {
      alert(
        'Lid faqat "Shartnoma Tuzildi" bosqichidan, kartadagi "Talabaga aylantirish" tugmasi orqali talabaga aylantiriladi.'
      );
      return;
    }

    const updated = { ...target, status: newStatus, updated_at: new Date().toISOString() };
    setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === leadId ? updated : l)));
    logActivity(actorName, 'Status O‘zgartirildi', 'Leads', leadId, target.status, newStatus);

    if (isSupabaseConfigured()) {
      const { error } = await supabase
        .from('leads')
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', leadId);
      if (error) {
        console.error('[Supabase Sync ERROR] Failed to update lead status:', error);
        alert(`Status saqlanmadi: ${error.message}`);
      }
    }
  };

  const applyLeadStatusRename = (oldName: string, newName: string) => {
    setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.status === oldName ? { ...l, status: newName } : l)));
  };

  const updateLead = async (leadId: string, updatedData: Partial<Lead>, actorName: string = 'Xodim') => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const target = safeLeads.find((l) => l.id === leadId);
    if (!target) return;

    const updated = { ...target, ...updatedData, updated_at: new Date().toISOString() };
    // Editing details never converts a lead (see updateLeadStatus).
    if (updated.status === CONVERTED_STATUS && target.status !== CONVERTED_STATUS) updated.status = target.status;
    setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === leadId ? updated : l)));
    logActivity(actorName, `Lid Ma'lumotlari Tahrirlandi: ${updated.first_name} ${updated.last_name}`, 'Leads', leadId, target, updated);

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error } = await supabase
          .from('leads')
          .update({
            first_name: updated.first_name,
            last_name: updated.last_name,
            phone: updated.phone,
            telegram: updated.telegram || null,
            dob: updated.dob || null,
            interested_program: updated.interested_program,
            topik_level: updated.topik_level,
            ska_level: updated.ska_level || 'Yo‘q',
            ielts_score: updated.ielts_score,
            desired_university: updated.desired_university || null,
            desired_universities: updated.desired_universities || [],
            desired_university_ids: updated.desired_university_ids || [],
            desired_major: updated.desired_major || null,
            lead_source: updated.lead_source,
            status: updated.status,
            notes: updated.notes || null,
            call_attempts: Array.isArray(updated.call_attempts) ? updated.call_attempts : [],
            updated_at: new Date().toISOString(),
          })
          .eq('id', leadId);
        if (error) console.error('[Supabase Sync ERROR] Failed to update lead:', error);
        else await syncChoicesToStudent(target, updated);
      } catch (err) {
        console.error('Lead update exception:', err);
      }
    }
  };

  /**
   * The student row takes a copy of the lead's university and major choices
   * at conversion, and the student cabinet reads that copy (a student cannot
   * read leads). A later edit of the lead never reached it, so universities
   * added afterwards were missing there. Only fields this edit changed are
   * passed on, so a change staff made on the student itself is not undone by
   * an unrelated lead edit.
   */
  const syncChoicesToStudent = async (before: Lead, after: Lead) => {
    if (!supabase) return;
    const sameIds = JSON.stringify(before.desired_university_ids || []) === JSON.stringify(after.desired_university_ids || []);
    const row: Record<string, unknown> = {};
    if (!sameIds || (before.desired_university || '') !== (after.desired_university || '')) {
      row.desired_university = after.desired_university || null;
      row.desired_university_ids = after.desired_university_ids || [];
    }
    if ((before.desired_major || '') !== (after.desired_major || '')) {
      row.desired_major = after.desired_major || null;
    }
    if (Object.keys(row).length === 0) return;
    // Local state keeps undefined where the row has null.
    const patch = Object.fromEntries(Object.entries(row).map(([k, v]) => [k, v ?? undefined])) as Partial<Student>;

    const { data, error } = await supabase
      .from('students')
      .update({ ...row, updated_at: new Date().toISOString() })
      .eq('lead_id', after.id)
      .select('id');
    if (error) {
      console.error('[Supabase Sync ERROR] Talabaga universitetlar o‘tkazilmadi:', error);
      return;
    }
    const ids = new Set((data || []).map((r: { id: string }) => r.id));
    if (ids.size === 0) return;
    setStudents((prev) => (Array.isArray(prev) ? prev : []).map((s) => (ids.has(s.id) ? { ...s, ...patch } : s)));
  };

  const deleteLead = async (leadId: string, actorName: string = 'Xodim') => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const target = safeLeads.find((l) => l.id === leadId);
    if (!target) return;

    // Delete on the server first. The row used to be removed from local state
    // immediately and a rejection only reached console.error, so a delete that
    // RLS refused looked like it had worked until the next refresh brought the
    // lead back.
    //
    // A failure throws, for the caller to show to the person who clicked. It
    // used to be stored as a target_role 'ALL' notification, which put one
    // person's error in every user's bell - students included - and recorded
    // neither who tried nor which lead. The failed attempt is logged instead;
    // activity_logs.user_id is stamped from the JWT.
    if (isSupabaseConfigured() && supabase) {
      let failure: string | null = null;
      try {
        const { error, count } = await supabase
          .from('leads')
          .delete({ count: 'exact' })
          .eq('id', leadId);

        if (error) {
          console.error('[Supabase Sync ERROR] Failed to delete lead:', error);
          failure = error.message;
        } else if (count === 0) {
          // No error but nothing deleted: the lead is already gone (deleted
          // from another tab or by someone else), or RLS filtered it out.
          failure = 'Lid bazada topilmadi yoki sizda uni o‘chirish huquqi yo‘q.';
        }
      } catch (err: any) {
        console.error('Lead delete exception:', err);
        failure = err?.message || String(err);
      }

      if (failure) {
        logActivity(
          actorName,
          `Lid o‘chirilmadi: ${target.first_name} ${target.last_name} (${failure})`,
          'Leads',
          leadId,
          null,
          null
        );
        throw new Error(failure);
      }
    }

    setLeads((prev) => (Array.isArray(prev) ? prev : []).filter((l) => l.id !== leadId));
    logActivity(actorName, `Lid O‘chirildi: ${target.first_name} ${target.last_name}`, 'Leads', leadId, target, null);
  };

  const convertLeadToStudent = async (
    leadId: string,
    actorName: string = 'Call Center / Rahbar',
    customUsername?: string,
    customPassword?: string,
    customContractAmount?: number,
    customEmail?: string,
    customTariffName?: string
  ): Promise<ConvertLeadResult> => {
    const safeLeads = Array.isArray(leads) ? leads : [];
    const safeStudents = Array.isArray(students) ? students : [];

    const lead = safeLeads.find((l) => l.id === leadId);
    if (!lead) return { student: null, accountCreated: false, accountError: 'Lid topilmadi.' };

    // A consultant converting a lead keeps the student. Anyone else (call
    // centre, director) leaves them unassigned for a manager to hand out -
    // better an empty field than a name nobody chose.
    const actingConsultant =
      (Array.isArray(consultants) ? consultants : []).find((c) => c.user_id && c.user_id === user?.id) || null;

    const leadDigits = (lead.phone || '').replace(/\D/g, '');
    const existing = safeStudents.find((s) => {
      const sDigits = (s.phone || '').replace(/\D/g, '');
      return s.lead_id === leadId || (leadDigits.length > 5 && sDigits === leadDigits);
    });

    if (existing) {
      const username = customUsername || `${lead.first_name.toLowerCase()}_${lead.last_name.toLowerCase()}`;
      const updatedNotes = `Login: ${username}`;

      const updatedExisting = {
        ...existing,
        notes: updatedNotes,
        updated_at: new Date().toISOString(),
      };

      setStudents((prev) => (Array.isArray(prev) ? prev : []).map((s) => (s.id === existing.id ? updatedExisting : s)));
      setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === leadId ? { ...l, status: 'Talabaga Aylantirildi' } : l)));

      if (isSupabaseConfigured() && supabase) {
        try {
          await supabase
            .from('students')
            .update({ notes: updatedNotes, updated_at: new Date().toISOString() })
            .eq('id', existing.id);
          await supabase
            .from('leads')
            .update({ status: 'Talabaga Aylantirildi', updated_at: new Date().toISOString() })
            .eq('id', leadId);
        } catch (e) {
          console.warn('Supabase update on existing student exception:', e);
        }
      }

      // This branch only relinks an existing student; it never touches their
      // credential, so the window must not hand out the new password.
      return { student: updatedExisting, accountCreated: false, existing: true };
    }

    // Eng katta mavjud raqamdan keyingisi. Ilgari `talabalar soni + 1` edi:
    // bitta talaba o‘chirilgach son kamayib, band kod qayta chiqardi va
    // students_student_code_key buzilardi.
    const codePrefix = `DE-${new Date().getFullYear()}-`;
    let codeSeq =
      safeStudents.reduce((max, s) => {
        const code = s.student_code || '';
        if (!code.startsWith(codePrefix)) return max;
        const n = parseInt(code.slice(codePrefix.length), 10);
        return Number.isFinite(n) && n > max ? n : max;
      }, 0) + 1;
    let studentCode = `${codePrefix}${String(codeSeq).padStart(3, '0')}`;
    const username = customUsername || `${lead.first_name.toLowerCase()}_${lead.last_name.toLowerCase()}`;
    const password = customPassword || generateTempPassword();

    let accountCreated = false;
    let accountError: string | undefined;

    let newStudent: Student = {
      id: 's_' + Date.now(),
      student_code: studentCode,
      lead_id: lead.id,
      full_name: `${lead.first_name} ${lead.last_name}`,
      phone: lead.phone,
      telegram: lead.telegram,
      dob: lead.dob,
      topik_level: lead.topik_level,
      ska_level: lead.ska_level || 'Yo‘q',
      ielts_score: lead.ielts_score,
      desired_university: lead.desired_university,
      desired_major: lead.desired_major,
      program: lead.interested_program,
      consultant_id: actingConsultant?.id,
      consultant_name: actingConsultant?.full_name,
      contract_status: 'Active',
      payment_status: 'To‘lanmagan',
      notes: `Login: ${username}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      /**
       * 1. The login comes first. A taken email or username stops the
       * conversion here, before any row is written - it used to save the
       * student and contract anyway and leave a student with no way to sign
       * in. The order matters: CALL_CENTER may not delete students, so a
       * student saved first could not be rolled back, while a STUDENT
       * account can be (delete-staff-user).
       */
      let createdUserId: string | null = null;
      if (customEmail) {
        const created = await createStaffUser({
          email: customEmail,
          full_name: `${lead.first_name} ${lead.last_name}`,
          role: 'STUDENT',
          username,
          phone: lead.phone,
          password,
        });
        if (!created.success || !created.user) {
          console.error('[convertLeadToStudent] Hisob yaratilmadi:', created.error);
          const raw = created.error || '';
          const reason = raw.includes('users_username_key')
            ? `"${username}" logini band - boshqa login kiriting.`
            : /already been registered|users_email_key|email_exists/i.test(raw)
            ? `${customEmail} bilan hisob allaqachon mavjud - boshqa email kiriting.`
            : `Kirish hisobi yaratilmadi: ${raw || 'noma’lum xatolik'}.`;
          return { student: null, accountCreated: false, accountError: reason };
        }
        createdUserId = created.user.id;
        accountCreated = true;
      } else {
        accountError = 'Email kiritilmagan, shuning uchun kirish hisobi yaratilmadi.';
      }

      // 2. Insert student in Supabase, linked to that login
      const studentPayload: any = {
        user_id: createdUserId,
        student_code: studentCode,
        lead_id: lead.id,
        full_name: `${lead.first_name} ${lead.last_name}`,
        phone: lead.phone,
        telegram: lead.telegram || null,
        dob: lead.dob || null,
        topik_level: lead.topik_level || 'Yo‘q',
        ska_level: lead.ska_level || 'Yo‘q',
        ielts_score: lead.ielts_score || 'Yo‘q',
        desired_university: lead.desired_university || null,
        desired_university_ids: Array.isArray(lead.desired_university_ids) ? lead.desired_university_ids : [],
        desired_major: lead.desired_major || null,
        program: lead.interested_program,
        consultant_id: actingConsultant?.id || null,
        consultant_name: actingConsultant?.full_name || null,
        contract_status: 'Active',
        payment_status: 'To‘lanmagan',
        notes: `Login: ${username}`,
      };

      // Mahalliy ro‘yxat eskirgan bo‘lishi mumkin (boshqa xodim shu payt
      // talaba qo‘shgan) - kod band bo‘lsa keyingisi bilan qayta urinamiz.
      let { data: stData, error: stErr } = await supabase.from('students').insert([studentPayload]).select();
      for (let attempt = 0; attempt < 20 && stErr?.code === '23505' && stErr.message?.includes('student_code'); attempt++) {
        codeSeq += 1;
        studentCode = `${codePrefix}${String(codeSeq).padStart(3, '0')}`;
        studentPayload.student_code = studentCode;
        ({ data: stData, error: stErr } = await supabase.from('students').insert([studentPayload]).select());
      }
      if (stErr || !stData || stData.length === 0) {
        // Nothing was made, so the lead keeps its status and the operator can
        // retry. It used to be marked converted first and then carry on with a
        // browser-only student whose contract could never save.
        console.error('[Supabase Sync ERROR] Failed to insert student into public.students:', stErr);
        // Don't leave a login behind for a student who was never saved.
        if (createdUserId) await deleteStaffUser(createdUserId);
        return {
          student: null,
          accountCreated: false,
          accountError: `Talaba saqlanmadi: ${stErr?.message || 'ruxsat yo‘q'}`,
        };
      } else {
        // 3. Only now is the lead converted.
        const { error: leadErr } = await supabase
          .from('leads')
          .update({ status: 'Talabaga Aylantirildi', updated_at: new Date().toISOString() })
          .eq('id', leadId);
        if (leadErr) console.error('[Supabase Sync ERROR] Lead status update failed:', leadErr);

        newStudent = stData[0] as Student;
      }
    }

    setLeads((prev) => (Array.isArray(prev) ? prev : []).map((l) => (l.id === leadId ? { ...l, status: 'Talabaga Aylantirildi' } : l)));
    setStudents((prev) => [newStudent, ...(Array.isArray(prev) ? prev.filter((s) => s.id !== newStudent.id) : [])]);

    const programUpper = (newStudent.program || '').toUpperCase();
    const calculatedAmount =
      customContractAmount && customContractAmount > 0
        ? customContractAmount
        : programUpper.includes('BAKALAVR')
        ? 1200
        : programUpper.includes('TIL KURSI')
        ? 1200
        : programUpper.includes('ELECTRON')
        ? 3000
        : programUpper.includes('MAGISTRATURA')
        ? 1800
        : 1200;

    // The package the operator actually chose. Guessing it back from the
    // amount mislabelled every contract that shared a price with another
    // package - $1,200 is Standard under three different categories.
    const tariffName = customTariffName?.trim()
      ? customTariffName.trim()
      : `Maxsus Tarif Paket ($${calculatedAmount})`;

    let newContract: Contract = {
      id: 'c_' + Date.now(),
      contract_code: `CN-${studentCode}`,
      student_id: newStudent.id,
      student_name: newStudent.full_name,
      program: newStudent.program,
      tariff_name: tariffName,
      contract_amount: calculatedAmount,
      currency: 'USD',
      paid_amount: 0,
      remaining_amount: calculatedAmount,
      contract_date: new Date().toISOString().split('T')[0],
      payment_status: 'To‘lanmagan',
      status: 'Active',
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured() && newStudent.id) {
      const contractPayload: any = {
        contract_code: `CN-${studentCode}`,
        student_id: newStudent.id,
        program: newStudent.program,
        tariff_name: tariffName,
        contract_amount: calculatedAmount,
        currency: 'USD',
        paid_amount: 0,
        remaining_amount: calculatedAmount,
        contract_date: new Date().toISOString().split('T')[0],
        payment_status: 'To‘lanmagan',
        status: 'Active',
      };
      const { data: cData, error: cErr } = await supabase.from('contracts').insert([contractPayload]).select();
      if (cErr) {
        // Swallowing this left the student with a contract that existed only
        // in the converting browser: the figures showed until the next reload
        // and then read $0 / "Shartnoma tuzilmagan" forever, with nobody aware
        // anything had gone wrong.
        console.error('[Supabase Sync ERROR] Contract insert failed:', cErr);
        alert(
          `${newStudent.full_name} talaba sifatida saqlandi, lekin SHARTNOMA ` +
            `yaratilmadi:\n\n${cErr.message}\n\nShartnomani qo‘lda tuzing.`
        );
      } else if (cData && cData.length > 0) {
        // Keep the row the database returned - its real id is what later
        // edits and payments are keyed on.
        newContract = cData[0] as Contract;
      }
    }

    setContracts((prev) => [newContract, ...(Array.isArray(prev) ? prev : [])]);

    logActivity(actorName, 'Talabaga aylantirildi', 'Students', newStudent.id, lead, newStudent);

    addNotification({
      target_role: 'CONSULTANT',
      title: 'Yangi talaba biriktirildi',
      message: `${newStudent.full_name} (${studentCode}) sizga konsultatsiya uchun biriktirildi. Login: ${username}`,
      type: 'success',
    });

    return { student: newStudent, accountCreated, accountError };
  };

  /**
   * Removes a student and everything hanging off them - contracts, payments,
   * documents, follow-ups, notifications and roadmap progress all cascade.
   *
   * The server decides who may do this: managers unconditionally, a consultant
   * only for a student assigned to them and only while no payment exists. The
   * row is removed locally after the server confirms, never before, so a
   * refusal cannot look like success.
   */
  const deleteStudent = async (
    studentId: string,
    actorName: string = 'Xodim'
  ): Promise<CreateUserResult> => {
    const safeStudents = Array.isArray(students) ? students : [];
    const target = safeStudents.find((s) => s.id === studentId);
    if (!target) return { success: false, error: 'Talaba topilmadi.' };

    const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      studentId
    );

    if (isSupabaseConfigured() && supabase && looksLikeUuid) {
      const { data, error } = await supabase
        .from('students')
        .delete()
        .eq('id', studentId)
        .select('id');

      if (error) {
        console.error('[Sync] Talabani o‘chirishda xatolik:', error);
        return { success: false, error: error.message };
      }
      // Nothing deleted means either RLS refused, or someone else deleted the
      // student first and this screen had not caught up. Only the first is a
      // failure; the second used to show the "faqat ADMIN" message for a row
      // that no longer existed.
      if (!data || data.length === 0) {
        const { data: still } = await supabase.from('students').select('id').eq('id', studentId).maybeSingle();
        if (still) {
          return {
            success: false,
            error:
              'Bu talabani o‘chira olmaysiz - u boshqa konsultantga biriktirilgan yoki to‘lov qilgan. ' +
              'Bunday talabani faqat ADMIN yoki DIRECTOR o‘chira oladi.',
          };
        }
        dropStudentLocally(studentId);
        return { success: true };
      }
    }

    dropStudentLocally(studentId);
    logActivity(actorName, `Talaba o‘chirildi: ${target.full_name}`, 'Students', studentId, target, null);
    return { success: true };
  };

  const updateStudent = async (updatedStudent: Student, actorName: string = 'Xodim') => {
    const previous = (Array.isArray(students) ? students : []).find((s) => s.id === updatedStudent.id);
    setStudents((prev) => (Array.isArray(prev) ? prev : []).map((s) => (s.id === updatedStudent.id ? updatedStudent : s)));
    // Put the old record back if the write is refused, rather than leave an
    // edit on screen that the next reload will undo.
    const rollback = () => {
      if (!previous) return;
      setStudents((prev) => (Array.isArray(prev) ? prev : []).map((s) => (s === updatedStudent ? previous : s)));
    };

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error, status } = await supabase
          .from('students')
          .update({
            full_name: updatedStudent.full_name,
            phone: updatedStudent.phone,
            telegram: updatedStudent.telegram || null,
            dob: updatedStudent.dob || null,
            passport_info: updatedStudent.passport_info || null,
            topik_level: updatedStudent.topik_level,
            ska_level: updatedStudent.ska_level || 'Yo‘q',
            ielts_score: updatedStudent.ielts_score,
            desired_university: updatedStudent.desired_university || null,
            // Only sent when the caller set it, so an older record cannot
            // wipe the student's choices.
            ...(Array.isArray(updatedStudent.desired_university_ids)
              ? { desired_university_ids: updatedStudent.desired_university_ids }
              : {}),
            desired_major: updatedStudent.desired_major || null,
            program: updatedStudent.program,
            // Decides who may delete this student, so it has to reach the row.
            consultant_id: updatedStudent.consultant_id || null,
            consultant_name: updatedStudent.consultant_name || null,
            // These three were never sent, so "Koreyaga ketdi" (contract_status
            // and notes) and an edited education reverted on the next sync.
            // Sent only when set, so a partial record cannot blank them.
            ...(updatedStudent.contract_status ? { contract_status: updatedStudent.contract_status } : {}),
            ...(updatedStudent.notes !== undefined ? { notes: updatedStudent.notes || null } : {}),
            ...(updatedStudent.education !== undefined ? { education: updatedStudent.education || null } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq('id', updatedStudent.id);
        if (error) {
          rollback();
          reportSaveFailure('Talaba ma’lumotlari', error, status);
          return;
        }
      } catch (err) {
        rollback();
        reportSaveFailure('Talaba ma’lumotlari', err);
        return;
      }
    }

    logActivity(actorName, `Talaba Ma'lumotlari Yangilandi: ${updatedStudent.full_name}`, 'Students', updatedStudent.id, null, updatedStudent);
  };

  const getStudentRoadmap = (studentId: string): RoadmapStage[] => {
    const safeSts = Array.isArray(students) && students.length > 0 ? students : [];
    const targetStudent = safeSts.find((s) => s.id === studentId);
    const isCompletedStudent = targetStudent?.contract_status === 'Completed' || targetStudent?.notes?.includes('Koreyaga ketgan');

    if (isCompletedStudent) {
      return OFFICIAL_ROADMAP_STAGES.map((stageName, index) => ({
        id: `rm_${studentId}_${index + 1}`,
        student_id: studentId,
        stage_number: index + 1,
        stage_name: stageName,
        status: 'Tugallangan',
        percentage: 100,
        updated_at: new Date().toISOString(),
      }));
    }

    // Only what the table holds; see fullRoadmap. This used to store an
    // invented default into state from inside render.
    return fullRoadmap(studentId, roadmaps[studentId]);
  };

  const updateRoadmapStage = async (
    studentId: string,
    stageNumber: number,
    newStatus: RoadmapStage['status'],
    percentage: number,
    actorName: string = 'Konsultant'
  ) => {
    const stageName = OFFICIAL_ROADMAP_STAGES[stageNumber - 1] || `Bosqich ${stageNumber}`;
    const previous = fullRoadmap(studentId, roadmaps[studentId]).find((st) => st.stage_number === stageNumber);
    const changedAt = new Date().toISOString();

    setRoadmaps((prev) => {
      const updated = fullRoadmap(studentId, prev[studentId]).map((st) =>
        st.stage_number === stageNumber ? { ...st, status: newStatus, percentage, updated_at: changedAt } : st
      );
      return { ...prev, [studentId]: updated };
    });

    // Undo this change only - if a later click or a realtime update has
    // already replaced the stage, that newer value stays.
    const rollback = () =>
      setRoadmaps((prev) => {
        const updated = fullRoadmap(studentId, prev[studentId]).map((st) =>
          st.stage_number === stageNumber && st.updated_at === changedAt && previous ? previous : st
        );
        return { ...prev, [studentId]: updated };
      });

    if (isSupabaseConfigured() && supabase) {
      try {
        const { error, status } = await supabase
          .from('consulting_progress')
          .upsert({
            student_id: studentId,
            stage_number: stageNumber,
            stage_name: stageName,
            status: newStatus,
            percentage,
            updated_at: changedAt,
          }, { onConflict: 'student_id,stage_number' });
        if (error) {
          rollback();
          reportSaveFailure('Yo‘l xaritasi bosqichi', error, status);
          return;
        }
      } catch (err) {
        rollback();
        reportSaveFailure('Yo‘l xaritasi bosqichi', err);
        return;
      }
    }

    // Only once saved: the student was told about changes that never happened.
    logActivity(actorName, `Yo‘l xaritasi ${stageNumber}-bosqich yangilandi`, 'ConsultingRoadmap', studentId, null, { stageNumber, newStatus, percentage });

    addNotification({
      target_role: 'STUDENT',
      student_id: studentId,
      title: 'Yo‘l xaritangiz yangilandi',
      message: `Konsultatsiyangiz ${stageNumber}-bosqich: "${stageName}" ga (${newStatus}) o‘tkazildi.`,
      type: 'info',
    });
  };

  /** A document name with apostrophe variants, case and spacing normalised. */
  const docNameKey = (name?: string) =>
    (name || '').toLowerCase().replace(/[‘’ʻʼ`']/g, "'").replace(/\s+/g, ' ').trim();

  /** All 14 documents for a student, from whatever rows `existing` holds. */
  const buildDocuments = (studentId: string, existing: DocumentItem[] = []): DocumentItem[] => {
    const targetStudent = (Array.isArray(students) ? students : []).find((s) => s.id === studentId);
    const isCompletedStudent = targetStudent?.contract_status === 'Completed' || targetStudent?.notes?.includes('Koreyaga ketgan');

    return OFFICIAL_DOCUMENT_TYPES.map((officialDocName, index) => {
      // Matched on doc_type only. The old `|| existing[index]` positional
      // fallback was harmless while this list was always built locally in
      // official order, but rows now arrive from the table in arbitrary order,
      // where falling back to position attaches one document's status to a
      // different document's name.
      //
      // There was also a prefix fallback - accept any row whose name contains
      // the first 10 characters of this one. Two official documents begin
      // "www.my.gov", so both rows resolved to whichever of those came first:
      // the income certificate showed the family certificate's status, and
      // changing it changed the other document. Match the full name, allowing
      // only for apostrophe variants, case and spacing.
      const key = docNameKey(officialDocName);
      const existingDoc = Array.isArray(existing)
        ? existing.find((d) => d && d.doc_type === officialDocName) ||
          existing.find((d) => d && docNameKey(d.doc_type) === key)
        : undefined;

      const defaultStatus = isCompletedStudent ? 'Verified' : 'Required';

      return {
        id: existingDoc?.id || `doc_${studentId}_${index + 1}`,
        student_id: studentId,
        doc_type: officialDocName,
        status: existingDoc?.status || defaultStatus,
        file_name: existingDoc?.file_name,
        file_url: existingDoc?.file_url,
        notes: existingDoc?.notes,
        updated_at: existingDoc?.updated_at || new Date().toISOString(),
      };
    });
  };

  const getStudentDocuments = (studentId: string): DocumentItem[] => buildDocuments(studentId, documents[studentId]);

  const updateDocumentStatus = async (
    studentId: string,
    docType: string,
    newStatus: DocumentItem['status'],
    notes?: string,
    actorName: string = 'Konsultant',
    fileName?: string
  ) => {
    const previous = buildDocuments(studentId, documents[studentId]).find((d) => d.doc_type === docType);
    const changedAt = new Date().toISOString();

    // Built out to all 14 first. After a sync the map holds only the rows the
    // table has, so ticking a document with no row yet changed nothing on
    // screen until the realtime echo arrived.
    setDocuments((prev) => {
      const updated = buildDocuments(studentId, prev[studentId]).map((d) =>
        d.doc_type === docType
          ? {
              ...d,
              status: newStatus,
              notes,
              file_name: fileName || d.file_name || `${docType.toLowerCase().replace(/\s+/g, '_')}_file.pdf`,
              updated_at: changedAt,
            }
          : d
      );
      return { ...prev, [studentId]: updated };
    });

    const rollback = () =>
      setDocuments((prev) => {
        const updated = buildDocuments(studentId, prev[studentId]).map((d) =>
          d.doc_type === docType && d.updated_at === changedAt && previous ? previous : d
        );
        return { ...prev, [studentId]: updated };
      });

    if (isSupabaseConfigured() && supabase) {
      try {
        // file_url only when a file came with this change. A consultant ticking
        // a status passes none, and writing null here erased the file the
        // student had attached.
        const { error, status } = await supabase
          .from('documents')
          .upsert({
            student_id: studentId,
            doc_type: docType,
            status: newStatus,
            notes: notes || null,
            ...(fileName ? { file_url: fileName } : {}),
            updated_at: changedAt,
          }, { onConflict: 'student_id,doc_type' });
        if (error) {
          rollback();
          reportSaveFailure('Hujjat holati', error, status);
          return;
        }
      } catch (err) {
        rollback();
        reportSaveFailure('Hujjat holati', err);
        return;
      }
    }

    logActivity(actorName, `Hujjat statusi: ${docType} (${newStatus})`, 'Documents', studentId, null, { docType, newStatus, fileName });
  };

  /**
   * Edits the agreement itself - amount, code, tariff, dates, status.
   *
   * remaining_amount and payment_status are derived here rather than taken from
   * the caller, so the three figures a student sees can never contradict each
   * other. RLS restricts writes to staff; the edit form is shown only to
   * ADMIN and DIRECTOR.
   */
  const updateContract = async (
    contractId: string,
    changes: Partial<Contract>,
    actorName: string = 'Rahbar'
  ): Promise<CreateUserResult> => {
    const safeContracts = Array.isArray(contracts) ? contracts : [];
    const current = safeContracts.find((c) => c.id === contractId);
    if (!current) return { success: false, error: 'Shartnoma topilmadi.' };

    const merged = { ...current, ...changes } as Contract;
    const amount = Number(merged.contract_amount) || 0;
    const paid = Math.min(Number(merged.paid_amount) || 0, amount);
    const remaining = Math.max(0, amount - paid);
    const payment_status: Contract['payment_status'] =
      remaining === 0 && amount > 0
        ? 'To‘liq to‘langan'
        : paid > 0
        ? 'Qisman to‘langan'
        : 'To‘lanmagan';

    const next: Contract = {
      ...merged,
      contract_amount: amount,
      paid_amount: paid,
      remaining_amount: remaining,
      payment_status,
    };

    const looksLikeUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      contractId
    );
    if (isSupabaseConfigured() && supabase && looksLikeUuid) {
      const { data, error } = await supabase
        .from('contracts')
        .update({
          contract_code: next.contract_code,
          program: next.program,
          tariff_name: next.tariff_name,
          contract_amount: next.contract_amount,
          paid_amount: next.paid_amount,
          remaining_amount: next.remaining_amount,
          payment_status: next.payment_status,
          status: next.status,
          notes: next.notes,
          // The column exists in Postgres even though Contract does not model it.
          updated_at: new Date().toISOString(),
        })
        .eq('id', contractId)
        .select('id');

      if (error) {
        console.error('[Sync] Shartnomani yangilashda xatolik:', error);
        return { success: false, error: error.message };
      }
      // Zero rows means RLS filtered the update out rather than failing it.
      if (!data || data.length === 0) {
        return { success: false, error: 'Shartnomani tahrirlash huquqi yo‘q.' };
      }
    }

    setContracts((prev) =>
      (Array.isArray(prev) ? prev : []).map((c) => (c.id === contractId ? next : c))
    );
    logActivity(
      actorName,
      `Shartnoma tahrirlandi: ${next.contract_code} (${next.contract_amount})`,
      'Contracts',
      contractId,
      current,
      next
    );
    return { success: true };
  };

  const addPayment = async (
    paymentData: Omit<Payment, 'id'>,
    actorName: string = 'Kassa / Rahbar'
  ): Promise<CreateUserResult> => {
    let newPayment: Payment = {
      ...paymentData,
      id: 'p_' + Date.now(),
    };

    const isUuid = (str?: string) =>
      Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

    if (isSupabaseConfigured() && supabase) {
      // Resolve valid PostgreSQL student_id UUID
      let targetStudentId = paymentData.student_id;
      if (!isUuid(targetStudentId)) {
        const matchedStudent = (Array.isArray(students) ? students : []).find(
          (s) => s.id === paymentData.student_id || s.student_code === paymentData.student_id || s.phone === paymentData.student_id
        );
        if (matchedStudent && isUuid(matchedStudent.id)) {
          targetStudentId = matchedStudent.id;
        } else {
          const dbStudent = (Array.isArray(students) ? students : []).find((s) => isUuid(s.id));
          if (dbStudent) targetStudentId = dbStudent.id;
        }
      }

      // Resolve valid PostgreSQL contract_id UUID
      let targetContractId = paymentData.contract_id;
      if (!isUuid(targetContractId)) {
        const matchedContract = (Array.isArray(contracts) ? contracts : []).find(
          (c) => c.student_id === paymentData.student_id || c.student_id === targetStudentId
        );
        if (matchedContract && isUuid(matchedContract.id)) {
          targetContractId = matchedContract.id;
        } else {
          targetContractId = undefined;
        }
      }

      const dbPayload: any = {
        student_id: isUuid(targetStudentId) ? targetStudentId : null,
        contract_id: isUuid(targetContractId) ? targetContractId : null,
        amount: paymentData.amount,
        currency: paymentData.currency || 'USD',
        payment_date: paymentData.payment_date || new Date().toISOString(),
        payment_method: paymentData.payment_method || 'Naqd',
        status: paymentData.status || 'To‘liq to‘langan',
        receipt_ref: paymentData.receipt_ref || null,
        notes: paymentData.notes || null,
      };

      try {
        const { data, error } = await supabase.from('payments').insert([dbPayload]).select();
        if (error) {
          // The contract used to be credited even when this failed, which is
          // how paid_amount drifted away from the payments that back it.
          // Nothing is recorded unless the row is stored.
          console.error('[Supabase ERROR] Payment insert failed:', error);
          return {
            success: false,
            error: `To‘lov saqlanmadi: ${error.message}`,
          };
        }
        if (data && data.length > 0) {
          newPayment = data[0] as Payment;
        }
      } catch (err: any) {
        console.error('[Supabase Exception] Payment insert exception:', err);
        return {
          success: false,
          error: `To‘lov saqlanmadi: ${err?.message || 'kutilmagan xatolik'}`,
        };
      }
    }

    setPayments((prev) => [newPayment, ...(Array.isArray(prev) ? prev.filter((p) => p.id !== newPayment.id) : [])]);

    setContracts((prev) =>
      (Array.isArray(prev) ? prev : []).map((c) => {
        if (c.student_id === paymentData.student_id || (newPayment.student_id && c.student_id === newPayment.student_id)) {
          const newPaid = c.paid_amount + paymentData.amount;
          const newRem = Math.max(0, c.contract_amount - newPaid);
          const payStatus = newRem === 0 ? 'To‘liq to‘langan' : 'Qisman to‘langan';

          if (isSupabaseConfigured() && supabase && c.id && isUuid(c.id)) {
            supabase
              .from('contracts')
              .update({ paid_amount: newPaid, remaining_amount: newRem, payment_status: payStatus, updated_at: new Date().toISOString() })
              .eq('id', c.id)
              .then(({ error }: { error: any }) => {
                if (error) console.error('[Supabase ERROR] Contract update after payment failed:', error);
              });
          }

          return { ...c, paid_amount: newPaid, remaining_amount: newRem, payment_status: payStatus };
        }
        return c;
      })
    );

    logActivity(actorName, `To‘lov Qabul Qilindi: $${paymentData.amount}`, 'Payments', newPayment.id, null, newPayment);

    return { success: true };
  };

  const addFollowUp = async (item: Omit<FollowUp, 'id' | 'created_at'>): Promise<FollowUp> => {
    let created: FollowUp = {
      ...item,
      id: 'f_' + Date.now(),
      created_at: new Date().toISOString(),
    };

    const isUuid = (str?: string) =>
      Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

    if (isSupabaseConfigured() && supabase) {
      try {
        const dbPayload: any = {
          lead_id: isUuid(item.lead_id) ? item.lead_id : null,
          student_id: isUuid(item.student_id) ? item.student_id : null,
          // A uuid column: anything else (a name, say) is rejected outright.
          assigned_to: isUuid(item.assigned_to) ? item.assigned_to : null,
          assigned_to_name: item.assigned_to_name || null,
          title: item.title,
          follow_up_date: item.follow_up_date,
          completed: item.completed || false,
          notes: item.notes || null,
        };
        const { data, error } = await supabase.from('follow_ups').insert([dbPayload]).select();
        if (error) {
          // Reported rather than logged: the reminders page used to announce
          // success while nothing had been stored.
          console.error('[Supabase ERROR] Follow-up insert failed:', error);
          throw new Error(`Eslatma saqlanmadi: ${error.message}`);
        }
        if (data && data.length > 0) {
          created = data[0] as FollowUp;
        }
      } catch (err: any) {
        console.error('[Supabase Exception] Follow-up insert exception:', err);
        throw err instanceof Error ? err : new Error('Eslatma saqlanmadi.');
      }
    }

    setFollowUps((prev) => {
      const safe = Array.isArray(prev) ? prev.filter((f) => f.id !== created.id) : [];
      const updated = [created, ...safe];
      return updated;
    });
    return created;
  };

  const updateFollowUp = async (id: string, updates: Partial<FollowUp>) => {
    setFollowUps((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      const updated = safe.map((f) => (f.id === id ? { ...f, ...updates } : f));
      return updated;
    });

    if (isSupabaseConfigured() && supabase && !id.startsWith('f_')) {
      try {
        const { error } = await supabase.from('follow_ups').update(updates).eq('id', id);
        if (error) console.error('[Supabase ERROR] Follow-up update failed:', error);
      } catch (err) {
        console.error('[Supabase Exception] Follow-up update exception:', err);
      }
    }
  };

  const deleteFollowUp = async (id: string) => {
    setFollowUps((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      const updated = safe.filter((f) => f.id !== id);
      return updated;
    });

    if (isSupabaseConfigured() && supabase && !id.startsWith('f_')) {
      try {
        const { error } = await supabase.from('follow_ups').delete().eq('id', id);
        if (error) console.error('[Supabase ERROR] Follow-up delete failed:', error);
      } catch (err) {
        console.error('[Supabase Exception] Follow-up delete exception:', err);
      }
    }
  };

  // Submit Student Tariff Change Request
  const submitTariffChangeRequest = (
    studentId: string,
    studentName: string,
    oldPackage: string,
    newPackage: string,
    newPriceDisplay: string,
    numericPrice: number,
    reason?: string
  ) => {
    const newReq: TariffChangeRequest = {
      id: 'tr_' + Date.now(),
      student_id: studentId,
      student_name: studentName,
      old_package: oldPackage,
      new_package: newPackage,
      new_price: newPriceDisplay,
      numeric_price: numericPrice,
      reason,
      status: 'PENDING',
      requested_at: new Date().toISOString(),
    };

    setTariffRequests((prev) => [newReq, ...(Array.isArray(prev) ? prev : [])]);
    upsertRow('tariff_requests', newReq);

    logActivity(studentName, `Tarif Paketini O‘zgartirish So‘rovi (${newPackage})`, 'TariffChangeRequests', newReq.id, oldPackage, newPackage);

    // Notify ALL employee roles
    const notifyMessage = `Talaba ${studentName} o‘z tarifini "${oldPackage}"dan "${newPackage} (${newPriceDisplay})"` +
      (reason ? ` ga o‘zgartirish so‘radi. Sabab: ${reason}` : ' ga o‘zgartirish so‘radi.');

    ['CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN'].forEach((r) => {
      addNotification({
        target_role: r as any,
        title: 'Tarifni o‘zgartirish so‘rovi',
        message: notifyMessage,
        type: 'warning',
      });
    });
  };

  /**
   * Approving a tariff change is a contract change: the agreed figure moves.
   *
   * It used to mark the request APPROVED in the database and then adjust the
   * contract and the student with setContracts()/setStudents() alone - state
   * that vanished on the next refresh. The request stayed approved forever
   * while the money never moved, so a student kept being billed the old
   * amount and re-sent the request, which is how the same change came to be
   * approved three times over.
   *
   * The contract now goes through updateContract(), which writes the row and
   * recomputes the balance, and a student with no contract is refused instead
   * of silently matching nothing.
   */
  const approveTariffChangeRequest = async (
    requestId: string,
    reviewerName: string = 'Konsultant / Rahbar'
  ): Promise<CreateUserResult> => {
    const safeReqs = Array.isArray(tariffRequests) ? tariffRequests : [];
    const req = safeReqs.find((r) => r.id === requestId);
    if (!req) return { success: false, error: 'So‘rov topilmadi.' };

    const safeContracts = Array.isArray(contracts) ? contracts : [];
    const contract = safeContracts.find((c) => c.student_id === req.student_id);
    if (!contract) {
      return {
        success: false,
        error:
          `${req.student_name} uchun shartnoma tuzilmagan, shuning uchun tarifni ` +
          'o‘zgartirib bo‘lmaydi. Avval talabaga shartnoma yarating.',
      };
    }

    // The contract first: if this fails the request stays PENDING and can be
    // approved again, rather than being closed over a change that never landed.
    const contractResult = await updateContract(
      contract.id,
      {
        tariff_name: `${req.new_package} (${req.new_price})`,
        contract_amount: req.numeric_price || contract.contract_amount,
      },
      reviewerName
    );
    if (!contractResult.success) {
      return {
        success: false,
        error: contractResult.error || 'Shartnomani yangilab bo‘lmadi.',
      };
    }

    const approvedReq: TariffChangeRequest = {
      ...req,
      status: 'APPROVED',
      reviewed_at: new Date().toISOString(),
      reviewed_by: reviewerName,
    };
    setTariffRequests((prev) =>
      (Array.isArray(prev) ? prev : []).map((r) => (r.id === requestId ? approvedReq : r))
    );
    upsertRow('tariff_requests', approvedReq);

    const safeStudents = Array.isArray(students) ? students : [];
    const student = safeStudents.find((st) => st.id === req.student_id);
    if (student) {
      await updateStudent({ ...student, program: req.new_package }, reviewerName);
    }

    logActivity(reviewerName, `Tarif So‘rovi Tasdiqlandi (${req.new_package})`, 'TariffChangeRequests', requestId, req.old_package, req.new_package);

    addNotification({
      target_role: 'STUDENT',
      student_id: req.student_id,
      title: 'Tarifingiz yangilandi',
      message: `Tarif paketingiz tasdiqlandi va rasman "${req.new_package}" (${req.new_price}) ga o‘zgartirildi. Shartnoma balansingiz avtomatik yangilandi.`,
      type: 'success',
    });

    addNotification({
      target_role: 'DIRECTOR',
      title: 'Tarif va shartnoma yangilandi',
      message: `Xodim ${reviewerName} talabaning ${req.student_name} tarifini "${req.new_package}" (${req.new_price}) ga tasdiqladi.`,
      type: 'success',
    });

    return { success: true };
  };

  // Reject Tariff Change Request
  const rejectTariffChangeRequest = (requestId: string, reviewerName: string = 'Konsultant / Rahbar') => {
    const safeReqs = Array.isArray(tariffRequests) ? tariffRequests : [];
    const req = safeReqs.find((r) => r.id === requestId);
    if (!req) return;

    const rejectedReq: TariffChangeRequest = {
      ...req,
      status: 'REJECTED',
      reviewed_at: new Date().toISOString(),
      reviewed_by: reviewerName,
    };
    setTariffRequests((prev) =>
      (Array.isArray(prev) ? prev : []).map((r) => (r.id === requestId ? rejectedReq : r))
    );
    upsertRow('tariff_requests', rejectedReq);

    logActivity(reviewerName, `Tarif So‘rovi Rad Etildi (${req.new_package})`, 'TariffChangeRequests', requestId, null, req);

    addNotification({
      target_role: 'STUDENT',
      student_id: req.student_id,
      title: 'Tarif so‘rovingiz rad etildi',
      message: `Tarifingizni "${req.new_package}" ga o‘zgartirish so‘rovi xodimlar tomonidan rad etildi. Qo‘shimcha ma’lumot uchun konsultantingizga murojaat qiling.`,
      type: 'error',
    });
  };

  const addExpense = useCallback((expenseData: Omit<Expense, 'id' | 'created_at'>) => {
    const newExpense: Expense = {
      ...expenseData,
      id: `exp-${Date.now()}`,
      created_at: new Date().toISOString(),
    };
    setExpenses((prev) => [newExpense, ...prev]);
    upsertRow('expenses', newExpense);
    logActivity(expenseData.logged_by, 'Xarajat Kiritildi', 'Expenses', newExpense.id, null, newExpense);
    addNotification({
      target_role: 'DIRECTOR',
      title: 'Yangi xarajat kiritildi',
      message: `${expenseData.logged_by} tomonidan "${expenseData.title}" ($${expenseData.amount}) xarajati kiritildi.`,
      type: 'info',
    });
  }, [addNotification]);

  const updateExpense = useCallback((id: string, updatedData: Partial<Expense>, actorName?: string) => {
    setExpenses((prev) => {
      const next = prev.map((exp) => (exp.id === id ? { ...exp, ...updatedData } : exp));
      // Push the merged row, not the partial - upsert replaces the whole record.
      const merged = next.find((exp) => exp.id === id);
      if (merged) upsertRow('expenses', merged);
      return next;
    });
    if (actorName) {
      logActivity(actorName, 'Xarajat Tahrirlandi', 'Expenses', id, null, updatedData);
    }
  }, []);

  /**
   * Deletes on the server first. RLS lets only DIRECTOR and ADMIN delete, and a
   * refused delete is not an error - it just removes nothing - so the row count
   * is checked before the expense leaves the screen. It used to vanish locally
   * either way and come back on the next sync.
   */
  const deleteExpense = useCallback(
    async (id: string, actorName?: string): Promise<{ success: boolean; error?: string }> => {
      const target = expenses.find((exp) => exp.id === id);
      if (isSupabaseConfigured() && supabase) {
        const { data, error } = await supabase.from('expenses').delete().eq('id', id).select('id');
        if (error) return { success: false, error: error.message };
        if (!data || data.length === 0) {
          return { success: false, error: 'Xarajatni faqat Admin yoki Rahbar o‘chira oladi.' };
        }
      }
      setExpenses((prev) => prev.filter((exp) => exp.id !== id));
      logActivity(actorName || 'Xodim', `Xarajat O‘chirildi: ${target?.title || id}`, 'Expenses', id, target || null, null);
      return { success: true };
    },
    [expenses]
  );

  const addSalesScript = useCallback((scriptData: Omit<SalesScript, 'id'>, actorName?: string) => {
    const newScript: SalesScript = {
      ...scriptData,
      id: `script-${Date.now()}`,
    };
    setSalesScripts((prev) => [newScript, ...prev]);
    upsertRow('sales_scripts', newScript);
    if (actorName) {
      logActivity(actorName, 'Yangi Sotuv Skripti Qo‘shildi', 'SalesScripts', newScript.id, null, newScript);
    }
  }, []);

  const addQuizQuestion = useCallback((questionData: Omit<QuizQuestion, 'id'>, actorName?: string) => {
    const newQuestion: QuizQuestion = {
      ...questionData,
      id: `quiz-${Date.now()}`,
    };
    setQuizQuestions((prev) => [newQuestion, ...prev]);
    upsertRow('quiz_questions', newQuestion);
    if (actorName) {
      logActivity(actorName, 'Yangi Test Savoli Qo‘shildi', 'QuizQuestions', newQuestion.id, null, newQuestion);
    }
  }, []);

  /*
   * Read-only roles (ACCOUNTANT). The database refuses their writes anyway
   * (rls_policies.sql); this stops each change before it is sent, so the
   * screen never shows an edit that is then rejected. The pages hide these
   * controls for the role (useCanEdit) - reaching one of these means a
   * button was missed.
   */
  const readOnly = isReadOnlyRole(user?.role);
  const refuse = () => {
    alert(READ_ONLY_MESSAGE);
  };
  /** For changes that report back as { success, error }. */
  const refuseWithResult = async (): Promise<CreateUserResult> => {
    refuse();
    return { success: false, error: READ_ONLY_MESSAGE };
  };
  /** For changes whose caller awaits a created row: nothing was created. */
  const refuseWithError = <T,>(): Promise<T> => {
    refuse();
    const p = Promise.reject<T>(new Error(READ_ONLY_MESSAGE));
    p.catch(() => {}); // callers that do not await it are not an unhandled rejection
    return p;
  };
  const refuseAsync = async () => {
    refuse();
  };
  const ro = <F,>(fn: F, refusal: unknown): F => (readOnly ? (refusal as F) : fn);

  const safeEmployees = Array.isArray(employees) ? employees : [];
  const safeLeads = Array.isArray(leads) ? leads : [];
  const safeStudents = Array.isArray(students) ? students : [];
  const safeContracts = Array.isArray(contracts) ? contracts : [];
  const safePayments = Array.isArray(payments) ? payments : [];
  const safeLogs = Array.isArray(logs) ? logs : [];
  const safeExpenses = Array.isArray(expenses) ? expenses : [];
  const safeSalesScripts = Array.isArray(salesScripts) ? salesScripts : [];
  const safeQuizQuestions = Array.isArray(quizQuestions) ? quizQuestions : [];

  return (
    <CentralDataContext.Provider
      value={{
        employees: safeEmployees,
        leads: safeLeads,
        students: safeStudents,
        contracts: safeContracts,
        payments: safePayments,
        logs: safeLogs,
        logsTotal,
        expenses: safeExpenses,
        salesScripts: safeSalesScripts,
        quizQuestions: safeQuizQuestions,
        tariffRequests: Array.isArray(tariffRequests) ? tariffRequests : [],
        universities,
        consultants,
        followUps,
        loading,
        saveEmployee: ro(saveEmployee, refuseWithResult),
        deleteEmployee: ro(deleteEmployee, refuseWithResult),
        createUser: ro(createUser, refuseWithResult),
        resetPassword: ro(resetPassword, refuseWithResult),
        refreshEmployees,
        addLead: ro(addLead, refuseWithError),
        updateLeadStatus: ro(updateLeadStatus, refuseAsync),
        applyLeadStatusRename: ro(applyLeadStatusRename, refuse),
        updateLead: ro(updateLead, refuseAsync),
        deleteLead: ro(deleteLead, refuseAsync),
        convertLeadToStudent: ro(convertLeadToStudent, refuseWithError),
        getStudentRoadmap,
        updateRoadmapStage: ro(updateRoadmapStage, refuse),
        getStudentDocuments,
        updateDocumentStatus: ro(updateDocumentStatus, refuse),
        addPayment: ro(addPayment, refuseWithResult),
        updateContract: ro(updateContract, refuseWithResult),
        addFollowUp: ro(addFollowUp, refuseWithError),
        updateFollowUp: ro(updateFollowUp, refuseAsync),
        deleteFollowUp: ro(deleteFollowUp, refuseAsync),
        addExpense: ro(addExpense, refuse),
        updateExpense: ro(updateExpense, refuse),
        deleteExpense: ro(deleteExpense, refuseWithResult),
        addSalesScript: ro(addSalesScript, refuse),
        addQuizQuestion: ro(addQuizQuestion, refuse),
        submitTariffChangeRequest: ro(submitTariffChangeRequest, refuse),
        approveTariffChangeRequest: ro(approveTariffChangeRequest, refuseWithResult),
        rejectTariffChangeRequest: ro(rejectTariffChangeRequest, refuse),
        updateStudent: ro(updateStudent, refuseAsync),
        deleteStudent: ro(deleteStudent, refuseWithResult),
        logActivity,
      }}
    >
      {children}
    </CentralDataContext.Provider>
  );
};

export const useCentralDataContext = () => {
  const context = useContext(CentralDataContext);
  if (!context) {
    throw new Error('useCentralDataContext must be used within a CentralDataProvider');
  }
  return context;
};
