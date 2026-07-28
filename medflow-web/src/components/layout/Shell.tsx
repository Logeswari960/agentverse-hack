import Sidebar from './Sidebar';
import { useStore } from '../../store';
import { ErrorBanner } from './UI';

export default function Shell({ children }: { children: React.ReactNode }) {
  const { error, clearError } = useStore();
  return (
    <div className="flex min-h-screen bg-gray-950 text-gray-100">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-6 py-8">
          {error && <ErrorBanner message={error} onClose={clearError} />}
          {children}
        </div>
      </main>
    </div>
  );
}
