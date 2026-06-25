import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lead, Student, Attendance, Fee, Task, AppUser } from './types';
import { leadsService } from './services/leadsService';
import { studentsService } from './services/studentsService';
import { attendanceService } from './services/attendanceService';
import { feesService } from './services/feesService';
import { tasksService } from './services/tasksService';
import { authService } from './services/authService';

// Re-export domain types so existing imports from '../store' keep working.
export type { Lead, Student, Attendance, Fee, Task, AppUser } from './types';

// ---------------------------------------------------------------------------
// Auth store — backed by Supabase Auth.
// login is now async (returns a Promise<boolean>); initialize() restores the
// session on app load. user holds the profile (name + role).
// ---------------------------------------------------------------------------
interface AuthState {
  user: AppUser | null;
  initializing: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  initializing: true,

  login: async (email, password) => {
    const user = await authService.login(email, password);
    if (user) {
      set({ user });
      return true;
    }
    return false;
  },

  logout: async () => {
    await authService.logout();
    set({ user: null });
    // Clear server-derived data on logout.
    useCRMStore.getState().clearData();
  },

  initialize: async () => {
    try {
      const user = await authService.getCurrentUser();
      set({ user, initializing: false });
    } catch {
      set({ user: null, initializing: false });
    }
    // Keep state in sync if the session changes (refresh, sign-out elsewhere).
    authService.onAuthStateChange((user) => set({ user }));
  },
}));

// ---------------------------------------------------------------------------
// CRM store — business data from Supabase. Method names and the shape of the
// arrays are unchanged so existing pages keep working. Mutations call the
// services, then update local state from the returned rows.
// UI preferences (currency, theme, teamList) remain persisted in localStorage.
// ---------------------------------------------------------------------------
interface CRMState {
  leads: Lead[];
  students: Student[];
  attendance: Attendance[];
  fees: Fee[];
  tasks: Task[];
  currency: string;
  theme: 'light' | 'dark';
  teamList: string[];

  loading: boolean;
  error: string | null;

  fetchAll: () => Promise<void>;
  clearData: () => void;
  clearError: () => void;

  // Lead actions
  addLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => Promise<void>;
  updateLead: (id: string, lead: Partial<Lead>) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;

