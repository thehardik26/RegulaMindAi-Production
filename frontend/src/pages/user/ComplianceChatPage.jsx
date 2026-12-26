import { useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  TextField,
  Button,
  MenuItem,
  Stack,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  CircularProgress,
  Alert,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { askComplianceQuestion } from '../../api/ragChatApi';

export default function ComplianceChatPage() {
  const [question, setQuestion] = useState('');
  const [regulator, setRegulator] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;

    setError('');
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setQuestion('');
    setLoading(true);

    try {
      const res = await askComplianceQuestion({
        question: trimmed,
        regulator: regulator || null,
        top_k: 5,
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.answer,
          evidenceStatus: res.evidence_status,
          citations: res.citations || [],
        },
      ]);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to get response from RAG API.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 120px)' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h4" fontWeight={700}>
          AI Compliance Chat
        </Typography>
        <TextField
          select
          size="small"
          label="Filter Regulator"
          value={regulator}
          onChange={(e) => setRegulator(e.target.value)}
          sx={{ width: 180 }}
        >
          <MenuItem value="">All Regulators</MenuItem>
          <MenuItem value="RBI">RBI</MenuItem>
          <MenuItem value="FATF">FATF</MenuItem>
          <MenuItem value="Internal">Internal</MenuItem>
        </TextField>
      </Box>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper sx={{ flexGrow: 1, p: 2, overflowY: 'auto', mb: 2 }}>
        <Stack spacing={2}>
          {messages.length === 0 && (
            <Typography color="text.secondary" align="center" sx={{ py: 6 }}>
              Ask a compliance question grounded in your indexed regulatory documents.
            </Typography>
          )}

          {messages.map((msg, idx) => (
            <Box
              key={idx}
              sx={{
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '80%',
                p: 2,
                borderRadius: 2,
                bgcolor: msg.role === 'user' ? 'primary.main' : 'action.hover',
                color: msg.role === 'user' ? 'primary.contrastText' : 'text.primary',
              }}
            >
              {msg.evidenceStatus && (
                <Chip
                  size="small"
                  label={
                    msg.evidenceStatus === 'grounded'
                      ? 'Evidence-Backed'
                      : 'Insufficient Evidence'
                  }
                  color={msg.evidenceStatus === 'grounded' ? 'success' : 'warning'}
                  sx={{ mb: 1 }}
                />
              )}

              <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                {msg.content}
              </Typography>

              {msg.citations?.length > 0 && (
                <Box sx={{ mt: 2 }}>
                  <Accordion disableGutters elevation={0} sx={{ bgcolor: 'background.paper' }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="caption" fontWeight={600}>
                        View {msg.citations.length} Source Citation(s)
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Stack spacing={1.5}>
                        {msg.citations.map((c, cIdx) => (
                          <Paper key={cIdx} variant="outlined" sx={{ p: 1.5 }}>
                            <Typography variant="caption" fontWeight={700} color="primary">
                              [{c.source_label}] {c.document_title} (v{c.version_number})
                            </Typography>
                            <Typography variant="caption" display="block" color="text.secondary">
                              Page: {c.page_number ?? 'N/A'} | Section: {c.section_number}
                            </Typography>
                            <Typography variant="body2" sx={{ mt: 0.5, fontSize: 13 }}>
                              {c.excerpt}
                            </Typography>
                          </Paper>
                        ))}
                      </Stack>
                    </AccordionDetails>
                  </Accordion>
                </Box>
              )}
            </Box>
          ))}

          {loading && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <CircularProgress size={20} />
              <Typography variant="body2" color="text.secondary">
                Searching indexed regulations & generating cited answer...
              </Typography>
            </Box>
          )}
        </Stack>
      </Paper>

      <Box component="form" onSubmit={handleSend} sx={{ display: 'flex', gap: 1 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="e.g., What are the KYC record retention requirements?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          disabled={loading}
        />
        <Button
          type="submit"
          variant="contained"
          endIcon={<SendIcon />}
          disabled={loading || !question.trim()}
        >
          Ask
        </Button>
      </Box>
    </Box>
  );
}
