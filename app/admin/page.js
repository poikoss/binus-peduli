'use client';

import { useState, useEffect, useCallback } from 'react';

const STATUS_OPTIONS = [
  { value: 'pending',   label: 'Pending',    color: '#B06000', bg: '#FFF8E1', border: '#FFE082' },
  { value: 'accepted',  label: 'Accepted',   color: '#1565C0', bg: '#E3F2FD', border: '#90CAF9' },
  { value: 'rejected',  label: 'Rejected',   color: '#B71C1C', bg: '#FFEBEE', border: '#FFCDD2' },
  { value: 'completed', label: 'Completed',  color: '#1B5E20', bg: '#E8F5E9', border: '#A5D6A7' },
];

const getStatusStyle = (status) =>
  STATUS_OPTIONS.find(s => s.value === status) || STATUS_OPTIONS[0];

export default function AdminPage() {
  const [isLoggedIn, setIsLoggedIn]     = useState(false);
  const [adminUser, setAdminUser]       = useState(null);
  const [adminKey, setAdminKey]         = useState('');
  const [loginError, setLoginError]     = useState('');
  const [isLoggingIn, setIsLoggingIn]   = useState(false);

  const [laporan, setLaporan]           = useState([]);
  const [isLoading, setIsLoading]       = useState(false);
  const [selectedLaporan, setSelected]  = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery]   = useState('');

  const [updateStatus, setUpdateStatus] = useState('');
  const [updateNote, setUpdateNote]     = useState('');
  const [isUpdating, setIsUpdating]     = useState(false);
  const [updateMsg, setUpdateMsg]       = useState('');

  const fetchLaporan = useCallback(async () => {
    setIsLoading(true);
    try {
      const res  = await fetch('/api/admin/laporan');
      const data = await res.json();
      if (data.success) setLaporan(data.laporan);
    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  }, []);

  const doLogin = async () => {
    if (!adminKey.trim()) { setLoginError('Masukkan password admin.'); return; }
    setIsLoggingIn(true); setLoginError('');
    try {
      const res  = await fetch(`/api/admin?admin_key=${encodeURIComponent(adminKey)}`);
      const data = await res.json();
      if (data.success) {
        setAdminUser(data.admin);
        setIsLoggedIn(true);
        fetchLaporan();
      } else { setLoginError(data.message || 'Login gagal.'); }
    } catch { setLoginError('Tidak dapat terhubung ke server.'); }
    finally { setIsLoggingIn(false); }
  };

  const doUpdateStatus = async () => {
    if (!updateStatus) return;
    setIsUpdating(true); setUpdateMsg('');
    try {
      const res  = await fetch('/api/admin/laporan', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket_id: selectedLaporan.ticket_id, status: updateStatus, catatan: updateNote }),
      });
      const data = await res.json();
      if (data.success) {
        setUpdateMsg('✓ ' + data.message);
        fetchLaporan();
        setSelected(prev => ({ ...prev, status: updateStatus }));
        setUpdateNote('');
      } else { setUpdateMsg('✗ ' + data.message); }
    } catch { setUpdateMsg('✗ Gagal terhubung ke server.'); }
    finally { setIsUpdating(false); }
  };

  const filtered = laporan.filter(l => {
    const matchStatus = statusFilter === 'all' || l.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchSearch = !q || l.ticket_id?.toLowerCase().includes(q) || l.pelapor_nama?.toLowerCase().includes(q) || l.kategori?.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const stats = {
    total:     laporan.length,
    pending:   laporan.filter(l => l.status === 'pending').length,
    accepted:  laporan.filter(l => l.status === 'accepted').length,
    completed: laporan.filter(l => l.status === 'completed').length,
    rejected:  laporan.filter(l => l.status === 'rejected').length,
  };

  if (!isLoggedIn) {
    return (
      <div style={{ minHeight:'100vh', background:'#F3F4F6', display:'flex', alignItems:'center', justifyContent:'center', fontFamily:'inherit' }}>
        <div style={{ background:'#fff', borderRadius:20, padding:'48px 44px', width:'100%', maxWidth:420, border:'1px solid #E5E7EB', boxShadow:'0 8px 32px rgba(0,0,0,0.10)' }}>
          <div style={{ textAlign:'center', marginBottom:28 }}>
            <div style={{ width:52,height:52,background:'#1A1A1A',borderRadius:14,display:'flex',alignItems:'center',justifyContent:'center',margin:'0 auto 16px' }}>
              <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" width="26" height="26">
                <rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
            </div>
            <h1 style={{ fontSize:22,fontWeight:700,color:'#1A1A1A',marginBottom:6 }}>Admin Panel</h1>
            <p style={{ fontSize:14,color:'#4B5563' }}>Binus Peduli — Manajemen Laporan SASC</p>
          </div>
          <div style={{ marginBottom:16 }}>
            <label style={{ fontSize:13,fontWeight:600,color:'#1A1A1A',display:'block',marginBottom:6 }}>Password Admin</label>
            <input
              type="password" placeholder="Masukkan password admin"
              value={adminKey} onChange={e => { setAdminKey(e.target.value); setLoginError(''); }}
              onKeyDown={e => e.key === 'Enter' && doLogin()}
              style={{ width:'100%',height:44,padding:'0 14px',border:'1.5px solid #E5E7EB',borderRadius:10,fontFamily:'inherit',fontSize:14,color:'#1A1A1A',background:'#F3F4F6',outline:'none' }}
            />
          </div>
          {loginError && (
            <div style={{ background:'#FFEBEE',border:'1px solid #FFCDD2',borderRadius:10,padding:'12px 14px',color:'#C62828',fontSize:13,marginBottom:12 }}>
              {loginError}
            </div>
          )}
          <button onClick={doLogin} disabled={isLoggingIn}
            style={{ width:'100%',height:46,background:'#1A1A1A',color:'#fff',border:'none',borderRadius:10,fontFamily:'inherit',fontSize:15,fontWeight:700,cursor:'pointer',opacity:isLoggingIn?0.7:1 }}>
            {isLoggingIn ? 'Memeriksa...' : 'Masuk ke Admin Panel'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight:'100vh', background:'#F3F4F6', fontFamily:'inherit' }}>

      {/* NAV */}
      <div style={{ background:'#fff',borderBottom:'1px solid #E5E7EB',display:'flex',alignItems:'center',padding:'0 28px',height:58,gap:16 }}>
        <div style={{ display:'flex',alignItems:'center',gap:10 }}>
          <div style={{ width:34,height:34,background:'#1A1A1A',borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" width="18" height="18"><circle cx="12" cy="8" r="5"/><path d="M3 21v-1a9 9 0 0118 0v1"/></svg>
          </div>
          <div style={{ fontSize:22,fontWeight:800,color:'#1A1A1A',textTransform:'uppercase',letterSpacing:'-0.05em' }}>Binus <span style={{opacity:.55}}>Peduli</span> <span style={{fontSize:11,fontWeight:700,color:'#1A1A1A',background:'#FACC15',padding:'3px 8px',borderRadius:4,marginLeft:6,letterSpacing:'0.04em',verticalAlign:'middle'}}>ADMIN</span></div>
        </div>
        <div style={{ marginLeft:'auto',display:'flex',alignItems:'center',gap:16 }}>
          <span style={{ fontSize:13,color:'#4B5563' }}>Halo, <strong>{adminUser?.nama}</strong></span>
          <button onClick={() => { setIsLoggedIn(false); setAdminUser(null); setLaporan([]); setSelected(null); }}
            style={{ padding:'6px 14px',border:'1.5px solid #E5E7EB',borderRadius:8,background:'#fff',color:'#4B5563',fontSize:13,fontWeight:600,cursor:'pointer' }}>
            Keluar
          </button>
        </div>
      </div>

      <div style={{ padding:'24px 28px' }}>
        {/* Stats Row */}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(5,1fr)',gap:14,marginBottom:24 }}>
          {[
            { label:'Total Laporan',  val: stats.total,     color:'#1A1A1A', bg:'#F3F4F6' },
            { label:'Pending',        val: stats.pending,   color:'#B06000', bg:'#FFF8E1' },
            { label:'Accepted',       val: stats.accepted,  color:'#1565C0', bg:'#E3F2FD' },
            { label:'Completed',      val: stats.completed, color:'#1B5E20', bg:'#E8F5E9' },
            { label:'Rejected',       val: stats.rejected,  color:'#B71C1C', bg:'#FFEBEE' },
          ].map(s => (
            <div key={s.label} style={{ background:'#fff',border:'1px solid #E5E7EB',borderRadius:14,padding:'16px 20px' }}>
              <div style={{ fontSize:12,color:'#4B5563',marginBottom:8 }}>{s.label}</div>
              <div style={{ fontSize:28,fontWeight:800,color:s.color }}>{s.val}</div>
            </div>
          ))}
        </div>

        <div style={{ display:'grid',gridTemplateColumns:'1fr 380px',gap:20,alignItems:'start' }}>
          {/* Left: List */}
          <div>
            {/* Filters */}
            <div style={{ background:'#fff',border:'1px solid #E5E7EB',borderRadius:14,padding:'16px 20px',marginBottom:16,display:'flex',gap:10,alignItems:'center',flexWrap:'wrap' }}>
              <input
                type="text" placeholder="Cari ticket, nama, kategori..."
                value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                style={{ flex:1,minWidth:180,height:38,padding:'0 12px',border:'1.5px solid #E5E7EB',borderRadius:9,fontFamily:'inherit',fontSize:13,outline:'none' }}
              />
              <div style={{ display:'flex',gap:6 }}>
                {['all','pending','accepted','rejected','completed'].map(s => (
                  <button key={s} onClick={() => setStatusFilter(s)}
                    style={{ padding:'6px 12px',borderRadius:8,border:'1.5px solid',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit',
                      borderColor: statusFilter===s ? '#1A1A1A' : '#E5E7EB',
                      background:  statusFilter===s ? '#F3F4F6'  : '#fff',
                      color:       statusFilter===s ? '#1A1A1A'  : '#4B5563' }}>
                    {s === 'all' ? 'Semua' : s.charAt(0).toUpperCase()+s.slice(1)}
                  </button>
                ))}
              </div>
              <button onClick={fetchLaporan}
                style={{ height:38,padding:'0 14px',background:'#F3F4F6',color:'#1A1A1A',border:'1.5px solid #D1D5DB',borderRadius:9,fontSize:13,fontWeight:600,cursor:'pointer',fontFamily:'inherit' }}>
                ↻ Refresh
              </button>
            </div>

            {/* Table */}
            <div style={{ background:'#fff',border:'1px solid #E5E7EB',borderRadius:14,overflow:'hidden' }}>
              {isLoading ? (
                <div style={{ padding:40,textAlign:'center',color:'#9CA3AF' }}>Memuat data...</div>
              ) : filtered.length === 0 ? (
                <div style={{ padding:40,textAlign:'center',color:'#9CA3AF' }}>
                  {laporan.length === 0 ? 'Belum ada laporan masuk.' : 'Tidak ada laporan yang cocok.'}
                </div>
              ) : (
                <table style={{ width:'100%',borderCollapse:'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom:'2px solid #F3F4F6' }}>
                      {['Ticket ID','Pelapor','Kategori','Tanggal','Status',''].map(h => (
                        <th key={h} style={{ padding:'12px 16px',textAlign:'left',fontSize:11,fontWeight:700,color:'#4B5563',textTransform:'uppercase',letterSpacing:.05,background:'#F9FAFB' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((l, i) => {
                      const s = getStatusStyle(l.status);
                      return (
                        <tr key={l.id} style={{ borderBottom:'1px solid #F3F4F6', background: selectedLaporan?.id === l.id ? '#F3F4F6' : i%2===0 ? '#fff' : '#F9FAFB' }}>
                          <td style={{ padding:'12px 16px',fontSize:13,fontWeight:700,color:'#1A1A1A' }}>{l.ticket_id}</td>
                          <td style={{ padding:'12px 16px' }}>
                            <div style={{ fontSize:13,fontWeight:600,color:'#1A1A1A' }}>{l.pelapor_nama || l.nim}</div>
                            <div style={{ fontSize:11,color:'#9CA3AF' }}>{l.nim}</div>
                          </td>
                          <td style={{ padding:'12px 16px',fontSize:12,color:'#4B5563' }}>{l.kategori}</td>
                          <td style={{ padding:'12px 16px',fontSize:12,color:'#9CA3AF' }}>
                            {new Date(l.created_at).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})}
                          </td>
                          <td style={{ padding:'12px 16px' }}>
                            <span style={{ padding:'3px 10px',borderRadius:20,fontSize:11,fontWeight:700,background:s.bg,color:s.color,border:`1px solid ${s.border}` }}>
                              {s.label}
                            </span>
                          </td>
                          <td style={{ padding:'12px 16px' }}>
                            <button onClick={() => { setSelected(l); setUpdateStatus(l.status); setUpdateMsg(''); setUpdateNote(''); }}
                              style={{ padding:'5px 12px',border:'1.5px solid #D1D5DB',borderRadius:8,background:'#F3F4F6',color:'#1A1A1A',fontSize:12,fontWeight:600,cursor:'pointer',fontFamily:'inherit' }}>
                              Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Right: Detail Panel */}
          <div style={{ position:'sticky',top:80 }}>
            {selectedLaporan ? (
              <div style={{ background:'#fff',border:'1px solid #E5E7EB',borderRadius:16,overflow:'hidden' }}>
                <div style={{ padding:'20px 24px',borderBottom:'1px solid #F3F4F6',background:'#F9FAFB' }}>
                  <div style={{ fontSize:11,fontWeight:700,color:'#9CA3AF',letterSpacing:.07,textTransform:'uppercase',marginBottom:4 }}>Detail Laporan</div>
                  <div style={{ fontSize:20,fontWeight:800,color:'#1A1A1A',letterSpacing:.05 }}>{selectedLaporan.ticket_id}</div>
                </div>
                <div style={{ padding:'20px 24px' }}>
                  {/* Info rows */}
                  {[
                    ['Pelapor',   selectedLaporan.pelapor_nama || '-'],
                    ['NIM',       selectedLaporan.nim],
                    ['Email',     selectedLaporan.pelapor_email || '-'],
                    ['Judul',     selectedLaporan.judul || '-'],
                    ['Kategori',  selectedLaporan.kategori],
                    ['Tanggal',   new Date(selectedLaporan.created_at).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'})],
                  ].map(([lbl, val]) => (
                    <div key={lbl} style={{ display:'flex',gap:12,padding:'8px 0',borderBottom:'1px solid #F3F4F6' }}>
                      <span style={{ width:80,fontSize:12,color:'#9CA3AF',flexShrink:0 }}>{lbl}</span>
                      <span style={{ fontSize:13,fontWeight:600,color:'#1A1A1A',flex:1,wordBreak:'break-word' }}>{val}</span>
                    </div>
                  ))}

                  {/* Booking info if available */}
                  {selectedLaporan.booking_id && (
                    <div style={{ margin:'12px 0',padding:'10px 12px',background:'#F3F4F6',borderRadius:10,border:'1px solid #D1D5DB' }}>
                      <div style={{ fontSize:11,fontWeight:700,color:'#1A1A1A',marginBottom:4 }}>🔗 TERHUBUNG DENGAN BOOKING</div>
                      <div style={{ fontSize:12,color:'#4B5563' }}>
                        Psikolog: <strong>{selectedLaporan.psikolog_nama || '-'}</strong><br/>
                        Jadwal: {selectedLaporan.booking_hari} {selectedLaporan.booking_tanggal} {selectedLaporan.booking_jam || ''}
                      </div>
                    </div>
                  )}

                  {/* Kronologi */}
                  <div style={{ margin:'12px 0' }}>
                    <div style={{ fontSize:12,fontWeight:700,color:'#1A1A1A',marginBottom:6 }}>Kronologi</div>
                    <div style={{ fontSize:13,color:'#4B5563',lineHeight:1.7,background:'#F3F4F6',borderRadius:10,padding:'12px',maxHeight:160,overflow:'auto',whiteSpace:'pre-wrap' }}>
                      {selectedLaporan.kronologi || '-'}
                    </div>
                  </div>

                  {/* Status Update */}
                  <div style={{ marginTop:16,paddingTop:16,borderTop:'2px solid #F3F4F6' }}>
                    <div style={{ fontSize:13,fontWeight:700,color:'#1A1A1A',marginBottom:10 }}>Update Status</div>
                    <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:12 }}>
                      {STATUS_OPTIONS.map(s => (
                        <button key={s.value} onClick={() => setUpdateStatus(s.value)}
                          style={{ padding:'8px 10px',borderRadius:9,border:`2px solid`,fontFamily:'inherit',fontSize:12,fontWeight:700,cursor:'pointer',
                            borderColor: updateStatus===s.value ? s.color : s.border,
                            background:  updateStatus===s.value ? s.bg : '#fff',
                            color:       s.color }}>
                          {s.label}
                        </button>
                      ))}
                    </div>
                    <textarea
                      placeholder="Catatan (opsional)..."
                      value={updateNote} onChange={e => setUpdateNote(e.target.value)}
                      style={{ width:'100%',height:72,padding:'10px 12px',border:'1.5px solid #E5E7EB',borderRadius:10,fontFamily:'inherit',fontSize:13,resize:'vertical',outline:'none',marginBottom:10 }}
                    />
                    {updateMsg && (
                      <div style={{ padding:'10px 12px',borderRadius:10,fontSize:13,fontWeight:600,marginBottom:10,
                        background: updateMsg.startsWith('✓') ? '#E8F5E9' : '#FFEBEE',
                        color:      updateMsg.startsWith('✓') ? '#2E7D32'  : '#C62828',
                        border:     `1px solid ${updateMsg.startsWith('✓') ? '#A5D6A7' : '#FFCDD2'}` }}>
                        {updateMsg}
                      </div>
                    )}
                    <button onClick={doUpdateStatus} disabled={isUpdating || updateStatus === selectedLaporan.status}
                      style={{ width:'100%',height:42,background:'#1A1A1A',color:'#fff',border:'none',borderRadius:10,fontFamily:'inherit',fontSize:14,fontWeight:700,cursor:'pointer',
                        opacity: (isUpdating || updateStatus === selectedLaporan.status) ? 0.5 : 1 }}>
                      {isUpdating ? 'Menyimpan...' : 'Simpan Perubahan Status'}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ background:'#fff',border:'1px solid #E5E7EB',borderRadius:16,padding:'40px 24px',textAlign:'center' }}>
                <div style={{ fontSize:32,marginBottom:12 }}>📋</div>
                <div style={{ fontSize:14,fontWeight:600,color:'#1A1A1A',marginBottom:6 }}>Pilih Laporan</div>
                <div style={{ fontSize:13,color:'#9CA3AF',lineHeight:1.5 }}>Klik tombol "Detail" pada laporan untuk melihat dan mengubah status.</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
