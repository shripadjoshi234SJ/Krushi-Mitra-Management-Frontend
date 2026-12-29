import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyState, ErrorState, FieldError, LoadingState, Modal, PageHeader, PageShell } from "@/components/ui";
import { useToast } from "@/contexts/ToastContext";
import { apiErrorMessage } from "@/services/api";
import {
  createCustomer,
  createSupplier,
  deleteCustomer,
  deleteSupplier,
  fetchCustomers,
  fetchSuppliers,
  updateSupplier,
} from "@/services/resources";
import { useDebounce } from "@/hooks/useDebounce";
import type { Customer, Supplier } from "@/types";

export function SuppliersPage() {
  const toast = useToast();
  const [items, setItems] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);
  const [form, setForm] = useState<Partial<Supplier> | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSuppliers(debounced);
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
  }, [debounced]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form?.name?.trim()) {
      setFormError("Supplier name is required");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (form.id) {
        await updateSupplier(form.id, { name: form.name, contact_person: form.contact_person, mobile: form.mobile, email: form.email, address: form.address });
      } else {
        await createSupplier({
          name: form.name,
          contact_person: form.contact_person ?? "",
          mobile: form.mobile ?? "",
          email: form.email ?? null,
          address: form.address ?? "",
        });
      }
      toast.success(form.id ? "Supplier updated" : "Supplier added");
      setForm(null);
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        title="Supplier Management"
        subtitle="Maintain distributor and supplier contact records"
        actions={
          <button type="button" className="btn-green" onClick={() => { setFormError(null); setForm({ name: "" }); }}>
            <Plus className="h-4 w-4" /> Add Supplier
          </button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className="input pl-10" placeholder="Search suppliers..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <LoadingState label="Loading suppliers..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No suppliers yet" hint="Add suppliers to link them with purchases." />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[720px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Name</th>
                <th className="th">Contact Person</th>
                <th className="th">Mobile</th>
                <th className="th">Email</th>
                <th className="th">Address</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((supplier) => (
                <tr key={supplier.id} className="hover:bg-brand-light/40">
                  <td className="td font-semibold text-brand">{supplier.name}</td>
                  <td className="td">{supplier.contact_person || "-"}</td>
                  <td className="td">{supplier.mobile || "-"}</td>
                  <td className="td">{supplier.email || "-"}</td>
                  <td className="td max-w-[220px] truncate">{supplier.address || "-"}</td>
                  <td className="td">
                    <div className="flex gap-1">
                      <button type="button" className="btn-ghost px-2" onClick={() => { setFormError(null); setForm(supplier); }}>
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="btn-ghost px-2 text-red-500"
                        onClick={async () => {
                          try {
                            await deleteSupplier(supplier.id);
                            toast.success("Supplier deleted");
                            await load();
                          } catch (err) {
                            toast.error(apiErrorMessage(err));
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(form)} title={form?.id ? "Edit Supplier" : "Add Supplier"} onClose={() => setForm(null)}>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Supplier Name</label>
            <input className="input" value={form?.name ?? ""} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Contact Person</label>
              <input className="input" value={form?.contact_person ?? ""} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} />
            </div>
            <div>
              <label className="label">Mobile</label>
              <input className="input" value={form?.mobile ?? ""} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" value={form?.email ?? ""} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="label">Address</label>
            <textarea className="input min-h-[64px]" value={form?.address ?? ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <FieldError message={formError ?? undefined} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setForm(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-green" disabled={saving}>
              {saving ? "Saving..." : form?.id ? "Save changes" : "Add supplier"}
            </button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}

export function CustomersPage() {
  const toast = useToast();
  const [items, setItems] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search);
  const [form, setForm] = useState<Partial<Customer> | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCustomers(debounced);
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
  }, [debounced]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form?.name?.trim()) {
      setFormError("Customer name is required");
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      await createCustomer({ name: form.name ?? "", mobile: form.mobile ?? "", address: form.address ?? "" });
      toast.success("Customer added");
      setForm(null);
      await load();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell>
      <PageHeader
        title="Customer Directory"
        subtitle="Regular customers and their contact details"
        actions={
          <button type="button" className="btn-green" onClick={() => { setFormError(null); setForm({ name: "" }); }}>
            <Plus className="h-4 w-4" /> Add Customer
          </button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className="input pl-10" placeholder="Search customers..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <LoadingState label="Loading customers..." />
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : items.length === 0 ? (
        <EmptyState title="No customers yet" hint="Add regular customers to speed up billing." />
      ) : (
        <div className="table-wrap">
          <table className="w-full min-w-[560px]">
            <thead className="bg-slate-50">
              <tr>
                <th className="th">Name</th>
                <th className="th">Mobile</th>
                <th className="th">Address</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((customer) => (
                <tr key={customer.id} className="hover:bg-brand-light/40">
                  <td className="td font-semibold text-brand">{customer.name}</td>
                  <td className="td">{customer.mobile || "-"}</td>
                  <td className="td max-w-[220px] truncate">{customer.address || "-"}</td>
                  <td className="td">
                    <button
                      type="button"
                      className="btn-ghost px-2 text-red-500"
                      onClick={async () => {
                        try {
                          await deleteCustomer(customer.id);
                          toast.success("Customer deleted");
                          await load();
                        } catch (err) {
                          toast.error(apiErrorMessage(err));
                        }
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={Boolean(form)} title="Add Customer" onClose={() => setForm(null)}>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="label">Customer Name</label>
            <input className="input" value={form?.name ?? ""} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="label">Mobile</label>
            <input className="input" value={form?.mobile ?? ""} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
          </div>
          <div>
            <label className="label">Address</label>
            <textarea className="input min-h-[64px]" value={form?.address ?? ""} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <FieldError message={formError ?? undefined} />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setForm(null)}>
              Cancel
            </button>
            <button type="submit" className="btn-green" disabled={saving}>
              {saving ? "Saving..." : "Add customer"}
            </button>
          </div>
        </form>
      </Modal>
    </PageShell>
  );
}
