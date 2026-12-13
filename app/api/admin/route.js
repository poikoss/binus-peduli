import { NextResponse } from 'next/server';
import pool from '@/lib/db';

// GET /api/admin?admin_key=xxx - Verify admin credentials
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const admin_key = searchParams.get('admin_key');

    if (!admin_key) {
      return NextResponse.json({ success: false, message: 'Admin key diperlukan.' }, { status: 400 });
    }

    const [rows] = await pool.execute(
      'SELECT id, username, nama FROM psikolog.admin WHERE password = ? LIMIT 1',
      [admin_key]
    );

    if (rows.length === 0) {
      return NextResponse.json({ success: false, message: 'Kredensial admin tidak valid.' }, { status: 401 });
    }

    return NextResponse.json({ success: true, admin: rows[0] });
  } catch (error) {
    console.error('[ADMIN AUTH ERROR]', error);
    return NextResponse.json({ success: false, message: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
