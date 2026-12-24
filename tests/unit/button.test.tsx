import { render, screen } from '@testing-library/react';
import { cn } from 'cn';
import { describe, expect, it } from 'vitest';

import { Button, buttonVariants } from '../../src/components/ui/button';

const variants = ['default', 'outline', 'secondary', 'ghost', 'destructive', 'link'] as const;

describe('Button as the shadcn CLI delivers it', () => {
  it.each(variants)('adds nothing of its own to the %s variant', (variant) => {
    const label = `Action ${variant}`;
    render(<Button variant={variant}>{label}</Button>);
    const button = screen.getByRole('button', { name: label });

    // Focus and transitions are fixed in src/styles/focus.css, not in the primitive.
    expect(button.getAttribute('data-slot')).toBe('button');
    expect(button.className).toBe(cn(buttonVariants({ variant })));
    expect(button.className.split(/\s+/)).toContain('focus-visible:ring-3');
  });
});

describe('Button transition classes', () => {
  it('lets consumers replace the primitive transition', () => {
    render(<Button className="transition-none">Download report</Button>);
    const classes = screen.getByRole('button', { name: 'Download report' }).className.split(/\s+/);

    expect(classes).toContain('transition-none');
    expect(classes).not.toContain('transition-all');
  });
});
