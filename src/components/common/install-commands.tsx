import { useCallback, useId, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { CodeBlock, CodeBlockContent, CodeBlockHeader } from '@/components/ui/code-block';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCopyFeedback } from '@/hooks/use-copy-feedback';
import { useHydrated } from '@/hooks/use-hydrated';
import { useOverflowObserver } from '@/hooks/use-overflow-observer';
import { hasHorizontalOverflow } from '@/lib/overflow';

type Method = 'cli' | 'claude';

interface Labels {
  copy: string;
  copied: string;
  selectAndCopy: string;
  tabsLabel: string;
  cliTab: string;
  claudeTab: string;
  copyCommand: string;
  of: string;
  claudeHint: string;
}

interface Props {
  labels: Labels;
}

export const installCommands = {
  cli: ['npx skills add C3SC0-V4113/where-is-the-focus'],
  claude: ['/plugin marketplace add C3SC0-V4113/where-is-the-focus', '/plugin install focus@focus'],
} as const satisfies Record<Method, readonly string[]>;

const tabClass =
  'flex-none rounded-sm px-3 font-mono text-code-dim hover:text-code-fg dark:hover:text-code-fg max-sm:min-w-0 max-sm:shrink max-sm:wrap-anywhere max-sm:whitespace-normal dark:text-code-dim data-active:border-transparent data-active:bg-code-fg/10 data-active:text-code-fg dark:data-active:border-transparent dark:data-active:bg-code-fg/10 dark:data-active:text-code-fg';

const methods: Method[] = ['cli', 'claude'];

function rowId(method: Method, index: number) {
  return `${method}-${index}`;
}

export function InstallCommands({ labels }: Props) {
  const isHydrated = useHydrated();
  const uid = useId();
  // Own state on purpose: the CSS/Tailwind preference of the code examples is not shared.
  const [method, setMethod] = useState<Method>('cli');
  const nodes = useRef(new Map<string, HTMLPreElement>());
  // Each command stays tabbable until layout confirms that it does not overflow.
  const [overflowing, setOverflowing] = useState<ReadonlySet<string>>(() => new Set());
  const [measured, setMeasured] = useState(false);
  const [copiedRow, setCopiedRow] = useState('');
  const { feedback, copy, clear } = useCopyFeedback(labels);

  const getTargets = useCallback(() => [...nodes.current.values()], []);
  const measure = useCallback(() => {
    const next = new Set<string>();
    for (const [id, node] of nodes.current) {
      if (id.startsWith(`${method}-`) && hasHorizontalOverflow(node)) next.add(id);
    }
    setMeasured(true);
    setOverflowing((current) =>
      current.size === next.size && [...next].every((id) => current.has(id)) ? current : next
    );
  }, [method]);

  useOverflowObserver(getTargets, measure);

  function handleMethodChange(value: string | null) {
    if (value === 'cli' || value === 'claude') {
      // Feedback belongs to the command that was copied, not to the next tab.
      clear();
      setCopiedRow('');
      setMeasured(false);
      setMethod(value);
    }
  }

  function isTabbable(id: string) {
    return id.startsWith(`${method}-`) && (!measured || overflowing.has(id));
  }

  function handleCopy(id: string, command: string) {
    // copy() clears the previous feedback first, so a pending copy never shows the old result.
    setCopiedRow(id);
    return copy(command, nodes.current.get(id) ?? null);
  }

  return (
    <Tabs value={method} onValueChange={handleMethodChange} className="mt-6 min-w-0">
      <CodeBlock
        data-testid="install-block"
        className="rounded-sm border-code-fg/10 bg-code-bg text-code-fg dark:bg-code-bg"
      >
        <CodeBlockHeader className="min-h-12 flex-wrap items-center border-b border-code-fg/10 px-3 py-2">
          <TabsList
            aria-label={labels.tabsLabel}
            activateOnFocus
            variant="default"
            className="max-w-full gap-1 rounded-md bg-code-bg p-0.5 font-mono text-code-dim group-data-horizontal/tabs:h-auto group-data-horizontal/tabs:min-h-8 max-sm:flex-wrap"
          >
            <TabsTrigger
              value="cli"
              {...(!isHydrated && method === 'cli' ? { tabIndex: 0 } : {})}
              className={tabClass}
            >
              {labels.cliTab}
            </TabsTrigger>
            <TabsTrigger
              value="claude"
              {...(!isHydrated && method === 'claude' ? { tabIndex: 0 } : {})}
              className={tabClass}
            >
              {labels.claudeTab}
            </TabsTrigger>
          </TabsList>
          <span className="sr-only" role="status">
            {feedback}
          </span>
        </CodeBlockHeader>
        <div className="grid grid-cols-1">
          {methods.map((value) => (
            <TabsContent
              key={value}
              value={value}
              keepMounted
              hidden={false}
              tabIndex={-1}
              data-focus-release
              aria-hidden={method !== value}
              className="col-start-1 row-start-1 m-0 grid min-w-0 grid-cols-1 content-start gap-2 p-3 aria-hidden:invisible"
            >
              {installCommands[value].map((command, index) => {
                const id = rowId(value, index);
                const active = method === value;
                const showFeedback = Boolean(feedback) && copiedRow === id;
                const total = installCommands[value].length;
                // The name tells the rows apart; the command itself is the description.
                const name =
                  total > 1
                    ? `${labels.copyCommand} ${index + 1} ${labels.of} ${total}`
                    : labels.copyCommand;
                return (
                  <div
                    key={command}
                    data-slot="install-command"
                    className="flex min-w-0 items-center gap-2 max-sm:flex-col max-sm:items-stretch"
                  >
                    <CodeBlockContent
                      ref={(node) => {
                        if (node) nodes.current.set(id, node);
                        else nodes.current.delete(id);
                      }}
                      tabIndex={active && isTabbable(id) ? 0 : -1}
                      data-focus-release
                      id={`${uid}-${id}`}
                      data-testid="install-command"
                      className="min-w-0 flex-1 rounded-sm bg-code-fg/5 px-3 py-2 group-has-data-[slot=code-block-header]/code-block:pt-2"
                    >
                      {command}
                    </CodeBlockContent>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={showFeedback ? undefined : name}
                      aria-describedby={`${uid}-${id}`}
                      className="font-mono text-code-dim hover:bg-code-fg/10 hover:text-code-fg max-sm:self-start dark:text-code-dim"
                      onClick={() => {
                        void handleCopy(id, command);
                      }}
                    >
                      <span>{showFeedback ? feedback : labels.copy}</span>
                    </Button>
                  </div>
                );
              })}
              {value === 'claude' ? (
                <p className="m-0 font-sans text-xs leading-normal text-code-dim">
                  {labels.claudeHint}
                </p>
              ) : null}
            </TabsContent>
          ))}
        </div>
      </CodeBlock>
    </Tabs>
  );
}
