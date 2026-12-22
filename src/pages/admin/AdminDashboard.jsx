import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  Alert, Box, Button, Card, CardContent, Chip, CircularProgress,
  Divider, LinearProgress, Stack, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, Typography,
} from "@mui/material";

import {
  AdminPanelSettingsOutlined, ArrowForwardOutlined, CheckCircleOutline,
  GroupOutlined, LockOutlined, LoginOutlined, PersonAddAltOutlined,
  PersonOffOutlined, RefreshOutlined, SecurityOutlined,
  EmailOutlined, ReportProblemOutlined, ShieldOutlined, LanguageOutlined, QrCodeScannerOutlined, AccountBalanceOutlined, ReceiptLongOutlined, QuizOutlined, LocalAtmOutlined, SmartphoneOutlined,
} from "@mui/icons-material";

import { useAuth } from "../../context/AuthContext";
import { getDashboardOverview } from "../../api/adminDashboardApi";
import { getAdminPhishingStatistics } from "../../api/phishingApi";
import { getAdminWebsiteStatistics } from "../../api/websiteApi";
import { getAdminQrStatistics } from "../../api/qrApi";
import { getAdminBankingStatistics } from "../../api/bankingApi";
import { getAdminAtmStatistics } from "../../api/atmApi";
import { getAdminUpiStatistics } from "../../api/upiApi";
import { getAdminFirewallStatistics } from "../../api/firewallApi";
import { getAdminEncryptionStatistics } from "../../api/encryptionApi";

import { getAdminQuizStatistics } from "../../api/quizApi";

const REFRESH_INTERVAL = 30000;
const colors = {
  cyan: "#0891b2",
  green: "#16a34a",
  amber: "#d97706",
  red: "#dc2626",
  purple: "#9333ea",
  blue: "#2563eb",
};
const numberFormat = new Intl.NumberFormat("en-IN");
const count = (value) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? numberFormat.format(value)
    : "—";

