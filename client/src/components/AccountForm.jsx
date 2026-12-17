
import React, { useState } from 'react';
import { request } from '../services/api';

export default function AccountForm({ onSuccess, onClose }) {

  // Account Form State
  const [signup, setSignup] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Handle Account Registration and Login
  async function submit(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    setBusy(true);
    setError('');

    try {
      const data = await request(
        signup ? '/auth/signup' : '/auth/login',
        {
          method: 'POST',
          body: {
            email: form.get('email').trim(),
            password: form.get('password'),
            ...(signup
              ? { name: form.get('name').trim() }
              : {})
          }
        }
      );

      await onSuccess(data.user);

    } catch (error) {
      setError(error.message);

    } finally {
      setBusy(false);
    }
  }

  return (
    <section
      className="account-panel"
      aria-labelledby="account-heading"
    >

      {/* Return to Wardrobe */}
      <button
        type="button"
        className="text-button"
        onClick={onClose}
      >
        ← Back to wardrobe
      </button>

      {/* Account Heading */}
      <p className="eyebrow">YOUR OWN SPACE</p>

      <h1 id="account-heading">
        {signup ? 'MAKE IT' : 'WELCOME'}
        <br />
        <em>{signup ? 'YOURS.' : 'BACK.'}</em>
      </h1>

      <p>
        Keep your clothing and outfits in your private account.
      </p>

      {/* Account Form */}
      <form onSubmit={submit}>

        {/* Name Field — Registration Only */}
        {signup && (
          <label>
            Your name
            <input
              name="name"
              required
              maxLength={80}
              autoComplete="name"
            />
          </label>
        )}

        {/* Email Field */}
        <label>
          Email
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
          />
        </label>

        {/* Password Field */}
        <label>
          Password
          <input
            name="password"
            type="password"
            required
            minLength={10}
            maxLength={128}
            autoComplete={
              signup ? 'new-password' : 'current-password'
            }
          />
          <small>At least 10 characters.</small>
        </label>

        {/* Display Authentication Errors */}
        {error && (
          <p role="alert">{error}</p>
        )}

        {/* Submit Account Form */}
        <button disabled={busy}>
          {busy
            ? 'Please wait…'
            : signup
              ? 'Create account'
              : 'Sign in'}
        </button>

      </form>

      {/* Switch Between Registration and Login */}
      <button
        type="button"
        className="text-button"
        disabled={busy}
        onClick={() => {
          setSignup(!signup);
          setError('');
        }}
      >
        {signup
          ? 'Already have an account? Sign in'
          : 'New here? Create an account'}
      </button>

    </section>
  );
}
