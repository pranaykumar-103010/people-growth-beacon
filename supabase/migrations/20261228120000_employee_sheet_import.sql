-- Prepares the dashboard for the company-wide HRBP employee sheet.
-- Adds columns and access rules only: no employee record is changed or deleted.
-- Safe to run twice.
BEGIN;

ALTER TABLE public.employees
  ADD COLUMN IF NOT EXISTS box_name text,
  ADD COLUMN IF NOT EXISTS box_owner_email text,
  ADD COLUMN IF NOT EXISTS box_hrbp_email text,
  ADD COLUMN IF NOT EXISTS hrbp_email text,
  ADD COLUMN IF NOT EXISTS job_status text,
  ADD COLUMN IF NOT EXISTS last_working_day date,
  ADD COLUMN IF NOT EXISTS resignation_type text,
  ADD COLUMN IF NOT EXISTS h1_2026_rating numeric,
  ADD COLUMN IF NOT EXISTS sheet_synced_at timestamptz,
  -- Columns that only hold a filler value because the table does not allow blanks.
  ADD COLUMN IF NOT EXISTS unrated_fields text[] NOT NULL DEFAULT '{}';
CREATE INDEX IF NOT EXISTS employees_email_lower_idx ON public.employees (lower(email));

-- Once someone records a real value, it stops being a filler.
CREATE OR REPLACE FUNCTION public.clear_unrated_fields()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.h2_rating IS DISTINCT FROM OLD.h2_rating THEN NEW.unrated_fields := array_remove(NEW.unrated_fields, 'h2_rating'); END IF;
  IF NEW.annual_rating IS DISTINCT FROM OLD.annual_rating THEN NEW.unrated_fields := array_remove(NEW.unrated_fields, 'annual_rating'); END IF;
  IF NEW.potential_rating IS DISTINCT FROM OLD.potential_rating THEN NEW.unrated_fields := array_remove(NEW.unrated_fields, 'potential_rating'); END IF;
  IF NEW.attrition_risk IS DISTINCT FROM OLD.attrition_risk THEN NEW.unrated_fields := array_remove(NEW.unrated_fields, 'attrition_risk'); END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_employees_unrated ON public.employees;
CREATE TRIGGER trg_employees_unrated BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION public.clear_unrated_fields();

-- Everyone below a manager, worked out once per page load instead of once per employee.
-- UNION (not UNION ALL) stops the walk when someone reports to themselves.
CREATE OR REPLACE FUNCTION public.my_team_emp_ids()
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH RECURSIVE me AS (SELECT public.current_user_email() AS email),
  team AS (
    SELECT e.emp_id, lower(e.email) AS email FROM public.employees e, me
    WHERE me.email <> '' AND me.email IN (lower(e.manager_email), lower(e.rollup_manager_email), lower(e.function_head_email))
    UNION
    SELECT e.emp_id, lower(e.email) FROM public.employees e JOIN team t ON lower(e.manager_email) = t.email
  )
  SELECT coalesce(array_agg(DISTINCT emp_id), '{}') FROM team
$$;
REVOKE EXECUTE ON FUNCTION public.my_team_emp_ids() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_team_emp_ids() TO authenticated;

