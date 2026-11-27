const request = require('supertest');
const app = require('../app');

describe('configuration HTTP', () => {
  it("n'autorise pas une origine CORS inconnue", async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://evil.example');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it("autorise l'origine du frontend", async () => {
    const res = await request(app).get('/api/health').set('Origin', 'http://localhost:3000');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('pose les en-têtes de sécurité helmet et masque X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('health renvoie 503 quand la base est déconnectée', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(503);
    expect(res.body.db).toBe('down');
  });

  it('renvoie un 404 JSON pour une route inconnue', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.msg).toBeDefined();
  });

  it('renvoie 400 pour un JSON mal formé', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"username":');
    expect(res.status).toBe(400);
  });

  it('protège /metrics quand METRICS_TOKEN est défini', async () => {
    process.env.METRICS_TOKEN = 'jeton-de-test';
    try {
      expect((await request(app).get('/metrics')).status).toBe(404);
      expect((await request(app).get('/metrics').set('Authorization', 'Bearer mauvais')).status).toBe(404);
      const ok = await request(app).get('/metrics').set('Authorization', 'Bearer jeton-de-test');
      expect(ok.status).toBe(200);
    } finally {
      delete process.env.METRICS_TOKEN;
    }
  });

  it('expose les métriques Prometheus', async () => {
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('http_requests_total');
  });
});
