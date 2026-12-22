import { useEffect, useRef, useState } from "react";

import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider,
  LinearProgress, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TablePagination, TableRow, TextField, ToggleButton,
  ToggleButtonGroup, Typography,
} from "@mui/material";

import {
  AssessmentOutlined, LanguageOutlined, HistoryOutlined, RefreshOutlined,
  ReportProblemOutlined, SearchOutlined, ShieldOutlined,
} from "@mui/icons-material";

import { useAuth } from "../../context/AuthContext";
import {
  analyzeWebsite, getWebsiteStatistics, getWebsiteHistory,
  getAdminWebsiteStatistics, getAdminWebsiteHistory,
} from "../../api/websiteApi";

const PAGE_SIZE = 10;

const LEVELS = {
  HIGH_RISK: { label: "High risk", color: "#dc2626", chip: "error" },
  CAUTION: { label: "Caution", color: "#d97706", chip: "warning" },
  LOW_SIGNALS: { label: "Low signals", color: "#0891b2", chip: "info" },
};

const SAMPLES = [
  { label: "High-risk syntax sample", url: "http://192.0.2.10:8080/training" },
  { label: "HTTP sample", url: "http://example.invalid/training" },
  { label: "HTTPS sample", url: "https://example.invalid/training" },
];

const num = (value) => typeof value === "number" && Number.isFinite(value)
  ? value.toLocaleString("en-IN") : "—";

const asArray = (value) => Array.isArray(value)
  ? value.filter((item) => typeof item === "string") : [];

function formatDate(value) {
  if (typeof value !== "string") return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function apiData(response) {
  if (response?.success !== true || !response?.data || typeof response.data !== "object") {
    throw new Error("Unexpected API response. Check your Spring Boot endpoint.");
  }
  return response.data;
}

function apiError(error) {
  const status = error?.response?.status;
  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 403) return "You do not have permission to access this resource.";
  if (status === 404) return "Website API not found. Check your updated backend.";
  if (error?.code === "ERR_NETWORK") return "Cannot reach Spring Boot. Check port 8080 and CORS.";
  if (status === 400) return "Invalid request. Enter an HTTP or HTTPS URL with a valid hostname.";
  // Do not display raw backend errors because they might echo submitted text.
  return "Request failed. Please check the backend and retry.";
}

function RiskChip({ level }) {
  const config = typeof level === "string" ? LEVELS[level] : null;
  return <Chip size="small" variant="outlined" label={config?.label || "Unavailable"}
    color={config?.chip || "default"} />;
}

