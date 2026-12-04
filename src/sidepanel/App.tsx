import { useState } from 'react';
import { AnnouncerProvider } from './components/Announcer';
import { Callout } from './components/Controls';
import { LogoMark, Wordmark } from './components/Logo';
import { Tabs } from './components/Tabs';
import { ScanView } from './features/scan/ScanView';
import { PageView } from './features/site/PageView';
import { SettingsView } from './features/settings/SettingsView';
import { useTabContext } from './hooks/useTabContext';
import { useTheme } from './hooks/useTheme';

type View = 'scan' | 'settings';

export function App() {
  const { preference, setPreference } = useTheme();
  const { state, refresh } = useTabContext();
  const [view, setView] = useState<View>('scan');

  const page =
    state.status === 'loading' ? (
      <p role="status" className="al-muted">
        Checking this tab…
      </p>
    ) : state.status === 'error' ? (
      <Callout icon="alert" tone="critical" title="Something went wrong">
        <p>{state.error.message}</p>
      </Callout>
    ) : (
      <PageView context={state.context} onAccessChanged={() => void refresh()}>
        {/* Keyed by tab so each tab starts with fresh scan state. */}
        <ScanView key={state.context.tabId} context={state.context} />
      </PageView>
    );

  return (
    <AnnouncerProvider>
      <div className="al-app">
        <header className="al-header">
          <LogoMark size={26} />
          <h1 className="al-header__title">
            <Wordmark />
          </h1>
        </header>
        <main className="al-main">
          <Tabs
            label="A11Y Lens"
            selected={view}
            onSelect={setView}
            items={[
              { id: 'scan', label: 'Scan', panel: page },
              {
                id: 'settings',
                label: 'Settings',
                panel: <SettingsView theme={preference} onThemeChange={setPreference} />,
              },
            ]}
          />
        </main>
      </div>
    </AnnouncerProvider>
  );
}