function dateTime(value) {
  if (typeof value !== "string" || !value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function errorMessage(error) {
  const message = error?.response?.data?.message;
  if (typeof message === "string" && message.trim()) return message;

  switch (error?.response?.status) {
    case 401: return "Your session has expired. Please sign in again.";
    case 403: return "Administrator permission is required.";
    case 404: return "Dashboard API not found. Check /api/admin/dashboard/overview.";
    default:
      if (error?.code === "ECONNABORTED") return "The request timed out. Please retry.";
      if (error?.code === "ERR_NETWORK") {
        return "Cannot reach the backend. Check Spring Boot on port 8080 and CORS.";
      }
      return typeof error?.message === "string"
        ? error.message
        : "Could not load the dashboard.";
  }
}

function StatCard({ label, value, Icon, color }) {
  return (
    <Card variant="outlined" sx={{ minWidth: 0, height: "100%" }}>
      <CardContent sx={{ p: 2.5, "&:last-child": { pb: 2.5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1.5}>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" color="text.secondary">{label}</Typography>
            <Typography variant="h4" fontWeight={750} sx={{ mt: 0.75, overflowWrap: "anywhere" }}>
              {count(value)}
            </Typography>
          </Box>
          <Box sx={{ color, bgcolor: color + "18", borderRadius: 2, p: 1.3, display: "flex" }}>
            <Icon fontSize="medium" />
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function Section({ title, action, children }) {
  return (
    <Card variant="outlined" sx={{ minWidth: 0, height: "100%" }}>
      <CardContent sx={{ p: { xs: 2, md: 2.5 }, "&:last-child": { pb: 2.5 } }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 2.5 }}>
          <Typography variant="h6" fontWeight={700}>{title}</Typography>
          {action}
        </Stack>
        {children}
      </CardContent>
    </Card>
  );
}

// Independent overview of persisted scan metadata (all users).
export function PhishingOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "Total phishing scans", value: statistics?.totalScans, Icon: EmailOutlined, color: colors.blue },
    { label: "High-risk scans", value: statistics?.highRiskScans, Icon: ReportProblemOutlined, color: colors.red },
    { label: "Caution scans", value: statistics?.cautionScans, Icon: ReportProblemOutlined, color: colors.amber },
    { label: "Low-signal scans", value: statistics?.lowSignalScans, Icon: ShieldOutlined, color: colors.cyan },
  ];

  return (
    <Section title="Phishing scan overview" action={
      <Button component={Link} to="/admin/phishing-detector" size="small" endIcon={<ArrowForwardOutlined />}>
        View scans
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading phishing scan statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful phishing statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))"
        } }}>
          {cards.map((card) => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all accounts. Counts represent scans, not confirmed phishing attacks.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

export function WebsiteOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "Total website scans", value: statistics?.totalScans, Icon: LanguageOutlined, color: colors.blue },
    { label: "High-risk scans", value: statistics?.highRiskScans, Icon: ReportProblemOutlined, color: colors.red },
    { label: "Caution scans", value: statistics?.cautionScans, Icon: ReportProblemOutlined, color: colors.amber },
    { label: "Low-signal scans", value: statistics?.lowSignalScans, Icon: ShieldOutlined, color: colors.cyan },
  ];

  return (
    <Section title="Website scan overview" action={
      <Button component={Link} to="/admin/url-scanner" size="small" endIcon={<ArrowForwardOutlined />}>
        View scans
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading website scan statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful website statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))"
        } }}>
          {cards.map((card) => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all accounts. Counts represent scans, not verified malicious websites.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

export function QrOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "Total QR scans", value: statistics?.totalScans, Icon: QrCodeScannerOutlined, color: colors.blue },
    { label: "High-risk scans", value: statistics?.highRiskScans, Icon: ReportProblemOutlined, color: colors.red },
    { label: "Caution scans", value: statistics?.cautionScans, Icon: ReportProblemOutlined, color: colors.amber },
    { label: "Low-signal scans", value: statistics?.lowSignalScans, Icon: ShieldOutlined, color: colors.cyan },
  ];

  return (
    <Section title="QR scan overview" action={
      <Button component={Link} to="/admin/qr-scanner" size="small" endIcon={<ArrowForwardOutlined />}>
        View scans
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading QR scan statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful QR statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))"
        } }}>
          {cards.map((card) => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all accounts. Counts represent scans, not confirmed malicious QR codes.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

export function BankingOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "Demo accounts", value: statistics?.totalAccounts, Icon: AccountBalanceOutlined, color: colors.blue },
    { label: "Virtual transactions", value: statistics?.totalTransactions, Icon: ReceiptLongOutlined, color: colors.cyan },
    { label: "Fraud practice attempts", value: statistics?.fraudPracticeAttempts, Icon: QuizOutlined, color: colors.amber },
    { label: "Safe decisions", value: statistics?.safeDecisions, Icon: ShieldOutlined, color: colors.green },
  ];

  return (
    <Section title="Virtual Banking overview" action={
      <Button component={Link} to="/admin/banking" size="small" endIcon={<ArrowForwardOutlined />}>
        Open simulator
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading banking statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful banking statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))",
          lg: "repeat(4, minmax(0, 1fr))"
        } }}>
          {cards.map((card) => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all accounts. Counts represent virtual transactions and training decisions, not real money or fraud cases.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

export function AtmOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "ATM practice sessions", value: statistics?.sessionsStarted, Icon: LocalAtmOutlined, color: colors.blue },
    { label: "ATM withdrawals", value: statistics?.totalWithdrawals, Icon: ReceiptLongOutlined, color: colors.cyan },
    { label: "Fraud practice attempts", value: statistics?.fraudPracticeAttempts, Icon: QuizOutlined, color: colors.amber },
    { label: "Safe decisions", value: statistics?.safeDecisions, Icon: ShieldOutlined, color: colors.green },
  ];
  return (
    <Section title="ATM training overview" action={
      <Button component={Link} to="/admin/atm" size="small" endIcon={<ArrowForwardOutlined />}>
        Open simulator
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading ATM statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful ATM statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))"
        } }}>
          {cards.map(card => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all users. ATM withdrawals are included in Virtual Banking counts; these are training records, not real fraud events.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

export function UpiOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "UPI payments", value: statistics?.totalPayments, Icon: SmartphoneOutlined, color: colors.blue },
    { label: "Demo amount paid (₹)", value: statistics?.totalDemoAmountPaid, Icon: ReceiptLongOutlined, color: colors.cyan },
    { label: "Fraud practice attempts", value: statistics?.fraudPracticeAttempts, Icon: QuizOutlined, color: colors.amber },
    { label: "Safe decisions", value: statistics?.safeDecisions, Icon: ShieldOutlined, color: colors.green },
  ];
  return (
    <Section title="UPI training overview" action={
      <Button component={Link} to="/admin/upi" size="small" endIcon={<ArrowForwardOutlined />}>
        Open simulator
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading UPI statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful UPI statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))"
        } }}>
          {cards.map(card => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all users. UPI payments are included in Virtual Banking transaction counts. Do not add those counts together for a unique transaction total.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

export function FirewallOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "Total simulations", value: statistics?.totalSimulations, Icon: SecurityOutlined, color: colors.blue },
    { label: "Policy allowed", value: statistics?.allowedTraffic, Icon: CheckCircleOutline, color: colors.green },
    { label: "Policy blocked", value: statistics?.blockedTraffic, Icon: ReportProblemOutlined, color: colors.red },
    { label: "Correct decisions", value: statistics?.correctDecisions, Icon: ShieldOutlined, color: colors.green },
    { label: "Incorrect decisions", value: statistics?.incorrectDecisions, Icon: QuizOutlined, color: colors.amber },
  ];
  return (
    <Section title="Firewall training overview" action={
      <Button component={Link} to="/admin/firewall" size="small" endIcon={<ArrowForwardOutlined />}>
        Open simulator
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading firewall statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful firewall statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))", xl: "repeat(5, minmax(0, 1fr))"
        } }}>
          {cards.map(card => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all users. These are recorded fictional practice decisions, not real network alerts.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

export function EncryptionOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "Total operations", value: statistics?.totalOperations, Icon: LockOutlined, color: colors.blue },
    { label: "Encrypted", value: statistics?.encryptionOperations, Icon: ShieldOutlined, color: colors.green },
    { label: "Decrypted", value: statistics?.decryptionOperations, Icon: CheckCircleOutline, color: colors.cyan },
    { label: "Encoded", value: statistics?.encodingOperations, Icon: ReceiptLongOutlined, color: colors.purple },
    { label: "Decoded", value: statistics?.decodingOperations, Icon: ReceiptLongOutlined, color: colors.amber },
  ];
  return (
    <Section title="Encryption training overview" action={
      <Button component={Link} to="/admin/encryption" size="small" endIcon={<ArrowForwardOutlined />}>
        Open simulator
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading encryption statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful encryption statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))", xl: "repeat(5, minmax(0, 1fr))"
        } }}>
          {cards.map(card => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all users. Counts include successful demo operations only; messages, output and keys are not stored.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

export function QuizOverview({ statistics, error, busy, updatedAt }) {
  const cards = [
    { label: "Total questions", value: statistics?.totalQuestions, Icon: QuizOutlined, color: colors.blue },
    { label: "Total quiz attempts", value: statistics?.totalAttempts, Icon: ReceiptLongOutlined, color: colors.cyan },
    { label: "Average score (%)", value: statistics?.averageScore, Icon: ShieldOutlined, color: colors.purple },
    { label: "Passed attempts", value: statistics?.passedAttempts, Icon: CheckCircleOutline, color: colors.green },
    { label: "Failed attempts", value: statistics?.failedAttempts, Icon: ReportProblemOutlined, color: colors.red },
  ];
  return (
    <Section title="Cyber Safety Quiz overview" action={
      <Button component={Link} to="/admin/quiz" size="small" endIcon={<ArrowForwardOutlined />}>
        Manage quiz
      </Button>
    }>
      <Stack spacing={2}>
        {busy && <LinearProgress aria-label="Loading quiz statistics" />}
        {error && <Alert severity={statistics ? "warning" : "error"}>
          {error}{statistics ? " Showing the last successful quiz statistics." : ""}
        </Alert>}
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
          xs: "repeat(2, minmax(0, 1fr))", md: "repeat(3, minmax(0, 1fr))", xl: "repeat(5, minmax(0, 1fr))"
        } }}>
          {cards.map(card => <StatCard key={card.label} {...card} />)}
        </Box>
        <Typography variant="caption" color="text.secondary">
          Across all users. Scores and attempts represent quiz training activity.
          {updatedAt ? " Updated " + updatedAt.toLocaleTimeString("en-IN") + "." : ""}
        </Typography>
      </Stack>
    </Section>
  );
}

