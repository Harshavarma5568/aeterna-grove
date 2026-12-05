import { create } from 'zustand';

export interface Toast { id: string; kind: 'success' | 'error' | 'info'; message: string; }
interface ToastState { toasts: Toast[]; push: (kind: Toast['kind'], message: string) => void; dismiss: (id: string) => void; }

export const useToast = create<ToastState>((set, get) => ({
  toasts: [],
  push: (kind, message) => {
    const id = Math.random().toString(36).slice(2, 9);
    set({ toasts: [...get().toasts, { id, kind, message }] });
    setTimeout(() => get().dismiss(id), 4200);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
