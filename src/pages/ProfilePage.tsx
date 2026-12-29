import { KeyRound, Save, Store, User } from "lucide-react";
import { useState } from "react";
import { FieldError, LoadingState, PageHeader, PageShell, SectionCard } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { apiErrorMessage } from "@/services/api";
import { changePassword, updateProfile } from "@/services/auth";

export default function ProfilePage() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user?.full_name ?? "");
  const [shopName, setShopName] = useState(user?.shop?.name ?? "");
  const [shopAddress, setShopAddress] = useState(user?.shop?.address ?? "");
  const [city, setCity] = useState(user?.shop?.city ?? "");
  const [stateName, setStateName] = useState(user?.shop?.state ?? "");
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  if (!user) return <LoadingState />;

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setProfileError("Enter your full name");
      return;
    }
    setSavingProfile(true);
    setProfileError(null);
    try {
      const updated = await updateProfile({
        full_name: name.trim(),
        ...(user.role === "owner"
          ? { shop: { name: shopName, address: shopAddress, city, state: stateName } }
          : {}),
      });
      setUser(updated);
      toast.success("Profile updated");
    } catch (err) {
      setProfileError(apiErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters");
      return;
    }
    setSavingPassword(true);
    setPasswordError(null);
    try {
      await changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      toast.success("Password changed");
    } catch (err) {
      setPasswordError(apiErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <PageShell>
      <PageHeader title="My Profile" subtitle="Account details, shop information and security" />

      <div className="grid gap-4 lg:grid-cols-2">
        <SectionCard title="Account">
          <div className="space-y-3 text-sm text-slate-600">
            <p className="flex items-center gap-2"><User className="h-4 w-4 text-brand-green" /> <strong>{user.full_name}</strong></p>
            <p className="flex items-center gap-2"><Store className="h-4 w-4 text-brand-green" /> {user.email}</p>
            <p className="flex items-center gap-2"><Store className="h-4 w-4 text-brand-green" /> {user.mobile}</p>
            <p className="flex items-center gap-2 capitalize"><User className="h-4 w-4 text-brand-green" /> Role: {user.role}</p>
            {user.role === "owner" && user.shop ? (
              <p className="flex items-center gap-2"><Store className="h-4 w-4 text-brand-green" /> {user.shop.name} - {user.shop.city}, {user.shop.state}</p>
            ) : null}
          </div>
        </SectionCard>

        <SectionCard title="Edit Profile">
          <form onSubmit={saveProfile} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            {user.role === "owner" ? (
              <>
                <div>
                  <label className="label">Shop Name</label>
                  <input className="input" value={shopName} onChange={(e) => setShopName(e.target.value)} />
                </div>
                <div>
                  <label className="label">Shop Address</label>
                  <input className="input" value={shopAddress} onChange={(e) => setShopAddress(e.target.value)} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label">City</label>
                    <input className="input" value={city} onChange={(e) => setCity(e.target.value)} />
                  </div>
                  <div>
                    <label className="label">State</label>
                    <input className="input" value={stateName} onChange={(e) => setStateName(e.target.value)} />
                  </div>
                </div>
              </>
            ) : null}
            <FieldError message={profileError ?? undefined} />
            <button type="submit" className="btn-green" disabled={savingProfile}>
              <Save className="h-4 w-4" /> {savingProfile ? "Saving..." : "Save profile"}
            </button>
          </form>
        </SectionCard>

        <SectionCard title="Change Password" className="lg:col-span-2">
          <form onSubmit={savePassword} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Current Password</label>
              <input className="input" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
            </div>
            <div>
              <label className="label">New Password</label>
              <input className="input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
            </div>
            <FieldError message={passwordError ?? undefined} />
            <div className="sm:col-span-2">
              <button type="submit" className="btn-primary" disabled={savingPassword}>
                <KeyRound className="h-4 w-4" /> {savingPassword ? "Updating..." : "Update password"}
              </button>
            </div>
          </form>
        </SectionCard>
      </div>
    </PageShell>
  );
}
