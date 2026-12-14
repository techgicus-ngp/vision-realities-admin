import { env } from '@/config/env';
import { PlotField } from '@/components/brand/PlotField';

/** Split-screen wrapper shared by the login and registration pages. */
export function AuthLayout({ children }) {
  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <img className="auth-aside-logo" src="/logo-white.png" alt={env.companyName} />
        <div className="auth-aside-text">
          <h2>Every plot, every layout, in one place.</h2>
          <p>Track plot status, set category rates and manage your layout galleries.</p>
        </div>
        <PlotField className="auth-field" />
        <small className="auth-copy">© {new Date().getFullYear()} {env.companyName}</small>
      </aside>
      <main className="auth-main">
        <div className="auth-wrap">
          <img className="auth-logo" src="/logo.png" alt={env.companyName} />
          {children}
        </div>
      </main>
    </div>
  );
}
