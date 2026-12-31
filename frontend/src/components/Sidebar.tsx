import { NavLink, useNavigate } from "react-router-dom";
import { LinkIcon, SettingsIcon } from "./icons";
import { api } from "../lib/api";
import { clearSession } from "../lib/auth";
import { useProfile } from "../hooks/useProfile";

const navItems = [
  { to: "/", label: "Meus links", icon: LinkIcon, end: true },
  { to: "/configuracoes", label: "Configurações", icon: SettingsIcon, end: false },
];

export function Sidebar() {
  return (
    <aside className="flex shrink-0 flex-wrap items-center border-b border-border bg-surface md:w-[232px] md:flex-col md:flex-nowrap md:items-stretch md:border-r md:border-b-0">
      <div className="flex flex-1 items-center gap-2 px-4 py-3 text-[15px] font-bold md:flex-none md:border-b md:border-border md:px-5 md:py-5">
        <LinkIcon className="h-[18px] w-[18px] text-accent" />
        <span>Tracer</span>
      </div>

      <nav className="order-last flex w-full gap-1 px-3 pb-3 md:order-none md:w-auto md:flex-1 md:flex-col md:gap-0.5 md:p-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] font-medium ${
                isActive
                  ? "bg-accent-soft font-semibold text-accent"
                  : "text-text-secondary hover:bg-zinc-100 hover:text-text"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <UserRow />
    </aside>
  );
}

function initials(nome: string) {
  const parts = nome.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

function UserRow() {
  const navigate = useNavigate();
  const { data: user } = useProfile();

  async function handleLogout() {
    try {
      await api.post("/api/auth/logout");
    } finally {
      clearSession();
      navigate("/login");
    }
  }

  if (!user) return null;

  return (
    <div className="flex min-w-0 items-center gap-2.5 px-4 py-3 md:border-t md:border-border md:py-3.5">
      <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
        {initials(user.nome)}
      </div>
      <div className="hidden min-w-0 flex-1 md:block">
        <div className="truncate text-[13px] font-semibold">{user.nome}</div>
        <div className="truncate text-[11.5px] text-text-secondary">
          {user.demo ? "Demonstração" : user.email}
        </div>
      </div>
      <button
        type="button"
        onClick={handleLogout}
        className="shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold text-text-secondary hover:bg-zinc-100 hover:text-text"
      >
        Sair
      </button>
    </div>
  );
}
