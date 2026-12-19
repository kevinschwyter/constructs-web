import React from 'react'

/** Text über dem Login-Formular. */
export function BeforeLogin() {
  const noMail = !process.env.SMTP_HOST
  return (
    <div className="cx-beforelogin">
      <p>Admin-Bereich der CONSTRUCTS Webseite</p>
      {noMail && <p className="cx-muted cx-small">Passwort vergessen? Eine Person mit Admin-Zugang kann dir unter «Benutzer» ein neues setzen.</p>}
    </div>
  )
}
