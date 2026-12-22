import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Dialog,
  DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel,
  LinearProgress, Radio, RadioGroup, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TablePagination, TableRow, ToggleButton,
  ToggleButtonGroup, Typography,
} from "@mui/material";
import {
  AccountBalanceWalletOutlined, ArrowForwardOutlined, BackspaceOutlined,
  CheckCircleOutline, CreditCardOutlined, LockOutlined, LogoutOutlined,
  LocalAtmOutlined, QuizOutlined, ReceiptLongOutlined, RefreshOutlined,
  ShieldOutlined, TimerOutlined,
} from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import {
  getAtmSession, startAtmSession, verifyAtmCode, endAtmSession, getAtmBalance,
  withdrawAtmCash, getAtmMiniStatement, getAtmHistory, getAtmScenarios,
  submitAtmScenario, getAtmStatistics, getAdminAtmStatistics, getAdminAtmHistory,
} from "../../api/atmApi";

const PAGE_SIZE = 10;
const format = new Intl.NumberFormat("en-IN");
const number = (n) => typeof n === "number" && Number.isFinite(n) ? format.format(n) : "—";
const money = (n) => typeof n === "number" && Number.isFinite(n) ? "₹" + format.format(n) : "—";
const date = (s) => {
  if (typeof s !== "string") return "—";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("en-IN");
};
const STATES = {
  NONE: ["Not started", "default"],
  AWAITING_CODE: ["Enter demo code", "warning"],
  VERIFIED: ["Verified", "success"],
  LOCKED: ["Session locked", "error"],
  EXPIRED: ["Expired", "warning"],
  CLOSED: ["Closed", "default"],
};
const ACTIVE = ["AWAITING_CODE", "VERIFIED"];

function unwrap(response) {
  if (response?.success !== true || response.data == null) throw new Error("Unexpected API response");
  return response.data;
}
function errorMessage(error) {
  const status = error?.response?.status;
  const message = error?.response?.data?.message;
  if (status === 401) return "Your sign-in has expired. Please sign in again.";
  if (status === 403) return "ATM training is available to ADMIN and USER accounts.";
  if (status === 404) return "ATM API not found. Check the Spring Boot ATM module.";
  if ((status === 400 || status === 409) && typeof message === "string") return message;
  if (status === 400) return "Check your demo amount or session details.";
  if (status === 409) return "Refresh your ATM session and try again.";
  if (error?.code === "ERR_NETWORK") return "Cannot reach Spring Boot. Check port 8080 and CORS.";
  if (error?.code === "ECONNABORTED") return "The request timed out.";
  return "The request could not be completed. Refresh and try again.";
}
function uuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure random source unavailable");
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const s = Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
  return [s.slice(0, 8), s.slice(8, 12), s.slice(12, 16), s.slice(16, 20), s.slice(20)].join("-");
}
export function validWithdrawal(amount) {
  return Number.isSafeInteger(amount) && amount >= 100 && amount <= 10000 && amount % 100 === 0;
}
export function effectiveSessionStatus(session, now) {
  const state = session?.status;
  if (!STATES[state]) return "NONE";
  if (ACTIVE.includes(state)) {
    const expiry = Date.parse(session?.expiresAt);
    if (!Number.isFinite(expiry) || now >= expiry) return "EXPIRED";
  }
  return state;
}
function useRemote(load, deps, validate = () => true) {
  const [remote, setRemote] = useState({ loading: true, data: null, error: "" });
  useEffect(() => {
    if (!load) {
      setRemote({ loading: false, data: null, error: "" });
      return;
    }
    const controller = new AbortController();
    setRemote({ loading: true, data: null, error: "" });
    Promise.resolve().then(() => load({ signal: controller.signal })).then(unwrap).then(data => {
      if (!validate(data)) throw new Error("Unexpected API response");
      if (!controller.signal.aborted) setRemote({ loading: false, data, error: "" });
    }).catch(err => {
      if (!controller.signal.aborted) setRemote({ loading: false, data: null, error: errorMessage(err) });
    });
    return () => controller.abort();
  }, deps);
  return remote;
}
const object = data => !!data && typeof data === "object" && !Array.isArray(data);
const pageData = data => object(data) && Array.isArray(data.content);
const sessionData = data => object(data) && Object.prototype.hasOwnProperty.call(STATES, data.status)
  && (data.status === "NONE" || (typeof data.sessionId === "string" && typeof data.expiresAt === "string"));
