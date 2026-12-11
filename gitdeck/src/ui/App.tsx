import { Box, Text, useApp, useInput, useWindowSize } from 'ink';
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { GitHubInfo } from '../adapters/github.js';
import { browserCommand, editorCommand, type Command } from '../adapters/open.js';
import { filterRepos, isDirty, sortRepos } from '../domain/rules.js';
import type { CiState, Repository } from '../domain/types.js';
import { ciOf, LOCAL_MS, type Store } from '../services/store.js';

export interface Actions {
  /** Runs a program that takes over the terminal. */
  editor(command: Command): Promise<void>;
  browser(command: Command): Promise<void>;
}

const CI: Record<CiState, { text: string; color: string }> = {
  passing: { text: 'CI passing', color: 'green' },
  failing: { text: 'CI failing', color: 'red' },
  running: { text: 'CI running', color: 'yellow' },
  none: { text: 'no CI runs', color: 'gray' },
};

export function mark(r: Repository, ci: CiState): { text: string; color: string } {
  if (r.scanError || ci === 'failing') return { text: '✗', color: 'red' };
  const s = r.status!;
  const changes = s.staged + s.unstaged + s.untracked + s.conflicts;
  const parts = [changes && `●${changes}`, s.ahead && `↑${s.ahead}`, s.behind && `↓${s.behind}`].filter(Boolean);
  return parts.length ? { text: parts.join(' '), color: 'yellow' } : { text: '✓', color: 'green' };
}

const age = (at: number, now = Date.now()) => {
  const minutes = Math.max(0, Math.floor((now - at) / 60_000));
  if (minutes < 60) return `${minutes}m`;
  return minutes < 1440 ? `${Math.floor(minutes / 60)}h` : `${Math.floor(minutes / 1440)}d`;
};

const Line = ({ children, ...props }: React.ComponentProps<typeof Text>) => (
  <Text wrap="truncate-end" {...props}>{children}</Text>
);

