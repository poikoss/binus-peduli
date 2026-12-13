import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET() {
  try {
    const [psikolog] = await pool.execute('SELECT * FROM psikolog.psikolog WHERE aktif = true ORDER BY id ASC');
    const [tags]     = await pool.execute('SELECT * FROM psikolog.psikolog_tag');
    const [slots]    = await pool.execute('SELECT * FROM psikolog.jadwal_slot ORDER BY id ASC');

    const result = psikolog.map(p => {
      const pSlots     = slots.filter(s => s.psikolog_id === p.id);
      const adaKosong  = pSlots.some(s => !s.penuh);
      const totalKosong = pSlots.filter(s => !s.penuh).length;

      let avail, availColor;
      if (!adaKosong) {
        avail      = 'Semua slot penuh';
        availColor = '#C62828';
      } else if (totalKosong <= 2) {
        avail      = `${totalKosong} slot tersisa`;
        availColor = '#B06000';
      } else {
        avail      = `${totalKosong} slot tersedia`;
        availColor = '#2E7D32';
      }

      return {
        id:         p.id,
        nama:       p.nama,
        spesialis:  p.spesialis,
        init:       p.inisial,
        warna:      p.warna_bg,
        warnaText:  p.warna_text,
        avail,
        availColor,
        tags:  tags.filter(t => t.psikolog_id === p.id).map(t => t.tag),
        slots: pSlots.map(s => ({
          id:      s.id,
          hari:    s.hari,
          tanggal: s.tanggal_str,
          jam:     s.jam,
          penuh:   !!s.penuh,
        })),
      };
    });

    return NextResponse.json({ success: true, psikolog: result });
  } catch (error) {
    console.error('[PSIKOLOG GET]', error);
    return NextResponse.json({ success: false, message: 'Gagal mengambil data psikolog.' }, { status: 500 });
  }
}
