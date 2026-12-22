import { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Divider,
  FormControl, InputLabel, LinearProgress, MenuItem, Select, Stack, Table,
  TableBody, TableCell, TableContainer, TableHead, TablePagination, TableRow,
  ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import {
  ArrowDownwardOutlined, ArrowForwardOutlined, CheckCircleOutline, CloudOutlined,
  ComputerOutlined, GppBadOutlined, LanOutlined, RefreshOutlined,
  RouterOutlined, SecurityOutlined, ShieldOutlined, StorageOutlined,
} from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import {
  getFirewallRules, getFirewallScenarios, simulateFirewall, getFirewallStatistics,
  getFirewallHistory, getAdminFirewallStatistics, getAdminFirewallHistory,
} from "../../api/firewallApi";

const SIZE = 10;
const digits = new Intl.NumberFormat("en-IN");
const count = n => Number.isSafeInteger(n) && n >= 0 ? digits.format(n) : "—";
const text = x => typeof x === "string" ? x : "—";
const actionOk = a => a === "ALLOW" || a === "BLOCK";
const zoneNames = {
  STUDENT_LAB: "Student lab", ADMIN_LAB: "Admin lab", GUEST_WIFI: "Guest Wi-Fi",
  PUBLIC_WEB: "Public web", INTERNAL_SERVER: "Internal server",
  APPROVED_RESOLVER: "Approved resolver", ANY: "Any zone",
};
const zone = z => zoneNames[z] || text(z);
const stamp = d => {
  if (typeof d !== "string") return "—";
  const parsed = new Date(d);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString("en-IN");
};

export function validFirewallStats(s) {
  const keys = ["totalSimulations", "allowedTraffic", "blockedTraffic", "correctDecisions", "incorrectDecisions"];
  return !!s && keys.every(k => Number.isSafeInteger(s[k]) && s[k] >= 0) &&
    s.totalSimulations === s.allowedTraffic + s.blockedTraffic &&
    s.totalSimulations === s.correctDecisions + s.incorrectDecisions;
}
const validScenario = s => typeof s?.id === "string" && typeof s.title === "string" &&
  typeof s.description === "string" && typeof s.sourceZone === "string" &&
  typeof s.destinationZone === "string" && typeof s.protocol === "string" &&
  Number.isInteger(s.destinationPort) && s.destinationPort >= 1 && s.destinationPort <= 65535;
const validPolicy = p => typeof p?.version === "string" && Array.isArray(p.rules) && p.rules.length > 0 &&
  p.rules.every(r => typeof r?.id === "string" && Number.isInteger(r.priority) &&
    typeof r.sourceZone === "string" && typeof r.destinationZone === "string" &&
    typeof r.protocol === "string" && (r.destinationPort === null || Number.isInteger(r.destinationPort)) &&
    actionOk(r.action) && typeof r.explanation === "string");
const validCatalog = a => Array.isArray(a) && a.every(validScenario);
const validPage = a => Array.isArray(a?.content) && Number.isSafeInteger(a.totalElements) && a.totalElements >= 0;
function unwrap(response) {
  if (response?.success !== true || response.data == null) throw new Error("Unexpected API response.");
  return response.data;
}
function errorText(err) {
  switch (err?.response?.status) {
    case 401: return "Your session has expired. Please sign in again.";
    case 403: return "This account cannot access the requested training data.";
    case 404: return "Firewall API not found. Verify the Spring Boot module.";
    case 400:
    case 409: {
      const message = err.response?.data?.message;
      return typeof message === "string" && message.trim() ? message : "The request was rejected.";
    }
  }
  if (err?.code === "ERR_NETWORK") return "Cannot reach Spring Boot. Check port 8080 and CORS.";
  if (err?.code === "ECONNABORTED") return "The request timed out.";
  return "Could not complete the request. Please retry.";
}
function useRemote(load, deps, validate) {
  const [state,setState] = useState({data:null, loading:true, error:""});
  useEffect(() => {
    const controller = new AbortController();
    setState({data:null, loading:true, error:""});
    Promise.resolve().then(() => load({signal:controller.signal})).then(unwrap).then(data => {
      if (!validate(data)) throw new Error("Unexpected response.");
      if (!controller.signal.aborted) setState({data, loading:false, error:""});
    }).catch(err => {
      if (!controller.signal.aborted) setState({data:null, loading:false, error:errorText(err)});
    });
    return () => controller.abort();
  }, deps);
  return state;
}
function Status({resource}) {
  return resource.error ? <Alert severity="error">{resource.error}</Alert>
    : resource.loading ? <LinearProgress aria-label="Loading firewall data"/> : null;
}
function uuid() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  if (!globalThis.crypto?.getRandomValues) throw new Error("Secure random source unavailable");
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const hex = [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join("-");
}
const storageKey = key => "cybershield360:firewall:pending:" + key;
const validPending = p => typeof p?.requestId === "string" &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(p.requestId) &&
  typeof p.scenarioId === "string" && p.scenarioId.length > 0 && p.scenarioId.length <= 40 && actionOk(p.selectedAction);
function restore(key) {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey(key)) || "null");
    return validPending(value) ? value : null;
  } catch { return null; }
}
function remember(key, value) {
  try {
    if (value) sessionStorage.setItem(storageKey(key), JSON.stringify(value));
    else sessionStorage.removeItem(storageKey(key));
    return true;
  } catch { return false; }
}
export function validFirewallReceipt(data, p) {
  return Number.isSafeInteger(data?.id) && data.id > 0 &&
    data.requestId === p.requestId && data.scenarioId === p.scenarioId &&
    data.selectedAction === p.selectedAction && actionOk(data.actualAction) &&
    data.correct === (data.selectedAction === data.actualAction) &&
    typeof data.matchedRuleId === "string" && typeof data.explanation === "string" &&
    typeof data.policyVersion === "string";
}

