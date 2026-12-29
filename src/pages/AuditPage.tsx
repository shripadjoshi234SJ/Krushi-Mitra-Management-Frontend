import { useEffect, useState } from "react";
import { Badge, EmptyState, ErrorState, LoadingState, PageHeader, PageShell } from "@/components/ui";
import { fetchAuditLogs } from "@/services/resources";
import { apiErrorMessage } from "@/services/api";
import { dateTime } from "@/utils/format";
import type { AuditLog } from "@/types";

export default function AuditPage() {
  const [items, setItems] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAuditLogs({ action: action || undefined, entity: entity || undefined, limit: 200 });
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
  }, [action, entity]);

  return (
    <PageShell>
      <PageHeader title="Audit Logs" subtitle="Every security-relevant action is recorded with user and timestamp" />

      <div className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label">Action</label>
          <select className="input" value={action} onChange={(e) => setAction(e.target.value)}>
            <option value="">All actions</option>
            {["register", "login", "logout", "create", "update", "delete", "stock_in", "stock_out", "update_profile", "change_password"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Entity</label>
          <select className="input" value={entity} onChange={(e) => setEntity(e.target.value)}>
            <option value="">All entities</option>
            {["user", "product", "inventory", "purchase", "sale", "expense", "supplier", "customer"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState label="Loading audit trail..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No audit entries" />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[760px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Timestamp</th>
                <th className="th">User</th>
                <th className="th">Action</th>
                <th className="th">Entity</th>
                <th className="th">Reference</th>
                <th className="th">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((log) => (
                <tr key={log.id} className="hover:bg-brand-light/40">
                  <td className="td text-xs text-slate-400">{dateTime(log.created_at)}</td>
                  <td className="td">
                    <p className="font-semibold">{log.user_name}</p>
                    <p className="text-xs capitalize text-slate-400">{log.user_role}</p>
                  </td>
                  <td className="td"><Badge tone={log.action.startsWith("delete") ? "red" : log.action.startsWith("create") ? "green" : "slate"}>{log.action}</Badge></td>
                  <td className="td capitalize">{log.entity}</td>
                  <td className="td text-xs text-slate-400">{log.entity_id?.slice(0, 8) ?? "-"}</td>
                  <td className="td max-w-[280px] truncate text-xs text-slate-400">{JSON.stringify(log.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageShell>
  );
}
