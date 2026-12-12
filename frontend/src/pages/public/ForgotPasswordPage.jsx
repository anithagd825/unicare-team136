import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function ForgotPasswordPage() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [step, setStep] = useState('request');
  const [demoToken, setDemoToken] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
      if (data.resetTokenDemo) {
        setDemoToken(data.resetTokenDemo);
        setToken(data.resetTokenDemo);
      }
      setStep('reset');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to process request.');
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/auth/reset-password', { token, newPassword });
      toast.success(data.message);
      setStep('done');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center py-12 px-4">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
        <div className="flex items-center gap-2 text-navy-900 font-bold text-xl">
          <KeyRound className="w-5 h-5 text-emerald-600" />
          Reset Password
        </div>

        {step === 'request' && (
          <form onSubmit={handleRequest} className="mt-5 space-y-4">
            <p className="text-sm text-slate-600">
              Enter your registered institutional email to generate a password reset token.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@unicare.edu"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
            />
            <button
              type="submit"
              className="w-full py-2.5 bg-navy-900 hover:bg-navy-800 text-white font-semibold rounded-lg text-sm"
            >
              Send Reset Instructions
            </button>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="mt-5 space-y-4">
            {demoToken && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                Dev Mode Reset Token: <code className="font-mono font-bold">{demoToken}</code>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reset Token</label>
              <input
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-sm"
            >
              Update Password
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="mt-5 space-y-4">
            <p className="text-sm text-emerald-700 font-medium">
              Your password has been updated. You may now sign in with your new credentials.
            </p>
            <Link
              to="/login"
              className="block text-center py-2.5 bg-navy-900 text-white font-semibold rounded-lg text-sm"
            >
              Return to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
