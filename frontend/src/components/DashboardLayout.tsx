import { Link, Outlet } from "react-router-dom";
import { useProfile } from "../hooks/useProfile";
import { Sidebar } from "./Sidebar";

export function DashboardLayout() {
  const { data: user } = useProfile();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar />
      <div className="min-w-0 flex-1">
        {user?.demo && (
          <div className="bg-accent-soft px-4 py-2.5 text-[13px] text-text md:px-8">
            Demonstração com dados de exemplo, apagada depois de 24 horas.{" "}
            <Link to="/register" className="font-semibold text-accent">
              Criar conta
            </Link>
          </div>
        )}
        <Outlet />
      </div>
    </div>
  );
}
