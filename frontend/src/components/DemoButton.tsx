import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { api } from "../lib/api";
import { setToken } from "../lib/auth";
import type { AuthResponse } from "../types/api";
import { Button } from "./Button";

const SLOW_AFTER_MS = 4000;

/** Entra numa conta temporária com dados de exemplo, sem cadastro. */
export function DemoButton() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // O servidor gratuito dorme sem uso: avisa quem está esperando ele acordar.
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [loading]);

  async function handleClick() {
    setError(null);
    setLoading(true);
    try {
      const { data } = await api.post<AuthResponse>("/api/auth/demo");
      queryClient.clear();
      setToken(data.accessToken);
      queryClient.setQueryData(["me"], data.user);
      navigate("/");
    } catch (err) {
      setError(
        isAxiosError(err) && err.response?.status === 429
          ? "Muitas demonstrações seguidas. Tente de novo mais tarde."
          : "Não foi possível abrir a demonstração. Tente novamente.",
      );
      setLoading(false);
    }
  }

  return (
    <div>
      <Button
        type="button"
        variant="secondary"
        onClick={handleClick}
        disabled={loading}
        className="w-full justify-center"
      >
        {loading ? "Abrindo..." : "Ver demonstração"}
      </Button>
      <p role="status" className="mt-2 mb-0 text-center text-xs text-text-secondary">
        {slow
          ? "O servidor estava dormindo e está acordando. Pode levar até um minuto."
          : "Sem cadastro, com dados de exemplo."}
      </p>
      {error && <div className="mt-2 text-center text-xs text-danger">{error}</div>}
    </div>
  );
}
