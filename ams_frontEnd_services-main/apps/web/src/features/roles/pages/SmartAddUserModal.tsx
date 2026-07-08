import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useScope } from '../../../app/scope/ScopeProvider';
import { rolesApi, type RoleDefinition } from '../../../app/api/client';
import { OwnerFlow } from './flows/OwnerFlow';
import { TenantFlow } from './flows/TenantFlow';
import { StaffAdminFlow } from './flows/StaffAdminFlow';
import { StaffMemberFlow } from './flows/StaffMemberFlow';
import { SocietyAdminFlow } from './flows/SocietyAdminFlow';

type RoleType = 'owner' | 'tenant' | 'staff-admin' | 'staff' | 'society-admin' | 'generic';

function detectRoleType(roleName: string): RoleType {
  const n = roleName.toLowerCase();
  if ((n.includes('society') && n.includes('admin')) || n.includes('society_admin'))
    return 'society-admin';
  if (n.includes('owner')) return 'owner';
  if (n.includes('tenant') || n.includes('resident')) return 'tenant';
  if ((n.includes('staff') && n.includes('admin')) || n.includes('staff admin'))
    return 'staff-admin';
  if (
    n.includes('staff') ||
    n.includes('security') ||
    n.includes('plumber') ||
    n.includes('electrician') ||
    n.includes('cleaner') ||
    n.includes('housekeeping') ||
    n.includes('maintenance')
  )
    return 'staff';
  return 'generic';
}

// Generic fallback — mirrors the AddUserModal in RolesPage but self-contained
function GenericFlow({
  role,
  onClose,
  onSaved,
}: {
  role: RoleDefinition;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { society } = useScope();
  const [form, setForm] = useState({ full_name: '', email: '', password: '', mobile: '' });
  const [showPass, setShowPass] = useState(false);
  const [confirmPw, setConfirmPw] = useState('');
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwError, setPwError] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      rolesApi.createUser(role.id, {
        ...form,
        society_id: society?.society_id,
      }),
    onSuccess: () => {
      toast.success('User created and assigned to role');
      onSaved();
      onClose();
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to create user'),
  });

  const canSubmit =
    form.full_name.trim() &&
    form.email.trim() &&
    form.password.length >= 6 &&
    form.password === confirmPw &&
    !mutation.isPending;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
    >
      <div className="flex w-full max-w-lg flex-col rounded-2xl bg-white shadow-2xl" style={{ maxHeight: '90vh' }}>
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Add User to Role</h2>
            <p className="text-xs text-gray-500">
              Role: <span className="font-medium text-blue-600">{role.name}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">
              Full Name <span className="text-red-500">*</span>
            </span>
            <input
              value={form.full_name}
              onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))}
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
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              placeholder="user@example.com"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-gray-700">Mobile</span>
            <input
              value={form.mobile}
              onChange={e => setForm(f => ({ ...f, mobile: e.target.value }))}
              placeholder="10-digit mobile number"
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </label>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Password <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="Min. 6 characters"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 pr-14 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={() => setShowPass(s => !s)}
                className="absolute right-3 top-2.5 text-xs text-gray-400 hover:text-gray-600"
              >
                {showPass ? 'Hide' : 'Show'}
              </button>
            </div>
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
                  if (confirmPw && confirmPw !== form.password) setPwError('Passwords do not match');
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
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {mutation.isPending && <Loader2 size={15} className="animate-spin" />}
            Create User
          </button>
        </div>
      </div>
    </div>
  );
}

export function SmartAddUserModal({
  role,
  onClose,
  onSaved,
}: {
  role: RoleDefinition;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { society } = useScope();
  const roleType = detectRoleType(role.name);
  const societyId = society?.society_id;

  switch (roleType) {
    case 'owner':
      return <OwnerFlow role={role} societyId={societyId} onClose={onClose} onSaved={onSaved} />;
    case 'tenant':
      return <TenantFlow role={role} societyId={societyId} onClose={onClose} onSaved={onSaved} />;
    case 'staff-admin':
      return (
        <StaffAdminFlow role={role} societyId={societyId} onClose={onClose} onSaved={onSaved} />
      );
    case 'staff':
      return (
        <StaffMemberFlow role={role} societyId={societyId} onClose={onClose} onSaved={onSaved} />
      );
    case 'society-admin':
      return (
        <SocietyAdminFlow role={role} society={society} onClose={onClose} onSaved={onSaved} />
      );
    default:
      return <GenericFlow role={role} onClose={onClose} onSaved={onSaved} />;
  }
}
