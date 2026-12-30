import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { createNotice, deleteNotice, listNotices, updateNotice } from '../../api/notices.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import { NOTICE_CATEGORIES } from '../../utils/notices.js';
import NoticeCard from '../../components/notices/NoticeCard.jsx';
import Alert from '../../components/ui/Alert.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import Input from '../../components/ui/Input.jsx';
import Modal from '../../components/ui/Modal.jsx';
import Select from '../../components/ui/Select.jsx';
import Skeleton from '../../components/ui/Skeleton.jsx';
import Textarea from '../../components/ui/Textarea.jsx';

const schema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(150, 'Title can be at most 150 characters'),
  category: z.string(),
  message: z.string().trim().min(5, 'Message must be at least 5 characters').max(2000, 'Message can be at most 2000 characters'),
  expiresOn: z.string(),
  isPinned: z.boolean(),
});

const blank = { title: '', category: 'general', message: '', expiresOn: '', isPinned: false };

function NoticeModal({ open, notice, onClose, onSaved }) {
  const toast = useToast();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    reset,
    setError,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: blank });

  useEffect(() => {
    if (open) {
      setServerError('');
      reset(
        notice
          ? {
              title: notice.title,
              category: notice.category,
              message: notice.message,
              expiresOn: notice.expiresOn ?? '',
              isPinned: notice.isPinned,
            }
          : blank
      );
    }
  }, [open, notice, reset]);

  const messageLength = watch('message')?.length ?? 0;

  const onSubmit = async (values) => {
    setServerError('');
    const payload = {
      title: values.title.trim(),
      category: values.category,
      message: values.message.trim(),
      isPinned: values.isPinned,
      expiresOn: values.expiresOn || undefined,
    };
    try {
      if (notice) await updateNotice(notice.id, payload);
      else await createNotice(payload);
      toast.success(notice ? 'Notice updated' : 'Notice posted');
      onSaved();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      if (err.response?.status === 400 && Array.isArray(apiErrors)) {
        apiErrors.forEach(({ field, message }) => {
          if (['title', 'category', 'message', 'expiresOn'].includes(field)) setError(field, { message });
        });
      } else {
        setServerError(getErrorMessage(err));
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={notice ? 'Edit notice' : 'Post a notice'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" form="notice-form" loading={isSubmitting}>
            {notice ? 'Save changes' : 'Post notice'}
          </Button>
        </>
      }
    >
      <form id="notice-form" onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        {serverError && <Alert>{serverError}</Alert>}
        <Input label="Title" placeholder="e.g. Mid Term 1 result arrived" error={errors.title?.message} {...register('title')} />
        <Select label="Category" error={errors.category?.message} {...register('category')}>
          {NOTICE_CATEGORIES.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </Select>
        <Textarea
          label="Message"
          placeholder="Write the notice students should read"
          error={errors.message?.message}
          helper={`${messageLength} / 2000`}
          {...register('message')}
        />
        <Input
          label="Show until (optional)"
          type="date"
          helper="After this date the notice disappears for students. Leave it empty to keep it until you delete it."
          error={errors.expiresOn?.message}
          {...register('expiresOn')}
        />
        <label className="flex items-center gap-2.5 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-primary" {...register('isPinned')} />
          Pin to the top of the notice board
        </label>
      </form>
    </Modal>
  );
}

export default function Notices() {
  const toast = useToast();
  const [notices, setNotices] = useState(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [category, setCategory] = useState('');

  const [modal, setModal] = useState({ open: false, notice: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setError('');
    listNotices()
      .then((result) => {
        if (!cancelled) setNotices(result);
      })
      .catch((err) => {
        if (!cancelled) setError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const visible = notices ? notices.filter((notice) => !category || notice.category === category) : [];

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await deleteNotice(deleteTarget.id);
      toast.success('Notice deleted');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Notices</h1>
          <p className="mt-1 text-sm text-muted">Notices you post here appear on every student's notice board.</p>
        </div>
        <Button className="shrink-0 whitespace-nowrap" onClick={() => setModal({ open: true, notice: null })}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Post notice
        </Button>
      </div>

      {notices && notices.length > 0 && (
        <div className="mt-6 max-w-xs">
          <Select aria-label="Category" placeholder="All categories" value={category} onChange={(event) => setCategory(event.target.value)}>
            {NOTICE_CATEGORIES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </div>
      )}

      <div className="mt-4">
        {error && (
          <div className="space-y-3">
            <Alert>{error}</Alert>
            <Button variant="secondary" onClick={reload}>
              Try again
            </Button>
          </div>
        )}

        {!error && !notices && (
          <div className="space-y-3" aria-label="Loading notices">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-32 w-full" />
            ))}
          </div>
        )}

        {!error && notices && notices.length === 0 && (
          <EmptyState
            icon={Megaphone}
            title="No notices yet"
            description="Post a notice, such as a result announcement or a postponed exam, and every student will see it."
            action={
              <Button onClick={() => setModal({ open: true, notice: null })}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Post notice
              </Button>
            }
          />
        )}

        {!error && notices && notices.length > 0 && visible.length === 0 && (
          <EmptyState icon={Megaphone} title="No notices in this category" description="Choose another category." />
        )}

        {!error && visible.length > 0 && (
          <div className="space-y-3">
            {visible.map((notice) => (
              <NoticeCard
                key={notice.id}
                notice={notice}
                actions={
                  <>
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, notice })}
                      className="rounded-md p-2 text-muted hover:bg-soft hover:text-primary"
                      aria-label={`Edit ${notice.title}`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(notice)}
                      className="rounded-md p-2 text-muted hover:bg-danger-light hover:text-danger"
                      aria-label={`Delete ${notice.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </>
                }
              />
            ))}
          </div>
        )}
      </div>

      <NoticeModal
        open={modal.open}
        notice={modal.notice}
        onClose={() => setModal({ open: false, notice: null })}
        onSaved={() => {
          setModal({ open: false, notice: null });
          reload();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete notice"
        message={deleteTarget ? `Delete "${deleteTarget.title}"? Students will no longer see it.` : ''}
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
