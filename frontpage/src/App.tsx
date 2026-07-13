import { AppRouter } from './router';
import { useAutoRefresh } from '@/hooks/useAutoRefresh';

function App() {
  useAutoRefresh();   // schedules background refreshes per user preference
  return <AppRouter />;
}

export default App;
