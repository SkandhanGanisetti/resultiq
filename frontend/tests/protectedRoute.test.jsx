import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProtectedRoute from '../src/routes/ProtectedRoute.jsx';

const auth = { isAuthenticated: false, user: null };
vi.mock('../src/hooks/useAuth.js', () => ({ useAuth: () => auth }));

function renderAt(roles) {
  render(
    <MemoryRouter initialEntries={['/secret']}>
      <Routes>
        <Route element={<ProtectedRoute roles={roles} />}>
          <Route path="/secret" element={<p>Secret page</p>} />
        </Route>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/unauthorized" element={<p>Not allowed</p>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    auth.isAuthenticated = false;
    auth.user = null;
  });

  it('sends a visitor who is not signed in to the login page', () => {
    renderAt(['admin']);
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('keeps a student out of an admin page', () => {
    auth.isAuthenticated = true;
    auth.user = { role: 'student' };
    renderAt(['admin']);
    expect(screen.getByText('Not allowed')).toBeInTheDocument();
  });

  it('shows the page to the right role', () => {
    auth.isAuthenticated = true;
    auth.user = { role: 'admin' };
    renderAt(['admin']);
    expect(screen.getByText('Secret page')).toBeInTheDocument();
  });
});
