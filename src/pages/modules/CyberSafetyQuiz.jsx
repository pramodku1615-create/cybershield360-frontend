import { useEffect, useRef, useState, useCallback } from "react";
import {
  Alert, Box, Button, Card, CardContent, Checkbox, Chip, CircularProgress,
  Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControl,
  FormControlLabel, FormLabel, LinearProgress, MenuItem, Radio, RadioGroup,
  Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TablePagination, TableRow, TextField, ToggleButton, ToggleButtonGroup, Typography,
} from "@mui/material";
import {
  AddOutlined, ArrowBackOutlined, ArrowForwardOutlined, CheckCircleOutline,
  EditOutlined, EmojiEventsOutlined, HistoryOutlined, QuizOutlined,
  RefreshOutlined, ScheduleOutlined, SchoolOutlined, SettingsOutlined,
} from "@mui/icons-material";
import { useAuth } from "../../context/AuthContext";
import {
  getQuizInfo, startQuiz, getQuizAttempt, submitQuiz, getQuizHistory, getQuizStatistics, getQuizLeaderboard,
  getAdminQuizQuestions, createQuizQuestion, updateQuizQuestion, updateQuizQuestionStatus,
  getAdminQuizStatistics, getAdminQuizHistory,
} from "../../api/quizApi";

export const QUESTION_COUNT = 10;
const PAGE_SIZE = 10;
const AUTO_SUBMIT_MS = 2000;
export const CATEGORIES = Object.freeze({
  PASSWORDS: "Password Security", PHISHING: "Phishing Awareness",
  DIGITAL_PAYMENTS: "Digital Payment Safety", PRIVACY: "Data Privacy",
  NETWORK_SECURITY: "Network Security", ONLINE_SAFETY: "Online Safety",
});
const statusLabels = { ACTIVE: "In progress", SUBMITTED: "Completed", EXPIRED: "Expired" };
const fmt = new Intl.NumberFormat("en-IN");
const int = n => Number.isSafeInteger(n) && n >= 0;
const index = n => Number.isInteger(n) && n >= 0 && n <= 3;
const text = s => typeof s === "string" && s.length > 0;
const validDate = s => text(s) && Number.isFinite(Date.parse(s));
const count = n => int(n) ? fmt.format(n) : "—";
const stamp = s => validDate(s) ? new Date(s).toLocaleString("en-IN") : "—";
const category = c => typeof c === "string" && Object.hasOwn(CATEGORIES, c) ? CATEGORIES[c] : "Unknown category";
const validCategory = c => typeof c === "string" && Object.hasOwn(CATEGORIES, c);
const validOptions = o => Array.isArray(o) && o.length === 4 && o.every(text);
const questionView = (q, i) => q?.position === i && validCategory(q.category) && text(q.question) && validOptions(q.options);
export const validQuizInfo = x => x?.questionCount === QUESTION_COUNT && x.durationSeconds === 180 && int(x.activeQuestions);
export function validQuizAttempt(a) {
  if (!int(a?.id) || a.id < 1 || typeof a.status !== "string" || !Object.hasOwn(statusLabels, a.status) ||
      a.totalQuestions !== QUESTION_COUNT || !validDate(a.startedAt) || !validDate(a.expiresAt) ||
      !validDate(a.serverNow) || Date.parse(a.expiresAt) <= Date.parse(a.startedAt) ||
      !Array.isArray(a.questions) || !Array.isArray(a.review)) return false;
  if (a.status === "ACTIVE") return a.score == null && a.answeredCount == null && a.review.length === 0 &&
    a.questions.length === QUESTION_COUNT && a.questions.every((q,i)=>questionView(q,i) &&
      !Object.hasOwn(q,"correctIndex") && !Object.hasOwn(q,"explanation"));
  if (!int(a.score) || !int(a.answeredCount) || a.score > a.answeredCount ||
      a.answeredCount > QUESTION_COUNT || a.questions.length !== 0) return false;
  if (a.status === "EXPIRED") return a.score === 0 && a.answeredCount === 0 && a.review.length === 0;
  return validDate(a.submittedAt) && a.review.length === QUESTION_COUNT &&
    a.review.every((r,i)=>questionView(r,i) && index(r.correctIndex) &&
      (r.selectedIndex == null || index(r.selectedIndex)) && text(r.explanation) &&
      r.correct === (r.selectedIndex === r.correctIndex)) &&
    a.score === a.review.filter(r=>r.correct).length &&
    a.answeredCount === a.review.filter(r=>r.selectedIndex != null).length;
}
export function validQuizStats(s) {
  return !!s && ["totalAttempts","completedAttempts","activeAttempts","expiredAttempts","bestScore","activeQuestions"]
    .every(k=>int(s[k])) && s.totalQuestions === QUESTION_COUNT &&
    s.totalAttempts === s.completedAttempts+s.activeAttempts+s.expiredAttempts &&
    s.bestScore <= QUESTION_COUNT && typeof s.averageScore === "number" &&
    Number.isFinite(s.averageScore) && s.averageScore >= 0 && s.averageScore <= s.bestScore;
}
const validHistoryRow = r => int(r?.id) && int(r.userId) && typeof r.status==="string" && Object.hasOwn(statusLabels,r.status) &&
  r.totalQuestions === QUESTION_COUNT && validDate(r.startedAt) && validDate(r.expiresAt) &&
  (r.status === "ACTIVE" ? r.score == null : int(r.score) && r.score <= QUESTION_COUNT);
