import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function POST(request) {
  try {
    const { nim, psikolog_id, slot_id, metode } = await request.json();

    if (!nim || !psikolog_id || !slot_id || !metode) {
      return NextResponse.json({ success: false, message: 'Data booking tidak lengkap.' }, { status: 400 });
    }

    // Cek slot masih tersedia
    const [[slot]] = await pool.execute(
      'SELECT penuh FROM psikolog.jadwal_slot WHERE id = ?', [slot_id]
    );
    if (!slot || slot.penuh) {
      return NextResponse.json({ success: false, message: 'Slot sudah penuh atau tidak tersedia.' }, { status: 409 });
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Insert booking
      await conn.execute(
        'INSERT INTO psikolog.booking (nim, psikolog_id, slot_id, metode, status) VALUES (?,?,?,?,?)',
        [nim, psikolog_id, slot_id, metode, 'konfirmasi']
      );

      // Tandai slot jadi penuh
      await conn.execute('UPDATE psikolog.jadwal_slot SET penuh = true WHERE id = ?', [slot_id]);

      await conn.commit();
      return NextResponse.json({ success: true, message: 'Booking berhasil dikonfirmasi.' });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('[BOOKING POST]', error);
    return NextResponse.json({ success: false, message: 'Gagal menyimpan booking.' }, { status: 500 });
  }
}

// GET /api/booking?nim=xxx → riwayat booking user
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const nim = searchParams.get('nim');
    if (!nim) return NextResponse.json({ success: false, message: 'NIM diperlukan.' }, { status: 400 });

    const [rows] = await pool.execute(
      `SELECT b.id, b.metode, b.status, b.created_at,
              p.nama as psikolog_nama, p.spesialis,
              j.hari, j.tanggal, j.jam
       FROM psikolog.booking b
       JOIN psikolog.psikolog p    ON b.psikolog_id = p.id
       JOIN psikolog.jadwal_slot j ON b.slot_id = j.id
       WHERE b.nim = ? ORDER BY b.created_at DESC`,
      [nim]
    );
    return NextResponse.json({ success: true, booking: rows });
  } catch (error) {
    console.error('[BOOKING GET]', error);
    return NextResponse.json({ success: false, message: 'Gagal mengambil data booking.' }, { status: 500 });
  }
}