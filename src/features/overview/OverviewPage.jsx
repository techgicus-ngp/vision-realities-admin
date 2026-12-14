// import { useNavigate } from 'react-router-dom';
// import { Map } from 'lucide-react';
// import { PlotField } from '@/components/brand/PlotField';

// const greeting = () => {
//   const h = new Date().getHours();
//   return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
// };

// export default function OverviewPage() {
//   const navigate = useNavigate();
//   const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

//   return (
//     <div className="page">
//       <div>
//         <h1 className="greeting">Good {greeting()}</h1>
//         <p className="muted">{today}</p>
//       </div>

//       <section className="hero">
//         <div className="hero-body">
//           <h2>Your plot layouts</h2>
//           <p>Check what is available, update bookings and set category rates.</p>
//           <button className="btn btn-accent" onClick={() => navigate('/layouts')}><Map size={17} /> Open layouts</button>
//         </div>
//         <PlotField className="hero-field" />
//       </section>
//     </div>
//   );
// }


import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Map, UserCheck, Users } from 'lucide-react';
import { PlotField } from '@/components/brand/PlotField';
import { subscribeEmployees } from '@/services/authService';
import { useSubscription } from '@/hooks/useSubscription';
import '@/styles/employees.css';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
};

export default function OverviewPage() {
  const navigate = useNavigate();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const { data: employees } = useSubscription(subscribeEmployees, []);
  const total = employees ? employees.length : null;
  const waiting = useMemo(() => (employees ? employees.filter((e) => !e.isAccessGranted).length : null), [employees]);

  return (
    <div className="page">
      <div>
        <h1 className="greeting">Good {greeting()}</h1>
        <p className="muted">{today}</p>
      </div>

      <div className="stat-tiles">
        <Link to="/employees" className="stat-tile">
          <span className="stat-tile-icon"><Users size={21} /></span>
          <div><strong>{total ?? '—'}</strong><span>Employees</span></div>
        </Link>
        <Link to="/employees" className={`stat-tile ${waiting ? 'alert' : ''}`}>
          <span className="stat-tile-icon"><UserCheck size={21} /></span>
          <div><strong>{waiting ?? '—'}</strong><span>Without access</span></div>
        </Link>
      </div>

      <section className="hero">
        <div className="hero-body">
          <h2>Your plot layouts</h2>
          <p>Check what is available, update bookings and set category rates.</p>
          <button className="btn btn-accent" onClick={() => navigate('/layouts')}><Map size={17} /> Open layouts</button>
        </div>
        <PlotField className="hero-field" />
      </section>
    </div>
  );
}