const validPage = (d, check) => Array.isArray(d?.content) && d.content.every(check) && int(d.totalElements);
const validHistory = d => validPage(d,validHistoryRow);
const validBoard = d => Array.isArray(d) && d.length <= 10 &&
  d.every(r=>int(r?.rank)&&r.rank>0&&text(r.participant)&&int(r.bestScore)&&r.bestScore<=QUESTION_COUNT&&typeof r.currentUser==="boolean");
export const makeQuizAnswers = choices => {
  const answers = Object.entries(choices).map(([position, selectedIndex])=>({position:Number(position),selectedIndex}))
    .sort((a,b)=>a.position-b.position);
  if (answers.length > QUESTION_COUNT || answers.some(a=>!Number.isInteger(a.position)||a.position<0||
      a.position>=QUESTION_COUNT||!index(a.selectedIndex)) ||
      new Set(answers.map(a=>a.position)).size!==answers.length) throw new Error("Invalid quiz answers");
  return { answers };
};
// Anchor server time to a monotonic client clock and subtract measured request time conservatively.
export function quizDeadline(attempt, sentAt, receivedAt) {
  return receivedAt + Math.max(0, Date.parse(attempt.expiresAt) - Date.parse(attempt.serverNow) - Math.max(0,receivedAt-sentAt));
}
export function formatCountdown(ms) {
  const sec = Math.max(0,Math.ceil(ms/1000));
  return String(Math.floor(sec/60)).padStart(2,"0")+":"+String(sec%60).padStart(2,"0");
}
const unwrap = r => { if(r?.success!==true||r.data==null)throw new Error("Invalid server response");return r.data; };
function safeError(e) {
  const status=e?.response?.status;
  if(status===400)return "Invalid request. Check the selected answers or question fields.";
  if(status===401)return "Your sign-in expired. Please sign in again.";
  if(status===403)return "You do not have permission for this quiz resource.";
  if(status===404)return "Quiz resource was not found. Verify the API and your account.";
  if(status===409)return "Not enough active questions. Ask an administrator to enable at least ten.";
  if(e?.code==="ERR_NETWORK")return "Cannot reach Spring Boot. Check port 8080 and the backend.";
  if(e?.code==="ECONNABORTED")return "Request timed out. Check the current attempt before trying again.";
  return "Could not complete the request. Refresh and try again.";
}
function useRemote(load, deps, validate) {
  const [state,setState]=useState({data:null,loading:true,error:""});
  useEffect(()=>{
    const c=new AbortController();
    setState({data:null,loading:true,error:""});
    Promise.resolve().then(()=>load({signal:c.signal})).then(unwrap).then(d=>{
      if(!validate(d))throw new Error("Unexpected response");
      if(!c.signal.aborted)setState({data:d,loading:false,error:""});
    }).catch(e=>{if(!c.signal.aborted)setState({data:null,loading:false,error:safeError(e)});});
    return ()=>c.abort();
  },deps);
  return state;
}
function ResourceStatus({resource}) {
  return resource.error?<Alert severity="error">{resource.error}</Alert>:
    resource.loading?<LinearProgress aria-label="Loading quiz data"/>:null;
}
function StatusChip({status}) {
  return <Chip size="small" variant="outlined" color={status==="SUBMITTED"?"success":status==="ACTIVE"?"info":"default"}
    label={statusLabels[status]||"Unknown"}/>;
}

