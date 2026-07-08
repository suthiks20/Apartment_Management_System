import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { rolesApi, type RoleDefinition } from '../../../../app/api/client';

interface Props {
  role: RoleDefinition;
  societyId: number | undefined;
  onClose: () => void;
  onSaved: () => void;
}

const DESIGNATIONS = [
  'Security Guard',
  'Plumber',
  'Electrician',
  'Cleaner',
  'Housekeeper',
  'Maintenance Worker',
  'Other',
];

const SHIFTS = [
  'Morning (6AM–2PM)',
  'Afternoon (2PM–10PM)',
  'Night (10PM–6AM)',
  'General',
];

function guessDesignation(roleName: string): string {
  const n = roleName.toLowerCase();
  if (n.includes('security')) return 'Security Guard';
  if (n.includes('plumb')) return 'Plumber';
  if (n.includes('electric')) return 'Electrician';
  if (n.includes('clean')) return 'Cleaner';
  if (n.includes('housekeep') || n.includes('housekeeper')) return 'Housekeeper';
  if (n.includes('maintenance')) return 'Maintenance Worker';
  return 'Other';
}

export function StaffMemberFlow({ role, societyId, onClose, onSaved }: Props) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwError, setPwError] = useState('');
  const [designation, setDesignation] = useState(() => guessDesignation(role.name));
  const [shift, setShift] = useState('General');
  const [reportingTo, setReportingTo] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      rolesApi.createStaffWithUser({
        full_name: fullName,
        email,
        password,
        mobile,
        society_id: societyId,
        role_id: role.id,
        designation,
        shift,
        reporting_to: reportingTo || undefined,
        is_staff_admin: false,
      }),
    onSuccess: () => {
      toast.success('Staff member created and assigned to role');
      onSaved();
      onClose();
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to create staff member'),
  });

  const canSubmit =
    fullName.trim() &&
    email.trim() &&
    mobile.trim() &&
    password.length >= 6 &&
    password === confirmPw &&
    !mutation.isPending;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
    >
      <div className="flex w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl" style={{ maxHeight: '90vh' }}>
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Add Staff Member</h2>
            <p className="text-xs text-gray-500">
              Role: <span className="font-medium text-blue-600">{role.name}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              Full Name <span className="text-red-500">*</span>
            </span>
            <input
              value={fullName}
              onChange={e => setFullName(e.target.value)}
              placeholder="e.g. Ravi Kumar"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              Email <span className="text-red-500">*</span>
            </span>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="user@example.com"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              Mobile <span className="text-red-500">*</span>
            </span>
            <input
              value={mobile}
              onChange={e => setMobile(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Role / Designation</span>
            <select
              value={designation}
              onChange={e => setDesignation(e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {DESIGNATIONS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Shift</span>
            <select
              value={shift}
              onChange={e => setShift(e.target.value)}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {SHIFTS.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Reporting To</span>
            <input
              value={reportingTo}
              onChange={e => setReportingTo(e.target.value)}
              placeholder="Staff Admin name or department head"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </label>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 pr-14 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPw(s => !s)}
                className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600"
              >
                {showPw ? 'Hide' : 'Show'}
              </button>
            </div>
            {password && password.length < 6 && (
              <p className="mt-1 text-xs text-red-500">Password must be at least 6 characters</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Confirm Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showConfirm ? 'text' : 'password'}
                value={confirmPw}
                onChange={e => { setConfirmPw(e.target.value); setPwError(''); }}
                onBlur={() => {
                  if (confirmPw && confirmPw !== password) setPwError('Passwords do not match');
                  else setPwError('');
                }}
                placeholder="Repeat password"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 pr-14 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowConfirm(s => !s)}
                className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600"
              >
                {showConfirm ? 'Hide' : 'Show'}
              </button>
            </div>
            {pwError && <p className="mt-1 text-xs text-red-500">{pwError}</p>}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => mutation.mutate()}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 size={15} className="animate-spin" />}
            Create User
          </button>
        </div>
      </div>
    </div>
  );
}
