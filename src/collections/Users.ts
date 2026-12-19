import { APIError, type CollectionConfig } from 'payload'
import { isAdmin, isAdminField, loggedIn } from '../access'
import { enforcePasswordPolicy } from '../hooks/password'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Benutzer', plural: 'Benutzer' },
  admin: {
    useAsTitle: 'name',
    group: 'System',
    defaultColumns: ['name', 'email', 'role'],
    description: 'Wer sich im OS anmelden darf. «Redaktion» kann Inhalte, Events und Anfragen bearbeiten, «Admin» zusätzlich Benutzer und Einstellungen.',
    // Redaktion sieht die Benutzerliste nicht; das eigene Konto (Passwort ändern) bleibt über das Profilbild erreichbar
    hidden: ({ user }) => user?.role !== 'admin',
    hideAPIURL: true,
  },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
  },
  hooks: {
    beforeOperation: [
      // Ohne Mail-Server kann kein Reset-Link verschickt werden: ehrlich sagen statt «E-Mail gesendet»
      ({ args, operation }) => {
        if (operation === 'forgotPassword' && !process.env.SMTP_HOST) {
          throw new APIError(
            'Passwort-Mails sind noch nicht eingerichtet. Bitte eine Person mit Admin-Zugang bitten, dir unter «Benutzer» ein neues Passwort zu setzen.',
            503,
            undefined,
            true,
          )
        }
        return args
      },
      // Passwort: mind. 12 Zeichen, nicht trivial (gilt im OS und über die API)
      enforcePasswordPolicy,
    ],
  },
  access: {
    read: loggedIn,
    create: isAdmin,
    delete: isAdmin,
    update: ({ req, id }) => req.user?.role === 'admin' || req.user?.id === id,
  },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Name', admin: { description: 'Vorname reicht. Erscheint in der Begrüssung im OS.' } },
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
