import pg from 'pg';

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
});

try {
  await client.connect();
  const result = await client.query('SELECT NOW()');
  console.log(result.rows);
} catch (err) {
  console.error(err);
} finally {
  await client.end();
}