function DecisionChip({decision}) {
  return <Chip size="small" label={actionOk(decision) ? decision : "—"}
    color={decision === "ALLOW" ? "success" : decision === "BLOCK" ? "error" : "default"}
    variant="outlined" sx={{fontWeight:750}}/>;
}

export function FirewallStatCards({stats}) {
  const cards = [
    ["Total simulations",stats?.totalSimulations,LanOutlined,"primary.main"],
    ["Policy allowed",stats?.allowedTraffic,CheckCircleOutline,"success.main"],
    ["Policy blocked",stats?.blockedTraffic,GppBadOutlined,"error.main"],
    ["Correct decisions",stats?.correctDecisions,ShieldOutlined,"success.main"],
    ["Incorrect decisions",stats?.incorrectDecisions,SecurityOutlined,"warning.main"],
  ];
  return <Box sx={{display:"grid",gap:2,gridTemplateColumns:{xs:"repeat(2,minmax(0,1fr))",lg:"repeat(5,minmax(0,1fr))"}}}>
    {cards.map(([label,n,Icon,color])=><Card key={label} variant="outlined" sx={{minWidth:0}}>
      <CardContent><Icon sx={{fontSize:28,color,mb:1}}/><Typography color="text.secondary" variant="body2">{label}</Typography>
        <Typography variant="h5" fontWeight={750} sx={{mt:0.75,overflowWrap:"anywhere"}}>{count(n)}</Typography>
      </CardContent>
    </Card>)}
  </Box>;
}

