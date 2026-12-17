// Shared auth helper. Load after the supabase-js CDN script and config.js.
(function () {
  var cfg = window.SAFEHOLD_CONFIG || {};
  var ok = !!(cfg.url && cfg.anonKey && cfg.url.indexOf("YOUR_") < 0 && window.supabase);
  var sb = ok ? window.supabase.createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  }) : null;

  function page() { return location.pathname.split("/").pop() || "index.html"; }

  window.SafeholdAuth = {
    configured: ok,
    client: sb,
    session: async function () {
      if (!sb) return null;
      var r = await sb.auth.getSession();
      return r.data.session;
    },
    signUp: function (email, password, fullName, role) {
      return sb.auth.signUp({
        email: email, password: password,
        options: {
          data: { full_name: fullName, role: role === "owner" ? "owner" : "tenant" },
          emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, "login.html")
        }
      });
    },
    signIn: function (email, password) { return sb.auth.signInWithPassword({ email: email, password: password }); },
    signOut: function () { return sb.auth.signOut(); },
    reset: function (email) {
      return sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname.replace(/[^/]*$/, "login.html") });
    },
    updatePassword: function (password) { return sb.auth.updateUser({ password: password }); },
    // Reads this user's row from the profiles table (row-level security allows only their own row).
    profile: async function () {
      if (!sb) return null;
      var s = await this.session();
      if (!s) return null;
      var r = await sb.from("profiles").select("full_name,role,verified").eq("id", s.user.id).maybeSingle();
      return r.data;
    },
    // Call on pages that need a signed-in user. Redirects to login if not.
    requireLogin: async function () {
      var s = await this.session();
      if (!s) { location.href = "login.html?next=" + encodeURIComponent(page()); return null; }
      return s;
    },
    // Turns a header link into "Sign in" or "Sign out (Name)".
    nav: async function (el) {
      if (!el) return;
      var s = await this.session(), self = this;
      if (!s) { el.textContent = "Sign in"; el.href = "login.html?next=" + encodeURIComponent(page()); return; }
      var n = (s.user.user_metadata && s.user.user_metadata.full_name) || s.user.email;
      el.textContent = "Sign out (" + n + ")";
      el.href = "#";
      el.onclick = async function (e) { e.preventDefault(); await self.signOut(); location.reload(); };
    }
  };
})();
