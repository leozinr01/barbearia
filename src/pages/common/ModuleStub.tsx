import { Hammer } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';

/**
 * Placeholder HONESTO para módulos ainda em desenvolvimento.
 * Usado durante a construção progressiva — será substituído pela tela real.
 */
export function ModuleStub({ title, subtitle, note }: { title: string; subtitle?: string; note?: string }) {
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <div className="card flex flex-col items-center justify-center gap-3 p-12 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-gold-500/10 text-gold-400">
          <Hammer className="h-6 w-6" />
        </span>
        <p className="font-semibold">Módulo em desenvolvimento</p>
        <p className="max-w-md text-sm text-white/50">
          {note ?? 'Esta área está sendo construída e será conectada ao Supabase na próxima etapa.'}
        </p>
      </div>
    </div>
  );
}
