import { NextResponse } from 'next/server';
import pool from '@/lib/db';

// GET /api/dashboard?nim=xxx
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const nim = searchParams.get('nim');
    if (!nim) return NextResponse.json({ success: false, message: 'NIM diperlukan.' }, { status: 400 });

    const [[{ total_laporan }]] = await pool.execute(
      'SELECT COUNT(*) as total_laporan FROM psikolog.laporan WHERE nim = ?', [nim]
    );
    const [[{ sedang_diproses }]] = await pool.execute(
      "SELECT COUNT(*) as sedang_diproses FROM psikolog.laporan WHERE nim = ? AND status IN ('accepted', 'proses')", [nim]
    );
    const [[{ selesai }]] = await pool.execute(
      "SELECT COUNT(*) as selesai FROM psikolog.laporan WHERE nim = ? AND status = 'completed'", [nim]
    );
    const [[{ sesi_terapi }]] = await pool.execute(
      "SELECT COUNT(*) as sesi_terapi FROM psikolog.booking WHERE nim = ? AND status = 'konfirmasi'", [nim]
    );

    return NextResponse.json({
      success: true,
      stats: { total_laporan, sedang_diproses, selesai, sesi_terapi },
    });
  } catch (error) {
    console.error('[DASHBOARD GET]', error);
    return NextResponse.json({ success: false, message: 'Gagal mengambil statistik.' }, { status: 500 });
  }
}
