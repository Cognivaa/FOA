import React from 'react';
import { Check, X } from 'lucide-react';

export const getPasswordRules = (password = '') => [
  { label: 'At least 8 characters', valid: password.length >= 8 },
  { label: 'At least 1 uppercase letter (A-Z)', valid: /[A-Z]/.test(password) },
  { label: 'At least 1 number (0-9)', valid: /[0-9]/.test(password) },
];

export const isPasswordStrong = (password = '') =>
  getPasswordRules(password).every((rule) => rule.valid);

export default function PasswordChecklist({ password }) {
  if (!password) return null;
  const rules = getPasswordRules(password);

  return (
    <div className="mt-2 p-2.5 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
      {rules.map((rule) => (
        <div key={rule.label} className="flex items-center gap-1.5 text-[11px]">
          {rule.valid ? (
            <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
          ) : (
            <X className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
          )}
          <span className={rule.valid ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
            {rule.label}
          </span>
        </div>
      ))}
    </div>
  );
}
