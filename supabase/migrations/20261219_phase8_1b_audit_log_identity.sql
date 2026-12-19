-- ==========================================================================
-- THE CAR CASTLE GOA — PHASE 8.1B AUDIT LOG ACTOR IDENTITY HARDENING
-- Purpose: Prevent authenticated agency users from spoofing actor_id or
--          actor_role when inserting records into public.audit_logs.
--
-- Verified compatibility:
--   - public.audit_logs.actor_id is uuid REFERENCES auth.users(id) ON DELETE SET NULL
--     (FK ON DELETE SET NULL runs at the engine level, not as authenticated INSERT).
--   - Sole caller admin/js/agency-modules.js::logAudit() always inserts
--     actor_id = currentUser.id and actor_role = currentRole (from active agency_users).
--
-- IMPORTANT: Run separately from 20261219_phase8_1_security_hardening.sql.
--            DO NOT AUTO-EXECUTE WITHOUT OWNER REVIEW.
-- ==========================================================================

BEGIN;

DROP POLICY IF EXISTS "Authenticated agency users can insert audit logs" ON public.audit_logs;

CREATE POLICY "Authenticated agency users can insert own audit logs"
  ON public.audit_logs
  AS PERMISSIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.get_my_role() IS NOT NULL
    AND actor_id = auth.uid()
    AND actor_role = public.get_my_role()
  );

COMMIT;
