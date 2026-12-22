import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert, Avatar, Box, Button, Card, CardActionArea, CardContent, Checkbox,
  Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, FormControlLabel, InputAdornment, LinearProgress, Radio, RadioGroup,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead, TablePagination,
  TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import {
  AccountBalanceWalletOutlined, ArrowForwardOutlined, CheckCircleOutline,
  PaymentsOutlined, PersonOutline, QuizOutlined, ReceiptLongOutlined,
  RefreshOutlined, ShieldOutlined, SmartphoneOutlined, StorefrontOutlined,
} from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import {
  getUpiAccount, startUpiAccount, getUpiRecipients, createUpiPayment,
  getUpiPayments, getUpiScenarios, submitUpiScenario, getUpiStatistics,
  getAdminUpiStatistics, getAdminUpiPayments,
} from "../../api/upiApi";

const PAGE_SIZE = 10;
const format = new Intl.NumberFormat("en-IN");
const num = n => typeof n === "number" && Number.isFinite(n) ? format.format(n) : "—";
const money = n => typeof n === "number" && Number.isFinite(n) ? "₹" + format.format(n) : "—";
const time = value => {
  if (typeof value !== "string") return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("en-IN");
};
const DEMO_NAMES = { DEMO_FRIEND: "Demo Friend", TRAINING_STORE: "Training Store" };
const isRecipient = id => typeof id === "string" && Object.prototype.hasOwnProperty.call(DEMO_NAMES, id);

export function validUpiAmount(amount) {
  return Number.isSafeInteger(amount) && amount >= 1 && amount <= 50000;
}
function unwrap(response) {
  if (response?.success !== true || response.data == null) throw new Error("Unexpected API response");
  return response.data;
}
function message(error) {
  const status = error?.response?.status;
  const msg = error?.response?.data?.message;
  if (status === 401) return "Your sign-in has expired. Please sign in again.";
  if (status === 403) return "UPI training requires an ADMIN or USER account.";
  if (status === 404) return "UPI API not found. Check the Spring Boot UPI module.";
  if ([400,409].includes(status) && typeof msg === "string" && msg.trim()) return msg;
  if (status === 400) return "Check the demo amount, recipient and confirmation.";
  if (status === 409) return "The request ID conflicts with an earlier banking action.";
  if (error?.code === "ERR_NETWORK") return "Cannot reach Spring Boot. Check port 8080 and CORS.";
  if (error?.code === "ECONNABORTED") return "The request timed out.";
  return "Request was not completed. Please refresh and retry.";
}
function uuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure random source unavailable");
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const s = [...b].map(v => v.toString(16).padStart(2,"0")).join("");
  return [s.slice(0,8),s.slice(8,12),s.slice(12,16),s.slice(16,20),s.slice(20)].join("-");
}

const object = x => x && typeof x === "object" && !Array.isArray(x);
const accountShape = x => object(x) && typeof x.initialized === "boolean" && Number.isSafeInteger(x.balance) && x.balance >= 0;
const recipientShape = x => Array.isArray(x) && x.every(r => isRecipient(r?.id) && typeof r?.name === "string" && typeof r?.description === "string");
const pageShape = x => object(x) && Array.isArray(x.content);
const scenarioShape = x => Array.isArray(x) && x.every(q => typeof q?.id === "string" &&
  typeof q.title === "string" && typeof q.question === "string" && Array.isArray(q.options) &&
  q.options.every(o => typeof o?.id === "string" && typeof o.text === "string"));
const statsShape = x => object(x) && ["totalPayments","totalDemoAmountPaid","demoStorePayments",
  "demoFriendPayments","fraudPracticeAttempts","safeDecisions"].every(k => Number.isFinite(x[k]) && x[k] >= 0);

