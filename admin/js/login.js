/* ==========================================================================
   Admin Login Script (Supabase Auth + Active Agency Role Verification)
   The Car Castle, Goa
   ========================================================================== */

(function () {
  const VALID_ROLES = new Set([
    "owner",
    "marketing_agency",
    "seo_specialist",
    "ad_specialist",
    "content_manager"
  ]);

  async function verifyActiveAgencyRole(sb, user) {
    if (!sb || !user?.id) return null;
    try {
      const { data, error } = await sb
        .from("agency_users")
        .select("role, active")
        .eq("id", user.id)
        .maybeSingle();

      if (error || !data || data.active !== true || !VALID_ROLES.has(data.role)) {
        return null;
      }
      return data.role;
    } catch (_) {
      return null;
    }
  }

  function showMsg(errorEl, message, isSuccess = false) {
    if (!errorEl) return;
    errorEl.style.color = isSuccess ? "#0B3154" : "#B91C1C";
    errorEl.textContent = message;
  }

  document.addEventListener("DOMContentLoaded", async () => {
    const form = document.getElementById("admin-login-form");
    const emailInput = document.getElementById("login-email");
    const passwordInput = document.getElementById("login-password");
    const errorEl = document.getElementById("login-error");
    const forgotBtn = document.getElementById("forgot-password-btn");

    const sb = window.CarCastleSupabase?.getClient();

    if (sb) {
      try {
        const { data } = await sb.auth.getSession();
        if (data?.session?.user) {
          const role = await verifyActiveAgencyRole(sb, data.session.user);
          if (role) {
            window.location.href = "/admin/index.html";
            return;
          }
          await sb.auth.signOut().catch(() => {});
          showMsg(errorEl, "Access denied: your account does not have an active admin or agency role.");
        }
      } catch (_) {
        // Fail closed; stay on login screen
      }
    }

    forgotBtn?.addEventListener("click", async () => {
      const email = emailInput?.value.trim();
      if (!email) {
        showMsg(errorEl, "Enter your email address first to reset your password.");
        return;
      }
      if (!sb) return;
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin/login.html`
      });
      showMsg(
        errorEl,
        error ? error.message : "Password reset email sent! Check your inbox.",
        !error
      );
    });

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!sb) {
        showMsg(errorEl, "Supabase client failed to load. Check internet connection.");
        return;
      }
      showMsg(errorEl, "");

      const email = emailInput.value.trim();
      const password = passwordInput.value;

      try {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) {
          showMsg(errorEl, error.message);
          return;
        }

        const role = await verifyActiveAgencyRole(sb, data?.user);
        if (!role) {
          await sb.auth.signOut().catch(() => {});
          showMsg(
            errorEl,
            "Access denied: this account has no active role in The Car Castle Admin. Contact the owner."
          );
          return;
        }

        window.location.href = "/admin/index.html";
      } catch (err) {
        showMsg(errorEl, err?.message || "Unable to connect to Supabase.");
      }
    });
  });
})();
