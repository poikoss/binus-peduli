import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { sendLaporanNotification } from '@/lib/mailer';

// POST /api/laporan - Create a new laporan
export async function POST(request) {
  try {
    const { nim, judul, kategori, kronologi, booking_id } = await request.json();

    if (!nim || !kategori) {
      return NextResponse.json({ success: false, message: 'Data tidak lengkap. NIM dan kategori wajib diisi.' }, { status: 400 });
    }

    // Kronologi opsional — gunakan fallback jika kosong
    const kronologiFinal = kronologi?.trim() || 'Tidak ada kronologi yang diberikan.';

    // Validate booking ownership if booking_id provided
    if (booking_id) {
      const [[booking]] = await pool.execute(
        'SELECT id FROM booking WHERE id = ? AND nim = ?',
        [booking_id, nim]
      );
      if (!booking) {
        return NextResponse.json({ success: false, message: 'Booking tidak valid atau bukan milik Anda.' }, { status: 403 });
      }
    }

    // Check if user has at least one booking (optional validation)
    const [[{ jumlahBooking }]] = await pool.execute(
      "SELECT COUNT(*) as jumlahBooking FROM booking WHERE nim = ?",
      [nim]
    );

    // Generate ticket ID: BPD-YYYY-XXXX (4 digit, unique)
    const year = new Date().getFullYear();
    const [[{ total }]] = await pool.execute(
      'SELECT COUNT(*) as total FROM laporan WHERE ticket_id LIKE ?',
      [`BPD-${year}-%`]
    );
    const ticketId = `BPD-${year}-${String(total + 1).padStart(4, '0')}`;

    const judulLaporan = judul?.trim() || `Laporan ${kategori}`;

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      // Insert laporan with all required fields
      const [result] = await conn.execute(
        'INSERT INTO laporan (ticket_id, nim, judul, kategori, kronologi, status, booking_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [ticketId, nim, judulLaporan, kategori, kronologiFinal, 'pending', booking_id || null]
      );
      const laporanId = result.insertId;

      // Insert initial timeline
      const now = new Date();
      const fmt = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
      const timeline = [
        { judul: 'Laporan diterima',         deskripsi: `${fmt(now)} — Laporan masuk ke database SASC`,          selesai: 1, aktif: 0, urutan: 1 },
        { judul: 'Verifikasi awal',           deskripsi: 'Tim SASC akan memverifikasi kelengkapan laporan',       selesai: 0, aktif: 1, urutan: 2 },
        { judul: 'Investigasi berjalan',      deskripsi: 'Menunggu verifikasi selesai',                           selesai: 0, aktif: 0, urutan: 3 },
        { judul: 'Keputusan & tindak lanjut', deskripsi: 'Menunggu hasil investigasi',                            selesai: 0, aktif: 0, urutan: 4 },
        { judul: 'Kasus selesai',             deskripsi: 'Penanganan selesai & laporan diarsipkan',               selesai: 0, aktif: 0, urutan: 5 },
      ];
      for (const t of timeline) {
        await conn.execute(
          'INSERT INTO laporan_timeline (laporan_id, judul, deskripsi, selesai, aktif, urutan) VALUES (?,?,?,?,?,?)',
          [laporanId, t.judul, t.deskripsi, t.selesai, t.aktif, t.urutan]
        );
      }

      await conn.commit();

      // Ambil data mahasiswa untuk notifikasi email
      const [[mahasiswa]] = await pool.execute(
        'SELECT nama, email FROM mahasiswa WHERE nim = ?',
        [nim]
      );

      // Kirim email notifikasi (non-blocking — laporan tetap sukses meski email gagal)
      let emailPreviewUrl = null;
      if (mahasiswa?.email) {
        const emailResult = await sendLaporanNotification({
          to: mahasiswa.email,
          nama: mahasiswa.nama,
          ticketId,
          kategori,
        });
        emailPreviewUrl = emailResult.previewUrl || null;
      }

      return NextResponse.json({
        success: true,
        ticketId,
        hasBooking: jumlahBooking > 0,
        // emailPreviewUrl hanya ada saat mode Ethereal (test) — null di produksi
        ...(emailPreviewUrl && { emailPreviewUrl }),
      });
    } catch (e) {
      await conn.rollback();
      throw e;
    } finally {
      conn.release();
    }
  } catch (error) {
    console.error('[LAPORAN POST]', error);
    return NextResponse.json({ success: false, message: 'Gagal menyimpan laporan.' }, { status: 500 });
  }
}

// GET /api/laporan?nim=xxx - Admin: get all laporan (no nim param), or user laporan
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const nim = searchParams.get('nim');
    const isAdmin = searchParams.get('admin') === '1';

    if (isAdmin) {
      // Admin: get all laporan with pelapor info and booking info
      const [rows] = await pool.execute(
        `SELECT l.id, l.ticket_id, l.nim, l.judul, l.kategori, l.kronologi, l.status, l.created_at,
                m.nama as pelapor_nama, m.email as pelapor_email,
                b.id as booking_id, p.nama as psikolog_nama,
                j.hari as booking_hari, j.tanggal as booking_tanggal
         FROM laporan l
         LEFT JOIN mahasiswa m ON l.nim = m.nim
         LEFT JOIN booking b ON l.booking_id = b.id
         LEFT JOIN psikolog p ON b.psikolog_id = p.id
         LEFT JOIN jadwal_slot j ON b.slot_id = j.id
         ORDER BY l.created_at DESC`
      );
      return NextResponse.json({ success: true, laporan: rows });
    }

    if (!nim) {
      return NextResponse.json({ success: false, message: 'Parameter nim diperlukan.' }, { status: 400 });
    }

    const [rows] = await pool.execute(
      `SELECT l.ticket_id, l.judul, l.kategori, l.status, l.created_at,
              b.id as booking_id, p.nama as psikolog_nama
       FROM laporan l
       LEFT JOIN booking b ON l.booking_id = b.id
       LEFT JOIN psikolog p ON b.psikolog_id = p.id
       WHERE l.nim = ? ORDER BY l.created_at DESC`,
      [nim]
    );
    return NextResponse.json({ success: true, laporan: rows });
  } catch (error) {
    console.error('[LAPORAN GET]', error);
    return NextResponse.json({ success: false, message: 'Gagal mengambil data laporan.' }, { status: 500 });
  }
}
