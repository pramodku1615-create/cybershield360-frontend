import { useEffect, useState } from "react";
import {
  Alert, Avatar, Box, Button, Card, CardContent, Chip,
  CircularProgress, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, FormControlLabel, IconButton,
  InputAdornment, MenuItem, Stack, Switch, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination,
  TableRow, TableSortLabel, TextField, Tooltip, Typography,
} from "@mui/material";
import {
  PeopleAlt, PersonAdd, PersonOff, VerifiedUser, Lock, LockOpen,
  Edit, Delete, Search, Refresh, Key, AdminPanelSettings,
  Visibility, VisibilityOff, InfoOutlined,
} from "@mui/icons-material";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { toast } from "react-toastify";
import { useAuth } from "../../context/AuthContext";
import {
  getAllUsers, createUser, updateUser, deleteUser,
  updateUserStatus, updateUserRole, lockUser, unlockUser,
  resetUserPassword, getUserStatistics,
} from "../../api/adminUserApi";

const ROLES = ["ADMIN", "USER", "GUEST"];
const C = {
  card: "#111c2e", border: "#253449", text: "#f1f5f9",
  muted: "#94a3b8", cyan: "#22d3ee", header: "#172337",
};
const cardSx = {
  bgcolor: C.card, color: C.text, border: `1px solid ${C.border}`,
  borderRadius: 2.5, boxShadow: "none",
};
const EMPTY_FORM = {
  fullName: "", username: "", email: "", password: "",
  role: "USER", active: true,
};

const passwordSchema = Yup.string()
  .required("Password is required")
  .min(8, "Use at least 8 characters")
  .max(72, "Use at most 72 characters")
  .matches(/[A-Z]/, "Include an uppercase letter")
  .matches(/[a-z]/, "Include a lowercase letter")
  .matches(/[0-9]/, "Include a number")
  .matches(/[^a-zA-Z0-9\s]/, "Include a special character")
  .matches(/^\S+$/, "Spaces are not allowed")
  .test("bcrypt-bytes", "Maximum 72 UTF-8 bytes",
    value => !value || new TextEncoder().encode(value).length <= 72);

const profileSchema = Yup.object({
  fullName: Yup.string().trim().min(3).max(100).required("Full name is required"),
  email: Yup.string().trim().email("Invalid email").max(100).required("Email is required"),
});
const createSchema = profileSchema.shape({
  username: Yup.string().trim().min(4).max(50)
    .matches(/^[a-zA-Z0-9_]+$/, "Letters, numbers and underscores only")
    .required("Username is required"),
  password: passwordSchema,
  role: Yup.string().oneOf(ROLES).required("Role is required"),
  active: Yup.boolean().required(),
});
const resetSchema = Yup.object({
  newPassword: passwordSchema,
  confirmPassword: Yup.string().oneOf([Yup.ref("newPassword")],
    "Passwords do not match").required("Confirm the password"),
});
const roleSchema = Yup.object({
  role: Yup.string().oneOf(ROLES).required("Role is required"),
});

// API functions return the Spring Boot ApiResponse object (response.data).
function errorMessage(error) {
  const candidates = [error?.response?.data?.message, error?.message];
  return candidates.find(value => typeof value === "string" && value.trim())
    || "Something went wrong. Please try again.";
}

function unwrap(response) {
  if (!response || response.success !== true) {
    throw new Error(typeof response?.message === "string" && response.message
      ? response.message : "Unexpected API response");
  }
  return response.data;
}

function formatDate(value) {
  if (typeof value !== "string" || !value) return "Never";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unavailable" : date.toLocaleString("en-IN");
}

function textValue(value, fallback = "—") {
  return typeof value === "string" || typeof value === "number" ? value : fallback;
}

function countValue(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value : "—";
}

function StatCard({ label, value, color, icon }) {
  return (
    <Card sx={cardSx}>
      <CardContent>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="body2" sx={{ color: C.muted }}>{label}</Typography>
            <Typography variant="h4" sx={{ color, fontWeight: 800, mt: 0.75 }}>{value}</Typography>
          </Box>
          <Avatar variant="rounded" sx={{ bgcolor: `${color}20`, color, width: 46, height: 46 }}>
            {icon}
          </Avatar>
        </Stack>
      </CardContent>
    </Card>
  );
}

