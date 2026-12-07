import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LogIn, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { APP_FULL_NAME, APP_NAME, APP_ORG, APP_UNIT, APP_TAGLINE } from "@/constants";

export function LoginPage() {
  const { loginWithFirebase } = useAuth();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await loginWithFirebase(username, password);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Gagal masuk.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-shell min-h-screen overflow-hidden text-white">
      <div className="login-ambient pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="login-orb login-orb-one" />
        <div className="login-orb login-orb-two" />
        <div className="login-orb login-orb-three" />
        <div className="login-grid" />
        <div className="login-stars" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-7xl flex-col items-center justify-center gap-8 px-4 py-10 lg:flex-row lg:gap-12 lg:px-8">
        <div className="w-full max-w-xl text-center lg:text-left">
          <div className="inline-flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur">
            <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 shadow-lg shadow-black/20 ring-1 ring-white/20">
              <img src="/dapuk.svg" alt="Logo DAPuK" className="h-full w-full object-contain" />
            </div>
            <div className="text-left">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-300">{APP_ORG}</p>
              <p className="text-lg font-extrabold tracking-tight text-white">{APP_UNIT}</p>
            </div>
          </div>

          <div className="mt-8">
            <p className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-xs font-semibold tracking-wide text-amber-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              Sistem Pengendalian Kinerja Internal
            </p>
            <h1 className="mt-5 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
              <span className="text-amber-400">{APP_NAME}</span>
              <span className="mt-2 block text-2xl font-bold text-white/90 sm:text-3xl">{APP_FULL_NAME}</span>
            </h1>
            <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-slate-300 lg:mx-0">
              {APP_TAGLINE}. Pantau disposisi, progress tindak lanjut, dan kendala secara real-time dalam satu dashboard terpadu.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-3 text-left">
            {[
              { label: "Disposisi", value: "Terpantau" },
              { label: "Progress", value: "Real-time" },
              { label: "Laporan", value: "Terdokumentasi" },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur">
                <p className="text-lg font-extrabold text-amber-300">{item.value}</p>
                <p className="mt-0.5 text-xs text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-white/10 bg-white/[0.97] p-6 text-slate-900 shadow-2xl shadow-black/20 sm:p-8">
            <div className="mb-6">
              <p className="text-sm font-semibold text-slate-500">Selamat datang</p>
              <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">Masuk ke {APP_NAME}</h2>
              <p className="mt-1 text-sm text-slate-500">Gunakan username dan password akun DAPuK.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Username</label>
                <input id="username" name="username" required minLength={4} maxLength={64} value={username} onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10" placeholder="Masukkan username" autoComplete="username" aria-label="Username" />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <input id="password" name="password" required minLength={4} type={showPass ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 pr-11 text-sm text-slate-900 outline-none transition focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10" placeholder="Masukkan password" autoComplete="current-password" aria-label="Password" />
                  <button type="button" onClick={() => setShowPass((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500" aria-label={showPass ? "Sembunyikan password" : "Tampilkan password"}>{showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
                </div>
              </div>

              {error && (
                <div role="alert" aria-live="assertive" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{error}</div>
              )}

              <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2a4a] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#163a63] disabled:opacity-60">
                <LogIn className="h-4 w-4" />
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
