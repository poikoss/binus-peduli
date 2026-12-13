import pg from 'pg';

/*
 * Koneksi ke Postgres (Supabase) lewat transaction pooler (port 6543).
 *
 * Env:
 *   DATABASE_URL   postgresql://postgres.<ref>:<password>@aws-<n>-<region>.pooler.supabase.com:6543/postgres
 *   DATABASE_CA    (opsional) isi sertifikat root Supabase (PEM) untuk verifikasi penuh.
 *                  Tanpa ini koneksi tetap terenkripsi (setara sslmode=require),
 *                  tapi sertifikat server tidak diverifikasi.
 *
 * Catatan transaction pooler: jangan pakai named query (prepared statement),
 * dan pool 1 koneksi per instance serverless.
 */

// COUNT(*) & bigint dikembalikan pg sebagai string; ubah ke number
// (id dan jumlah di aplikasi ini jauh di bawah Number.MAX_SAFE_INTEGER).
pg.types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10)));

const globalForPg = globalThis;

function createPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL belum diatur.');
  }
  const ca = process.env.DATABASE_CA?.replace(/\\n/g, '\n');
  // Opsi ssl di bawah yang berlaku; buang parameter ssl* dari URL agar tidak menimpanya.
  const url = new URL(process.env.DATABASE_URL);
  for (const k of [...url.searchParams.keys()]) if (k.startsWith('ssl')) url.searchParams.delete(k);
  return new pg.Pool({
    connectionString: url.toString(),
    ssl: ca ? { ca, rejectUnauthorized: true } : { rejectUnauthorized: false },
    max: 1,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  });
}

function getPool() {
  if (!globalForPg.__bpPgPool) globalForPg.__bpPgPool = createPool();
  return globalForPg.__bpPgPool;
}

// Ubah placeholder gaya MySQL (?) menjadi gaya Postgres ($1, $2, ...)
function toPg(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
}

async function run(client, sql, params = []) {
  const res = await client.query(toPg(sql), params);
  return [res.rows];
}

const pool = {
  /** Sama seperti mysql2: mengembalikan [rows] */
  execute: (sql, params) => run(getPool(), sql, params),

  /** Koneksi tunggal untuk transaksi */
  async getConnection() {
    const client = await getPool().connect();
    return {
      execute: (sql, params) => run(client, sql, params),
      beginTransaction: () => client.query('BEGIN'),
      commit: () => client.query('COMMIT'),
      rollback: () => client.query('ROLLBACK'),
      release: () => client.release(),
    };
  },
};

export default pool;
