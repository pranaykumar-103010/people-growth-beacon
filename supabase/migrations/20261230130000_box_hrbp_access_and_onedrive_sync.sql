-- HRBPs see the people whose "Box HRBP" (column Q of the employee sheet) is them, and nobody else as an HRBP.
-- Also adds the status record for automatic updates from OneDrive.
-- Run after 20261228120000_employee_sheet_import.sql. Safe to run twice; changes no employee record.
BEGIN;

-- Removes two older routes: the sheet's "HRBP" column, and the whole-department list (hrbp_scopes).
DROP POLICY IF EXISTS "Employees readable by allowed viewers" ON public.employees;
CREATE POLICY "Employees readable by allowed viewers" ON public.employees
FOR SELECT TO authenticated USING (
  (SELECT public.has_role(auth.uid(),'hrbp_admin'))
  OR (
    lower(coalesce(email,'')) <> (SELECT public.current_user_email())
    AND (
      lower(box_hrbp_email) = (SELECT public.current_user_email())
      OR emp_id = ANY ((SELECT public.my_team_emp_ids())::text[])
    )
  )
);

DROP POLICY IF EXISTS "HRBP reads own people" ON public.employee_private;
CREATE POLICY "HRBP reads own people" ON public.employee_private FOR SELECT TO authenticated USING (EXISTS (
  SELECT 1 FROM public.employees e WHERE e.emp_id = employee_private.emp_id
    AND lower(coalesce(e.email,'')) <> (SELECT public.current_user_email())
    AND lower(e.box_hrbp_email) = (SELECT public.current_user_email())
));

-- Admin access for accounts that already exist. New accounts get it when they are created.
INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'hrbp_admin'::app_role FROM public.profiles p
WHERE lower(p.email) IN ('pranay.kumar@fieldassist.com','sumiti@fieldassist.com','pranay.kumar@flick2know.com','sumiti@flick2know.com')
ON CONFLICT DO NOTHING;

-- One row: which version of the sheet the dashboard holds, and how the last check went.
CREATE TABLE IF NOT EXISTS public.sheet_sync (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  file_version text,
  synced_at timestamptz,
  checked_at timestamptz,
  message text,
  failed boolean NOT NULL DEFAULT false
);
REVOKE ALL ON public.sheet_sync FROM anon, authenticated;
GRANT SELECT ON public.sheet_sync TO authenticated;
GRANT ALL ON public.sheet_sync TO service_role;
ALTER TABLE public.sheet_sync ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read sheet sync" ON public.sheet_sync;
CREATE POLICY "Admins read sheet sync" ON public.sheet_sync FOR SELECT TO authenticated
  USING ((SELECT public.has_role(auth.uid(),'hrbp_admin')));

NOTIFY pgrst, 'reload schema';
COMMIT;
