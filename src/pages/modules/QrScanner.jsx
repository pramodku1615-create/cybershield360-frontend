import { useEffect, useRef, useState } from "react";

import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider,
  LinearProgress, Stack, Table, TableBody, TableCell, TableContainer,
  TableHead, TablePagination, TableRow, ToggleButton,
  ToggleButtonGroup, Typography,
} from "@mui/material";

import {
  AssessmentOutlined, QrCodeScannerOutlined, HistoryOutlined, RefreshOutlined,
  ReportProblemOutlined, SearchOutlined, ShieldOutlined, FileUploadOutlined,
} from "@mui/icons-material";

import { useAuth } from "../../context/AuthContext";
import {
  analyzeQr, getQrStatistics, getQrHistory,
  getAdminQrStatistics, getAdminQrHistory,
} from "../../api/qrApi";

const PAGE_SIZE = 10;

const LEVELS = {
  HIGH_RISK: { label: "High risk", color: "#dc2626", chip: "error" },
  CAUTION: { label: "Caution", color: "#d97706", chip: "warning" },
  LOW_SIGNALS: { label: "Low signals", color: "#0891b2", chip: "info" },
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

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
  if (status === 404) return "QR API not found. Check the Spring Boot QR controller.";
  if (error?.code === "ERR_NETWORK") return "Cannot reach Spring Boot. Check port 8080 and CORS.";
  if (status === 413) return "Image is too large. Upload an image up to 5 MB.";
  if (status === 415) return "The server did not accept the upload format.";
  if (status === 400) return "No readable QR code, invalid image, or unsupported upload. Choose a clear PNG or JPEG containing one QR code.";
  if (error?.code === "ECONNABORTED") return "The request timed out. Check your scan history before retrying.";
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
      <Typography>Upload a training QR image to view the scan result.</Typography>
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
        aria-label="Educational QR risk score"
        sx={{ height: 10, borderRadius: 5, bgcolor: "action.hover",
          "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 5 } }} />
      <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
        <Chip variant="outlined" label={typeof result.contentType === "string"
          ? result.contentType.replace(/_/g, " ") : "Type unavailable"} />
      </Stack>
      <Typography variant="body2" color="text.secondary">
        Decoded preview: <Box component="span" sx={{ overflowWrap: "anywhere" }}>
          {typeof result.decodedPreview === "string" ? result.decodedPreview : "—"}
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
        <Table size="small" aria-label="QR scan history">
          <TableHead>
            <TableRow>
              <TableCell>Scan ID</TableCell>
              {overall && <TableCell>User ID</TableCell>}
              <TableCell>Content type</TableCell>
              <TableCell>Risk score</TableCell>
              <TableCell>Risk level</TableCell>
              <TableCell>Signals</TableCell>
              <TableCell>Scanned at</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.length === 0
              ? <TableRow><TableCell colSpan={overall ? 7 : 6} align="center" sx={{ py: 5 }}>
                  {busy ? "Loading history…" : history ? "No scans found." : "History unavailable."}
                </TableCell></TableRow>
              : rows.map((row, index) => (
                <TableRow hover key={row.id ?? index}>
                  <TableCell>{num(row.id)}</TableCell>
                  {overall && <TableCell>{num(row.userId)}</TableCell>}
                  <TableCell>{typeof row.contentType === "string" ? row.contentType.replace(/_/g, " ") : "—"}</TableCell>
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

export default function QrScanner() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (!image) {
      setPreview("");
      return;
    }
    const objectUrl = URL.createObjectURL(image);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [image]);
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

    const statsFn = overall ? getAdminQrStatistics : getQrStatistics;
    const historyFn = overall ? getAdminQrHistory : getQrHistory;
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

  const selectImage = (event) => {
    const nextFile = event.target.files?.[0];
    setImage(null);
    setResult(null);
    setAnalysisError("");
    if (!nextFile) return;
    const accepted = ["image/png", "image/jpeg"].includes(nextFile.type)
      || (!nextFile.type && /\.(png|jpe?g)$/i.test(nextFile.name));
    if (!accepted || nextFile.size === 0 || nextFile.size > MAX_FILE_SIZE) {
      setAnalysisError("Choose a non-empty PNG or JPEG image up to 5 MB.");
      event.target.value = "";
      return;
    }
    setImage(nextFile);
  };

  const submit = async (event) => {
    event.preventDefault();
    if (scanRequest.current || !image) return;
    const controller = new AbortController();
    scanRequest.current = controller;
    setAnalyzing(true);
    setAnalysisError("");
    setResult(null);

    try {
      const response = await analyzeQr(image, {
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
    setImage(null);
    setResult(null);
    setAnalysisError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <Box sx={{ p: 1.5, bgcolor: "action.hover", color: "primary.main", borderRadius: 2, display: "flex" }}>
          <QrCodeScannerOutlined fontSize="large" />
        </Box>
        <Box>
          <Typography variant="h4" fontWeight={750}>QR Code Security Scanner</Typography>
          <Typography color="text.secondary">Decode QR images, review risk indicators and view saved scan history.</Typography>
        </Box>
      </Stack>
      <Alert severity="info">
        Use training QR images without personal information. The image is sent to Spring Boot for decoding;
        only scan metadata is saved in the database. Decoded actions are never opened automatically.
        The risk score is educational, not a malware or website-safety verdict.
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
              <Typography variant="h6" fontWeight={700}>Upload QR image</Typography>
              <Box component="label" htmlFor="qr-image" sx={{ fontWeight: 600 }}>
                QR code image (PNG or JPEG, up to 5 MB)
              </Box>
              <Box component="input" id="qr-image" name="image" ref={inputRef}
                type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg"
                disabled={analyzing} onChange={selectImage}
                sx={{ width: "100%", minWidth: 0, font: "inherit", color: "text.primary",
                  "&::file-selector-button": { mr: 1.5, px: 2, py: 1,
                    border: "1px solid", borderColor: "divider", borderRadius: 1,
                    backgroundColor: "action.hover", color: "text.primary", cursor: "pointer" },
                }} />
              <Box sx={{ minHeight: 220, display: "grid", placeItems: "center",
                bgcolor: "action.hover", border: "1px dashed", borderColor: "divider", borderRadius: 2, p: 2 }}>
                {preview ? (
                  <Box component="img" src={preview} alt="Selected QR image preview"
                    sx={{ width: "auto", height: "auto", maxWidth: "100%", maxHeight: 300,
                      objectFit: "contain", bgcolor: "#fff", p: 0.5 }} />
                ) : (
                  <Stack alignItems="center" spacing={1} color="text.secondary">
                    <FileUploadOutlined sx={{ fontSize: 44 }} />
                    <Typography variant="body2">No image selected</Typography>
                  </Stack>
                )}
              </Box>
              {image && <Typography variant="body2" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>
                {image.name} · {Math.ceil(image.size / 1024)} KB
              </Typography>}
              {analysisError && <Alert severity="error">{analysisError}</Alert>}
              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button type="submit" variant="contained" disabled={analyzing || !image}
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
            Each successful analysis counts as one scan. High-risk results indicate warning signs, not confirmed malicious QR codes.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}
