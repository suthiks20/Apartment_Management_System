import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Building2,
  ChevronDown,
  ChevronRight,
  Edit2,
  Loader2,
  Plus,
  RefreshCw,
  Shield,
  ShieldCheck,
  Star,
  Trash2,
  User,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "../../../app/auth/AuthProvider";
import { useScope } from "../../../app/scope/ScopeProvider";
import { rolesApi, type RoleDefinition, type RoleUser } from "../../../app/api/client";
import { getSubModules } from "../../registry";
import { SmartAddUserModal } from "./SmartAddUserModal";

// ─── Constants ──────────────────────────────────────────────────────────────────

const PERMISSION_MODULES = [
  { key: "dashboard",     label: "Dashboard" },
  { key: "societies",     label: "Societies" },
  { key: "blocks",        label: "Blocks" },
  { key: "units",         label: "Units" },
  { key: "residents",     label: "Residents" },
  { key: "visitors",      label: "Visitors" },
  { key: "complaints",    label: "Complaints" },
  { key: "maintenance",   label: "Maintenance" },
  { key: "finance",       label: "Finance" },
  { key: "amenities",     label: "Amenities" },
  { key: "staff",         label: "Staff & Vendors" },
  { key: "assets",        label: "Assets" },
  { key: "communication", label: "Communication" },
  { key: "notices",       label: "Notices" },
  { key: "meetings",      label: "Meetings" },
  { key: "compliance",    label: "Compliance" },
  { key: "reports",       label: "Reports" },
  { key: "roles",         label: "Roles & Permissions" },
  { key: "users",         label: "Users" },
  { key: "settings",      label: "Settings" },
  { key: "audit-logs",    label: "Audit Logs" },
];

const PERMISSION_ACTIONS = [
  { key: "view",    label: "View" },
  { key: "create",  label: "Create" },
  { key: "update",  label: "Update" },
  { key: "delete",  label: "Delete" },
  { key: "approve", label: "Approve" },
  { key: "manage",  label: "Manage" },
  { key: "import",  label: "Import" },
  { key: "export",  label: "Export" },
];

const MODULE_GROUPS = [
  { label: "Core",                 color: "blue",   modules: ["dashboard", "residents", "units", "blocks", "societies"] },
  { label: "Operations",           color: "green",  modules: ["visitors", "complaints", "maintenance", "amenities", "assets", "staff"] },
  { label: "Finance & Compliance", color: "amber",  modules: ["finance", "compliance", "reports"] },
  { label: "Communication",        color: "purple", modules: ["communication", "notices", "meetings"] },
  { label: "Administration",       color: "red",    modules: ["roles", "users", "settings", "audit-logs"] },
] as const;

const INPUT_CLASS = "w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";

const GROUP_COLOR_CLASSES: Record<string, { header: string; badge: string }> = {
  blue:   { header: "bg-blue-50 text-blue-700",   badge: "bg-blue-100 text-blue-700" },
  green:  { header: "bg-green-50 text-green-700", badge: "bg-green-100 text-green-700" },
  amber:  { header: "bg-amber-50 text-amber-700", badge: "bg-amber-100 text-amber-700" },
  purple: { header: "bg-purple-50 text-purple-700", badge: "bg-purple-100 text-purple-700" },
  red:    { header: "bg-red-50 text-red-700",     badge: "bg-red-100 text-red-700" },
};

// ─── Utilities ──────────────────────────────────────────────────────────────────

function getRoleColor(name: string) {
  const n = name.toLowerCase();
  if (n.includes("owner"))                              return { bg: "bg-blue-100",   text: "text-blue-700",   dot: "bg-blue-500" };
  if (n.includes("tenant"))                             return { bg: "bg-green-100",  text: "text-green-700",  dot: "bg-green-500" };
  if (n.includes("admin"))                              return { bg: "bg-purple-100", text: "text-purple-700", dot: "bg-purple-500" };
  if (n.includes("security") || n.includes("guard"))   return { bg: "bg-orange-100", text: "text-orange-700", dot: "bg-orange-500" };
  if (n.includes("staff") || n.includes("manager"))    return { bg: "bg-cyan-100",   text: "text-cyan-700",   dot: "bg-cyan-500" };
  return { bg: "bg-gray-100", text: "text-gray-700", dot: "bg-gray-400" };
}

type LucideComp = React.ComponentType<{ size?: number; className?: string }>;