export function PacketFlow({scenario, result}) {
  const outcome = result?.actualAction;
  const statusColor = outcome === "ALLOW" ? "#4ade80" : outcome === "BLOCK" ? "#fca5a5" : "#67e8f9";
  const Node = ({Icon,label,detail}) => <Box sx={{border:"1px solid #34516a",bgcolor:"#102b40",p:2,borderRadius:2,flex:1,minWidth:0,textAlign:"center"}}>
    <Icon sx={{fontSize:37,color:"#67e8f9"}}/>
    <Typography fontWeight={750} sx={{mt:0.75,overflowWrap:"anywhere"}}>{label}</Typography>
    <Typography variant="caption" sx={{color:"#bdd5e1"}}>{detail}</Typography>
  </Box>;
  const Arrow = () => <Box sx={{display:"flex",justifyContent:"center",alignItems:"center",color:statusColor,flexShrink:0}}>
    <ArrowForwardOutlined sx={{display:{xs:"none",sm:"block"}}}/><ArrowDownwardOutlined sx={{display:{xs:"block",sm:"none"}}}/>
  </Box>;
  return <Card sx={{bgcolor:"#0b2134",color:"#f0f9ff",border:"1px solid #27465e",borderRadius:3}}>
    <CardContent sx={{p:{xs:2,sm:3}}}>
      <Typography variant="h6" fontWeight={750}>Virtual packet flow</Typography>
      <Typography variant="body2" sx={{color:"#bdd5e1",mb:3}}>The packet is evaluated in software only.</Typography>
      <Stack direction={{xs:"column",sm:"row"}} spacing={1} alignItems="stretch">
        <Node Icon={scenario?.sourceZone==="PUBLIC_WEB"?CloudOutlined:ComputerOutlined}
          label={scenario?zone(scenario.sourceZone):"Source"} detail="Fictional source zone"/>
        <Arrow/>
        <Box sx={{flex:1,minWidth:0,textAlign:"center",border:"2px solid "+statusColor,bgcolor:"#11344b",borderRadius:2,p:2}}>
          <RouterOutlined sx={{fontSize:36,color:statusColor}}/>
          <Typography fontWeight={750}>Firewall</Typography>
          <Typography variant="caption" sx={{color:statusColor}}>{outcome || "Awaiting decision"}</Typography>
          {result&&<Typography variant="caption" display="block" sx={{color:"#bdd5e1",mt:0.5}}>{text(result.matchedRuleId)}</Typography>}
        </Box>
        <Arrow/>
        <Node Icon={StorageOutlined} label={scenario?zone(scenario.destinationZone):"Destination"}
          detail={outcome==="BLOCK"?"Virtual packet blocked":outcome==="ALLOW"?"Virtual packet allowed":"Fictional destination zone"}/>
      </Stack>
      <Stack direction="row" flexWrap="wrap" gap={1} sx={{mt:2}}>
        <Chip size="small" label={"Protocol: "+text(scenario?.protocol)} sx={{color:"#e0f2fe",bgcolor:"#1c4159"}}/>
        <Chip size="small" label={"Destination port: "+count(scenario?.destinationPort)} sx={{color:"#e0f2fe",bgcolor:"#1c4159"}}/>
      </Stack>
      <Typography variant="caption" sx={{color:"#bdd5e1",display:"block",mt:2}}>A simulated ALLOW does not certify that real traffic is trustworthy.</Typography>
    </CardContent>
  </Card>;
}

export function FirewallPolicy({policy}) {
  return <TableContainer><Table size="small" aria-label="Firewall policy rules">
    <TableHead><TableRow><TableCell>Priority / rule</TableCell><TableCell>Source</TableCell><TableCell>Destination</TableCell>
      <TableCell>Protocol</TableCell><TableCell>Port</TableCell><TableCell>Action</TableCell><TableCell>Explanation</TableCell></TableRow></TableHead>
    <TableBody>{(policy?.rules||[]).map(r=><TableRow key={r.id} hover>
      <TableCell sx={{whiteSpace:"nowrap"}}>{count(r.priority)} · {r.id}</TableCell>
      <TableCell>{zone(r.sourceZone)}</TableCell><TableCell>{zone(r.destinationZone)}</TableCell>
      <TableCell>{r.protocol}</TableCell><TableCell>{r.destinationPort===null?"Any":count(r.destinationPort)}</TableCell>
      <TableCell><DecisionChip decision={r.action}/></TableCell><TableCell sx={{minWidth:180}}>{r.explanation}</TableCell>
    </TableRow>)}</TableBody>
  </Table></TableContainer>;
}

