import { useMemo, useState } from 'react';
import { Trash2, Users } from 'lucide-react';
import { deleteEmployee, setEmployeeAccess, subscribeEmployees } from '@/services/authService';
import { useSubscription } from '@/hooks/useSubscription';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useToast } from '@/context/ToastContext';
import { errorMessage, formatDate } from '@/utils/format';
import { SearchInput } from '@/components/ui/SearchInput';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageLoader } from '@/components/ui/Spinner';
import '@/styles/employees.css';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'granted', label: 'Access granted' },
  { key: 'revoked', label: 'No access' },
];

export default function EmployeeListPage() {
  const toast = useToast();
  const { data: employees, loading, error } = useSubscription(subscribeEmployees, []);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const q = useDebouncedValue(search).trim().toLowerCase();
  const [pending, setPending] = useState(null); // { type: 'access' | 'delete', emp, next? }
  const [busy, setBusy] = useState(false);

  const counts = useMemo(() => {
    const all = employees ?? [];
    const granted = all.filter((e) => e.isAccessGranted).length;
    return { all: all.length, granted, revoked: all.length - granted };
  }, [employees]);

  const filtered = useMemo(
    () =>
      (employees ?? [])
        .filter((e) => filter === 'all' || (filter === 'granted' ? e.isAccessGranted : !e.isAccessGranted))
        .filter(
          (e) =>
            !q ||
            e.name.toLowerCase().includes(q) ||
            e.email.toLowerCase().includes(q) ||
            e.groupName.toLowerCase().includes(q),
        )
        .sort((a, b) => b.createdDate - a.createdDate),
    [employees, q, filter],
  );

  const confirm = async () => {
    setBusy(true);
    try {
      if (pending.type === 'access') {
        await setEmployeeAccess(pending.emp.uid, pending.next);
        toast.success(`Access ${pending.next ? 'granted' : 'revoked'} for ${pending.emp.name}`);
      } else {
        await deleteEmployee(pending.emp.uid);
        toast.success(`${pending.emp.name} deleted`);
      }
      setPending(null);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <div>
        <h1 className="page-title">Employees</h1>
        <p className="muted">New sign-ups cannot log in until you grant access.</p>
      </div>

      <div className="emp-tools">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name, email or group…" />
        <div className="chip-row">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`fchip ${filter === f.key ? 'active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label} ({counts[f.key]})
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <PageLoader />
      ) : error ? (
        <p className="error-text">Error: {error.message}</p>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={q || filter !== 'all' ? 'No employees match your filters' : 'No employees registered yet'}
          hint={q || filter !== 'all' ? undefined : 'People who register from the sign-in page will appear here.'}
        />
      ) : (
        <div className="card emp-list">
          <div className="emp-row emp-head" aria-hidden="true">
            <span>Name</span><span>Email</span><span>Joined</span><span>Access</span><span />
          </div>
          <ul>
            {filtered.map((emp) => (
              <li key={emp.uid} className="emp-row">
                <div className="emp-who">
                  <span className="avatar avatar-sm">{(emp.name[0] || 'E').toUpperCase()}</span>
                  <div className="grow">
                    <strong className="ellipsis block">{emp.name || 'Unnamed'}</strong>
                    {emp.groupName && <small className="block muted ellipsis">{emp.groupName}</small>}
                  </div>
                </div>
                <span className="emp-email ellipsis">{emp.email}</span>
                <span className="emp-date muted">{formatDate(emp.createdDate)}</span>
                <button
                  className={`switch ${emp.isAccessGranted ? 'on' : ''}`}
                  onClick={() => setPending({ type: 'access', emp, next: !emp.isAccessGranted })}
                  aria-pressed={emp.isAccessGranted}
                  aria-label={`${emp.isAccessGranted ? 'Revoke' : 'Grant'} access for ${emp.name}`}
                >
                  <span>{emp.isAccessGranted ? 'ON' : 'OFF'}</span>
                </button>
                <button
                  className="icon-btn danger emp-del"
                  onClick={() => setPending({ type: 'delete', emp })}
                  aria-label={`Delete ${emp.name}`}
                >
                  <Trash2 size={18} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {pending && (
        <ConfirmDialog
          danger={pending.type === 'delete' || !pending.next}
          busy={busy}
          title={pending.type === 'delete' ? 'Delete employee' : `${pending.next ? 'Grant' : 'Revoke'} access`}
          message={
            pending.type === 'delete'
              ? `Delete ${pending.emp.name}? This cannot be undone.`
              : `${pending.next ? 'Grant' : 'Revoke'} app access for ${pending.emp.name}?`
          }
          confirmLabel={pending.type === 'delete' ? 'Delete' : pending.next ? 'Grant' : 'Revoke'}
          onConfirm={confirm}
          onClose={() => setPending(null)}
        />
      )}
    </div>
  );
}
