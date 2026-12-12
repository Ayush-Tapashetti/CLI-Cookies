export type ErrorCode = 'UnknownEvent' | 'ClockWentBackwards' | 'IllegalTransition' | 'CorruptData' | 'NoPet' | 'BadFile' | 'NoTmux';

export class AppError extends Error {
  constructor(readonly code: ErrorCode, message: string) {
    super(message);
    this.name = 'AppError';
  }
}
