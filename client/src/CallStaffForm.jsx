import { useState } from 'react'

export default function CallStaffForm({ facilityId, rooms }) {
  const [roomId, setRoomId] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [call, setCall] = useState(null)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    if (!roomId || submitting) return

    setSubmitting(true)
    setError('')

    try {
      const response = await fetch(
        `/api/facilities/${encodeURIComponent(facilityId)}/calls`,
        {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ roomId })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        setError(data.message || `Could not create the call (${response.status}).`)
        return
      }

      setCall(data.call)
    } catch {
      setError('Could not confirm whether the call was saved. You can retry.')
    } finally {
      setSubmitting(false)
    }
  }

  if (call) {
    return (
      <p role="status">
        Call saved for <strong>{call.roomName}</strong>. Status: {call.status}.
      </p>
    )
  }

  if (rooms.length === 0) return null

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Call from room{' '}
        <select
          value={roomId}
          onChange={(event) => setRoomId(event.target.value)}
          disabled={submitting}
          required
        >
          <option value="">Choose a room</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
        </select>
      </label>{' '}

      <button type="submit" disabled={!roomId || submitting}>
        {submitting ? 'Saving call…' : 'Call Staff'}
      </button>

      {error && <p role="alert">{error}</p>}
    </form>
  )
}