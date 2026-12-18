-- ==========================================================================
-- THE CAR CASTLE GOA — PHASE 8.1 SECURITY HARDENING MIGRATION (PROPOSED)
-- Purpose: Replace unrestricted authenticated policies on vehicles, blog_posts,
--          settings, and storage.objects (car-images) with least-privilege
--          role checks via public.get_my_role(), and revoke anon execution
--          of public.get_my_role().
--
-- IMPORTANT: DO NOT AUTO-EXECUTE WITHOUT OWNER REVIEW.
-- Prerequisite check before running in production:
--   Confirm the owner user has an active row in public.agency_users:
--   SELECT id, role, active FROM public.agency_users WHERE role = 'owner' AND active = true;
-- ==========================================================================

BEGIN;

-- --------------------------------------------------------------------------
-- 1. PUBLIC.VEHICLES
--    Replace broad authenticated CRUD policies & restrict public SELECT
--    to active vehicles only (admin content roles can view inactive cars).
-- --------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authenticated can insert vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authenticated can update vehicles" ON public.vehicles;
DROP POLICY IF EXISTS "Authenticated can delete vehicles" ON public.vehicles;

CREATE POLICY "Public can read active vehicles"
  ON public.vehicles
  AS PERMISSIVE
  FOR SELECT
  TO public
  USING (available = true);

CREATE POLICY "Content roles can read all vehicles"
  ON public.vehicles
  AS PERMISSIVE
  FOR SELECT
  TO authenticated
  USING (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]));

CREATE POLICY "Content roles can insert vehicles"
  ON public.vehicles
  AS PERMISSIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]));

CREATE POLICY "Content roles can update vehicles"
  ON public.vehicles
  AS PERMISSIVE
  FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]))
  WITH CHECK (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]));

CREATE POLICY "Content roles can delete vehicles"
  ON public.vehicles
  AS PERMISSIVE
  FOR DELETE
  TO authenticated
  USING (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]));

-- --------------------------------------------------------------------------
-- 2. PUBLIC.BLOG_POSTS
--    Preserve "Public can read published blog posts" (published = true).
--    Restrict draft visibility & all blog writes to owner / content_manager.
-- --------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can read all blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authenticated can insert blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authenticated can update blog posts" ON public.blog_posts;
DROP POLICY IF EXISTS "Authenticated can delete blog posts" ON public.blog_posts;

CREATE POLICY "Content roles can read all blog posts"
  ON public.blog_posts
  AS PERMISSIVE
  FOR SELECT
  TO authenticated
  USING (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]));

CREATE POLICY "Content roles can insert blog posts"
  ON public.blog_posts
  AS PERMISSIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]));

CREATE POLICY "Content roles can update blog posts"
  ON public.blog_posts
  AS PERMISSIVE
  FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]))
  WITH CHECK (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]));

CREATE POLICY "Content roles can delete blog posts"
  ON public.blog_posts
  AS PERMISSIVE
  FOR DELETE
  TO authenticated
  USING (public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text]));

-- --------------------------------------------------------------------------
-- 3. PUBLIC.SETTINGS
--    Preserve "Public can read settings" (website contact & WhatsApp display).
--    Restrict INSERT and UPDATE strictly to owner only.
-- --------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can insert settings" ON public.settings;
DROP POLICY IF EXISTS "Authenticated can update settings" ON public.settings;

CREATE POLICY "Only owner can insert settings"
  ON public.settings
  AS PERMISSIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (public.get_my_role() = 'owner'::text);

CREATE POLICY "Only owner can update settings"
  ON public.settings
  AS PERMISSIVE
  FOR UPDATE
  TO authenticated
  USING (public.get_my_role() = 'owner'::text)
  WITH CHECK (public.get_my_role() = 'owner'::text);

-- --------------------------------------------------------------------------
-- 4. STORAGE.OBJECTS (car-images bucket)
--    Preserve public read access; restrict uploads/updates/deletes to
--    owner and content_manager only.
-- --------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated can upload car images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated can delete car images" ON storage.objects;

CREATE POLICY "Content roles can upload car images"
  ON storage.objects
  AS PERMISSIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'car-images'::text
    AND public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text])
  );

CREATE POLICY "Content roles can update car images"
  ON storage.objects
  AS PERMISSIVE
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'car-images'::text
    AND public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text])
  )
  WITH CHECK (
    bucket_id = 'car-images'::text
    AND public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text])
  );

CREATE POLICY "Content roles can delete car images"
  ON storage.objects
  AS PERMISSIVE
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'car-images'::text
    AND public.get_my_role() = ANY (ARRAY['owner'::text, 'content_manager'::text])
  );

-- --------------------------------------------------------------------------
-- 5. PUBLIC.GET_MY_ROLE() EXECUTION PRIVILEGES
--    All policies calling public.get_my_role() are scoped TO authenticated,
--    so revoking PUBLIC/anon execute removes unnecessary anon RPC exposure
--    while keeping RLS evaluation working for authenticated admin/agency sessions.
-- --------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_my_role() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO service_role;

COMMIT;
