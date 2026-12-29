# KrushiMitra Frontend

React + Vite + TypeScript SPA with premium agricultural-SaaS styling.

## Structure

```
src/
├── components/    # shared UI kit (stat cards, tables wrappers, modals, states) + route guards
├── contexts/      # AuthContext (JWT session), ToastContext, I18nContext (EN/MR)
├── hooks/         # useDebounce, useQuery data-fetch hook
├── i18n/          # English + Marathi translation dictionary
├── layouts/       # Owner and Farmer app shells (sidebar, topbar, transitions)
├── pages/         # Login, Register, Owner dashboard/modules, Farmer catalog, reports, assistant
├── services/      # Axios client (auth interceptor) + typed API modules
├── types/         # shared TypeScript interfaces
└── utils/         # formatting helpers and Zod validators
```

## Key Pages

- `/login`, `/register` - animated auth with password strength, role selection and shop details for owners
- `/` - owner dashboard (KPIs, monthly sales/expense/profit charts, category pie, alerts, reorder suggestions)
- `/products`, `/inventory`, `/purchases`, `/sales`, `/expenses`, `/suppliers`, `/customers` - management modules
- `/reports` - profit/sales/purchases/expenses/inventory analytics with PDF download
- `/assistant` - AI chat grounded in live shop data
- `/scan` - QR camera scanning (BarcodeDetector) with manual fallback
- `/users`, `/audit-logs`, `/profile` - administration
- `/farmer`, `/farmer/products`, `/farmer/products/:id` - farmer view-only workspace

## Commands

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # type-check + production build
npm run typecheck
```

Set `VITE_API_URL` (`.env`) to the backend base URL. The Axios client attaches the JWT
from `localStorage` and redirects to login on 401 expiry.

## Deployment (Vercel)

- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment: `VITE_API_URL=https://<your-render-service>.onrender.com`
- SPA rewrites are configured in `vercel.json`
