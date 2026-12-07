import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';

const mockUseAuth = vi.fn();

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

const renderWithRouter = ({ initialPath = '/protegida', allowedRoles } = {}) =>
  render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/login" element={<div>Pantalla de Login</div>} />
        <Route path="/admin/home" element={<div>Inicio Administrador</div>} />
        <Route path="/seller/dashboard" element={<div>Panel Vendedor</div>} />
        <Route
          path="/protegida"
          element={
            <ProtectedRoute allowedRoles={allowedRoles}>
              <div>Contenido Protegido</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );

describe('ProtectedRoute', () => {
  beforeEach(() => {
    mockUseAuth.mockReset();
  });

  it('redirige a /login si el usuario no está autenticado', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      currentUser: null,
    });

    renderWithRouter({ allowedRoles: ['admin'] });

    expect(screen.getByText('Pantalla de Login')).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
  });

  it('muestra el contenido si el usuario tiene un rol permitido', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      currentUser: { id: 'admin1', role: 'Administrador' },
    });

    renderWithRouter({ allowedRoles: ['admin'] });

    expect(screen.getByText('Contenido Protegido')).toBeInTheDocument();
  });

  it('redirige al panel de vendedor si un vendedor intenta acceder a una ruta de admin', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      currentUser: { id: 'vend1', role: 'Vendedor' },
    });

    renderWithRouter({ allowedRoles: ['admin'] });

    expect(screen.getByText('Panel Vendedor')).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
  });

  it('redirige al inicio de admin si un admin intenta acceder a una ruta exclusiva de vendedor', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      currentUser: { id: 'admin1', role: 'admin' },
    });

    renderWithRouter({ allowedRoles: ['vendedor'] });

    expect(screen.getByText('Inicio Administrador')).toBeInTheDocument();
    expect(screen.queryByText('Contenido Protegido')).not.toBeInTheDocument();
  });

  it('permite el acceso a cualquier usuario autenticado cuando no se especifican allowedRoles', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      currentUser: { id: 'vend1', role: 'Vendedor' },
    });

    renderWithRouter();

    expect(screen.getByText('Contenido Protegido')).toBeInTheDocument();
  });
});
