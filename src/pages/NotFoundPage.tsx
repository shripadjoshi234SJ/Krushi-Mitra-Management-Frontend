import { Leaf } from "lucide-react";
import { Link } from "react-router-dom";
import { PageShell } from "@/components/ui";

export default function NotFoundPage() {
  return (
    <PageShell>
      <div className="card flex flex-col items-center gap-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand text-brand-yellow">
          <Leaf className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-extrabold text-brand">Page not found</h1>
        <p className="max-w-md text-sm text-slate-500">
          The page you were looking for does not exist. Use the links below to get back on track.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/" className="btn-primary">Owner dashboard</Link>
          <Link to="/farmer" className="btn-outline">Farmer dashboard</Link>
        </div>
      </div>
    </PageShell>
  );
}
