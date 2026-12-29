import { parseCorsOrigins } from './env.config.js';

describe('parseCorsOrigins', () => {
  it('mem-parsing daftar origin yang dipisahkan koma dan menghapus trailing slash', () => {
    const origins = parseCorsOrigins(
      'https://telu-knowledge.vercel.app/, http://localhost:3000 ',
    );

    expect(origins).toEqual([
      'https://telu-knowledge.vercel.app',
      'http://localhost:3000',
    ]);
  });

  it('menolak wildcard * agar CORS tetap ketat', () => {
    const origins = parseCorsOrigins('*, https://telu-knowledge.vercel.app');

    expect(origins).toEqual(['https://telu-knowledge.vercel.app']);
  });
});
