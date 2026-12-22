import { useEffect, useMemo, useRef, useState } from "react";

import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  FormControl, IconButton, InputAdornment, InputLabel, LinearProgress,
  MenuItem, Select, Stack, TextField, Typography,
} from "@mui/material";

import {
  CheckCircleOutline, HighlightOffOutlined, LockOutlined,
  PasswordOutlined, Visibility, VisibilityOff, ScienceOutlined,
  ShieldOutlined,
} from "@mui/icons-material";

import { analyzeSamplePassword, PASSWORD_DEMOS } from "../../api/passwordApi";

const COMMON = [
  "password", "123456", "qwerty", "letmein", "admin123",
  "welcome123", "iloveyou", "abc123", "asdfgh",
];

const STRENGTH = {
  VERY_WEAK: { label: "Very weak", color: "#dc2626" },
  WEAK: { label: "Weak", color: "#d97706" },
  MODERATE: { label: "Moderate", color: "#0891b2" },
  STRONG_CANDIDATE: { label: "Strong candidate", color: "#16a34a" },
};

function repeatedPattern(chars) {
  for (let period = 1; period <= chars.length / 2; period++) {
    if (chars.length % period !== 0) continue;
    if (chars.every((char, index) => char === chars[index % period])) return true;
  }
  return false;
}

function repeatedRun(chars) {
  let run = 1;
  for (let i = 1; i < chars.length; i++) {
    run = chars[i] === chars[i - 1] ? run + 1 : 1;
    if (run >= 6) return true;
  }
  return false;
}

// Educational, local heuristic: not an entropy or crack-time estimate.
// Character type flags are informational, not mandatory composition rules.
export function analyzeLocally(password) {
  if (typeof password !== "string" || !password.trim() || password.length > 128) {
    return null;
  }

  const chars = Array.from(password);
  const length = chars.length;
  const normalized = password.toLowerCase();

  const commonPattern = COMMON.some((pattern) => normalized.includes(pattern))
    || repeatedPattern(chars) || repeatedRun(chars);

  const hasUppercase = /\p{Lu}/u.test(password);
  const hasLowercase = /\p{Ll}/u.test(password);
  const hasDigit = /\p{Nd}/u.test(password);
  const hasSpecialCharacter = /[^\p{L}\p{Nd}\s]/u.test(password);

  let score = length < 8 ? 10 : length < 15 ? 35 : length < 20 ? 60 : 80;
  const recommendations = [];

  if (length < 15) recommendations.push("Use a longer password or a passphrase.");
  if (commonPattern) {
    score = Math.min(score, 15);
    recommendations.push("Avoid common words, sequences and repeated patterns.");
  }
  if (/^\p{Nd}+$/u.test(password)) {
    score = Math.min(score, 35);
    recommendations.push("Avoid PIN-like or numeric-only passwords when possible.");
  }

  const strength = score < 25 ? "VERY_WEAK" : score < 50 ? "WEAK"
    : score < 75 ? "MODERATE" : "STRONG_CANDIDATE";

  recommendations.push(
    "Use a unique password for each account.",
    "Prefer a password manager and enable multi-factor authentication.",
    "This educational score is not a guarantee of security."
  );

  return { score, strength, length, hasUppercase, hasLowercase, hasDigit,
    hasSpecialCharacter, commonPattern, recommendations };
}

