import { test, expect } from '@playwright/test';

test.describe('Flujo de autenticación y acceso protegido (E2E)', () => {
  test('redirige a /login al intentar acceder a una ruta protegida sin sesión', async ({ page }) => {
    await page.route('**/auth/captcha', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ enabled: false }),
      })
    );

    await page.goto('/admin/home');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    await expect(page.getByLabel('ID de Usuario')).toBeVisible();
    await expect(page.getByLabel('Contraseña')).toBeVisible();
  });

  test('permite iniciar sesión como administrador y acceder al panel principal', async ({ page }) => {
    // Interceptamos las llamadas al backend para que el test E2E sea determinístico
    // y no dependa de tener el servidor backend levantado.
    await page.route('http://localhost:3000/**', async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.includes('/auth/captcha')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ enabled: false }),
        });
      }

      if (url.includes('/auth/login') && method === 'POST') {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            token: 'fake-jwt-token-e2e',
            user: {
              id: 'admin-e2e',
              idUser: 'admin-e2e',
              fullName: 'Admin Prueba',
              email: 'admin@agrorosario.test',
              role: 'Administrador',
            },
          }),
        });
      }

      if (url.includes('/auth/me')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            id: 'admin-e2e',
            idUser: 'admin-e2e',
            fullName: 'Admin Prueba',
            email: 'admin@agrorosario.test',
            role: 'Administrador',
          }),
        });
      }

      // Respuesta vacía para las consultas de datos del dashboard
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([]),
      });
    });

    await page.goto('/login');

    await page.getByLabel('ID de Usuario').fill('admin-e2e');
    await page.getByLabel('Contraseña').fill('clave-secreta-123');
    await page.getByRole('button', { name: 'Ingresar' }).click();

    await expect(page).toHaveURL(/\/admin\/home$/);
    await expect(page.getByText('Admin Prueba').first()).toBeVisible();
  });
});
