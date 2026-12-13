import nodemailer from 'nodemailer';

/**
 * Membuat transporter Nodemailer.
 *
 * Mode otomatis:
 * - Jika EMAIL_USER & EMAIL_PASS sudah diisi di .env.local → pakai Gmail (produksi)
 * - Jika tidak → buat akun Ethereal sementara (test/development)
 *
 * Ethereal: email tidak benar-benar terkirim ke inbox nyata,
 * tapi bisa dibuka di browser via URL preview yang dikembalikan.
 */
async function createTransporter() {
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS;

  if (user && pass) {
    // === MODE PRODUKSI: Gmail ===
    return nodemailer.createTransport({
      service: 'gmail',
      auth: { user, pass },
    });
  }

  // === MODE TEST: Ethereal Email ===
  // Buat akun test sekali pakai secara otomatis
  const testAccount = await nodemailer.createTestAccount();
  console.log('[MAILER] Mode Ethereal (test). Akun:', testAccount.user);

  return nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: testAccount.user,
      pass: testAccount.pass,
    },
  });
}

/**
 * Kirim email notifikasi laporan ke mahasiswa.
 *
 * @param {object} opts
 * @param {string} opts.to        - Email penerima (mahasiswa)
 * @param {string} opts.nama      - Nama mahasiswa
 * @param {string} opts.ticketId  - Ticket ID laporan (mis. BPD-2026-0001)
 * @param {string} opts.kategori  - Kategori laporan
 * @returns {Promise<{success: boolean, previewUrl?: string, error?: string}>}
 */
export async function sendLaporanNotification({ to, nama, ticketId, kategori }) {
  try {
    const transporter = await createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER
        ? `"SASC BINUS" <${process.env.EMAIL_USER}>`
        : '"SASC BINUS (Test)" <sasc@binus-peduli.test>',
      to,
      subject: `[SASC] Laporan Anda Telah Diterima — ${ticketId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <div style="background: #1A5FB4; padding: 24px; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 20px;">🛡️ BINUS Peduli — SASC</h1>
            <p style="color: #C5D9F2; margin: 4px 0 0; font-size: 13px;">Student Advisory & Support Center</p>
          </div>

          <div style="background: #F8FAFF; padding: 28px; border: 1px solid #D0E4FF; border-top: none; border-radius: 0 0 8px 8px;">
            <p style="margin: 0 0 16px;">Halo, <strong>${nama}</strong>,</p>
            <p style="margin: 0 0 16px; line-height: 1.6;">
              Laporan Anda telah <strong>berhasil diterima</strong> oleh Tim SASC BINUS.
              Berikut adalah detail laporan Anda:
            </p>

            <div style="background: white; border: 1px solid #D0E4FF; border-radius: 8px; padding: 20px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr>
                  <td style="padding: 8px 0; color: #666; width: 40%;">Ticket ID</td>
                  <td style="padding: 8px 0;">
                    <strong style="font-size: 16px; color: #1A5FB4; letter-spacing: 1px;">${ticketId}</strong>
                  </td>
                </tr>
                <tr style="border-top: 1px solid #EEF4FF;">
                  <td style="padding: 8px 0; color: #666;">Kategori</td>
                  <td style="padding: 8px 0;"><strong>${kategori}</strong></td>
                </tr>
                <tr style="border-top: 1px solid #EEF4FF;">
                  <td style="padding: 8px 0; color: #666;">Status</td>
                  <td style="padding: 8px 0;">
                    <span style="background: #FFF3E0; color: #E65100; padding: 2px 10px; border-radius: 12px; font-size: 12px; font-weight: 600;">
                      Menunggu Verifikasi
                    </span>
                  </td>
                </tr>
                <tr style="border-top: 1px solid #EEF4FF;">
                  <td style="padding: 8px 0; color: #666;">Tanggal</td>
                  <td style="padding: 8px 0;">${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })} WIB</td>
                </tr>
              </table>
            </div>

            <div style="background: #E8F5E9; border: 1px solid #A5D6A7; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
              <strong style="color: #2E7D32;">📌 Simpan Ticket ID Anda</strong>
              <p style="margin: 6px 0 0; font-size: 13px; color: #388E3C; line-height: 1.5;">
                Ticket ID <strong>${ticketId}</strong> digunakan untuk melacak status laporan Anda kapan saja 
                melalui menu <em>"Lacak Tiket"</em> di aplikasi Binus Peduli.
              </p>
            </div>

            <p style="font-size: 13px; color: #666; line-height: 1.6; margin: 0 0 8px;">
              Tim SASC akan memproses laporan Anda dalam <strong>1×24 jam</strong>. 
              Jika butuh bantuan segera, hubungi hotline SASC:
            </p>
            <p style="font-size: 14px; margin: 0 0 24px;">
              📞 <strong>0812-3456-7890</strong> (Senin–Jumat, 08.00–17.00 WIB)
            </p>

            <hr style="border: none; border-top: 1px solid #E0E0E0; margin: 0 0 16px;">
            <p style="font-size: 11px; color: #999; margin: 0; line-height: 1.5;">
              Email ini dikirim secara otomatis oleh sistem Binus Peduli. Mohon tidak membalas email ini.<br>
              © ${new Date().getFullYear()} BINUS University — Student Advisory & Support Center
            </p>
          </div>
        </div>
      `,
    };

    const info = await transporter.sendMail(mailOptions);

    // Untuk Ethereal: kembalikan URL preview agar bisa dibuka di browser
    const previewUrl = nodemailer.getTestMessageUrl(info);

    if (previewUrl) {
      console.log('[MAILER] Email preview (Ethereal):', previewUrl);
    } else {
      console.log('[MAILER] Email terkirim ke:', to, '| Message ID:', info.messageId);
    }

    return { success: true, previewUrl: previewUrl || null };
  } catch (error) {
    console.error('[MAILER] Gagal mengirim email:', error.message);
    return { success: false, error: error.message };
  }
}