function RoleChip({ role }) {
  const safeRole = typeof role === "string" ? role : "UNKNOWN";
  const roleColor = safeRole === "ADMIN" ? "secondary" : safeRole === "USER" ? "primary" : "default";
  return <Chip size="small" variant="outlined" label={safeRole} color={roleColor} />;
}

function RoleDistribution({ statistics }) {
  const total = statistics.totalUsers;
  const known = [
    { role: "Administrators", value: statistics.totalAdmins, color: colors.purple },
    { role: "Users", value: statistics.totalRegularUsers, color: colors.cyan },
    { role: "Guests", value: statistics.totalGuests, color: colors.amber },
  ];
  const valid = typeof total === "number" && Number.isFinite(total) && total > 0;

  return (
    <Stack spacing={2.4}>
      <Typography variant="body2" color="text.secondary">
        {count(total)} total accounts
      </Typography>
      {known.map(({ role, value, color }) => {
        const hasValue = valid && typeof value === "number" && Number.isFinite(value) && value >= 0;
        const percent = hasValue ? Math.min(100, Math.max(0, value / total * 100)) : 0;
        return (
          <Box key={role}>
            <Stack direction="row" justifyContent="space-between" sx={{ mb: 0.8 }}>
              <Typography variant="body2" fontWeight={600}>{role}</Typography>
              <Typography variant="body2" color="text.secondary">
                {count(value)}{hasValue ? " · " + Math.round(percent) + "%" : ""}
              </Typography>
            </Stack>
            <LinearProgress aria-label={role + " share"} variant="determinate" value={percent}
              sx={{ height: 9, borderRadius: 5, bgcolor: color + "18",
                "& .MuiLinearProgress-bar": { bgcolor: color, borderRadius: 5 } }} />
          </Box>
        );
      })}
      {total === 0 && <Typography variant="body2" color="text.secondary">No accounts yet.</Typography>}
    </Stack>
  );
}

