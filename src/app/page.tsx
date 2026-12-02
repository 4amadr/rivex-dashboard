import { loadDashboardData } from "@/lib/db";
import DashboardClient from "@/components/DashboardClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  try {
    const initialData = await loadDashboardData();
    return <DashboardClient initialData={initialData} />;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível carregar os dados do Supabase.";

    return (
      <main className="max-w-3xl mx-auto px-6 py-16">
        <div className="rounded-xl border border-amber-500/40 bg-slate-900 p-6 space-y-4">
          <h1 className="text-lg font-semibold text-amber-300">
            Configuração de Banco Pendente
          </h1>
          <p className="text-sm text-slate-300">{message}</p>
          <div className="rounded-lg bg-slate-950 border border-slate-800 p-4 text-xs text-slate-400 space-y-2">
            <p className="font-medium text-slate-200">
              Para conectar ao Supabase localmente ou na Vercel:
            </p>
            <p>
              Defina a variável de ambiente{" "}
              <code className="text-emerald-300">DATABASE_URL</code> com a string
              do <strong>Session Pooler</strong> do Supabase:
            </p>
            <pre className="overflow-x-auto text-slate-300">
              postgresql://postgres.oodsvuquyfsgjttdfusy:[SENHA]@aws-2-us-east-1.pooler.supabase.com:5432/postgres
            </pre>
          </div>
        </div>
      </main>
    );
  }
}
