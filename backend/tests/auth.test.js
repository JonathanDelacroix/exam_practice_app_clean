const request = require('supertest');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

jest.mock('../models/User', () => ({ findOne: jest.fn(), create: jest.fn() }));
const User = require('../models/User');
const app = require('../app');

beforeEach(() => jest.resetAllMocks());

describe('POST /api/auth/register', () => {
  it('refuse un formulaire vide (400)', async () => {
    const res = await request(app).post('/api/auth/register').send({});
    expect(res.status).toBe(400);
    expect(User.create).not.toHaveBeenCalled();
  });

  it('refuse un mot de passe trop faible', async () => {
    const res = await request(app).post('/api/auth/register').send({ username: 'alice', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.msg).toMatch(/8 caractères/);
  });

  it("refuse un objet à la place d'une chaîne (injection NoSQL)", async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: { $ne: null }, password: 'motdepasse1' });
    expect(res.status).toBe(400);
  });

  it('renvoie 409 si le nom est déjà pris', async () => {
    User.findOne.mockResolvedValue({ id: 'u1' });
    const res = await request(app).post('/api/auth/register').send({ username: 'alice', password: 'motdepasse1' });
    expect(res.status).toBe(409);
  });

  it('crée le compte, hache le mot de passe et renvoie un token', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockImplementation(async (data) => ({ id: '507f1f77bcf86cd799439011', ...data }));
    const res = await request(app).post('/api/auth/register').send({ username: 'alice', password: 'motdepasse1' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    const saved = User.create.mock.calls[0][0];
    expect(saved.password).not.toBe('motdepasse1');
    expect(await bcrypt.compare('motdepasse1', saved.password)).toBe(true);
  });
});

describe('POST /api/auth/login', () => {
  it('renvoie 400 (et non 500) si les champs sont vides', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });

  it('renvoie 401 avec un message explicite si les identifiants sont faux', async () => {
    User.findOne.mockResolvedValue(null);
    const res = await request(app).post('/api/auth/login').send({ username: 'bob', password: 'mauvais1' });
    expect(res.status).toBe(401);
    expect(res.body.msg).toMatch(/incorrect/);
  });

  it('renvoie un token valide 1 h avec les bons identifiants', async () => {
    const password = await bcrypt.hash('motdepasse1', 4);
    User.findOne.mockResolvedValue({ id: 'u1', password });
    const res = await request(app).post('/api/auth/login').send({ username: 'alice', password: 'motdepasse1' });
    expect(res.status).toBe(200);
    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.user.id).toBe('u1');
    expect(decoded.exp - decoded.iat).toBe(3600);
  });
});
