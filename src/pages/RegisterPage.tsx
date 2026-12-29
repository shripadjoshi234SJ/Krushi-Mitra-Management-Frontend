import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, Leaf, Loader2, Lock, MapPin, Phone, Store, User } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { FieldError } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { passwordStrength, registerSchema, type RegisterValues } from "@/utils/validators";

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(0);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "farmer",
      terms: true as unknown as true,
      shop_name: "",
      shop_address: "",
      city: "",
      state: "",
    },
  });

  const role = watch("role");
  const password = watch("password") ?? "";
  const strength = passwordStrength(password);

  const onSubmit = async (values: RegisterValues) => {
    try {
      const user = await registerUser({
        full_name: values.full_name.trim(),
        mobile: values.mobile,
        email: values.email.trim().toLowerCase(),
        password: values.password,
        role: values.role,
        shop:
          values.role === "owner"
            ? {
                name: values.shop_name ?? "",
                address: values.shop_address ?? "",
                city: values.city ?? "",
                state: values.state ?? "",
              }
            : null,
      });
      toast.success(`Account created. Welcome, ${user.full_name}!`);
      navigate(user.role === "owner" ? "/" : "/farmer", { replace: true });
    } catch (error) {
      setShake((count) => count + 1);
      setError("password", { message: (error as Error).message });
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-brand-dark via-brand to-brand-green px-4 py-10">
      <div className="pointer-events-none absolute inset-0 opacity-70">
        <motion.div
          className="absolute left-1/4 top-0 h-80 w-80 rounded-full bg-brand-light/20 blur-3xl"
          animate={{ scale: [1, 1.25, 1] }}
          transition={{ duration: 10, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-0 right-1/4 h-80 w-80 rounded-full bg-brand-yellow/20 blur-3xl"
          animate={{ scale: [1, 1.2, 1] }}
          transition={{ duration: 12, repeat: Infinity }}
        />
      </div>

      <motion.div
        key={shake}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        className={`relative z-10 w-full max-w-2xl rounded-3xl bg-white/95 p-8 shadow-2xl sm:p-10 ${shake ? "animate-shake" : ""}`}
      >
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand shadow-glow">
            <Leaf className="h-6 w-6 text-brand-yellow" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-brand">Create your KrushiMitra account</h1>
            <p className="text-sm text-slate-500">Join as a Krushi Kendra owner or a farmer.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2">
            <span className="label">Register as</span>
            <div className="grid grid-cols-2 gap-2">
              {(["farmer", "owner"] as const).map((option) => (
                <motion.button
                  key={option}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setValue("role", option)}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold capitalize transition ${
                    role === option
                      ? "border-brand-green bg-brand-light text-brand shadow-soft"
                      : "border-slate-200 bg-white text-slate-500 hover:border-brand-green/50"
                  }`}
                >
                  {option}
                </motion.button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="label">Full Name</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pl-10" placeholder="Ramesh Patil" {...register("full_name")} />
            </div>
            <FieldError message={errors.full_name?.message} />
          </div>

          <div>
            <label className="label">Mobile Number</label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pl-10" placeholder="9876543210" inputMode="numeric" maxLength={10} {...register("mobile")} />
            </div>
            <FieldError message={errors.mobile?.message} />
          </div>

          <div>
            <label className="label">Email</label>
            <input className="input" placeholder="you@example.com" type="email" {...register("email")} />
            <FieldError message={errors.email?.message} />
          </div>

          <div>
            <label className="label">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                className="input pl-10 pr-10"
                type={showPassword ? "text" : "password"}
                placeholder="Minimum 6 characters"
                {...register("password")}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-green"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                <motion.div
                  className={`h-full ${strength.color}`}
                  animate={{ width: `${(strength.score / 5) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
              <span className="w-20 text-right text-[11px] font-semibold text-slate-500">{strength.label}</span>
            </div>
            <FieldError message={errors.password?.message} />
          </div>

          <div>
            <label className="label">Confirm Password</label>
            <input className="input" type={showPassword ? "text" : "password"} placeholder="Re-enter password" {...register("confirm_password")} />
            <FieldError message={errors.confirm_password?.message} />
          </div>

          {role === "owner" ? (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="grid gap-4 sm:col-span-2 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Shop Name</label>
                <div className="relative">
                  <Store className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input className="input pl-10" placeholder="Patil Krushi Kendra" {...register("shop_name")} />
                </div>
                <FieldError message={errors.shop_name?.message} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Shop Address</label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <textarea className="input min-h-[64px] pl-10" placeholder="Shop no, street, landmark" {...register("shop_address")} />
                </div>
              </div>
              <div>
                <label className="label">City</label>
                <input className="input" placeholder="Nashik" {...register("city")} />
              </div>
              <div>
                <label className="label">State</label>
                <input className="input" placeholder="Maharashtra" {...register("state")} />
              </div>
            </motion.div>
          ) : null}

          <div className="sm:col-span-2">
            <label className="flex items-start gap-2 text-xs font-medium text-slate-600">
              <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-green" {...register("terms")} />
              <span>
                I agree to the KrushiMitra terms and conditions, including secure handling of my shop and farming data.
              </span>
            </label>
            <FieldError message={errors.terms?.message} />
          </div>

          <motion.button
            type="submit"
            whileHover={{ scale: 1.015 }}
            whileTap={{ scale: 0.98 }}
            disabled={isSubmitting}
            className="btn-primary w-full py-3 text-base sm:col-span-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Creating account...
              </>
            ) : (
              "Create account"
            )}
          </motion.button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-brand-green hover:underline">
            Login instead
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
