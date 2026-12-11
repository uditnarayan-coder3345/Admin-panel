import type { Permission, Role } from '../api/types'

const MATRIX: Record<Role, Permission[]> = {
  super_admin: [
    'content:write',
    'content:delete',
    'media:write',
    'users:write',
    'inquiries:write',
    'settings:write',
  ],
  editor: ['content:write', 'content:delete', 'media:write', 'inquiries:write'],
  moderator: ['inquiries:write', 'users:write'],
}

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: 'Super Admin',
  editor: 'Editor',
  moderator: 'Moderator',
}

export const hasPermission = (role: Role | undefined, permission: Permission) =>
  Boolean(role && MATRIX[role].includes(permission))
