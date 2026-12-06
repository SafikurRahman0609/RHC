import { useEffect, useState } from 'react'
import LoginForm from './LoginForm.jsx'
import FacilityPanel from './FacilityPanel.jsx'

export default function App() {
  const [session, setSession] = useState(null)
  const [checkingSession, setCheckingSession] = useState(true)
  const [sessionError, setSessionError] = useState('')
  const [selectedFacilityId, setSelectedFacilityId] = useState('')
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function checkSession() {
      try {
        const response = await fetch('/api/auth/me', {
          credentials: 'same-origin',
          signal: controller.signal,
        })

        if (response.status === 401) {
          return
        }

        if (!response.ok) {
          throw new Error('Session check failed')
        }

        const data = await response.json()

        if (!controller.signal.aborted) {
          setSession(data)
        }
      } catch {
        if (!controller.signal.aborted) {
          setSessionError('Could not check your session. Refresh to try again.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setCheckingSession(false)
        }
      }
    }

    checkSession()
    return () => controller.abort()
  }, [])

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutError('')

    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin',
      })

      if (!response.ok) {
        throw new Error('Logout failed')
      }

      window.location.reload()
    } catch {
      setLogoutError('Could not confirm logout. Try again or refresh.')
      setLoggingOut(false)
    }
  }

  return (
    <main>
      <h1>RHC</h1>

      {checkingSession && <p role="status">Checking your session…</p>}
      {sessionError && <p role="alert">{sessionError}</p>}

      {!checkingSession && !sessionError && !session && (
        <>
          <p>You are signed out.</p>
          <LoginForm />
        </>
      )}

      {session && (
        <>
          <section>
            <h2>Account</h2>
            <p>Name: {session.user.name}</p>
            <p>Email: {session.user.email}</p>

            <button type="button" onClick={handleLogout} disabled={loggingOut}>
              {loggingOut ? 'Signing out…' : 'Sign out'}
            </button>

            {logoutError && <p role="alert">{logoutError}</p>}
          </section>

          <section>
            <h2>Facility access</h2>

            {session.memberships.length === 0 ? (
              <p>You have no active facility memberships.</p>
            ) : (
              <label>
                Facility{' '}
                <select
                  value={selectedFacilityId}
                  onChange={(event) => setSelectedFacilityId(event.target.value)}
                >
                  <option value="">Choose a facility</option>

                  {session.memberships.map(({ id, facility, roles }) => (
                    <option key={id} value={facility.id}>
                      {facility.name} ({roles.join(', ')})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </section>

          {selectedFacilityId && (
            <FacilityPanel
              key={selectedFacilityId}
              facilityId={selectedFacilityId}
            />
          )}
        </>
      )}
    </main>
  )
}