-- The older per-employee check had no stop for that case. Kept working in case anything still calls it.
CREATE OR REPLACE FUNCTION public.is_in_rollup_chain(_viewer_email text, _emp_id text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN coalesce(_viewer_email,'') <> '' AND EXISTS (
    WITH RECURSIVE chain AS (
      SELECT lower(coalesce(manager_email,'')) AS mgr FROM public.employees WHERE emp_id = _emp_id
      UNION
      SELECT lower(coalesce(e.manager_email,'')) FROM public.employees e JOIN chain c ON lower(e.email) = c.mgr WHERE c.mgr <> ''
    )
    SELECT 1 FROM chain WHERE mgr = lower(_viewer_email));
END $$;

-- Who can open a record: admins, the person's HRBP, and the managers above them.
-- A person cannot open their own record, because it holds risk and rating notes.
DROP POLICY IF EXISTS "Employees readable by allowed viewers" ON public.employees;
CREATE POLICY "Employees readable by allowed viewers" ON public.employees
FOR SELECT TO authenticated USING (
  (SELECT public.has_role(auth.uid(),'hrbp_admin'))
  OR (
    lower(coalesce(email,'')) <> (SELECT public.current_user_email())
    AND (
      lower(hrbp_email) = (SELECT public.current_user_email())
      OR lower(box_hrbp_email) = (SELECT public.current_user_email())
      OR public.is_scoped_hrbp((SELECT public.current_user_email()), department)
      OR emp_id = ANY ((SELECT public.my_team_emp_ids())::text[])
    )
  )
);

-- Confidential columns of the sheet. Only admins and the person's own HRBP can read them.
CREATE TABLE IF NOT EXISTS public.employee_private (
  emp_id text PRIMARY KEY REFERENCES public.employees(emp_id) ON DELETE CASCADE,
  hrbp_rag text,
  flight_risk text,
  remarks text,
  action_taken text,
  action_status text,
  last_connect text,
  nj_rating numeric,
  leaving_first_thought text,
  leaving_trigger text,
  leaving_could_have_changed text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.employee_private FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_private TO authenticated;
GRANT ALL ON public.employee_private TO service_role;
ALTER TABLE public.employee_private ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage private" ON public.employee_private;
CREATE POLICY "Admins manage private" ON public.employee_private FOR ALL TO authenticated
  USING ((SELECT public.has_role(auth.uid(),'hrbp_admin'))) WITH CHECK ((SELECT public.has_role(auth.uid(),'hrbp_admin')));
DROP POLICY IF EXISTS "HRBP reads own people" ON public.employee_private;
CREATE POLICY "HRBP reads own people" ON public.employee_private FOR SELECT TO authenticated USING (EXISTS (
  SELECT 1 FROM public.employees e WHERE e.emp_id = employee_private.emp_id
    AND lower(coalesce(e.email,'')) <> (SELECT public.current_user_email())
    AND (SELECT public.current_user_email()) IN (lower(e.hrbp_email), lower(e.box_hrbp_email))
));

-- HRBP actions name employees, so they are no longer readable by every signed-in person.
DROP POLICY IF EXISTS hrbp_actions_read ON public.hrbp_actions;
CREATE POLICY hrbp_actions_read ON public.hrbp_actions FOR SELECT TO authenticated USING (
  (SELECT public.has_role(auth.uid(),'hrbp_admin'))
  OR (SELECT public.current_user_email()) IN (lower(created_by), lower(assigned_hrbp), lower(manager_email))
);

-- profiles.email decides what a person sees, so people must not edit it. The app never does.
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;

-- New accounts: company addresses only, both before and after the move to Microsoft sign-in.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _email text := lower(NEW.email);
  _role app_role;
BEGIN
  IF _email IS NULL OR _email !~ '^[^@]+@(fieldassist\.com|flick2know\.com|fieldassist\.in)$' THEN
    RAISE EXCEPTION 'Only FieldAssist accounts can sign in';
  END IF;
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email))
  ON CONFLICT (id) DO NOTHING;
  IF _email IN ('pranay.kumar@fieldassist.com','sumiti@fieldassist.com','pranay.kumar@flick2know.com','sumiti@flick2know.com') THEN
    _role := 'hrbp_admin';
  ELSIF EXISTS (SELECT 1 FROM public.employees WHERE lower(function_head_email) = _email) THEN
    _role := 'function_head';
  ELSIF EXISTS (SELECT 1 FROM public.employees WHERE lower(rollup_manager_email) = _email) THEN
    _role := 'rollup_manager';
  ELSE
    _role := 'manager';
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, _role) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

NOTIFY pgrst, 'reload schema';
COMMIT;
