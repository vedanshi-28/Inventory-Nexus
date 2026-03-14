import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useResetPassword } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function ResetPassword() {
  const resetPasswordMutation = useResetPassword();
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await resetPasswordMutation.mutateAsync({ data: { email, otp, newPassword } });
      alert("Password reset successfully! You can now log in.");
      setLocation("/login");
    } catch (err: any) {
      setError(err.message || "Failed to reset password");
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-8 bg-gray-50">
      <div className="w-full max-w-md space-y-8 bg-white p-8 rounded-2xl shadow-xl shadow-black/5 border border-slate-100">
        <div className="text-center">
          <h1 className="text-2xl font-display font-bold text-slate-900">Set New Password</h1>
          <p className="text-slate-500 mt-2 text-sm">Enter the OTP sent to your email</p>
        </div>

        {error && <div className="text-red-500 text-sm bg-red-50 p-3 rounded-lg">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Email</label>
            <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={!!searchParams.get("email")} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">OTP Code</label>
            <Input type="text" required value={otp} onChange={(e) => setOtp(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">New Password</label>
            <Input type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={resetPasswordMutation.isPending}>
            {resetPasswordMutation.isPending ? "Resetting..." : "Reset Password"}
          </Button>
        </form>

        <p className="text-center text-sm text-slate-500">
          <Link href="/login" className="font-semibold text-primary hover:text-primary-hover">Back to Login</Link>
        </p>
      </div>
    </div>
  );
}