export function QuizStatCards({stats}) {
  const cards=[
    ["Total attempts",count(stats?.totalAttempts),QuizOutlined,"primary.main"],
    ["Completed",count(stats?.completedAttempts),CheckCircleOutline,"success.main"],
    ["Best score",int(stats?.bestScore)?stats.bestScore+"/10":"—",EmojiEventsOutlined,"warning.main"],
    ["Average score",typeof stats?.averageScore==="number"?stats.averageScore.toFixed(1)+"/10":"—",SchoolOutlined,"info.main"],
  ];
  return <Box sx={{display:"grid",gap:2,gridTemplateColumns:{xs:"repeat(2,minmax(0,1fr))",lg:"repeat(4,minmax(0,1fr))"}}}>
    {cards.map(([label,value,Icon,color])=><Card key={label} variant="outlined"><CardContent>
      <Icon sx={{fontSize:28,color,mb:1}}/><Typography color="text.secondary" variant="body2">{label}</Typography>
      <Typography variant="h5" fontWeight={750} sx={{mt:0.5,overflowWrap:"anywhere"}}>{value}</Typography>
    </CardContent></Card>)}
  </Box>;
}
export function QuizLeaderboard({rows}) {
  const list=Array.isArray(rows)?rows:[];
  return <TableContainer><Table size="small" aria-label="Quiz leaderboard">
    <TableHead><TableRow><TableCell>Rank</TableCell><TableCell>Participant</TableCell><TableCell align="right">Best score</TableCell></TableRow></TableHead>
    <TableBody>{list.length===0?<TableRow><TableCell colSpan={3} align="center" sx={{py:4}}>No completed scores yet.</TableCell></TableRow>:
      list.map((r,i)=><TableRow key={r.participant+"-"+i} selected={r.currentUser}>
        <TableCell>{r.rank<=3?<Stack direction="row" alignItems="center" spacing={0.5}><EmojiEventsOutlined fontSize="small" color="warning"/><span>{r.rank}</span></Stack>:r.rank}</TableCell>
        <TableCell>{r.currentUser?"You":r.participant}</TableCell><TableCell align="right">{r.bestScore}/10</TableCell>
      </TableRow>)}</TableBody>
  </Table></TableContainer>;
}
export function QuizHistory({history,overall=false,page=0,onPage,onOpen,busy}) {
  const rows=history?.content||[];
  const total=history?.totalElements||0;
  return <>
    <TableContainer><Table size="small" aria-label="Quiz attempt history">
      <TableHead><TableRow><TableCell>Attempt</TableCell>{overall&&<TableCell>User ID</TableCell>}<TableCell>Status</TableCell>
        <TableCell>Score</TableCell><TableCell>Started</TableCell>{!overall&&<TableCell align="right">Action</TableCell>}</TableRow></TableHead>
      <TableBody>{rows.length===0?<TableRow><TableCell colSpan={5} align="center" sx={{py:4}}>No quiz attempts available.</TableCell></TableRow>:rows.map(r=>
        <TableRow key={r.id} hover><TableCell>#{r.id}</TableCell>{overall&&<TableCell>{r.userId}</TableCell>}<TableCell><StatusChip status={r.status}/></TableCell>
          <TableCell>{r.score==null?"—":r.score+"/"+r.totalQuestions}</TableCell><TableCell sx={{whiteSpace:"nowrap"}}>{stamp(r.startedAt)}</TableCell>
          {!overall&&<TableCell align="right"><Button size="small" disabled={busy} onClick={()=>onOpen(r.id)}>{r.status==="ACTIVE"?"Resume":"View"}</Button></TableCell>}
        </TableRow>)}</TableBody>
    </Table></TableContainer>
    {history&&<TablePagination component="div" count={total} rowsPerPage={PAGE_SIZE}
      page={Math.min(page,Math.max(0,Math.ceil(total/PAGE_SIZE)-1))} rowsPerPageOptions={[PAGE_SIZE]}
      onPageChange={(_,n)=>onPage(n)} disabled={busy}/>}
  </>;
}

export function QuizReview({attempt}) {
  if(attempt.status==="EXPIRED")return <Alert severity="warning">Time expired. This attempt was not scored. Start a new quiz to practice again.</Alert>;
  return <Stack spacing={2}>
    <Card variant="outlined" sx={{borderColor:"primary.main"}}><CardContent>
      <Stack direction={{xs:"column",sm:"row"}} alignItems={{xs:"flex-start",sm:"center"}} gap={2}>
        <EmojiEventsOutlined color="warning" sx={{fontSize:50}}/>
        <Box sx={{flex:1}}><Typography variant="h5" fontWeight={800}>Quiz completed!</Typography>
          <Typography color="text.secondary">Correct answers: {attempt.score} · Answered: {attempt.answeredCount} of 10</Typography></Box>
        <Typography variant="h3" color="primary" fontWeight={800}>{attempt.score}/10</Typography>
      </Stack>
      <LinearProgress variant="determinate" value={attempt.score*10} sx={{height:10,borderRadius:5,mt:2}}/>
    </CardContent></Card>
    <Typography variant="h6" fontWeight={750}>Answer review</Typography>
    {attempt.review.map(r=><Card variant="outlined" key={r.position}><CardContent>
      <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" gap={1}>
        <Typography fontWeight={700}>{r.position+1}. {r.question}</Typography>
        <Chip size="small" color={r.correct?"success":r.selectedIndex==null?"default":"error"}
          label={r.correct?"Correct":r.selectedIndex==null?"Unanswered":"Incorrect"}/>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{mt:1}}>Your answer: {r.selectedIndex==null?"Not answered":r.options[r.selectedIndex]}</Typography>
      <Typography variant="body2" color="success.main" fontWeight={650} sx={{mt:0.5}}>Correct answer: {r.options[r.correctIndex]}</Typography>
      <Alert severity="info" sx={{mt:1.5}}>{r.explanation}</Alert>
    </CardContent></Card>)}
  </Stack>;
}

