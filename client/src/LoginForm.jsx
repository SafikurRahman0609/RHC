import { useState } from 'react'

export default function LoginForm() {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)

    setSubmitting(true)
    setError('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.get('email'),
          password: form.get('password'),
        }),
      })

      if (response.ok) {
        window.location.reload()
        return
      }

      if (response.status === 401) {
        setError('Email or password is incorrect.')
      } else {
        setError(`Sign-in failed (${response.status}). Please try again.`)
      }
    } catch {
      setError('Could not reach the server. Please try again.')
    }

    setSubmitting(false)
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Sign in</h2>

      <p>
        <label>
          Email{' '}
          <input
            name="email"
            type="email"
            autoComplete="username"
            required
          />
        </label>
      </p>

      <p>
        <label>
          Password{' '}
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
      </p>

      <button type="submit" disabled={submitting}>
        {submitting ? 'Signing in…' : 'Sign in'}
      </button>

      {error && <p role="alert">{error}</p>}
    </form>
  )
}