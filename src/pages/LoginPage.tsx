import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Leaf, Loader2, Lock, Sprout, Tractor, User } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { useToast } from "@/contexts/ToastContext";
import { FieldError } from "@/components/ui";
import { loginSchema, type LoginValues } from "@/utils/validators";

const REMEMBER_KEY = "km_remember_identifier";

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem(REMEMBER_KEY)));
  const [shake, setShake] = useState(0);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: localStorage.getItem(REMEMBER_KEY) ?? "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginValues) => {
    try {
      const user = await login(values.identifier.trim(), values.password);
      if (remember) localStorage.setItem(REMEMBER_KEY, values.identifier.trim());
      else localStorage.removeItem(REMEMBER_KEY);
      setSuccess(true);
      toast.success(`Welcome back, ${user.full_name}!`);
      window.setTimeout(() => navigate(user.role === "owner" ? "/" : "/farmer", { replace: true }), 550);
    } catch (error) {
      setShake((count) => count + 1);
      setError("password", { message: (error as Error).message });
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand bg-gradient-to-br from-brand-dark via-brand to-brand-green px-4 py-10">
      <div className="pointer-events-none absolute inset-0">
        <motion.div
          className="absolute -left-32 top-10 h-96 w-96 rounded-full bg-brand-green/30 blur-3xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.8, 0.5] }}
          transition={{ duration: 9, repeat: Infinity }}
        />
        <motion.div
          className="absolute -right-24 bottom-0 h-[28rem] w-[28rem] rounded-full bg-yellow-400/20 blur-3xl"
          animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 11, repeat: Infinity }}
        />
        {[...Array(14)].map((_, index) => (
          <motion.span
            key={index}
            className="absolute h-2 w-2 rounded-full bg-brand-light/50"
            style={{ left: `${(index * 37) % 100}%`, top: `${(index * 53) % 100}%` }}
            animate={{ y: [0, -26, 0], opacity: [0.15, 0.6, 0.15] }}
            transition={{ duration: 5 + (index % 5), repeat: Infinity, delay: index * 0.3 }}
          />
        ))}
      </div>

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white/10 shadow-2xl ring-1 ring-white/20 backdrop-blur-xl lg:grid-cols-2">
        {/* Left - branding */}
        <div className="relative hidden flex-col justify-between bg-gradient-to-br from-brand-dark/80 to-brand-green/70 p-10 text-white lg:flex">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 shadow-glow">
                <Leaf className="h-7 w-7 text-brand-yellow" />
              </div>
              <div>
                <p className="text-2xl font-extrabold">{t("appName")}</p>
                <p className="text-xs text-white/80">{t("tagline")}</p>
              </div>
            </div>
          </motion.div>
          <div className="space-y-6">
            <motion.div animate={{ y: [0, -14, 0] }} transition={{ duration: 6, repeat: Infinity }} className="rounded-2xl bg-white/10 p-5 backdrop-blur">
              <Tractor className="mb-3 h-9 w-9 text-brand-yellow" />
              <p className="font-semibold">Manage your Krushi Kendra digitally</p>
              <p className="mt-1 text-sm text-white/80">Inventory, purchases, sales and profit - all in one dashboard.</p>
            </motion.div>
            <motion.div animate={{ y: [0, 12, 0] }} transition={{ duration: 7, repeat: Infinity }} className="rounded-2xl bg-white/10 p-5 backdrop-blur">
              <Sprout className="mb-3 h-9 w-9 text-brand-light" />
              <p className="font-semibold">Built for farmers too</p>
              <p className="mt-1 text-sm text-white/80">Farmers can browse live product availability from nearby Kendras.</p>
            </motion.div>
          </div>
          <p className="text-xs text-white/60">Final-year diploma engineering project - KrushiMitra</p>
        </div>

        {/* Right - glass form */}
        <motion.div
          key={shake}
          initial={{ opacity: 0, y: 24 }}
          animate={success ? { opacity: 1, y: 0, scale: 1 } : { opacity: 1, y: 0 }}
          className={`bg-white/95 p-8 sm:p-10 ${shake && !success ? "animate-shake" : ""}`}
        >
          <div className="mb-8 flex flex-col items-center gap-2 text-center lg:hidden">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand">
              <Leaf className="h-7 w-7 text-brand-yellow" />
            </div>
            <p className="text-xl font-extrabold text-brand">{t("appName")}</p>
          </div>

          <AnimatePresence mode="wait">
            {success ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center justify-center gap-3 py-16 text-center"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 220, damping: 14 }}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-light text-brand"
                >
                  <Leaf className="h-8 w-8" />
                </motion.div>
                <p className="text-lg font-bold text-brand">Login successful. Redirecting...</p>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
                <div>
                  <h1 className="text-2xl font-extrabold text-brand">{t("login")}</h1>
                  <p className="mt-1 text-sm text-slate-500">Access your Krushi Kendra workspace.</p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                  <div>
                    <label className="label" htmlFor="identifier">
                      {t("emailOrMobile")}
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="identifier"
                        className="input pl-10"
                        placeholder="you@example.com / 9876543210"
                        autoComplete="username"
                        {...register("identifier")}
                      />
                    </div>
                    <FieldError message={errors.identifier?.message} />
                  </div>

                  <div>
                    <label className="label" htmlFor="password">
                      {t("password")}
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        className="input pl-10 pr-10"
                        placeholder="••••••••"
                        autoComplete="current-password"
                        {...register("password")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-brand-green"
                        aria-label="Toggle password visibility"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <FieldError message={errors.password?.message} />
                  </div>

                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <label className="flex cursor-pointer items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-brand-green"
                        checked={remember}
                        onChange={(event) => setRemember(event.target.checked)}
                      />
                      Remember me
                    </label>
                    <button
                      type="button"
                      className="text-brand-green hover:underline"
                      onClick={() =>
                        toast.info("Password reset is handled by the shop administrator. Please contact support.")
                      }
                    >
                      Forgot password?
                    </button>
                  </div>

                  <motion.button
                    type="submit"
                    disabled={isSubmitting}
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.98 }}
                    className="btn-primary w-full py-3 text-base"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Signing you in...
                      </>
                    ) : (
                      t("login")
                    )}
                  </motion.button>
                </form>

                <p className="text-center text-sm text-slate-500">
                  New to KrushiMitra?{" "}
                  <Link to="/register" className="font-semibold text-brand-green hover:underline">
                    {t("register")}
                  </Link>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
}