function Details({ repo, info, rows }: { repo: Repository; info: GitHubInfo | undefined; rows: number }) {
  const s = repo.status;
  if (!s) return <Box flexDirection="column"><Line bold>{repo.name}</Line><Line color="red">{repo.scanError}</Line></Box>;
  const lines = [
    <Line key="title" bold>{repo.name}  <Text color="cyan">{s.branch ?? '(detached)'}</Text></Line>,
    <Line key="path" dimColor>{repo.path}</Line>,
    <Line key="status">
      staged {s.staged}  changed {s.unstaged}  untracked {s.untracked}{s.conflicts ? `  conflicts ${s.conflicts}` : ''}
    </Line>,
    <Line key="sync">{s.ahead === null ? 'no upstream' : `↑${s.ahead} to push  ↓${s.behind} to pull (as of last fetch)`}</Line>,
  ];
  if (!repo.slug) lines.push(<Line key="gh" dimColor>not a GitHub repo</Line>);
  else if (!info) lines.push(<Line key="gh" dimColor>loading GitHub...</Line>);
  else if (!info.ok) lines.push(<Line key="gh" color="yellow">{info.reason}</Line>);
  else {
    lines.push(<Line key="ci" color={CI[info.ci].color}>{CI[info.ci].text}  <Text color="white">{info.pulls.length} open PR(s)</Text></Line>);
    for (const p of info.pulls.slice(0, 3)) lines.push(<Line key={`pr${p.number}`}>  #{p.number} {p.draft ? '[draft] ' : ''}{p.title}</Line>);
  }
  lines.push(<Line key="head" bold>Recent commits</Line>);
  if (!repo.commits.length) lines.push(<Line key="empty" dimColor>  none yet</Line>);
  for (const [i, c] of repo.commits.entries()) {
    lines.push(<Line key={`c${i}`}>  <Text color="yellow">{c.shortHash}</Text> {c.subject} <Text dimColor>{age(c.committedAt)}</Text></Line>);
  }
  return <Box flexDirection="column">{lines.slice(0, Math.max(1, rows))}</Box>;
}

export function App({ store, actions, size }: { store: Store; actions: Actions; size?: { columns: number; rows: number } }) {
  const { exit, suspendTerminal } = useApp();
  const window = useWindowSize();
  const { columns, rows } = size ?? window;
  const snapshot = useSyncExternalStore(store.subscribe, store.get);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [dirtyOnly, setDirtyOnly] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    void store.refresh();
    const timer = setInterval(() => void store.refresh(), LOCAL_MS);
    return () => clearInterval(timer);
  }, [store]);

  const info = (r: Repository) => store.githubFor(snapshot, r);
  const list = filterRepos(sortRepos(snapshot.repos, (r) => ciOf(info(r))), query, dirtyOnly);
  const index = Math.max(0, list.findIndex((r) => r.id === selected));
  const current = list[index];

  // Follow the same repo when sorting changes; before any key press, follow the top row.
  const move = (step: number) => setSelected(list[Math.min(list.length - 1, Math.max(0, index + step))]?.id ?? null);

  const attempt = async (action: () => Promise<void>) => {
    setMessage('');
    try {
      await action();
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  useInput((input, key) => {
    if (searching) {
      if (key.return) setSearching(false);
      else if (key.escape) {
        setSearching(false);
        setQuery('');
      } else if (key.backspace || key.delete) setQuery((q) => q.slice(0, -1));
      else if (key.upArrow) move(-1);
      else if (key.downArrow) move(1);
      else if (input && !key.ctrl && !key.meta) setQuery((q) => q + input.replace(/\p{Cc}/gu, ''));
      return;
    }
    if (input === 'q') exit();
    else if (key.upArrow || input === 'k') move(-1);
    else if (key.downArrow || input === 'j') move(1);
    else if (input === '/') setSearching(true);
    else if (key.escape) setQuery('');
    else if (input === 'd') setDirtyOnly((v) => !v);
    else if (input === 'r') void store.refresh(true);
    else if (input === 'o' && current) void attempt(async () => {
      const command = editorCommand(current.path);
      await suspendTerminal(() => actions.editor(command));
      void store.refresh();
    });
    else if (input === 'b' && current) {
      const gh = info(current);
      const pr = gh?.ok ? gh.pulls.find((p) => p.branch === current.status?.branch) : undefined;
      if (!current.slug) setMessage('not a GitHub repo');
      else void attempt(async () => actions.browser(browserCommand(pr?.url ?? `https://github.com/${current.slug}`)));
    }
  });

  const narrow = columns < 80;
  const body = Math.max(3, rows - 5);
  const listRows = narrow ? Math.max(3, Math.floor(body / 2)) : body;
  const start = Math.max(0, Math.min(index - Math.floor(listRows / 2), list.length - listRows));
  const listWidth = narrow ? columns - 1 : Math.min(40, Math.floor(columns * 0.4));
  const empty = snapshot.repos.length ? 'no match' : snapshot.scanning ? 'scanning...' : 'no repos: gitdeck add <folder>';

  return (
    <Box flexDirection="column" width={columns - 1}>
      <Line bold color="cyan">
        gitdeck  <Text color="white">{list.length}/{snapshot.repos.length} repos{dirtyOnly ? '  [dirty only]' : ''}{snapshot.scanning ? '  ⟳' : ''}</Text>
      </Line>
      <Line>{searching || query ? `/${query}${searching ? '█' : ''}` : ' '}</Line>
      <Box flexDirection={narrow ? 'column' : 'row'}>
        <Box flexDirection="column" width={listWidth} flexShrink={0}>
          {!list.length && <Line dimColor>{empty}</Line>}
          {list.slice(start, start + listRows).map((r) => {
            const m = mark(r, ciOf(info(r)));
            const active = r.id === current?.id;
            return (
              <Box key={r.id} justifyContent="space-between" paddingRight={1}>
                <Line inverse={active} bold={isDirty(r)}>{active ? '>' : ' '} {r.name}</Line>
                <Box flexShrink={0} marginLeft={1}><Text color={m.color}>{m.text}</Text></Box>
              </Box>
            );
          })}
        </Box>
        <Box flexDirection="column" flexGrow={1} paddingLeft={narrow ? 0 : 2}>
          {current && <Details repo={current} info={info(current)} rows={narrow ? body - listRows : body} />}
        </Box>
      </Box>
      {(message || snapshot.error) && <Line color="red">{message || snapshot.error}</Line>}
      <Line dimColor>↑↓/jk move  / search  d dirty  o editor  b browser  r refresh  q quit</Line>
    </Box>
  );
}