const validAdminQuestion = q => int(q?.id)&&q.id>0&&validCategory(q.category)&&text(q.question)&&
  validOptions(q.options)&&index(q.correctIndex)&&text(q.explanation)&&typeof q.active==="boolean";
const validAdminPage = d => validPage(d,validAdminQuestion);
const emptyQuestion = () => ({category:"PASSWORDS",question:"",options:["","","",""],correctIndex:0,explanation:"",active:true});
export function quizQuestionPayload(form) {
  if(!validCategory(form?.category)||typeof form.question!=="string"||typeof form.explanation!=="string"||
      !Array.isArray(form.options)||form.options.length!==4||!form.options.every(o=>typeof o==="string")||
      !index(form.correctIndex)||typeof form.active!=="boolean")throw new Error("Complete every question field.");
  const q={category:form.category,question:form.question.trim(),options:form.options.map(o=>o.trim()),
    correctIndex:form.correctIndex,explanation:form.explanation.trim(),active:form.active};
  if(!q.question||q.question.length>500||!q.explanation||q.explanation.length>800||
      q.options.some(o=>!o||o.length>250))throw new Error("Enter a question, four options and an explanation within the limits.");
  if(new Set(q.options.map(o=>o.toLowerCase())).size!==4)throw new Error("All four options must be different.");
  return q;
}
function QuizQuestionManager({onChanged}) {
  const [revision,setRevision]=useState(0);
  const [page,setPage]=useState(0);
  const [editor,setEditor]=useState(null);
  const [form,setForm]=useState(emptyQuestion);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const request=useRef(null);
  const bank=useRemote(o=>getAdminQuizQuestions(page,PAGE_SIZE,o),[page,revision],validAdminPage);
  useEffect(()=>()=>{request.current?.abort();request.current=null;},[]);
  function open(q) {
    setForm(q?{category:q.category,question:q.question,options:[...q.options],correctIndex:q.correctIndex,
      explanation:q.explanation,active:q.active}:emptyQuestion());
    setError("");setNotice("");setEditor({id:q?.id??null});
  }
  const close=()=>{if(!busy){setEditor(null);setError("");}};
  async function change(action,message) {
    if(request.current)return;
    const c=new AbortController();request.current=c;setBusy(true);setError("");setNotice("");
    try{
      const q=unwrap(await action({signal:c.signal}));
      if(!validAdminQuestion(q))throw new Error("Unexpected question response");
      if(!c.signal.aborted){setEditor(null);setNotice(message);setRevision(v=>v+1);onChanged();}
    }catch(e){if(!c.signal.aborted)setError(safeError(e));}
    finally{if(request.current===c){request.current=null;setBusy(false);}}
  }
  function save() {
    let payload;
    try{payload=quizQuestionPayload(form);}catch(e){setError(e.message);return;}
    const id=editor?.id;
    change(o=>id==null?createQuizQuestion(payload,o):updateQuizQuestion(id,payload,o),
      id==null?"Question created.":"Question updated.");
    if(id==null)setPage(0);
  }
  return <Card variant="outlined"><CardContent sx={{p:{xs:2,md:3}}}><Stack spacing={2}>
    <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} gap={1}>
      <Box><Typography variant="h5" fontWeight={750}>Question bank</Typography>
        <Typography variant="body2" color="text.secondary">Add or edit questions. Inactive questions are excluded from new quizzes.</Typography></Box>
      <Stack direction="row" gap={1}><Button variant="outlined" disabled={busy} onClick={()=>setRevision(v=>v+1)} startIcon={<RefreshOutlined/>}>Refresh</Button>
        <Button variant="contained" disabled={busy} onClick={()=>open(null)} startIcon={<AddOutlined/>}>Add question</Button></Stack>
    </Stack>
    <ResourceStatus resource={bank}/>
    {!editor&&error&&<Alert severity="error">{error}</Alert>}{notice&&<Alert severity="success">{notice}</Alert>}
    <TableContainer><Table size="small" aria-label="Admin quiz question bank">
      <TableHead><TableRow><TableCell>ID / Question</TableCell><TableCell>Category</TableCell><TableCell>Correct answer</TableCell><TableCell>Status</TableCell><TableCell align="right">Actions</TableCell></TableRow></TableHead>
      <TableBody>{(bank.data?.content||[]).length===0?<TableRow><TableCell colSpan={5} align="center" sx={{py:4}}>No questions available.</TableCell></TableRow>:
        bank.data.content.map(q=><TableRow hover key={q.id}>
          <TableCell sx={{minWidth:170,maxWidth:350,overflowWrap:"anywhere"}}><Typography variant="caption" color="text.secondary">#{q.id}</Typography><Typography variant="body2">{q.question}</Typography></TableCell>
          <TableCell>{category(q.category)}</TableCell><TableCell sx={{maxWidth:220,overflowWrap:"anywhere"}}>{q.options[q.correctIndex]}</TableCell>
          <TableCell><Chip size="small" label={q.active?"Active":"Inactive"} color={q.active?"success":"default"}/></TableCell>
          <TableCell align="right"><Stack direction="row" justifyContent="flex-end" gap={0.5}>
            <Button size="small" disabled={busy} startIcon={<EditOutlined/>} onClick={()=>open(q)}>Edit</Button>
            <Button size="small" disabled={busy} color={q.active?"warning":"success"}
              onClick={()=>change(o=>updateQuizQuestionStatus(q.id,!q.active,o),q.active?"Question deactivated.":"Question activated.")}>{q.active?"Deactivate":"Activate"}</Button>
          </Stack></TableCell></TableRow>)}</TableBody>
    </Table></TableContainer>
    {bank.data&&<TablePagination component="div" count={bank.data.totalElements} rowsPerPage={PAGE_SIZE} rowsPerPageOptions={[PAGE_SIZE]}
      page={Math.min(page,Math.max(0,Math.ceil(bank.data.totalElements/PAGE_SIZE)-1))} onPageChange={(_,n)=>setPage(n)} disabled={busy}/>}
    <Dialog open={!!editor} onClose={close} fullWidth maxWidth="sm" aria-labelledby="quiz-question-dialog">
      <DialogTitle id="quiz-question-dialog">{editor?.id==null?"Create question":"Edit question #"+editor.id}</DialogTitle>
      <DialogContent dividers><Stack spacing={2}>
        {error&&<Alert severity="error">{error}</Alert>}
        <TextField select label="Category" value={form.category} disabled={busy}
          onChange={e=>setForm(v=>({...v,category:e.target.value}))}>
          {Object.entries(CATEGORIES).map(([id,label])=><MenuItem key={id} value={id}>{label}</MenuItem>)}
        </TextField>
        <TextField label="Question" required multiline minRows={2} value={form.question} disabled={busy}
          onChange={e=>setForm(v=>({...v,question:e.target.value}))} slotProps={{htmlInput:{maxLength:500}}}/>
        {form.options.map((o,i)=><TextField key={i} label={"Option "+String.fromCharCode(65+i)} required value={o} disabled={busy}
          onChange={e=>setForm(v=>({...v,options:v.options.map((item,j)=>j===i?e.target.value:item)}))}
          slotProps={{htmlInput:{maxLength:250}}}/>)}
        <FormControl><FormLabel>Correct option</FormLabel><RadioGroup row value={String(form.correctIndex)}
          onChange={e=>setForm(v=>({...v,correctIndex:Number(e.target.value)}))}>
          {[0,1,2,3].map(i=><FormControlLabel key={i} value={String(i)} control={<Radio disabled={busy}/>} label={String.fromCharCode(65+i)}/>)}
        </RadioGroup></FormControl>
        <TextField label="Explanation" required multiline minRows={3} value={form.explanation} disabled={busy}
          onChange={e=>setForm(v=>({...v,explanation:e.target.value}))} slotProps={{htmlInput:{maxLength:800}}}/>
        <FormControlLabel control={<Checkbox checked={form.active} disabled={busy}
          onChange={e=>setForm(v=>({...v,active:e.target.checked}))}/>} label="Active in new quizzes"/>
      </Stack></DialogContent>
      <DialogActions><Button onClick={close} disabled={busy}>Cancel</Button><Button variant="contained" onClick={save} disabled={busy}>{busy?"Saving…":"Save question"}</Button></DialogActions>
    </Dialog>
  </Stack></CardContent></Card>;
}

