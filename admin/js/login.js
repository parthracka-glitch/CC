/* ==========================================================================
   Admin Login Script (Supabase Auth) — The Car Castle, Goa
   ========================================================================== */

document.addEventListener("DOMContentLoaded", async () => {
  const form = document.getElementById("admin-login-form");
  const emailInput = document.getElementById("login-email");
  const passwordInput = document.getElementById("login-password");
  const submitBtn = document.getElementById("login-submit-btn");
  const toggleBtn = document.getElementById("toggle-auth-mode-btn");
  const errorEl = document.getElementById("login-error");
  const forgotBtn = document.getElementById("forgot-password-btn");

  const sb = window.CarCastleSupabase?.getClient();
  let isSignUpMode = false;

  if (sb) {
    try {
      const { data } = await sb.auth.getSession();
      if (data?.session) {
        window.location.href = "/admin/index.html";
        return;
      }
    } catch (_) {
      // Ignore session check errors
    }
  }

  toggleBtn?.addEventListener("click", () => {
    isSignUpMode = !isSignUpMode;
    if (submitBtn) {
      submitBtn.innerHTML = isSignUpMode
        ? "Create Owner Account &rarr;"
        : "Login to Dashboard &rarr;";
    }
    toggleBtn.textContent = isSignUpMode
      ? "Already have an account? Sign In"
      : "First-time setup? Create Owner Account";
    if (errorEl) errorEl.textContent = "";
  });

  forgotBtn?.addEventListener("click", async () => {
    const email = emailInput?.value.trim();
    if (!email) {
      if (errorEl) {
        errorEl.style.color = "#B91C1C";
        errorEl.textContent = "Enter your email address first to reset your password.";
      }
      return;
    }
    if (!sb) return;
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/admin/login.html`
    });
    if (errorEl) {
      errorEl.style.color = error ? "#B91C1C" : "#0B3154";
      errorEl.textContent = error
        ? error.message
        : "Password reset email sent! Check your inbox.";
    }
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!sb) {
      if (errorEl) errorEl.textContent = "Supabase client failed to load. Check internet connection.";
      return;
    }
    if (errorEl) {
      errorEl.style.color = "#B91C1C";
      errorEl.textContent = "";
    }

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    try {
      if (isSignUpMode) {
        const { data, error } = await sb.auth.signUp({
          email,
          password,
          options: { data: { name: "Owner" } }
        });
        if (error) {
          if (errorEl) errorEl.textContent = error.message;
          return;
        }
        if (data?.session) {
          window.location.href = "/admin/index.html";
          return;
        }
        if (errorEl) {
          errorEl.style.color = "#16A36A";
          errorEl.textContent = "Account created! Please check your email to confirm, then sign in.";
        }
        return;
      }

      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        if (errorEl) errorEl.textContent = error.message;
        return;
      }

      window.location.href = "/admin/index.html";
    } catch (err) {
      if (errorEl) errorEl.textContent = err?.message || "Unable to connect to Supabase.";
    }
  });
});