function useRemote(load, deps, validate) {
  const [remote, setRemote] = useState({ loading: true, data: null, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    setRemote({ loading: true, data: null, error: "" });
    Promise.resolve().then(() => load({ signal: controller.signal })).then(unwrap).then(data => {
      if (!validate(data)) throw new Error("Unexpected API response");
      if (!controller.signal.aborted) setRemote({ loading: false, data, error: "" });
    }).catch(e => {
      if (!controller.signal.aborted) setRemote({ loading: false, data: null, error: message(e) });
    });
    return () => controller.abort();
  }, deps);
  return remote;
}
function RemoteStatus({ resource }) {
  return resource.error ? <Alert severity="error">{resource.error}</Alert>
    : resource.loading ? <LinearProgress aria-label="Loading UPI training data" /> : null;
}
const pendingKey = key => "cybershield360:upi:pending:" + String(key);
function readPending(key) {
  try {
    const p = JSON.parse(sessionStorage.getItem(pendingKey(key)) || "null");
    return p && /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(p.requestId) &&
      isRecipient(p.recipient) && validUpiAmount(p.amount) && p.confirmed === true ? p : null;
  } catch { return null; }
}
function storePending(key, p) {
  try {
    if (p) sessionStorage.setItem(pendingKey(key), JSON.stringify(p));
    else sessionStorage.removeItem(pendingKey(key));
    return true;
  } catch { return false; }
}

export function UpiStatCards({ stats }) {
  const cards = [
    ["UPI payments", stats?.totalPayments, PaymentsOutlined, "primary.main", num],
    ["Total demo amount paid", stats?.totalDemoAmountPaid, AccountBalanceWalletOutlined, "success.main", money],
    ["Training Store payments", stats?.demoStorePayments, StorefrontOutlined, "info.main", num],
    ["Demo Friend payments", stats?.demoFriendPayments, PersonOutline, "primary.main", num],
    ["Fraud practice attempts", stats?.fraudPracticeAttempts, QuizOutlined, "warning.main", num],
    ["Safe decisions", stats?.safeDecisions, ShieldOutlined, "success.main", num],
  ];
  return <Box sx={{ display:"grid", gap:2, gridTemplateColumns:{
    xs:"repeat(2,minmax(0,1fr))", md:"repeat(3,minmax(0,1fr))", xl:"repeat(6,minmax(0,1fr))"
  } }}>
    {cards.map(([label,v,Icon,color,formatter]) => <Card variant="outlined" key={label} sx={{minWidth:0}}>
      <CardContent>
        <Icon sx={{fontSize:28,color,mb:1}}/>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h5" fontWeight={750} sx={{mt:0.75,overflowWrap:"anywhere"}}>{formatter(v)}</Typography>
      </CardContent>
    </Card>)}
  </Box>;
}

