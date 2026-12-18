import { useState } from 'react';
import { Button, IconButton } from '../../components/Button';
import { DataTable } from '../../components/DataTable';
import { FilePicker } from '../../components/FormFields';
import { ConfirmDialog } from '../../components/Modal';
import { SidebarIcon } from '../../components/SidebarIcon';
import { Alert, Loadable } from '../../components/States';
import { toast } from '../../components/ToastNotification';
import { useAsync } from '../../hooks/useAsync';
import { useProject } from '../../hooks/useProject';
import { errorMessage } from '../../services/apiClient';
import { attachmentApi } from '../../services/attachmentService';
import { formatDateTime, formatSize } from '../../utils/format';
import { fileError } from '../../validation/schemas';

export function AttachmentsPanel({ ticket, onChanged }) {
  const { projectId, can, me } = useProject();
  const state = useAsync(() => attachmentApi.list(projectId, ticket.id), [projectId, ticket.id]);
  const [files, setFiles] = useState([]);
  const [progress, setProgress] = useState(null);
  const [errors, setErrors] = useState([]);
  const [removing, setRemoving] = useState(null);
  const open = ticket.status !== 'CLOSED';

  const upload = async () => {
    const failed = [];
    const messages = [];
    for (const file of files) {
      setProgress({ name: file.name, percent: 0 });
      try {
        await attachmentApi.upload(projectId, ticket.id, file, (percent) => setProgress({ name: file.name, percent }));
      } catch (e) {
        failed.push(file);
        messages.push(`${file.name}: ${errorMessage(e)}`);
      }
    }
    setProgress(null);
    setFiles(failed);
    setErrors(messages);
    if (failed.length < files.length) { toast.success('Upload complete'); void state.reload(); onChanged(); }
  };

  return (
    <div className="stack">
      {open && can('ATTACHMENT_UPLOAD') && (
        <div className="card card-body file-picker">
          <FilePicker files={files} onChange={(f) => { setFiles(f); setErrors([]); }} />
          {errors.map((m) => <Alert key={m} type="error">{m}</Alert>)}
          {progress && <><span className="small">{progress.name} — {progress.percent}%</span><progress className="progress" max="100" value={progress.percent} /></>}
          {files.length > 0 && <Button variant="primary" icon="⇪" disabled={!!progress || files.some(fileError)} onClick={upload}>Upload {files.length} file(s)</Button>}
        </div>
      )}
      <Loadable state={state}>{(rows) => (
        <DataTable rows={rows} emptyMessage="No attachments" exportName={`${ticket.ticketNumber} attachments`} columns={[
          { field: 'fileName', headerName: 'File name', minWidth: 200 },
          { field: 'mimeType', headerName: 'Type', width: 150 },
          { field: 'fileSize', headerName: 'Size', width: 100, valueFormatter: (v) => formatSize(v) },
          { field: 'uploadedBy', headerName: 'Uploaded by', width: 160, valueGetter: (_, r) => r.uploadedBy.name },
          { field: 'uploadedDate', headerName: 'Uploaded', width: 175, valueFormatter: (v) => formatDateTime(v) },
          { field: 'actions', headerName: 'Actions', renderCell: ({ row }) => (
            <>
              <IconButton label={`Download ${row.fileName}`} symbol="⤓" onClick={() => attachmentApi.download(projectId, row).catch((e) => toast.error(errorMessage(e)))} />
              {open && (can('ATTACHMENT_DELETE') || row.uploadedBy.id === me.id) && (
                <IconButton label={`Delete ${row.fileName}`} symbol={<SidebarIcon name="trash" size={16} />} onClick={() => setRemoving(row)} />)}
            </>) },
        ]} />
      )}</Loadable>
      {removing && <ConfirmDialog title="Delete attachment" confirmLabel="Delete" message={`Delete ${removing.fileName}?`} onClose={() => setRemoving(null)}
        onConfirm={async () => { await attachmentApi.remove(projectId, removing.id); toast.success('Attachment deleted'); void state.reload(); onChanged(); }} />}
    </div>
  );
}
