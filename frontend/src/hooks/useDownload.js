import { useState } from 'react';
import { getErrorMessage } from '../utils/errors.js';
import { useToast } from './useToast.js';

// Runs one download at a time. `busy` holds the name of the running one,
// so the matching button can show its loading state.
export function useDownload() {
  const toast = useToast();
  const [busy, setBusy] = useState('');

  const run = async (name, action) => {
    if (busy) return;
    setBusy(name);
    try {
      await action();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy('');
    }
  };

  return { busy, run };
}
