import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogIn, Eye, EyeOff, Moon, Sun, ShieldCheck, BarChart3, ClipboardList, Bell, Clock, FileCheck2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { APP_FULL_NAME, APP_NAME, APP_ORG, APP_UNIT } from "@/constants";

const FEATURES = [
  { icon: ClipboardList, label: "Disposisi & Tindak Lanjut" },
  { icon: Clock, label: "Monitoring Tenggat Waktu" },
  { icon: FileCheck2, label: "Bukti Pelaporan & Status" },
  { icon: BarChart3, label: "Rekap & Statistik Kinerja" },
  { icon: Bell, label: "Notifikasi Real-time" },
  { icon: ShieldCheck, label: "Akses Peran (Pimpinan/Admin/PIC)" },
];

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
    <div className={`relative flex h-dvh items-center justify-center overflow-hidden bg-slate-900 p-4 transition-all duration-500 sm:p-6 ${leaving ? "opacity-0 scale-[0.99]" : "opacity-100 scale-100"}`}>
      {/* Background photo */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <img
          src="/sampung-bg.webp"
          alt=""
          className="h-full w-full object-cover object-center scale-[1.02]"
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
        {/* overlay tipis agar foto tetap terlihat jelas */}
        <div className="absolute inset-0 bg-slate-900/25 dark:bg-slate-950/45" />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/15 via-transparent to-slate-900/40 dark:from-slate-950/25 dark:via-slate-950/5 dark:to-slate-950/60" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(15,23,42,0.12)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(2,6,23,0.28)_100%)]" />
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
      <div className="relative z-20 flex w-full max-w-[980px] flex-col overflow-hidden rounded-2xl border border-white/20 bg-white/80 shadow-[0_24px_80px_rgba(15,23,42,0.18)] backdrop-blur-md dark:border-slate-700/60 dark:bg-[#111a2b]/90 dark:shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:rounded-[24px] md:min-h-[560px] md:flex-row">
        {/* Left panel */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0a2540] via-[#123a63] to-[#1a5a8a] px-6 py-5 text-white md:w-[52%] md:px-10 md:py-10">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl" />
            <div className="absolute -bottom-20 -right-10 h-72 w-72 rounded-full bg-blue-300/10 blur-3xl" />
            <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-[#081a2d]/50 to-transparent" />
            <svg className="absolute bottom-0 left-0 w-full opacity-20" viewBox="0 0 1440 220" preserveAspectRatio="none">
              <path d="M0,120 C120,180 240,200 360,170 C480,140 600,60 720,80 C840,100 960,180 1080,170 C1200,160 1320,110 1440,120 L1440,220 L0,220 Z" fill="white">
                <animate attributeName="d" dur="8s" repeatCount="indefinite"
                  values="M0,120 C120,180 240,200 360,170 C480,140 600,60 720,80 C840,100 960,180 1080,170 C1200,160 1320,110 1440,120 L1440,220 L0,220 Z;
                          M0,150 C120,100 240,80 360,110 C480,140 600,190 720,170 C840,150 960,90 1080,100 C1200,110 1320,160 1440,140 L1440,220 L0,220 Z;
                          M0,120 C120,180 240,200 360,170 C480,140 600,60 720,80 C840,100 960,180 1080,170 C1200,160 1320,110 1440,120 L1440,220 L0,220 Z" />
              </path>
            </svg>
            <svg className="absolute bottom-0 left-0 w-full opacity-10" viewBox="0 0 1440 220" preserveAspectRatio="none">
              <path d="M0,160 C160,130 320,90 480,110 C640,130 800,190 960,170 C1120,150 1280,100 1440,130 L1440,220 L0,220 Z" fill="#7dd3fc">
                <animate attributeName="d" dur="10s" repeatCount="indefinite"
                  values="M0,160 C160,130 320,90 480,110 C640,130 800,190 960,170 C1120,150 1280,100 1440,130 L1440,220 L0,220 Z;
                          M0,130 C160,170 320,190 480,160 C640,130 800,90 960,110 C1120,130 1280,170 1440,150 L1440,220 L0,220 Z;
                          M0,160 C160,130 320,90 480,110 C640,130 800,190 960,170 C1120,150 1280,100 1440,130 L1440,220 L0,220 Z" />
              </path>
            </svg>
          </div>

          <div className="relative">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-lg ring-1 ring-white/30 transition-colors dark:bg-slate-900/90 dark:ring-sky-400/20 md:h-14 md:w-14 md:rounded-2xl md:p-2">
                <img src="/dapuk.svg" alt="Logo DAPuK" className="h-full w-full object-contain dark:brightness-0 dark:invert" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-sky-200/90 md:text-[11px] md:tracking-[0.2em]">{APP_ORG}</p>
                <p className="mt-0.5 text-base font-extrabold tracking-tight text-white md:text-lg">{APP_UNIT}</p>
              </div>
            </div>

            <div className="mt-10 hidden md:block md:mt-14">
              <p className="inline-flex items-center gap-2 rounded-full border border-sky-300/20 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Sistem Monitoring Disposisi
              </p>
              <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-5xl">
                {APP_NAME}
              </h1>
              <p className="mt-2 max-w-md text-sm font-medium leading-relaxed text-sky-100/85 sm:text-base">
                {APP_FULL_NAME}
              </p>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200/75">
                Pantau disposisi, tindak lanjut, dan kinerja PIC secara terpusat.
              </p>
            </div>
          </div>

          <div className="relative mt-8 hidden md:block">
            <div className="grid grid-cols-2 gap-3">
              {FEATURES.map(({ icon: Icon, label }) => (
                <div key={label} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2.5 backdrop-blur-sm">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-400/15 text-sky-200">
                    <Icon className="h-4 w-4" />
                  </div>
                  <span className="text-[12px] font-semibold leading-snug text-white/90">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right panel / form */}
        <div className="flex flex-1 flex-col justify-center bg-white px-5 py-6 dark:bg-[#121b2e] sm:px-10 sm:py-8 md:px-12 md:py-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-6 flex items-start justify-between gap-3 md:mb-8">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Selamat datang</p>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">Masuk ke {APP_NAME}</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Gunakan username dan password akun Anda.</p>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                aria-label={dark ? "Mode terang" : "Mode gelap"}
                title={dark ? "Mode terang" : "Mode gelap"}
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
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
