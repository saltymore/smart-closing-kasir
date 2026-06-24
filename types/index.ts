// ============================================================
// TYPE DEFINITIONS — Smart Closing Kasir
// ============================================================

export type KategoriPengeluaran = 'belanja' | 'gas' | 'batu_es' | 'makan' | 'lainnya';

export type StatusClosing = 'aman' | 'plus' | 'minus';

export type SumberInput = 'manual' | 'ocr';

export type UserRole = 'kasir' | 'admin' | 'owner';

export interface UserProfile {
  id: string;
  nama_kasir: string;
  email: string;
  role: UserRole;
  nama_toko: string | null;
  no_hp: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Expense {
  id: string;
  closing_report_id: string;
  kategori: KategoriPengeluaran;
  label: string | null;
  jumlah: number;
  created_at: string;
}

export interface ExpenseInput {
  kategori: KategoriPengeluaran;
  label?: string;
  jumlah: number;
}

export interface ClosingReport {
  id: string;
  user_id: string;
  tanggal: string;
  nama_kasir: string;
  kas_awal: number;
  total_penjualan: number;
  uang_fisik: number;
  total_pengeluaran: number;
  uang_seharusnya: number;
  selisih: number;
  status: StatusClosing;
  sumber_input: SumberInput;
  foto_url: string | null;
  catatan: string | null;
  deleted_at: string | null;
  edited_by: string | null;
  edited_at: string | null;
  created_at: string;
  updated_at: string;
  expenses?: Expense[];
}

export interface DiscrepancyReason {
  id: string;
  kode: string;
  label: string;
  kategori_terkait: KategoriPengeluaran | null;
  is_active: boolean;
  created_at: string;
}

export interface DiscrepancyHistory {
  id: string;
  closing_report_id: string;
  discrepancy_reason_id: string;
  user_id: string;
  keterangan_tambahan: string | null;
  created_at: string;
  discrepancy_reasons?: DiscrepancyReason;
}

export interface ClosingFormInput {
  tanggal: string;
  nama_kasir: string;
  kas_awal: number;
  total_penjualan: number;
  uang_fisik: number;
  expenses: ExpenseInput[];
  catatan?: string;
  sumber_input: SumberInput;
  foto_url?: string;
}

export interface ClosingCalculation {
  total_pengeluaran: number;
  uang_seharusnya: number;
  selisih: number;
  status: StatusClosing;
}

export interface MatchSuggestion {
  combination: ExpenseInput[];
  total: number;
  confidence: 'exact' | 'close';
}

export interface MonthlyStats {
  total_closing: number;
  jumlah_plus: number;
  jumlah_minus: number;
  jumlah_aman: number;
  total_uang_plus: number;
  total_uang_minus: number;
  rata_rata_selisih: number;
  daily_data: { tanggal: string; selisih: number; status: StatusClosing }[];
}

export interface PatternAnalysis {
  reason: DiscrepancyReason;
  count: number;
  percentage: number;
}

export interface OcrExtractionResult {
  kas_awal?: number;
  total_penjualan?: number;
  belanja?: number;
  gas?: number;
  batu_es?: number;
  makan?: number;
  raw_text: string;
  confidence: number;
}

export interface ActivityLog {
  id: string;
  user_id: string | null;
  aktivitas: string;
  data: Record<string, unknown> | null;
  created_at: string;
}

export interface DashboardSummary {
  total_closing_hari_ini: number;
  total_penjualan_hari_ini: number;
  total_pengeluaran_hari_ini: number;
  total_selisih_hari_ini: number;
  jumlah_closing_bulan_ini: number;
}
