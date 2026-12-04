import { siteLabel } from '@core/tabs/tab-context';
import { useCallback, useEffect, useId, useState } from 'react';
import { Button } from '../../components/Button';
import { Switch } from '../../components/Controls';
import {
  ALL_SITES,
  grantedSites,
  onPermissionsChanged,
  removeSite,
  requestSite,
  type ThemePreference,
} from '../../lib/extension';

const REPO = 'https://github.com/ShanMohr/a11y-lens';

interface SettingsViewProps {
  theme: ThemePreference;
  onThemeChange: (theme: ThemePreference) => void;
}

export function SettingsView({ theme, onThemeChange }: SettingsViewProps) {
  return (
    <div className="al-stack al-stack--lg">
      <ThemeSettings theme={theme} onThemeChange={onThemeChange} />
      <SiteAccessSettings />
      <AboutSection />
    </div>
  );
}

function ThemeSettings({ theme, onThemeChange }: SettingsViewProps) {
  const name = useId();
  const options: { value: ThemePreference; label: string }[] = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];
  return (
    <fieldset className="al-fieldset">
      <legend className="eyebrow">Appearance</legend>
      <div className="al-segmented">
        {options.map((o) => (
          <label key={o.value} className="al-segmented__option">
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={theme === o.value}
              onChange={() => {
                onThemeChange(o.value);
              }}
            />
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function patternToOrigin(pattern: string) {
  return pattern.replace(/\/\*$/, '');
}

function SiteAccessSettings() {
  const [sites, setSites] = useState<string[] | null>(null);
  const refresh = useCallback(() => void grantedSites().then(setSites), []);

  useEffect(() => {
    refresh();
    return onPermissionsChanged(refresh);
  }, [refresh]);

  const allSites = sites?.includes(ALL_SITES) ?? false;
  const individual = (sites ?? []).filter((s) => s !== ALL_SITES);

  const toggleAll = async (on: boolean) => {
    if (on) await requestSite(ALL_SITES);
    else await removeSite(ALL_SITES);
    refresh();
  };

  return (
    <section className="al-section" aria-labelledby="access-heading">
      <h2 id="access-heading" className="eyebrow">
        Site access
      </h2>
      <Switch
        label="Allow on all sites"
        description="Skip the per-site prompt. You can turn this off at any time."
        checked={allSites}
        disabled={sites === null}
        onChange={(on) => void toggleAll(on)}
      />
      <div className="al-section__sub">
        <h3 className="al-section__subhead">Allowed sites</h3>
        {individual.length === 0 ? (
          <p className="al-muted">No sites allowed individually.</p>
        ) : (
          <ul className="al-list">
            {individual.map((pattern) => (
              <li key={pattern} className="al-list__item">
                <span className="al-list__text">{siteLabel(patternToOrigin(pattern))}</span>
                <Button
                  variant="danger"
                  icon="trash"
                  aria-label={`Remove access to ${siteLabel(patternToOrigin(pattern))}`}
                  onClick={() => void removeSite(pattern).then(refresh)}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function AboutSection() {
  const version = chrome.runtime.getManifest().version;
  return (
    <section className="al-section" aria-labelledby="about-heading">
      <h2 id="about-heading" className="eyebrow">
        About
      </h2>
      <p>
        A11Y Lens <span className="al-mono">v{version}</span> is open source under the MIT License.
      </p>
      <p className="al-muted">
        Everything runs locally in your browser. A11Y Lens makes no network requests and collects no
        data. Automated checks support, but never replace, manual accessibility testing.
      </p>
      <ul className="al-links">
        <li>
          <a href={REPO} target="_blank" rel="noreferrer">
            Source code
          </a>
        </li>
        <li>
          <a href={`${REPO}/blob/main/docs/privacy-policy.md`} target="_blank" rel="noreferrer">
            Privacy policy
          </a>
        </li>
        <li>
          <a href={`${REPO}/issues/new/choose`} target="_blank" rel="noreferrer">
            Report a problem
          </a>
        </li>
      </ul>
      <p className="al-muted">
        Shortcut: <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>.{' '}
        <button
          type="button"
          className="al-link-btn"
          onClick={() => void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })}
        >
          Change shortcut
        </button>
      </p>
    </section>
  );
}
