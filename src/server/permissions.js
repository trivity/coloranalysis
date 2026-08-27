// Platform admin permission catalog + system role definitions.
// Permissions are stored per-role as a { key: boolean } map in admin_roles.permissions.

export const PERMISSIONS = [
  { key: "view_data", label: "View data" },
  { key: "edit_data", label: "Edit data" },
  { key: "delete_records", label: "Delete records" },
  { key: "export_data", label: "Export information" },
  { key: "manage_billing", label: "Manage billing" },
  { key: "manage_users", label: "Manage users" },
  { key: "access_support", label: "Access support tools" },
  { key: "view_sensitive", label: "View sensitive information" },
  { key: "use_impersonation", label: "Use impersonation" },
  { key: "change_settings", label: "Change system settings" },
];

export const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);

const ALL = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, true]));
const NONE = Object.fromEntries(PERMISSION_KEYS.map((k) => [k, false]));
const grant = (...keys) => ({ ...NONE, ...Object.fromEntries(keys.map((k) => [k, true])) });

// System roles (is_system = true). Seeded on first run; not deletable.
export const SYSTEM_ROLES = [
  { name: "Super Admin", slug: "super_admin", permissions: ALL },
  {
    name: "Admin",
    slug: "admin",
    permissions: grant(
      "view_data", "edit_data", "delete_records", "export_data",
      "manage_users", "access_support", "view_sensitive"
    ),
  },
  {
    name: "Support Agent",
    slug: "support_agent",
    permissions: grant("view_data", "access_support", "use_impersonation"),
  },
  {
    name: "Billing Manager",
    slug: "billing_manager",
    permissions: grant("view_data", "manage_billing", "export_data"),
  },
  {
    name: "Account Manager",
    slug: "account_manager",
    permissions: grant("view_data", "edit_data", "access_support"),
  },
  {
    name: "Developer / Technical Admin",
    slug: "developer",
    permissions: grant("view_data", "edit_data", "change_settings", "export_data"),
  },
  {
    name: "Read-only Analyst",
    slug: "read_only_analyst",
    permissions: grant("view_data", "export_data"),
  },
];

export function hasPermission(role, key) {
  return !!(role && role.permissions && role.permissions[key] === true);
}
