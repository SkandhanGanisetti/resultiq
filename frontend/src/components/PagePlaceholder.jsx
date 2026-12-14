import { Construction } from 'lucide-react';

// Temporary content for screens that are built in later phases.
export default function PagePlaceholder({ title, description }) {
  return (
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-line bg-surface px-6 py-16 text-center">
        <Construction className="h-8 w-8 text-muted" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium">This screen is coming soon</p>
        <p className="mt-1 max-w-md text-sm text-muted">{description}</p>
      </div>
    </div>
  );
}
