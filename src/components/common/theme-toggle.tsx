import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useHydrated } from '@/hooks/use-hydrated';
import { getStoredTheme, setStoredTheme, type Theme } from '@/lib/storage';

interface Props {
  label: string;
  light: string;
  dark: string;
}

const themeChangeEvent = 'foco-theme-change';

function subscribeToTheme(onChange: () => void) {
  window.addEventListener(themeChangeEvent, onChange);
  return () => window.removeEventListener(themeChangeEvent, onChange);
}

function getThemeSnapshot(): Theme {
  return (
    getStoredTheme() ?? (document.documentElement.classList.contains('dark') ? 'dark' : 'light')
  );
}

function getServerThemeSnapshot(): Theme {
  return 'light';
}

function isTheme(value: string | undefined): value is Theme {
  return value === 'light' || value === 'dark';
}

export function ThemeToggle({ label, light, dark }: Props) {
  const theme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);
  const isHydrated = useHydrated();

  function handleValueChange(groupValue: string[]) {
    const selectedTheme = groupValue[0];
    if (!isTheme(selectedTheme)) {
      return;
    }

    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.classList.toggle('dark', selectedTheme === 'dark');
    setStoredTheme(selectedTheme);
    window.dispatchEvent(new Event(themeChangeEvent));
    requestAnimationFrame(() => {
      // Read the token in the same style flush that settles the theme, so no extra flush starts transitions.
      const themeColor = getComputedStyle(root).getPropertyValue('--theme-color').trim();
      if (themeColor) {
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
      }
      root.classList.remove('theme-switching');
    });
  }

  return (
    <ToggleGroup
      aria-label={label}
      multiple={false}
      value={[theme]}
      onValueChange={handleValueChange}
      className="rounded-md border border-border bg-muted p-0.5"
    >
      <ToggleGroupItem
        value="light"
        {...(!isHydrated ? { tabIndex: 0 } : {})}
        className="min-h-7 min-w-7 gap-1.5 rounded-sm border border-transparent px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-background aria-pressed:border-border aria-pressed:bg-background aria-pressed:text-foreground not-focus-visible:aria-pressed:shadow-xs sm:min-w-24 forced-colors:not-focus-visible:aria-pressed:outline-1 forced-colors:not-focus-visible:aria-pressed:outline-current forced-colors:not-focus-visible:aria-pressed:outline-solid"
      >
        <Sun aria-hidden="true" className="size-3.5" />
        <span className="sr-only sm:not-sr-only">{light}</span>
      </ToggleGroupItem>
      <ToggleGroupItem
        value="dark"
        className="min-h-7 min-w-7 gap-1.5 rounded-sm border border-transparent px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-background aria-pressed:border-border aria-pressed:bg-background aria-pressed:text-foreground not-focus-visible:aria-pressed:shadow-xs sm:min-w-24 forced-colors:not-focus-visible:aria-pressed:outline-1 forced-colors:not-focus-visible:aria-pressed:outline-current forced-colors:not-focus-visible:aria-pressed:outline-solid"
      >
        <Moon aria-hidden="true" className="size-3.5" />
        <span className="sr-only sm:not-sr-only">{dark}</span>
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
