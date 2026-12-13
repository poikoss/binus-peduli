import { NextResponse } from 'next/server';
import pool from '@/lib/db';

const VALID_STATUSES = ['pending', 'accepted', 'rejected', 'completed'];

// GET /api/admin/laporan - Get all laporan with details
export async function GET() {
  try {
    const [rows] = await pool.execute(
      `SELECT l.id, l.ticket_id, l.nim, l.judul, l.kategori, l.kronologi, l.status, l.created_at,
              m.nama as pelapor_nama, m.email as pelapor_email,
              b.id as booking_id, b.metode as booking_metode,
              p.nama as psikolog_nama,
              j.hari as booking_hari, j.tanggal_str as booking_tanggal, j.jam as booking_jam
       FROM psikolog.laporan l
       LEFT JOIN psikolog.mahasiswa m ON l.nim = m.nim
       LEFT JOIN psikolog.booking b ON l.booking_id = b.id
       LEFT JOIN psikolog.psikolog p ON b.psikolog_id = p.id
       LEFT JOIN psikolog.jadwal_slot j ON b.slot_id = j.id
       ORDER BY l.created_at DESC`
    );
    return NextResponse.json({ success: true, laporan: rows });
  } catch (error) {
    console.error('[ADMIN LAPORAN GET]', error);
    return NextResponse.json({ success: false, message: 'Gagal mengambil data laporan.' }, { status: 500 });
  }
}

// PATCH /api/admin/laporan - Update status laporan
export async function PATCH(request) {
  try {
    const { ticket_id, status, catatan } = await request.json();

    if (!ticket_id || !status) {
      return NextResponse.json({ success: false, message: 'ticket_id dan status diperlukan.' }, { status: 400 });
    }

    if (!VALID_STATUSES.includes(status)) {
      return NextResponse.json({ success: false, message: `Status tidak valid. Pilih: ${VALID_STATUSES.join(', ')}` }, { status: 400 });
    }

    // Get laporan id
    const [[laporan]] = await pool.execute(
      'SELECT id FROM psikolog.laporan WHERE ticket_id = ?', [ticket_id]
    );
    if (!laporan) {
      return NextResponse.json({ success: false, message: 'Laporan tidak ditemukan.' }, { status: 404 });
    }

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Update status
      await conn.execute(
        'UPDATE psikolog.laporan SET status = ?, updated_at = NOW() WHERE ticket_id = ?',
        [status, ticket_id]
      );

      // Update timeline based on status
      const now = new Date();
      const fmt = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

      if (status === 'accepted') {
        // Selesaikan step 2, aktifkan step 3
        await conn.execute(
          'UPDATE psikolog.laporan_timeline SET selesai=true, aktif=false, deskripsi=? WHERE laporan_id=? AND urutan=2',
          [`${fmt(now)} — Tim SASC telah memverifikasi laporan`, laporan.id]
        );
        await conn.execute(
          'UPDATE psikolog.laporan_timeline SET aktif=true, deskripsi=? WHERE laporan_id=? AND urutan=3',
          [`${fmt(now)} — Tim sedang melakukan penanganan kasus`, laporan.id]
        );
      } else if (status === 'completed') {
        // Mark all steps done
        await conn.execute(
          'UPDATE psikolog.laporan_timeline SET selesai=true, aktif=false WHERE laporan_id=?',
          [laporan.id]
        );
        await conn.execute(
          'UPDATE psikolog.laporan_timeline SET deskripsi=? WHERE laporan_id=? AND urutan=4',
          [`${fmt(now)} — Kasus diselesaikan${catatan ? ': ' + catatan : ''}`, laporan.id]
        );
        await conn.execute(
          'UPDATE psikolog.laporan_timeline SET deskripsi=? WHERE laporan_id=? AND urutan=5',
          [`${fmt(now)} — Penanganan selesai & laporan diarsipkan`, laporan.id]
        );
      } else if (status === 'rejected') {
        // Mark step 2 done with rejection note, deactivate rest
        await conn.execute(
          'UPDATE psikolog.laporan_timeline SET selesai=true, aktif=false, deskripsi=? WHERE laporan_id=? AND urutan=2',
          [`${fmt(now)} — Laporan tidak dapat diproses${catatan ? ': ' + catatan : ''}`, laporan.id]
        );
        await conn.execute(
          'UPDATE psikolog.laporan_timeline SET aktif=false, deskripsi=? WHERE laporan_id=? AND urutan=3',
          ['Laporan ditolak', laporan.id]
        );
      }

      await conn.commit();
      return NextResponse.json({ success: true, message: `Status laporan ${ticket_id} diperbarui menjadi ${status}.` });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('[ADMIN LAPORAN PATCH]', error);
    return NextResponse.json({ success: false, message: 'Gagal memperbarui status.' }, { status: 500 });
  }
}
