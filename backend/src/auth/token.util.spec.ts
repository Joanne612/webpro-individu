import {
  hashPassword,
  signAuthToken,
  verifyAuthToken,
  verifyPassword,
} from './token.util.js';

describe('token.util', () => {
  it('melakukan hashing dan verifikasi password dengan benar', () => {
    const hash = hashPassword('RahasiaTelkom123!');

    expect(verifyPassword('RahasiaTelkom123!', hash)).toBe(true);
    expect(verifyPassword('PasswordSalah', hash)).toBe(false);
  });

  it('menandatangani dan memverifikasi JWT access token dengan benar', () => {
    const token = signAuthToken(
      { id: '1', email: 'joanne@student.telkomuniversity.ac.id' },
      'access',
      300,
    );

    const payload = verifyAuthToken(token, 'access');
    expect(payload?.sub).toBe('1');
    expect(payload?.email).toBe('joanne@student.telkomuniversity.ac.id');
    expect(verifyAuthToken(token, 'refresh')).toBeNull();
  });
});
