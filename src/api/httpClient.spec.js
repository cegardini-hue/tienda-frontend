import { clearStoredSession, httpClient, refreshAccessToken } from './httpClient';

describe('Renovación de sesión', () => {
  let originalPost;
  let originalAdapter;

  beforeEach(() => {
    originalPost = httpClient.post;
    originalAdapter = httpClient.defaults.adapter;
    clearStoredSession();
  });

  afterEach(() => {
    httpClient.post = originalPost;
    httpClient.defaults.adapter = originalAdapter;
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

  it('renueva el token y reintenta una petición protegida que recibió 401', async () => {
    const requests = [];
    httpClient.defaults.adapter = jasmine.createSpy('adapter').and.callFake((config) => {
      requests.push({
        retry: config._retry,
        authorization: config.headers.Authorization,
      });
      if (!config._retry) {
        return Promise.reject({
          config,
          response: { status: 401, config, data: {}, headers: {}, statusText: 'Unauthorized' },
        });
      }
      return Promise.resolve({
        config,
        data: { ok: true },
        status: 200,
        headers: {},
        statusText: 'OK',
      });
    });
    spyOn(httpClient, 'post').and.returnValue(Promise.resolve({
      data: {
        accessToken: 'jwt-renovado',
        expiresIn: 900,
        user: { nombre: 'Admin de prueba', email: 'admin@example.test', rol: 'ADMIN' },
      },
    }));
    sessionStorage.setItem('accessToken', 'jwt-vencido');

    const response = await httpClient.get('/v1/recurso-protegido');

    expect(response.data.ok).toBeTrue();
    expect(requests.length).toBe(2);
    expect(requests[0].authorization).toBe('Bearer jwt-vencido');
    expect(requests[1].authorization).toBe('Bearer jwt-renovado');
  });

  it('no repite la renovación si el reintento también responde 401', async () => {
    httpClient.defaults.adapter = jasmine.createSpy('adapter').and.callFake((config) => Promise.reject({
      config,
      response: { status: 401, config, data: {}, headers: {}, statusText: 'Unauthorized' },
    }));
    spyOn(httpClient, 'post').and.returnValue(Promise.resolve({
      data: {
        accessToken: 'jwt-renovado',
        expiresIn: 900,
        user: { nombre: 'Admin de prueba', email: 'admin@example.test', rol: 'ADMIN' },
      },
    }));
    sessionStorage.setItem('accessToken', 'jwt-vencido');

    await expectAsync(httpClient.get('/v1/recurso-protegido')).toBeRejected();

    expect(httpClient.defaults.adapter).toHaveBeenCalledTimes(2);
    expect(httpClient.post).toHaveBeenCalledTimes(1);
  });

  it('rechaza la petición protegida si la renovación también falla', async () => {
    httpClient.defaults.adapter = (config) => Promise.reject({
      config,
      response: { status: 401, config, data: {}, headers: {}, statusText: 'Unauthorized' },
    });
    spyOn(httpClient, 'post').and.returnValue(Promise.reject({
      response: { status: 401 },
    }));
    sessionStorage.setItem('accessToken', 'jwt-vencido');
    sessionStorage.setItem('usuarioSesion', JSON.stringify({ rol: 'ADMIN' }));

    await expectAsync(httpClient.get('/v1/recurso-protegido')).toBeRejected();

    expect(httpClient.post).toHaveBeenCalledTimes(1);
    expect(sessionStorage.getItem('accessToken')).toBeNull();
  });

  it('no intenta renovar una solicitud del endpoint de autenticación', async () => {
    httpClient.defaults.adapter = (config) => Promise.reject({
      config,
      response: { status: 401, config, data: {}, headers: {}, statusText: 'Unauthorized' },
    });
    spyOn(httpClient, 'post');

    await expectAsync(httpClient.get('/v1/auth/login')).toBeRejected();

    expect(httpClient.post).not.toHaveBeenCalled();
  });

  it('rechaza respuestas de renovación incompletas', async () => {
    spyOn(httpClient, 'post').and.returnValue(Promise.resolve({ data: {} }));

    await expectAsync(refreshAccessToken()).toBeRejectedWithError(
      'La respuesta de renovación no contiene una sesión válida.'
    );
  });
});