export function FirewallHistory({history, overall=false, page=0, setPage, busy=false}) {
  const rows = Array.isArray(history?.content)?history.content:[];
  const total = Number.isSafeInteger(history?.totalElements)?history.totalElements:0;
  return <Box><TableContainer><Table size="small" aria-label="Firewall simulation history">
    <TableHead><TableRow>
      <TableCell>ID</TableCell>{overall&&<TableCell>User ID</TableCell>}
      <TableCell>Scenario</TableCell><TableCell>Your prediction</TableCell><TableCell>Policy action</TableCell>
      <TableCell>Result</TableCell><TableCell>Rule</TableCell><TableCell>Recorded at</TableCell>
    </TableRow></TableHead>
    <TableBody>{rows.length===0?<TableRow><TableCell colSpan={overall?8:7} align="center" sx={{py:4}}>
      {busy?"Loading simulations…":history?"No simulations recorded yet.":"History unavailable."}
    </TableCell></TableRow>:rows.map((r,i)=><TableRow hover key={r?.id??i}>
      <TableCell>#{count(r?.id)}</TableCell>{overall&&<TableCell>{count(r?.userId)}</TableCell>}
      <TableCell sx={{minWidth:160}}>{text(r?.scenarioTitle)}<Typography variant="caption" display="block" color="text.secondary">{zone(r?.sourceZone)} → {zone(r?.destinationZone)}</Typography></TableCell>
      <TableCell><DecisionChip decision={r?.selectedAction}/></TableCell>
      <TableCell><DecisionChip decision={r?.actualAction}/></TableCell>
      <TableCell><Chip size="small" color={r?.correct===true?"success":r?.correct===false?"warning":"default"}
        label={r?.correct===true?"Correct":r?.correct===false?"Incorrect":"—"}/></TableCell>
      <TableCell>{text(r?.matchedRuleId)}</TableCell>
      <TableCell sx={{whiteSpace:"nowrap"}}>{stamp(r?.createdAt)}</TableCell>
    </TableRow>)}</TableBody>
  </Table></TableContainer>
    {history&&<TablePagination component="div" count={total} rowsPerPage={SIZE} rowsPerPageOptions={[SIZE]}
      page={Math.min(page,Math.max(0,Math.ceil(total/SIZE)-1))} onPageChange={(_,n)=>setPage(n)} disabled={busy}/>}
  </Box>;
}