function QuizWorkspace({user}) {
  const [attempt,setAttempt]=useState(null);
  const [choices,setChoices]=useState({});
  const [position,setPosition]=useState(0);
  const [deadline,setDeadline]=useState(null);
  const [remaining,setRemaining]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [revision,setRevision]=useState(0);
  const [page,setPage]=useState(0);
  const [scope,setScope]=useState("mine");
  const [manage,setManage]=useState(false);
  const request=useRef(null);
  const automaticAttempt=useRef(null);
  const currentAttempt=useRef(null);
  const isAdmin=user.role==="ADMIN";
  const overall=isAdmin&&scope==="all";
  const active=attempt?.status==="ACTIVE";
  const info=useRemote(getQuizInfo,[revision],validQuizInfo);
  const stats=useRemote(overall?getAdminQuizStatistics:getQuizStatistics,[overall,revision],validQuizStats);
  const history=useRemote(o=>(overall?getAdminQuizHistory:getQuizHistory)(page,PAGE_SIZE,o),[overall,page,revision],validHistory);
  const leaders=useRemote(getQuizLeaderboard,[revision],validBoard);
  const refresh=useCallback(()=>setRevision(v=>v+1),[]);
  const answered=Object.keys(choices).length;

  useEffect(()=>()=>{request.current?.abort();request.current=null;},[]);
  useEffect(()=>{
    if(!active||deadline==null)return;
    const tick=()=>setRemaining(Math.max(0,deadline-performance.now()));
    tick();const interval=setInterval(tick,200);
    return ()=>clearInterval(interval);
  },[active,deadline]);

  const execute=useCallback(async (action,expectedId=null,requireFinal=false)=>{
    if(request.current)return;
    const c=new AbortController();request.current=c;setBusy(true);setError("");
    const sent=performance.now();
    try{
      const result=unwrap(await action({signal:c.signal}));
      const received=performance.now();
      if(!validQuizAttempt(result)||(expectedId!=null&&result.id!==expectedId)||(requireFinal&&result.status==="ACTIVE"))
        throw new Error("Invalid attempt response");
      if(c.signal.aborted)return;
      const previous=currentAttempt.current;currentAttempt.current=result;
      if(result.status==="ACTIVE"){
        setManage(false);
        if(previous?.id!==result.id||previous?.status!=="ACTIVE"){
          setChoices({});setPosition(0);automaticAttempt.current=null;
        }
        const end=quizDeadline(result,sent,received);
        setDeadline(end);setRemaining(Math.max(0,end-received));
      }else{
        setChoices({});setPosition(0);setDeadline(null);setRemaining(0);
        automaticAttempt.current=null;
      }
      setAttempt(result);setPage(0);refresh();
    }catch(e){if(!c.signal.aborted)setError(safeError(e));}
    finally{if(request.current===c){request.current=null;setBusy(false);}}
  },[refresh]);

  const finish=useCallback(()=>{
    if(!attempt||attempt.status!=="ACTIVE"||request.current)return;
    let payload;
    try{payload=makeQuizAnswers(choices);}catch{setError("Invalid answers. Review your choices.");return;}
    execute(o=>submitQuiz(attempt.id,payload,o),attempt.id,true);
  },[attempt,choices,execute]);

  useEffect(()=>{
    // Do not wait until the server deadline; leave a small network margin.
    // One automatic attempt only. A failed request is reconciled manually.
    if(active&&!busy&&deadline!=null&&remaining<=AUTO_SUBMIT_MS&&automaticAttempt.current!==attempt.id){
      automaticAttempt.current=attempt.id;
      finish();
    }
  },[active,busy,deadline,remaining,attempt,finish]);

  const start=()=>execute(startQuiz);
  const reopen=id=>execute(o=>getQuizAttempt(id,o),id);
  const q=active?attempt.questions[position]:null;
  const disabled=busy||remaining<=AUTO_SUBMIT_MS;
  return <Box sx={{minWidth:0}}>
    <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} gap={2} sx={{mb:3}}>
      <Box><Typography variant="h4" fontWeight={800}>Cyber Safety Quiz</Typography>
        <Typography color="text.secondary" sx={{mt:0.5}}>Test your cyber awareness with ten randomized questions.</Typography></Box>
      <Stack direction="row" gap={1} flexWrap="wrap">
        <Button variant="outlined" onClick={refresh} startIcon={<RefreshOutlined/>}>Refresh statistics</Button>
        {isAdmin&&<Button variant={manage?"contained":"outlined"} startIcon={<SettingsOutlined/>} disabled={!!active} onClick={()=>setManage(v=>!v)}>{manage?"Hide question bank":"Manage questions"}</Button>}
      </Stack>
    </Stack>
    {error&&<Alert severity="error" sx={{mb:2}} action={active?<Button color="inherit" size="small" disabled={busy} onClick={()=>reopen(attempt.id)}>Check attempt</Button>:null}>{error}</Alert>}
    {isAdmin&&manage&&!active&&<Box sx={{mb:3}}><QuizQuestionManager onChanged={refresh}/></Box>}
    {!attempt&&<Card sx={{bgcolor:"#0b273b",color:"#f1f5f9",border:"1px solid #32536a",borderRadius:3,mb:3}}>
      <CardContent sx={{p:{xs:3,md:4}}}><Stack direction={{xs:"column",md:"row"}} alignItems={{xs:"flex-start",md:"center"}} gap={3}>
        <Box sx={{flex:1}}><QuizOutlined sx={{fontSize:44,color:"#67e8f9",mb:1}}/>
          <Typography variant="h5" fontWeight={800}>Ready to test your cyber awareness?</Typography>
          <Stack direction="row" gap={1} sx={{my:2}} flexWrap="wrap">
            <Chip icon={<QuizOutlined/>} label="10 questions" sx={{color:"#e0f2fe",bgcolor:"#163b50","& .MuiChip-icon":{color:"#67e8f9"}}}/>
            <Chip icon={<ScheduleOutlined/>} label="3 minutes" sx={{color:"#e0f2fe",bgcolor:"#163b50","& .MuiChip-icon":{color:"#67e8f9"}}}/>
            <Chip icon={<EmojiEventsOutlined/>} label="10 marks" sx={{color:"#e0f2fe",bgcolor:"#163b50","& .MuiChip-icon":{color:"#67e8f9"}}}/>
          </Stack>
          <Typography variant="body2" sx={{color:"#c0d7e4",mb:2}}>One mark for each correct answer. Your score and explanations appear after submission. An existing active quiz resumes instead of restarting the timer.</Typography>
          {info.data&&<Typography variant="caption" sx={{color:"#c0d7e4"}}>{info.data.activeQuestions} active questions across six topics.</Typography>}
          {info.data&&info.data.activeQuestions<QUESTION_COUNT&&<Alert severity="warning" sx={{mt:2}}>Fewer than ten active questions. You can resume an active attempt, but a new quiz requires at least ten.</Alert>}
        </Box>
        <Button size="large" variant="contained" disabled={busy||!info.data}
          onClick={start} endIcon={busy?<CircularProgress size={18} color="inherit"/>:<ArrowForwardOutlined/>}>Start / Resume Quiz</Button>
      </Stack></CardContent>
      <ResourceStatus resource={info}/>
    </Card>}
    {active&&q&&<Card variant="outlined" sx={{borderRadius:3,mb:3}}><CardContent sx={{p:{xs:2,md:3}}}><Stack spacing={2.5}>
      <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} gap={1}>
        <Box><Typography variant="h6" fontWeight={750}>Question {position+1} of 10</Typography>
          <Typography variant="caption" color="text.secondary">{answered}/10 answered · Attempt #{attempt.id}</Typography></Box>
        <Chip icon={<ScheduleOutlined/>} color={remaining<=30000?"error":"primary"} variant="outlined"
          label={"Time left "+formatCountdown(remaining)} sx={{fontSize:"1rem",fontWeight:750,px:1}} aria-label="Quiz countdown"/>
      </Stack>
      <LinearProgress variant="determinate" value={Math.min(100,remaining/180000*100)} color={remaining<=30000?"error":"primary"} sx={{height:7,borderRadius:4}}/>
      <Box sx={{display:"flex",gap:1,flexWrap:"wrap"}}>
        {attempt.questions.map((item,i)=><Button key={i} size="small" aria-label={"Question "+(i+1)} aria-current={i===position?"step":undefined}
          variant={i===position?"contained":Object.hasOwn(choices,i)?"outlined":"text"}
          color={i!==position&&Object.hasOwn(choices,i)?"success":"primary"} disabled={disabled}
          sx={{minWidth:38}} onClick={()=>setPosition(i)}>{i+1}</Button>)}
      </Box>
      <Divider/>
      <Box><Chip label={category(q.category)} size="small" variant="outlined" sx={{mb:1.5}}/>
        <Typography variant="h6" fontWeight={750} sx={{overflowWrap:"anywhere"}}>{q.question}</Typography></Box>
      <FormControl component="fieldset" disabled={disabled} fullWidth>
        <RadioGroup aria-label="Answer options" value={Object.hasOwn(choices,position)?String(choices[position]):""}
          onChange={e=>{if(!disabled)setChoices(v=>({...v,[position]:Number(e.target.value)}));}}>
          <Stack spacing={1.2}>
            {q.options.map((option,i)=><Box key={i} sx={{border:"1px solid",borderColor:choices[position]===i?"primary.main":"divider",
              bgcolor:choices[position]===i?"action.selected":"background.paper",borderRadius:2,px:1.5,py:0.65}}>
              <FormControlLabel value={String(i)} control={<Radio/>} sx={{width:"100%",m:0,alignItems:"center"}}
                label={<Typography sx={{overflowWrap:"anywhere"}}>{String.fromCharCode(65+i)}. {option}</Typography>}/>
            </Box>)}
          </Stack>
        </RadioGroup>
      </FormControl>
      <Button size="small" sx={{alignSelf:"flex-start"}} disabled={disabled||!Object.hasOwn(choices,position)} onClick={()=>setChoices(v=>{
        const next={...v};delete next[position];return next;
      })}>Clear selected answer</Button>
      <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" gap={1}>
        <Stack direction="row" gap={1}>
          <Button variant="outlined" startIcon={<ArrowBackOutlined/>} disabled={disabled||position===0} onClick={()=>setPosition(v=>v-1)}>Previous</Button>
          <Button variant="outlined" endIcon={<ArrowForwardOutlined/>} disabled={disabled||position===QUESTION_COUNT-1}
            onClick={()=>setPosition(v=>v+1)}>Next</Button>
        </Stack>
        <Button variant="contained" disabled={busy} onClick={finish} startIcon={busy?<CircularProgress size={18} color="inherit"/>:<CheckCircleOutline/>}>
          {busy?"Submitting…":remaining<=0?"Check / submit result":"Submit "+answered+" answers"}</Button>
      </Stack>
      <Typography variant="caption" color="text.secondary">Unanswered questions score zero. Automatic submission starts about two seconds before the deadline to allow for network delay. The server has final control of expiry. Answers are kept only on this page until submitted; refreshing or leaving discards unsent choices.</Typography>
    </Stack></CardContent></Card>}
    {attempt&&!active&&<Box sx={{mb:3}}><QuizReview attempt={attempt}/>
      <Button sx={{mt:2}} variant="contained" onClick={start} disabled={busy} endIcon={<ArrowForwardOutlined/>}>Start another quiz</Button>
    </Box>}
    <Stack spacing={2.5}>
      <Stack direction={{xs:"column",sm:"row"}} justifyContent="space-between" alignItems={{xs:"flex-start",sm:"center"}} gap={1}>
        <Typography variant="h5" fontWeight={750}>Quiz statistics</Typography>
        {isAdmin&&<ToggleButtonGroup exclusive size="small" value={scope} aria-label="Quiz statistics scope" onChange={(_,v)=>{if(v){setScope(v);setPage(0);}}}>
          <ToggleButton value="mine">My activity</ToggleButton><ToggleButton value="all">All users</ToggleButton>
        </ToggleButtonGroup>}
      </Stack>
      <ResourceStatus resource={stats}/><QuizStatCards stats={stats.data}/>
      {stats.data&&<Typography variant="caption" color="text.secondary">In progress: {count(stats.data.activeAttempts)} · Expired: {count(stats.data.expiredAttempts)} · Active question bank: {count(stats.data.activeQuestions)}</Typography>}
      <Box sx={{display:"grid",gridTemplateColumns:{xs:"minmax(0,1fr)",xl:"minmax(0,1.4fr) minmax(0,1fr)"},gap:2}}>
        <Card variant="outlined"><CardContent><Stack direction="row" spacing={1} alignItems="center" sx={{mb:2}}><HistoryOutlined color="primary"/>
          <Typography variant="h6" fontWeight={750}>{overall?"All users' quiz history":"My quiz history"}</Typography></Stack>
          <ResourceStatus resource={history}/><QuizHistory history={history.data} overall={overall} page={page} onPage={setPage}
            onOpen={reopen} busy={busy||active}/>
        </CardContent></Card>
        <Card variant="outlined"><CardContent><Stack direction="row" spacing={1} alignItems="center" sx={{mb:1}}><EmojiEventsOutlined color="warning"/>
          <Typography variant="h6" fontWeight={750}>Leaderboard</Typography></Stack>
          <Typography variant="caption" color="text.secondary">Top 10 participants by best completed practice score.</Typography>
          <ResourceStatus resource={leaders}/><QuizLeaderboard rows={leaders.data}/>
        </CardContent></Card>
      </Box>

    </Stack>
  </Box>;
}

export default function CyberSafetyQuiz(){
  const {user}=useAuth();
  if(!user||!["ADMIN","USER","GUEST"].includes(user.role))return <Alert severity="error">Sign in to use the quiz.</Alert>;
  return <QuizWorkspace key={String(user.id??user.username)+":"+user.role} user={user}/>;
}
