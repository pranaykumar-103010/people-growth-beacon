-- Sign-in with an employee ID and a code sent to the mobile number on record.
-- Run after 20261228120000_employee_sheet_import.sql. Safe to run twice; changes no employee record.
BEGIN;

-- The one mobile number each employee signs in with: country code + number, digits only.
CREATE TABLE IF NOT EXISTS public.employee_logins (
  emp_id text PRIMARY KEY REFERENCES public.employees(emp_id) ON DELETE CASCADE ON UPDATE CASCADE,
  phone text NOT NULL CHECK (phone ~ '^[1-9][0-9]{9,14}$'),
  updated_at timestamptz NOT NULL DEFAULT now(),
  -- Deferred, so one upload can swap two people's numbers.
  CONSTRAINT employee_logins_phone_key UNIQUE (phone) DEFERRABLE INITIALLY DEFERRED
);
REVOKE ALL ON public.employee_logins FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.employee_logins TO authenticated;
GRANT ALL ON public.employee_logins TO service_role;
ALTER TABLE public.employee_logins ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins manage logins" ON public.employee_logins;
CREATE POLICY "Admins manage logins" ON public.employee_logins FOR ALL TO authenticated
  USING ((SELECT public.has_role(auth.uid(),'hrbp_admin'))) WITH CHECK ((SELECT public.has_role(auth.uid(),'hrbp_admin')));

-- Which employee an account was created for, so a number that moves to someone else loses the old role.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS emp_id text;

-- The current employee behind a mobile number. Nobody, once they have left.
CREATE OR REPLACE FUNCTION public.employee_of_phone(_phone text)
RETURNS TABLE (emp_id text, email text, name text) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.emp_id, lower(e.email), e.name
  FROM public.employee_logins l JOIN public.employees e ON e.emp_id = l.emp_id
  WHERE l.phone = ltrim(_phone, '+') AND e.active AND coalesce(e.email,'') <> ''
$$;
REVOKE EXECUTE ON FUNCTION public.employee_of_phone(text) FROM PUBLIC, anon, authenticated;

-- Every access rule asks this function who is looking. For a mobile sign-in the answer always comes
-- from the employee record as it is now, never from what the person typed or from an old copy.
CREATE OR REPLACE FUNCTION public.current_user_email() RETURNS text
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE _phone text;
BEGIN
  SELECT u.phone INTO _phone FROM auth.users u WHERE u.id = auth.uid();
  IF coalesce(_phone,'') <> '' THEN
    RETURN (SELECT p.email FROM public.employee_of_phone(_phone) p);
  END IF;
  RETURN coalesce((SELECT lower(p.email) FROM public.profiles p WHERE p.id = auth.uid()), lower(auth.jwt() ->> 'email'));
END $$;
REVOKE EXECUTE ON FUNCTION public.current_user_email() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_email() TO authenticated;

-- The sign-in page calls this after the code is accepted.
CREATE OR REPLACE FUNCTION public.is_my_employee_id(_emp_id text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users u, LATERAL public.employee_of_phone(u.phone) p
    WHERE u.id = auth.uid() AND upper(p.emp_id) = upper(trim(_emp_id)))
$$;
REVOKE EXECUTE ON FUNCTION public.is_my_employee_id(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_my_employee_id(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.role_for_email(_email text)
RETURNS app_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT CASE
    WHEN lower(_email) IN ('pranay.kumar@fieldassist.com','sumiti@fieldassist.com','pranay.kumar@flick2know.com','sumiti@flick2know.com') THEN 'hrbp_admin'
    WHEN EXISTS (SELECT 1 FROM public.employees WHERE lower(function_head_email) = lower(_email)) THEN 'function_head'
    WHEN EXISTS (SELECT 1 FROM public.employees WHERE lower(rollup_manager_email) = lower(_email)) THEN 'rollup_manager'
    ELSE 'manager' END::app_role
$$;
REVOKE EXECUTE ON FUNCTION public.role_for_email(text) FROM PUBLIC, anon, authenticated;

-- New accounts: a mobile number on record, or a company email. Anything else is refused, and no code is sent.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _email text := lower(NEW.email);
  _name text := NEW.raw_user_meta_data->>'full_name';
  _emp text;
BEGIN
  IF coalesce(NEW.phone,'') <> '' THEN
    SELECT p.emp_id, p.email, p.name INTO _emp, _email, _name FROM public.employee_of_phone(NEW.phone) p;
    IF _emp IS NULL THEN RAISE EXCEPTION 'This mobile number is not on record'; END IF;
  ELSIF _email IS NULL OR _email !~ '^[^@]+@(fieldassist\.com|flick2know\.com|fieldassist\.in)$' THEN
    RAISE EXCEPTION 'Only FieldAssist accounts can sign in';
  END IF;
  INSERT INTO public.profiles (id, email, full_name, emp_id)
  VALUES (NEW.id, _email, coalesce(_name, _email), _emp) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, public.role_for_email(_email)) ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;

-- Keeps accounts in step when a number, an email or someone's employment changes.
CREATE OR REPLACE FUNCTION public.refresh_phone_account(_phone text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _user uuid; _had text; _emp text; _email text; _name text;
BEGIN
  SELECT u.id INTO _user FROM auth.users u WHERE u.phone = _phone;
  IF _user IS NULL THEN RETURN; END IF;
  SELECT p.emp_id, p.email, p.name INTO _emp, _email, _name FROM public.employee_of_phone(_phone) p;
  SELECT p.emp_id INTO _had FROM public.profiles p WHERE p.id = _user;
  -- A different person, or nobody: the old role must not carry over.
  IF _emp IS NULL OR _had IS DISTINCT FROM _emp THEN DELETE FROM public.user_roles WHERE user_id = _user; END IF;
  IF _emp IS NULL THEN DELETE FROM public.profiles WHERE id = _user; RETURN; END IF;
  INSERT INTO public.profiles (id, email, full_name, emp_id) VALUES (_user, _email, _name, _emp)
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, full_name = EXCLUDED.full_name, emp_id = EXCLUDED.emp_id;
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user, public.role_for_email(_email));
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.refresh_phone_account(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.on_login_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_TABLE_NAME = 'employees' THEN
    PERFORM public.refresh_phone_account(l.phone) FROM public.employee_logins l WHERE l.emp_id = NEW.emp_id;
  ELSE
    IF TG_OP <> 'INSERT' THEN PERFORM public.refresh_phone_account(OLD.phone); END IF;
    IF TG_OP <> 'DELETE' THEN PERFORM public.refresh_phone_account(NEW.phone); END IF;
  END IF;
  RETURN NULL;
END $$;
REVOKE EXECUTE ON FUNCTION public.on_login_change() FROM PUBLIC, anon, authenticated;

-- Runs at the end of the transaction, when swapped numbers have settled.
DROP TRIGGER IF EXISTS trg_employee_logins_account ON public.employee_logins;
CREATE CONSTRAINT TRIGGER trg_employee_logins_account AFTER INSERT OR UPDATE OR DELETE ON public.employee_logins
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.on_login_change();
DROP TRIGGER IF EXISTS trg_employees_account ON public.employees;
CREATE CONSTRAINT TRIGGER trg_employees_account AFTER UPDATE ON public.employees
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW
  WHEN (OLD.email IS DISTINCT FROM NEW.email OR OLD.active IS DISTINCT FROM NEW.active)
  EXECUTE FUNCTION public.on_login_change();

NOTIFY pgrst, 'reload schema';
COMMIT;
