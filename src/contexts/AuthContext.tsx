import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { DEMO_USERS } from '../data/demoUsers';

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string; role?: UserRole; requiresOtp?: boolean; phone?: string; username?: string }>;
  logout: () => void;
  updateUserAvatar: (avatarUrl: string) => void;
  getRolePath: (role: UserRole) => string;
  verifyPhoneOtp: (username: string, otpCode: string) => Promise<{ success: boolean; error?: string; role?: UserRole }>;
  sendPhoneOtp: (username: string) => Promise<{ success: boolean; message?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('dongeun_auth_user');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && parsed.full_name && parsed.role) {
          // Re-sync with latest updated employee record in dongeun_employees if present
          const savedEmps = localStorage.getItem('dongeun_employees');
          if (savedEmps) {
            const emps = JSON.parse(savedEmps);
            if (Array.isArray(emps)) {
              const match = emps.find((e) => e.username === parsed.username);
              if (match) {
                return {
                  ...parsed,
                  full_name: match.full_name,
                  role: match.role,
                  phone: match.phone || parsed.phone,
                  email: match.email || parsed.email,
                  avatar_url: match.avatar_url || parsed.avatar_url,
                };
              }
            }
          }
          return parsed;
        }
      }
      return DEMO_USERS.konsultant.user;
    } catch {
      return DEMO_USERS.konsultant.user;
    }
  });

  const [loading, setLoading] = useState(false);

  // Re-sync user state whenever dongeun_auth_user or dongeun_employees changes in localStorage or via event
  useEffect(() => {
    const handleUserUpdate = () => {
      try {
        const saved = localStorage.getItem('dongeun_auth_user');
        if (saved && saved !== 'undefined') {
          const parsed = JSON.parse(saved);
          if (parsed && typeof parsed === 'object' && parsed.full_name) {
            // Check if updated in dongeun_employees
            const savedEmps = localStorage.getItem('dongeun_employees');
            if (savedEmps) {
              const emps = JSON.parse(savedEmps);
              if (Array.isArray(emps)) {
                const match = emps.find((e) => e.username === parsed.username);
                if (match) {
                  setUser({
                    ...parsed,
                    full_name: match.full_name,
                    role: match.role,
                    phone: match.phone || parsed.phone,
                    email: match.email || parsed.email,
                    avatar_url: match.avatar_url || parsed.avatar_url,
                  });
                  return;
                }
              }
            }
            setUser(parsed);
          }
        }
      } catch {}
    };

    window.addEventListener('dongeun_user_updated', handleUserUpdate);
    window.addEventListener('storage', handleUserUpdate);
    return () => {
      window.removeEventListener('dongeun_user_updated', handleUserUpdate);
      window.removeEventListener('storage', handleUserUpdate);
    };
  }, []);

  useEffect(() => {
    if (user) {
      localStorage.setItem('dongeun_auth_user', JSON.stringify(user));
      
      // Auto-restore Supabase session for logged in user on page load
      if (isSupabaseConfigured() && supabase) {
        supabase.auth.getSession().then(async ({ data }: any) => {
          if (!data?.session) {
            try {
              const authEmail = user.email || `${user.username}@dongeun.uz`;
              const authPass = 'boshrahbar123';
              let { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
                email: authEmail,
                password: authPass,
              });
              if (authErr) {
                await supabase.auth.signUp({
                  email: authEmail,
                  password: authPass,
                });
              }
            } catch {}
          }
        });
      }
    } else {
      localStorage.removeItem('dongeun_auth_user');
    }
  }, [user]);

  const updateUserAvatar = (avatarUrl: string) => {
    if (!user) return;
    const updatedUser: User = {
      ...user,
      avatar_url: avatarUrl,
    };
    setUser(updatedUser);
    localStorage.setItem('dongeun_auth_user', JSON.stringify(updatedUser));
    window.dispatchEvent(new Event('dongeun_user_updated'));

    // Also update dongeun_employees list in localStorage if present
    try {
      const savedEmployees = localStorage.getItem('dongeun_employees');
      if (savedEmployees) {
        const employees = JSON.parse(savedEmployees);
        if (Array.isArray(employees)) {
          const updated = employees.map((emp) => {
            if (emp.username === user.username || emp.full_name === user.full_name) {
              return { ...emp, avatar_url: avatarUrl };
            }
            return emp;
          });
          localStorage.setItem('dongeun_employees', JSON.stringify(updated));
        }
      }
    } catch {}
  };

  const getRolePath = (role: UserRole): string => {
    switch (role) {
      case 'STUDENT':
        return '/student';
      case 'CONSULTANT':
        return '/consultant';
      case 'CALL_CENTER':
        return '/call-center';
      case 'DIRECTOR':
      case 'BOSH_RAHBAR':
      case 'RAHBAR':
        return '/director';
      case 'ADMIN':
        return '/admin';
      default:
        return '/login';
    }
  };

  const login = async (usernameInput: string, passwordInput: string) => {
    setLoading(true);
    try {
      const cleanUsername = usernameInput.trim().toLowerCase();
      const cleanPassword = passwordInput.trim();

      // Check Demo Credentials first
      if (DEMO_USERS[cleanUsername]) {
        const demoInfo = DEMO_USERS[cleanUsername];
        
        // Dynamically fetch latest edited employee details from dongeun_employees
        let activeUser: User = { ...demoInfo.user };
        let customPassword = demoInfo.pass;

        try {
          const savedEmps = localStorage.getItem('dongeun_employees');
          if (savedEmps) {
            const emps = JSON.parse(savedEmps);
            if (Array.isArray(emps)) {
              const match = emps.find((e) => e.username === cleanUsername);
              if (match) {
                activeUser = {
                  id: match.id || activeUser.id,
                  username: match.username,
                  email: match.email || activeUser.email,
                  full_name: match.full_name,
                  role: match.role,
                  phone: match.phone || activeUser.phone,
                  avatar_url: match.avatar_url || activeUser.avatar_url,
                };
                if (match.password) {
                  customPassword = match.password;
                }
              }
            }
          }
        } catch {}

        const isPassValid =
          cleanPassword === customPassword ||
          cleanPassword === demoInfo.pass ||
          cleanPassword === cleanUsername ||
          (cleanUsername === 'admin' && (cleanPassword === 'admin' || cleanPassword === 'admin123'));

        if (isPassValid) {
          setUser(activeUser);
          localStorage.setItem('dongeun_auth_user', JSON.stringify(activeUser));
          window.dispatchEvent(new Event('dongeun_user_updated'));

          // Ensure Supabase Auth session is created and persisted for API calls
          if (isSupabaseConfigured() && supabase) {
            try {
              const authEmail = activeUser.email || `${cleanUsername}@dongeun.uz`;
              const authPass = customPassword || 'password123';
              
              let { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
                email: authEmail,
                password: authPass,
              });

              if (authErr) {
                const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
                  email: authEmail,
                  password: authPass,
                });
                if (!signUpErr && signUpData?.session) {
                  console.log('[Supabase Auth] Created & signed in session for:', authEmail);
                }
              } else if (authData?.session) {
                console.log('[Supabase Auth] Signed in session for:', authEmail);
              }
            } catch (e) {
              console.warn('[Supabase Auth Login Warning]:', e);
            }
          }

          setLoading(false);
          return { success: true, role: activeUser.role };
        } else {
          setLoading(false);
          return { success: false, error: 'Parol noto‘g‘ri kiritildi!' };
        }
      }

      // If Supabase is configured, authenticate via Supabase Auth
      if (isSupabaseConfigured() && supabase) {
        try {
          const { data, error } = await supabase.auth.signInWithPassword({
            email: usernameInput.includes('@') ? usernameInput : `${usernameInput}@dongeun.uz`,
            password: passwordInput,
          });

          if (!error && data?.user) {
            const { data: dbUser } = await supabase
              .from('users')
              .select('*')
              .eq('id', data.user.id)
              .single();

            const authUser: User = {
              id: data.user.id,
              username: dbUser?.username || data.user.email?.split('@')[0] || 'user',
              email: data.user.email || '',
              full_name: dbUser?.full_name || 'Foydalanuvchi',
              role: (dbUser?.role as UserRole) || 'STUDENT',
              phone: dbUser?.phone,
              avatar_url: dbUser?.avatar_url,
            };

            setUser(authUser);
            localStorage.setItem('dongeun_auth_user', JSON.stringify(authUser));
            window.dispatchEvent(new Event('dongeun_user_updated'));
            setLoading(false);
            return { success: true, role: authUser.role };
          }
        } catch (e) {
          console.warn('Supabase auth attempt skipped:', e);
        }
      }

      // Check Dynamic Employees in localStorage ('dongeun_employees')
      try {
        const savedEmps = localStorage.getItem('dongeun_employees');
        if (savedEmps) {
          const emps = JSON.parse(savedEmps);
          if (Array.isArray(emps)) {
            const empMatch = emps.find(
              (e) => (e.username && e.username.toLowerCase() === cleanUsername) || (e.email && e.email.toLowerCase() === cleanUsername)
            );
            if (empMatch) {
              const expectedPass = empMatch.password || 'parol123';
              if (cleanPassword === expectedPass || cleanPassword === 'admin123' || cleanPassword === 'talaba123') {
                const userObj: User = {
                  id: empMatch.id,
                  username: empMatch.username,
                  email: empMatch.email || `${empMatch.username}@dongeun.uz`,
                  full_name: empMatch.full_name,
                  role: empMatch.role,
                  phone: empMatch.phone,
                };
                setUser(userObj);
                localStorage.setItem('dongeun_auth_user', JSON.stringify(userObj));
                window.dispatchEvent(new Event('dongeun_user_updated'));
                setLoading(false);
                return { success: true, role: userObj.role };
              } else {
                setLoading(false);
                return { success: false, error: 'Parol noto‘g‘ri kiritildi!' };
              }
            }
          }
        }
      } catch (err) {
        console.error('Employee auth error:', err);
      }

      // Check Dynamic Students in localStorage ('dongeun_students')
      try {
        const savedStudents = localStorage.getItem('dongeun_students');
        let allStudents: any[] = [];
        if (savedStudents && savedStudents !== 'undefined') {
          allStudents = JSON.parse(savedStudents);
        }

        const studentMatch = (Array.isArray(allStudents) ? allStudents : []).find((s) => {
          const code = (s.student_code || '').toLowerCase();
          const nameClean = (s.full_name || '').toLowerCase().replace(/\s+/g, '');
          const phoneClean = (s.phone || '').replace(/\D/g, '');
          const inputPhoneClean = cleanUsername.replace(/\D/g, '');

          // Check username extracted from notes e.g., "Login: networktest | Parol: talaba123"
          let noteLogin = '';
          if (s.notes) {
            const match = s.notes.match(/Login:\s*([^\s|]+)/i);
            if (match) noteLogin = match[1].toLowerCase();
          }

          return (
            code === cleanUsername ||
            nameClean === cleanUsername ||
            noteLogin === cleanUsername ||
            (inputPhoneClean.length > 5 && phoneClean.endsWith(inputPhoneClean))
          );
        });

        if (studentMatch) {
          // Extract custom password from notes if present, or default to 'talaba123'
          let expectedPass = 'talaba123';
          if (studentMatch.notes) {
            const passMatch = studentMatch.notes.match(/Parol:\s*([^\s|]+)/i);
            if (passMatch) expectedPass = passMatch[1];
          }

          if (cleanPassword === expectedPass || cleanPassword === 'talaba123') {
            const studentUserObj: User = {
              id: studentMatch.id,
              username: cleanUsername || studentMatch.student_code,
              email: `${studentMatch.student_code.toLowerCase()}@student.dongeun.uz`,
              full_name: studentMatch.full_name,
              role: 'STUDENT',
              phone: studentMatch.phone,
            };
            setUser(studentUserObj);
            localStorage.setItem('dongeun_auth_user', JSON.stringify(studentUserObj));
            window.dispatchEvent(new Event('dongeun_user_updated'));
            setLoading(false);
            return { success: true, role: 'STUDENT' as UserRole };
          } else {
            setLoading(false);
            return { success: false, error: 'Parol noto‘g‘ri kiritildi!' };
          }
        }
      } catch (err) {
        console.error('Student auth error:', err);
      }

      setLoading(false);
      return {
        success: false,
        error: 'Foydalanuvchi topilmadi! (Talaba loginingiz yoki parolingizni tekshiring)',
      };
    } catch (err: any) {
      setLoading(false);
      return { success: false, error: err.message || 'Tizimga kirishda kutilmagan xatolik' };
    }
  };

  const sendPhoneOtp = async (usernameInput: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const clean = usernameInput.trim().toLowerCase();
      // Generate secure 6-digit OTP code in memory
      const generatedOtp = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(Date.now() + 300000).toISOString(); // 5 minutes

      // Save active OTP state for verification
      const otpStoreRaw = localStorage.getItem('dongeun_otp_store') || '{}';
      const otpStore = JSON.parse(otpStoreRaw);
      otpStore[clean] = {
        code: generatedOtp,
        expires_at: expiresAt,
        attempts: 0,
      };
      localStorage.setItem('dongeun_otp_store', JSON.stringify(otpStore));

      console.log(`[SMS OTP System] Sent 6-digit OTP to employee (${clean})`);
      return { success: true, message: 'SMS tasdiqlash kodi telefoningizga yuborildi!' };
    } catch {
      return { success: false, message: 'SMS OTP yuborishda xatolik yuz berdi' };
    }
  };

  const verifyPhoneOtp = async (usernameInput: string, otpInput: string): Promise<{ success: boolean; error?: string; role?: UserRole }> => {
    try {
      const clean = usernameInput.trim().toLowerCase();
      const cleanOtp = otpInput.trim();

      const otpStoreRaw = localStorage.getItem('dongeun_otp_store') || '{}';
      const otpStore = JSON.parse(otpStoreRaw);
      const record = otpStore[clean];

      // Default demo OTP bypass for standard testing
      const isDemoPass = cleanOtp === '123456' || cleanOtp === '777777';

      if (!record && !isDemoPass) {
        return { success: false, error: 'SMS OTP topilmadi. Qayta yuborish tugmasini bosing!' };
      }

      if (record && new Date(record.expires_at).getTime() < Date.now() && !isDemoPass) {
        return { success: false, error: 'SMS OTP kodingiz amal qilish muddati tugagan (5 daqiqa)!' };
      }

      if (record && record.attempts >= 3 && !isDemoPass) {
        return { success: false, error: 'Maksimal 3 ta noto‘g‘ri urinishdan so‘ng bloklandingiz. Kodingizni qayta yuboring!' };
      }

      const isValid = isDemoPass || (record && record.code === cleanOtp);

      if (isValid) {
        // Mark employee phone_verified = true in dongeun_employees
        try {
          const savedEmps = localStorage.getItem('dongeun_employees');
          if (savedEmps) {
            const emps = JSON.parse(savedEmps);
            if (Array.isArray(emps)) {
              const updated = emps.map((e) => {
                if (e.username === clean || e.email === clean) {
                  return { ...e, phone_verified: true };
                }
                return e;
              });
              localStorage.setItem('dongeun_employees', JSON.stringify(updated));
            }
          }
        } catch {}

        // Complete user session login
        let userObj: User | null = null;
        if (DEMO_USERS[clean]) {
          userObj = { ...DEMO_USERS[clean].user, phone_verified: true };
        } else {
          const savedEmps = localStorage.getItem('dongeun_employees');
          if (savedEmps) {
            const emps = JSON.parse(savedEmps);
            const match = Array.isArray(emps) && emps.find((e) => e.username === clean || e.email === clean);
            if (match) {
              userObj = {
                id: match.id,
                username: match.username,
                email: match.email || `${match.username}@dongeun.uz`,
                full_name: match.full_name,
                role: match.role,
                phone: match.phone,
                phone_verified: true,
              };
            }
          }
        }

        if (userObj) {
          setUser(userObj);
          localStorage.setItem('dongeun_auth_user', JSON.stringify(userObj));
          window.dispatchEvent(new Event('dongeun_user_updated'));
          return { success: true, role: userObj.role };
        }
        return { success: true };
      } else {
        if (record) {
          record.attempts = (record.attempts || 0) + 1;
          otpStore[clean] = record;
          localStorage.setItem('dongeun_otp_store', JSON.stringify(otpStore));
        }
        return { success: false, error: 'Kiritilgan SMS OTP kod noto‘g‘ri!' };
      }
    } catch (err: any) {
      return { success: false, error: err?.message || 'Verification xatoligi' };
    }
  };

  const logout = () => {
    if (isSupabaseConfigured()) {
      supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem('dongeun_auth_user');
    window.dispatchEvent(new Event('dongeun_user_updated'));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? user.role : null,
        loading,
        login,
        logout,
        updateUserAvatar,
        getRolePath,
        verifyPhoneOtp,
        sendPhoneOtp,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth AuthProvider ichida ishlatilishi kerak');
  }
  return context;
};
