import { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import { toast } from 'sonner';
import { rolesApi, type RoleDefinition } from '../../../../app/api/client';

interface Props {
  role: RoleDefinition;
  societyId: number | undefined;
  onClose: () => void;
  onSaved: () => void;
}

type OwnerStatus = 'ACTIVE' | 'INACTIVE';

function ReadOnlyField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-gray-700">{label}</p>
      <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">{value ?? '—'}</div>
    </div>
  );
}

// Groups a flat owner list into blocks, sorted block_name asc, then
// unit_number asc, then full_name asc within each block.
function groupByBlock(owners: any[]): { blockName: string; owners: any[] }[] {
  const sorted = [...owners].sort((a, b) => {
    const blockCmp = String(a.block_name ?? '').localeCompare(String(b.block_name ?? ''));
    if (blockCmp !== 0) return blockCmp;
    const unitCmp = String(a.unit_number ?? '').localeCompare(String(b.unit_number ?? ''), undefined, { numeric: true });
    if (unitCmp !== 0) return unitCmp;
    return String(a.full_name ?? '').localeCompare(String(b.full_name ?? ''));
  });

  const groups: { blockName: string; owners: any[] }[] = [];
  for (const owner of sorted) {
    const blockName = owner.block_name ?? 'Unassigned';
    let group = groups.find(g => g.blockName === blockName);
    if (!group) {
      group = { blockName, owners: [] };
      groups.push(group);
    }
    group.owners.push(owner);
  }
  return groups;
}

const STEPS = ['Owner Status', 'Select Owner', 'Verify Details', 'Set Password'];