function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField {...props} fullWidth type={visible ? "text" : "password"}
      autoComplete="new-password"
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(v => !v)}
                edge="end"
              >
                {visible ? <VisibilityOff /> : <Visibility />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}

function fieldProps(form, name) {
  return {
    ...form.getFieldProps(name),
    disabled: form.isSubmitting,
    error: Boolean(form.touched[name] && form.errors[name]),
    helperText: form.touched[name] ? form.errors[name] : "",
  };
}

const HEADERS = [
  ["id", "ID"], ["fullName", "User"], ["email", "Email"],
  ["role", "Role"], ["active", "Status"], ["accountLocked", "Security"],
  ["lastLogin", "Last login"], ["createdAt", "Registered"],
];

function ActionButton({ title, icon, onClick, disabled = false, color = "default" }) {
  return (
    <Tooltip title={title}>
      <span>
        <IconButton size="small" aria-label={title} color={color}
          disabled={disabled} onClick={onClick}>
          {icon}
        </IconButton>
      </span>
    </Tooltip>
  );
}

export default function UserManagement() {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState("");
  const [statsError, setStatsError] = useState("");

  const [keyword, setKeyword] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [active, setActive] = useState("");
  const [locked, setLocked] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [sortField, setSortField] = useState("createdAt");
  const [sortDirection, setSortDirection] = useState("desc");
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const refresh = () => setRevision(value => value + 1);

  // Debounced search; the server performs the actual filtering.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(keyword.trim());
      setPage(0);
    }, 350);
    return () => clearTimeout(timer);
  }, [keyword]);

  // Ignore stale responses when filters or pagination change.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    async function load() {
      try {
        const data = unwrap(await getAllUsers({
          keyword: search,
          role,
          active: active === "" ? undefined : active === "true",
          accountLocked: locked === "" ? undefined : locked === "true",
          page, size, sort: `${sortField},${sortDirection}`,
        }));

        if (!Array.isArray(data?.content) ||
            typeof data.totalElements !== "number" ||
            !Number.isSafeInteger(data.totalElements) || data.totalElements < 0 ||
            data.content.some(row => !row || !["string", "number"].includes(typeof row.id))) {
          throw new Error("Invalid users or pagination response");
        }
        if (cancelled) return;

        setUsers(data.content);
        setTotal(data.totalElements);
        const lastPage = Math.max(0, Math.ceil(data.totalElements / size) - 1);
        if (page > lastPage) setPage(lastPage);
      } catch (err) {
        if (!cancelled) {
          setUsers([]);
          setError(errorMessage(err));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [search, role, active, locked, page, size, sortField, sortDirection, revision]);

  // Statistics have their own request so a failure cannot blank the table.
  useEffect(() => {
    let cancelled = false;
    setStatsLoading(true);
    setStatsError("");

    async function load() {
      try {
        const data = unwrap(await getUserStatistics());
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          throw new Error("Invalid statistics response");
        }
        if (!cancelled) setStats(data);
      } catch (err) {
        if (!cancelled) {
          setStats(null);
          setStatsError(errorMessage(err));
        }
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [revision]);

  const ownAccount = row => Boolean(currentUser && (
    (currentUser.id != null && String(currentUser.id) === String(row.id)) ||
    (currentUser.username && row.username === currentUser.username)
  ));

  function openDialog(kind, row = null) {
    setActionError("");
    setDialog({ kind, row });
  }

  function closeDialog() {
    if (saving) return;
    setDialog(null);
    setActionError("");
  }

  async function saveAction(action, message) {
    setSaving(true);
    setActionError("");
    try {
      unwrap(await action());
      toast.success(message);
      setDialog(null);
      refresh();
    } catch (err) {
      const message = errorMessage(err);
      setActionError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  function handleSort(field) {
    setPage(0);
    if (field === sortField) {
      setSortDirection(direction => direction === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  }

  function clearFilters() {
    setKeyword("");
    setSearch("");
    setRole("");
    setActive("");
    setLocked("");
    setPage(0);
  }

  const target = dialog?.row;

  const confirmActions = {
    delete: {
      title: "Delete user",
      message: "Permanently delete this account? This cannot be undone.",
      button: "Delete", color: "error",
      action: () => deleteUser(target.id), success: "User deleted successfully",
    },
    status: {
      title: target?.active ? "Deactivate account" : "Activate account",
      message: target?.active ? "This user will not be able to sign in." : "Allow this user to sign in if the account is unlocked?",
      button: target?.active ? "Deactivate" : "Activate",
      color: target?.active ? "warning" : "success",
      action: () => updateUserStatus(target.id, !target.active),
      success: "Account status updated",
    },
    lock: {
      title: target?.accountLocked ? "Unlock account" : "Lock account",
      message: target?.accountLocked
        ? "This will unlock the account and reset failed login attempts."
        : "This will prevent the user from signing in.",
      button: target?.accountLocked ? "Unlock" : "Lock",
      color: target?.accountLocked ? "success" : "warning",
      action: () => target.accountLocked ? unlockUser(target.id) : lockUser(target.id),
      success: target?.accountLocked ? "Account unlocked" : "Account locked",
    },
  };
  const confirmation = dialog ? confirmActions[dialog.kind] : null;
  const isEdit = dialog?.kind === "edit";
  const showForm = dialog?.kind === "create" || isEdit;
  const displayStat = key => statsLoading ? "…" : countValue(stats?.[key]);
  const safePage = Math.min(page, Math.max(0, Math.ceil(total / size) - 1));

  return (
    <Box sx={{ minWidth: 0, color: C.text }}>
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}
        justifyContent="space-between" alignItems={{ xs: "stretch", sm: "center" }} mb={3}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 800, color: C.cyan }}>User Management</Typography>
          <Typography variant="body2" sx={{ color: C.muted, mt: 0.5 }}>
            Manage accounts, permissions and account security.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<Refresh />} onClick={refresh}
            disabled={loading || statsLoading}>Refresh</Button>
          <Button variant="contained" startIcon={<PersonAdd />}
            onClick={() => openDialog("create")} sx={{ bgcolor: "#0891b2" }}>Add User</Button>
        </Stack>
      </Stack>

      {statsError && <Alert severity="warning" sx={{ mb: 2 }}>Statistics: {statsError}</Alert>}
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", xl: "repeat(4,1fr)" }, gap: 2, mb: 2 }}>
        <StatCard label="Total users" value={displayStat("totalUsers")} icon={<PeopleAlt />} color="#38bdf8" />
        <StatCard label="Active accounts" value={displayStat("activeUsers")} icon={<VerifiedUser />} color="#4ade80" />
        <StatCard label="Inactive accounts" value={displayStat("inactiveUsers")} icon={<PersonOff />} color="#fbbf24" />
        <StatCard label="Locked accounts" value={displayStat("lockedUsers")} icon={<Lock />} color="#f87171" />
      </Box>
      <Stack direction="row" flexWrap="wrap" gap={1} mb={3}>
        {[
          ["Administrators", "totalAdmins"], ["Regular users", "totalRegularUsers"],
          ["Guests", "totalGuests"], ["New today", "newUsersToday"],
          ["Logged in today", "loggedInToday"],
        ].map(([label, key]) => <Chip key={key} label={`${label}: ${displayStat(key)}`} variant="outlined" sx={{ color: C.text, borderColor: C.border }} />)}
      </Stack>

      <Card sx={{ ...cardSx, mb: 3 }}>
        <CardContent>
          <Typography fontWeight={700} mb={2}>Search and filters</Typography>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2,1fr)", lg: "2fr 1fr 1fr 1fr auto" }, gap: 2 }}>
            <TextField size="small" label="Search users" placeholder="Name, username or email"
              value={keyword} onChange={event => setKeyword(event.target.value)}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search /></InputAdornment> } }} />
            <TextField select size="small" label="Role" value={role}
              onChange={event => { setRole(event.target.value); setPage(0); }}>
              <MenuItem value="">All roles</MenuItem>
              {ROLES.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}
            </TextField>
            <TextField select size="small" label="Status" value={active}
              onChange={event => { setActive(event.target.value); setPage(0); }}>
              <MenuItem value="">All statuses</MenuItem>
              <MenuItem value="true">Active</MenuItem>
              <MenuItem value="false">Inactive</MenuItem>
            </TextField>
            <TextField select size="small" label="Security" value={locked}
              onChange={event => { setLocked(event.target.value); setPage(0); }}>
              <MenuItem value="">All accounts</MenuItem>
              <MenuItem value="true">Locked</MenuItem>
              <MenuItem value="false">Unlocked</MenuItem>
            </TextField>
            <Button variant="outlined" onClick={clearFilters}>Clear</Button>
          </Box>
        </CardContent>
      </Card>

      {error && <Alert severity="error" sx={{ mb: 2 }}
        action={<Button color="inherit" onClick={refresh}>Retry</Button>}>{error}</Alert>}

      <Card sx={{ ...cardSx, overflow: "hidden" }}>
        <Box sx={{ p: 2 }}>
          <Typography variant="h6" fontWeight={700}>Registered Users</Typography>
          <Typography variant="body2" sx={{ color: C.muted }}>
            {loading ? "Loading accounts…" : error ? "Unable to load accounts" : `${total} matching accounts`}
          </Typography>
        </Box>
        <Divider sx={{ borderColor: C.border }} />
        <TableContainer sx={{ maxHeight: 600, overflowX: "auto" }}>
          <Table stickyHeader size="small" aria-label="Registered users"
            sx={{ minWidth: 1180, "& .MuiTableCell-root": { color: C.text, borderColor: C.border, py: 1.5 }, "& .MuiTableCell-head": { bgcolor: C.header }, "& .MuiTableSortLabel-root": { color: C.muted }, "& .MuiTableSortLabel-root.Mui-active": { color: C.cyan } }}>
            <TableHead>
              <TableRow>
                {HEADERS.map(([field, label]) => (
                  <TableCell key={field} sortDirection={sortField === field ? sortDirection : false}>
                    <TableSortLabel active={sortField === field}
                      direction={sortField === field ? sortDirection : "asc"}
                      onClick={() => handleSort(field)}>{label}</TableSortLabel>
                  </TableCell>
                ))}
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={9} align="center"><CircularProgress size={28} /></TableCell></TableRow>
              ) : !users.length ? (
                <TableRow><TableCell colSpan={9} align="center">{error ? "User data unavailable" : "No matching users found"}</TableCell></TableRow>
              ) : users.map(row => {
                const self = ownAccount(row);
                const name = textValue(row.fullName, "Unnamed user");
                return (
                  <TableRow key={row.id} hover>
                    <TableCell>{row.id}</TableCell>
                    <TableCell>
                      <Stack direction="row" alignItems="center" spacing={1.5}>
                        <Avatar sx={{ bgcolor: "#164e63", color: "#67e8f9", width: 38, height: 38 }}>{String(name).charAt(0).toUpperCase()}</Avatar>
                        <Box>
                          <Typography variant="body2" fontWeight={600}>{name}{self ? " (You)" : ""}</Typography>
                          <Typography variant="caption" sx={{ color: C.muted }}>@{textValue(row.username)}</Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>{textValue(row.email)}</TableCell>
                    <TableCell><Chip label={textValue(row.role)} size="small" variant="outlined"
                      color={row.role === "ADMIN" ? "secondary" : row.role === "USER" ? "info" : "default"} /></TableCell>
                    <TableCell><Chip label={row.active === true ? "Active" : "Inactive"} size="small" color={row.active === true ? "success" : "warning"} /></TableCell>
                    <TableCell><Chip icon={row.accountLocked ? <Lock /> : <LockOpen />}
                      label={row.accountLocked ? "Locked" : "Unlocked"} color={row.accountLocked ? "error" : "success"} variant="outlined" size="small" /></TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(row.lastLogin)}</TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(row.createdAt)}</TableCell>
                    <TableCell>
                      <Stack direction="row" sx={{ minWidth: 235 }}>
                        <ActionButton title="View details" color="info" icon={<InfoOutlined fontSize="small" />} onClick={() => openDialog("details", row)} />
                        <ActionButton title="Edit user" color="primary" icon={<Edit fontSize="small" />} onClick={() => openDialog("edit", row)} />
                        <ActionButton title="Change role" color="secondary" icon={<AdminPanelSettings fontSize="small" />} disabled={self} onClick={() => openDialog("role", row)} />
                        <ActionButton title={row.active ? "Deactivate" : "Activate"} color={row.active ? "warning" : "success"}
                          icon={row.active ? <PersonOff fontSize="small" /> : <VerifiedUser fontSize="small" />} disabled={self && row.active} onClick={() => openDialog("status", row)} />
                        <ActionButton title={row.accountLocked ? "Unlock" : "Lock"} color={row.accountLocked ? "success" : "warning"}
                          icon={row.accountLocked ? <LockOpen fontSize="small" /> : <Lock fontSize="small" />} disabled={self && !row.accountLocked} onClick={() => openDialog("lock", row)} />
                        <ActionButton title="Reset password" color="info" icon={<Key fontSize="small" />} disabled={self} onClick={() => openDialog("password", row)} />
                        <ActionButton title="Delete user" color="error" icon={<Delete fontSize="small" />} disabled={self} onClick={() => openDialog("delete", row)} />
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination component="div" count={total} page={safePage}
          rowsPerPage={size} rowsPerPageOptions={[5, 10, 25, 50]}
          onPageChange={(_, nextPage) => setPage(nextPage)}
          onRowsPerPageChange={event => { setSize(Number(event.target.value)); setPage(0); }}
          sx={{ color: C.text, borderTop: `1px solid ${C.border}` }} />
      </Card>

      {/* Create / edit profile. Usernames are intentionally immutable after creation. */}
      {showForm && (
        <Dialog open fullWidth maxWidth="sm" onClose={closeDialog} disableEscapeKeyDown={saving}>
          <DialogTitle>{isEdit ? "Edit user" : "Create user"}</DialogTitle>
          <Formik initialValues={isEdit ? {
            ...EMPTY_FORM, fullName: target.fullName ?? "", username: target.username ?? "",
            email: target.email ?? "", role: target.role, active: target.active,
          } : { ...EMPTY_FORM }}
            validationSchema={isEdit ? profileSchema : createSchema}
            onSubmit={async values => {
              const profile = { fullName: values.fullName.trim(), email: values.email.trim().toLowerCase() };
              if (isEdit) {
                await saveAction(() => updateUser(target.id, profile), "User updated successfully");
              } else {
                await saveAction(() => createUser({
                  ...profile, username: values.username.trim().toLowerCase(),
                  password: values.password, role: values.role, active: values.active,
                }), "User created successfully");
              }
            }}>
            {form => (
              <Form noValidate>
                <DialogContent dividers>
                  <Stack spacing={2}>
                    {actionError && <Alert severity="error">{actionError}</Alert>}
                    <TextField fullWidth label="Full name" {...fieldProps(form, "fullName")} />
                    <TextField fullWidth label="Username" {...fieldProps(form, "username")}
                      disabled={isEdit || form.isSubmitting} helperText={isEdit ? "Username cannot be changed" : (form.touched.username && form.errors.username)} />
                    <TextField fullWidth type="email" label="Email address" {...fieldProps(form, "email")} />
                    {!isEdit && (
                      <>
                        <PasswordInput label="Password" {...fieldProps(form, "password")} />
                        <TextField select fullWidth label="Role" {...fieldProps(form, "role")}>
                          {ROLES.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}
                        </TextField>
                        {form.values.role === "ADMIN" && <Alert severity="warning">This account will have administrator permissions.</Alert>}
                        <FormControlLabel label="Account active" control={
                          <Switch checked={form.values.active} disabled={form.isSubmitting}
                            onChange={event => form.setFieldValue("active", event.target.checked)} />
                        } />
                      </>
                    )}
                  </Stack>
                </DialogContent>
                <DialogActions>
                  <Button onClick={closeDialog} disabled={saving}>Cancel</Button>
                  <Button type="submit" variant="contained" disabled={form.isSubmitting || saving}>
                    {saving ? "Saving…" : isEdit ? "Save changes" : "Create user"}
                  </Button>
                </DialogActions>
              </Form>
            )}
          </Formik>
        </Dialog>
      )}

      {/* Account details */}
      {dialog?.kind === "details" && target && (
        <Dialog open fullWidth maxWidth="sm" onClose={closeDialog}>
          <DialogTitle>User details</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={1.8}>
              {[
                ["Full name", target.fullName], ["Username", target.username],
                ["Email", target.email], ["ID", target.id], ["Role", target.role],
                ["Status", target.active ? "Active" : "Inactive"],
                ["Security", target.accountLocked ? "Locked" : "Unlocked"],
                ["Failed login attempts", target.failedLoginAttempts],
                ["Last login", formatDate(target.lastLogin)],
                ["Registered", formatDate(target.createdAt)],
                ["Updated", formatDate(target.updatedAt)],
              ].map(([label, value]) => (
                <Stack key={label} direction="row" justifyContent="space-between" gap={2}>
                  <Typography color="text.secondary" variant="body2">{label}</Typography>
                  <Typography fontWeight={500} variant="body2" sx={{ overflowWrap: "anywhere", textAlign: "right" }}>{textValue(value)}</Typography>
                </Stack>
              ))}
            </Stack>
          </DialogContent>
          <DialogActions><Button onClick={closeDialog}>Close</Button></DialogActions>
        </Dialog>
      )}

      {/* Role change */}
      {dialog?.kind === "role" && target && (
        <Dialog open fullWidth maxWidth="xs" onClose={closeDialog} disableEscapeKeyDown={saving}>
          <DialogTitle>Change user role</DialogTitle>
          <Formik initialValues={{ role: target.role }} validationSchema={roleSchema}
            onSubmit={async values => saveAction(() => updateUserRole(target.id, values.role), "Role updated successfully")}>
            {form => (
              <Form noValidate>
                <DialogContent dividers>
                  <Stack spacing={2}>
                    {actionError && <Alert severity="error">{actionError}</Alert>}
                    <Typography>{textValue(target.fullName)}</Typography>
                    <TextField select fullWidth label="New role" {...fieldProps(form, "role")}>
                      {ROLES.map(value => <MenuItem key={value} value={value}>{value}</MenuItem>)}
                    </TextField>
                    <Alert severity="warning">Changing a role modifies the account's access permissions.</Alert>
                  </Stack>
                </DialogContent>
                <DialogActions>
                  <Button onClick={closeDialog} disabled={saving}>Cancel</Button>
                  <Button type="submit" variant="contained" disabled={saving || form.isSubmitting || form.values.role === target.role}>
                    {saving ? "Updating…" : "Update role"}
                  </Button>
                </DialogActions>
              </Form>
            )}
          </Formik>
        </Dialog>
      )}

      {/* Password reset */}
      {dialog?.kind === "password" && target && (
        <Dialog open fullWidth maxWidth="xs" onClose={closeDialog} disableEscapeKeyDown={saving}>
          <DialogTitle>Reset password</DialogTitle>
          <Formik initialValues={{ newPassword: "", confirmPassword: "" }} validationSchema={resetSchema}
            onSubmit={async values => saveAction(() => resetUserPassword(target.id, values.newPassword), "Password reset successfully")}>
            {form => (
              <Form noValidate>
                <DialogContent dividers>
                  <Stack spacing={2}>
                    {actionError && <Alert severity="error">{actionError}</Alert>}
                    <Typography variant="body2">Account: @{textValue(target.username)}</Typography>
                    <PasswordInput label="New password" {...fieldProps(form, "newPassword")} />
                    <PasswordInput label="Confirm password" {...fieldProps(form, "confirmPassword")} />
                  </Stack>
                </DialogContent>
                <DialogActions>
                  <Button onClick={closeDialog} disabled={saving}>Cancel</Button>
                  <Button type="submit" variant="contained" disabled={saving || form.isSubmitting}>
                    {saving ? "Resetting…" : "Reset password"}
                  </Button>
                </DialogActions>
              </Form>
            )}
          </Formik>
        </Dialog>
      )}

      {/* Confirm destructive and security-sensitive account actions */}
      {confirmation && target && (
        <Dialog open fullWidth maxWidth="xs" onClose={closeDialog} disableEscapeKeyDown={saving}>
          <DialogTitle>{confirmation.title}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2}>
              {actionError && <Alert severity="error">{actionError}</Alert>}
              <Typography fontWeight={600}>{textValue(target.fullName)} (@{textValue(target.username)})</Typography>
              <Typography>{confirmation.message}</Typography>
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={closeDialog} disabled={saving}>Cancel</Button>
            <Button variant="contained" color={confirmation.color} disabled={saving}
              onClick={() => saveAction(confirmation.action, confirmation.success)}>
              {saving ? "Processing…" : confirmation.button}
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Box>
  );
}
