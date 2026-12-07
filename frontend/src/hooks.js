import { useCallback, useEffect, useState } from 'react';
import { api } from './campusApi';

// ---------- Data loading ----------

// Loads a GET route once (and again when path changes). setData lets a page update the list after a change.
export function useApi(path) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });

  const reload = useCallback(() => {
    return api(path)
      .then((data) => setState({ data, loading: false, error: '' }))
      .catch((err) => setState((s) => ({ ...s, loading: false, error: err.message })));
  }, [path]);

  useEffect(() => {
    reload();
  }, [reload]);

  const setData = useCallback((update) => {
    setState((s) => ({ ...s, data: typeof update === 'function' ? update(s.data) : update }));
  }, []);

  return { ...state, setData, reload };
}

// Runs a save/delete action and remembers its success message or error
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const run = useCallback(async (action, successMessage) => {
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const result = await action();
      if (successMessage) setMessage(successMessage);
      return result ?? true;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  }, []);

  return { busy, message, error, run, setError, setMessage };
}

// Form state for simple inputs: <input name="title" value={form.title} onChange={change} />
export function useForm(initial) {
  const [form, setForm] = useState(initial);
  const change = (e) => {
    const { name, type, value, checked } = e.target;
    setForm((f) => ({ ...f, [name]: type === 'checkbox' ? checked : value }));
  };
  return [form, change, () => setForm(initial), setForm];
}
