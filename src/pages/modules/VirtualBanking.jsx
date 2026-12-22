import { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog,
  DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel,
  LinearProgress, MenuItem, Radio, RadioGroup, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField,
  ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import {
  AccountBalanceOutlined, AccountBalanceWalletOutlined, CallReceivedOutlined,
  CallMadeOutlined, SwapHorizOutlined, ShieldOutlined, RefreshOutlined,
  ReceiptLongOutlined, CheckCircleOutline, QuizOutlined,
} from "@mui/icons-material";

import { useAuth } from "../../context/AuthContext";
import {
  getBankingAccount, startBankingAccount, createBankingTransaction,
  getBankingTransactions, getBankingStatistics, getBankingScenarios,
  submitBankingScenario, getAdminBankingStatistics, getAdminBankingTransactions,
} from "../../api/bankingApi";

const PAGE_SIZE = 10;
const number = (value) => Number.isFinite(value) ? value.toLocaleString("en-IN") : "—";
const money = (value) => Number.isFinite(value) ? "₹" + value.toLocaleString("en-IN") : "—";
const time = (value) => {
  if (typeof value !== "string") return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("en-IN");
};
const TYPES = {
  DEPOSIT: { label: "Deposit", Icon: CallReceivedOutlined, color: "success" },
  WITHDRAWAL: { label: "Withdrawal", Icon: CallMadeOutlined, color: "warning" },
  TRANSFER: { label: "Transfer", Icon: SwapHorizOutlined, color: "info" },
};
const RECIPIENTS = { DEMO_FRIEND: "Demo Friend", TRAINING_STORE: "Training Store" };

function unwrap(response) {
  if (response?.success !== true || response.data === undefined || response.data === null) {
    throw new Error("Unexpected response from Spring Boot.");
  }
  return response.data;
}
function msg(error) {
  const status = error?.response?.status;
  const message = error?.response?.data?.message;
  if (status === 401) return "Your session has expired. Sign in again.";
  if (status === 403) return "This module requires an ADMIN or USER account.";
  if (status === 404) return "Banking API not found. Check the Spring Boot module.";
  if (status === 400 || status === 409) return typeof message === "string" ? message : "Invalid demo request.";
  if (error?.code === "ERR_NETWORK") return "Cannot reach Spring Boot. Check port 8080 and CORS.";
  if (error?.code === "ECONNABORTED") return "The request timed out.";
  return "Request failed. Please retry.";
}

function requestUuid() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID();
  if (typeof globalThis.crypto?.getRandomValues !== "function") throw new Error("Secure random generator is unavailable.");
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const s = [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
  return [s.slice(0, 8), s.slice(8, 12), s.slice(12, 16), s.slice(16, 20), s.slice(20)].join("-");
}

export function BankingStatCards({ stats }) {
  const cards = [
    ["Transactions", stats?.totalTransactions, ReceiptLongOutlined, "primary.main"],
    ["Deposits", stats?.totalDeposits, CallReceivedOutlined, "success.main"],
    ["Withdrawals", stats?.totalWithdrawals, CallMadeOutlined, "warning.main"],
    ["Transfers", stats?.totalTransfers, SwapHorizOutlined, "info.main"],
    ["Fraud practice attempts", stats?.fraudPracticeAttempts, QuizOutlined, "secondary.main"],
    ["Safe decisions", stats?.safeDecisions, ShieldOutlined, "success.main"],
  ];
  return (
    <Box sx={{ display: "grid", gap: 2,
      gridTemplateColumns: { xs: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))", xl: "repeat(6,minmax(0,1fr))" } }}>
      {cards.map(([label, value, Icon, color]) => (
        <Card variant="outlined" key={label} sx={{ minWidth: 0 }}>
          <CardContent>
            <Icon sx={{ color, fontSize: 30, mb: 1 }} />
            <Typography variant="body2" color="text.secondary">{label}</Typography>
            <Typography variant="h5" sx={{ mt: 0.5 }} fontWeight={750}>{number(value)}</Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}

export function BankingHistory({ history, overall, page, setPage, busy }) {
  const rows = Array.isArray(history?.content) ? history.content : [];
  const total = Number.isSafeInteger(history?.totalElements) && history.totalElements >= 0
    ? history.totalElements : 0;
  return (
    <Box>
      <TableContainer>
        <Table size="small" aria-label="Virtual transaction history">
          <TableHead><TableRow>
            <TableCell>ID</TableCell>
            {overall && <TableCell>User ID</TableCell>}
            <TableCell>Action</TableCell>
            <TableCell>Recipient</TableCell>
            <TableCell align="right">Demo amount</TableCell>
            <TableCell align="right">Balance after</TableCell>
            <TableCell>Recorded at</TableCell>
          </TableRow></TableHead>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow><TableCell align="center" colSpan={overall ? 7 : 6} sx={{ py: 4 }}>
                {busy ? "Loading transactions…" : history ? "No demo transactions yet." : "History unavailable."}
              </TableCell></TableRow>
            ) : rows.map((row, i) => {
              const type = TYPES[row?.type];
              return <TableRow hover key={row?.id ?? i}>
                <TableCell>{number(row?.id)}</TableCell>
                {overall && <TableCell>{number(row?.userId)}</TableCell>}
                <TableCell><Chip size="small" variant="outlined" label={type?.label || "Unknown"} color={type?.color || "default"} /></TableCell>
                <TableCell>{RECIPIENTS[row?.recipient] || "—"}</TableCell>
                <TableCell align="right">{money(row?.amount)}</TableCell>
                <TableCell align="right">{money(row?.balanceAfter)}</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{time(row?.createdAt)}</TableCell>
              </TableRow>;
            })}
          </TableBody>
        </Table>
      </TableContainer>
      {history && <TablePagination component="div" count={total} rowsPerPage={PAGE_SIZE}
        page={Math.min(page, Math.max(0, Math.ceil(total / PAGE_SIZE) - 1))}
        rowsPerPageOptions={[PAGE_SIZE]} disabled={busy}
        onPageChange={(_, n) => setPage(n)} />}
    </Box>
  );
}

function ScenarioCard({ scenario, onRecorded }) {
  const [option, setOption] = useState("");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const list = Array.isArray(scenario.options) ? scenario.options : [];

  const submit = async () => {
    if (!option || active.current) return;
    active.current = true;
    setBusy(true); setError(""); setResult(null);
    try {
      const data = unwrap(await submitBankingScenario(scenario.id, option));
      if (typeof data.correct !== "boolean") throw new Error("Invalid training response");
      setResult(data);
      onRecorded();
    } catch (err) {
      setError(msg(err) + " Check your attempt count before repeating.");
    } finally {
      active.current = false;
      setBusy(false);
    }
  };
  return (
    <Card variant="outlined" sx={{ height: "100%" }}>
      <CardContent>
        <Stack spacing={2}>
          <Typography fontWeight={700}>{scenario.title}</Typography>
          <Typography variant="body2" color="text.secondary">{scenario.question}</Typography>
          <RadioGroup value={option} aria-label={scenario.title}
            onChange={e => { setOption(e.target.value); setResult(null); setError(""); }}>
            {list.map(o => <FormControlLabel key={o.id} value={o.id} control={<Radio size="small" />}
              disabled={busy} label={<Typography variant="body2">{o.text}</Typography>} />)}
          </RadioGroup>
          <Button variant="outlined" onClick={submit} disabled={!option || busy || Boolean(result)}>
            {busy ? "Recording…" : result ? "Decision recorded" : "Check my decision"}
          </Button>
          {error && <Alert severity="error">{error}</Alert>}
          {result && <Alert severity={result.correct ? "success" : "warning"}>
            <Typography fontWeight={700}>{result.correct ? "Safe decision" : "Review your decision"}</Typography>
            {typeof result.explanation === "string" ? result.explanation : ""}
          </Alert>}
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function VirtualBanking() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const userKey = user?.id ?? user?.username ?? "";
  const [account, setAccount] = useState(null);
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [loadError, setLoadError] = useState({});
  const [scenariosError, setScenariosError] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [scope, setScope] = useState("mine");
  const [revision, setRevision] = useState(0);
  const [type, setType] = useState("DEPOSIT");
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("DEMO_FRIEND");
  const [pending, setPending] = useState(null);
  const [sending, setSending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");
  const [confirmationError, setConfirmationError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const [success, setSuccess] = useState("");
  const mutation = useRef(false);
  const overall = isAdmin && scope === "all";
  const refresh = () => setRevision(value => value + 1);

  useEffect(() => {
    if (!userKey) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    setLoading(true); setLoadError({});
    setHistory(null);
    setStats(null);
    const tasks = [
      ["account", getBankingAccount(options), setAccount],
      ["statistics", (overall ? getAdminBankingStatistics : getBankingStatistics)(options), setStats],
      ["history", (overall ? getAdminBankingTransactions : getBankingTransactions)(page, PAGE_SIZE, options), setHistory],
    ];
    Promise.allSettled(tasks.map(async ([key, promise, setter]) => {
      try {
        const data = unwrap(await promise);
        if (controller.signal.aborted) return;
        if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Unexpected response");
        if (key === "account" && (typeof data.initialized !== "boolean" || !Number.isFinite(data.balance))) {
          throw new Error("Unexpected account response");
        }
        if (key === "history" && !Array.isArray(data.content)) throw new Error("Unexpected history response");
        setter(data);
      } catch (err) {
        if (!controller.signal.aborted) setLoadError(old => ({ ...old, [key]: msg(err) }));
      }
    })).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [userKey, overall, page, revision]);

  useEffect(() => {
    if (!userKey) return;
    const controller = new AbortController();
    setScenariosError("");
    getBankingScenarios({ signal: controller.signal }).then(response => {
      const data = unwrap(response);
      if (!Array.isArray(data)) throw new Error("Expected training scenarios");
      if (!controller.signal.aborted) setScenarios(data.filter(s => typeof s?.id === "string"
        && typeof s?.title === "string" && typeof s?.question === "string" && Array.isArray(s.options)));
    }).catch(err => { if (!controller.signal.aborted) setScenariosError(msg(err)); });
    return () => controller.abort();
  }, [userKey]);

  const start = async () => {
    if (mutation.current) return;
    mutation.current = true;
    setStarting(true); setError(""); setSuccess("");
    try {
      const data = unwrap(await startBankingAccount());
      if (data.initialized !== true || !Number.isFinite(data.balance)) throw new Error("Unexpected account");
      setAccount(data);
      setSuccess("Demo account ready. No real funds are involved.");
      refresh();
    } catch (err) { setError(msg(err)); refresh(); }
    finally { mutation.current = false; setStarting(false); }
  };

  const prepare = e => {
    e.preventDefault();
    if (!account?.initialized || mutation.current || pending) return;
    setError(""); setSuccess(""); setConfirmationError(""); setUncertain(false);
    const n = Number(amount);
    if (!/^[0-9]+$/.test(amount) || !Number.isSafeInteger(n) || n < 1 || n > 50000) {
      setError("Enter a whole demo amount between ₹1 and ₹50,000."); return;
    }
    if (type !== "DEPOSIT" && n > account.balance) {
      setError("Insufficient demo balance."); return;
    }
    try {
      setPending({ requestId: requestUuid(), type, amount: n, ...(type === "TRANSFER" ? { recipient } : {}) });
    } catch { setError("Secure request ID unavailable. Open the app via localhost or HTTPS."); }
  };

  const confirm = async () => {
    if (!pending || mutation.current) return;
    mutation.current = true; setSending(true); setConfirmationError("");
    try {
      const data = unwrap(await createBankingTransaction(pending));
      if (!Number.isFinite(data.balanceAfter)) throw new Error("Unexpected transaction result");
      setSuccess(`${TYPES[pending.type]?.label} recorded: ${money(pending.amount)} in demo funds.`);
      setPending(null); setUncertain(false); setAmount(""); setPage(0); refresh();
    } catch (err) {
      const status = err?.response?.status;
      if ([400, 403, 409].includes(status) && !uncertain) {
        setError(msg(err)); setPending(null); refresh();
      } else {
        setUncertain(true);
        setConfirmationError(msg(err) + " The outcome is unknown. Retry this same request ID or check account history before starting another transaction.");
      }
    } finally { mutation.current = false; setSending(false); }
  };

  const closeConfirmation = () => {
    if (sending || uncertain) return;
    setPending(null);
  };
  const dismissUncertain = () => {
    setError("Previous transaction outcome may be unknown. Review transaction history and your current balance before submitting again.");
    setPending(null); setUncertain(false); setPage(0); refresh();
  };

  return (
    <Stack spacing={3}>
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between" spacing={2}>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <AccountBalanceOutlined color="primary" sx={{ fontSize: 40 }} />
          <Box>
            <Typography variant="h4" fontWeight={750}>Virtual Banking Simulator</Typography>
            <Typography color="text.secondary">Practice banking actions and recognize suspicious requests.</Typography>
          </Box>
        </Stack>
        <Button variant="outlined" startIcon={<RefreshOutlined />} onClick={refresh} disabled={loading}>Refresh</Button>
      </Stack>
      <Alert severity="info">Training only. All balances and transfers are fictional. Do not enter real bank details, passwords, PINs or one-time codes.</Alert>

      {loading && <LinearProgress aria-label="Loading banking data" />}
      {loadError.account && <Alert severity="error">{loadError.account}</Alert>}
      <Box sx={{ display: "grid", gap: 2.5, gridTemplateColumns: {
        xs: "minmax(0,1fr)", lg: "minmax(0, 1fr) minmax(0, 1.2fr)" } }}>
        <Card sx={{ bgcolor: "#10243b", color: "#e2e8f0", borderRadius: 3 }}>
          <CardContent>
            <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
              <Stack direction="row" spacing={1} alignItems="center">
                <AccountBalanceWalletOutlined sx={{ color: "#67e8f9" }} />
                <Typography fontWeight={700}>CyberShield Demo Bank</Typography>
              </Stack>
              <Chip label="SIMULATION" size="small" sx={{ bgcolor: "#164e63", color: "#cffafe" }} />
            </Stack>
            <Typography variant="body2" sx={{ mt: 4, color: "#a5b4c7" }}>Available virtual balance</Typography>
            <Typography variant="h3" fontWeight={750} sx={{ mt: 1, color: "#67e8f9", overflowWrap: "anywhere" }}>
              {account?.initialized ? money(account.balance) : "—"}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1, color: "#cbd5e1" }}>Demo funds only · DEMO_INR</Typography>
            {account && !account.initialized && <Button variant="contained" sx={{ mt: 3 }}
              onClick={start} disabled={starting || loading} startIcon={starting ? <CircularProgress color="inherit" size={18} /> : <AccountBalanceOutlined />}>
              {starting ? "Starting…" : "Start demo account"}
            </Button>}
            {account?.initialized && <Typography variant="caption" sx={{ display: "block", mt: 3, color: "#a5b4c7" }}>
              Updated {time(account.updatedAt)}
            </Typography>}
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Stack component="form" onSubmit={prepare} spacing={2}>
              <Typography variant="h6" fontWeight={700}>Make a virtual transaction</Typography>
              {!account?.initialized && <Alert severity="info">Start your demo account to make transactions.</Alert>}
              <TextField fullWidth select label="Transaction type" value={type} disabled={Boolean(pending) || !account?.initialized}
                onChange={e => { setType(e.target.value); setError(""); }}>
                {Object.entries(TYPES).map(([key, entry]) => <MenuItem key={key} value={key}>{entry.label}</MenuItem>)}
              </TextField>
              {type === "TRANSFER" && <TextField fullWidth select label="Fictional recipient" value={recipient}
                disabled={Boolean(pending) || !account?.initialized} onChange={e => setRecipient(e.target.value)}>
                {Object.entries(RECIPIENTS).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
              </TextField>}
              <TextField fullWidth label="Amount (demo ₹)" value={amount}
                disabled={Boolean(pending) || !account?.initialized}
                onChange={e => setAmount(e.target.value.slice(0, 12))}
                slotProps={{ htmlInput: { inputMode: "numeric" } }}
                helperText="Whole virtual rupees: ₹1–₹50,000" />
              {error && <Alert severity="error">{error}</Alert>}
              {success && <Alert icon={<CheckCircleOutline />} severity="success">{success}</Alert>}
              <Button variant="contained" type="submit" disabled={!account?.initialized || !amount || Boolean(pending) || loading}>
                Review demo transaction
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Box>

      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between" spacing={1}>
        <Typography variant="h6" fontWeight={700}>{overall ? "All users’ training activity" : "My training activity"}</Typography>
        {isAdmin && <ToggleButtonGroup value={scope} exclusive size="small" aria-label="Statistics scope"
          onChange={(_, v) => { if (v) { setScope(v); setPage(0); } }}>
          <ToggleButton value="mine">My activity</ToggleButton>
          <ToggleButton value="all">All users</ToggleButton>
        </ToggleButtonGroup>}
      </Stack>
      {loadError.statistics && <Alert severity="warning">{loadError.statistics}</Alert>}
      <BankingStatCards stats={stats} />
      <Card variant="outlined">
        <CardContent>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
            <ReceiptLongOutlined color="primary" />
            <Typography variant="h6" fontWeight={700}>{overall ? "All demo transactions" : "My transaction history"}</Typography>
          </Stack>
          {loadError.history && <Alert severity="warning" sx={{ mb: 2 }}>{loadError.history}</Alert>}
          <BankingHistory history={history} overall={overall} page={page} setPage={setPage} busy={loading} />
        </CardContent>
      </Card>

      <Divider />
      <Stack direction="row" alignItems="center" spacing={1}>
        <ShieldOutlined color="primary" />
        <Typography variant="h5" fontWeight={700}>Banking Fraud Awareness</Typography>
      </Stack>
      {scenariosError && <Alert severity="error">{scenariosError}</Alert>}
      {!scenarios.length && !scenariosError && <LinearProgress aria-label="Loading practice scenarios" />}
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" } }}>
        {scenarios.map(s => <ScenarioCard key={s.id} scenario={s} onRecorded={refresh} />)}
      </Box>

      <Dialog open={Boolean(pending)} onClose={closeConfirmation} fullWidth maxWidth="xs">
        <DialogTitle>Confirm demo transaction</DialogTitle>
        {pending && <DialogContent>
          <Stack spacing={2}>
            <Alert severity="info">This will change your fictional demo balance only.</Alert>
            <Typography variant="h4" fontWeight={750}>{money(pending.amount)}</Typography>
            <Typography>{TYPES[pending.type]?.label}{pending.recipient ? " to " + RECIPIENTS[pending.recipient] : ""}</Typography>
            {confirmationError && <Alert severity="warning">{confirmationError}</Alert>}
          </Stack>
        </DialogContent>}
        <DialogActions>
          <Button onClick={uncertain ? dismissUncertain : closeConfirmation} disabled={sending}>
            {uncertain ? "Check history" : "Cancel"}
          </Button>
          <Button variant="contained" onClick={confirm} disabled={sending}
            startIcon={sending ? <CircularProgress size={18} color="inherit" /> : null}>
            {sending ? "Recording…" : uncertain ? "Retry same request" : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