function getRoleIcon(name: string): LucideComp {
  const n = name.toLowerCase();
  if (n.includes("owner"))                              return Star;
  if (n.includes("tenant"))                             return User;
  if (n.includes("admin") || n.includes("manager"))    return UserCog;
  if (n.includes("security") || n.includes("guard"))   return ShieldCheck;
  if (n.includes("staff"))                              return Users;
  return Shield;
}

function timeAgo(dateStr?: string | null): string {
  if (!dateStr) return "Never";
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30)  return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

// ─── PermissionMatrix ────────────────────────────────────────────────────────────

function PermissionMatrix({
  permissions,
  onChange,
  readOnly = false,
}: {
  permissions: string[];
  onChange: (p: string[]) => void;
  readOnly?: boolean;
}) {
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());
  const pSet = new Set(permissions);

  // Bug 3 — hierarchical permissions: sub-pages per module, sourced from
  // EXTRA_MODULE_ROUTES via getSubModules(). Only residents/visitors/complaints/
  // finance currently have sub-pages; other modules render with an empty list and
  // are unaffected. Sub-pages get a single VIEW toggle (see hasSubModulePermission
  // doc comment in packages/permissions/src/index.ts for the "no explicit sub-perms
  // == inherit from parent .view" fallback rule this UI is configuring).
  const subModulesByModule = new Map(PERMISSION_MODULES.map(m => [m.key, getSubModules(m.key)]));
  const allSubPerms = PERMISSION_MODULES.flatMap(m => (subModulesByModule.get(m.key) ?? []).map(s => `${m.key}.${s.key}.view`));
  const total = PERMISSION_MODULES.length * PERMISSION_ACTIONS.length + allSubPerms.length;

  function toggle(perm: string) {
    if (readOnly) return;
    const next = new Set(pSet);
    if (next.has(perm)) next.delete(perm); else next.add(perm);
    onChange(Array.from(next));
  }

  function toggleModule(moduleKey: string) {
    if (readOnly) return;
    const subPerms = (subModulesByModule.get(moduleKey) ?? []).map(s => `${moduleKey}.${s.key}.view`);
    const perms = [...PERMISSION_ACTIONS.map(a => `${moduleKey}.${a.key}`), ...subPerms];
    const allOn = perms.every(p => pSet.has(p));
    const next = new Set(pSet);
    if (allOn) perms.forEach(p => next.delete(p)); else perms.forEach(p => next.add(p));
    onChange(Array.from(next));
  }

  function toggleGroup(groupModules: readonly string[]) {
    if (readOnly) return;
    const perms = (groupModules as string[]).flatMap(m => [
      ...PERMISSION_ACTIONS.map(a => `${m}.${a.key}`),
      ...(subModulesByModule.get(m) ?? []).map(s => `${m}.${s.key}.view`),
    ]);
    const allOn = perms.every(p => pSet.has(p));
    const next = new Set(pSet);
    if (allOn) perms.forEach(p => next.delete(p)); else perms.forEach(p => next.add(p));
    onChange(Array.from(next));
  }

  function toggleAction(actionKey: string) {
    if (readOnly) return;
    const perms = PERMISSION_MODULES.map(m => `${m.key}.${actionKey}`);
    // The VIEW column also cascades every module's sub-pages, since "Select All" /
    // per-column toggles should reach the same set of permissions Clear-All clears.
    if (actionKey === "view") perms.push(...allSubPerms);
    const allOn = perms.every(p => pSet.has(p));
    const next = new Set(pSet);
    if (allOn) perms.forEach(p => next.delete(p)); else perms.forEach(p => next.add(p));
    onChange(Array.from(next));
  }

  function toggleSubModule(moduleKey: string, subKey: string) {
    if (readOnly) return;
    toggle(`${moduleKey}.${subKey}.view`);
  }

  function toggleGroupOpen(label: string) {
    setOpenGroups(prev => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label); else next.add(label);
      return next;
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {!readOnly && (
          <>
            <button type="button"
              onClick={() => onChange([...PERMISSION_MODULES.flatMap(m => PERMISSION_ACTIONS.map(a => `${m.key}.${a.key}`)), ...allSubPerms])}
              className="rounded-md bg-blue-600 px-3 py-1 text-xs font-medium text-white hover:bg-blue-700">
              Select All
            </button>
            <button type="button" onClick={() => onChange([])}
              className="rounded-md border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50">
              Clear All
            </button>
          </>
        )}
        <span className="ml-auto text-xs text-gray-400">{permissions.length} / {total} permissions</span>
      </div>
      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="w-full min-w-[640px] text-xs">
          <thead className="sticky top-0 z-10">
            <tr className="bg-gray-50">
              <th className="w-44 border-b border-r border-gray-200 px-3 py-2 text-left font-semibold text-gray-700">Module</th>
              {PERMISSION_ACTIONS.map(action => (
                <th key={action.key} className="border-b border-gray-200 px-2 py-2 text-center font-semibold text-gray-700">
                  <button type="button" disabled={readOnly} onClick={() => toggleAction(action.key)}
                    className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 hover:text-blue-600 disabled:cursor-default">
                    {action.label}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MODULE_GROUPS.map(group => {
              const isOpen = openGroups.has(group.label);
              const colors = GROUP_COLOR_CLASSES[group.color];
              const groupModuleKeys = group.modules as unknown as string[];
              const groupPerms = groupModuleKeys.flatMap(m => PERMISSION_ACTIONS.map(a => `${m}.${a.key}`));
              const groupChecked = groupPerms.filter(p => pSet.has(p)).length;
              const groupAllOn = groupChecked === groupPerms.length;
              const groupSome = groupChecked > 0 && !groupAllOn;

              return (
                <Fragment key={group.label}>
                  <tr className="cursor-pointer select-none" onClick={() => toggleGroupOpen(group.label)}>
                    <td colSpan={PERMISSION_ACTIONS.length + 1} className={`border-b border-t border-gray-200 px-3 py-1.5 ${colors.header}`}>
                      <div className="flex items-center gap-2">
                        <input type="checkbox" checked={groupAllOn}
                          ref={el => { if (el) el.indeterminate = groupSome; }}
                          onChange={e => { e.stopPropagation(); toggleGroup(group.modules); }}
                          onClick={e => e.stopPropagation()}
                          disabled={readOnly}
                          className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600" />
                        <span className="text-[11px] font-bold uppercase tracking-widest">{group.label}</span>
                        <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${colors.badge}`}>
                          {groupChecked} / {groupPerms.length}
                        </span>
                        <span className="ml-auto">{isOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</span>
                      </div>
                    </td>
                  </tr>
                  {isOpen && groupModuleKeys.map(moduleKey => {
                    const mod = PERMISSION_MODULES.find(m => m.key === moduleKey);
                    if (!mod) return null;
                    const subModules = subModulesByModule.get(mod.key) ?? [];
                    const subPerms = subModules.map(s => `${mod.key}.${s.key}.view`);
                    const modulePerms = [...PERMISSION_ACTIONS.map(a => `${mod.key}.${a.key}`), ...subPerms];
                    const checkedCount = modulePerms.filter(p => pSet.has(p)).length;
                    const allChecked = checkedCount === modulePerms.length;
                    const someChecked = checkedCount > 0 && !allChecked;
                    return (
                      <Fragment key={mod.key}>
                        <tr className="bg-white hover:bg-blue-50">
                          <td className="border-b border-r border-gray-100 px-3 py-2">
                            <label className="flex cursor-pointer items-center gap-2">
                              <input type="checkbox" checked={allChecked}
                                ref={el => { if (el) el.indeterminate = someChecked; }}
                                onChange={() => toggleModule(mod.key)} disabled={readOnly}
                                className="h-3.5 w-3.5 rounded border-gray-300 text-blue-600" />
                              <span className="font-medium text-gray-700">{mod.label}</span>
                            </label>
                          </td>
                          {PERMISSION_ACTIONS.map(action => {
                            const perm = `${mod.key}.${action.key}`;
                            return (
                              <td key={action.key} className="border-b border-gray-100 px-2 py-2 text-center">
                                <input type="checkbox" checked={pSet.has(perm)} onChange={() => toggle(perm)}
                                  disabled={readOnly}
                                  className="h-3.5 w-3.5 cursor-pointer rounded border-gray-300 text-blue-600 disabled:cursor-default" />
                              </td>
                            );
                          })}
                        </tr>
                        {subModules.map(sub => {
                          const perm = `${mod.key}.${sub.key}.view`;
                          // Sub-pages only get a single VIEW toggle (per Bug 3 spec: "at
                          // minimum a VIEW toggle if full CRUD granularity isn't meaningful").
                          return (
                            <tr key={perm} className="bg-gray-50/60 hover:bg-blue-50">
                              <td className="border-b border-r border-gray-100 py-1.5 pl-8 pr-3">
                                <label className="flex cursor-pointer items-center gap-2">
                                  <input type="checkbox" checked={pSet.has(perm)}
                                    onChange={() => toggleSubModule(mod.key, sub.key)} disabled={readOnly}
                                    className="h-3 w-3 rounded border-gray-300 text-blue-600" />
                                  <span className="text-gray-500">{sub.label}</span>
                                </label>
                              </td>
                              <td className="border-b border-gray-100 px-2 py-1.5 text-center text-gray-300" colSpan={PERMISSION_ACTIONS.length}>
                                view-only
                              </td>
                            </tr>
                          );
                        })}
                      </Fragment>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── RoleFormModal ───────────────────────────────────────────────────────────────

function RoleFormModal({
  role,
  societyId,
  onClose,
  onSaved,
}: {
  role?: RoleDefinition;
  societyId?: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { user } = useAuth();
  const [visible, setVisible] = useState(false);
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [permissions, setPermissions] = useState<string[]>(role?.permissions ?? []);
  const isEdit = Boolean(role);
  const isSystemLocked = isEdit && role?.is_system && user?.role !== "SUPER_ADMIN";

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, []);

  const mutation = useMutation({
    mutationFn: async () => {
      if (isEdit && role) return rolesApi.update(role.id, { name, description, permissions });
      return rolesApi.create({ name, description, permissions });
    },
    onSuccess: () => { toast.success(isEdit ? "Role updated" : "Role created"); onSaved(); onClose(); },
    onError: (err: Error) => toast.error(err.message || "Failed to save role"),
  });

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="fixed inset-0 bg-black/40" />
      <div
        className={`fixed right-0 top-0 z-10 flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl transform transition-transform duration-300 ease-out ${visible ? "translate-x-0" : "translate-x-full"}`}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white"><Shield size={18} /></div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{isEdit ? "Edit Role" : "Create Role"}</h2>
              <p className="text-xs text-gray-500">Configure role name and assign feature permissions</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-gray-100"><X size={18} /></button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-6">
          {isSystemLocked && (
            <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
              <AlertTriangle size={16} className="shrink-0" /> System roles cannot be edited.
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">Role Name <span className="text-red-500">*</span></span>
              <input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Property Manager"
                disabled={isSystemLocked} className={INPUT_CLASS} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-gray-700">Description</span>
              <input value={description} onChange={e => setDescription(e.target.value)} placeholder="Brief description"
                disabled={isSystemLocked} className={INPUT_CLASS} />
            </label>
          </div>
          <div>
            <h3 className="mb-3 text-sm font-semibold text-gray-800">Feature Permissions</h3>
            <PermissionMatrix permissions={permissions} onChange={setPermissions} readOnly={isSystemLocked} />
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
          <button type="button" onClick={onClose}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
          {!isSystemLocked && (
            <button type="button" disabled={name.trim().length < 2 || mutation.isPending} onClick={() => mutation.mutate()}
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60">
              {mutation.isPending && <Loader2 size={15} className="animate-spin" />}
              {isEdit ? "Update Role" : "Create Role"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── RoleUsersPanel ───────────────────────────────────────────────────────────────

function RoleUsersPanel({
  role,
  societyId,
  onClose,
}: {
  role: RoleDefinition;
  societyId?: number;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, []);

  const query = useQuery({
    queryKey: ["role-users", role.id, societyId],
    queryFn: () => rolesApi.listUsers(role.id, societyId),
  });

  const users: RoleUser[] = query.data ?? [];
  const colors = getRoleColor(role.name);

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/30" onClick={onClose} />
      <div className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-2xl transform transition-transform duration-300 ease-out ${visible ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 px-5 py-4">
          <div>
            <h2 className="font-semibold text-gray-900">Users in {role.name}</h2>
            <p className="text-xs text-gray-500">{users.length} user(s) assigned</p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 hover:bg-gray-100"><X size={18} /></button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {query.isLoading ? (
            <div className="flex items-center justify-center py-10"><Loader2 size={22} className="animate-spin text-gray-400" /></div>
          ) : users.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-gray-400">
              <Users size={32} />
              <p className="text-sm">No users in this role yet</p>
            </div>
          ) : users.map(u => (
            <div key={u.id} className="flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${colors.bg} ${colors.text}`}>
                {u.full_name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-800">{u.full_name}</p>
                <p className="truncate text-xs text-gray-500">{u.email}</p>
                <p className="text-[10px] text-gray-400">Last login: {timeAgo(u.last_login_at)}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${u.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-500"}`}>
                {u.is_active ? "Active" : "Inactive"}
              </span>
            </div>
          ))}
        </div>

        <div className="shrink-0 border-t border-gray-200 p-4">
          <button type="button" onClick={() => setAddOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700">
            <UserPlus size={16} /> Add User to This Role
          </button>
        </div>
      </div>

      {addOpen && (
        <SmartAddUserModal
          role={role}
          onClose={() => setAddOpen(false)}
          onSaved={() => qc.invalidateQueries({ queryKey: ["role-users", role.id, societyId] })}
        />
      )}
    </>
  );
}

// ─── RoleCard ─────────────────────────────────────────────────────────────────────

function RoleCard({
  role,
  onEdit,
  onDelete,
  onViewUsers,
}: {
  role: RoleDefinition;
  onEdit: () => void;
  onDelete: () => void;
  onViewUsers: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const colors = getRoleColor(role.name);
  const Icon = getRoleIcon(role.name);

  const groupSummaries = MODULE_GROUPS.map(g => {
    const count = (g.modules as unknown as string[]).reduce((acc, m) => {
      return acc + PERMISSION_ACTIONS.filter(a => role.permissions.includes(`${m}.${a.key}`)).length;
    }, 0);
    return { label: g.label, color: g.color, count };
  }).filter(g => g.count > 0);

  const visibleGroups = groupSummaries.slice(0, 4);
  const extraCount = groupSummaries.length - visibleGroups.length;

  return (
    <div className="rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start gap-4 p-5">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${colors.bg} ${colors.text}`}>
          <Icon size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-gray-900">{role.name}</h3>
            {role.is_system && (
              <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">System</span>
            )}
          </div>
          {role.description && <p className="mt-0.5 text-xs text-gray-500">{role.description}</p>}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {visibleGroups.map(g => {
              const cls = GROUP_COLOR_CLASSES[g.color];
              return (
                <span key={g.label} className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${cls.badge}`}>
                  {g.label}: {g.count}
                </span>
              );
            })}
            {extraCount > 0 && (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">+{extraCount} more</span>
            )}
            {role.permissions.length === 0 && <span className="text-xs text-gray-400">No permissions</span>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" onClick={onViewUsers}
            className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50">
            <Users size={13} /> Users
          </button>
          {!role.is_system && (
            <>
              <button type="button" onClick={onEdit} title="Edit" className="rounded-lg p-1.5 text-gray-400 hover:bg-blue-50 hover:text-blue-600"><Edit2 size={15} /></button>
              <button type="button" onClick={onDelete} title="Delete" className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={15} /></button>
            </>
          )}
          <button type="button" onClick={() => setExpanded(e => !e)} className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-50">
            {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-5 pb-4 pt-3">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">Assigned Permissions</p>
          {role.permissions.length === 0 ? (
            <span className="text-xs text-gray-400">No permissions assigned</span>
          ) : role.permissions.includes("*") ? (
            <span className="rounded-full bg-purple-100 px-2.5 py-1 text-xs font-medium text-purple-700">Full Access (*)</span>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {role.permissions.map(p => (
                <span key={p} className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">{p}</span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── DeleteConfirmModal ───────────────────────────────────────────────────────────

function DeleteConfirmModal({
  role,
  onConfirm,
  onCancel,
  isPending,
}: {
  role: RoleDefinition;
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-sm rounded-xl bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
        <div className="p-6">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
            <Trash2 size={22} />
          </div>
          <h2 className="text-lg font-semibold text-gray-900">Delete Role</h2>
          <p className="mt-2 text-sm text-gray-600">
            Are you sure you want to delete <strong>{role.name}</strong>? This cannot be undone. Any users assigned to this role will lose their permissions.
          </p>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-gray-100 px-6 py-4">
          <button type="button" onClick={onCancel}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
          <button type="button" disabled={isPending} onClick={onConfirm}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60">
            {isPending && <Loader2 size={14} className="animate-spin" />} Delete Role
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── StatCard ─────────────────────────────────────────────────────────────────────

function StatCard({ label, value, color }: { label: string; value: number; color: "blue" | "purple" | "green" | "amber" }) {
  const colorMap = {
    blue:   "bg-blue-50 border-blue-100 text-blue-700",
    purple: "bg-purple-50 border-purple-100 text-purple-700",
    green:  "bg-green-50 border-green-100 text-green-700",
    amber:  "bg-amber-50 border-amber-100 text-amber-700",
  };
  return (
    <div className={`rounded-xl border p-4 ${colorMap[color]}`}>
      <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{label}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}

// ─── RolesPage ────────────────────────────────────────────────────────────────────

export function RolesPage() {
  const { selectedSocietyId } = useScope();
  const { user } = useAuth();
  const qc = useQueryClient();
  const societyId = selectedSocietyId;

  const [createOpen, setCreateOpen] = useState(false);
  const [editRole, setEditRole] = useState<RoleDefinition | undefined>();
  const [usersRole, setUsersRole] = useState<RoleDefinition | undefined>();
  const [deleteRole, setDeleteRole] = useState<RoleDefinition | undefined>();

  const query = useQuery({
    queryKey: ["roles", societyId],
    queryFn: () => rolesApi.list(societyId),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => rolesApi.remove(id),
    onSuccess: () => {
      toast.success("Role deleted");
      qc.invalidateQueries({ queryKey: ["roles", societyId] });
      setDeleteRole(undefined);
    },
    onError: (err: Error) => toast.error(err.message || "Failed to delete role"),
  });

  const roles = query.data ?? [];
  const canManage = user?.role === "SUPER_ADMIN" || user?.role === "ADMIN" || user?.role === "MANAGER";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Roles & Permissions</h1>
          <p className="mt-1 text-sm text-gray-500">Create custom roles with granular feature access and assign users to them.</p>
        </div>
        {canManage && (
          <button type="button" onClick={() => setCreateOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
            <Plus size={16} /> Create Role
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard label="Total Roles"  value={roles.length}                               color="blue" />
        <StatCard label="System Roles" value={roles.filter(r => r.is_system).length}      color="purple" />
        <StatCard label="Custom Roles" value={roles.filter(r => !r.is_system).length}     color="green" />
        <StatCard label="Avg Perms"    value={roles.length ? Math.round(roles.reduce((s, r) => s + r.permissions.length, 0) / roles.length) : 0} color="amber" />
      </div>

      {/* Error */}
      {query.isError && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>Failed to load roles. Check your connection.</span>
          <button type="button" onClick={() => query.refetch()}
            className="flex items-center gap-1 text-xs font-medium underline">
            <RefreshCw size={12} /> Retry
          </button>
        </div>
      )}

      {/* List */}
      {query.isLoading ? (
        <div className="flex items-center justify-center py-16 text-gray-400"><Loader2 size={24} className="animate-spin" /></div>
      ) : roles.length === 0 && !query.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-dashed border-gray-200 py-16 text-center">
          <Building2 size={36} className="text-gray-300" />
          <p className="font-medium text-gray-500">No roles created yet</p>
          <p className="text-sm text-gray-400">Click "Create Role" to define your first custom role.</p>
          {canManage && (
            <button type="button" onClick={() => setCreateOpen(true)}
              className="mt-2 flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
              <Plus size={15} /> Create First Role
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {roles.map(role => (
            <RoleCard
              key={role.id}
              role={role}
              onEdit={() => setEditRole(role)}
              onDelete={() => setDeleteRole(role)}
              onViewUsers={() => setUsersRole(role)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {(createOpen || editRole) && (
        <RoleFormModal
          role={editRole}
          societyId={societyId}
          onClose={() => { setCreateOpen(false); setEditRole(undefined); }}
          onSaved={() => qc.invalidateQueries({ queryKey: ["roles", societyId] })}
        />
      )}
      {usersRole && (
        <RoleUsersPanel role={usersRole} societyId={societyId} onClose={() => setUsersRole(undefined)} />
      )}
      {deleteRole && (
        <DeleteConfirmModal
          role={deleteRole}
          onConfirm={() => deleteMutation.mutate(deleteRole.id)}
          onCancel={() => setDeleteRole(undefined)}
          isPending={deleteMutation.isPending}
        />
      )}
    </div>
  );
}
