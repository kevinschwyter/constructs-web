import type { CollectionConfig } from 'payload'
import { isAdmin, isAdminField, loggedIn } from '../access'
import { enforcePasswordPolicy } from '../hooks/password'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Benutzer', plural: 'Benutzer' },
  admin: { useAsTitle: 'name', group: 'System', defaultColumns: ['name', 'email', 'role'] },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
  },
  // Passwort: mind. 12 Zeichen, nicht trivial (gilt im OS und über die API)
  hooks: { beforeOperation: [enforcePasswordPolicy] },
  access: {
    read: loggedIn,
    create: isAdmin,
    delete: isAdmin,
    update: ({ req, id }) => req.user?.role === 'admin' || req.user?.id === id,
  },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Name' },
    {
      name: 'role',
      type: 'select',
      label: 'Rolle',
      required: true,
      defaultValue: 'editor',
      saveToJWT: true,
      access: { update: isAdminField, create: isAdminField },
      options: [
        { label: 'Admin (alles, inkl. Benutzer und Einstellungen)', value: 'admin' },
        { label: 'Redaktion (Inhalte, Events, Anfragen)', value: 'editor' },
      ],
    },
  ],
}
