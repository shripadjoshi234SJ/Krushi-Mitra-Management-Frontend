import { Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge, EmptyState, ErrorState, LoadingState, Modal, PageHeader, PageShell } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/contexts/ToastContext";
import { useDebounce } from "@/hooks/useDebounce";
import { deleteUser, fetchUsers } from "@/services/resources";
import { apiErrorMessage } from "@/services/api";
import { dateShort } from "@/utils/format";
import type { User } from "@/types";

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [items, setItems] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const debounced = useDebounce(search);
  const [target, setTarget] = useState<User | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUsers({ role: roleFilter || undefined, search: debounced || undefined });
      setItems(data.items);
    } catch (err) {
      setError(apiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced, roleFilter]);

  return (
    <PageShell>
      <PageHeader title="User Management" subtitle="Registered owners and farmers on this KrushiMitra deployment" />

      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-10" placeholder="Search name, email or mobile..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <select className="input" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          <option value="owner">Owners</option>
          <option value="farmer">Farmers</option>
        </select>
      </div>

      {loading ? (
        <LoadingState label="Loading users..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[720px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Name</th>
                <th className="th">Role</th>
                <th className="th">Email</th>
                <th className="th">Mobile</th>
                <th className="th">Shop</th>
                <th className="th">Joined</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((user) => (
                <tr key={user.id} className="hover:bg-brand-light/40">
                  <td className="td font-semibold text-brand">{user.full_name}</td>
                  <td className="td">
                    <Badge tone={user.role === "owner" ? "green" : "slate"}>{user.role}</Badge>
                  </td>
                  <td className="td">{user.email}</td>
                  <td className="td">{user.mobile}</td>
                  <td className="td">{user.shop?.name ?? "-"}</td>
                  <td className="td">{dateShort(user.created_at)}</td>
                  <td className="td">
                    {user.id === currentUser?.id ? (
                      <span className="text-xs text-slate-400">This is you</span>
                    ) : (
                      <button
                        type="button"
                        className="btn-ghost px-2 text-red-500"
                        title="Delete user"
                        onClick={() => setTarget(user)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(target)} title="Delete user?" onClose={() => setTarget(null)}>
        <p className="text-sm text-slate-600">
          This permanently removes <strong>{target?.full_name}</strong> ({target?.role}). Their shop data stays intact for record keeping.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={() => setTarget(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={async () => {
              if (!target) return;
              try {
                await deleteUser(target.id);
                toast.success("User deleted");
                setTarget(null);
                await load();
              } catch (err) {
                toast.error(apiErrorMessage(err));
              }
            }}
          >
            Delete user
          </button>
        </div>
      </Modal>
    </PageShell>
  );
}
