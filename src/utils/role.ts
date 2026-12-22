import { UserRole } from '../types/health';

export const ROLE_STORAGE_KEY = 'sahabat_sehat_ibu_role_v1';

export interface RoleMeta {
  id: UserRole;
  title: string;
  shortLabel: string;
  subtitle: string;
  description: string;
  ctaLabel: string;
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  ibu: {
    id: 'ibu',
    title: 'Ibu',
    shortLabel: 'Ibu (Pengguna Utama)',
    subtitle: 'Kelola & catat kesehatan harian',
    description:
      'Akses penuh untuk mencatat gula darah, menandai atau mengatur jadwal obat, air putih, gejala, aktivitas, dan kontak darurat.',
    ctaLabel: 'Masuk sebagai Ibu',
  },
  monitoring: {
    id: 'monitoring',
    title: 'Monitoring',
    shortLabel: 'Monitoring (Hanya Lihat)',
    subtitle: 'Untuk anak & keluarga',
    description:
      'Hanya dapat melihat data, grafik, dan riwayat kesehatan Ibu agar catatan tidak berubah secara tidak sengaja.',
    ctaLabel: 'Masuk Mode Monitoring',
  },
};

export function parseStoredRole(raw?: string | null): UserRole | null {
  if (!raw) return null;
  const clean = raw.trim().toLowerCase();
  if (clean === 'ibu' || clean === 'monitoring') {
    return clean;
  }
  return null;
}

export function canEditHealthData(role: UserRole | null | undefined): boolean {
  return role === 'ibu';
}

export function getRoleMeta(role: UserRole): RoleMeta {
  return ROLE_META[role];
}

export function loadStoredRole(): UserRole | null {
  try {
    return parseStoredRole(window.localStorage.getItem(ROLE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveStoredRole(role: UserRole): void {
  try {
    window.localStorage.setItem(ROLE_STORAGE_KEY, role);
  } catch {
    // ignore storage errors
  }
}

export function clearStoredRole(): void {
  try {
    window.localStorage.removeItem(ROLE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
