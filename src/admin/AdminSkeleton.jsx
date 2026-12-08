import logoImg from '../assets/logo.png';

// Shimmering outline of the admin dashboard, shown while admin access and data load.
// It has the same shape as the real page, so the switch over is calm instead of a jump.
export default function AdminSkeleton() {
  return (
    <div className="admin-skel" role="status" aria-live="polite" aria-label="Loading admin dashboard">
      <aside className="admin-skel-sidebar">
        <img src={logoImg} alt="" style={{ height: 30, width: 'auto', alignSelf: 'flex-start', opacity: 0.9, marginBottom: '0.6rem' }} />
        <span className="skeleton" style={{ width: '45%', height: 10 }} />
        {[78, 85, 70, 82, 66].map((w, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
            <span className="skeleton" style={{ width: 22, height: 22, borderRadius: 6 }} />
            <span className="skeleton" style={{ width: `${w}%`, height: 12 }} />
          </div>
        ))}
        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
          <span className="skeleton circle" style={{ width: 36, height: 36 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="skeleton" style={{ width: '70%', height: 11 }} />
            <span className="skeleton" style={{ width: '50%', height: 9 }} />
          </div>
        </div>
      </aside>

      <div className="admin-skel-main">
        <div className="admin-skel-topbar">
          <span className="skeleton" style={{ width: 200, height: 14 }} />
          <span className="skeleton" style={{ width: 96, height: 34, borderRadius: 10 }} />
        </div>

        <div className="admin-skel-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flex: 1 }}>
              <span className="skeleton" style={{ width: 'min(340px, 70%)', height: 24 }} />
              <span className="skeleton" style={{ width: 'min(420px, 85%)', height: 12 }} />
            </div>
            <span className="skeleton" style={{ width: 160, height: 38, borderRadius: 10 }} />
          </div>

          <div className="admin-skel-cards">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="admin-skel-card">
                <span className="skeleton" style={{ width: 40, height: 40, borderRadius: 10 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
                  <span className="skeleton" style={{ width: '75%', height: 11 }} />
                  <span className="skeleton" style={{ width: '35%', height: 20 }} />
                </div>
              </div>
            ))}
          </div>

          <span className="skeleton" style={{ width: '100%', height: 58, borderRadius: 14 }} />

          <div className="admin-skel-table">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="admin-skel-row">
                <span className="skeleton circle" style={{ width: 34, height: 34, flexShrink: 0 }} />
                <div style={{ flex: 2, display: 'flex', flexDirection: 'column', gap: 7 }}>
                  <span className="skeleton" style={{ width: '60%', height: 11 }} />
                  <span className="skeleton" style={{ width: '40%', height: 9 }} />
                </div>
                <span className="skeleton" style={{ flex: 1, height: 11 }} />
                <span className="skeleton" style={{ width: 90, height: 22, borderRadius: 999 }} />
                <span className="skeleton" style={{ flex: 1, height: 11 }} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
