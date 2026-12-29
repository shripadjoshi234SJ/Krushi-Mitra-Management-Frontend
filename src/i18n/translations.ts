export type Lang = "en" | "mr";

type Entry = { en: string; mr: string };

export const translations: Record<string, Entry> = {
  appName: { en: "KrushiMitra", mr: "कृषिमित्र" },
  tagline: { en: "Smart Management for Every Krushi Kendra", mr: "प्रत्येक कृषि केंद्रासाठी स्मार्ट व्यवस्थापन" },
  // auth
  login: { en: "Login", mr: "लॉगिन" },
  register: { en: "Register", mr: "नोंदणी" },
  logout: { en: "Logout", mr: "बाहेर पडा" },
  emailOrMobile: { en: "Email or Mobile Number", mr: "ईमेल किंवा मोबाईल नंबर" },
  password: { en: "Password", mr: "पासवर्ड" },
  fullName: { en: "Full Name", mr: "पूर्ण नाव" },
  mobile: { en: "Mobile Number", mr: "मोबाईल नंबर" },
  email: { en: "Email", mr: "ईमेल" },
  role: { en: "Role", mr: "भूमिका" },
  owner: { en: "Owner", mr: "मालक" },
  farmer: { en: "Farmer", mr: "शेतकरी" },
  shopName: { en: "Shop Name", mr: "दुकानाचे नाव" },
  shopAddress: { en: "Shop Address", mr: "दुकानाचा पत्ता" },
  city: { en: "City", mr: "शहर" },
  state: { en: "State", mr: "राज्य" },
  // nav
  dashboard: { en: "Dashboard", mr: "डॅशबोर्ड" },
  products: { en: "Products", mr: "उत्पादने" },
  inventory: { en: "Inventory", mr: "साठा" },
  purchases: { en: "Purchases", mr: "खरेदी" },
  sales: { en: "Sales", mr: "विक्री" },
  expenses: { en: "Expenses", mr: "खर्च" },
  suppliers: { en: "Suppliers", mr: "पुरवठादार" },
  customers: { en: "Customers", mr: "ग्राहक" },
  reports: { en: "Reports", mr: "अहवाल" },
  assistant: { en: "AI Assistant", mr: "एआय सहाय्यक" },
  auditLogs: { en: "Audit Logs", mr: "ऑडिट लॉग" },
  users: { en: "Users", mr: "वापरकर्ते" },
  profile: { en: "Profile", mr: "प्रोफाइल" },
  scanQr: { en: "Scan QR", mr: "क्यूआर स्कॅन" },
  // dashboard cards
  totalProducts: { en: "Total Products", mr: "एकूण उत्पादने" },
  stockValue: { en: "Total Stock Value", mr: "एकूण साठा मूल्य" },
  todaysSales: { en: "Today's Sales", mr: "आजची विक्री" },
  monthlySales: { en: "Monthly Sales", mr: "महिन्याची विक्री" },
  monthlyExpenses: { en: "Monthly Expenses", mr: "महिन्याचा खर्च" },
  netProfit: { en: "Monthly Net Profit", mr: "महिन्याचा निव्वळ फायदा" },
  lowStock: { en: "Low Stock Products", mr: "कमी साठा उत्पादने" },
  expiringSoon: { en: "Expiring Products", mr: "मुदत संपत उत्पादने" },
  monthlySalesChart: { en: "Monthly Sales", mr: "महिन्याची विक्री" },
  monthlyExpensesChart: { en: "Monthly Expenses", mr: "महिन्याचा खर्च" },
  profitAnalysis: { en: "Profit Analysis", mr: "नफा विश्लेषण" },
  categoryDistribution: { en: "Category Distribution", mr: "प्रकार वितरण" },
  recentSales: { en: "Recent Sales", mr: "अलीकडील विक्री" },
  recentPurchases: { en: "Recent Purchases", mr: "अलीकडील खरेदी" },
  quickActions: { en: "Quick Actions", mr: "झटपट क्रिया" },
  recentActivity: { en: "Recent Activity", mr: "अलीकडील कृती" },
  reorderSuggestions: { en: "Reorder Suggestions", mr: "पुन्हा ऑर्डर सुचवण्या" },
  // common
  search: { en: "Search", mr: "शोधा" },
  category: { en: "Category", mr: "प्रकार" },
  actions: { en: "Actions", mr: "क्रिया" },
  save: { en: "Save", mr: "जतन करा" },
  cancel: { en: "Cancel", mr: "रद्द करा" },
  delete: { en: "Delete", mr: "हटवा" },
  edit: { en: "Edit", mr: "संपादा" },
  add: { en: "Add", mr: "जोडा" },
  loading: { en: "Loading", mr: "लोड होत आहे" },
  noData: { en: "No records found", mr: "कोणतीही नोंद आढळली नाही" },
  downloadPdf: { en: "Download PDF", mr: "पीडीएफ डाउनलोड करा" },
  print: { en: "Print", mr: "प्रिंट" },
  viewAll: { en: "View All", mr: "सर्व पहा" },
  // farmer
  availableProducts: { en: "Available Products", mr: "उपलब्ध उत्पादने" },
  inStock: { en: "In Stock", mr: "उपलब्ध" },
  outOfStock: { en: "Out of Stock", mr: "उपलब्ध नाही" },
  price: { en: "Price", mr: "किंमत" },
};

export function translate(key: string, lang: Lang): string {
  const entry = translations[key];
  if (!entry) return key;
  return entry[lang];
}
