import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

let previousContainer: HTMLElement;

describe('React Testing Library isolation', () => {
  it('renders into a container attached to the document', () => {
    previousContainer = render(<button type="button">Fixture</button>).container;
    expect(previousContainer.isConnected).toBe(true);
  });

  it('removes the previous container after the test', () => {
    expect(previousContainer.isConnected).toBe(false);
  });
});
