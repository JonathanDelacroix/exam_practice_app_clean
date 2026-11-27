import { hasValidToken, setToken, clearToken } from "./auth";

/** Fabrique un faux JWT (seul le payload est lu côté client). */
const fakeJwt = (payload) => `header.${btoa(JSON.stringify(payload))}.signature`;
const now = () => Math.floor(Date.now() / 1000);

afterEach(clearToken);

test("aucun token → non connecté", () => {
  expect(hasValidToken()).toBe(false);
});

test("token valide → connecté", () => {
  setToken(fakeJwt({ exp: now() + 3600 }));
  expect(hasValidToken()).toBe(true);
});

test("token expiré → non connecté", () => {
  setToken(fakeJwt({ exp: now() - 10 }));
  expect(hasValidToken()).toBe(false);
});

test("token illisible → non connecté", () => {
  setToken("nimportequoi");
  expect(hasValidToken()).toBe(false);
});