const accountData = data => object(data) && typeof data.initialized === "boolean" && Number.isFinite(data.balance);
const storageKey = key => "cybershield360:atm:pending:" + String(key);
function readPending(key) {
  try {
    const p = JSON.parse(sessionStorage.getItem(storageKey(key)) || "null");
    const isUuid = s => typeof s === "string" && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(s);
    return p && isUuid(p.sessionId) && isUuid(p.requestId) && validWithdrawal(p.amount) ? p : null;
  } catch { return null; }
}
function persistPending(key, p) {
  try {
    if (p) sessionStorage.setItem(storageKey(key), JSON.stringify(p));
    else sessionStorage.removeItem(storageKey(key));
    return true;
  } catch { return false; }
}
function RemoteAlert({ remote }) {
  return remote.error ? <Alert severity="error">{remote.error}</Alert> : remote.loading
    ? <LinearProgress aria-label="Loading ATM data" /> : null;
}

export function AtmStatCards({ stats }) {
  const cards = [
    ["Practice sessions", stats?.sessionsStarted, LocalAtmOutlined, "primary.main", number],
    ["Incorrect code attempts", stats?.incorrectDemoCodeAttempts, LockOutlined, "warning.main", number],
    ["ATM withdrawals", stats?.totalWithdrawals, ReceiptLongOutlined, "info.main", number],
    ["Virtual cash withdrawn", stats?.totalDemoCashWithdrawn, AccountBalanceWalletOutlined, "primary.main", money],
    ["Fraud practice attempts", stats?.fraudPracticeAttempts, QuizOutlined, "secondary.main", number],
    ["Safe decisions", stats?.safeDecisions, ShieldOutlined, "success.main", number],
  ];
  return <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
    xs: "repeat(2,minmax(0,1fr))", md: "repeat(3,minmax(0,1fr))", xl: "repeat(6,minmax(0,1fr))",
  } }}>
    {cards.map(([label, v, Icon, color, formatter]) => <Card variant="outlined" key={label} sx={{ minWidth: 0 }}>
      <CardContent>
        <Icon sx={{ color, fontSize: 28, mb: 1 }} />
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h5" fontWeight={750} sx={{ overflowWrap: "anywhere", mt: 1 }}>{formatter(v)}</Typography>
      </CardContent>
    </Card>)}
  </Box>;
}

export function AtmHistory({ history, overall = false, mini = false, page = 0, setPage, busy = false }) {
  const rows = Array.isArray(history?.content) ? history.content : [];
  const total = Number.isSafeInteger(history?.totalElements) && history.totalElements >= 0 ? history.totalElements : 0;
  return <Box>
    <TableContainer>
      <Table size="small" aria-label={mini ? "Mini statement" : "ATM withdrawal history"}>
        <TableHead><TableRow>
          <TableCell>{mini ? "Transaction" : "Receipt"}</TableCell>
          {overall && <TableCell>User ID</TableCell>}
          <TableCell>{mini ? "Type" : "Bank transaction"}</TableCell>
          <TableCell align="right">Demo amount</TableCell>
          <TableCell align="right">Balance after</TableCell>
          <TableCell>Recorded at</TableCell>
        </TableRow></TableHead>
        <TableBody>
          {rows.length === 0
            ? <TableRow><TableCell colSpan={overall ? 6 : 5} align="center" sx={{ py: 4 }}>
                {busy ? "Loading…" : history ? "No transactions recorded yet." : "History unavailable."}
              </TableCell></TableRow>
            : rows.map((r, i) => <TableRow hover key={r?.id ?? i}>
                <TableCell>{number(r?.id)}</TableCell>
                {overall && <TableCell>{number(r?.userId)}</TableCell>}
                <TableCell>{mini ? ({ DEPOSIT: "Deposit", WITHDRAWAL: "Withdrawal", TRANSFER: "Transfer" }[r?.type] || "—") : number(r?.bankTransactionId)}</TableCell>
                <TableCell align="right">{money(r?.amount)}</TableCell>
                <TableCell align="right">{money(r?.balanceAfter)}</TableCell>
                <TableCell sx={{ whiteSpace: "nowrap" }}>{date(r?.createdAt)}</TableCell>
              </TableRow>)}
        </TableBody>
      </Table>
    </TableContainer>
    {!mini && history && <TablePagination component="div" count={total} rowsPerPage={PAGE_SIZE}
      rowsPerPageOptions={[PAGE_SIZE]} page={Math.min(page, Math.max(0, Math.ceil(total / PAGE_SIZE) - 1))}
      disabled={busy} onPageChange={(_, n) => setPage(n)} />}
  </Box>;
}

