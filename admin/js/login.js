/* ==========================================================================
   Admin Login Script — The Car Castle, Goa
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("admin-login-form");
  const emailInput = document.getElementById("login-email");
  const passwordInput = document.getElementById("login-password");
  const rememberInput = document.getElementById("login-remember");
  const errorEl = document.getElementById("login-error");
  const forgotBtn = document.getElementById("forgot-password-btn");

  // If already logged in, redirect to dashboard
  fetch("/api/admin/me")
    .then((res) => {
      if (res.ok) window.location.href = "/admin/";
    })
    .catch(() => {});

  forgotBtn?.addEventListener("click", async () => {
    const res = await fetch("/api/admin/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailInput?.value || "admin@thecarcastle.com" })
    });
    const data = await res.json();
    if (errorEl) {
      errorEl.style.color = "#0B2340";
      errorEl.textContent = data.message || "Contact your system administrator to reset the password.";
    }
  });

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (errorEl) {
      errorEl.style.color = "#B91C1C";
      errorEl.textContent = "";
    }

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailInput.value.trim(),
          password: passwordInput.value,
          remember: Boolean(rememberInput?.checked)
        })
      });

      const data = await res.json();
      if (!res.ok) {
        if (errorEl) errorEl.textContent = data.error || "Login failed.";
        return;
      }

      window.location.href = "/admin/";
    } catch {
      if (errorEl) errorEl.textContent = "Unable to reach server. Please ensure the backend is running.";
    }
  });
});