export function OwnerFlow({ role, societyId, onClose, onSaved }: Props) {
  const [step, setStep] = useState(1);
  const [ownerStatus, setOwnerStatus] = useState<OwnerStatus | null>(null);
  const [search, setSearch] = useState('');
  const [collapsedBlocks, setCollapsedBlocks] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<any>(null);
  const [editEmail, setEditEmail] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwError, setPwError] = useState('');

  const activeQ = useQuery({
    queryKey: ['owner-flow-active', societyId],
    queryFn: () => rolesApi.listResidentsByType(societyId!, 'OWNER', true),
    enabled: !!societyId && ownerStatus === 'ACTIVE',
  });

  const inactiveQ = useQuery({
    queryKey: ['owner-flow-inactive', societyId],
    queryFn: () => rolesApi.listInactiveOwners(societyId!),
    enabled: !!societyId && ownerStatus === 'INACTIVE',
  });

  const listQ = ownerStatus === 'ACTIVE' ? activeQ : inactiveQ;
  const isLoading = ownerStatus !== null && listQ.isLoading;
  const isError = ownerStatus !== null && listQ.isError;

  const filtered = useMemo(() => {
    const owners = listQ.data ?? [];
    if (!search) return owners;
    const term = search.toLowerCase();
    return owners.filter(
      (r: any) =>
        r.full_name?.toLowerCase().includes(term) ||
        String(r.unit_number ?? '').toLowerCase().includes(term) ||
        String(r.block_name ?? '').toLowerCase().includes(term)
    );
  }, [listQ.data, search]);

  const blocks = useMemo(() => groupByBlock(filtered), [filtered]);

  function toggleBlock(blockName: string) {
    setCollapsedBlocks(prev => {
      const next = new Set(prev);
      if (next.has(blockName)) next.delete(blockName);
      else next.add(blockName);
      return next;
    });
  }

  function handleSelectStatus(status: OwnerStatus) {
    setOwnerStatus(status);
    setSelected(null);
    setSearch('');
  }

  function handleSelect(owner: any) {
    setSelected(owner);
    setEditEmail(owner.email ?? '');
    setEditMobile(owner.mobile_primary ?? '');
  }

  const mutation = useMutation({
    mutationFn: () =>
      rolesApi.createUser(role.id, {
        full_name: selected.full_name,
        email: editEmail,
        password,
        mobile: editMobile || undefined,
        society_id: societyId,
        resident_id: selected.resident_id ?? undefined,
      }),
    onSuccess: () => {
      toast.success('User created and assigned to role');
      onSaved();
      onClose();
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to create user'),
  });

  const canSubmit =
    selected &&
    editEmail.trim() &&
    password.length >= 6 &&
    password === confirmPw &&
    !mutation.isPending;

  const step1Valid = !!ownerStatus;
  const step2Valid = !!selected;
  const step3Valid = !!editEmail.trim();

  const stepValid = [step1Valid, step2Valid, step3Valid];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
    >
      <div className="flex w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl" style={{ maxHeight: '92vh' }}>
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Add Owner User</h2>
            <p className="text-xs text-gray-500">
              Role: <span className="font-medium text-blue-600">{role.name}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-gray-100">
            <X size={18} />
          </button>
        </div>

        {/* Step indicator */}
        <div className="shrink-0 px-6 pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-gray-400">
            {STEPS.map((label, i) => (
              <span key={i} className="flex items-center gap-2">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                    step > i + 1
                      ? 'bg-green-500 text-white'
                      : step === i + 1
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {i + 1}
                </span>
                <span className={step === i + 1 ? 'font-medium text-gray-700' : ''}>{label}</span>
                {i < STEPS.length - 1 && <span className="text-gray-300">›</span>}
              </span>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
          {/* Step 1 — Owner Status */}
          {step === 1 && (
            <div>
              <label className="mb-3 block text-sm font-medium text-gray-700">
                Owner Status <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectStatus('ACTIVE')}
                  className={`rounded-xl border-2 p-4 text-left transition ${
                    ownerStatus === 'ACTIVE'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-gray-900">Active Owner</p>
                  <p className="mt-1 text-xs text-gray-500">Currently occupying their unit</p>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectStatus('INACTIVE')}
                  className={`rounded-xl border-2 p-4 text-left transition ${
                    ownerStatus === 'INACTIVE'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <p className="text-sm font-semibold text-gray-900">Inactive Owner</p>
                  <p className="mt-1 text-xs text-gray-500">Has vacated their unit</p>
                </button>
              </div>
            </div>
          )}

          {/* Step 2 — Select Owner */}
          {step === 2 && (
            <div>
              {ownerStatus === 'ACTIVE' && (
                <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
                  This owner will only see their own unit and profile details.
                </div>
              )}
              {ownerStatus === 'INACTIVE' && (
                <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
                  This owner has vacated their unit. They will be able to view their property
                  details and their current tenant's details (if any).
                </div>
              )}
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Select Owner <span className="text-red-500">*</span>
              </label>
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by name, unit or block…"
                className="mb-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />

              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={20} className="animate-spin text-gray-400" />
                </div>
              ) : isError ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-red-500">Failed to load owners. Please try again.</p>
                  <button
                    type="button"
                    onClick={() => listQ.refetch()}
                    className="mt-2 text-xs text-blue-600 underline"
                  >
                    Retry
                  </button>
                </div>
              ) : blocks.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-400">No owners found</p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-gray-200">
                  {blocks.map(group => {
                    const isCollapsed = collapsedBlocks.has(group.blockName);
                    return (
                      <div key={group.blockName} className="border-b border-gray-100 last:border-b-0">
                        <button
                          type="button"
                          onClick={() => toggleBlock(group.blockName)}
                          className="flex w-full items-center justify-between bg-gray-50 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-500 hover:bg-gray-100"
                        >
                          <span>{group.blockName}</span>
                          <span className="text-gray-400">{isCollapsed ? '▸' : '▾'}</span>
                        </button>
                        {!isCollapsed && (
                          <ul>
                            {group.owners.map((r: any) => (
                              <li
                                key={r.resident_id}
                                onClick={() => handleSelect(r)}
                                className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-blue-50 ${
                                  selected?.resident_id === r.resident_id ? 'bg-blue-50' : ''
                                }`}
                              >
                                <span>
                                  {r.full_name}
                                  {r.unit_number && (
                                    <span className="text-gray-400"> — Unit {r.unit_number}</span>
                                  )}
                                </span>
                                {selected?.resident_id === r.resident_id && (
                                  <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">
                                    Selected
                                  </span>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Step 3 — Verify Details */}
          {step === 3 && selected && (
            <div className="space-y-3">
              {selected.occupancy_status === 'TENANT_OCCUPIED' && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
                  This unit currently has an active tenant. The owner will have limited dashboard
                  access showing only their unit financials and tenant details.
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <ReadOnlyField label="Owner Name" value={selected.full_name} />
                <ReadOnlyField label="Unit Number" value={selected.unit_number} />
                <ReadOnlyField label="Block" value={selected.block_name} />
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-gray-700">Email</p>
                {selected.email ? (
                  <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">
                    {selected.email}
                  </div>
                ) : (
                  <input
                    type="email"
                    value={editEmail}
                    onChange={e => setEditEmail(e.target.value)}
                    placeholder="Enter email address"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                )}
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-gray-700">Phone</p>
                {selected.mobile_primary ? (
                  <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">
                    {selected.mobile_primary}
                  </div>
                ) : (
                  <input
                    value={editMobile}
                    onChange={e => setEditMobile(e.target.value)}
                    placeholder="Enter mobile number"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                )}
              </div>
            </div>
          )}

          {/* Step 4 — Password */}
          {step === 4 && (
            <div className="space-y-4">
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
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-between border-t border-gray-200 px-6 py-4">
          <button
            type="button"
            onClick={() => (step > 1 ? setStep(s => s - 1) : onClose())}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
          >
            {step > 1 ? 'Back' : 'Cancel'}
          </button>
          {step < 4 ? (
            <button
              type="button"
              disabled={!stepValid[step - 1]}
              onClick={() => setStep(s => s + 1)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              Next
            </button>
          ) : (
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() => mutation.mutate()}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {mutation.isPending && <Loader2 size={15} className="animate-spin" />}
              Create User
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
