import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function POST(request) {
  try {
    const { identifier, password } = await request.json();

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, message: 'NIM/email dan password wajib diisi.' },
        { status: 400 }
      );
    }

    const [rows] = await pool.execute(
      'SELECT nim, nama, email, password FROM psikolog.mahasiswa WHERE nim = ? OR email = ? LIMIT 1',
      [identifier.trim(), identifier.trim().toLowerCase()]
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, message: 'NIM/email tidak ditemukan.' },
        { status: 401 }
      );
    }

    const mahasiswa = rows[0];

    if (mahasiswa.password !== password) {
      return NextResponse.json(
        { success: false, message: 'Password salah.' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        nim:   mahasiswa.nim,
        nama:  mahasiswa.nama,
        email: mahasiswa.email,
      },
    });

  } catch (error) {
    console.error('[LOGIN ERROR]', error);
    return NextResponse.json(
      { success: false, message: 'Terjadi kesalahan server. Coba lagi.' },
      { status: 500 }
    );
  }
}
