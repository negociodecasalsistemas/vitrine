import { useEffect } from "react";
import { useLocation } from "wouter";

/** A configuração antiga agora fica no painel exclusivo (/admin). */
export default function Config() {
  const [, navigate] = useLocation();
  useEffect(() => {
    navigate("/admin", { replace: true });
  }, [navigate]);
  return null;
}
