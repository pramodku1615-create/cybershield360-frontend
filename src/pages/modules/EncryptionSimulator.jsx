import { useEffect, useRef, useState } from "react";
import {
  Alert, Box, Button, Card, CardActionArea, CardContent, Chip, CircularProgress,
  Divider, LinearProgress, Slider, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TablePagination, TableRow, TextField,
  ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import {
  ArrowForwardOutlined, CodeOutlined, ContentCopyOutlined, KeyOutlined,
  LockOutlined, LockOpenOutlined, RefreshOutlined, SwapHorizOutlined,
  TextFieldsOutlined, VisibilityOutlined, VisibilityOffOutlined,
} from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import {
  getEncryptionAlgorithms, processEncryption, getEncryptionStatistics,
  getEncryptionHistory, getAdminEncryptionStatistics, getAdminEncryptionHistory,
} from "../../api/encryptionApi";

const PAGE_SIZE = 10;
const CONFIG = {
  AES_GCM: {title:"AES-256-GCM", type:"Authenticated encryption", Icon:LockOutlined, operations:["ENCRYPT","DECRYPT"],
    description:"Use a fresh generated demonstration key; reverse the ciphertext with the matching key."},
  CAESAR: {title:"Caesar Cipher", type:"Historical cipher", Icon:TextFieldsOutlined, operations:["ENCRYPT","DECRYPT"],
    description:"Shift English letters by 1–25 positions. This is a historical teaching cipher, not real data protection."},
  BASE64: {title:"Base64", type:"Encoding, not encryption", Icon:CodeOutlined, operations:["ENCODE","DECODE"],
    description:"Convert UTF-8 bytes to Base64 text, then decode the complete result."},
};
const operationLabels={ENCRYPT:"Encrypt",DECRYPT:"Decrypt",ENCODE:"Encode",DECODE:"Decode"};
const reverse={ENCRYPT:"DECRYPT",DECRYPT:"ENCRYPT",ENCODE:"DECODE",DECODE:"ENCODE"};
const numberFormat=new Intl.NumberFormat("en-IN");
const count=x=>Number.isSafeInteger(x)&&x>=0?numberFormat.format(x):"—";
const plain=x=>typeof x==="string"?x:"—";
const title=x=>CONFIG[x]?.title||"Unknown algorithm";
const opLabel=x=>operationLabels[x]||"—";
const stamp=x=>{
  if(typeof x!=="string")return "—";const d=new Date(x);
  return Number.isNaN(d.getTime())?"—":d.toLocaleString("en-IN");
};
const validKey = x => typeof x==="string" && /^[A-Za-z0-9+/]{43}=$/.test(x);

export function encryptionInputError(algorithm, operation, input, shift, key) {
  if(!CONFIG[algorithm]?.operations.includes(operation))return "Choose an algorithm and operation.";
  if(typeof input!=="string"||input.length<1||input.length>6000)return "Enter 1–6000 characters of demo text.";
  if((operation==="ENCRYPT"||operation==="ENCODE"||algorithm==="CAESAR")&&new TextEncoder().encode(input).length>4096)
    return "Demo plaintext is limited to 4096 UTF-8 bytes.";
  if(algorithm==="CAESAR"&&(!Number.isInteger(shift)||shift<1||shift>25))return "Choose a shift from 1 to 25.";
  if(algorithm==="AES_GCM"&&operation==="DECRYPT"&&(!input.startsWith("CS360v1:")||!validKey(key)))
    return "Paste the complete CS360v1 ciphertext and matching 44-character demo key.";
  return "";
}
export function makeEncryptionPayload(algorithm,operation,text,shift,key) {
  const error=encryptionInputError(algorithm,operation,text,shift,key);
  if(error)throw new Error(error);
  const payload={algorithm,operation,text};
  if(algorithm==="CAESAR")payload.shift=shift;
  if(algorithm==="AES_GCM"&&operation==="DECRYPT")payload.key=key;
  return payload;
}
export function validEncryptionResult(d,p) {
  return Number.isSafeInteger(d?.id)&&d.id>0&&d.algorithm===p.algorithm&&d.operation===p.operation&&
    typeof d.output==="string"&&d.output.length>0&&d.output.length<=6000&&
    (p.algorithm==="AES_GCM"&&p.operation==="ENCRYPT"
      ? validKey(d.key)&&d.output.startsWith("CS360v1:")
      : d.key==null)&&
    (p.algorithm==="CAESAR"?d.shift===p.shift:d.shift==null);
}
export function validEncryptionStats(s) {
  const fields=["totalOperations","encryptionOperations","decryptionOperations","encodingOperations",
    "decodingOperations","aesOperations","caesarOperations","base64Operations"];
  return !!s&&fields.every(k=>Number.isSafeInteger(s[k])&&s[k]>=0)&&
    s.totalOperations===s.encryptionOperations+s.decryptionOperations+s.encodingOperations+s.decodingOperations&&
    s.totalOperations===s.aesOperations+s.caesarOperations+s.base64Operations;
}

function unwrap(r){if(r?.success!==true||r.data==null)throw new Error("Unexpected server response");return r.data;}
const catalogValid=a=>Array.isArray(a)&&Object.keys(CONFIG).every(id=>a.some(item=>item?.id===id&&
  Array.isArray(item.operations)&&CONFIG[id].operations.every(op=>item.operations.includes(op))));
const pageValid=a=>Array.isArray(a?.content)&&Number.isSafeInteger(a.totalElements)&&a.totalElements>=0;
function safeError(e, processing=false){
  const status=e?.response?.status;
  if(status===401)return "Your sign-in has expired. Please sign in again.";
  if(status===403)return "You do not have access to this training resource.";
  if(status===404)return "Encryption API not found. Check the Spring Boot module.";
  if(status===400)return processing
    ?"Invalid input or key. Check the operation, shift, and complete matching demo ciphertext."
    :"The requested page or parameters are invalid.";
  if(e?.code==="ERR_NETWORK")return "Cannot reach Spring Boot. Check port 8080 and CORS.";
  if(e?.code==="ECONNABORTED")return "Request timed out.";
  return "The request could not be completed. Refresh or try again.";
}
function useRemote(load,deps,validate){
  const [state,setState]=useState({data:null,loading:true,error:""});
  useEffect(()=>{
    const controller=new AbortController();
    setState({data:null,loading:true,error:""});
    Promise.resolve().then(()=>load({signal:controller.signal})).then(unwrap).then(d=>{
      if(!validate(d))throw new Error("Invalid response");
      if(!controller.signal.aborted)setState({data:d,loading:false,error:""});
    }).catch(e=>{if(!controller.signal.aborted)setState({data:null,loading:false,error:safeError(e)});});
    return ()=>controller.abort();
  },deps);
  return state;
}
const Status=({resource})=>resource.error?<Alert severity="error">{resource.error}</Alert>:
  resource.loading?<LinearProgress aria-label="Loading encryption statistics"/>:null;

export function EncryptionStatCards({stats}) {
  const cards=[
    ["Total operations",stats?.totalOperations,SwapHorizOutlined,"primary.main"],
    ["Encrypted",stats?.encryptionOperations,LockOutlined,"success.main"],
    ["Decrypted",stats?.decryptionOperations,LockOpenOutlined,"info.main"],
    ["Encoded",stats?.encodingOperations,CodeOutlined,"primary.main"],
    ["Decoded",stats?.decodingOperations,TextFieldsOutlined,"warning.main"],
  ];
  return <Box sx={{display:"grid",gap:2,gridTemplateColumns:{xs:"repeat(2,minmax(0,1fr))",lg:"repeat(5,minmax(0,1fr))"}}}>
    {cards.map(([label,n,Icon,color])=><Card key={label} variant="outlined"><CardContent>
      <Icon sx={{fontSize:29,color,mb:1}}/><Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h5" fontWeight={750} sx={{mt:0.75,overflowWrap:"anywhere"}}>{count(n)}</Typography>
    </CardContent></Card>)}
  </Box>;
}
export function AlgorithmCounts({stats}) {
  const list=[["AES-256-GCM",stats?.aesOperations],["Caesar Cipher",stats?.caesarOperations],["Base64",stats?.base64Operations]];
  return <Stack spacing={1.75}>{list.map(([name,n])=>{
    const valid=Number.isSafeInteger(n)&&n>=0&&Number.isSafeInteger(stats?.totalOperations);
    const percent=valid&&stats.totalOperations>0?Math.min(100,100*n/stats.totalOperations):0;
    return <Box key={name}><Stack direction="row" justifyContent="space-between" sx={{mb:0.75}}><Typography variant="body2">{name}</Typography>
      <Typography variant="body2" fontWeight={650}>{count(n)}</Typography></Stack>
      <LinearProgress aria-label={name+" operation share"} variant="determinate" value={percent} sx={{height:8,borderRadius:5}}/>
    </Box>;
  })}</Stack>;
}

export function EncryptionHistory({history,overall=false,page=0,setPage,busy=false}){
  const rows=Array.isArray(history?.content)?history.content:[];
  const total=Number.isSafeInteger(history?.totalElements)?history.totalElements:0;
  return <Box>
    <TableContainer><Table size="small" aria-label="Encryption operation metadata history">
      <TableHead><TableRow><TableCell>ID</TableCell>{overall&&<TableCell>User ID</TableCell>}
        <TableCell>Algorithm</TableCell><TableCell>Operation</TableCell><TableCell>Recorded at</TableCell>
      </TableRow></TableHead>
      <TableBody>{rows.length===0?<TableRow><TableCell colSpan={overall?5:4} align="center" sx={{py:4}}>
        {busy?"Loading operation history…":history?"No demo operations recorded yet.":"History unavailable."}
      </TableCell></TableRow>:rows.map((r,i)=><TableRow hover key={r?.id??i}>
        <TableCell>#{count(r?.id)}</TableCell>{overall&&<TableCell>{count(r?.userId)}</TableCell>}
        <TableCell>{title(r?.algorithm)}</TableCell><TableCell><Chip size="small" label={opLabel(r?.operation)} variant="outlined"/></TableCell>
        <TableCell sx={{whiteSpace:"nowrap"}}>{stamp(r?.createdAt)}</TableCell>
      </TableRow>)}</TableBody>
    </Table></TableContainer>
    {history&&<TablePagination component="div" count={total} rowsPerPage={PAGE_SIZE}
      rowsPerPageOptions={[PAGE_SIZE]} page={Math.min(page,Math.max(0,Math.ceil(total/PAGE_SIZE)-1))}
      onPageChange={(_,n)=>setPage(n)} disabled={busy}/>}
  </Box>;
}

function AlgorithmCard({id,selected,disabled,onSelect}){
  const a=CONFIG[id],Icon=a.Icon;
  return <Card variant="outlined" sx={{height:"100%",borderColor:selected?"primary.main":"divider",bgcolor:selected?"action.selected":"background.paper"}}>
    <CardActionArea onClick={onSelect} disabled={disabled} aria-pressed={selected} sx={{height:"100%",p:2}}>
      <Icon color="primary" sx={{fontSize:30,mb:1}}/>
      <Typography variant="h6" fontWeight={750}>{a.title}</Typography>
      <Typography variant="caption" color="text.secondary">{a.type}</Typography>
      <Typography variant="body2" color="text.secondary" sx={{mt:0.8}}>{a.description}</Typography>
    </CardActionArea>
  </Card>;
}

function DemoWorkspace({user}){
  const [algorithm,setAlgorithm]=useState("AES_GCM");
  const [operation,setOperation]=useState("ENCRYPT");
  const [input,setInput]=useState("CyberShield360 demo");
  const [shift,setShift]=useState(3);
  const [key,setKey]=useState("");
  const [result,setResult]=useState(null);
  const [showKey,setShowKey]=useState(false);
  const [showInputKey,setShowInputKey]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [revision,setRevision]=useState(0);
  const [scope,setScope]=useState("mine");
  const [page,setPage]=useState(0);
  const active=useRef(null);
  const overall=user.role==="ADMIN"&&scope==="all";
  const catalog=useRemote(getEncryptionAlgorithms,[revision],catalogValid);
  const stats=useRemote(overall?getAdminEncryptionStatistics:getEncryptionStatistics,[overall,revision],validEncryptionStats);
  const history=useRemote(opts=>(overall?getAdminEncryptionHistory:getEncryptionHistory)(page,PAGE_SIZE,opts),[overall,page,revision],pageValid);
  const config=CONFIG[algorithm];
  const validation=encryptionInputError(algorithm,operation,input,shift,key);
  useEffect(()=>()=>{active.current?.abort();active.current=null;},[]);
  const refresh=()=>setRevision(v=>v+1);
  function eraseResult(){setResult(null);setShowKey(false);setNotice("");setError("");}
  function clear(){
    if(busy)return;
    setInput("");setKey("");setShowInputKey(false);eraseResult();
  }
  function changeAlgorithm(id){
    if(busy||algorithm===id)return;
    setAlgorithm(id);setOperation(CONFIG[id].operations[0]);setInput("CyberShield360 demo");setKey("");setShowInputKey(false);setShift(3);eraseResult();
  }
  function changeOperation(value){
    if(busy||value===operation||!value)return;
    setOperation(value);setInput("");setKey("");setShowInputKey(false);eraseResult();
  }
  function sample(){
    if(busy)return;
    eraseResult();setKey("");setShowInputKey(false);
    if(algorithm==="CAESAR"){setShift(3);setInput(operation==="ENCRYPT"?"HELLO CYBERSHIELD":"KHOOR FBEHUVKLHOG");}
    else if(algorithm==="BASE64")setInput(operation==="ENCODE"?"Hello":"SGVsbG8=");
    else setInput("CyberShield360 demo");
  }
  async function run(){
    if(active.current||busy||validation||!catalog.data)return;
    let payload;
    try{payload=makeEncryptionPayload(algorithm,operation,input,shift,key);}
    catch(e){setError("Check the demonstration input.");return;}
    const ctrl=new AbortController();active.current=ctrl;
    setBusy(true);eraseResult();
    try{
      const data=unwrap(await processEncryption(payload,{signal:ctrl.signal}));
      if(!validEncryptionResult(data,payload))throw new Error("Unexpected result");
      if(!ctrl.signal.aborted){setResult(data);setPage(0);refresh();}
    }catch(e){
      if(!ctrl.signal.aborted){setError(safeError(e,true)+(e?.response?.status?"":" Check history before retrying; another successful call counts as another operation."));}
    }finally{
      if(active.current===ctrl){active.current=null;setBusy(false);}
    }
  }
  function useResult(){
    if(!result||busy)return;
    const next=reverse[result.operation];
    if(!next)return;
    setOperation(next);setInput(result.output);
    setKey(result.algorithm==="AES_GCM"&&next==="DECRYPT"?result.key:"");
    setShowInputKey(false);eraseResult();
  }
  async function copyOutput(){
    if(!result||busy)return;
    setNotice("");
    try{await navigator.clipboard.writeText(result.output);setNotice("Demo result copied to clipboard.");}
    catch{setNotice("Clipboard is unavailable. Select the demo output and copy it manually.");}
  }
  const isAesDecrypt=algorithm==="AES_GCM"&&operation==="DECRYPT";
  const inputLabel=operation==="DECRYPT"?"Ciphertext":operation==="DECODE"?"Encoded text":"Demo plaintext";
  return <Box sx={{minWidth:0}}>
    <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} gap={2} sx={{mb:3}}>
      <Box><Typography variant="h4" fontWeight={800}>Encryption &amp; Decryption</Typography>
        <Typography color="text.secondary" sx={{mt:0.5}}>Explore encryption and encoding with reversible demonstration text.</Typography></Box>
      <Button variant="outlined" startIcon={<RefreshOutlined/>} onClick={refresh} disabled={busy}>Refresh statistics</Button>
    </Stack>
    <Alert severity="warning" sx={{mb:2.5}}>Use fictional sample text only. Never enter real passwords, confidential messages or private keys. Demo values are sent to Spring Boot; no message or key is saved in history.</Alert>
    <Status resource={catalog}/>
    <Box sx={{display:"grid",gap:2,gridTemplateColumns:{xs:"1fr",md:"repeat(3,minmax(0,1fr))"},my:2.5}}>
      {Object.keys(CONFIG).map(id=><AlgorithmCard key={id} id={id} selected={algorithm===id} disabled={busy} onSelect={()=>changeAlgorithm(id)}/>)}
    </Box>
    <Box sx={{display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",lg:"minmax(0,1fr) minmax(0,1fr)"},gap:3,alignItems:"start"}}>
      <Card variant="outlined" sx={{borderRadius:3}}><CardContent sx={{p:{xs:2,sm:3}}}><Stack spacing={2.5}>
        <Stack direction="row" spacing={1.5} alignItems="center"><config.Icon color="primary" sx={{fontSize:30}}/><Box>
          <Typography variant="h6" fontWeight={750}>{config.title}</Typography><Typography color="text.secondary" variant="body2">{config.type}</Typography></Box></Stack>
        <ToggleButtonGroup exclusive fullWidth value={operation} aria-label="Choose operation"
          onChange={(_,v)=>changeOperation(v)} disabled={busy}>
          {config.operations.map(op=><ToggleButton key={op} value={op} sx={{fontWeight:750}}>{opLabel(op)}</ToggleButton>)}
        </ToggleButtonGroup>
        <TextField label={inputLabel} multiline minRows={5} maxRows={9} fullWidth value={input} disabled={busy}
          autoComplete="off" onChange={e=>{setInput(e.target.value);eraseResult();}}
          slotProps={{htmlInput:{maxLength:6000,spellCheck:false,autoComplete:"off"}}}
          helperText={input.length+"/6000 characters · plaintext limit 4096 UTF-8 bytes"}/>
        {algorithm==="CAESAR"&&<Box>
          <Stack direction="row" justifyContent="space-between"><Typography fontWeight={700}>Caesar shift</Typography><Typography color="primary" fontWeight={750}>{shift}</Typography></Stack>
          <Slider aria-label="Caesar shift" min={1} max={25} step={1} value={shift} marks={[{value:1,label:"1"},{value:13,label:"13"},{value:25,label:"25"}]}
            onChange={(_,v)=>{setShift(v);eraseResult();}} disabled={busy} valueLabelDisplay="auto"/>
        </Box>}
        {isAesDecrypt&&<Stack spacing={1}>
          <TextField label="Matching demonstration key (Base64)" type={showInputKey?"text":"password"} fullWidth value={key}
            autoComplete="off" disabled={busy} onChange={e=>{setKey(e.target.value);eraseResult();}}
            slotProps={{htmlInput:{maxLength:44,spellCheck:false,autoComplete:"off"}}}/>
          <Button size="small" onClick={()=>setShowInputKey(v=>!v)} startIcon={showInputKey?<VisibilityOffOutlined/>:<VisibilityOutlined/>}>
            {showInputKey?"Hide demo key":"Show demo key"}
          </Button>
        </Stack>}
        {algorithm==="AES_GCM"&&operation==="ENCRYPT"&&<Alert severity="info" icon={<KeyOutlined/>}>A new demonstration key is generated by the server. Use the immediate result to try decryption.</Alert>}
        {algorithm==="BASE64"&&<Alert severity="info">Base64 is reversible encoding, not encryption. It uses no key.</Alert>}
        {validation&&input!==""&&<Typography color="error" variant="body2">{validation}</Typography>}
        {error&&<Alert severity="error">{error}</Alert>}
        <Stack direction="row" flexWrap="wrap" gap={1}>
          <Button size="small" variant="outlined" onClick={sample} disabled={busy||isAesDecrypt}>Load demo sample</Button>
          <Button size="small" color="inherit" onClick={clear} disabled={busy}>Clear input and result</Button>
        </Stack>
        <Button fullWidth variant="contained" size="large" disabled={busy||!!validation||!catalog.data}
          onClick={run} startIcon={busy?<CircularProgress size={18} color="inherit"/>:null} sx={{fontWeight:750,minHeight:48}}>
          {busy?"Processing…":opLabel(operation)+" demo"}
        </Button>
      </Stack></CardContent></Card>
      <Card sx={{bgcolor:"#0b2438",color:"#f8fafc",border:"1px solid #32536a",borderRadius:3}}>
        <CardContent sx={{p:{xs:2,sm:3}}}><Stack spacing={2.25}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1}>
            <Box><Typography variant="h6" fontWeight={750}>Operation result</Typography>
              <Typography variant="caption" sx={{color:"#bed7e5"}}>{config.title} · {opLabel(operation)}</Typography></Box>
            <Chip size="small" label={result?"Completed":"Awaiting input"} sx={{color:"#dbf7ff",bgcolor:result?"#115e59":"#1b4056"}}/>
          </Stack>
          <Box sx={{minHeight:130,bgcolor:"#071b2b",border:"1px solid #36546b",p:2,borderRadius:2,overflow:"auto",maxHeight:300}}>
            <Typography sx={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",fontFamily:"monospace",color:result?"#a7f3d0":"#b5d0df"}}>
              {result?result.output:"Run the demo to view the output here."}
            </Typography>
          </Box>
          {result?.key&&<Box sx={{bgcolor:"#102e42",border:"1px solid #36546b",p:2,borderRadius:2}}>
            <Stack direction="row" spacing={1} alignItems="center"><KeyOutlined sx={{color:"#67e8f9"}}/><Typography fontWeight={700}>Generated demo key</Typography></Stack>
            <Typography sx={{mt:1,fontFamily:"monospace",overflowWrap:"anywhere",color:"#e0f2fe"}}>
              {showKey?result.key:"••••••••••••••••••••••••••••••••"}
            </Typography>
            <Button size="small" sx={{color:"#a5f3fc",mt:1}} onClick={()=>setShowKey(v=>!v)}>{showKey?"Hide key":"Show demo key"}</Button>
          </Box>}
          <Stack direction={{xs:"column",sm:"row"}} gap={1}>
            <Button variant="outlined" disabled={!result||busy} onClick={copyOutput} startIcon={<ContentCopyOutlined/>} sx={{color:"#d5f5ff",borderColor:"#466d83"}}>Copy output</Button>
            <Button variant="contained" disabled={!result||busy} onClick={useResult} endIcon={<ArrowForwardOutlined/>}>
              {result?opLabel(reverse[result.operation])+" this result":"Reverse result"}
            </Button>
          </Stack>
          {notice&&<Alert severity="info">{notice}</Alert>}
          {result&&<Typography variant="caption" sx={{color:"#bdd5e1"}}>Metadata record #{count(result.id)} · {stamp(result.createdAt)}</Typography>}
          <Divider sx={{borderColor:"#315268"}}/>
          <Typography variant="caption" sx={{color:"#bdd5e1"}}>The result and generated demo key are held only in the current page state, not browser storage. Copy output only if you intend to use the clipboard. Clearing the page or navigating away discards the local result.</Typography>
        </Stack></CardContent>
      </Card>
    </Box>
    <Stack spacing={2.5} sx={{mt:3}}>
      <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} gap={1}>
        <Box><Typography variant="h5" fontWeight={750}>Training statistics</Typography>
          <Typography variant="caption" color="text.secondary">Successful demo operations, not saved messages.</Typography></Box>
        {user.role==="ADMIN"&&<ToggleButtonGroup exclusive value={scope} size="small" aria-label="Statistics scope"
          onChange={(_,v)=>{if(v){setScope(v);setPage(0);}}}><ToggleButton value="mine">My activity</ToggleButton><ToggleButton value="all">All users</ToggleButton></ToggleButtonGroup>}
      </Stack>
      <Status resource={stats}/><EncryptionStatCards stats={stats.data}/>
      <Card variant="outlined"><CardContent><Typography fontWeight={750} sx={{mb:2}}>Operations by algorithm</Typography><AlgorithmCounts stats={stats.data}/></CardContent></Card>
      <Card variant="outlined"><CardContent>
        <Typography variant="h6" fontWeight={750} sx={{mb:1}}>{overall?"All users' operation history":"My operation history"}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{mb:2}}>Only the algorithm, operation, account identifier and timestamp are recorded. No input, output, key or shift is available in history.</Typography>
        <Status resource={history}/><EncryptionHistory history={history.data} overall={overall} page={page} setPage={setPage} busy={history.loading}/>
      </CardContent></Card>
    </Stack>
  </Box>;
}

export default function EncryptionSimulator(){
  const {user}=useAuth();
  if(!user||!["ADMIN","USER","GUEST"].includes(user.role))return <Alert severity="error">Sign in to use this simulator.</Alert>;
  return <DemoWorkspace key={String(user.id??user.username)+":"+user.role} user={user}/>;
}
