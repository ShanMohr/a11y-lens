import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Button, IconButton } from './Button';
import { Callout, Slider, Switch } from './Controls';

describe('Switch', () => {
  it('is a labelled switch that toggles with mouse and keyboard', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Switch label="All sites" description="Skip prompts" checked={false} onChange={onChange} />,
    );
    const control = screen.getByRole('switch', { name: 'All sites' });
    expect(control).toHaveAccessibleDescription('Skip prompts');
    expect(control).toHaveAttribute('aria-checked', 'false');
    await user.click(control);
    expect(onChange).toHaveBeenLastCalledWith(true);
    control.focus();
    await user.keyboard(' ');
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});

describe('Slider', () => {
  it('labels the range and announces a formatted value', () => {
    const onChange = vi.fn();
    render(
      <Slider
        label="Intensity"
        value={0.5}
        min={0}
        max={1}
        step={0.1}
        format={(v) => `${v * 100}%`}
        onChange={onChange}
      />,
    );
    const slider = screen.getByRole('slider', { name: 'Intensity' });
    expect(slider).toHaveAttribute('aria-valuetext', '50%');
    fireEvent.change(slider, { target: { value: '0.8' } });
    expect(onChange).toHaveBeenCalledWith(0.8);
  });
});

describe('Buttons', () => {
  it('marks busy buttons and disables them', () => {
    render(<Button busy>Scan</Button>);
    const button = screen.getByRole('button', { name: 'Scan' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it('gives icon buttons an accessible name', () => {
    render(<IconButton icon="settings" label="Open settings" />);
    expect(screen.getByRole('button', { name: 'Open settings' })).toBeInTheDocument();
  });
});

describe('Callout', () => {
  it('is a region named by its heading', () => {
    render(
      <Callout icon="info" title="Heads up">
        Body
      </Callout>,
    );
    expect(screen.getByRole('region', { name: 'Heads up' })).toHaveTextContent('Body');
  });
});
