import { useCallback, useState } from 'react';
import { fileProblem } from '@/utils/validation';

/** Holds a chosen file with its validation message and a key that resets the input. */
export function useFileInput(rules) {
  const [state, setState] = useState({ file: null, error: '', key: 0 });
  const select = useCallback((file) => setState((old) => {
    const error = fileProblem(file, rules);
    return { ...old, file: error ? null : file, error: error ?? '' };
  }), [rules]);
  const reset = useCallback(() => setState((old) => ({ file: null, error: '', key: old.key + 1 })), []);
  const fail = useCallback((error) => setState((old) => ({ ...old, error })), []);
  return { ...state, select, reset, fail };
}
