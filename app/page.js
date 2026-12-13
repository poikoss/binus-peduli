'use client';

import React, { useState, useRef, useCallback } from "react";

export default function BinusPeduliSoftBlue() {
  const [currentPage, setCurrentPage] = useState('login');
  const [activeTab, setActiveTab] = useState('nim');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [reportStep, setReportStep] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [chronology, setChronology] = useState('');
  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [emailPreviewUrl, setEmailPreviewUrl] = useState(null);
  const [trackTicketId, setTrackTicketId] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');
  const [isTracking, setIsTracking] = useState(false);

  // Login states
  const [rememberMe, setRememberMe] = useState(false);

  // Restore session saat refresh
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem('bp_session');
      if (saved) {
        const session = JSON.parse(saved);
        if (session.user && session.expiry > Date.now()) {
          setLoggedUser(session.user);
          setIsLoggedIn(true);
          setCurrentPage('dashboard');
          fetchDashboard(session.user.nim);
          fetchPsikolog();
        } else {
          localStorage.removeItem('bp_session');
        }
      }
    } catch(e) { localStorage.removeItem('bp_session'); }
  }, []);

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword,   setLoginPassword]   = useState('');
  const [loginError,      setLoginError]       = useState('');
  const [isLoggingIn,     setIsLoggingIn]     = useState(false);
  const [loggedUser,      setLoggedUser]       = useState(null);
  const [showProfileMenu, setShowProfileMenu]  = useState(false);
  const [menuOpen,        setMenuOpen]         = useState(false);

  // Kata-kata afirmasi (beranda & menu)
  const affirmations = [
    'Kamu tidak sendirian.',
    'Ceritamu valid.',
    'Ini bukan salahmu.',
    'Kamu berhak merasa aman.',
    'Pelan-pelan saja, kami di sini.',
    'Berani bicara adalah awal untuk pulih.',
  ];
  const [affIdx, setAffIdx] = useState(0);
  React.useEffect(() => {
    const t = setInterval(() => setAffIdx(i => (i + 1) % affirmations.length), 3800);
    return () => clearInterval(t);
  }, [affirmations.length]);

  // Tutup menu hamburger dengan tombol Esc
  React.useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);
  // Dashboard stats
  const [dashStats, setDashStats] = useState({ total_laporan:0, sedang_diproses:0, selesai:0, sesi_terapi:0 });
  const [riwayatLaporan, setRiwayatLaporan] = useState([]);

  // Psikolog dari DB
  const [psikologDB, setPsikologDB] = useState([]);

  // Booking states
  const [selectedPsikolog, setSelectedPsikolog] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [bookingStep, setBookingStep] = useState(1); // 1=pilih psikolog, 2=pilih jadwal, 3=konfirmasi, 4=sukses
  const [bookingMetode, setBookingMetode] = useState('Offline');

  const fileInputRef = useRef(null);

  const categories = [
    { id: 'verbal', name: 'Pelecehan Verbal', icon: '', desc: 'Kata-kata tidak pantas, ancaman, atau komentar merendahkan' },
    { id: 'physical', name: 'Pelecehan Fisik', icon: '', desc: 'Sentuhan tidak nyaman, kekerasan fisik, atau tindakan tidak senonoh' },
    { id: 'sexual', name: 'Kekerasan Seksual', icon: '', desc: 'Pemaksaan, rayuan, atau tindakan seksual tanpa persetujuan' },
    { id: 'bullying', name: 'Bullying / Perundungan', icon: '', desc: 'Perlakuan kasar, intimidasi, atau pengucilan secara terus-menerus' },
    { id: 'cyber', name: 'Cyber Harassment', icon: '', desc: 'Pelecehan melalui media sosial, pesan, atau platform digital' },
    { id: 'discrimination', name: 'Diskriminasi', icon: '', desc: 'Perlakuan tidak adil berdasarkan gender, ras, agama, atau latar belakang' },
    { id: 'stalking', name: 'Stalking', icon: '', desc: 'Menguntit, memata-matai, atau mengikuti secara tidak wajar' },
    { id: 'other', name: 'Lainnya', icon: '', desc: 'Jenis pelanggaran lain yang tidak tercantum' }
  ];

  const psikologList = psikologDB.length > 0 ? psikologDB : [
    { id: 1, nama: 'dr. Ayu Safira, M.Psi', spesialis: 'Trauma & Kekerasan Seksual', tags: ['Trauma', 'PTSD', 'Kekerasan Seksual'], init: 'AS', warna: '#F5F5F7', warnaText: '#1D1D1F', avail: 'Tersedia hari ini', availColor: '#2E7D32' },
    { id: 2, nama: 'Rizky Wibowo, M.Psi', spesialis: 'Anxiety & Bullying', tags: ['Anxiety', 'Bullying', 'CBT'], init: 'RW', warna: '#F5F5F7', warnaText: '#1D1D1F', avail: 'Tersedia besok', availColor: '#2E7D32' },
    { id: 3, nama: 'Nadia Putri, Psi', spesialis: 'Pemulihan & Self-Esteem', tags: ['Pemulihan', 'Self-Esteem', 'ACT'], init: 'NP', warna: '#F5F5F7', warnaText: '#1D1D1F', avail: 'Tersedia Rabu', availColor: '#B06000' },
    { id: 4, nama: 'dr. M. Hasan, Sp.KJ', spesialis: 'Psikiater — Krisis Akut', tags: ['Psikiater', 'Krisis', 'Neurotik'], init: 'MH', warna: '#F5F5F7', warnaText: '#1D1D1F', avail: 'Penuh minggu ini', availColor: '#C62828' },
  ];

  const jadwalSlots = [
    { id: 1, hari: 'Senin', tanggal: '7 Apr', jam: '09:00', penuh: false },
    { id: 2, hari: 'Senin', tanggal: '7 Apr', jam: '11:00', penuh: false },
    { id: 3, hari: 'Senin', tanggal: '7 Apr', jam: '13:00', penuh: true },
    { id: 4, hari: 'Senin', tanggal: '7 Apr', jam: '15:00', penuh: false },
    { id: 5, hari: 'Selasa', tanggal: '8 Apr', jam: '09:00', penuh: false },
    { id: 6, hari: 'Selasa', tanggal: '8 Apr', jam: '14:00', penuh: false },
    { id: 7, hari: 'Rabu', tanggal: '9 Apr', jam: '10:00', penuh: true },
    { id: 8, hari: 'Kamis', tanggal: '10 Apr', jam: '13:00', penuh: false },
  ];

  const sampleTickets = {
    'BPD-2025-001': {
      ticketNum: 'BPD-2025-001', date: '12 Maret 2025', category: 'Pelecehan Verbal', status: 'proses',
      timeline: [
        { title: 'Laporan diterima', sub: '12 Mar 2025, 14:32 — Laporan masuk ke database SASC', done: true },
        { title: 'Verifikasi awal', sub: '13 Mar 2025 — Tim SASC memverifikasi kelengkapan laporan', done: true },
        { title: 'Investigasi berjalan', sub: 'Saat ini — Tim sedang melakukan penanganan kasus', done: false, active: true },
        { title: 'Keputusan & tindak lanjut', sub: 'Menunggu hasil investigasi', done: false, active: false },
        { title: 'Kasus selesai', sub: 'Penanganan selesai & laporan diarsipkan', done: false, active: false }
      ]
    },
    'BPD-2025-002': {
      ticketNum: 'BPD-2025-002', date: '5 Februari 2025', category: 'Bullying Verbal', status: 'selesai',
      timeline: [
        { title: 'Laporan diterima', sub: '5 Feb 2025, 10:15 — Laporan masuk ke database SASC', done: true },
        { title: 'Verifikasi awal', sub: '6 Feb 2025 — Tim SASC memverifikasi kelengkapan laporan', done: true },
        { title: 'Investigasi berjalan', sub: '7-20 Feb 2025 — Tim melakukan penanganan kasus', done: true },
        { title: 'Keputusan & tindak lanjut', sub: '21 Feb 2025 — Kasus diselesaikan dengan mediasi', done: true },
        { title: 'Kasus selesai', sub: '25 Feb 2025 — Penanganan selesai & laporan diarsipkan', done: true }
      ]
    }
  };

  const goPage = (page) => {
    setCurrentPage(page);
    if (page !== 'lapor') { setReportStep(1); setSelectedCategory(''); setChronology(''); setEvidenceFiles([]); setSubmittedTicket(null); setEmailPreviewUrl(null); }
    if (page !== 'track' && page !== 'login') { setTrackResult(null); setTrackError(''); setTrackTicketId(''); }
    if (page !== 'booking') { setBookingStep(1); setSelectedPsikolog(null); setSelectedSlot(null); }
  };

  const doLogin = async () => {
    if (!loginIdentifier.trim() || !loginPassword.trim()) { setLoginError('NIM/email dan password wajib diisi.'); return; }
    setIsLoggingIn(true); setLoginError('');
    try {
      const res  = await fetch('/api/login', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ identifier: loginIdentifier, password: loginPassword }) });
      const data = await res.json();
      if (data.success) {
        setLoggedUser(data.user);
        setIsLoggedIn(true);
        setCurrentPage('dashboard');
        setLoginIdentifier(''); setLoginPassword('');
        fetchDashboard(data.user.nim);
        fetchPsikolog();
        // Simpan session jika "Ingat saya" dicentang
        if (rememberMe) {
          const expiry = Date.now() + (7 * 24 * 60 * 60 * 1000); // 7 hari
          localStorage.setItem('bp_session', JSON.stringify({ user: data.user, expiry }));
        } else {
          // Session hanya sampai browser ditutup (simpan tapi expiry 8 jam)
          const expiry = Date.now() + (8 * 60 * 60 * 1000);
          localStorage.setItem('bp_session', JSON.stringify({ user: data.user, expiry }));
        }
      } else { setLoginError(data.message || 'Login gagal.'); }
    } catch { setLoginError('Tidak dapat terhubung ke server. Pastikan XAMPP menyala.'); }
    finally { setIsLoggingIn(false); }
  };

  const doLogout = () => {
    setIsLoggedIn(false); setLoggedUser(null); setCurrentPage('login'); setActiveTab('nim');
    setTrackResult(null); setTrackTicketId(''); setTrackError(''); setLoginError('');
    setDashStats({ total_laporan:0, sedang_diproses:0, selesai:0, sesi_terapi:0 });
    setRiwayatLaporan([]); setPsikologDB([]);
    localStorage.removeItem('bp_session');
  };

  const fetchDashboard = async (nim) => {
    try {
      const [s, r] = await Promise.all([
        fetch(`/api/dashboard?nim=${nim}`).then(r=>r.json()),
        fetch(`/api/laporan?nim=${nim}`).then(r=>r.json()),
      ]);
      if (s.success) setDashStats(s.stats);
      if (r.success) setRiwayatLaporan(r.laporan);
    } catch(e) { console.error('fetchDashboard', e); }
  };

  const fetchPsikolog = async () => {
    try {
      const res = await fetch('/api/psikolog').then(r=>r.json());
      if (res.success) setPsikologDB(res.psikolog);
    } catch(e) { console.error('fetchPsikolog', e); }
  };

  const togglePassword = () => {
    const input = document.getElementById('lpwd');
    if (input) input.type = input.type === 'password' ? 'text' : 'password';
  };

  const handleTrackTicket = async () => {
    if (!trackTicketId.trim()) { setTrackError('Masukkan Ticket ID terlebih dahulu'); setTrackResult(null); return; }
    setIsTracking(true); setTrackError('');
    try {
      const res  = await fetch(`/api/laporan/track?ticket=${encodeURIComponent(trackTicketId.trim())}`);
      const data = await res.json();
      if (data.success) {
        setTrackResult(data.ticket);
        setTrackError('');
        setCurrentPage('track-result');
      } else { setTrackResult(null); setTrackError(data.message || 'Ticket ID tidak ditemukan.'); }
    } catch { setTrackError('Tidak dapat terhubung ke server.'); }
    finally { setIsTracking(false); }
  };

  const st = (tab) => { setActiveTab(tab); if (tab === 'ticket') { setTrackResult(null); setTrackError(''); setTrackTicketId(''); } };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const newFiles = files.map(file => ({ file, preview: file.type.startsWith('image/') ? URL.createObjectURL(file) : null, name: file.name, size: (file.size / 1024).toFixed(1), type: file.type }));
    setEvidenceFiles([...evidenceFiles, ...newFiles]);
  };

  const removeFile = (index) => {
    const newFiles = [...evidenceFiles];
    if (newFiles[index].preview) URL.revokeObjectURL(newFiles[index].preview);
    newFiles.splice(index, 1);
    setEvidenceFiles(newFiles);
  };

  const submitReport = async () => {
    setIsSubmitting(true);
    try {
      const kategoriName = getCategoryName(selectedCategory);
      const res  = await fetch('/api/laporan', { method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          nim: loggedUser?.nim,
          judul: `Laporan ${kategoriName}`,
          kategori: kategoriName,
          kronologi: chronology || 'Tidak ada kronologi yang diberikan.'
        }) });
      const data = await res.json();
      if (data.success) {
        setSubmittedTicket(data.ticketId);
        setEmailPreviewUrl(data.emailPreviewUrl || null);
        setReportStep(5);
        if (loggedUser) fetchDashboard(loggedUser.nim);
      } else { alert('Gagal submit: ' + data.message); }
    } catch { alert('Tidak dapat terhubung ke server.'); }
    finally { setIsSubmitting(false); }
  };

  const nextStep = () => {
    if (reportStep === 1) setReportStep(2);
    else if (reportStep === 2 && selectedCategory) setReportStep(3);
    else if (reportStep === 3) setReportStep(4);
    else if (reportStep === 4) setReportStep(5);
  };

  const prevStep = () => { if (reportStep > 1) setReportStep(reportStep - 1); };
  const getCategoryName = (id) => { const cat = categories.find(c => c.id === id); return cat ? cat.name : id; };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'accepted':  return <span className="ri-badge badge-proses">Sedang Diproses</span>;
      case 'completed': return <span className="ri-badge badge-selesai">Selesai</span>;
      case 'rejected':  return <span className="ri-badge badge-rejected" style={{background:'#FFEBEE',color:'#C62828',border:'1px solid #FFCDD2'}}>Ditolak</span>;
      case 'proses':    return <span className="ri-badge badge-proses">Sedang Diproses</span>;
      case 'selesai':   return <span className="ri-badge badge-selesai">Selesai</span>;
      case 'menunggu':  return <span className="ri-badge badge-pending">Menunggu</span>;
      default:          return <span className="ri-badge badge-pending">Menunggu</span>;
    }
  };

  const TrackTicketComponent = () => (
    <>
      <div className="track-input-row" style={{ marginBottom: 20 }}>
        <div className="finp-wrap" style={{ flex: 1 }}>
          <span className="finp-ico">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 12v6a2 2 0 01-2 2H6a2 2 0 01-2-2V6a2 2 0 012-2h6"/>
              <polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </span>
          <input className="finp" style={{ height: '48px' }} type="text" placeholder="BPD-2025-XXXXXX"
            value={trackTicketId} onChange={(e) => setTrackTicketId(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleTrackTicket()} />
        </div>
        <button className="track-find-btn" onClick={handleTrackTicket} disabled={isTracking}>
          {isTracking ? 'Memeriksa...' : 'Cari'}
        </button>
      </div>
      {trackError && (
        <div style={{ background: '#FFEBEE', border: '1px solid #FFCDD2', borderRadius: '12px', padding: '16px', color: '#C62828', fontSize: '13px', marginBottom: 16 }}>
          <strong>{trackError}</strong><br/>
          <span style={{ fontSize: 12 }}>Contoh: BPD-2025-001 atau BPD-2025-002</span>
        </div>
      )}
      {trackResult && (
        <div className="track-result">
          <div className="tr-header">
            <div>
              <div className="tr-ticket-num">{trackResult.ticketNum}</div>
              <div className="tr-date">Dilaporkan: {trackResult.date} · {trackResult.category}</div>
            </div>
            {getStatusBadge(trackResult.status)}
          </div>
          <div className="tr-timeline">
            {trackResult.timeline.map((item, idx) => (
              <div className="tl-item" key={idx}>
                <div className={`tl-dot ${item.done ? 'done' : ''} ${item.active ? 'active' : ''}`}>
                  {item.done && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                  {!item.done && item.active && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="3"/></svg>}
                  {!item.done && !item.active && <svg viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><circle cx="12" cy="12" r="3"/></svg>}
                </div>
                <div>
                  <div className="tl-title" style={{ color: item.done || item.active ? 'var(--txt)' : 'var(--txt3)' }}>{item.title}</div>
                  <div className="tl-sub">{item.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );

  return (
    <>

      {/* ===== MENU DRAWER (hamburger) ===== */}
      <div className={`drawer-overlay ${menuOpen ? 'open' : ''}`} onClick={() => setMenuOpen(false)} aria-hidden="true"/>
      <aside className={`drawer ${menuOpen ? 'open' : ''}`} aria-label="Menu" aria-hidden={!menuOpen}>
        <div className="drawer-head">
          <div className="nav-title">Binus <span>Peduli</span></div>
          <button className="nav-burger" onClick={() => setMenuOpen(false)} aria-label="Tutup menu"><i className="ri-close-line"></i></button>
        </div>
        {isLoggedIn && loggedUser && (
          <div className="drawer-user">
            <div className="avatar" style={{ cursor:'default' }}>{loggedUser.nama.split(" ").slice(0,2).map(n=>n[0]).join("").toUpperCase()}</div>
            <div><div className="drawer-user-name">Hai, {loggedUser.nama.split(" ")[0]}</div><div className="drawer-user-sub">NIM {loggedUser.nim}</div></div>
          </div>
        )}
        <div className="drawer-label">Menu</div>
        <nav className="drawer-nav">
          {(isLoggedIn ? [
            { key:'dashboard', icon:'ri-home-5-line',      label:'Dashboard', go:() => goPage('dashboard') },
            { key:'lapor',     icon:'ri-quill-pen-line',   label:'Buat Laporan', go:() => goPage('lapor') },
            { key:'track',     icon:'ri-search-eye-line',  label:'Lacak Tiket', go:() => goPage('track') },
            { key:'booking',   icon:'ri-heart-3-line',     label:'Konsultasi Psikolog', go:() => goPage('booking') },
          ] : [
            { key:'login',  icon:'ri-home-5-line',     label:'Beranda', go:() => { goPage('login'); st('nim'); } },
            { key:'ticket', icon:'ri-search-eye-line', label:'Lacak Tiket', go:() => { goPage('login'); st('ticket'); } },
          ]).map(item => (
            <button key={item.key}
              className={`drawer-link ${(isLoggedIn ? currentPage === item.key : (item.key === 'ticket' ? activeTab === 'ticket' : activeTab === 'nim')) ? 'act' : ''}`}
              onClick={() => { item.go(); setMenuOpen(false); window.scrollTo({ top: 0 }); }}>
              <span className="drawer-ico"><i className={item.icon}></i></span>
              <span className="drawer-title">{item.label}</span>
              <i className="ri-arrow-right-up-line drawer-arrow"></i>
            </button>
          ))}
        </nav>
        <div className="drawer-foot">
          {isLoggedIn ? (
            <button className="drawer-logout" onClick={() => { doLogout(); setMenuOpen(false); }}><i className="ri-logout-box-r-line"></i>Keluar</button>
          ) : (
            <button className="btn-main" style={{ margin:0 }} onClick={() => { goPage('login'); st('nim'); setMenuOpen(false); setTimeout(()=>document.querySelector('.tc.on input')?.focus(), 300); }}>Masuk</button>
          )}
          <a className="drawer-help" href="tel:089128391623"><i className="ri-phone-line"></i>Darurat? Hotline SASC 0891-2839-1623</a>
        </div>
      </aside>

      {/* ===== NAV ===== */}
      <div className="nav">
        <button className="nav-burger" onClick={() => setMenuOpen(true)} aria-label="Buka menu" aria-expanded={menuOpen}>
          <i className="ri-menu-2-line"></i>
        </button>
        <div className="nav-brand" onClick={() => isLoggedIn ? goPage('dashboard') : goPage('login')}>
          <div className="nav-title">Binus <span>Peduli</span></div>
        </div>
        <div className="nav-links">
          {isLoggedIn ? (
            <>
              <button className={`nav-link ${currentPage === 'dashboard' ? 'act' : ''}`} onClick={() => goPage('dashboard')}>Dashboard</button>
              <button className={`nav-link ${currentPage === 'lapor' ? 'act' : ''}`} onClick={() => goPage('lapor')}>Buat Laporan</button>
              <button className={`nav-link ${currentPage === 'track' ? 'act' : ''}`} onClick={() => goPage('track')}>Lacak Tiket</button>
              <button className={`nav-link ${currentPage === 'booking' ? 'act' : ''}`} onClick={() => goPage('booking')}>Konsultasi</button>
            </>
          ) : (
            <button className={`nav-link ${currentPage === 'login' ? 'act' : ''}`} onClick={() => goPage('login')}>Beranda</button>
          )}
        </div>
        <div className="nav-right">
          {!isLoggedIn ? (
            <>
              <button className="btn-sm btn-fill" onClick={() => { goPage('login'); setActiveTab('nim'); setTimeout(()=>document.querySelector('.tc.on input')?.focus(), 150); }}>Masuk</button>
            </>
          ) : (
            <div style={{ position:'relative' }}>
              <div className="avatar" onClick={() => setShowProfileMenu(v=>!v)} title="Profil">
                {loggedUser ? loggedUser.nama.split(" ").slice(0,2).map(n=>n[0]).join("").toUpperCase() : "DP"}
              </div>
              {showProfileMenu && (
                <>
                  <div onClick={() => setShowProfileMenu(false)} style={{ position:'fixed',inset:0,zIndex:99 }}/>
                  <div style={{ position:'absolute',right:0,top:'calc(100% + 8px)',width:220,background:'var(--white)',border:'1px solid var(--border)',borderRadius:14,boxShadow:'0 8px 32px rgba(0,0,0,0.12)',zIndex:100,overflow:'hidden' }}>
                    <div style={{ padding:'14px 16px',borderBottom:'1px solid var(--border)',background:'var(--b1)' }}>
                      <div style={{ fontWeight:800,fontSize:14,color:'var(--txt)',marginBottom:2 }}>{loggedUser?.nama}</div>
                      <div style={{ fontSize:12,color:'var(--txt2)' }}>Student · NIM {loggedUser?.nim}</div>
                    </div>
                    <div style={{ padding:'6px 0' }}>
                      <button onClick={() => { doLogout(); setShowProfileMenu(false); }}
                        style={{ width:'100%',padding:'10px 16px',background:'none',border:'none',textAlign:'left',fontFamily:'inherit',fontSize:13,fontWeight:700,color:'#C62828',cursor:'pointer',display:'flex',alignItems:'center',gap:8 }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="15" height="15"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/></svg>
                        Logout
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ===== LOGIN ===== */}
      <div className={`page ${currentPage === 'login' ? 'show' : ''}`} id="pg-login">
        <section className="hero">
          <p className="hero-eyebrow">Binus Peduli</p>
          <h1 className="hero-title">Ruang aman untuk bicara.</h1>
          <p className="hero-aff" aria-live="polite">
            <span key={affIdx} className="hero-aff-text">{affirmations[affIdx]}</span>
          </p>
          <p className="hero-sub">Laporkan kekerasan secara rahasia, pantau penanganannya, dan dapatkan pendampingan psikolog kampus.</p>
          <div className="hero-ctas">
            <button className="btn-pill" onClick={() => { st('nim'); document.getElementById('masuk')?.scrollIntoView({ behavior:'smooth', block:'center' }); }}>Mulai bicara</button>
            <button className="btn-link" onClick={() => { st('ticket'); document.getElementById('masuk')?.scrollIntoView({ behavior:'smooth', block:'center' }); }}>Lacak tiket <i className="ri-arrow-right-s-line"></i></button>
          </div>
        </section>
        <div className="login-wrap" id="masuk">
          <div className="login-right">
            <div className="lcard">
              <h1>Masuk ke Binus Peduli</h1>
              <div className="lcard-sub">Gunakan akun BINUS Maya untuk membuat laporan atau lacak tiket yang sudah ada.</div>
              <div className="tabs">
                <button className={`tab ${activeTab === 'nim' ? 'on' : ''}`} onClick={() => st('nim')}>Login NIM</button>
                <button className={`tab ${activeTab === 'ticket' ? 'on' : ''}`} onClick={() => st('ticket')}>Lacak Tiket</button>
              </div>
              <div className={`tc ${activeTab === 'nim' ? 'on' : ''}`}>
                <div className="field">
                  <label className="flbl">NIM / Email BINUS</label>
                  <div className="finp-wrap">
                    <span className="finp-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></span>
                    <input className="finp" type="text" placeholder="2602xxxxxx atau nim@binus.ac.id" value={loginIdentifier} onChange={(e)=>{setLoginIdentifier(e.target.value);setLoginError("");}} onKeyDown={(e)=>e.key==="Enter"&&doLogin()} />
                  </div>
                </div>
                <div className="field">
                  <label className="flbl">Password</label>
                  <div className="finp-wrap">
                    <span className="finp-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg></span>
                    <input className="finp" type="password" placeholder="Password BINUS Maya" id="lpwd" value={loginPassword} onChange={(e)=>{setLoginPassword(e.target.value);setLoginError("");}} onKeyDown={(e)=>e.key==="Enter"&&doLogin()} />
                    <button className="eye" onClick={togglePassword}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                    </button>
                  </div>
                </div>
                {loginError && <div style={{background:"#FFEBEE",border:"1px solid #FFCDD2",borderRadius:10,padding:"12px 14px",color:"#C62828",fontSize:13,marginBottom:8}}>{loginError}</div>}
                <button className="btn-main" onClick={doLogin} disabled={isLoggingIn} style={{opacity:isLoggingIn?0.7:1}}>
                  {isLoggingIn ? "Memeriksa..." : "Masuk"}
                </button>
              </div>
              <div className={`tc ${activeTab === 'ticket' ? 'on' : ''}`}>
                <div className="info-box" style={{ marginBottom: 16 }}>
                  <strong>Lacak Tiket Anda</strong><br/>Masukkan Ticket ID yang Anda terima saat membuat laporan.
                </div>
                <TrackTicketComponent />
                <div className="foot-note" style={{ marginTop: 16 }}>Belum punya tiket? <a href="#" onClick={() => st('nim')}>Login</a> untuk membuat laporan baru.</div>
              </div>
              <div className="foot-note">Butuh bantuan? Hubungi <a href="mailto:sasc@binus.ac.id">sasc@binus.ac.id</a> atau <a href="tel:02112345678">(021) 1234-5678</a></div>
            </div>
          </div>
        </div>
        <section className="aff-band" aria-label="Afirmasi">
          <p className="aff-eyebrow">Untukmu, hari ini</p>
          <ul className="aff-list">
            {affirmations.slice(0, 5).map((a, i) => (
              <li key={a} className={i === affIdx % 5 ? 'on' : ''}>{a}</li>
            ))}
          </ul>
          <p className="aff-foot">Apa pun yang kamu alami, kamu layak didengar dan dilindungi.</p>
        </section>
        <section className="features">
          <div className="feature"><h3>Rahasia.</h3><p>Setiap laporan terenkripsi dan hanya dapat dibuka oleh tim SASC.</p></div>
          <div className="feature"><h3>Terpantau.</h3><p>Ticket ID pribadi untuk melihat status penanganan kapan saja.</p></div>
          <div className="feature"><h3>Didampingi.</h3><p>Sesi konsultasi dengan psikolog kampus, gratis untuk pelapor.</p></div>
        </section>
      </div>

      {/* ===== DASHBOARD ===== */}
      {isLoggedIn && (
        <div className={`page ${currentPage === 'dashboard' ? 'show' : ''}`}>
          <div className="dash">
            <div className="dash-header">
              <h2>Selamat datang, {loggedUser ? loggedUser.nama.split(" ")[0] : "Mahasiswa"}!</h2>
              <p>Berikut ringkasan aktivitas laporan Anda di Binus Peduli.</p>
            </div>
            <div className="stats">
              <div className="stat-card"><div className="stat-label"><span className="stat-dot dot-blue"></span>Total Laporan</div><div className="stat-val">{dashStats.total_laporan}</div><div className="stat-sub">Sejak bergabung</div></div>
              <div className="stat-card"><div className="stat-label"><span className="stat-dot dot-amber"></span>Sedang Diproses</div><div className="stat-val">{dashStats.sedang_diproses}</div><div className="stat-sub">Menunggu respon SASC</div></div>
              <div className="stat-card"><div className="stat-label"><span className="stat-dot dot-green"></span>Selesai</div><div className="stat-val">{dashStats.selesai}</div><div className="stat-sub">Kasus ditangani</div></div>
              <div className="stat-card"><div className="stat-label"><span className="stat-dot dot-sky"></span>Sesi Terapi</div><div className="stat-val">{dashStats.sesi_terapi}x</div><div className="stat-sub">Sesi terkonfirmasi</div></div>
            </div>
            <div className="panel-grid">
              <div className="panel">
                <h3>Riwayat Laporan</h3>
                {riwayatLaporan.length === 0 ? (
                  <div style={{ color:'var(--txt3)', fontSize:13, padding:'16px 0', textAlign:'center' }}>Belum ada laporan.</div>
                ) : riwayatLaporan.map((r, i) => (
                  <div className="report-item" key={i}>
                    <div className="ri-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div>
                    <div><div className="ri-cat">{r.kategori}</div><div className="ri-sub">{r.ticket_id} · {new Date(r.created_at).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}</div></div>
                    {(r.status === 'accepted')  && <span className="ri-badge badge-proses">Diproses</span>}
                    {(r.status === 'completed') && <span className="ri-badge badge-selesai">Selesai</span>}
                    {(r.status === 'rejected')  && <span className="ri-badge" style={{background:'#FFEBEE',color:'#C62828',border:'1px solid #FFCDD2',borderRadius:20,fontSize:11,fontWeight:700,padding:'2px 10px'}}>Ditolak</span>}
                    {(r.status === 'pending' || r.status === 'menunggu') && <span className="ri-badge badge-pending">Menunggu</span>}
                    {(r.status === 'proses')    && <span className="ri-badge badge-proses">Diproses</span>}
                    {(r.status === 'selesai')   && <span className="ri-badge badge-selesai">Selesai</span>}
                  </div>
                ))}
              </div>
              <div className="panel">
                <h3>Akses Cepat</h3>
                <div className="quick-btns">
                  {[
                    { label: 'Buat Laporan Baru', sub: 'Laporan terverifikasi dengan NIM', page: 'lapor', icon: <path d="M12 5v14M5 12l7-7 7 7"/> },
                    { label: 'Lacak Status Laporan', sub: 'Gunakan Ticket ID Anda', page: 'track', icon: <><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></> },
                    { label: 'Booking Sesi Konsultasi', sub: 'Psikolog & psikiater kampus', page: 'booking', icon: <><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></> },
                  ].map((q, i) => (
                    <div className="qbtn" key={i} onClick={() => goPage(q.page)}>
                      <div className="qbtn-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">{q.icon}</svg></div>
                      <div><div className="qbtn-title">{q.label}</div><div className="qbtn-sub">{q.sub}</div></div>
                      <div className="qbtn-arrow"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg></div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== TRACK ===== */}
      {isLoggedIn && (
        <div className={`page ${currentPage === 'track' ? 'show' : ''}`}>
          <div className="full-pg" style={{ maxWidth: 680 }}>
            <h2>Lacak Status Laporan</h2>
            <div className="sub">Masukkan Ticket ID yang diterima saat laporan dikirim untuk melihat status terkini.</div>
            <TrackTicketComponent />
            <div className="info-box" style={{ marginTop: 20 }}>
              <strong>Informasi:</strong> Ticket ID dikirim ke email Anda saat laporan berhasil dibuat. Coba: <strong>BPD-2025-001</strong> atau <strong>BPD-2025-002</strong>
            </div>
          </div>
        </div>
      )}

      {/* ===== LAPORAN (full width) ===== */}
      {isLoggedIn && (
        <div className={`page ${currentPage === 'lapor' ? 'show' : ''}`}>
          <div className="full-pg">
            <h2>Buat Laporan Baru</h2>
            <div className="sub">Laporan Anda akan diproses oleh Satgas PPKS BINUS. Setiap laporan diperlakukan dengan kerahasiaan penuh.</div>

            {/* Step bar */}
            <div className="step-bar">
              {['Kategori','Kronologi','Bukti','Review'].map((lbl, i) => (
                <div key={i} className="step" style={{ flex: i < 3 ? '1' : 'unset' }}>
                  <div className={`step-dot ${reportStep > i+1 ? 'done' : reportStep === i+1 ? 'active' : ''}`}>
                    {reportStep > i+1
                      ? <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" width="14" height="14"><polyline points="20 6 9 17 4 12"/></svg>
                      : i+1}
                  </div>
                  <div className={`step-lbl ${reportStep >= i+1 ? 'active' : ''}`}>{lbl}</div>
                  {i < 3 && <div className={`step-line ${reportStep > i+1 ? 'done' : ''}`}></div>}
                </div>
              ))}
            </div>

            {/* Step 1 */}
            {reportStep === 1 && (
              <div className="fcard">
                <h3>Pilih Kategori Laporan</h3>
                <div className="fcard-sub">Pilih jenis pelanggaran yang Anda alami. Informasi ini membantu kami menindaklanjuti dengan tepat.</div>
                <div className="choice-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
                  {categories.map(cat => (
                    <div key={cat.id} className={`choice ${selectedCategory === cat.id ? 'sel' : ''}`} onClick={() => setSelectedCategory(cat.id)}>
                      <div className="choice-title">{cat.name}</div>
                      <div className="choice-desc">{cat.desc}</div>
                    </div>
                  ))}
                </div>
                <div className="warning-box"><strong>Perhatian:</strong> Jika Anda dalam bahaya segera, hubungi hotline SASC di 0891-2839-1623 atau Satpam terdekat.</div>
                <div className="form-nav">
                  <button className="fnav-back" onClick={() => goPage('dashboard')}>Batal</button>
                  <button className="fnav-next" onClick={nextStep} disabled={!selectedCategory} style={{ opacity: !selectedCategory ? 0.5 : 1 }}>Lanjut ke Kronologi</button>
                </div>
              </div>
            )}

            {/* Step 2 */}
            {reportStep === 2 && (
              <div className="fcard">
                <h3>Ceritakan Kronologi Kejadian <strong>(Opsional)</strong></h3>
                <div className="fcard-sub">Jelaskan apa yang terjadi, kapan, dan di mana. Semakin detail semakin membantu proses investigasi.</div>
                <div className="field">
                  <label className="flbl">Kronologi Kejadian</label>
                  <textarea className="finp" rows="8" style={{ padding: '14px', resize: 'vertical', height: 'auto' }}
                    placeholder={"Hari/Tanggal: Senin, 10 Maret 2025\nWaktu: Sekitar pukul 13.30 WIB\nLokasi: Ruang 102, Kampus Anggrek\n\nCeritakan secara kronologis kejadian yang Anda alami..."}
                    value={chronology} onChange={(e) => setChronology(e.target.value)}/>
                </div>
                <div className="info-box"><strong>Tips:</strong> Coba jelaskan dengan urutan waktu yang jelas. Sebutkan siapa saja yang terlibat, apa yang terjadi, dan di mana lokasinya.</div>
                <div className="form-nav">
                  <button className="fnav-back" onClick={prevStep}>Kembali ke Kategori</button>
                  <button className="fnav-next" onClick={nextStep}>Lanjut ke Bukti</button>
                </div>
              </div>
            )}

            {/* Step 3 */}
            {reportStep === 3 && (
              <div className="fcard">
                <h3>Lampirkan Bukti Pendukung <strong>(Opsional)</strong></h3>
                <div className="fcard-sub">Anda dapat melampirkan screenshot, foto, video, atau dokumen pendukung.</div>
                <div className="upload-area" onClick={() => fileInputRef.current?.click()}>
                  <input type="file" ref={fileInputRef} style={{ display: 'none' }} multiple accept="image/*,video/*,.pdf,.doc,.docx" onChange={handleFileUpload}/>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="40" height="40" style={{ margin: '0 auto 12px', color: 'var(--b5)', display: 'block' }}>
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
                  </svg>
                  <div style={{ fontWeight: 500, marginBottom: 4 }}>Klik untuk unggah file</div>
                  <div style={{ fontSize: '12px', color: 'var(--txt3)' }}>JPG, PNG, GIF, MP4, PDF, DOC — Maks 10MB per file</div>
                </div>
                {evidenceFiles.length > 0 && (
                  <div className="file-preview">
                    {evidenceFiles.map((file, idx) => (
                      <div key={idx} className="preview-item">
                        {file.preview && file.type.startsWith('image/') ? <img src={file.preview} alt={file.name}/> :
                          file.preview && file.type.startsWith('video/') ? <video src={file.preview} controls/> :
                          <div className="preview-file">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                            <span>{file.name.substring(0,15)}</span>
                          </div>}
                        <button className="remove-file" onClick={() => removeFile(idx)}>×</button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="info-box" style={{ marginTop: 16 }}><strong>Keamanan:</strong> Semua file dienkripsi dan hanya diakses oleh tim SASC.</div>
                <div className="form-nav">
                  <button className="fnav-back" onClick={prevStep}>Kembali ke Kronologi</button>
                  <button className="fnav-next" onClick={nextStep}>Review Laporan</button>
                </div>
              </div>
            )}

            {/* Step 4 */}
            {reportStep === 4 && (
              <div className="fcard">
                <h3>Review Laporan Anda</h3>
                <div className="fcard-sub">Periksa kembali laporan Anda sebelum mengirimkan ke Satgas PPKS BINUS.</div>
                <div className="summary-row"><div className="summary-label">Kategori:</div><div className="summary-value"><strong>{getCategoryName(selectedCategory)}</strong></div></div>
                <div className="summary-row">
                  <div className="summary-label">Kronologi:</div>
                  <div className="summary-value">{chronology ? <div style={{ whiteSpace:'pre-wrap',maxHeight:'150px',overflow:'auto' }}>{chronology}</div> : <span style={{ color:'var(--txt3)',fontStyle:'italic' }}>Tidak diisi (opsional)</span>}</div>
                </div>
                <div className="summary-row">
                  <div className="summary-label">Bukti:</div>
                  <div className="summary-value">{evidenceFiles.length > 0 ? <span>{evidenceFiles.length} file terlampir</span> : <span style={{ color:'var(--txt3)',fontStyle:'italic' }}>Tidak ada lampiran</span>}</div>
                </div>
                <div className="warning-box"><strong>Sebelum mengirim:</strong> Pastikan informasi yang Anda berikan sesuai dengan fakta.</div>
                <div className="form-nav">
                  <button className="fnav-back" onClick={prevStep}>Kembali ke Bukti</button>
                  <button className="fnav-next" onClick={submitReport} disabled={isSubmitting} style={{ background: isSubmitting ? 'var(--b3)' : 'var(--b5)' }}>
                    {isSubmitting ? 'Mengirim...' : 'Kirim Laporan'}
                  </button>
                </div>
              </div>
            )}

            {/* Step 5 Success */}
            {reportStep === 5 && submittedTicket && (
              <div className="fcard">
                <div className="ticket-success">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="64" height="64"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  <h3 style={{ marginTop: 16 }}>Laporan Berhasil Dikirim!</h3>
                  <p style={{ marginTop: 8, color: 'var(--txt2)' }}>Simpan Ticket ID berikut untuk melacak laporan Anda:</p>
                  <div className="ticket-code">{submittedTicket}</div>
                  <p style={{ fontSize: 13, color: 'var(--txt2)' }}>Tim SASC akan memproses laporan Anda dalam 1x24 jam.</p>

                  {/* Notifikasi email */}
                  {emailPreviewUrl ? (
                    <div className="info-box" style={{ marginTop: 16, textAlign: 'left' }}>
                      <strong>Email Notifikasi Terkirim (Mode Test)</strong><br/>
                      <span style={{ fontSize: 12, color: 'var(--txt2)', lineHeight: 1.6 }}>
                        Email dikirim via Ethereal (simulator). Klik link di bawah untuk melihat isi email:<br/>
                        <a href={emailPreviewUrl} target="_blank" rel="noopener noreferrer"
                           style={{ color: 'var(--b5)', wordBreak: 'break-all', fontSize: 12 }}>
                          {emailPreviewUrl}
                        </a>
                      </span>
                    </div>
                  ) : (
                    <div className="info-box" style={{ marginTop: 16, textAlign: 'left' }}>
                      <strong>Email Notifikasi Terkirim</strong><br/>
                      <span style={{ fontSize: 12, color: 'var(--txt2)' }}>
                        Ticket ID sudah dikirim ke email BINUS Anda.
                      </span>
                    </div>
                  )}

                  <div className="info-box" style={{ marginTop: 12, textAlign: 'left' }}>
                    <strong>Yang perlu Anda ketahui:</strong><br/>• Ticket ID adalah bukti laporan Anda — jangan sampai hilang.<br/>• Anda dapat melacak status kapan saja melalui menu "Lacak Tiket".<br/>• Jika butuh bantuan segera, hubungi hotline SASC di 0812-3456-7890.
                  </div>
                  <div className="form-nav" style={{ marginTop: 24 }}>
                    <button className="fnav-back" onClick={() => goPage('dashboard')}>Kembali ke Dashboard</button>
                    <button className="fnav-next" onClick={() => goPage('track')}>Lacak Laporan Ini</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== BOOKING KONSULTASI ===== */}
      {isLoggedIn && (
        <div className={`page ${currentPage === 'booking' ? 'show' : ''}`}>
          <div className="full-pg">
            <h2>Booking Sesi Konsultasi</h2>
            <div className="sub">Pilih psikolog dan jadwal yang nyaman untuk Anda. Sesi pertama gratis untuk pelapor aktif.</div>

            {bookingStep < 4 && (
              <div className="booking-steps step-bar">
                {['Pilih Psikolog','Metode & Jadwal','Konfirmasi'].map((lbl, i) => (
                  <div key={i} className="step" style={{ flex: i < 2 ? '1' : 'unset' }}>
                    <div className={`step-dot ${bookingStep > i+1 ? 'done' : bookingStep === i+1 ? 'active' : ''}`}>
                      {bookingStep > i+1
                        ? <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" width="14" height="14"><polyline points="20 6 9 17 4 12"/></svg>
                        : i+1}
                    </div>
                    <div className={`step-lbl ${bookingStep >= i+1 ? 'active' : ''}`}>{lbl}</div>
                    {i < 2 && <div className={`step-line ${bookingStep > i+1 ? 'done' : ''}`}></div>}
                  </div>
                ))}
              </div>
            )}

            {bookingStep < 4 && (
              <div className="booking-layout">
                <div>
                  {/* Step 1: Pilih Psikolog */}
                  {bookingStep === 1 && (
                    <div className="fcard">
                      <h3>Pilih Psikolog</h3>
                      <div className="fcard-sub">Pilih berdasarkan spesialisasi yang paling relevan dengan kebutuhan Anda.</div>
                      <div className="psi-grid">
                        {psikologList.map(p => {
                          const full = (p.slots && p.slots.length > 0 && p.slots.every(sl => sl.penuh)) || /penuh/i.test(p.avail || '');
                          const sel  = selectedPsikolog?.id === p.id;
                          return (
                            <div key={p.id}
                              className={`psi-card ${sel ? 'sel' : ''} ${full ? 'disabled' : ''}`}
                              role="button" tabIndex={full ? -1 : 0} aria-pressed={sel}
                              onClick={() => !full && setSelectedPsikolog(p)}
                              onKeyDown={(e) => { if (!full && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); setSelectedPsikolog(p); } }}>
                              <div className="psi-visual">
                                <div className="psi-orn" aria-hidden="true"><span></span><span></span><span></span></div>
                                <div className="psi-mono">{p.init}</div>
                                <div className="psi-visual-cap">{p.spesialis}</div>
                                {full && <span className="psi-flag">Penuh</span>}
                                {sel && <span className="psi-flag psi-flag-sel"><i className="ri-check-line"></i> Terpilih</span>}
                                {!full && <div className="psi-overlay"><span className="psi-quick">{sel ? 'Terpilih' : 'Pilih Psikolog'}</span></div>}
                              </div>
                              <div className="psi-body">
                                <div className="psi-head">
                                  <div className="psi-name">{p.nama}</div>
                                  <div className="psi-price">Gratis</div>
                                </div>
                                <div className="psi-tags">{p.tags.map(t => <span key={t} className="ptag">{t}</span>)}</div>
                                <div className="psi-foot">
                                  <span className="psi-avail"><span className="avail-dot" style={{ background: p.availColor }}></span>{p.avail}</span>
                                  <span className="psi-pick" aria-hidden="true"><i className={sel ? 'ri-check-line' : 'ri-add-line'}></i></span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="info-box"><strong>Info:</strong> Semua psikolog telah mendapatkan pelatihan khusus penanganan kasus kekerasan berbasis gender dari BINUS University.</div>
                      <div className="form-nav">
                        <button className="fnav-back" onClick={() => goPage('dashboard')}>Batal</button>
                        <button className="fnav-next" onClick={() => selectedPsikolog && setBookingStep(2)} disabled={!selectedPsikolog} style={{ opacity: !selectedPsikolog ? 0.5 : 1 }}>Lanjut: Pilih Jadwal</button>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Metode & Jadwal */}
                  {bookingStep === 2 && selectedPsikolog && (
                    <div className="fcard">
                      <h3>Pilih Metode & Jadwal</h3>
                      <div className="fcard-sub">Durasi setiap sesi adalah 50 menit.</div>

                      <label className="flbl" style={{ marginBottom: 10 }}>Metode Sesi</label>
                      <div className="metode-grid">
                        <div className={`metode-btn ${bookingMetode === 'Offline' ? 'sel' : ''}`} onClick={() => setBookingMetode('Offline')}>
                          <div className="metode-title">Tatap Muka</div>
                          <div className="metode-desc">Ruang SASC, Kampus Anggrek Lt. 2</div>
                        </div>
                        <div className={`metode-btn ${bookingMetode === 'Online' ? 'sel' : ''}`} onClick={() => setBookingMetode('Online')}>
                          <div className="metode-title">Online (Video Call)</div>
                          <div className="metode-desc">Link akan dikirim via email BINUS</div>
                        </div>
                      </div>

                      <label className="flbl" style={{ margin: '8px 0 10px' }}>Pilih Slot Waktu</label>
                      <div className="slot-grid">
                        {(selectedPsikolog?.slots || jadwalSlots).map(slot => (
                          <div key={slot.id}
                            className={`slot-btn ${slot.penuh ? 'penuh' : ''} ${selectedSlot?.id === slot.id ? 'sel' : ''}`}
                            onClick={() => !slot.penuh && setSelectedSlot(slot)}>
                            <div className="slot-day">{slot.hari}, {slot.tanggal}</div>
                            <div className="slot-jam">{slot.jam}</div>
                            <div className="slot-status" style={{ color: slot.penuh ? 'var(--txt3)' : 'var(--txt2)' }}>{slot.penuh ? 'Penuh' : 'Tersedia'}</div>
                          </div>
                        ))}
                      </div>
                      <div className="form-nav">
                        <button className="fnav-back" onClick={() => setBookingStep(1)}>Ganti Psikolog</button>
                        <button className="fnav-next" onClick={() => selectedSlot && setBookingStep(3)} disabled={!selectedSlot} style={{ opacity: !selectedSlot ? 0.5 : 1 }}>Lanjut: Konfirmasi</button>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Konfirmasi */}
                  {bookingStep === 3 && selectedPsikolog && selectedSlot && (
                    <div className="fcard">
                      <h3>Konfirmasi Booking</h3>
                      <div className="fcard-sub">Periksa detail sesi sebelum mengkonfirmasi.</div>
                      <div className="konfirm-box">
                        {[
                          ['Psikolog', selectedPsikolog.nama],
                          ['Spesialisasi', selectedPsikolog.spesialis],
                          ['Jadwal', `${selectedSlot.hari}, ${selectedSlot.tanggal} April 2025 · ${selectedSlot.jam}`],
                          ['Durasi', '50 menit'],
                          ['Metode', bookingMetode === 'Offline' ? 'Tatap Muka (Ruang SASC)' : 'Online (Video Call)'],
                        ].map(([lbl, val]) => (
                          <div key={lbl} className="bside-row"><span className="bside-label">{lbl}</span><span className="bside-val">{val}</span></div>
                        ))}
                        <div className="bside-row">
                          <span className="bside-label">Biaya</span>
                          <span className="bside-val">Gratis (pelapor aktif)</span>
                        </div>
                      </div>
                      <div style={{ display:'flex',gap:10,alignItems:'flex-start',padding:'14px 16px',background:'var(--b1)',borderRadius:12,marginBottom:18,color:'var(--txt2)' }}>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18" style={{ flexShrink:0,marginTop:1 }}><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                        <div style={{ fontSize:13,color:'var(--txt2)',lineHeight:1.5 }}>Anda akan mendapat notifikasi konfirmasi melalui email BINUS 24 jam sebelum sesi.</div>
                      </div>
                      <div className="form-nav">
                        <button className="fnav-back" onClick={() => setBookingStep(2)}>Ubah Jadwal</button>
                        <button className="fnav-next" onClick={async () => {
                          try {
                            const res = await fetch('/api/booking', { method:'POST', headers:{'Content-Type':'application/json'},
                              body: JSON.stringify({ nim: loggedUser?.nim, psikolog_id: selectedPsikolog.id, slot_id: selectedSlot.id, metode: bookingMetode }) });
                            const data = await res.json();
                            if (data.success) { setBookingStep(4); if (loggedUser) fetchDashboard(loggedUser.nim); }
                            else { alert('Gagal booking: ' + data.message); }
                          } catch { alert('Tidak dapat terhubung ke server.'); }
                        }}>Konfirmasi Booking </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Sidebar ringkasan */}
                <div className="booking-sidebar">
                  <div className="bside-title">Ringkasan Booking</div>
                  {selectedPsikolog ? (
                    <>
                      <div style={{ display:'flex',gap:10,alignItems:'center',padding:'10px 0',borderBottom:'1px solid var(--b1)',marginBottom:8 }}>
                        <div className="psi-av" style={{ background:selectedPsikolog.warna,color:selectedPsikolog.warnaText,width:38,height:38,fontSize:13 }}>{selectedPsikolog.init}</div>
                        <div><div style={{ fontSize:13,fontWeight:800,color:'var(--txt)' }}>{selectedPsikolog.nama}</div><div style={{ fontSize:11.5,color:'var(--txt2)' }}>{selectedPsikolog.spesialis}</div></div>
                      </div>
                      {[
                        ['Jadwal', selectedSlot ? `${selectedSlot.hari}, ${selectedSlot.tanggal} · ${selectedSlot.jam}` : '—'],
                        ['Metode', bookingMetode === 'Offline' ? 'Tatap Muka' : 'Online'],
                        ['Durasi', '50 menit'],
                        ['Biaya', 'Gratis'],
                      ].map(([lbl, val]) => (
                        <div key={lbl} className="bside-row"><span className="bside-label">{lbl}</span><span className="bside-val">{val}</span></div>
                      ))}
                    </>
                  ) : (
                    <div style={{ fontSize:13,color:'var(--txt3)',textAlign:'center',padding:'20px 0' }}>Belum memilih psikolog</div>
                  )}
                  <div style={{ marginTop:14,padding:'12px',background:'var(--b1)',borderRadius:10,fontSize:12,color:'var(--txt2)',lineHeight:1.6 }}>
                    Konfirmasi otomatis dikirim ke <strong>{loggedUser?.email || "email@binus.ac.id"}</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Step 4: Sukses */}
            {bookingStep === 4 && selectedPsikolog && selectedSlot && (
              <div className="fcard" style={{ maxWidth: 560, margin: '0 auto' }}>
                <div className="booking-success">
                  <div className="success-icon-wrap">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="32" height="32"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <h3 style={{ fontSize:22,fontWeight:800,color:'var(--txt)',marginBottom:8 }}>Booking Dikonfirmasi!</h3>
                  <p style={{ fontSize:14,color:'var(--txt2)',lineHeight:1.6,marginBottom:24 }}>
                    Sesi Anda dengan <strong>{selectedPsikolog.nama}</strong> telah terkonfirmasi.<br/>
                    {selectedSlot.hari}, {selectedSlot.tanggal} April 2025 pukul {selectedSlot.jam} — {bookingMetode === 'Offline' ? 'Ruang SASC' : 'Online'}.
                  </p>
                  <div className="info-box" style={{ textAlign:'left',marginBottom:24 }}>
                    <strong>Yang perlu disiapkan:</strong><br/>
                    • Notifikasi konfirmasi dikirim ke email BINUS Anda<br/>
                    • {bookingMetode === 'Online' ? 'Link video call akan dikirim 1 jam sebelum sesi' : 'Datang ke Ruang SASC, Kampus Anggrek Lt. 2'}<br/>
                    • Sesi dapat dibatalkan maksimal 12 jam sebelumnya
                  </div>
                  <div className="form-nav">
                    <button className="fnav-back" onClick={() => goPage('dashboard')}>Kembali ke Dashboard</button>
                    <button className="fnav-next" onClick={() => { setBookingStep(1); setSelectedPsikolog(null); setSelectedSlot(null); }}>Booking Sesi Lain</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* ===== TRACK RESULT PAGE ===== */}
      {currentPage === 'track-result' && trackResult && (
        <div className="page show">
          <div style={{ maxWidth: 680, margin: '48px auto', padding: '0 24px' }}>
            {/* Back button */}
            <button onClick={() => { setCurrentPage('login'); setTrackResult(null); setTrackTicketId(''); }}
              style={{ display:'flex', alignItems:'center', gap:6, background:'none', border:'none', color:'var(--b5)', fontFamily:'inherit', fontSize:14, fontWeight:600, cursor:'pointer', marginBottom:24, padding:0 }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              Kembali ke Halaman Login
            </button>

            {/* Header */}
            <div style={{ background:'var(--white)', borderRadius:16, border:'1px solid var(--border)', padding:'24px 28px', marginBottom:16 }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:12 }}>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'var(--txt3)', letterSpacing:1, textTransform:'uppercase', marginBottom:4 }}>Nomor Tiket</div>
                  <div style={{ fontSize:24, fontWeight:800, color:'var(--txt)', letterSpacing:1 }}>{trackResult.ticketNum}</div>
                  <div style={{ fontSize:13, color:'var(--txt2)', marginTop:4 }}>Dilaporkan: {trackResult.date} · {trackResult.category}</div>
                </div>
                {getStatusBadge(trackResult.status)}
              </div>
            </div>

            {/* Timeline */}
            <div style={{ background:'var(--white)', borderRadius:16, border:'1px solid var(--border)', padding:'24px 28px' }}>
              <div style={{ fontSize:15, fontWeight:700, color:'var(--txt)', marginBottom:20 }}>Timeline Penanganan</div>
              <div className="tr-timeline">
                {trackResult.timeline.map((item, idx) => (
                  <div className="tl-item" key={idx}>
                    <div className={`tl-dot ${item.done ? 'done' : ''} ${item.active ? 'active' : ''}`}>
                      {item.done && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                      {!item.done && item.active && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="3"/></svg>}
                      {!item.done && !item.active && <svg viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2"><circle cx="12" cy="12" r="3"/></svg>}
                    </div>
                    <div>
                      <div className="tl-title" style={{ color: item.done || item.active ? 'var(--txt)' : 'var(--txt3)' }}>{item.title}</div>
                      <div className="tl-sub">{item.sub}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop:24, padding:'14px 16px', background:'var(--b1)', borderRadius:12, fontSize:13, color:'var(--txt2)', lineHeight:1.6 }}>
                <strong>Catatan:</strong> Untuk keamanan, detail kronologi laporan hanya dapat diakses setelah login menggunakan NIM terdaftar.
                <br/>
                <button onClick={() => { setCurrentPage('login'); setActiveTab('nim'); setTrackResult(null); }}
                  style={{ marginTop:8, background:'none', border:'none', color:'var(--b5)', fontFamily:'inherit', fontSize:13, fontWeight:700, cursor:'pointer', padding:0 }}>
                  Login sekarang ›
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== FOOTER ===== */}
      <footer className="site-footer">
        <div className="sf-inner">
          <p className="sf-note">Jika Anda dalam bahaya, segera hubungi hotline SASC di <a href="tel:089128391623">0891-2839-1623</a> atau satpam kampus terdekat. Semua laporan diperlakukan secara rahasia.</p>
          <div className="sf-grid">
            <div className="sf-col">
              <h4>Layanan</h4>
              <ul>
                {isLoggedIn ? (
                  <>
                    <li><button onClick={() => goPage('lapor')}>Buat Laporan</button></li>
                    <li><button onClick={() => goPage('track')}>Lacak Tiket</button></li>
                    <li><button onClick={() => goPage('booking')}>Konsultasi Psikolog</button></li>
                  </>
                ) : (
                  <>
                    <li><button onClick={() => { goPage('login'); st('nim'); }}>Masuk dengan NIM</button></li>
                    <li><button onClick={() => { goPage('login'); st('ticket'); }}>Lacak Tiket</button></li>
                  </>
                )}
              </ul>
            </div>
            <div className="sf-col">
              <h4>Bantuan</h4>
              <ul>
                <li><a href="mailto:sasc@binus.ac.id">sasc@binus.ac.id</a></li>
                <li><a href="tel:02112345678">(021) 1234-5678</a></li>
                <li><a href="mailto:helpdesk@binus.edu">Helpdesk BINUS Maya</a></li>
              </ul>
            </div>
            <div className="sf-col">
              <h4>Tentang</h4>
              <ul>
                <li><span>Satgas PPKS BINUS</span></li>
                <li><span>Student Advisory &amp; Support Center</span></li>
              </ul>
            </div>
          </div>
          <div className="sf-bottom">
            <span>Copyright © 2025 BINUS University. Hak cipta dilindungi.</span>
            <span>Indonesia</span>
          </div>
        </div>
      </footer>
    </>
  );
}