export function UpiHistory({ history, overall = false, page = 0, setPage, busy = false }) {
  const rows = Array.isArray(history?.content) ? history.content : [];
  const total = Number.isSafeInteger(history?.totalElements) && history.totalElements >= 0 ? history.totalElements : 0;
  return <Box>
    <TableContainer>
      <Table size="small" aria-label="UPI training payment history">
        <TableHead><TableRow>
          <TableCell>Receipt</TableCell>
          {overall && <TableCell>User ID</TableCell>}
          <TableCell>Recipient</TableCell>
          <TableCell>Bank transaction</TableCell>
          <TableCell align="right">Demo amount</TableCell>
          <TableCell align="right">Balance after</TableCell>
          <TableCell>Recorded at</TableCell>
        </TableRow></TableHead>
        <TableBody>
          {rows.length === 0 ? <TableRow><TableCell align="center" colSpan={overall?7:6} sx={{py:4}}>
            {busy?"Loading payments…":history?"No demo payments yet.":"History unavailable."}
          </TableCell></TableRow> : rows.map((r,i) => <TableRow hover key={r?.id??i}>
            <TableCell>#{num(r?.id)}</TableCell>
            {overall && <TableCell>{num(r?.userId)}</TableCell>}
            <TableCell>{typeof r?.recipientName==="string"?r.recipientName:DEMO_NAMES[r?.recipient]||"—"}</TableCell>
            <TableCell>{num(r?.bankTransactionId)}</TableCell>
            <TableCell align="right">{money(r?.amount)}</TableCell>
            <TableCell align="right">{money(r?.balanceAfter)}</TableCell>
            <TableCell sx={{whiteSpace:"nowrap"}}>{time(r?.createdAt)}</TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
    </TableContainer>
    {history && <TablePagination component="div" count={total} rowsPerPage={PAGE_SIZE}
      rowsPerPageOptions={[PAGE_SIZE]} page={Math.min(page,Math.max(0,Math.ceil(total/PAGE_SIZE)-1))}
      disabled={busy} onPageChange={(_,n)=>setPage(n)}/>}
  </Box>;
}

function Scenario({ scenario, onRecorded }) {
  const [option,setOption] = useState("");
  const [result,setResult] = useState(null);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const guard = useRef(false);
  async function submit() {
    if (!option || result || guard.current) return;
    guard.current=true; setBusy(true); setError("");
    try {
      const data=unwrap(await submitUpiScenario(scenario.id,option));
      if (typeof data.correct!=="boolean") throw new Error("Unexpected result");
      setResult(data); onRecorded();
    } catch(e) { setError(message(e)+" Check the attempt count before repeating."); }
    finally { guard.current=false;setBusy(false); }
  }
  return <Card variant="outlined" sx={{height:"100%"}}><CardContent><Stack spacing={1.5}>
    <Typography fontWeight={750}>{scenario.title}</Typography>
    <Typography variant="body2" color="text.secondary">{scenario.question}</Typography>
    <RadioGroup aria-label={scenario.title} value={option} onChange={e=>{setOption(e.target.value);setError("");}}>
      {scenario.options.map(o=><FormControlLabel key={o.id} value={o.id} control={<Radio size="small"/>}
        label={<Typography variant="body2">{o.text}</Typography>} disabled={busy||!!result}/>)}
    </RadioGroup>
    <Button variant="outlined" disabled={!option||busy||!!result} onClick={submit}>
      {busy?"Recording…":result?"Decision recorded":"Check decision"}
    </Button>
    {error && <Alert severity="error">{error}</Alert>}
    {result && <Alert severity={result.correct?"success":"warning"}>
      <Typography fontWeight={700}>{result.correct?"Safe decision":"Review your decision"}</Typography>
      {typeof result.explanation==="string"?result.explanation:""}
    </Alert>}
    {result && <Button size="small" onClick={()=>{setOption("");setResult(null);setError("");}}>Practice again</Button>}
  </Stack></CardContent></Card>;
}

function RecipientOption({ item, selected, choose, disabled }) {
  const Icon=item.id==="TRAINING_STORE"?StorefrontOutlined:PersonOutline;
  return <Card variant="outlined" sx={{
    borderColor:selected?"primary.main":"divider",
    borderWidth:selected?2:1,
    bgcolor:selected?"action.selected":"background.paper",
    height:"100%",
  }}>
    <CardActionArea onClick={choose} disabled={disabled} aria-pressed={selected} sx={{height:"100%",p:2}}>
      <Stack direction="row" gap={1.5} alignItems="flex-start">
        <Avatar sx={{bgcolor:item.id==="TRAINING_STORE"?"#075985":"#155e75",color:"#e0f2fe",width:40,height:40}}>
          <Icon/>
        </Avatar>
        <Box sx={{flex:1,minWidth:0}}>
          <Typography fontWeight={750}>{item.name}</Typography>
          <Typography variant="caption" color="text.secondary">{item.description}</Typography>
        </Box>
        {selected && <CheckCircleOutline color="primary" fontSize="small"/>}
      </Stack>
    </CardActionArea>
  </Card>;
}

function UpiWorkspace({user}) {
  const userKey = user.id ?? user.username ?? user.role;
  const base = "/" + user.role.toLowerCase();
  const isAdmin = user.role === "ADMIN";
  const [revision,setRevision]=useState(0);
  const [scope,setScope]=useState("mine");
  const [page,setPage]=useState(0);
  const [statsRevision,setStatsRevision]=useState(0);
  const [questionRevision,setQuestionRevision]=useState(0);
  const overall=isAdmin&&scope==="all";
  const [recipient,setRecipient]=useState("");
  const [amount,setAmount]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [receipt,setReceipt]=useState(null);
  const [dialog,setDialog]=useState(false);
  const [reviewed,setReviewed]=useState(false);
  const [pending,setPending]=useState(()=>readPending(userKey));
  const [uncertain,setUncertain]=useState(()=>!!readPending(userKey));
  const [dialogError,setDialogError]=useState("");
  const [storageWarning,setStorageWarning]=useState(false);
  const guard=useRef(false);
  const refresh=()=>setRevision(v=>v+1);
  const account=useRemote(getUpiAccount,[revision],accountShape);
  const recipients=useRemote(getUpiRecipients,[revision],recipientShape);
  const stats=useRemote(overall?getAdminUpiStatistics:getUpiStatistics,[overall,revision,statsRevision],statsShape);
  const history=useRemote(opts=>(overall?getAdminUpiPayments:getUpiPayments)(page,PAGE_SIZE,opts),[overall,page,revision],pageShape);
  const scenarios=useRemote(getUpiScenarios,[questionRevision],scenarioShape);

  const chosen=(recipients.data||[]).find(r=>r.id===recipient);
  const numericAmount=Number(amount);
  const formDisabled=busy||!!pending||account.loading||!account.data?.initialized||recipients.loading||!!recipients.error;
  const canReview=!formDisabled&&!!chosen&&validUpiAmount(numericAmount)&&numericAmount<=account.data.balance;

  async function initialize() {
    if (guard.current||pending||account.loading||account.error) return;
    guard.current=true;setBusy(true);setNotice("");setError("");
    try {
      const data=unwrap(await startUpiAccount());
      if(!accountShape(data)||!data.initialized)throw new Error("Invalid account");
      setNotice("Shared virtual account is ready. Existing account funds were not reset.");
    } catch(e){setError(message(e));}
    finally{refresh();setBusy(false);guard.current=false;}
  }
  function review() {
    if(!canReview||guard.current)return;
    try {
      // Only the review action generates a draft ID. Confirmation persists it before sending.
      setPending({requestId:uuid(),recipient:chosen.id,amount:numericAmount,confirmed:true});
      setReviewed(false);setUncertain(false);setDialogError("");setReceipt(null);setDialog(true);
    }catch{setError("Could not create a unique demo request. Refresh and try again.");}
  }
  function closeDialog() {
    if(busy)return;
    setDialog(false);
    if(!uncertain){setPending(null);setReviewed(false);setDialogError("");}
  }
  async function confirm() {
    if(!pending||guard.current||(!reviewed&&!uncertain))return;
    guard.current=true;setBusy(true);setDialogError("");setError("");setNotice("");
    if(!storePending(userKey,pending))setStorageWarning(true);
    setUncertain(true);
    try {
      const data=unwrap(await createUpiPayment(pending));
      if(data?.requestId!==pending.requestId||data.recipient!==pending.recipient||data.amount!==pending.amount
         ||!Number.isFinite(data.id)||!Number.isFinite(data.balanceAfter)||data.currency!=="DEMO_INR")
        throw new Error("Unexpected payment receipt");
      if(!storePending(userKey,null))setStorageWarning(true);
      setPending(null);setUncertain(false);setDialog(false);setReviewed(false);
      setReceipt(data);setNotice("Virtual payment recorded in your shared banking account.");
      setAmount("");setPage(0);
    }catch(e){
      const definite=[400,409].includes(e?.response?.status);
      setDialogError(message(e)+(definite?" The request was rejected. Refresh before creating another payment."
        :" Outcome uncertain. Retry this same request ID rather than starting a new payment."));
      if(definite){if(!storePending(userKey,null))setStorageWarning(true);setPending(null);setUncertain(false);setReviewed(false);}
    }finally{refresh();setBusy(false);guard.current=false;}
  }

  return <Box sx={{minWidth:0}}>
    <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" gap={2} sx={{mb:3}}>
      <Box>
        <Typography variant="h4" fontWeight={800}>UPI Payment Simulator</Typography>
        <Typography color="text.secondary" sx={{mt:0.5}}>Practice secure digital payments and recognize suspicious requests.</Typography>
      </Box>
      <Stack direction="row" gap={1} alignItems="center">
        <Button component={Link} to={base+"/banking"} variant="outlined" endIcon={<ArrowForwardOutlined/>}>Virtual Banking</Button>
        <Button variant="outlined" startIcon={<RefreshOutlined/>} onClick={refresh} disabled={busy}>Refresh</Button>
      </Stack>
    </Stack>
    <Alert severity="info" sx={{mb:2.5}}>
      Training only — all amounts are fictional (DEMO_INR). This simulator does not accept real UPI IDs, PINs, OTPs, phone numbers or payment links.
    </Alert>
    {notice&&<Alert severity="success" onClose={()=>setNotice("")} sx={{mb:2}}>{notice}</Alert>}
    {error&&<Alert severity="error" onClose={()=>setError("")} sx={{mb:2}}>{error}</Alert>}
    {storageWarning&&<Alert severity="warning" sx={{mb:2}}>Pending-request storage was unavailable. Keep this page open and check payment history before retrying after a reload.</Alert>}
    {pending&&uncertain&&<Alert severity="warning" sx={{mb:2}} action={<Button color="inherit" onClick={()=>setDialog(true)} disabled={busy}>Review / retry</Button>}>
      A payment of {money(pending.amount)} to {DEMO_NAMES[pending.recipient]} is pending confirmation. Retry the original request only; new payments stay disabled until resolved.
    </Alert>}
    <Box sx={{display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",lg:"minmax(0,1fr) minmax(0,1.2fr)"},gap:3,alignItems:"start"}}>
      <Stack spacing={2.5} sx={{minWidth:0}}>
        <Card sx={{bgcolor:"#0b2439",borderRadius:3,color:"#f8fafc",border:"1px solid #24536b"}}>
          <CardContent sx={{p:{xs:2.5,sm:3}, "&:last-child":{pb:3}}}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{mb:3}}>
              <Stack direction="row" spacing={1} alignItems="center">
                <SmartphoneOutlined sx={{color:"#22d3ee",fontSize:29}}/>
                <Typography fontWeight={750}>CyberShield360 Wallet</Typography>
              </Stack>
              <Chip size="small" label="DEMO" sx={{color:"#d1fae5",bgcolor:"#115e59",fontWeight:700}}/>
            </Stack>
            <Typography variant="body2" sx={{color:"#bdd5e1"}}>Shared virtual balance</Typography>
            {account.loading?<CircularProgress size={29} sx={{mt:1.5,color:"#22d3ee"}}/>:
              <Typography variant="h3" fontWeight={800} sx={{my:1,overflowWrap:"anywhere"}}>{money(account.data?.balance)}</Typography>}
            <Typography variant="caption" sx={{color:"#bdd5e1"}}>Connected to Virtual Banking and ATM Simulator.</Typography>
            {account.error&&<Alert severity="error" sx={{mt:2}}>{account.error}</Alert>}
            {account.data&&!account.data.initialized&&<Button fullWidth variant="contained" onClick={initialize} disabled={busy||!!pending} sx={{mt:2}}>
              {busy?"Initializing…":"Start virtual account"}
            </Button>}
            {account.data?.initialized&&<Stack direction="row" spacing={1} sx={{mt:2}}>
              <Button component={Link} to={base+"/banking"} variant="outlined" sx={{color:"#d6f5ff",borderColor:"#4c7186"}}>Manage balance</Button>
              <Button component={Link} to={base+"/atm"} variant="outlined" sx={{color:"#d6f5ff",borderColor:"#4c7186"}}>ATM simulator</Button>
            </Stack>}
          </CardContent>
        </Card>
        {receipt&&<Card variant="outlined"><CardContent><Stack spacing={1.5}>
          <Stack direction="row" spacing={1} alignItems="center"><CheckCircleOutline color="success"/><Typography variant="h6" fontWeight={750}>Demo payment receipt</Typography></Stack>
          <Typography variant="h3" fontWeight={800} color="success.main">{money(receipt.amount)}</Typography>
          <Typography color="text.secondary">Paid to {receipt.recipientName||DEMO_NAMES[receipt.recipient]}</Typography>
          <Divider/>
          <Stack direction="row" justifyContent="space-between"><Typography variant="body2">Receipt</Typography><Typography fontWeight={650}>#{num(receipt.id)}</Typography></Stack>
          <Stack direction="row" justifyContent="space-between"><Typography variant="body2">Bank transaction</Typography><Typography fontWeight={650}>#{num(receipt.bankTransactionId)}</Typography></Stack>
          <Stack direction="row" justifyContent="space-between"><Typography variant="body2">Recorded balance after</Typography><Typography fontWeight={650}>{money(receipt.balanceAfter)}</Typography></Stack>
          <Typography variant="caption" color="text.secondary">{time(receipt.createdAt)} · DEMO_INR</Typography>
        </Stack></CardContent></Card>}
        <Card variant="outlined"><CardContent><Stack spacing={1.5}>
          <Stack direction="row" alignItems="center" spacing={1}><ShieldOutlined color="primary"/><Typography fontWeight={750}>Practice safer payment decisions</Typography></Stack>
          <Typography variant="body2" color="text.secondary">Check the recipient, amount and action before confirming. The awareness exercises never transfer money.</Typography>
          <Button component="a" href="#upi-awareness" variant="outlined" endIcon={<ArrowForwardOutlined/>}>Practice fraud scenarios</Button>
        </Stack></CardContent></Card>
      </Stack>

      <Card variant="outlined" sx={{borderRadius:3}}>
        <CardContent sx={{p:{xs:2.5,sm:3}}}>
          <Stack spacing={2.5}>
            <Stack direction="row" gap={1.5} alignItems="center"><PaymentsOutlined color="primary" sx={{fontSize:32}}/><Box>
              <Typography variant="h6" fontWeight={750}>Make a virtual payment</Typography>
              <Typography color="text.secondary" variant="body2">Select a listed fictional recipient and enter an amount.</Typography>
            </Box></Stack>
            <RemoteStatus resource={recipients}/>
            <Typography fontWeight={700}>Choose recipient</Typography>
            <Box sx={{display:"grid",gap:1.5,gridTemplateColumns:{xs:"1fr",sm:"repeat(2,minmax(0,1fr))"}}}>
              {(recipients.data||[]).map(r=><RecipientOption key={r.id} item={r} selected={recipient===r.id} choose={()=>setRecipient(r.id)} disabled={formDisabled}/>)}
            </Box>
            {!recipients.loading&&!recipients.error&&recipients.data?.length===0&&<Alert severity="warning">No fictional recipients are configured.</Alert>}
            <Divider/>
            <TextField fullWidth label="Demo amount" value={amount} disabled={formDisabled}
              onChange={e=>{if(/^\d{0,5}$/.test(e.target.value))setAmount(e.target.value);}}
              slotProps={{input:{startAdornment:<InputAdornment position="start">₹</InputAdornment>},htmlInput:{inputMode:"numeric",maxLength:5}}}
              error={amount!==""&&(!validUpiAmount(numericAmount)||(account.data&&numericAmount>account.data.balance))}
              helperText={amount!==""&&!validUpiAmount(numericAmount)?"Enter a whole demo amount from ₹1 to ₹50,000."
                :account.data&&numericAmount>account.data.balance?"Amount exceeds the available demo balance.":"Whole virtual rupees only."}/>
            <Stack direction="row" gap={1} flexWrap="wrap">
              {[100,250,500,1000,2000].map(n=><Button key={n} size="small" variant="outlined"
                disabled={formDisabled} onClick={()=>setAmount(String(n))}>{money(n)}</Button>)}
            </Stack>
            <Box sx={{bgcolor:"action.hover",borderRadius:2,p:2}}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
                <Typography variant="body2" color="text.secondary">Payment amount</Typography>
                <Typography variant="h5" fontWeight={750}>{money(amount===""?0:numericAmount)}</Typography>
              </Stack>
              <Stack direction="row" justifyContent="space-between" gap={1} sx={{mt:1}}>
                <Typography variant="body2" color="text.secondary">Estimated remaining balance</Typography>
                <Typography fontWeight={650}>{account.data?.initialized&&validUpiAmount(numericAmount)&&numericAmount<=account.data.balance?money(account.data.balance-numericAmount):"—"}</Typography>
              </Stack>
            </Box>
            <Button fullWidth variant="contained" size="large" onClick={review} disabled={!canReview}
              endIcon={<ArrowForwardOutlined/>} sx={{minHeight:50,fontWeight:750}}>
              Review payment
            </Button>
            {!account.loading&&account.data&&!account.data.initialized&&<Alert severity="info">Start your virtual account first.</Alert>}
          </Stack>
        </CardContent>
      </Card>
    </Box>

    <Stack spacing={2.5} sx={{mt:3}}>
      <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} gap={1}>
        <Typography variant="h5" fontWeight={750}>UPI training activity</Typography>
        {isAdmin&&<ToggleButtonGroup size="small" value={scope} exclusive aria-label="Statistics scope"
          onChange={(_,v)=>{if(v){setScope(v);setPage(0);}}}>
          <ToggleButton value="mine">My activity</ToggleButton>
          <ToggleButton value="all">All users</ToggleButton>
        </ToggleButtonGroup>}
      </Stack>
      <RemoteStatus resource={stats}/>
      <UpiStatCards stats={stats.data}/>
      <Card variant="outlined"><CardContent>
        <Typography variant="h6" fontWeight={750} sx={{mb:2}}>{overall?"All users' UPI payment history":"My UPI payment history"}</Typography>
        <RemoteStatus resource={history}/>
        <UpiHistory history={history.data} overall={overall} page={page} setPage={setPage} busy={history.loading}/>
        <Typography variant="caption" color="text.secondary">UPI payments are included in shared Virtual Banking transaction counts. All recipients and amounts are fictional.</Typography>
      </CardContent></Card>
      <Box id="upi-awareness" sx={{scrollMarginTop:90}}>
        <Typography variant="h5" fontWeight={750} sx={{mb:1}}>UPI fraud awareness</Typography>
        <Typography variant="body2" color="text.secondary" sx={{mb:2}}>Choose the safest response. Your practice result is recorded by the backend, without changing the balance.</Typography>
        <RemoteStatus resource={scenarios}/>
        {scenarios.error&&<Button size="small" onClick={()=>setQuestionRevision(v=>v+1)}>Retry questions</Button>}
        <Box sx={{display:"grid",gap:2,gridTemplateColumns:{xs:"1fr",md:"repeat(2,minmax(0,1fr))",xl:"repeat(3,minmax(0,1fr))"},mt:1}}>
          {(scenarios.data||[]).map(q=><Scenario key={q.id} scenario={q} onRecorded={()=>setStatsRevision(v=>v+1)}/>)}
        </Box>
      </Box>
    </Stack>

    <Dialog open={dialog} fullWidth maxWidth="xs" onClose={closeDialog}>
      <DialogTitle>{uncertain?"Recover virtual payment":"Review virtual payment"}</DialogTitle>
      <DialogContent dividers><Stack spacing={2}>
        {pending?<>
          <Typography color="text.secondary" variant="body2">Fictional recipient</Typography>
          <Typography variant="h6" fontWeight={750}>{DEMO_NAMES[pending.recipient]}</Typography>
          <Typography variant="h3" fontWeight={800}>{money(pending.amount)}</Typography>
          <Typography variant="body2">This action debits only the shared demo balance. No actual recipient is credited.</Typography>
          {uncertain?<Alert severity="warning">Use the same request ID to recover the result. The backend returns the original receipt if the payment was already recorded.</Alert>:
            <FormControlLabel control={<Checkbox checked={reviewed} onChange={e=>setReviewed(e.target.checked)} disabled={busy}/>}
              label="I reviewed the fictional recipient and amount."/>}
          <Typography variant="caption" color="text.secondary" sx={{overflowWrap:"anywhere"}}>Request ID: {pending.requestId}</Typography>
        </>:<Typography variant="body2">The request was rejected. Close and refresh before making a new payment.</Typography>}
        {dialogError&&<Alert severity="error">{dialogError}</Alert>}
      </Stack></DialogContent>
      <DialogActions>
        <Button onClick={closeDialog} disabled={busy}>{uncertain||!pending?"Close":"Cancel"}</Button>
        <Button variant="contained" disabled={busy||!pending||(!reviewed&&!uncertain)} onClick={confirm}>
          {busy?"Processing…":uncertain?"Retry same request":"Confirm demo payment"}
        </Button>
      </DialogActions>
    </Dialog>
  </Box>;
}

export default function UpiSimulator(){
  const {user}=useAuth();
  if(!user||!["ADMIN","USER"].includes(user.role))return <Alert severity="error">UPI simulator requires an ADMIN or USER account.</Alert>;
  return <UpiWorkspace key={String(user.id??user.username)+":"+user.role} user={user}/>;
}
