import pg from 'pg';

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

try {
  await client.connect();
  const result = await client.query('SELECT 1');
  console.log(result.rows);
} catch (err) {
  console.error(err);
} finally {
  await client.end();
}
