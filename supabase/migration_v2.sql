-- ============================================================
-- MIGRATION V2 — Smart Closing Kasir
-- Tambahkan kolom soft delete, edited_by, activity_log
-- ============================================================

-- Soft delete columns untuk closing_reports
ALTER TABLE public.closing_reports
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz,
  ADD COLUMN IF NOT EXISTS edited_by uuid REFERENCES public.users(id),
  ADD COLUMN IF NOT EXISTS edited_at timestamptz;

-- Tabel activity log
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  aktivitas text NOT NULL,
  data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON public.activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at DESC);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "activity_logs_select_own" ON public.activity_logs;
CREATE POLICY "activity_logs_select_own"
  ON public.activity_logs FOR SELECT
  USING (auth.uid() = user_id OR EXISTS (
    SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin', 'owner')
  ));

DROP POLICY IF EXISTS "activity_logs_insert_own" ON public.activity_logs;
CREATE POLICY "activity_logs_insert_own"
  ON public.activity_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Update RLS closing_reports untuk soft delete (exclude deleted)
DROP POLICY IF EXISTS "closing_select_own_or_admin" ON public.closing_reports;
CREATE POLICY "closing_select_own_or_admin"
  ON public.closing_reports FOR SELECT
  USING (
    deleted_at IS NULL AND (
      auth.uid() = user_id
      OR EXISTS (
        SELECT 1 FROM public.users u
        WHERE u.id = auth.uid() AND u.role IN ('admin', 'owner')
      )
    )
  );

-- Policy khusus recycle bin (melihat data terhapus milik sendiri)
DROP POLICY IF EXISTS "closing_select_deleted_own" ON public.closing_reports;
CREATE POLICY "closing_select_deleted_own"
  ON public.closing_reports FOR SELECT
  USING (
    deleted_at IS NOT NULL AND auth.uid() = user_id
  );

-- expenses update policy
DROP POLICY IF EXISTS "expenses_update_via_report" ON public.expenses;
CREATE POLICY "expenses_update_via_report"
  ON public.expenses FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.closing_reports cr
      WHERE cr.id = closing_report_id
        AND (
          cr.user_id = auth.uid()
          OR EXISTS (SELECT 1 FROM public.users u WHERE u.id = auth.uid() AND u.role IN ('admin','owner'))
        )
    )
  );
