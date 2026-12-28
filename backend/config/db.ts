import mysql from 'mysql2/promise';

declare global {
  var _mysqlPool: mysql.Pool | undefined;
}

export function getPool(): mysql.Pool {
  if (!global._mysqlPool) {
    global._mysqlPool = mysql.createPool({
      host: process.env['DB_HOST'] || 'localhost',
      port: Number(process.env['DB_PORT']) || 3306,
      user: process.env['DB_USER'] || 'root',
      password: process.env['DB_PASSWORD'] ?? '',
      database: process.env['DB_NAME'] || 'finwise_ai',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      dateStrings: true,
      decimalNumbers: false,
    });
  }
  return global._mysqlPool;
}

export const pool = getPool();

export async function verifyDatabaseConnection(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
    console.log(
      `Connected to MySQL database "${process.env['DB_NAME'] || 'finwise_ai'}" at ${process.env['DB_HOST'] || 'localhost'}:${process.env['DB_PORT'] || 3306}`,
    );
  } finally {
    conn.release();
  }
}