function ScenarioCard({ scenario, onRecorded }) {
  const [option, setOption] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const guard = useRef(false);
  async function answer() {
    if (!option || guard.current || result) return;
    guard.current = true; setBusy(true); setError("");
    try {
      const data = unwrap(await submitAtmScenario(scenario.id, option));
      if (typeof data.correct !== "boolean") throw new Error("Invalid result");
      setResult(data); onRecorded();
    } catch (e) {
      setError(errorMessage(e) + " Check the recorded attempt count before repeating.");
    } finally { guard.current = false; setBusy(false); }
  }
  return <Card variant="outlined">
    <CardContent>
      <Stack spacing={1.5}>
        <Typography fontWeight={700}>{scenario.title}</Typography>
        <Typography variant="body2" color="text.secondary">{scenario.question}</Typography>
        <RadioGroup aria-label={scenario.title} value={option}
          onChange={e => { setOption(e.target.value); setError(""); }}>
          {scenario.options.map(o => <FormControlLabel key={o.id} control={<Radio size="small" />}
            value={o.id} disabled={busy || !!result} label={<Typography variant="body2">{o.text}</Typography>} />)}
        </RadioGroup>
        <Button variant="outlined" disabled={!option || busy || !!result} onClick={answer}>
          {busy ? "Recording…" : result ? "Decision recorded" : "Check decision"}
        </Button>
        {error && <Alert severity="error">{error}</Alert>}
        {result && <Alert severity={result.correct ? "success" : "warning"}>
          <Typography fontWeight={700}>{result.correct ? "Safe decision" : "Review your decision"}</Typography>
          {typeof result.explanation === "string" ? result.explanation : ""}
        </Alert>}
        {result && <Button size="small" onClick={() => { setOption(""); setResult(null); setError(""); }}>Practice again</Button>}
      </Stack>
    </CardContent>
  </Card>;
}

function Keypad({ value, update, codeMode, disabled, submit, submitDisabled }) {
  const append = (n) => {
    const max = codeMode ? 4 : 5;
    if (value.length < max) update(value + n);
  };
  return <Box aria-label={codeMode ? "Training code keypad" : "Withdrawal amount keypad"}>
    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 1 }}>
      {["1","2","3","4","5","6","7","8","9","CLEAR","0","BACK"].map(k => <Button key={k}
        aria-label={k === "BACK" ? "Backspace" : k === "CLEAR" ? "Clear input" : "Digit " + k}
        onClick={() => k === "CLEAR" ? update("") : k === "BACK" ? update(value.slice(0, -1)) : append(k)}
        disabled={disabled}
        sx={{ height: 48, color: "#e2e8f0", fontWeight: 750, fontSize: k.length > 1 ? 12 : 20,
          bgcolor: "#26354c", border: "1px solid #43526a", borderRadius: 1.5, boxShadow: "0 3px 0 #0b1220",
          "&:hover": { bgcolor: "#394c66" }, "&.Mui-disabled": { color: "#8291a6", bgcolor: "#172437" } }}>
        {k === "BACK" ? <BackspaceOutlined fontSize="small" /> : k}
      </Button>)}
    </Box>
    <Button fullWidth size="large" variant="contained" color="success" onClick={submit}
      disabled={disabled || submitDisabled} sx={{ mt: 1.5, fontWeight: 750, minHeight: 48 }}>
      {codeMode ? "Verify demo code" : "Review withdrawal"}
    </Button>
  </Box>;
}

