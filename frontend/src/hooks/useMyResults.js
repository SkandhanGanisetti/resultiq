import { useEffect, useState } from 'react';
import { getMyResultDetail, getMyResults } from '../api/me.js';
import { getErrorMessage } from '../utils/errors.js';

// Loads the student's list of published exams, then the details of the selected one.
export function useMyResults() {
  const [overview, setOverview] = useState(null);
  const [examId, setExamId] = useState('');
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [detailLoading, setDetailLoading] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError('');
    getMyResults()
      .then((result) => {
        if (cancelled) return;
        setOverview(result);
        const latest = result.exams[result.exams.length - 1];
        setExamId((current) => current || (latest ? String(latest.exam.id) : ''));
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!examId) {
      setDetail(null);
      return undefined;
    }
    let cancelled = false;
    setDetailLoading(true);
    setError('');
    getMyResultDetail(examId)
      .then((result) => {
        if (!cancelled) setDetail(result);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [examId]);

  return { overview, examId, setExamId, detail, error, detailLoading, retry: () => setReloadKey((key) => key + 1) };
}
