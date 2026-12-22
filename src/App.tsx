import { AppShell } from './app/AppShell';
import { CareerAppProvider } from './app/store';

export default function App() {
  return (
    <CareerAppProvider>
      <AppShell />
    </CareerAppProvider>
  );
}
