import Link from "next/link";

export default function TopNav({ active }: { active: "dashboard" | "clients" }) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold text-blue-900 tracking-tight">
            TAXPERT
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link
              href="/"
              className={
                active === "dashboard"
                  ? "text-blue-900 font-medium"
                  : "text-slate-500 hover:text-slate-800"
              }
            >
              Dashboard
            </Link>
            <Link
              href="/clients"
              className={
                active === "clients"
                  ? "text-blue-900 font-medium"
                  : "text-slate-500 hover:text-slate-800"
              }
            >
              Clients
            </Link>
          </nav>
        </div>
        <form action="/api/auth/logout" method="POST">
          <button
            type="submit"
            className="text-xs text-slate-400 hover:text-slate-700"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  );
}
