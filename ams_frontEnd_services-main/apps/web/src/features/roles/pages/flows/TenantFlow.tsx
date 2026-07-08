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

function ReadOnlyField({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="mb-1 text-xs font-medium text-gray-700">{label}</p>
      <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-sm text-gray-700">
        {value ?? '—'}
      </div>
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

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

const STEPS = ['Select Inactive Owner', 'Register Tenant Details', 'Set Password'];

export function TenantFlow({ role, societyId, onClose, onSaved }: Props) {
  const [step, setStep] = useState(1);
  const [ownerSearch, setOwnerSearch] = useState('');
  const [collapsedBlocks, setCollapsedBlocks] = useState<Set<string>>(new Set());
  const [selectedOwner, setSelectedOwner] = useState<any>(null);
  const [tenantName, setTenantName] = useState('');
  const [tenantEmail, setTenantEmail] = useState('');
  const [tenantPhone, setTenantPhone] = useState('');
  const [moveInDate, setMoveInDate] = useState(todayISO);
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pwError, setPwError] = useState('');

  // Step 1 — ALL inactive owners (occupied or not) — this flow registers a
  // brand-new tenant, so a unit that already has one isn't excluded here.
  const ownersQ = useQuery({
    queryKey: ['tenant-flow-inactive-owners', societyId],
    queryFn: () => rolesApi.listInactiveOwners(societyId!),
    enabled: !!societyId,
  });

  const filteredOwners = useMemo(() => {
    const owners = ownersQ.data ?? [];
    if (!ownerSearch) return owners;
    const term = ownerSearch.toLowerCase();
    return owners.filter(
      (o: any) =>
        String(o.full_name ?? '').toLowerCase().includes(term) ||
        String(o.unit_number ?? '').toLowerCase().includes(term) ||
        String(o.block_name ?? '').toLowerCase().includes(term)
    );
  }, [ownersQ.data, ownerSearch]);

  const ownerBlocks = useMemo(() => groupByBlock(filteredOwners), [filteredOwners]);

  function toggleBlock(blockName: string) {
    setCollapsedBlocks(prev => {
      const next = new Set(prev);
      if (next.has(blockName)) next.delete(blockName);
      else next.add(blockName);
      return next;
    });
  }

  function handleSelectOwner(owner: any) {
    setSelectedOwner(owner);
  }

  const mutation = useMutation({
    mutationFn: () =>
      rolesApi.createTenantWithUser(role.id, {
        owner_resident_id: selectedOwner.resident_id,
        full_name: tenantName,
        email: tenantEmail,
        mobile: tenantPhone,
        password,
        move_in_date: moveInDate || undefined,
        society_id: societyId,
      }),
    onSuccess: () => {
      toast.success('Tenant created and user account set up');
      onSaved();
      onClose();
    },
    onError: (err: Error) => toast.error(err.message || 'Failed to create tenant'),
  });

  const step1Valid = !!selectedOwner;
  const step2Valid = tenantName.trim() && tenantEmail.trim() && tenantPhone.trim();
  const stepValid = [step1Valid, step2Valid];

  const canSubmit =
    step2Valid &&
    password.length >= 6 &&
    password === confirmPw &&
    !mutation.isPending;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
    >
      <div className="flex w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl" style={{ maxHeight: '92vh' }}>
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Add Tenant User</h2>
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
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-gray-400">
            {STEPS.map((label, i) => (
              <span key={i} className="flex items-center gap-1.5">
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

          {/* Step 1 — Select inactive owner (block-grouped, collapsible) */}
          {step === 1 && (
            <div>
              <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
                Select the vacated unit you want to register a new tenant for.
              </div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Select Owner <span className="text-red-500">*</span>
              </label>
              <input
                value={ownerSearch}
                onChange={e => setOwnerSearch(e.target.value)}
                placeholder="Search by owner name, unit or block…"
                className="mb-3 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />

              {ownersQ.isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={20} className="animate-spin text-gray-400" />
                </div>
              ) : ownersQ.isError ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-red-500">Failed to load available owners. Please try again.</p>
                  <button
                    type="button"
                    onClick={() => ownersQ.refetch()}
                    className="mt-2 text-xs text-blue-600 underline"
                  >
                    Retry
                  </button>
                </div>
              ) : ownerBlocks.length === 0 ? (
                <p className="py-6 text-center text-sm text-gray-400">No matching owners found</p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-gray-200">
                  {ownerBlocks.map(group => {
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
                            {group.owners.map((o: any) => (
                              <li
                                key={o.resident_id}
                                onClick={() => handleSelectOwner(o)}
                                className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-blue-50 ${
                                  selectedOwner?.resident_id === o.resident_id ? 'bg-blue-50' : ''
                                }`}
                              >
                                <span>
                                  {o.full_name}
                                  {o.unit_number && (
                                    <span className="text-gray-400"> — Unit {o.unit_number}</span>
                                  )}
                                </span>
                                {selectedOwner?.resident_id === o.resident_id && (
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

          {/* Step 2 — Register brand-new tenant for the selected owner's unit */}
          {step === 2 && selectedOwner && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <ReadOnlyField label="Owner" value={selectedOwner.full_name} />
                <ReadOnlyField label="Unit Number" value={selectedOwner.unit_number} />
                <ReadOnlyField label="Block" value={selectedOwner.block_name} />
              </div>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  Full Name <span className="text-red-500">*</span>
                </span>
                <input
                  value={tenantName}
                  onChange={e => setTenantName(e.target.value)}
                  placeholder="Tenant's full name"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  Email <span className="text-red-500">*</span>
                </span>
                <input
                  type="email"
                  value={tenantEmail}
                  onChange={e => setTenantEmail(e.target.value)}
                  placeholder="tenant@example.com"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">
                  Mobile <span className="text-red-500">*</span>
                </span>
                <input
                  value={tenantPhone}
                  onChange={e => setTenantPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700">Move-in Date</span>
                <input
                  type="date"
                  value={moveInDate}
                  onChange={e => setMoveInDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </label>
            </div>
          )}

          {/* Step 3 — Password */}
          {step === 3 && (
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
          {step < 3 ? (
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
              Create Tenant
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
