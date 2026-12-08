import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogIn, Eye, EyeOff, Moon, Sun } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { APP_FULL_NAME, APP_NAME, APP_ORG, APP_UNIT } from "@/constants";

export function LoginPage() {
  const { loginWithFirebase } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({ username: false, password: false });
  const [loading, setLoading] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [dark, setDark] = useState(() =>
    typeof document === "undefined" ? true : document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const submittedUsername = String(formData.get("username") ?? "").replace(/\s/g, "");
    const submittedPassword = String(formData.get("password") ?? "");
    setUsername(submittedUsername);
    setPassword(submittedPassword);

    const nextFieldErrors = {
      username: submittedUsername.length < 4,
      password: submittedPassword.length < 4,
    };
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.username || nextFieldErrors.password) {
      setError("Username dan password wajib diisi minimal 4 karakter.");
      return;
    }

    setLoading(true);
    try {
      await loginWithFirebase(submittedUsername, submittedPassword);
      setLeaving(true);
      await new Promise((r) => setTimeout(r, 500));
      navigate("/dashboard");
    } catch (err: any) {
      setError(err?.message || "Gagal masuk. Periksa username dan password.");
      setFieldErrors({ username: true, password: true });
      setLoading(false);
    }
  };

  return (
    <div className={`relative flex h-dvh items-center justify-center overflow-hidden bg-slate-100 p-4 transition-all duration-500 dark:bg-[#081120] sm:p-6 ${leaving ? "opacity-0 scale-[0.99]" : "opacity-100 scale-100"}`}>
      {/* Animated background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="login-wave login-wave-a" />
        <div className="login-wave login-wave-b" />
        <div className="login-wave login-wave-c" />
        <div className="login-orb-glow login-orb-glow-a" />
        <div className="login-orb-glow login-orb-glow-b" />
        <div className="login-grid-lines" />
      </div>

      {leaving && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/70 backdrop-blur-sm transition-opacity duration-300">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border/60 bg-background/90 px-8 py-6 shadow-xl">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-muted-foreground/15 border-t-muted-foreground/60" />
            <p className="text-sm font-semibold text-foreground">Memasuki DAPuK...</p>
          </div>
        </div>
      )}

      {/* Card */}
      <div className="relative z-20 flex w-full max-w-[980px] flex-col overflow-hidden rounded-2xl border border-white/20 bg-white/85 shadow-[0_24px_80px_rgba(15,23,42,0.18)] backdrop-blur-md dark:border-slate-700/60 dark:bg-[#111a2b]/92 dark:shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:rounded-[24px] md:min-h-[560px] md:flex-row">
        {/* Dark mode toggle - top right of card */}
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute right-4 top-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/85 text-slate-600 shadow-sm backdrop-blur transition hover:bg-white dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700"
          aria-label={dark ? "Mode terang" : "Mode gelap"}
          title={dark ? "Mode terang" : "Mode gelap"}
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Left panel */}
        <div className="relative flex min-h-[220px] flex-col justify-between overflow-hidden px-6 py-6 text-white md:w-[52%] md:px-10 md:py-10">
          {/* Sampung background photo */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <img
              src="/sampung-bg.webp"
              alt=""
              className="h-full w-full object-cover object-center"
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#08213d]/72 via-[#0f3a63]/55 to-[#0a2540]/72 dark:from-[#04111f]/78 dark:via-[#08213d]/62 dark:to-[#020b16]/80" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#04111f]/70 via-transparent to-[#04111f]/20" />
          </div>

          <div className="relative">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-lg ring-1 ring-white/30 transition-colors dark:bg-slate-900/90 dark:ring-sky-400/20 md:h-14 md:w-14 md:rounded-2xl md:p-2">
                <img src="/dapuk.svg" alt="Logo DAPuK" className="h-full w-full object-contain dark:brightness-0 dark:invert" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sky-100/90 md:text-[11px] md:tracking-[0.2em]">{APP_ORG}</p>
                <p className="mt-0.5 text-base font-extrabold tracking-tight text-white md:text-lg">{APP_UNIT}</p>
              </div>
            </div>

            <div className="mt-10 md:mt-16">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-50 backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Sistem Monitoring Disposisi
              </p>
              <h1 className="mt-4 text-4xl font-black tracking-tight text-white drop-shadow-sm sm:text-5xl">
                {APP_NAME}
              </h1>
              <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-sky-50/90 sm:text-base">
                {APP_FULL_NAME}
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-100/80">
                Pantau disposisi, tindak lanjut, dan kinerja PIC secara terpusat.
              </p>
            </div>
          </div>

          <div className="relative mt-8 hidden md:block">
            <p className="text-[11px] font-medium tracking-wide text-white/70">
              Kecamatan Sampung • Kabupaten Ponorogo
            </p>
          </div>
        </div>

        {/* Right panel / form */}
        <div className="flex flex-1 flex-col justify-center bg-white/90 px-5 py-8 dark:bg-[#121b2e]/95 sm:px-10 sm:py-10 md:px-12 md:py-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-6 pr-10 md:mb-8">
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Selamat datang</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Masuk ke {APP_NAME}</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Gunakan username dan password akun Anda.</p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
              <div>
                <label htmlFor="username" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">Username</label>
                <input
                  id="username"
                  name="username"
                  required
                  minLength={4}
                  maxLength={64}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value.replace(/\s/g, ""));
                    setFieldErrors((current) => ({ ...current, username: false }));
                    setError("");
                  }}
                  aria-invalid={fieldErrors.username}
                  aria-describedby={fieldErrors.username ? "username-error" : undefined}
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  className={`login-input w-full rounded-xl border bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 dark:bg-slate-900/60 dark:text-white dark:placeholder:text-slate-500 ${fieldErrors.username ? "border-red-500 focus:border-red-500 focus:ring-red-500/10 dark:border-red-400 dark:focus:border-red-400" : "border-slate-200 focus:border-sky-500 focus:ring-sky-500/10 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/10"} focus:bg-white focus:ring-4 dark:focus:bg-slate-900`}
                  placeholder="Masukkan username"
                  autoComplete="username"
                />
                {fieldErrors.username && <p id="username-error" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">Username minimal 4 karakter.</p>}
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    required
                    minLength={4}
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((current) => ({ ...current, password: false }));
                      setError("");
                    }}
                    aria-invalid={fieldErrors.password}
                    aria-describedby={fieldErrors.password ? "password-error" : undefined}
                    className={`login-input w-full rounded-xl border bg-slate-50 px-4 py-3 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 dark:bg-slate-900/60 dark:text-white dark:placeholder:text-slate-500 ${fieldErrors.password ? "border-red-500 focus:border-red-500 focus:ring-red-500/10 dark:border-red-400 dark:focus:border-red-400" : "border-slate-200 focus:border-sky-500 focus:ring-sky-500/10 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/10"} focus:bg-white focus:ring-4 dark:focus:bg-slate-900`}
                    placeholder="Masukkan password"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:text-slate-700 dark:text-slate-300 dark:hover:text-white"
                    aria-label={showPass ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && <p id="password-error" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">Password minimal 4 karakter.</p>}
              </div>

              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2a4a] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#163a63] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <LogIn className="h-4 w-4" />
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>

            <p className="mt-6 text-center text-[11px] text-slate-400 dark:text-slate-500 sm:mt-8">
              © {new Date().getFullYear()} {APP_UNIT}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
