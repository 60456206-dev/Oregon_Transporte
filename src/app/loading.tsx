export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0b] text-zinc-400">
      <div className="flex flex-col items-center gap-3">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-zinc-200 border-t-transparent" />
        <p className="text-xs font-medium text-zinc-400">
          Inicializando red vial georreferenciada de Puno...
        </p>
      </div>
    </div>
  );
}
