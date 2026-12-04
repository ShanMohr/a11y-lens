import { useId, type ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/* ------------------------------------------------------------------ Switch */

interface SwitchProps {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export function Switch({ label, description, checked, disabled, onChange }: SwitchProps) {
  const id = useId();
  return (
    <div className="al-switch">
      <div className="al-switch__text">
        <span id={`${id}-label`} className="al-switch__label">
          {label}
        </span>
        {description ? (
          <span id={`${id}-desc`} className="al-switch__desc">
            {description}
          </span>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={description ? `${id}-desc` : undefined}
        disabled={disabled}
        className="al-switch__control"
        onClick={() => {
          onChange(!checked);
        }}
      >
        <span className="al-switch__thumb" aria-hidden="true" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ Slider */

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format?: (value: number) => string;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min, max, step = 1, format, onChange }: SliderProps) {
  const id = useId();
  const text = format ? format(value) : String(value);
  return (
    <div className="al-slider">
      <div className="al-slider__row">
        <label htmlFor={id} className="al-slider__label">
          {label}
        </label>
        <output htmlFor={id} className="al-slider__value">
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(e) => {
          onChange(Number(e.currentTarget.value));
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ Badge */

export type Tone = 'neutral' | 'accent' | 'success' | 'critical' | 'serious' | 'moderate' | 'minor';

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`al-badge al-badge--${tone}`}>{children}</span>;
}

/* ------------------------------------------------------------------ Callout */

interface CalloutProps {
  icon: IconName;
  title: string;
  tone?: Tone;
  children?: ReactNode;
  actions?: ReactNode;
  /** Announce politely when the content changes. */
  live?: boolean;
}

export function Callout({ icon, title, tone = 'neutral', children, actions, live }: CalloutProps) {
  const id = useId();
  return (
    <section
      className={`al-callout al-callout--${tone}`}
      aria-live={live ? 'polite' : undefined}
      aria-labelledby={id}
    >
      <span className="al-callout__icon">
        <Icon name={icon} size={18} />
      </span>
      <div className="al-callout__body">
        <h2 id={id} className="al-callout__title">
          {title}
        </h2>
        {children ? <div className="al-callout__text">{children}</div> : null}
        {actions ? <div className="al-callout__actions">{actions}</div> : null}
      </div>
    </section>
  );
}
