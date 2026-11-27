"use client";

import React from "react";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0b] p-6 text-zinc-100">
      <div className="max-w-md rounded-2xl border border-white/[0.1] bg-[#121214] p-6">
        <h2 className="text-base font-semibold text-zinc-100">
          Error en el módulo de simulación vial
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400">
          {error.message || "Ocurrió un fallo inesperado al renderizar la red de Puno."}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 rounded-full bg-[#f4f4f5] px-4 py-2 text-xs font-semibold text-[#09090b] transition-colors hover:bg-white"
        >
          Reintentar carga
        </button>
      </div>
    </div>
  );
}
