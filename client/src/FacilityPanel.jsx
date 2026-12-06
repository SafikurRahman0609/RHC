import CallStaffForm from './CallStaffForm.jsx'
import { useEffect, useState } from 'react'

export default function FacilityPanel({ facilityId }) {
  const [details, setDetails] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const base = `/api/facilities/${encodeURIComponent(facilityId)}`

    async function getJson(path) {
      const response = await fetch(path, {
        credentials: 'same-origin',
        signal: controller.signal,
      })

      if (response.status === 401) {
        throw new Error('Your session has ended. Refresh the page to sign in.')
      }

      if (response.status === 403 || response.status === 404) {
        throw new Error(
          'This facility is unavailable to your account. Refresh to update your facility list.'
        )
      }

      if (!response.ok) {
        throw new Error(`Could not load facility data (${response.status}).`)
      }

      return response.json()
    }

    async function loadFacility() {
      try {
        const [facilityData, roomData] = await Promise.all([
          getJson(base),
          getJson(`${base}/rooms`),
        ])

        if (!controller.signal.aborted) {
          setDetails({
            facility: facilityData.facility,
            roles: facilityData.membership.roles,
            rooms: roomData.rooms,
          })
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message || 'Could not load the facility.')
        }
      }
    }

    loadFacility()
    return () => controller.abort()
  }, [facilityId, attempt])

  function retry() {
    setError('')
    setAttempt((previous) => previous + 1)
  }

  if (error) {
    return (
      <section>
        <p role="alert">{error}</p>
        <button type="button" onClick={retry}>Try again</button>
      </section>
    )
  }

  if (!details) {
    return <p role="status">Loading facility and rooms…</p>
  }

  const { facility, roles, rooms } = details

  return (
    <section>
      <h2>{facility.name}</h2>
      <p>Time zone: {facility.timeZone}</p>
      <p>Your roles: {roles.join(', ')}</p>

      <h3>Active rooms</h3>
      {rooms.length === 0 ? (
        <p>This facility has no active rooms.</p>
      ) : (
        <ul>
          {rooms.map((room) => (
            <li key={room.id}>{room.name}</li>
          ))}
        </ul>
      )}
      {roles.includes('DOCTOR') && (
  <CallStaffForm facilityId={facilityId} rooms={rooms} />
)}
    </section>
  )
}