export function StatCards({ data }) {
  const cards = [
    { label: "Total scans", value: data?.totalScans, Icon: AssessmentOutlined, color: "#2563eb" },
    { label: "High risk", value: data?.highRiskScans, Icon: ReportProblemOutlined, color: "#dc2626" },
    { label: "Caution", value: data?.cautionScans, Icon: ReportProblemOutlined, color: "#d97706" },
    { label: "Low signals", value: data?.lowSignalScans, Icon: ShieldOutlined, color: "#0891b2" },
  ];
  return (
    <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
      xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))",
    } }}>
      {cards.map(({ label, value, Icon, color }) => (
        <Card key={label} variant="outlined" sx={{ minWidth: 0 }}>
          <CardContent>
            <Stack direction="row" spacing={1} justifyContent="space-between" alignItems="center">
              <Box sx={{ minWidth: 0 }}>
                <Typography color="text.secondary" variant="body2">{label}</Typography>
                <Typography variant="h4" fontWeight={750} sx={{ mt: 1, overflowWrap: "anywhere" }}>
                  {num(value)}
                </Typography>
              </Box>
              <Icon sx={{ color, fontSize: 30 }} />
            </Stack>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}

export function AnalysisResult({ result }) {
  if (!result) return (
    <Box sx={{ py: 6, textAlign: "center", color: "text.secondary" }}>
      <ShieldOutlined sx={{ fontSize: 50, mb: 1 }} />
      <Typography>Submit a sample URL to see its visible risk indicators.</Typography>
    </Box>
  );

  const score = typeof result.riskScore === "number" && Number.isFinite(result.riskScore)
    ? Math.max(0, Math.min(100, result.riskScore)) : null;
  const color = LEVELS[result.riskLevel]?.color || "#64748b";
  const signals = asArray(result.signals);
  const recommendations = asArray(result.recommendations);

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
        <Box>
          <Typography color="text.secondary" variant="body2">Educational risk score</Typography>
          <Typography variant="h3" fontWeight={750} sx={{ color }}>
            {score ?? "—"}
            <Typography component="span" variant="h6" color="text.secondary"> / 100</Typography>
          </Typography>
        </Box>
        <RiskChip level={result.riskLevel} />
      </Stack>
      <LinearProgress variant="determinate" value={score ?? 0}
        aria-label="Educational URL risk score"
        sx={{ height: 10, borderRadius: 5, bgcolor: "action.hover",
          "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 5 } }} />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <Chip variant="outlined" label={typeof result.httpsScheme === "boolean"
          ? (result.httpsScheme ? "HTTPS scheme (not verified)" : "HTTP scheme") : "Scheme unavailable"} />
      </Stack>
      <Typography variant="body2" color="text.secondary">
        Host: <Box component="span" sx={{ overflowWrap: "anywhere" }}>
          {typeof result.host === "string" ? result.host : "—"}
        </Box>
      </Typography>
      <Typography variant="subtitle1" fontWeight={700}>Warning signs ({num(result.detectedSignals)})</Typography>
      {signals.length === 0
        ? <Alert severity="info">No warning signs listed. This does not prove the destination is safe.</Alert>
        : <Stack spacing={1}>
            {signals.map((signal, index) => (
              <Stack key={index} direction="row" alignItems="flex-start" spacing={1}>
                <ReportProblemOutlined color="warning" fontSize="small" />
                <Typography variant="body2">{signal}</Typography>
              </Stack>
            ))}
          </Stack>}
      <Divider />
      <Typography variant="subtitle1" fontWeight={700}>Recommendations</Typography>
      <Box component="ul" sx={{ pl: 2.5, mt: 0, mb: 0, color: "text.secondary" }}>
        {recommendations.map((item, index) => (
          <Typography key={index} component="li" variant="body2" sx={{ mb: 1 }}>{item}</Typography>
        ))}
      </Box>
    </Stack>
  );
}

export function HistoryTable({ history, page, onPage, overall, busy }) {
  const rows = Array.isArray(history?.content)
    ? history.content.filter((item) => item && typeof item === "object") : [];
  const total = typeof history?.totalElements === "number" && history.totalElements >= 0
    ? history.totalElements : 0;

  return (
    <>
      <TableContainer>
        <Table size="small" aria-label="Website scan history">
          <TableHead>
            <TableRow>
              <TableCell>Scan ID</TableCell>
              {overall && <TableCell>User ID</TableCell>}
              <TableCell>Risk score</TableCell>
              <TableCell>Risk level</TableCell>
              <TableCell>Signals</TableCell>
              <TableCell>Scanned at</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0
              ? <TableRow><TableCell colSpan={overall ? 6 : 5} align="center" sx={{ py: 5 }}>
                  {busy ? "Loading history…" : history ? "No scans found." : "History unavailable."}
                </TableCell></TableRow>
              : rows.map((row, index) => (
                <TableRow hover key={row.id ?? index}>
                  <TableCell>{num(row.id)}</TableCell>
                  {overall && <TableCell>{num(row.userId)}</TableCell>}
                  <TableCell>{num(row.riskScore)} / 100</TableCell>
                  <TableCell><RiskChip level={row.riskLevel} /></TableCell>
                  <TableCell>{num(row.detectedSignals)}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(row.createdAt)}</TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </TableContainer>
      {history && (
        <TablePagination component="div" count={total}
          page={Math.min(page, Math.max(0, Math.ceil(total / PAGE_SIZE) - 1))}
          rowsPerPage={PAGE_SIZE} rowsPerPageOptions={[PAGE_SIZE]}
          onPageChange={(_, nextPage) => onPage(nextPage)}
          disabled={busy}
        />
      )}
    </>
  );
}

export default function WebsiteScanner() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [url, setUrl] = useState("");
  const [result, setResult] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState("");
  const scanRequest = useRef(null);

  const [scope, setScope] = useState("mine");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const overall = isAdmin && scope === "all";
  const queryKey = String(user?.id ?? user?.username ?? "") + ":" + (overall ? "all" : "mine") + ":" + page;
  const current = bundle?.key === queryKey ? bundle : null;

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");

    const statsFn = overall ? getAdminWebsiteStatistics : getWebsiteStatistics;
    const historyFn = overall ? getAdminWebsiteHistory : getWebsiteHistory;
    const options = { signal: controller.signal };

    Promise.all([statsFn(options), historyFn(page, PAGE_SIZE, options)])
      .then(([stats, history]) => {
        if (controller.signal.aborted) return;
        const statsData = apiData(stats);
        const historyData = apiData(history);
        if (!Array.isArray(historyData.content)) throw new Error("Expected paginated history.");
        setBundle({ key: queryKey, stats: statsData, history: historyData });
      })
      .catch((err) => {
        if (!controller.signal.aborted) setLoadError(apiError(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [user, overall, page, queryKey, revision]);

  useEffect(() => () => {
    scanRequest.current?.abort();
    scanRequest.current = null;
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    if (scanRequest.current || !url.trim() || url.length > 2048) return;
    const controller = new AbortController();
    scanRequest.current = controller;
    setAnalyzing(true);
    setAnalysisError("");
    setResult(null);

    try {
      const response = await analyzeWebsite({ url: url.trim() }, {
        signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      const data = apiData(response);
      if (typeof data.riskScore !== "number") throw new Error("Missing risk score");
      setResult(data);
      setPage(0);
      setRevision((value) => value + 1);
    } catch (err) {
      if (!controller.signal.aborted) {
        setAnalysisError(apiError(err) + " Check your history before submitting again.");
        setRevision((value) => value + 1);
      }
    } finally {
      if (scanRequest.current === controller) {
        scanRequest.current = null;
        if (!controller.signal.aborted) setAnalyzing(false);
      }
    }
  };

  const clear = () => {
    setUrl(""); setResult(null); setAnalysisError("");
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <Box sx={{ p: 1.5, bgcolor: "action.hover", color: "primary.main", borderRadius: 2, display: "flex" }}>
          <LanguageOutlined fontSize="large" />
        </Box>
        <Box>
          <Typography variant="h4" fontWeight={750}>URL Security Scanner</Typography>
          <Typography color="text.secondary">Inspect URL syntax, view risk indicators and review saved scan statistics.</Typography>
        </Box>
      </Stack>
      <Alert severity="info">
        Use invented or public sample URLs without credentials or private tokens. This syntax-only scanner
        sends the input to Spring Boot but saves only scan metadata. It does not visit websites,
        resolve DNS, verify certificates or check malware reputation. A low score is not a safety verdict.
      </Alert>

      <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }} spacing={1.5}>
        <Typography variant="h6" fontWeight={700}>{overall ? "All users' statistics" : "My scan statistics"}</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" alignItems="center">
          {isAdmin && <ToggleButtonGroup size="small" exclusive value={scope}
            onChange={(_, value) => { if (value) { setScope(value); setPage(0); } }}
            aria-label="Choose scan statistics scope">
            <ToggleButton value="mine">My scans</ToggleButton>
            <ToggleButton value="all">All users</ToggleButton>
          </ToggleButtonGroup>}
          <Button variant="outlined" startIcon={<RefreshOutlined />} disabled={loading}
            onClick={() => setRevision((value) => value + 1)}>Refresh</Button>
        </Stack>
      </Stack>
      {loadError && <Alert severity="warning" action={
        <Button color="inherit" size="small" disabled={loading}
          onClick={() => setRevision((value) => value + 1)}>Retry</Button>
      }>{loadError}{current ? " Showing the last successful response." : ""}</Alert>}
      {loading && <LinearProgress aria-label="Loading scan statistics and history" />}
      <StatCards data={current?.stats} />

      <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: {
        xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))",
      } }}>
        <Card variant="outlined">
          <CardContent>
            <Stack component="form" onSubmit={submit} spacing={2.5}>
              <Typography variant="h6" fontWeight={700}>Analyze a sample URL</Typography>
              <TextField label="Sample URL" fullWidth multiline minRows={3} required
                disabled={analyzing} value={url}
                onChange={(event) => setUrl(event.target.value.slice(0, 2048))}
                helperText={url.length + " / 2048 characters"}
                placeholder="https://example.invalid/training"
                autoComplete="off"
                slotProps={{ htmlInput: { maxLength: 2048, spellCheck: false } }} />
              <Typography variant="body2" color="text.secondary">Try a training example</Typography>
              <Stack direction="row" flexWrap="wrap" gap={1}>
                {SAMPLES.map((sample) => (
                  <Chip key={sample.label} label={sample.label} variant="outlined"
                    clickable disabled={analyzing} onClick={() => {
                      setUrl(sample.url);
                      setResult(null); setAnalysisError("");
                    }} />
                ))}
              </Stack>
              {analysisError && <Alert severity="error">{analysisError}</Alert>}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button type="submit" variant="contained" disabled={analyzing || !url.trim()}
                  startIcon={analyzing ? <CircularProgress color="inherit" size={18} /> : <SearchOutlined />}>
                  {analyzing ? "Analyzing…" : "Analyze & save scan"}
                </Button>
                <Button variant="outlined" disabled={analyzing} onClick={clear}>Clear</Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Last analysis result</Typography>
            <AnalysisResult result={result} />
          </CardContent>
        </Card>
      </Box>

      <Card variant="outlined">
        <CardContent>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
            <HistoryOutlined color="primary" />
            <Typography variant="h6" fontWeight={700}>
              {overall ? "All users' scan history" : "My scan history"}
            </Typography>
          </Stack>
          <HistoryTable history={current?.history} page={page} onPage={setPage}
            overall={overall} busy={loading} />
          <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1 }}>
            Each successful analysis counts as one scan. High-risk results are not verified malicious websites.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}
