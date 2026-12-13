import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const ticket = searchParams.get('ticket');
    const nim    = searchParams.get('nim');

    if (ticket) {
      const [rows] = await pool.execute(
        `SELECT l.id, l.ticket_id, l.judul, l.kategori, l.status, l.created_at,
                m.nama as pelapor_nama
         FROM psikolog.laporan l
         LEFT JOIN psikolog.mahasiswa m ON l.nim = m.nim
         WHERE l.ticket_id = ?`,
        [ticket.toUpperCase()]
      );
      if (rows.length === 0) {
        return NextResponse.json({ success: false, message: 'Ticket ID tidak ditemukan.' }, { status: 404 });
      }
      const laporan = rows[0];

      const [timeline] = await pool.execute(
        'SELECT judul, deskripsi, selesai, aktif FROM psikolog.laporan_timeline WHERE laporan_id = ? ORDER BY urutan ASC',
        [laporan.id]
      );

      const tgl = new Date(laporan.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      return NextResponse.json({
        success: true,
        ticket: {
          ticketNum:   laporan.ticket_id,
          judul:       laporan.judul || laporan.kategori,
          date:        tgl,
          category:    laporan.kategori,
          status:      laporan.status,
          timeline:    timeline.map(t => ({
            title:  t.judul,
            sub:    t.deskripsi,
            done:   !!t.selesai,
            active: !!t.aktif,
          })),
        },
      });
    }

    if (nim) {
      const [rows] = await pool.execute(
        `SELECT ticket_id, judul, kategori, status, created_at
         FROM psikolog.laporan WHERE nim = ? ORDER BY created_at DESC`,
        [nim]
      );
      return NextResponse.json({ success: true, laporan: rows });
    }

    return NextResponse.json({ success: false, message: 'Parameter ticket atau nim diperlukan.' }, { status: 400 });
  } catch (error) {
    console.error('[LAPORAN TRACK GET]', error);
    return NextResponse.json({ success: false, message: 'Terjadi kesalahan server.' }, { status: 500 });
  }
}
