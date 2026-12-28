-- Microsoft sign-in with @fieldassist.com addresses.
-- Access is decided by matching the signed-in email to these columns, so the
-- addresses must move to the new domain together with the login change.
-- Only the part after the @ changes. Safe to run twice.
BEGIN;

CREATE OR REPLACE FUNCTION public.to_company_email(_email text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT regexp_replace(_email, '@(flick2know\.com|fieldassist\.in)\s*$', '@fieldassist.com', 'i')
$$;

UPDATE public.employees SET
  email = public.to_company_email(email),
  manager_email = public.to_company_email(manager_email),
  rollup_manager_email = public.to_company_email(rollup_manager_email),
  function_head_email = public.to_company_email(function_head_email)
WHERE concat_ws(' ', email, manager_email, rollup_manager_email, function_head_email) ~* '@(flick2know\.com|fieldassist\.in)';

-- Insert-then-delete, so an address already present on the new domain is kept.
INSERT INTO public.employee_directory (email, display_name, created_at)
  SELECT public.to_company_email(email), display_name, created_at FROM public.employee_directory
  WHERE email ~* '@(flick2know\.com|fieldassist\.in)\s*$'
  ON CONFLICT (email) DO NOTHING;
DELETE FROM public.employee_directory WHERE email ~* '@(flick2know\.com|fieldassist\.in)\s*$';

INSERT INTO public.hrbp_scopes (user_email, department, created_at)
  SELECT public.to_company_email(user_email), department, created_at FROM public.hrbp_scopes
  WHERE user_email ~* '@(flick2know\.com|fieldassist\.in)\s*$'
  ON CONFLICT (user_email, department) DO NOTHING;
DELETE FROM public.hrbp_scopes WHERE user_email ~* '@(flick2know\.com|fieldassist\.in)\s*$';

UPDATE public.open_positions SET hiring_manager_email = public.to_company_email(hiring_manager_email)
  WHERE hiring_manager_email ~* '@(flick2know\.com|fieldassist\.in)\s*$';
UPDATE public.hrbp_actions SET
  manager_email = public.to_company_email(manager_email),
  created_by = public.to_company_email(created_by),
  assigned_hrbp = public.to_company_email(assigned_hrbp)
WHERE concat_ws(' ', manager_email, created_by, assigned_hrbp) ~* '@(flick2know\.com|fieldassist\.in)';
-- audit_log is history and is left as it was written.

-- First Microsoft sign-in creates a new account. Refuse other domains, and give
-- the person the same role as their earlier Google account.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _email text := lower(NEW.email);
  _role app_role;
BEGIN
  IF _email IS NULL OR _email !~ '^[^@]+@fieldassist\.com$' THEN
    RAISE EXCEPTION 'Only @fieldassist.com accounts can sign in';
  END IF;

  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email))
  ON CONFLICT (id) DO NOTHING;

  IF _email IN ('pranay.kumar@fieldassist.com','sumiti@fieldassist.com') OR EXISTS (
    SELECT 1 FROM auth.users u JOIN public.user_roles r ON r.user_id = u.id
    WHERE u.id <> NEW.id AND r.role = 'hrbp_admin' AND lower(public.to_company_email(u.email)) = _email
  ) THEN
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

-- profiles.email decides what a person can see, so people must not edit it.
-- The app never updates profiles.
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;

COMMIT;
