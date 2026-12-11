export type ErrorCode = 'BadGitOutput' | 'IllegalTransition' | 'BadConfig' | 'BadPath' | 'BadUrl' | 'NoEditor';

export class AppError extends Error {
  constructor(readonly code: ErrorCode, message: string) {
    super(message);
    this.name = 'AppError';
  }
}
