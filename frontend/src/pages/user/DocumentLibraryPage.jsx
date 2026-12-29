import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import {
  Box,
  Typography,
  Paper,
  Grid,
  TextField,
  MenuItem,
  Button,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  Alert,
  CircularProgress,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import { listDocuments, uploadDocument } from '../../api/documentsApi';

const STATUS_COLORS = {
  indexed: 'success',
  processing: 'warning',
  pending: 'default',
  failed: 'error',
};

export default function DocumentLibraryPage() {
  const canEdit = useSelector((state) =>
    state.auth.user?.roles?.some((r) => r === 'analyst' || r === 'admin')
  );
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [regulator, setRegulator] = useState('RBI');
  const [documentType, setDocumentType] = useState('Circular');
  const [versionNumber, setVersionNumber] = useState('2026');

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const data = await listDocuments();
      setDocuments(data);
    } catch {
      setError('Failed to load documents from the backend.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    listDocuments()
      .then((data) => {
        if (active) setDocuments(data);
      })
      .catch(() => {
        if (active) setError('Failed to load documents from the backend.');
      });
    return () => {
      active = false;
    };
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file || !title.trim()) {
      setError('Please select a PDF/DOCX file and enter a document title.');
      return;
    }

    setError('');
    setSuccess('');
    setUploading(true);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title.trim());
    formData.append('regulator', regulator);
    formData.append('document_type', documentType);
    formData.append('version_number', versionNumber.trim() || 'v1.0');

    try {
      const res = await uploadDocument(formData);
      setSuccess(`Indexed successfully (${res.chunks_indexed} chunks stored).`);
      setFile(null);
      setTitle('');
      fetchDocs();
    } catch (err) {
      setError(err.response?.data?.detail || 'Document upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Document Library
      </Typography>

      {!canEdit && (
        <Alert severity="info" sx={{ mb: 3 }}>
          You are signed in as a Viewer (read-only). Uploading and indexing documents requires an Analyst or Admin role.
        </Alert>
      )}

      {canEdit && (
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" fontWeight={600} gutterBottom>
          Upload & Index Regulatory Document
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        {success && <Alert severity="success" sx={{ mb: 2 }}>{success}</Alert>}

        <Box component="form" onSubmit={handleUpload}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                size="small"
                label="Document Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </Grid>
            <Grid item xs={6} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Regulator"
                value={regulator}
                onChange={(e) => setRegulator(e.target.value)}
              >
                <MenuItem value="RBI">RBI</MenuItem>
                <MenuItem value="FATF">FATF</MenuItem>
                <MenuItem value="Internal">Internal</MenuItem>
                <MenuItem value="Other">Other</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={6} md={2}>
              <TextField
                select
                fullWidth
                size="small"
                label="Type"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
              >
                <MenuItem value="Circular">Circular</MenuItem>
                <MenuItem value="Policy">Policy</MenuItem>
                <MenuItem value="SOP">SOP</MenuItem>
                <MenuItem value="Guideline">Guideline</MenuItem>
              </TextField>
            </Grid>
            <Grid item xs={6} md={1.5}>
              <TextField
                fullWidth
                size="small"
                label="Version"
                value={versionNumber}
                onChange={(e) => setVersionNumber(e.target.value)}
              />
            </Grid>
            <Grid item xs={6} md={2.5}>
              <Button
                variant="outlined"
                component="label"
                fullWidth
                startIcon={<UploadFileIcon />}
              >
                {file ? file.name.slice(0, 18) : 'Choose PDF/DOCX'}
                <input
                  type="file"
                  hidden
                  accept=".pdf,.docx"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </Button>
            </Grid>
            <Grid item xs={12}>
              <Button
                type="submit"
                variant="contained"
                disabled={uploading}
                startIcon={uploading ? <CircularProgress size={18} color="inherit" /> : null}
              >
                {uploading ? 'Processing & Indexing...' : 'Upload & Index'}
              </Button>
            </Grid>
          </Grid>
        </Box>
      </Paper>
      )}

      <Paper sx={{ p: 2 }}>
        <Typography variant="h6" fontWeight={600} sx={{ mb: 2, px: 1 }}>
          Indexed Documents
        </Typography>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Regulator</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Version</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {documents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                    No documents indexed yet. Upload a PDF or DOCX above.
                  </TableCell>
                </TableRow>
              ) : (
                documents.map((doc) => {
                  const latest = doc.versions?.[doc.versions.length - 1];
                  return (
                    <TableRow key={doc.id}>
                      <TableCell>{doc.title}</TableCell>
                      <TableCell>{doc.regulator}</TableCell>
                      <TableCell>{doc.document_type}</TableCell>
                      <TableCell>{latest?.version_number || 'N/A'}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          label={latest?.processing_status || 'unknown'}
                          color={STATUS_COLORS[latest?.processing_status] || 'default'}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </Paper>
    </Box>
  );
}
