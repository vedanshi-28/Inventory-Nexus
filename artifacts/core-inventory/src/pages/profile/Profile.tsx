import { useState } from "react";
import { useGetMe, useUpdateProfile } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { UserCircle, Shield, Save } from "lucide-react";

export default function Profile() {
  const { user, logout } = useAuth();
  const { data: me, refetch } = useGetMe();
  const updateMutation = useUpdateProfile();

  const [nameForm, setNameForm] = useState({ name: user?.name || "" });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [nameSaved, setNameSaved] = useState(false);
  const [pwdMessage, setPwdMessage] = useState("");

  const handleUpdateName = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateMutation.mutateAsync({ data: { name: nameForm.name } });
    await refetch();
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 3000);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPwdMessage("Passwords don't match");
      return;
    }
    try {
      await updateMutation.mutateAsync({ data: { currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword } });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPwdMessage("Password updated successfully!");
      setTimeout(() => setPwdMessage(""), 3000);
    } catch (err: any) {
      setPwdMessage(err?.response?.data?.message || "Failed to update password");
    }
  };

  return (
    <div className="space-y-8 max-w-2xl animate-in fade-in">
      <div>
        <h1 className="text-3xl font-display font-bold text-slate-900">My Profile</h1>
        <p className="text-slate-500 mt-1">Manage your account settings</p>
      </div>

      <div className="bg-white rounded-2xl card-shadow border border-slate-100 p-6">
        <div className="flex items-center gap-5 pb-6 border-b border-slate-100">
          <div className="w-20 h-20 rounded-full bg-primary/10 text-primary flex items-center justify-center text-3xl font-bold">
            {(me?.name || me?.email || "U")[0].toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">{me?.name || "No name set"}</h2>
            <p className="text-slate-500 text-sm">{me?.email}</p>
            <div className="mt-2 flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-primary capitalize">{me?.role}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleUpdateName} className="pt-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Personal Information</h3>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Display Name</label>
            <input
              className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm focus:border-primary focus:outline-none transition-colors"
              value={nameForm.name}
              onChange={e => setNameForm({ name: e.target.value })}
              placeholder="Your full name"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Email</label>
            <input className="w-full h-11 rounded-xl border-2 border-slate-100 bg-slate-50 px-4 text-sm text-slate-500" value={me?.email || ""} disabled />
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={updateMutation.isPending} className="gap-2">
              <Save className="w-4 h-4" />
              {nameSaved ? "Saved!" : "Save Changes"}
            </Button>
            {nameSaved && <span className="text-sm text-emerald-600 font-medium">Name updated successfully</span>}
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl card-shadow border border-slate-100 p-6">
        <form onSubmit={handleUpdatePassword} className="space-y-4">
          <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wider">Change Password</h3>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Current Password</label>
            <input
              type="password"
              className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm focus:border-primary focus:outline-none transition-colors"
              value={passwordForm.currentPassword}
              onChange={e => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">New Password</label>
            <input
              type="password"
              className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm focus:border-primary focus:outline-none transition-colors"
              value={passwordForm.newPassword}
              onChange={e => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
              required
              minLength={6}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              className="w-full h-11 rounded-xl border-2 border-border px-4 text-sm focus:border-primary focus:outline-none transition-colors"
              value={passwordForm.confirmPassword}
              onChange={e => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
              required
            />
          </div>
          {pwdMessage && (
            <p className={`text-sm font-medium ${pwdMessage.includes("success") ? "text-emerald-600" : "text-red-500"}`}>
              {pwdMessage}
            </p>
          )}
          <Button type="submit" disabled={updateMutation.isPending} variant="outline" className="border-2 gap-2">
            <Save className="w-4 h-4" />
            {updateMutation.isPending ? "Updating..." : "Update Password"}
          </Button>
        </form>
      </div>
    </div>
  );
}