function SecurityOverview({ security }) {
  const items = [
    { title: "Locked accounts", value: security.lockedAccounts, Icon: LockOutlined, color: colors.red },
    { title: "Inactive accounts", value: security.inactiveAccounts, Icon: PersonOffOutlined, color: colors.amber },
    { title: "Available admins", value: security.availableAdmins, Icon: AdminPanelSettingsOutlined, color: colors.green },
  ];
  return (
    <Stack spacing={1.5}>
      {items.map(({ title, value, Icon, color }) => (
        <Stack key={title} direction="row" alignItems="center" spacing={1.5}
          sx={{ border: 1, borderColor: "divider", borderRadius: 2, p: 1.5 }}>
          <Icon sx={{ color }} />
          <Typography variant="body2" sx={{ flexGrow: 1 }}>{title}</Typography>
          <Typography variant="h6" fontWeight={700}>{count(value)}</Typography>
        </Stack>
      ))}
      <Typography variant="caption" color="text.secondary">
        Locked and inactive counts may overlap.
      </Typography>
    </Stack>
  );
}

function RecentAccounts({ items, loginActivity = false }) {
  const available = Array.isArray(items);
  const rows = available ? items.filter((item) => item && typeof item === "object") : [];

  return (
    <TableContainer sx={{ maxWidth: "100%" }}>
      <Table size="small" aria-label={loginActivity ? "Recent account logins" : "Recent users"}>
        <TableHead>
          <TableRow>
            <TableCell>Account</TableCell>
            <TableCell>Role</TableCell>
            {!loginActivity && <TableCell>Status</TableCell>}
            <TableCell>{loginActivity ? "Last login" : "Registered"}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={loginActivity ? 3 : 4} align="center" sx={{ py: 4, color: "text.secondary" }}>
                {!available ? "Records are unavailable." : loginActivity ? "No recent logins." : "No recent users."}
              </TableCell>
            </TableRow>
          )}
          {rows.map((item, index) => (
            <TableRow key={item.id ?? index} hover>
              <TableCell>
                <Typography variant="body2" fontWeight={600}>
                  {typeof item.fullName === "string" ? item.fullName : "—"}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {typeof item.username === "string" ? "@" + item.username : "—"}
                </Typography>
              </TableCell>
              <TableCell><RoleChip role={item.role} /></TableCell>
              {!loginActivity && (
                <TableCell>
                  <Stack direction="row" flexWrap="wrap" gap={0.5}>
                    <Chip size="small"
                      label={item.active === true ? "Active" : item.active === false ? "Inactive" : "Unknown"}
                      color={item.active === true ? "success" : "default"} />
                    {item.accountLocked === true && <Chip size="small" color="error" label="Locked" />}
                  </Stack>
                </TableCell>
              )}
              <TableCell sx={{ whiteSpace: "nowrap" }}>
                {dateTime(loginActivity ? item.lastLogin : item.createdAt)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

// Exported separately so the dashboard UI can be tested with API-shaped data.
export function DashboardContent({ data, phishingSection = null, websiteSection = null, qrSection = null, bankingSection = null, atmSection = null, upiSection = null, firewallSection = null, encryptionSection = null, quizSection = null }) {
  const statistics = data?.statistics ?? {};
  const security = data?.security ?? {};

  const cards = [
    { label: "Total users", value: statistics.totalUsers, Icon: GroupOutlined, color: colors.blue },
    { label: "Active users", value: statistics.activeUsers, Icon: CheckCircleOutline, color: colors.green },
    { label: "Inactive users", value: statistics.inactiveUsers, Icon: PersonOffOutlined, color: colors.amber },
    { label: "Locked accounts", value: statistics.lockedUsers, Icon: LockOutlined, color: colors.red },
    { label: "Administrators", value: statistics.totalAdmins, Icon: AdminPanelSettingsOutlined, color: colors.purple },
    { label: "New users today", value: statistics.newUsersToday, Icon: PersonAddAltOutlined, color: colors.cyan },
    { label: "Logged in today", value: statistics.loggedInToday, Icon: LoginOutlined, color: colors.green },
    { label: "Guest accounts", value: statistics.totalGuests, Icon: GroupOutlined, color: colors.purple },
  ];

  return (
    <Stack spacing={3}>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
        xs: "repeat(2, minmax(0, 1fr))", lg: "repeat(4, minmax(0, 1fr))"
      } }}>
        {cards.map((card) => <StatCard key={card.label} {...card} />)}
      </Box>

      {phishingSection}
      {websiteSection}
      {qrSection}
      {bankingSection}
      {atmSection}
      {upiSection}
      {firewallSection}
      {encryptionSection}{quizSection}

      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: {
        xs: "minmax(0, 1fr)", md: "repeat(2, minmax(0, 1fr))"
      } }}>
        <Section title="Role distribution">
          <RoleDistribution statistics={statistics} />
        </Section>
        <Section title="Account security" action={<SecurityOutlined color="primary" />}>
          <SecurityOverview security={security} />
        </Section>
      </Box>

      <Section title="Recent registrations" action={
        <Button component={Link} to="/admin/users" size="small" endIcon={<ArrowForwardOutlined />}>
          View users
        </Button>
      }>
        <RecentAccounts items={data?.recentUsers} />
      </Section>

      <Section title="Recent login activity">
        <RecentAccounts items={data?.recentLogins} loginActivity />
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>
          Most recent successful login per returned account; not a complete audit log.
        </Typography>
      </Section>

      <Section title="Quick actions">
        <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
          <Button variant="contained" component={Link} to="/admin/users" startIcon={<GroupOutlined />}>
            Manage users
          </Button>
          <Button variant="outlined" component={Link} to="/admin/account" startIcon={<AdminPanelSettingsOutlined />}>
            My account
          </Button>
        </Stack>
      </Section>
    </Stack>
  );
}

