import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { importMarksCsv } from '../../api/marks.js';
import { useToast } from '../../hooks/useToast.js';
import { getErrorMessage } from '../../utils/errors.js';
import { buildTemplateCsv, downloadTextFile, readFileAsText } from '../../utils/marks.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';

export default function CsvImportModal({ open, examId, sheet, onClose, onImported }) {
  const toast = useToast();
  const [fileName, setFileName] = useState('');
  const [csvText, setCsvText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [rowErrors, setRowErrors] = useState([]);

  useEffect(() => {
    if (open) {
      setFileName('');
      setCsvText('');
      setMessage('');
      setRowErrors([]);
    }
  }, [open]);

  const downloadTemplate = () => {
    const safeName = sheet.exam.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    downloadTextFile(`marks-template-${safeName}.csv`, buildTemplateCsv(sheet));
  };

  const onFileChange = async (event) => {
    const file = event.target.files?.[0];
    setMessage('');
    setRowErrors([]);
    if (!file) return;
    try {
      setCsvText(await readFileAsText(file));
      setFileName(file.name);
    } catch (err) {
      setCsvText('');
      setFileName('');
      setMessage(err.message);
    }
  };

  const upload = async () => {
    setUploading(true);
    setMessage('');
    setRowErrors([]);
    try {
      const result = await importMarksCsv(examId, csvText);
      toast.success(`Imported ${result.saved} marks for ${result.students} students`);
      onImported();
    } catch (err) {
      setMessage(getErrorMessage(err));
      const errors = err.response?.data?.errors;
      if (Array.isArray(errors)) setRowErrors(errors);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={uploading ? () => {} : onClose}
      title="Upload marks from a CSV file"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={uploading}>
            Cancel
          </Button>
          <Button onClick={upload} loading={uploading} disabled={!csvText}>
            Upload marks
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-sm">
        <ol className="list-decimal space-y-1 pl-5 text-muted">
          <li>Download the template. It lists the students you have loaded and one column per subject.</li>
          <li>Fill in the marks. Write AB for an absent student. Leave a cell empty to keep the current value.</li>
          <li>Upload the file. If any row has a problem, nothing is saved and you see what to fix.</li>
        </ol>

        <Button variant="secondary" onClick={downloadTemplate}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Download template
        </Button>

        <div>
          <label htmlFor="marks-csv-file" className="mb-1.5 block font-medium">
            CSV file
          </label>
          <input
            id="marks-csv-file"
            type="file"
            accept=".csv,text/csv"
            onChange={onFileChange}
            className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-line file:bg-surface file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-50"
          />
          {fileName && <p className="mt-1.5 text-xs text-muted">Selected: {fileName}</p>}
        </div>

        {message && <Alert>{message}</Alert>}

        {rowErrors.length > 0 && (
          <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-danger/30 bg-danger-light p-3 text-xs text-danger">
            {rowErrors.map((error, index) => (
              <li key={`${error.row}-${error.column}-${index}`}>
                {error.row ? `Row ${error.row}` : 'File'}
                {error.column ? ` · ${error.column}` : ''}: {error.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}
