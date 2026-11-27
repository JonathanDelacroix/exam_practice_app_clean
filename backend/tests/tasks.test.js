const request = require('supertest');
const jwt = require('jsonwebtoken');

jest.mock('../models/Task', () => ({
  find: jest.fn(),
  create: jest.fn(),
  findOneAndUpdate: jest.fn(),
  findOneAndDelete: jest.fn(),
}));
const Task = require('../models/Task');
const app = require('../app');

const USER_ID = '507f1f77bcf86cd799439011';
const TASK_ID = '507f191e810c19729de860ea';
const token = jwt.sign({ user: { id: USER_ID } }, process.env.JWT_SECRET, { expiresIn: '1h' });
const authHeader = { Authorization: `Bearer ${token}` };

beforeEach(() => jest.resetAllMocks());

describe('authentification des routes /api/tasks', () => {
  it('renvoie 401 sans token', async () => {
    expect((await request(app).get('/api/tasks')).status).toBe(401);
  });

  it('renvoie 401 (et non 418) avec un token invalide', async () => {
    const res = await request(app).get('/api/tasks').set('x-auth-token', 'faux');
    expect(res.status).toBe(401);
  });

  it('refuse un token signé avec un autre secret', async () => {
    const forged = jwt.sign({ user: { id: USER_ID } }, 'secretkey123');
    const res = await request(app).get('/api/tasks').set('Authorization', `Bearer ${forged}`);
    expect(res.status).toBe(401);
  });
});

describe('GET /api/tasks', () => {
  it("ne liste que les tâches de l'utilisateur connecté", async () => {
    Task.find.mockReturnValue({ sort: jest.fn().mockResolvedValue([]) });
    const res = await request(app).get('/api/tasks').set(authHeader);
    expect(res.status).toBe(200);
    expect(Task.find).toHaveBeenCalledWith({ user: USER_ID });
  });
});

describe('POST /api/tasks', () => {
  it('refuse un titre vide (400)', async () => {
    const res = await request(app).post('/api/tasks').set(authHeader).send({ title: '   ' });
    expect(res.status).toBe(400);
    expect(Task.create).not.toHaveBeenCalled();
  });

  it('supprime les balises HTML (XSS stocké)', async () => {
    Task.create.mockImplementation(async (d) => ({ _id: TASK_ID, ...d }));
    const res = await request(app)
      .post('/api/tasks')
      .set(authHeader)
      .send({ title: 'Courses<script>alert("xss")</script>', description: '<img src=x onerror=alert(1)>ok' });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Coursesalert("xss")');
    expect(res.body.description).toBe('ok');
  });
});

describe('PUT /api/tasks/:id (IDOR)', () => {
  it('filtre la mise à jour sur le propriétaire', async () => {
    Task.findOneAndUpdate.mockResolvedValue({ _id: TASK_ID, isCompleted: true });
    const res = await request(app).put(`/api/tasks/${TASK_ID}`).set(authHeader).send({ isCompleted: true });
    expect(res.status).toBe(200);
    expect(Task.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: TASK_ID, user: USER_ID },
      { $set: { isCompleted: true } },
      expect.any(Object)
    );
  });

  it("renvoie 404 pour la tâche d'un autre utilisateur", async () => {
    Task.findOneAndUpdate.mockResolvedValue(null);
    const res = await request(app).put(`/api/tasks/${TASK_ID}`).set(authHeader).send({ title: 'pirate' });
    expect(res.status).toBe(404);
  });

  it('renvoie 400 (et non 500) pour un id mal formé', async () => {
    const res = await request(app).put('/api/tasks/abc').set(authHeader).send({ title: 'x' });
    expect(res.status).toBe(400);
  });
});

describe('DELETE /api/tasks/:id (IDOR)', () => {
  it('filtre la suppression sur le propriétaire', async () => {
    Task.findOneAndDelete.mockResolvedValue({ _id: TASK_ID });
    const res = await request(app).delete(`/api/tasks/${TASK_ID}`).set(authHeader);
    expect(res.status).toBe(200);
    expect(Task.findOneAndDelete).toHaveBeenCalledWith({ _id: TASK_ID, user: USER_ID });
  });

  it("renvoie 404 pour la tâche d'un autre utilisateur", async () => {
    Task.findOneAndDelete.mockResolvedValue(null);
    expect((await request(app).delete(`/api/tasks/${TASK_ID}`).set(authHeader)).status).toBe(404);
  });
});
