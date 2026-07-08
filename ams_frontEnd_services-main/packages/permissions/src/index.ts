const PERMISSION_MODULES = [
  "dashboard",
  "societies",
  "blocks",
  "units",
  "residents",
  "visitors",
  "complaints",
  "maintenance",
  "finance",
  "amenities",
  "staff",
  "assets",
  "communication",
  "notices",
  "meetings",
  "compliance",
  "reports",
  "roles",
  "users",
  "settings",
  "audit-logs"
] as const;

export type PermissionAction = "view" | "create" | "update" | "delete" | "approve" | "manage" | "import" | "export";
export type Permission = `${(typeof PERMISSION_MODULES)[number]}.${PermissionAction}` | "*";

export type RoleDefinition = {
  id: string;
  name: string;
  description: string;
  isSystem?: boolean;
  permissions: Permission[];
};

export const ADMIN_ROLE: RoleDefinition = {
  id: "admin",
  name: "ADMIN",
  description: "Default client showcase role with CRUD, import/export, approval, and management access.",
  isSystem: false,
  permissions: PERMISSION_MODULES.flatMap((module) => [
    `${module}.view`,
    `${module}.create`,
    `${module}.update`,
    `${module}.delete`,
    `${module}.approve`,
    `${module}.manage`,
    `${module}.import`,
    `${module}.export`
  ]) as Permission[]
};

export const SUPER_ADMIN_ROLE: RoleDefinition = {
  id: "super-admin",
  name: "SUPER_ADMIN",
  description: "Unrestricted platform owner role.",
  isSystem: true,
  permissions: ["*"]
};

export function hasPermission(permissions: readonly string[] | undefined, permission: Permission): boolean {
  if (!permissions?.length) return false;
  return permissions.includes("*") || permissions.includes(permission);
}

/* ============================================================
 * SUB-MODULE PERMISSIONS (hierarchical roles — Bug 3)
 * ============================================================
 * A sub-module permission string looks like `${parentModule}.${subKey}.${action}`,
 * e.g. "residents.vehicles.view". `subKey` is derived from the registry's
 * EXTRA_MODULE_ROUTES slug with the parent prefix stripped and remaining `/`
 * replaced by `.` (see apps/web/src/features/registry.ts getSubModules()), e.g.
 * "residents/vehicles" -> "vehicles", "visitors/patrol/fraud" -> "patrol.fraud".
 *
 * BACKWARD-COMPATIBILITY RULE (documented, applied consistently everywhere this
 * is checked — Sidebar.tsx, App.tsx route guards, RolesPage.tsx):
 *   - If a role has NO explicit sub-module entries for a given parent module,
 *     having that module's top-level `view` (or "*") permission grants access to
 *     ALL of that module's sub-pages by default. This means every existing role
 *     in the database keeps working exactly as before with zero migration.
 *   - The moment a role has AT LEAST ONE explicit sub-module entry for that parent
 *     module (e.g. "residents.vehicles.view"), the module switches to "explicit
 *     mode": only sub-pages with their own explicit grant are accessible: the
 *     parent's bare `.view` no longer implies access to ungranted sub-pages.
 * This lets an admin start from "everything visible" (today's behavior) and dial
 * access down only for the specific roles/modules where they actually configure it.
 */

function subModulePrefix(module: string) {
  return `${module}.`;
}

/** True if `permissions` has at least one explicit `${module}.<subKey>.<action>` entry. */
export function hasExplicitSubModulePermissions(permissions: readonly string[] | undefined, module: string): boolean {
  if (!permissions?.length) return false;
  const prefix = subModulePrefix(module);
  return permissions.some((p) => {
    if (!p.startsWith(prefix)) return false;
    const rest = p.slice(prefix.length);
    // A bare top-level permission is "view"/"create"/etc with no further dot — anything
    // with an additional "." is a sub-module entry, e.g. "vehicles.view".
    return rest.includes(".");
  });
}

/**
 * Resolve whether a sub-page is accessible, applying the backward-compatibility
 * rule above. `subKey` is the dotted key from getSubModules(), e.g. "vehicles" or
 * "patrol.fraud". `action` defaults to "view" since most sub-pages only need that.
 */
export function hasSubModulePermission(
  permissions: readonly string[] | undefined,
  module: string,
  subKey: string,
  action: PermissionAction = "view"
): boolean {
  if (!permissions?.length) return false;
  if (permissions.includes("*")) return true;

  const explicitKey = `${module}.${subKey}.${action}`;
  if (permissions.includes(explicitKey)) return true;

  if (hasExplicitSubModulePermissions(permissions, module)) {
    // Explicit mode: no matching sub-key grant means no access, regardless of the
    // parent module's own permission.
    return false;
  }

  // No explicit sub-module config for this module at all — fall back to the
  // parent module's own permission (legacy behavior). `.manage` is treated as
  // implying `.view` here too, matching Sidebar.tsx's existing canView() rule.
  return (
    permissions.includes(`${module}.${action}` as Permission) ||
    (action === "view" && permissions.includes(`${module}.manage` as Permission))
  );
}

export function resolveRolePermissions(role?: string, explicitPermissions?: string[]): Permission[] {
  if (explicitPermissions?.length) return explicitPermissions as Permission[];
  if (role === SUPER_ADMIN_ROLE.name) return SUPER_ADMIN_ROLE.permissions;
  if (role === ADMIN_ROLE.name) return ADMIN_ROLE.permissions;
  return [];
}