export default function AdminDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [phishingStats, setPhishingStats] = useState(null);
  const [phishingError, setPhishingError] = useState("");
  const [phishingUpdatedAt, setPhishingUpdatedAt] = useState(null);
  const [websiteStats, setWebsiteStats] = useState(null);
  const [websiteError, setWebsiteError] = useState("");
  const [websiteUpdatedAt, setWebsiteUpdatedAt] = useState(null);
  const [qrStats, setQrStats] = useState(null);
  const [qrError, setQrError] = useState("");
  const [qrUpdatedAt, setQrUpdatedAt] = useState(null);
  const [bankingStats, setBankingStats] = useState(null);
  const [bankingError, setBankingError] = useState("");
  const [bankingUpdatedAt, setBankingUpdatedAt] = useState(null);
  const [atmStats, setAtmStats] = useState(null);
  const [atmError, setAtmError] = useState("");
  const [atmUpdatedAt, setAtmUpdatedAt] = useState(null);
  const [upiStats, setUpiStats] = useState(null);
  const [upiError, setUpiError] = useState("");
  const [upiUpdatedAt, setUpiUpdatedAt] = useState(null);
  const [firewallStats, setFirewallStats] = useState(null);
  const [firewallError, setFirewallError] = useState("");
  const [firewallUpdatedAt, setFirewallUpdatedAt] = useState(null);
  const [encryptionStats, setEncryptionStats] = useState(null);
  const [encryptionError, setEncryptionError] = useState("");
  const [encryptionUpdatedAt, setEncryptionUpdatedAt] = useState(null);
  const [quizStats, setQuizStats] = useState(null);
  const [quizError, setQuizError] = useState("");
  const [quizUpdatedAt, setQuizUpdatedAt] = useState(null);
  const activeRequest = useRef(null);

  const refresh = useCallback(async () => {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setError("");
    setPhishingError("");
    setWebsiteError("");
    setQrError("");
    setBankingError("");
    setAtmError("");
    setUpiError("");
    setFirewallError("");
    setEncryptionError("");
    setQuizError("");

    // Each request has its own success/error state. A failed module must not
    // prevent the remaining dashboard data from being displayed.
    const loadAccounts = async () => {
      try {
        const response = await getDashboardOverview({ signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response?.success === false) {
          throw new Error(typeof response.message === "string" ? response.message : "Dashboard request failed.");
        }
        const overview = response?.data;
        if (!overview || typeof overview !== "object" || Array.isArray(overview)
          || !overview.statistics || typeof overview.statistics !== "object") {
          throw new Error("Unexpected dashboard response. Expected data.statistics.");
        }
        setData(overview);
        setLastUpdated(new Date());
      } catch (err) {
        if (!controller.signal.aborted) setError(errorMessage(err));
      }
    };

    const loadPhishing = async () => {
      try {
        const response = await getAdminPhishingStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        const keys = ["totalScans", "highRiskScans", "cautionScans", "lowSignalScans"];
        if (response?.success !== true || !stats || !keys.every(
          (key) => typeof stats[key] === "number" && Number.isFinite(stats[key]) && stats[key] >= 0
        )) {
          throw new Error("Unexpected phishing statistics response.");
        }
        setPhishingStats(stats);
        setPhishingUpdatedAt(new Date());
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err?.response?.status;
        setPhishingError(status === 404
          ? "Phishing statistics API not found. Check /api/admin/phishing/statistics."
          : status === 403 ? "Administrator permission is required to view phishing scans."
          : status === 401 ? "Your session has expired."
          : "Could not load phishing statistics. Use Refresh to retry.");
      }
    };

    const loadWebsite = async () => {
      try {
        const response = await getAdminWebsiteStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        const keys = ["totalScans", "highRiskScans", "cautionScans", "lowSignalScans"];
        if (response?.success !== true || !stats || !keys.every(
          (key) => typeof stats[key] === "number" && Number.isFinite(stats[key]) && stats[key] >= 0
        )) {
          throw new Error("Unexpected website statistics response.");
        }
        setWebsiteStats(stats);
        setWebsiteUpdatedAt(new Date());
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err?.response?.status;
        setWebsiteError(status === 404
          ? "Website statistics API not found. Check /api/admin/website/statistics."
          : status === 403 ? "Administrator permission is required to view website scans."
          : status === 401 ? "Your session has expired."
          : "Could not load website statistics. Use Refresh to retry.");
      }
    };

    const loadQr = async () => {
      try {
        const response = await getAdminQrStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        const keys = ["totalScans", "highRiskScans", "cautionScans", "lowSignalScans"];
        if (response?.success !== true || !stats || !keys.every(
          (key) => typeof stats[key] === "number" && Number.isFinite(stats[key]) && stats[key] >= 0
        )) {
          throw new Error("Unexpected QR statistics response.");
        }
        setQrStats(stats);
        setQrUpdatedAt(new Date());
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err?.response?.status;
        setQrError(status === 404
          ? "QR statistics API not found. Check /api/admin/qr/statistics."
          : status === 403 ? "Administrator permission is required to view QR scans."
          : status === 401 ? "Your session has expired."
          : "Could not load QR statistics. Use Refresh to retry.");
      }
    };

    const loadBanking = async () => {
      try {
        const response = await getAdminBankingStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        const keys = ["totalAccounts", "totalTransactions", "fraudPracticeAttempts", "safeDecisions"];
        if (response?.success !== true || !stats || !keys.every(
          (key) => typeof stats[key] === "number" && Number.isFinite(stats[key]) && stats[key] >= 0
        )) {
          throw new Error("Unexpected Banking statistics response.");
        }
        setBankingStats(stats);
        setBankingUpdatedAt(new Date());
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err?.response?.status;
        setBankingError(status === 404
          ? "Banking statistics API not found. Check /api/admin/banking/statistics."
          : status === 403 ? "Administrator permission is required to view banking statistics."
          : status === 401 ? "Your session has expired."
          : "Could not load Banking statistics. Use Refresh to retry.");
      }
    };

    const loadAtm = async () => {
      try {
        const response = await getAdminAtmStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        const keys = ["sessionsStarted", "totalWithdrawals", "fraudPracticeAttempts", "safeDecisions"];
        if (response?.success !== true || !stats || !keys.every(
          key => typeof stats[key] === "number" && Number.isFinite(stats[key]) && stats[key] >= 0
        )) throw new Error("Unexpected ATM statistics response.");
        setAtmStats(stats);
        setAtmUpdatedAt(new Date());
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err?.response?.status;
        setAtmError(status === 404
          ? "ATM statistics API not found. Check /api/admin/atm/statistics."
          : status === 403 ? "Administrator permission is required to view ATM statistics."
          : status === 401 ? "Your session has expired."
          : "Could not load ATM statistics. Use Refresh to retry.");
      }
    };

    const loadUpi = async () => {
      try {
        const response = await getAdminUpiStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        const keys = ["totalPayments", "totalDemoAmountPaid", "fraudPracticeAttempts", "safeDecisions"];
        if (response?.success !== true || !stats || !keys.every(
          key => typeof stats[key] === "number" && Number.isFinite(stats[key]) && stats[key] >= 0
        )) throw new Error("Unexpected UPI statistics response.");
        setUpiStats(stats);
        setUpiUpdatedAt(new Date());
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err?.response?.status;
        setUpiError(status === 404
          ? "UPI statistics API not found. Check /api/admin/upi/statistics."
          : status === 403 ? "Administrator permission is required to view UPI statistics."
          : status === 401 ? "Your session has expired."
          : "Could not load UPI statistics. Use Refresh to retry.");
      }
    };

    const loadFirewall = async () => {
      try {
        const response = await getAdminFirewallStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        const keys = ["totalSimulations", "allowedTraffic", "blockedTraffic", "correctDecisions", "incorrectDecisions"];
        if (response?.success !== true || !stats || !keys.every(
          key => typeof stats[key] === "number" && Number.isSafeInteger(stats[key]) && stats[key] >= 0
        ) || stats.totalSimulations !== stats.allowedTraffic + stats.blockedTraffic
          || stats.totalSimulations !== stats.correctDecisions + stats.incorrectDecisions
        ) throw new Error("Unexpected Firewall statistics response.");
        setFirewallStats(stats);
        setFirewallUpdatedAt(new Date());
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err?.response?.status;
        setFirewallError(status === 404
          ? "Firewall statistics API not found. Check /api/admin/firewall/statistics."
          : status === 403 ? "Administrator permission is required to view Firewall statistics."
          : status === 401 ? "Your session has expired."
          : "Could not load Firewall statistics. Use Refresh to retry.");
      }
    };

    const loadEncryption = async () => {
      try {
        const response = await getAdminEncryptionStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        const keys = ["totalOperations", "encryptionOperations", "decryptionOperations", "encodingOperations", "decodingOperations", "aesOperations", "caesarOperations", "base64Operations"];
        if (response?.success !== true || !stats || !keys.every(
          key => typeof stats[key] === "number" && Number.isSafeInteger(stats[key]) && stats[key] >= 0
        ) || stats.totalOperations !== stats.encryptionOperations + stats.decryptionOperations + stats.encodingOperations + stats.decodingOperations
          || stats.totalOperations !== stats.aesOperations + stats.caesarOperations + stats.base64Operations
        ) throw new Error("Unexpected Encryption statistics response.");
        setEncryptionStats(stats);
        setEncryptionUpdatedAt(new Date());
      } catch (err) {
        if (controller.signal.aborted) return;
        const status = err?.response?.status;
        setEncryptionError(status === 404
          ? "Encryption statistics API not found. Check /api/admin/encryption/statistics."
          : status === 403 ? "Administrator permission is required to view Encryption statistics."
          : status === 401 ? "Your session has expired."
          : "Could not load Encryption statistics. Use Refresh to retry.");
      }
    };

    const loadQuiz = async () => {
      try {
        const response = await getAdminQuizStatistics({ signal: controller.signal });
        if (controller.signal.aborted) return;
        const stats = response?.data;
        if (response?.success === false || !stats || typeof stats !== "object" || Array.isArray(stats)) {
          throw new Error("Unexpected quiz statistics response.");
        }
        setQuizStats(stats);
        setQuizUpdatedAt(new Date());
      } catch (err) {
        if (!controller.signal.aborted) setQuizError(err?.response?.status === 404 ? "Quiz statistics API not found. Check the quiz statistics endpoint." : errorMessage(err));
      }
    };

    try {
      await Promise.allSettled([loadAccounts(), loadPhishing(), loadWebsite(), loadQr(), loadBanking(), loadAtm(), loadUpi(), loadFirewall(), loadEncryption(), loadQuiz()]);
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  }, []);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, REFRESH_INTERVAL);
    return () => {
      window.clearInterval(timer);
      const request = activeRequest.current;
      activeRequest.current = null;
      request?.abort();
    };
  }, [refresh]);

  const phishingSection = (
    <PhishingOverview statistics={phishingStats} error={phishingError}
      busy={busy} updatedAt={phishingUpdatedAt} />
  );
  const websiteSection = (
    <WebsiteOverview statistics={websiteStats} error={websiteError}
      busy={busy} updatedAt={websiteUpdatedAt} />
  );

  const qrSection = (
    <QrOverview statistics={qrStats} error={qrError}
      busy={busy} updatedAt={qrUpdatedAt} />
  );

  const bankingSection = (
    <BankingOverview statistics={bankingStats} error={bankingError}
      busy={busy} updatedAt={bankingUpdatedAt} />
  );

  const atmSection = (
    <AtmOverview statistics={atmStats} error={atmError} busy={busy} updatedAt={atmUpdatedAt} />
  );
  const upiSection = (
    <UpiOverview statistics={upiStats} error={upiError} busy={busy} updatedAt={upiUpdatedAt} />
  );
  const firewallSection = (
    <FirewallOverview statistics={firewallStats} error={firewallError} busy={busy} updatedAt={firewallUpdatedAt} />
  );
  const encryptionSection = (
    <EncryptionOverview statistics={encryptionStats} error={encryptionError} busy={busy} updatedAt={encryptionUpdatedAt} />
  );

  const quizSection = (
    <QuizOverview statistics={quizStats} error={quizError} busy={busy} updatedAt={quizUpdatedAt} />
  );

  return (
    <Box sx={{ width: "100%", minWidth: 0 }}>
      <Stack direction={{ xs: "column", sm: "row" }} alignItems={{ xs: "flex-start", sm: "center" }}
        justifyContent="space-between" spacing={2} sx={{ mb: 3 }}>
        <Box>
          <Typography variant="h4" fontWeight={750}>Admin Dashboard</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75 }}>
            Welcome, {user?.fullName || "Administrator"}
          </Typography>
        </Box>
        <Stack alignItems={{ xs: "flex-start", sm: "flex-end" }} spacing={0.5}>
          <Button variant="outlined" onClick={refresh} disabled={busy}
            startIcon={busy ? <CircularProgress size={18} color="inherit" /> : <RefreshOutlined />}>
            {busy ? "Refreshing" : "Refresh"}
          </Button>
          {lastUpdated && <Typography variant="caption" color="text.secondary">
            Accounts updated {lastUpdated.toLocaleTimeString("en-IN")}
          </Typography>}
        </Stack>
      </Stack>

      {error && (
        <Alert severity={data ? "warning" : "error"} sx={{ mb: 2 }}
          action={<Button color="inherit" size="small" onClick={refresh} disabled={busy}>Retry</Button>}>
          {error}{data ? " Showing the last successful response." : ""}
        </Alert>
      )}

      {busy && !data && (
        <Stack alignItems="center" spacing={2} sx={{ py: 9 }}>
          <CircularProgress />
          <Typography color="text.secondary">Loading dashboard…</Typography>
        </Stack>
      )}

      {!busy && !data && !error && <Alert severity="info">No dashboard data received.</Alert>}

      {!data && <Stack spacing={2}>{phishingSection}{websiteSection}{qrSection}{bankingSection}{atmSection}{upiSection}{firewallSection}{encryptionSection}{quizSection}</Stack>}

      {data && (
        <>
          <Box sx={{ height: 4, mb: 1 }}>
            {busy && <LinearProgress />}
          </Box>
          <DashboardContent data={data} phishingSection={phishingSection} websiteSection={websiteSection} qrSection={qrSection} bankingSection={bankingSection} atmSection={atmSection} upiSection={upiSection} firewallSection={firewallSection} encryptionSection={encryptionSection} quizSection={quizSection} />
          <Divider sx={{ mt: 3, mb: 1.5 }} />
          <Typography variant="caption" color="text.secondary">
            Dashboard refreshes every 30 seconds while open.
          </Typography>
        </>
      )}
    </Box>
  );
}