function StrengthResult({ result }) {
  if (!result) {
    return (
      <Box sx={{ py: 5, textAlign: "center", color: "text.secondary" }}>
        <ShieldOutlined sx={{ fontSize: 48, mb: 1 }} />
        <Typography>Enter a sample to see its analysis.</Typography>
      </Box>
    );
  }

  const score = typeof result.score === "number" && Number.isFinite(result.score)
    ? Math.min(100, Math.max(0, result.score)) : null;
  const strength = typeof result.strength === "string"
    ? STRENGTH[result.strength] : null;
  const color = strength?.color || "#64748b";

  const indicators = [
    ["At least 15 characters", typeof result.length === "number" ? result.length >= 15 : null],
    ["Uppercase letters", result.hasUppercase],
    ["Lowercase letters", result.hasLowercase],
    ["Numbers", result.hasDigit],
    ["Special characters", result.hasSpecialCharacter],
    ["No detected common patterns", typeof result.commonPattern === "boolean" ? !result.commonPattern : null],
  ];

  return (
    <Stack spacing={2.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
        <Box>
          <Typography variant="body2" color="text.secondary">Educational score</Typography>
          <Typography variant="h3" fontWeight={750} sx={{ color }}>
            {score === null ? "—" : score}
            <Typography component="span" color="text.secondary" variant="h6"> / 100</Typography>
          </Typography>
        </Box>
        <Chip label={strength?.label || "Unavailable"}
          sx={{ bgcolor: color + "20", color, fontWeight: 700 }} />
      </Stack>
      <LinearProgress variant="determinate" value={score ?? 0} aria-label="Educational password score"
        sx={{ height: 10, borderRadius: 5, bgcolor: "action.hover",
          "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 5 } }} />
      <Typography variant="caption" color="text.secondary">
        The highest score awarded by this demo rubric is 80/100.
      </Typography>

      <Typography variant="subtitle1" fontWeight={700}>
        Character indicators {typeof result.length === "number" ? " · " + result.length + " characters" : ""}
      </Typography>

      <Box sx={{ display: "grid", gap: 1.5, gridTemplateColumns: {
        xs: "1fr", sm: "repeat(2, minmax(0, 1fr))"
      } }}>
        {indicators.map(([label, value]) => (
          <Stack direction="row" alignItems="center" spacing={1} key={label}>
            {value === true ? <CheckCircleOutline color="success" fontSize="small" />
              : value === false ? <HighlightOffOutlined color="disabled" fontSize="small" />
              : <Typography color="text.secondary">—</Typography>}
            <Typography variant="body2">{label}</Typography>
          </Stack>
        ))}
      </Box>
      <Typography variant="caption" color="text.secondary">
        Character indicators are observations, not required password rules.
      </Typography>
      <Box>
        <Typography variant="subtitle1" fontWeight={700}>Recommendations</Typography>
        <Box component="ul" sx={{ pl: 2.5, mb: 0, color: "text.secondary" }}>
          {Array.isArray(result.recommendations) && result.recommendations
            .filter((item) => typeof item === "string")
            .map((item, index) => <Typography key={index} component="li" variant="body2" sx={{ mt: 0.9 }}>{item}</Typography>)}
        </Box>
      </Box>
    </Stack>
  );
}

export default function PasswordAnalyzer() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const result = useMemo(() => analyzeLocally(password), [password]);

  const [sampleId, setSampleId] = useState(PASSWORD_DEMOS[0].id);
  const [serverResult, setServerResult] = useState(null);
  const [serverSample, setServerSample] = useState("");
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const requestRef = useRef(null);

  useEffect(() => () => {
    requestRef.current?.abort();
    requestRef.current = null;
  }, []);

  const runServerDemo = async () => {
    if (requestRef.current) return;
    const controller = new AbortController();
    requestRef.current = controller;
    setBusy(true);
    setServerResult(null);
    setServerError("");

    try {
      const response = await analyzeSamplePassword(sampleId, { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (response?.success !== true || typeof response?.data?.score !== "number") {
        throw new Error("Unexpected demonstration response.");
      }
      setServerSample(PASSWORD_DEMOS.find((item) => item.id === sampleId)?.label || "Sample");
      setServerResult(response.data);
    } catch (error) {
      if (controller.signal.aborted) return;
      const message = error?.response?.data?.message;
      setServerError(typeof message === "string" && message.length < 300
        ? message : (typeof error?.message === "string" ? error.message : "Server demo failed."));
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  };

  return (
    <Stack spacing={3}>
      <Stack direction="row" spacing={1.5} alignItems="center">
        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "action.hover", color: "primary.main", display: "flex" }}>
          <PasswordOutlined fontSize="large" />
        </Box>
        <Box>
          <Typography variant="h4" fontWeight={750}>Password Strength Analyzer</Typography>
          <Typography color="text.secondary">Practice identifying weak and predictable passwords.</Typography>
        </Box>
      </Stack>

      <Alert icon={<LockOutlined fontSize="inherit" />} severity="info">
        Use invented samples only. Typed input is analyzed in this browser, not submitted to the API
        or saved by this module. The separate server demo sends a predefined example only.
      </Alert>

      <Box sx={{ display: "grid", gap: 2.5,
        gridTemplateColumns: { xs: "minmax(0, 1fr)", lg: "repeat(2, minmax(0, 1fr))" } }}>
        <Card variant="outlined" sx={{ minWidth: 0 }}>
          <CardContent sx={{ p: 3 }}>
            <Stack spacing={2.5}>
              <Typography variant="h6" fontWeight={700}>Interactive analyzer</Typography>
              <TextField
                fullWidth label="Sample password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value.slice(0, 128))}
                autoComplete="off"
                helperText={password.length + " / 128 code units"}
                slotProps={{
                  htmlInput: { maxLength: 128, spellCheck: false, autoCapitalize: "off" },
                  input: {
                    endAdornment: <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword((old) => !old)}
                        aria-label={showPassword ? "Hide sample" : "Show sample"} edge="end">
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>,
                  },
                }}
              />
              <Typography variant="body2" color="text.secondary">Try an invented example</Typography>
              <Stack direction="row" gap={1} flexWrap="wrap">
                {PASSWORD_DEMOS.map((sample) => (
                  <Chip key={sample.id} label={sample.label} clickable
                    variant="outlined" onClick={() => { setPassword(sample.value); setShowPassword(false); }} />
                ))}
              </Stack>
              <Button variant="outlined" disabled={!password} onClick={() => {
                setPassword(""); setShowPassword(false);
              }}>Clear sample</Button>
            </Stack>
          </CardContent>
        </Card>
        <Card variant="outlined" sx={{ minWidth: 0 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} sx={{ mb: 2 }}>Local analysis</Typography>
            <StrengthResult result={result} />
          </CardContent>
        </Card>
      </Box>

      <Card variant="outlined">
        <CardContent sx={{ p: 3 }}>
          <Stack spacing={2.5}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <ScienceOutlined color="primary" />
              <Typography variant="h6" fontWeight={700}>Spring Boot demonstration</Typography>
            </Stack>
            <Typography variant="body2" color="text.secondary">
              Test the authenticated backend with a fixed sample. No custom input is sent.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }}>
              <FormControl fullWidth size="small" disabled={busy} sx={{ maxWidth: { sm: 440 } }}>
                <InputLabel id="demo-sample-label">Demo sample</InputLabel>
                <Select labelId="demo-sample-label" label="Demo sample" value={sampleId}
                  onChange={(event) => {
                    setSampleId(event.target.value); setServerResult(null); setServerError("");
                  }}>
                  {PASSWORD_DEMOS.map((sample) => (
                    <MenuItem key={sample.id} value={sample.id}>
                      {sample.label}: {sample.value}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Button variant="contained" disabled={busy} onClick={runServerDemo}
                startIcon={busy ? <CircularProgress size={16} color="inherit" /> : <ScienceOutlined />}>
                {busy ? "Analyzing…" : "Analyze on server"}
              </Button>
            </Stack>
            {serverError && <Alert severity="error">{serverError}</Alert>}
            {serverResult && (
              <>
                <Alert severity="success">Backend response received for {serverSample}.</Alert>
                <StrengthResult result={serverResult} />
              </>
            )}
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  );
}
