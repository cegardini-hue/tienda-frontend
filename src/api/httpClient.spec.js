import { clearStoredSession, httpClient, refreshAccessToken } from './httpClient';

describe('Renovación de sesión', () => {
  let originalPost;

  beforeEach(() => {
    originalPost = httpClient.post;
    clearStoredSession();
  });

  afterEach(() => {
    httpClient.post = originalPost;
    clearStoredSession();
  });

  it('guarda el nuevo token y los datos de usuario', async () => {
    const user = { nombre: 'Admin de prueba', email: 'admin@example.test', rol: 'ADMIN' };
    spyOn(httpClient, 'post').and.returnValue(Promise.resolve({
      data: { accessToken: 'jwt-renovado', expiresIn: 900, user },
    }));

    await expectAsync(refreshAccessToken()).toBeResolvedTo('jwt-renovado');

    expect(sessionStorage.getItem('accessToken')).toBe('jwt-renovado');
    expect(JSON.parse(sessionStorage.getItem('usuarioSesion'))).toEqual(user);
    expect(Number(sessionStorage.getItem('expiresAt'))).toBeGreaterThan(Date.now());
  });

  it('limpia la sesión cuando el servidor rechaza la cookie de renovación', async () => {
    sessionStorage.setItem('accessToken', 'token-vencido');
    sessionStorage.setItem('usuarioSesion', JSON.stringify({ rol: 'ADMIN' }));
    spyOn(httpClient, 'post').and.returnValue(Promise.reject({
      response: { status: 401 },
    }));

    await expectAsync(refreshAccessToken()).toBeRejected();

    expect(sessionStorage.getItem('accessToken')).toBeNull();
    expect(sessionStorage.getItem('usuarioSesion')).toBeNull();
  });
});