function AtmWorkspace({ user }) {
  const isAdmin = user.role === "ADMIN";
  const userKey = user.id ?? user.username;
  const base = "/" + user.role.toLowerCase();
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(v => v + 1);
  const [statsRevision, setStatsRevision] = useState(0);
  const [questionsRevision, setQuestionsRevision] = useState(0);
  const [scope, setScope] = useState("mine");
  const overall = isAdmin && scope === "all";
  const [page, setPage] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [pending, setPending] = useState(() => readPending(userKey));
  const [uncertain, setUncertain] = useState(() => !!readPending(userKey));
  const [dialog, setDialog] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [storageWarning, setStorageWarning] = useState(false);
  const guard = useRef(false);
  const session = useRemote(getAtmSession, [revision], sessionData);
  const state = effectiveSessionStatus(session.data, now);
  const sessionId = session.data?.sessionId;
  const verified = state === "VERIFIED" && !session.loading && !session.error;
  const active = ACTIVE.includes(state);
  const balance = useRemote(verified ? opts => getAtmBalance(sessionId, opts) : null,
    [verified, sessionId, revision], accountData);
  const mini = useRemote(verified ? opts => getAtmMiniStatement(sessionId, opts) : null,
    [verified, sessionId, revision], pageData);
  const stats = useRemote(overall ? getAdminAtmStatistics : getAtmStatistics,
    [overall, revision, statsRevision], object);
  const history = useRemote(opts => (overall ? getAdminAtmHistory : getAtmHistory)(page, PAGE_SIZE, opts),
    [overall, page, revision], pageData);
  const scenarios = useRemote(getAtmScenarios, [questionsRevision], data => Array.isArray(data)
    && data.every(q => typeof q?.id === "string" && typeof q.title === "string" && typeof q.question === "string"
      && Array.isArray(q.options) && q.options.every(o => typeof o?.id === "string" && typeof o.text === "string")));

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const remaining = active ? Math.max(0, Math.ceil((Date.parse(session.data.expiresAt) - now) / 1000)) : 0;
  const countdown = String(Math.floor(remaining / 60)).padStart(2, "0") + ":" + String(remaining % 60).padStart(2, "0");
  const locked = busy || session.loading || !!session.error;
  const canWithdraw = verified && !balance.loading && !!balance.data?.initialized
    && validWithdrawal(Number(amount)) && Number(amount) <= balance.data.balance && !pending;

  async function sessionAction(kind) {
    if (guard.current || locked || (pending && kind === "start")) return;
    guard.current = true; setBusy(true); setNotice(""); setActionError("");
    try {
      const data = unwrap(await (kind === "start" ? startAtmSession()
        : kind === "verify" ? verifyAtmCode(sessionId, code) : endAtmSession(sessionId)));
      if (!sessionData(data)) throw new Error("Invalid session result");
      if (kind === "verify") {
        if (data.status === "VERIFIED") setNotice("Training session verified. Choose a demo withdrawal amount.");
        else if (data.status === "LOCKED") setNotice("Training session locked. End or restart the practice session.");
        else if (data.status === "AWAITING_CODE") setActionError("Incorrect public demo code. Remaining attempts: " + data.remainingAttempts);
        else setActionError("The training session is no longer active.");
      } else if (kind === "start") {
        setReceipt(null); setNotice("ATM practice session ready. Your existing banking balance is unchanged.");
      } else setNotice("Practice session ended.");
    } catch (e) { setActionError(errorMessage(e)); }
    finally {
      setCode(""); setAmount(""); refresh(); setBusy(false); guard.current = false;
    }
  }
  function prepare() {
    if (!canWithdraw || guard.current || locked) return;
    try {
      setPending({ sessionId, requestId: uuid(), amount: Number(amount) });
      setUncertain(false); setDialogError(""); setReceipt(null); setDialog(true);
    } catch { setActionError("Unable to create a unique demo request. Refresh the page."); }
  }
  function discardDraft() {
    if (busy || uncertain) return;
    setPending(null); setDialog(false); setDialogError("");
  }
  async function confirm() {
    if (!pending || guard.current) return;
    guard.current = true; setBusy(true); setDialogError(""); setActionError("");
    // Persist ONLY fictional transaction metadata, never the demo code or account credentials.
    if (!persistPending(userKey, pending)) setStorageWarning(true);
    setUncertain(true);
    try {
      const data = unwrap(await withdrawAtmCash(pending));
      if (data?.requestId !== pending.requestId || data?.amount !== pending.amount
          || !Number.isFinite(data?.balanceAfter) || !Number.isFinite(data?.id)) {
        throw new Error("Unexpected withdrawal receipt");
      }
      persistPending(userKey, null);
      setPending(null); setUncertain(false); setDialog(false);
      setReceipt(data); setNotice("Virtual cash withdrawal recorded in your shared banking history.");
      setAmount(""); setPage(0);
    } catch (e) {
      const status = e?.response?.status;
      const definite = [400, 409].includes(status);
      setDialogError(errorMessage(e) + (definite
        ? " This request was rejected. Refresh the session before a new withdrawal."
        : " Outcome uncertain. Retry the SAME request ID, not a new withdrawal."));
      if (definite) {
        persistPending(userKey, null); setPending(null); setUncertain(false);
      }
    } finally {
      refresh(); setBusy(false); guard.current = false;
    }
  }

  return <Box sx={{ minWidth: 0 }}>
    <Stack direction={{ xs: "column", sm: "row" }} spacing={2} justifyContent="space-between" sx={{ mb: 3 }}>
      <Box>
        <Typography variant="h4" fontWeight={750}>ATM Simulator</Typography>
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>Practice ATM withdrawals and safer banking decisions.</Typography>
      </Box>
      <Stack direction="row" spacing={1} alignItems="center">
        <Button component={Link} to={base + "/banking"} variant="outlined" endIcon={<ArrowForwardOutlined />}>Virtual Banking</Button>
        <Button variant="outlined" startIcon={<RefreshOutlined />} onClick={refresh} disabled={busy}>Refresh</Button>
      </Stack>
    </Stack>
    <Alert severity="info" sx={{ mb: 2.5 }}>
      Training only. All amounts are virtual (DEMO_INR). Use the public demo code <strong>2468</strong> — never enter a real ATM PIN or card details.
    </Alert>
    {notice && <Alert severity="success" onClose={() => setNotice("")} sx={{ mb: 2 }}>{notice}</Alert>}
    {actionError && <Alert severity="error" onClose={() => setActionError("")} sx={{ mb: 2 }}>{actionError}</Alert>}
    {storageWarning && <Alert severity="warning" sx={{ mb: 2 }}>This browser could not save the pending request ID. Keep the page open and check history before retrying after a reload.</Alert>}
    {pending && uncertain && <Alert severity="warning" sx={{ mb: 2 }}
      action={<Button onClick={() => setDialog(true)} disabled={busy} color="inherit">Review / retry</Button>}>
      Pending withdrawal of {money(pending.amount)}. Retry only the original request; starting a different withdrawal is disabled until it is resolved.
    </Alert>}

    <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0,1fr)", lg: "minmax(0,1.15fr) minmax(0,1fr)" }, gap: 3, alignItems: "start" }}>
      {/* Fictional ATM terminal: screen + keypad, designed to match the existing navy dashboard. */}
      <Card elevation={5} sx={{ bgcolor: "#152237", color: "#f8fafc", border: "1px solid #34445c", borderRadius: 4 }}>
        <CardContent sx={{ p: { xs: 2, sm: 3 }, "&:last-child": { pb: 3 } }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <LocalAtmOutlined sx={{ color: "#22d3ee", fontSize: 29 }} />
              <Box><Typography fontWeight={800}>CYBERSHIELD 360</Typography><Typography variant="caption" sx={{ color: "#a5b4c4" }}>DEMO ATM</Typography></Box>
            </Stack>
            <Chip size="small" label="TRAINING" sx={{ bgcolor: "#0c4a6e", color: "#e0f2fe", fontWeight: 700 }} />
          </Stack>
          <Box sx={{ borderRadius: 2.5, bgcolor: "#e4f2f5", color: "#102e3b", p: { xs: 2, sm: 3 },
            border: "5px solid #0b1422", minHeight: 238, mb: 2.5 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1} sx={{ mb: 1.5 }}>
              <Chip label={session.loading ? "Loading session" : session.error ? "Unavailable" : STATES[state][0]} size="small"
                color={session.error ? "error" : STATES[state][1]} />
              {active && <Stack direction="row" alignItems="center" spacing={0.5}><TimerOutlined fontSize="small" /><Typography variant="body2" fontWeight={600}>{countdown}</Typography></Stack>}
            </Stack>
            {session.error ? <Alert severity="error">{session.error}</Alert> : session.loading ?
              <Stack alignItems="center" spacing={1} sx={{ py: 4 }}><CircularProgress size={28} /><Typography>Loading ATM session…</Typography></Stack>
              : state === "AWAITING_CODE" ? (
                <Stack spacing={1.5}>
                  <Typography variant="h5" fontWeight={750}>Enter demo code</Typography>
                  <Typography variant="body2">Use keypad below. Public code: <strong>2468</strong></Typography>
                  <Box role="status" aria-label={code.length + " digits entered"} sx={{ display: "flex", gap: 1, justifyContent: "center", my: 1 }}>
                    {[0,1,2,3].map(i => <Box key={i} sx={{ width: 42, height: 48, border: "2px solid #97b5c2", bgcolor: "white",
                      display: "grid", placeItems: "center", borderRadius: 1, fontSize: 24, fontWeight: 750 }}>{i < code.length ? "•" : "–"}</Box>)}
                  </Box>
                  <Typography variant="caption">Remaining attempts: {number(session.data?.remainingAttempts)}</Typography>
                </Stack>
              ) : state === "VERIFIED" ? (
                <Stack spacing={1}>
                  <Typography variant="body2">Available demo balance</Typography>
                  <Typography variant="h3" fontWeight={800} sx={{ fontSize: { xs: "2rem", sm: "2.65rem" }, overflowWrap: "anywhere" }}>
                    {balance.loading ? "Loading…" : money(balance.data?.balance)}
                  </Typography>
                  {balance.error && <Alert severity="error">{balance.error}</Alert>}
                  <Divider sx={{ borderColor: "#b4cbd3" }} />
                  <Typography variant="body2" fontWeight={700}>Withdrawal amount (multiples of ₹100)</Typography>
                  <Box aria-live="polite" sx={{ bgcolor: "white", border: "1px solid #97b5c2", borderRadius: 1.5, px: 2, py: 1 }}>
                    <Typography variant="h5" fontWeight={750}>{amount ? money(Number(amount)) : "₹0"}</Typography>
                  </Box>
                  {amount !== "" && !validWithdrawal(Number(amount)) && <Typography variant="caption" color="error.dark">Choose ₹100–₹10,000, in multiples of ₹100.</Typography>}
                  {validWithdrawal(Number(amount)) && balance.data && Number(amount) > balance.data.balance &&
                   <Typography variant="caption" color="error.dark">Amount exceeds the available virtual balance.</Typography>}
                </Stack>
              ) : (
                <Stack spacing={1.5}>
                  {state === "LOCKED" ? <LockOutlined sx={{ fontSize: 40 }} /> : <CreditCardOutlined sx={{ fontSize: 40 }} />}
                  <Typography variant="h5" fontWeight={750}>{state === "LOCKED" ? "Demo session locked" : "Welcome to the demo ATM"}</Typography>
                  <Typography variant="body2">{state === "LOCKED" ? "Three incorrect code attempts. Start a new training session when ready."
                    : state === "EXPIRED" ? "Your training session expired. Start a new one."
                    : "Start a fictional session using your existing Virtual Banking account. No real card is needed."}</Typography>
                  <Button variant="contained" startIcon={<CreditCardOutlined />} onClick={() => sessionAction("start")}
                    disabled={locked || !!pending} sx={{ alignSelf: "stretch" }}>{state === "NONE" ? "Start practice session" : "Start new session"}</Button>
                </Stack>
              )}
          </Box>
          {(state === "AWAITING_CODE" || state === "VERIFIED") && <>
            {state === "VERIFIED" && <Stack direction="row" gap={0.75} flexWrap="wrap" sx={{ mb: 1.5 }}>
              {[100,500,1000,2000,5000].map(v => <Button key={v} variant="outlined" size="small"
                onClick={() => setAmount(String(v))} disabled={locked || !!pending}
                sx={{ color: "#c9f6fb", borderColor: "#54728a" }}>{money(v)}</Button>)}
            </Stack>}
            <Keypad codeMode={state === "AWAITING_CODE"} value={state === "AWAITING_CODE" ? code : amount}
              update={state === "AWAITING_CODE" ? setCode : setAmount} disabled={locked || !!pending}
              submitDisabled={state === "AWAITING_CODE" ? code.length !== 4 : !canWithdraw}
              submit={state === "AWAITING_CODE" ? () => sessionAction("verify") : prepare} />
          </>}
          {busy && <LinearProgress sx={{ mt: 2 }} aria-label="Processing demo ATM action" />}
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mt: 2.5 }}>
            <Typography variant="caption" sx={{ color: "#9fb4c9" }}>No physical cash or card is issued.</Typography>
            {sessionId && state !== "CLOSED" && <Button color="inherit" size="small" startIcon={<LogoutOutlined />}
              disabled={locked || !!pending} onClick={() => sessionAction("end")}>End session</Button>}
          </Stack>
        </CardContent>
      </Card>
      <Stack spacing={2.5} sx={{ minWidth: 0 }}>
        {receipt && <Card variant="outlined"><CardContent><Stack spacing={1}>
          <Stack direction="row" alignItems="center" spacing={1}><CheckCircleOutline color="success" /><Typography variant="h6" fontWeight={750}>Demo withdrawal receipt</Typography></Stack>
          <Typography variant="h4" color="success.main" fontWeight={750}>{money(receipt.amount)}</Typography>
          <Divider />
          <Typography variant="body2">Receipt #{number(receipt.id)} · Bank transaction #{number(receipt.bankTransactionId)}</Typography>
          <Typography variant="body2">Recorded balance after: {money(receipt.balanceAfter)}</Typography>
          <Typography variant="caption" color="text.secondary">{date(receipt.createdAt)} · DEMO_INR</Typography>
        </Stack></CardContent></Card>}
        <Card variant="outlined"><CardContent>
          <Typography variant="h6" fontWeight={750} sx={{ mb: 1.5 }}>Mini statement</Typography>
          {verified ? <>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>Last five transactions from the shared virtual banking account.</Typography>
            <RemoteAlert remote={mini} /><AtmHistory history={mini.data} mini busy={mini.loading} />
          </> : <Alert severity="info">Verify the public demo code to view the mini statement.</Alert>}
        </CardContent></Card>
        <Card variant="outlined"><CardContent><Stack spacing={1.5}>
          <Stack direction="row" alignItems="center" spacing={1}><ShieldOutlined color="primary" /><Typography variant="h6" fontWeight={750}>ATM safety practice</Typography></Stack>
          <Typography color="text.secondary" variant="body2">Keep private credentials to yourself. Learn to recognize unusual ATM situations using the questions below.</Typography>
          <Button component="a" href="#atm-training-questions" variant="outlined" endIcon={<ArrowForwardOutlined />}>Practice decisions</Button>
        </Stack></CardContent></Card>
      </Stack>
    </Box>

    <Stack spacing={2.5} sx={{ mt: 3 }}>
      <Stack direction={{ xs: "column", sm: "row" }} gap={1.5} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "center" }}>
        <Typography variant="h5" fontWeight={750}>ATM training activity</Typography>
        {isAdmin && <ToggleButtonGroup size="small" exclusive value={scope} aria-label="Statistics scope"
          onChange={(_, next) => { if (next) { setScope(next); setPage(0); } }}>
          <ToggleButton value="mine">My activity</ToggleButton><ToggleButton value="all">All users</ToggleButton>
        </ToggleButtonGroup>}
      </Stack>
      <RemoteAlert remote={stats} />
      <AtmStatCards stats={stats.data} />
      <Card variant="outlined"><CardContent>
        <Typography variant="h6" fontWeight={750} sx={{ mb: 1.5 }}>{overall ? "All users' ATM withdrawal history" : "My ATM withdrawal history"}</Typography>
        <RemoteAlert remote={history} />
        <AtmHistory history={history.data} overall={overall} page={page} setPage={setPage} busy={history.loading} />
        <Typography variant="caption" color="text.secondary">ATM withdrawals are also included in Virtual Banking transactions. Do not add the two counts as unique withdrawals.</Typography>
      </CardContent></Card>
      <Box id="atm-training-questions" sx={{ scrollMarginTop: 90 }}>
        <Typography variant="h5" fontWeight={750} sx={{ mb: 1.5 }}>ATM fraud awareness</Typography>
        <RemoteAlert remote={scenarios} />
        {scenarios.error && <Button size="small" onClick={() => setQuestionsRevision(v => v + 1)}>Retry loading questions</Button>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", md: "repeat(2,minmax(0,1fr))" }, mt: 1 }}>
          {(scenarios.data || []).map(q => <ScenarioCard key={q.id} scenario={q} onRecorded={() => setStatsRevision(v => v + 1)} />)}
        </Box>
      </Box>
    </Stack>

    <Dialog open={dialog} onClose={() => { if (!busy) { if (uncertain) setDialog(false); else discardDraft(); } }} fullWidth maxWidth="xs">
      <DialogTitle>{uncertain ? "Recover demo withdrawal" : "Confirm virtual withdrawal"}</DialogTitle>
      <DialogContent dividers><Stack spacing={2}>
        {pending ? <>
          <Typography color="text.secondary">Amount to withdraw (virtual only)</Typography>
          <Typography variant="h3" fontWeight={750}>{money(pending.amount)}</Typography>
          <Typography variant="body2">This will debit the shared demo banking balance. No actual cash is issued.</Typography>
          {uncertain && <Alert severity="warning">Reuse this exact request ID. If the prior request succeeded, the backend returns its original receipt without deducting again.</Alert>}
          <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: "anywhere" }}>Request ID: {pending.requestId}</Typography>
        </> : <Typography color="text.secondary">This request was rejected. Close this dialog and refresh before making another withdrawal.</Typography>}
        {dialogError && <Alert severity="error">{dialogError}</Alert>}
      </Stack></DialogContent>
      <DialogActions>
        <Button disabled={busy} onClick={() => { if (uncertain || !pending) setDialog(false); else discardDraft(); }}>
          {uncertain || !pending ? "Close" : "Cancel"}
        </Button>
        <Button variant="contained" disabled={busy || !pending} onClick={confirm}>
          {busy ? "Processing…" : uncertain ? "Retry same request" : "Confirm withdrawal"}
        </Button>
      </DialogActions>
    </Dialog>
  </Box>;
}

export default function AtmSimulator() {
  const { user } = useAuth();
  if (!user || !["USER", "ADMIN"].includes(user.role)) return <Alert severity="error">ATM simulator requires an ADMIN or USER account.</Alert>;
  return <AtmWorkspace user={user} key={String(user.id ?? user.username) + ":" + user.role} />;
}
