import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogIn, Eye, EyeOff, Moon, Sun, MapPin } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { autoActivatePush } from "@/lib/push";
import { APP_FULL_NAME, APP_NAME, APP_ORG, APP_UNIT } from "@/constants";

const LOCK_GUARD_KEY = "dapuk_login_guard_v2";

function readLockedUntil() {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCK_GUARD_KEY) || "{}");
    return Number(raw.lockedUntil) || 0;
  } catch {
    return 0;
  }
}

function formatWait(ms: number) {
  const totalSeconds = Math.max(1, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins <= 0) return `${secs} detik`;
  if (secs === 0) return `${mins} menit`;
  return `${mins} menit ${secs} detik`;
}

export function LoginPage() {
  const { loginWithFirebase } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<number>(() => readLockedUntil());
  const [nowTick, setNowTick] = useState<number>(Date.now());
  const [dark, setDark] = useState(() =>
    typeof document === "undefined" ? true : document.documentElement.classList.contains("dark"),
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    if (lockedUntil <= Date.now()) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [lockedUntil]);

  const lockRemainingMs = Math.max(0, lockedUntil - nowTick);
  const isLocked = lockRemainingMs > 0;
  const lockMessage = isLocked
    ? `Terlalu banyak percobaan gagal. Coba lagi dalam ${formatWait(lockRemainingMs)}.`
    : "";

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setHasError(false);

    const currentLockedUntil = readLockedUntil();
    if (currentLockedUntil > Date.now()) {
      setLockedUntil(currentLockedUntil);
      setNowTick(Date.now());
      setHasError(true);
      return;
    }

    const formData = new FormData(e.currentTarget as HTMLFormElement);
    const submittedUsername = String(formData.get("username") ?? "").replace(/\s/g, "");
    const submittedPassword = String(formData.get("password") ?? "");
    setUsername(submittedUsername);
    setPassword(submittedPassword);

    if (!submittedUsername || !submittedPassword) {
      setError("Username atau password salah.");
      setHasError(true);
      return;
    }

    setLoading(true);
    try {
      await loginWithFirebase(submittedUsername, submittedPassword);
      setLockedUntil(0);
      setLeaving(true);
      // Langsung minta izin notifikasi setelah login berhasil (best-effort).
      // Prompt tetap tampil walau navigasi dashboard sudah berjalan.
      void Promise.race([
        autoActivatePush(),
        new Promise((resolve) => window.setTimeout(resolve, 1500)),
      ]).catch(() => undefined);
      await new Promise((r) => setTimeout(r, 500));
      navigate("/dashboard");
    } catch (err: any) {
      const nextLockedUntil = readLockedUntil();
      if (nextLockedUntil > Date.now()) {
        setLockedUntil(nextLockedUntil);
        setNowTick(Date.now());
        setError("");
      } else {
        const message = String(err?.message || "");
        const isCredentialError =
          !message ||
          message === "Username atau password salah." ||
          message === "Email atau password tidak valid.";
        setError(isCredentialError ? "Username atau password salah." : message);
      }
      setHasError(true);
      setLoading(false);
    }
  };

  return (
    <div
      className={`relative flex min-h-dvh items-center justify-center overflow-x-hidden overflow-y-auto bg-slate-100 p-3 transition-all duration-500 dark:bg-[#060f1c] sm:p-6 ${
        leaving ? "scale-[0.99] opacity-0" : "scale-100 opacity-100"
      }`}
    >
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
      <div className="relative z-20 flex w-full max-w-[980px] flex-col overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.22)] dark:border-slate-700/60 dark:bg-[#0e192b] dark:shadow-[0_30px_90px_rgba(0,0,0,0.55)] sm:rounded-[26px] md:min-h-[520px] md:flex-row">
        {/* Theme toggle - top right of card */}
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute right-3 top-3 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-600 shadow-sm backdrop-blur transition hover:bg-white hover:text-slate-900 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700 dark:hover:text-white sm:right-4 sm:top-4"
          aria-label={dark ? "Mode terang" : "Mode gelap"}
          title={dark ? "Mode terang" : "Mode gelap"}
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Left panel / branding */}
        <div className="relative flex min-h-[190px] flex-col justify-between overflow-hidden px-5 py-5 text-white sm:min-h-[220px] md:min-h-[520px] md:w-[52%] md:px-10 md:py-9">
          {/* Sampung background photo */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <img
              src="/sampung-bg.webp"
              alt=""
              className="h-full w-full scale-[1.02] object-cover object-[center_35%]"
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
            {/* Overlay biru tipis agar foto tetap terlihat namun selaras dengan tema */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#06182c]/78 via-[#0b3054]/55 to-[#04101f]/80 dark:from-[#020b16]/86 dark:via-[#061d34]/68 dark:to-[#01060d]/90" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#020a13]/82 via-[#041524]/18 to-transparent" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_16%,rgba(56,189,248,0.14),transparent_46%)]" />
            <div className="absolute inset-0 ring-1 ring-inset ring-white/10" />
          </div>

          <div className="relative">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-white/40 dark:bg-white md:h-14 md:w-14 md:rounded-2xl md:p-2">
                <img
                  src="/dapuk.svg"
                  alt="Logo DAPuK"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-100 md:text-[11px]">
                  {APP_ORG}
                </p>
                <p className="mt-0.5 text-sm font-extrabold tracking-tight text-white sm:text-base md:text-lg">
                  {APP_UNIT}
                </p>
              </div>
            </div>

            <div className="mt-5 sm:mt-6 md:mt-10">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/10 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-white backdrop-blur-sm sm:text-[11px] sm:px-3">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                Sistem Monitoring Disposisi
              </p>

              <h1 className="mt-3 text-[2rem] font-black leading-none tracking-tight text-white [text-shadow:0_3px_24px_rgba(0,0,0,0.55)] sm:text-4xl md:mt-4 md:text-5xl">
                {APP_NAME}
              </h1>

              <div className="mt-3 h-1 w-14 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 shadow-[0_2px_12px_rgba(251,191,36,0.35)] md:mt-4 md:w-16" />

              <p className="mt-3 max-w-md text-sm font-semibold leading-snug text-white/95 [text-shadow:0_2px_14px_rgba(0,0,0,0.5)] sm:text-base md:mt-4 md:leading-relaxed">
                {APP_FULL_NAME}
              </p>
              <p className="mt-1.5 hidden max-w-md text-sm leading-relaxed text-slate-100/85 [text-shadow:0_1px_10px_rgba(0,0,0,0.45)] sm:block md:mt-2">
                Pantau disposisi, tindak lanjut, dan kinerja PIC secara terpusat.
              </p>
            </div>
          </div>

          <div className="relative mt-4 hidden md:block">
            <p className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-white/80">
              <MapPin className="h-3.5 w-3.5 text-amber-300" />
              Kecamatan Sampung · Kabupaten Ponorogo
            </p>
          </div>
        </div>

        {/* Right panel / form */}
        <div className="flex flex-1 flex-col justify-center bg-white px-5 py-5 dark:bg-[#0e192b] sm:px-8 sm:py-7 md:px-10 md:py-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-5 pr-10 md:mb-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700 dark:text-sky-400">
                Selamat datang
              </p>
              <h2 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white sm:text-[26px] md:mt-2">
                Masuk ke {APP_NAME}
              </h2>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm md:mt-2">
                Gunakan username dan password akun Anda untuk melanjutkan.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-3 md:space-y-4">
              <div>
                <label
                  htmlFor="username"
                  className="mb-1.5 block text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  Username
                </label>
                <input
                  id="username"
                  name="username"
                  required
                  maxLength={64}
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value.replace(/\s/g, ""));
                    setError("");
                    setHasError(false);
                  }}
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  disabled={loading}
                  className={`login-input w-full rounded-xl border bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 dark:bg-slate-900/60 dark:text-white dark:placeholder:text-slate-500 ${
                    hasError
                      ? "border-red-500 focus:border-red-500 focus:ring-red-500/10 dark:border-red-400 dark:focus:border-red-400"
                      : "border-slate-300 focus:border-sky-500 focus:ring-sky-500/10 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/10"
                  } focus:bg-white focus:ring-4 dark:focus:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-70`}
                  placeholder="Masukkan username"
                  autoComplete="username"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    required
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError("");
                      setHasError(false);
                    }}
                    disabled={loading}
                    className={`login-input w-full rounded-xl border bg-slate-50 px-4 py-3 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 dark:bg-slate-900/60 dark:text-white dark:placeholder:text-slate-500 ${
                      hasError
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500/10 dark:border-red-400 dark:focus:border-red-400"
                        : "border-slate-300 focus:border-sky-500 focus:ring-sky-500/10 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/10"
                    } focus:bg-white focus:ring-4 dark:focus:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-70`}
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
              </div>

              <div className="flex min-h-[36px] items-center sm:min-h-[40px]" aria-live="polite">
                {(error || lockMessage) && (
                  <div
                    role="alert"
                    className="w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-center text-[13px] font-medium leading-tight text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                  >
                    {lockMessage || error}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || isLocked}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0f2a4a] to-[#1b4a7a] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:from-[#163a63] hover:to-[#23608f] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:from-sky-600 dark:to-sky-500 dark:hover:from-sky-500 dark:hover:to-sky-400 dark:focus-visible:ring-offset-[#0e192b]"
              >
                <LogIn className="h-4 w-4" />
                {loading ? "Memproses..." : isLocked ? `Tunggu ${formatWait(lockRemainingMs)}` : "Masuk"}
              </button>
            </form>

            <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-700/70 sm:mt-6 sm:pt-4">
              <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
                © {new Date().getFullYear()} {APP_UNIT}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