function FirewallWorkspace({user}) {
  const key=String(user.id??user.username);
  const [revision,setRevision]=useState(0);
  const [scope,setScope]=useState("mine");
  const [page,setPage]=useState(0);
  const [selected,setSelected]=useState("");
  const [choice,setChoice]=useState("");
  const [result,setResult]=useState(null);
  const [pending,setPending]=useState(()=>restore(key));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [storageWarning,setStorageWarning]=useState(false);
  const guard=useRef(false);
  const overall=user.role==="ADMIN"&&scope==="all";
  const policy=useRemote(getFirewallRules,[revision],validPolicy);
  const catalog=useRemote(getFirewallScenarios,[revision],validCatalog);
  const stats=useRemote(overall?getAdminFirewallStatistics:getFirewallStatistics,[overall,revision],validFirewallStats);
  const history=useRemote(opts=>(overall?getAdminFirewallHistory:getFirewallHistory)(page,SIZE,opts),[overall,page,revision],validPage);
  const scenarios=catalog.data||[];
  const effectiveId=pending?.scenarioId||selected||scenarios[0]?.id||"";
  const scenario=scenarios.find(s=>s.id===effectiveId);
  const matchingResult=result?.scenarioId===effectiveId?result:null;
  function refresh(){setRevision(n=>n+1);}
  function chooseScenario(id){if(pending||busy)return;setSelected(id);setChoice("");setResult(null);setError("");}
  async function submit(){
    if(guard.current||busy)return;
    let p=pending;
    if(!p){
      if(!scenario||!actionOk(choice)||policy.loading||!policy.data||catalog.loading)return;
      try{p={requestId:uuid(),scenarioId:scenario.id,selectedAction:choice};}
      catch{setError("Could not generate a unique request ID. Refresh and try again.");return;}
    }
    guard.current=true;setBusy(true);setError("");setResult(null);setPending(p);
    if(!remember(key,p))setStorageWarning(true);
    try{
      const data=unwrap(await simulateFirewall(p));
      if(!validFirewallReceipt(data,p))throw new Error("Unexpected simulation response.");
      if(!remember(key,null))setStorageWarning(true);
      setPending(null);setSelected(p.scenarioId);setChoice(p.selectedAction);setResult(data);
      setPage(0);refresh();
    }catch(err){
      const rejected=[400,409].includes(err?.response?.status);
      if(rejected){
        if(!remember(key,null))setStorageWarning(true);
        setPending(null);setSelected(p.scenarioId);setChoice(p.selectedAction);
      }
      setError(errorText(err)+(rejected?" Choose a scenario and try again.":" Retry the same request to recover its result."));
    }finally{guard.current=false;setBusy(false);}
  }
  return <Box sx={{minWidth:0}}>
    <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} gap={2} sx={{mb:3}}>
      <Box><Typography variant="h4" fontWeight={800}>Firewall Simulator</Typography>
        <Typography color="text.secondary" sx={{mt:0.5}}>Practice applying firewall rules to fictional network traffic.</Typography></Box>
      <Button variant="outlined" startIcon={<RefreshOutlined/>} onClick={refresh} disabled={busy}>Refresh</Button>
    </Stack>
    <Alert severity="info" sx={{mb:2.5}}>Training only: no real packets, addresses, network scanning or firewall configuration changes. Results describe the fictional lab policy.</Alert>
    {error&&<Alert severity="error" sx={{mb:2}}>{error}</Alert>}
    {storageWarning&&<Alert severity="warning" sx={{mb:2}}>Pending-request storage was unavailable. Keep the page open and check history before repeating a submission after a reload.</Alert>}
    {pending&&<Alert severity="warning" sx={{mb:2}} action={<Button color="inherit" onClick={submit} disabled={busy}>Retry same request</Button>}>
      Submission awaiting confirmation for {pending.scenarioId}, prediction {pending.selectedAction}. Retry the original request rather than creating a duplicate.
    </Alert>}
    <Box sx={{display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",xl:"minmax(0,1fr) minmax(0,1.15fr)"},gap:3,alignItems:"start"}}>
      <Card variant="outlined" sx={{borderRadius:3}}><CardContent sx={{p:3}}><Stack spacing={2}>
        <Stack direction="row" spacing={1.5} alignItems="center"><ShieldOutlined color="primary" sx={{fontSize:33}}/>
          <Box><Typography variant="h6" fontWeight={750}>Choose a traffic scenario</Typography><Typography variant="body2" color="text.secondary">Predict the first matching policy rule.</Typography></Box>
        </Stack>
        <Status resource={catalog}/>
        <FormControl fullWidth disabled={busy||!!pending||catalog.loading||!scenarios.length}>
          <InputLabel id="firewall-scenario-label">Traffic scenario</InputLabel>
          <Select labelId="firewall-scenario-label" label="Traffic scenario" value={scenario?.id||""}
            onChange={e=>chooseScenario(e.target.value)}>
            {scenarios.map(s=><MenuItem value={s.id} key={s.id}>{s.title}</MenuItem>)}
          </Select>
        </FormControl>
        {scenario&&<Box sx={{bgcolor:"action.hover",p:2,borderRadius:2}}>
          <Typography fontWeight={750}>{scenario.title}</Typography>
          <Typography variant="body2" color="text.secondary" sx={{mt:0.75}}>{scenario.description}</Typography>
          <Divider sx={{my:1.5}}/>
          <Typography variant="body2">Source: {zone(scenario.sourceZone)}</Typography>
          <Typography variant="body2">Destination: {zone(scenario.destinationZone)}</Typography>
          <Typography variant="body2">Protocol: {scenario.protocol} · Port: {scenario.destinationPort}</Typography>
        </Box>}
        <Typography fontWeight={700}>What should this policy do?</Typography>
        <ToggleButtonGroup fullWidth exclusive value={pending?.selectedAction||choice}
          aria-label="Predict firewall action" onChange={(_,v)=>{if(v&&!pending&&!busy){setChoice(v);setResult(null);}}}
          disabled={busy||!!pending||!scenario}>
          <ToggleButton color="success" value="ALLOW" sx={{gap:1,fontWeight:750}}><CheckCircleOutline/>ALLOW</ToggleButton>
          <ToggleButton color="error" value="BLOCK" sx={{gap:1,fontWeight:750}}><GppBadOutlined/>BLOCK</ToggleButton>
        </ToggleButtonGroup>
        <Button fullWidth variant="contained" size="large" disabled={busy||(!pending&&(!scenario||!actionOk(choice)||!policy.data||!!matchingResult))}
          onClick={submit} startIcon={busy?<CircularProgress size={18} color="inherit"/>:null}
          sx={{fontWeight:750,minHeight:48}}>
          {busy?"Evaluating…":pending?"Retry original simulation":"Run simulation"}
        </Button>
        {matchingResult&&<Button variant="outlined" onClick={()=>{setChoice("");setResult(null);setError("");}}>Practice again</Button>}
      </Stack></CardContent></Card>
      <Stack spacing={2.5}>
        <PacketFlow scenario={scenario} result={matchingResult}/>
        {matchingResult&&<Card variant="outlined"><CardContent><Stack spacing={1.5}>
          <Alert severity={matchingResult.correct?"success":"warning"}>
            <Typography fontWeight={750}>{matchingResult.correct?"Correct prediction":"Review the rule"}</Typography>
            Your choice: {matchingResult.selectedAction}. Policy decision: {matchingResult.actualAction}.
          </Alert>
          <Typography fontWeight={750}>Matched rule: {text(matchingResult.matchedRuleId)}</Typography>
          <Typography color="text.secondary" variant="body2">{text(matchingResult.explanation)}</Typography>
          <Typography color="text.secondary" variant="caption">Saved record #{count(matchingResult.id)} · {text(matchingResult.policyVersion)} · {stamp(matchingResult.createdAt)}</Typography>
        </Stack></CardContent></Card>}
      </Stack>
    </Box>
    <Stack spacing={2.5} sx={{mt:3}}>
      <Card variant="outlined"><CardContent>
        <Typography variant="h6" fontWeight={750}>Firewall policy</Typography>
        <Typography variant="body2" color="text.secondary" sx={{mb:2}}>Version {policy.data?.version||"—"} · Check rules from top to bottom. The first matching rule wins.</Typography>
        <Status resource={policy}/>
        {policy.data&&<FirewallPolicy policy={policy.data}/>}
      </CardContent></Card>
      <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} spacing={1}>
        <Box><Typography variant="h5" fontWeight={750}>Training statistics</Typography>
          <Typography variant="caption" color="text.secondary">Recorded practice submissions, not real network alerts.</Typography></Box>
        {user.role==="ADMIN"&&<ToggleButtonGroup exclusive value={scope} size="small" aria-label="Statistics scope"
          onChange={(_,v)=>{if(v){setScope(v);setPage(0);}}}><ToggleButton value="mine">My activity</ToggleButton><ToggleButton value="all">All users</ToggleButton></ToggleButtonGroup>}
      </Stack>
      <Status resource={stats}/><FirewallStatCards stats={stats.data}/>
      <Card variant="outlined"><CardContent>
        <Typography variant="h6" fontWeight={750} sx={{mb:2}}>{overall?"All users' simulation history":"My simulation history"}</Typography>
        <Status resource={history}/><FirewallHistory history={history.data} overall={overall} page={page} setPage={setPage} busy={history.loading}/>
      </CardContent></Card>
    </Stack>
  </Box>;
}

export default function FirewallSimulator() {
  const {user}=useAuth();
  if(!user||!["ADMIN","USER","GUEST"].includes(user.role))return <Alert severity="error">Sign in to access the Firewall Simulator.</Alert>;
  return <FirewallWorkspace key={String(user.id??user.username)+":"+user.role} user={user}/>;
}