  // Student actions
  addStudent: (student: Omit<Student, 'id'>) => Promise<void>;
  updateStudent: (id: string, student: Partial<Student>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;

  // Attendance actions
  markAttendance: (studentId: string, studentName: string, status: Attendance['status']) => Promise<void>;

  // Fee actions
  addFee: (fee: Omit<Fee, 'id' | 'paidAmount' | 'status'> & { paidAmount?: number; status?: Fee['status'] }) => Promise<void>;
  updateFee: (id: string, fee: Partial<Fee>) => Promise<void>;
  recordPayment: (feeId: string, amount: number, note?: string) => Promise<void>;
  deleteFee: (id: string) => Promise<void>;

  // Task actions
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => Promise<void>;
  updateTask: (id: string, task: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Settings
  setCurrency: (currency: string) => void;
  setTheme: (theme: 'light' | 'dark') => void;
  refreshData: () => Promise<void>;
}

const today = () => new Date().toISOString().split('T')[0];

export const useCRMStore = create<CRMState>()(
  persist(
    (set, get) => ({
      leads: [],
      students: [],
      attendance: [],
      fees: [],
      tasks: [],
      currency: 'INR',
      theme: 'light',
      teamList: ['Admin', 'Manager', 'Coordinator'],
      loading: false,
      error: null,

      fetchAll: async () => {
        set({ loading: true, error: null });
        try {
          const [leads, students, attendance, fees, tasks] = await Promise.all([
            leadsService.list(),
            studentsService.list(),
            attendanceService.list(),
            feesService.list(),
            tasksService.list(),
          ]);
          set({ leads, students, attendance, fees, tasks, loading: false });
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to load data', loading: false });
        }
      },

      clearData: () =>
        set({ leads: [], students: [], attendance: [], fees: [], tasks: [], error: null }),

      clearError: () => set({ error: null }),

      // ----- Leads -----
      addLead: async (lead) => {
        try {
          const created = await leadsService.create(lead);
          set((s) => ({ leads: [created, ...s.leads] }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to add lead' });
        }
      },
      updateLead: async (id, patch) => {
        try {
          const updated = await leadsService.update(id, patch);
          set((s) => ({ leads: s.leads.map((l) => (l.id === id ? updated : l)) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to update lead' });
        }
      },
      deleteLead: async (id) => {
        try {
          await leadsService.remove(id);
          set((s) => ({ leads: s.leads.filter((l) => l.id !== id) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to delete lead' });
        }
      },

      // ----- Students -----
      addStudent: async (student) => {
        try {
          const created = await studentsService.create(student);
          set((s) => ({ students: [...s.students, created] }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to add student' });
        }
      },
      updateStudent: async (id, patch) => {
        try {
          const updated = await studentsService.update(id, patch);
          set((s) => ({ students: s.students.map((x) => (x.id === id ? updated : x)) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to update student' });
        }
      },
      deleteStudent: async (id) => {
        try {
          await studentsService.remove(id);
          set((s) => ({ students: s.students.filter((x) => x.id !== id) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to delete student' });
        }
      },

      // ----- Attendance (upsert today's record) -----
      markAttendance: async (studentId, studentName, status) => {
        try {
          const rec = await attendanceService.mark(studentId, studentName, today(), status);
          set((s) => {
            const exists = s.attendance.some((a) => a.id === rec.id);
            return {
              attendance: exists
                ? s.attendance.map((a) => (a.id === rec.id ? rec : a))
                : [rec, ...s.attendance],
            };
          });
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to mark attendance' });
        }
      },

      // ----- Fees -----
      addFee: async (fee) => {
        try {
          const created = await feesService.create({
            studentId: fee.studentId,
            studentName: fee.studentName,
            amount: fee.amount,
            dueDate: fee.dueDate,
            description: fee.description,
            status: fee.status,
          });
          set((s) => ({ fees: [...s.fees, created] }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to add fee' });
        }
      },
      updateFee: async (id, patch) => {
        try {
          const updated = await feesService.update(id, patch);
          set((s) => ({ fees: s.fees.map((f) => (f.id === id ? updated : f)) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to update fee' });
        }
      },
      recordPayment: async (feeId, amount, note) => {
        try {
          const updated = await feesService.recordPayment(feeId, amount, note);
          set((s) => ({ fees: s.fees.map((f) => (f.id === feeId ? updated : f)) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to record payment' });
        }
      },
      deleteFee: async (id) => {
        try {
          await feesService.remove(id);
          set((s) => ({ fees: s.fees.filter((f) => f.id !== id) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to delete fee' });
        }
      },

      // ----- Tasks -----
      addTask: async (task) => {
        try {
          const created = await tasksService.create(task);
          set((s) => ({ tasks: [created, ...s.tasks] }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to add task' });
        }
      },
      updateTask: async (id, patch) => {
        try {
          const updated = await tasksService.update(id, patch);
          set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? updated : t)) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to update task' });
        }
      },
      deleteTask: async (id) => {
        try {
          await tasksService.remove(id);
          set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) }));
        } catch (e) {
          set({ error: e instanceof Error ? e.message : 'Failed to delete task' });
        }
      },

      // ----- Settings / prefs (local) -----
      setCurrency: (currency) => set({ currency }),
      setTheme: (theme) => set({ theme }),
      refreshData: async () => {
        await get().fetchAll();
      },
    }),
    {
      name: 'crm-prefs',
      // Persist ONLY UI preferences. Business data lives in Supabase.
      partialize: (state) => ({
        currency: state.currency,
        theme: state.theme,
        teamList: state.teamList,
      }),
    }
  )
);
