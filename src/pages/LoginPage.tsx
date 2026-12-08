import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogIn, Eye, EyeOff, Moon, Sun, MapPin } from "lucide-react";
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
      password: submittedPassword.length < 6,
    };
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.username || nextFieldErrors.password) {
      setError("Username minimal 4 karakter dan password minimal 6 karakter.");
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
    <div
      className={`relative flex h-dvh items-center justify-center overflow-hidden bg-slate-100 p-4 transition-all duration-500 dark:bg-[#060f1c] sm:p-6 ${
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
      <div className="relative z-20 flex w-full max-w-[1000px] flex-col overflow-hidden rounded-2xl border border-white/60 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.22)] dark:border-slate-700/60 dark:bg-[#0e192b] dark:shadow-[0_30px_90px_rgba(0,0,0,0.55)] sm:rounded-[26px] md:min-h-[600px] md:flex-row">
        {/* Theme toggle - top right of card */}
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute right-4 top-4 z-30 inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/90 bg-white/90 text-slate-600 shadow-sm backdrop-blur transition hover:bg-white hover:text-slate-900 dark:border-slate-600 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700 dark:hover:text-white"
          aria-label={dark ? "Mode terang" : "Mode gelap"}
          title={dark ? "Mode terang" : "Mode gelap"}
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Left panel / branding */}
        <div className="relative flex min-h-[280px] flex-col justify-between overflow-hidden px-6 py-7 text-white md:min-h-[600px] md:w-[54%] md:px-10 md:py-10">
          {/* Sampung background photo */}
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <img
              src="/sampung-bg.webp"
              alt=""
              className="h-full w-full scale-[1.03] object-cover object-center"
              loading="eager"
              decoding="async"
              fetchPriority="high"
            />
            {/* Overlay dibuat cukup gelap di area teks, foto tetap terlihat jelas */}
            <div className="absolute inset-0 bg-gradient-to-br from-[#06182c]/90 via-[#0b3054]/70 to-[#04101f]/90 dark:from-[#020b16]/94 dark:via-[#061d34]/80 dark:to-[#01060d]/96" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#020a13]/92 via-[#041524]/25 to-transparent" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_16%,rgba(56,189,248,0.16),transparent_46%)]" />
            <div className="absolute inset-0 ring-1 ring-inset ring-white/10" />
          </div>

          <div className="relative">
            <div className="flex items-center gap-3 md:gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white p-1.5 shadow-lg ring-1 ring-white/40 dark:bg-white md:h-14 md:w-14 md:rounded-2xl md:p-2">
                <img
                  src="/dapuk.svg"
                  alt="Logo DAPuK"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-sky-200 md:text-[11px]">
                  {APP_ORG}
                </p>
                <p className="mt-0.5 text-base font-extrabold tracking-tight text-white md:text-lg">
                  {APP_UNIT}
                </p>
              </div>
            </div>

            <div className="mt-9 md:mt-14">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-white backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
                Sistem Monitoring Disposisi
              </p>

              <h1 className="mt-4 text-4xl font-black tracking-tight text-white [text-shadow:0_3px_24px_rgba(0,0,0,0.55)] sm:text-5xl">
                {APP_NAME}
              </h1>

              <div className="mt-4 h-1 w-16 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 shadow-[0_2px_12px_rgba(251,191,36,0.35)]" />

              <p className="mt-4 max-w-md text-base font-semibold leading-relaxed text-white/95 [text-shadow:0_2px_14px_rgba(0,0,0,0.5)]">
                {APP_FULL_NAME}
              </p>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-100/85 [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]">
                Pantau disposisi, tindak lanjut, dan kinerja PIC secara terpusat dalam satu
                dashboard yang rapi dan terukur.
              </p>
            </div>
          </div>

          <div className="relative mt-8 hidden md:block">
            <p className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-white/80">
              <MapPin className="h-3.5 w-3.5 text-amber-300" />
              Kecamatan Sampung · Kabupaten Ponorogo
            </p>
          </div>
        </div>

        {/* Right panel / form */}
        <div className="flex flex-1 flex-col justify-center bg-white px-5 py-8 dark:bg-[#0e192b] sm:px-10 sm:py-10 md:px-12 md:py-12">
          <div className="mx-auto w-full max-w-sm">
            <div className="mb-7 pr-10 md:mb-9">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-700 dark:text-sky-400">
                Selamat datang
              </p>
              <h2 className="mt-2 text-[26px] font-extrabold leading-tight tracking-tight text-slate-900 dark:text-white">
                Masuk ke {APP_NAME}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                Gunakan username dan password akun Anda untuk melanjutkan.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
                  className={`login-input w-full rounded-xl border bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 dark:bg-slate-900/60 dark:text-white dark:placeholder:text-slate-500 ${
                    fieldErrors.username
                      ? "border-red-500 focus:border-red-500 focus:ring-red-500/10 dark:border-red-400 dark:focus:border-red-400"
                      : "border-slate-300 focus:border-sky-500 focus:ring-sky-500/10 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/10"
                  } focus:bg-white focus:ring-4 dark:focus:bg-slate-900`}
                  placeholder="Masukkan username"
                  autoComplete="username"
                />
                {fieldErrors.username && (
                  <p
                    id="username-error"
                    className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                  >
                    Username minimal 4 karakter.
                  </p>
                )}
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
                    minLength={6}
                    type={showPass ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((current) => ({ ...current, password: false }));
                      setError("");
                    }}
                    aria-invalid={fieldErrors.password}
                    aria-describedby={fieldErrors.password ? "password-error" : undefined}
                    className={`login-input w-full rounded-xl border bg-slate-50 px-4 py-3 pr-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 dark:bg-slate-900/60 dark:text-white dark:placeholder:text-slate-500 ${
                      fieldErrors.password
                        ? "border-red-500 focus:border-red-500 focus:ring-red-500/10 dark:border-red-400 dark:focus:border-red-400"
                        : "border-slate-300 focus:border-sky-500 focus:ring-sky-500/10 dark:border-slate-700 dark:focus:border-sky-400 dark:focus:ring-sky-400/10"
                    } focus:bg-white focus:ring-4 dark:focus:bg-slate-900`}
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
                {fieldErrors.password && (
                  <p
                    id="password-error"
                    className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400"
                  >
                    Password minimal 6 karakter.
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0f2a4a] to-[#1b4a7a] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/15 transition hover:from-[#163a63] hover:to-[#23608f] focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:from-sky-600 dark:to-sky-500 dark:hover:from-sky-500 dark:hover:to-sky-400 dark:focus-visible:ring-offset-[#0e192b]"
              >
                <LogIn className="h-4 w-4" />
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-700/70">
              <p className="text-center text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Akun dikelola oleh Administrator Kecamatan. Hubungi administrator jika
                mengalami kendala login.
              </p>
              <p className="mt-3 text-center text-[11px] text-slate-400 dark:text-slate-500">
                © {new Date().getFullYear()} {APP_UNIT}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
