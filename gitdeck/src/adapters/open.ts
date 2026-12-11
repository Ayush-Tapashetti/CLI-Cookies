import { AppError } from '../errors.js';

export interface Command { file: string; args: string[] }

/** The path is always one argument, whatever characters it contains. */
export function editorCommand(path: string, env = process.env): Command {
  const [file, ...args] = (env.VISUAL || env.EDITOR || '').trim().split(/\s+/);
  if (!file) throw new AppError('NoEditor', 'set $VISUAL or $EDITOR first');
  return { file, args: [...args, path] };
}

export function browserCommand(url: string): Command {
  if (!/^https:\/\/github\.com\/[\w./-]+$/.test(url)) throw new AppError('BadUrl', 'only github.com links can be opened');
  return { file: 'xdg-open', args: [url] };
}
