import { useEffect, useState } from "react";

import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Avatar,
  IconButton,
  Tooltip,
  Chip,
  Menu,
  MenuItem,
  Stack,
} from "@mui/material";

import {
  ShieldOutlined,
  DashboardOutlined,
  LogoutOutlined,
  MenuOutlined,
  PeopleAltOutlined,
  AccountCircleOutlined,
  ChevronLeftOutlined,
  ChevronRightOutlined,
  KeyboardArrowDownOutlined,
  AdminPanelSettingsOutlined,
  PersonOutline,
  SecurityOutlined,
  PasswordOutlined,
  EmailOutlined,
  LanguageOutlined,
  QrCodeScannerOutlined,
  AccountBalanceOutlined,
  LocalAtmOutlined,
  SmartphoneOutlined,
  LockOutlined,
  QuizOutlined,
} from "@mui/icons-material";

import {
  Outlet,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";

import { useAuth } from "../context/AuthContext";

// ==========================================
// LAYOUT CONFIGURATION
// ==========================================

const DRAWER_WIDTH = 260;
const COLLAPSED_WIDTH = 80;

const COLORS = {
  background: "#0b1120",
  sidebar: "#0f172a",
  appBar: "#111c30",
  border: "#253449",
  primary: "#22d3ee",
  secondary: "#94a3b8",
  text: "#f1f5f9",
};

// ==========================================
// ROLE BASED MENU CONFIGURATION
// ==========================================

const MENU_ITEMS = {
  ADMIN: [
    {
      title: "Dashboard",
      path: "/admin/dashboard",
      icon: DashboardOutlined,
      section: "OVERVIEW",
    },
    {
      title: "User Management",
      path: "/admin/users",
      icon: PeopleAltOutlined,
      section: "MANAGEMENT",
    },
    {
      title: "Password Analyzer",
      path: "/admin/password-analyzer",
      icon: PasswordOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Phishing Detector",
      path: "/admin/phishing-detector",
      icon: EmailOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "URL Scanner",
      path: "/admin/url-scanner",
      icon: LanguageOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "QR Code Scanner",
      path: "/admin/qr-scanner",
      icon: QrCodeScannerOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Virtual Banking",
      path: "/admin/banking",
      icon: AccountBalanceOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "ATM Simulator",
      path: "/admin/atm",
      icon: LocalAtmOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "UPI Payment Simulator",
      path: "/admin/upi",
      icon: SmartphoneOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Firewall Simulator",
      path: "/admin/firewall",
      icon: SecurityOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Encryption & Decryption",
      path: "/admin/encryption",
      icon: LockOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Cyber Safety Quiz",
      path: "/admin/quiz",
      icon: QuizOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "My Account",
      path: "/admin/account",
      icon: AccountCircleOutlined,
      section: "SETTINGS",
    },
  ],

  USER: [
    {
      title: "Dashboard",
      path: "/user/dashboard",
      icon: DashboardOutlined,
      section: "OVERVIEW",
    },
    {
      title: "Password Analyzer",
      path: "/user/password-analyzer",
      icon: PasswordOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Phishing Detector",
      path: "/user/phishing-detector",
      icon: EmailOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "URL Scanner",
      path: "/user/url-scanner",
      icon: LanguageOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "QR Code Scanner",
      path: "/user/qr-scanner",
      icon: QrCodeScannerOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Virtual Banking",
      path: "/user/banking",
      icon: AccountBalanceOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "ATM Simulator",
      path: "/user/atm",
      icon: LocalAtmOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "UPI Payment Simulator",
      path: "/user/upi",
      icon: SmartphoneOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Firewall Simulator",
      path: "/user/firewall",
      icon: SecurityOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Encryption & Decryption",
      path: "/user/encryption",
      icon: LockOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Cyber Safety Quiz",
      path: "/user/quiz",
      icon: QuizOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "My Account",
      path: "/user/account",
      icon: AccountCircleOutlined,
      section: "SETTINGS",
    },
  ],

  GUEST: [
    {
      title: "Dashboard",
      path: "/guest/dashboard",
      icon: DashboardOutlined,
      section: "OVERVIEW",
    },
    {
      title: "Password Analyzer",
      path: "/guest/password-analyzer",
      icon: PasswordOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Phishing Detector",
      path: "/guest/phishing-detector",
      icon: EmailOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "URL Scanner",
      path: "/guest/url-scanner",
      icon: LanguageOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "QR Code Scanner",
      path: "/guest/qr-scanner",
      icon: QrCodeScannerOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Firewall Simulator",
      path: "/guest/firewall",
      icon: SecurityOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Encryption & Decryption",
      path: "/guest/encryption",
      icon: LockOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "Cyber Safety Quiz",
      path: "/guest/quiz",
      icon: QuizOutlined,
      section: "CYBERSECURITY TOOLS",
    },
    {
      title: "My Account",
      path: "/guest/account",
      icon: AccountCircleOutlined,
      section: "SETTINGS",
    },
  ],
};

// ==========================================
// ROLE CONFIGURATION
// ==========================================

const ROLE_CONFIG = {
  ADMIN: {
    label: "Administrator",
    color: "#c084fc",
    icon: AdminPanelSettingsOutlined,
  },
  USER: {
    label: "Registered User",
    color: "#38bdf8",
    icon: PersonOutline,
  },
  GUEST: {
    label: "Guest User",
    color: "#22c55e",
    icon: SecurityOutlined,
  },
};

// ==========================================
// DASHBOARD LAYOUT
// ==========================================

const DashboardLayout = () => {
  const { user, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);

  const [collapsed, setCollapsed] = useState(false);

  const [profileAnchor, setProfileAnchor] =
    useState(null);

  const [loggingOut, setLoggingOut] = useState(false);

  const currentRole = user?.role;

  useEffect(() => {
    if (import.meta.env.DEV && currentRole) {
      console.info(
        "CyberShield360 sidebar:",
        currentRole,
        (MENU_ITEMS[currentRole] || []).map((item) => item.path)
      );
    }
  }, [currentRole]);

  // ==========================================
  // AUTHENTICATION CHECK
  // ==========================================

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const role = user.role;

  if (!MENU_ITEMS[role]) {
    return <Navigate to="/unauthorized" replace />;
  }

  const menuItems = MENU_ITEMS[role];

  const roleConfig = ROLE_CONFIG[role];

  const RoleIcon = roleConfig.icon;

  const drawerWidth = collapsed
    ? COLLAPSED_WIDTH
    : DRAWER_WIDTH;

  const accountPath = `/${role.toLowerCase()}/account`;

  const activePage = menuItems.find(
    (item) =>
      location.pathname === item.path ||
      location.pathname.startsWith(`${item.path}/`)
  );

  // ==========================================
  // NAVIGATION
  // ==========================================

  const handleNavigation = (path) => {
    navigate(path);
    setMobileOpen(false);
    setProfileAnchor(null);
  };

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setProfileAnchor(null);
    setMobileOpen(false);

    try {
      await logout();

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      console.error("Logout failed", error);
    } finally {
      setLoggingOut(false);
    }
  };

  // ==========================================
  // SIDEBAR CONTENT
  // ==========================================

  const renderDrawer = (isCollapsed = false) => (
    <Box
      sx={{
        height: "100%",
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        overflowY: "auto",
        overflowX: "hidden",
        bgcolor: COLORS.sidebar,
        color: COLORS.text,
      }}
    >
      {/* BRAND LOGO */}

      <Box
        sx={{
          px: isCollapsed ? 1 : 2,
          py: 2,
          flexShrink: 0,
          textAlign: "center",
        }}
      >
        <ShieldOutlined
          sx={{
            fontSize: isCollapsed ? 40 : 52,
            color: COLORS.primary,
            filter:
              "drop-shadow(0 0 10px rgba(34,211,238,0.35))",
          }}
        />

        {!isCollapsed && (
          <>
            <Typography
              fontWeight={800}
              fontSize="18px"
              letterSpacing={0.5}
              color={COLORS.primary}
            >
              CyberShield360
            </Typography>

            <Typography
              variant="caption"
              color={COLORS.secondary}
              letterSpacing={1.5}
            >
              CYBER SECURITY PLATFORM
            </Typography>

            <Box mt={2}>
              <Chip
                icon={<RoleIcon />}
                label={roleConfig.label}
                size="small"
                sx={{
                  color: roleConfig.color,
                  bgcolor: `${roleConfig.color}15`,
                  border: `1px solid ${roleConfig.color}40`,

                  "& .MuiChip-icon": {
                    color: roleConfig.color,
                  },
                }}
              />
            </Box>
          </>
        )}
      </Box>

      <Divider sx={{ borderColor: COLORS.border }} />

      {/* NAVIGATION MENU */}

      <Box
        sx={{
          flex: "1 1 0",
          minHeight: 144,
          overflowY: "auto",
          overflowX: "hidden",
          px: isCollapsed ? 1 : 1.5,
          py: 1,
        }}
      >
        <List disablePadding>
          {menuItems.map((item, index) => {
            const Icon = item.icon;

            const selected =
              location.pathname === item.path ||
              location.pathname.startsWith(
                `${item.path}/`
              );

            const showSection =
              index === 0 ||
              menuItems[index - 1].section !==
                item.section;

            return (
              <Box key={item.path}>
                {showSection && !isCollapsed && (
                  <Typography
                    variant="caption"
                    sx={{
                      display: "block",
                      color: COLORS.secondary,
                      fontWeight: 600,
                      letterSpacing: 1.2,
                      px: 1.5,
                      mt: index === 0 ? 0 : 1.5,
                      mb: 0.5,
                    }}
                  >
                    {item.section}
                  </Typography>
                )}

                <Tooltip
                  title={isCollapsed ? item.title : ""}
                  placement="right"
                >
                  <ListItemButton
                    selected={selected}
                    aria-label={item.title}
                    aria-current={selected ? "page" : undefined}
                    onClick={() =>
                      handleNavigation(item.path)
                    }
                    sx={{
                      minHeight: 44,
                      borderRadius: 2,
                      mb: 0.5,

                      justifyContent: isCollapsed
                        ? "center"
                        : "flex-start",

                      px: isCollapsed ? 1.5 : 2,

                      color: selected
                        ? COLORS.primary
                        : "#cbd5e1",

                      borderLeft: selected
                        ? `3px solid ${COLORS.primary}`
                        : "3px solid transparent",

                      "&.Mui-selected": {
                        bgcolor: "rgba(34,211,238,0.12)",
                      },

                      "&.Mui-selected:hover": {
                        bgcolor: "rgba(34,211,238,0.18)",
                      },

                      "&:hover": {
                        bgcolor: "rgba(148,163,184,0.08)",
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: isCollapsed ? 0 : 40,
                        justifyContent: "center",
                        color: selected
                          ? COLORS.primary
                          : COLORS.secondary,
                      }}
                    >
                      <Icon />
                    </ListItemIcon>

                    {!isCollapsed && (
                      <ListItemText
                        primary={item.title}
                        primaryTypographyProps={{
                          fontSize: 14,
                          fontWeight: selected ? 600 : 400,
                        }}
                      />
                    )}
                  </ListItemButton>
                </Tooltip>
              </Box>
            );
          })}
        </List>
      </Box>

      {/* SIDEBAR FOOTER */}

      <Divider sx={{ borderColor: COLORS.border, flexShrink: 0 }} />

      <Box sx={{ p: 1.5, flexShrink: 0 }}>
        {!isCollapsed && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.5,
              p: 1.5,
              mb: 1,
              borderRadius: 2,
              bgcolor: "#172337",
            }}
          >
            <Avatar
              sx={{
                width: 38,
                height: 38,
                bgcolor: "#164e63",
                color: COLORS.primary,
              }}
            >
              {user.fullName?.charAt(0).toUpperCase() ||
                "U"}
            </Avatar>

            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="body2"
                fontWeight={600}
                noWrap
              >
                {user.fullName}
              </Typography>

              <Typography
                variant="caption"
                color={COLORS.secondary}
                noWrap
                display="block"
              >
                @{user.username}
              </Typography>
            </Box>
          </Box>
        )}

        <Tooltip
          title={isCollapsed ? "Logout" : ""}
          placement="right"
        >
          <ListItemButton
            onClick={handleLogout}
            disabled={loggingOut}
            sx={{
              borderRadius: 2,
              color: "#f87171",

              justifyContent: isCollapsed
                ? "center"
                : "flex-start",

              "&:hover": {
                bgcolor: "rgba(239,68,68,0.12)",
              },
            }}
          >
            <ListItemIcon
              sx={{
                color: "#f87171",
                minWidth: isCollapsed ? 0 : 40,
              }}
            >
              <LogoutOutlined />
            </ListItemIcon>

            {!isCollapsed && (
              <ListItemText
                primary={
                  loggingOut ? "Logging out..." : "Logout"
                }
              />
            )}
          </ListItemButton>
        </Tooltip>

        {!isCollapsed && (
          <Typography
            variant="caption"
            display="block"
            textAlign="center"
            color={COLORS.secondary}
            mt={1}
          >
            CyberShield360 • Version 1.0
          </Typography>
        )}
      </Box>
    </Box>
  );

  // ==========================================
  // MAIN LAYOUT
  // ==========================================

  return (
    <Box
      sx={{
        display: "flex",
        minHeight: "100vh",
        bgcolor: COLORS.background,
        color: COLORS.text,
      }}
    >
      {/* TOP NAVIGATION BAR */}

      <AppBar
        position="fixed"
        elevation={0}
        sx={{
          width: {
            xs: "100%",
            md: `calc(100% - ${drawerWidth}px)`,
          },

          ml: {
            md: `${drawerWidth}px`,
          },

          bgcolor: COLORS.appBar,
          borderBottom: `1px solid ${COLORS.border}`,
          transition: "width 0.25s, margin 0.25s",
        }}
      >
        <Toolbar sx={{ minHeight: 72 }}>

          {/* MOBILE MENU BUTTON */}

          <IconButton
            color="inherit"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
            sx={{
              display: { xs: "inline-flex", md: "none" },
              mr: 1,
            }}
          >
            <MenuOutlined />
          </IconButton>

          {/* DESKTOP COLLAPSE BUTTON */}

          <Tooltip
            title={
              collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
          >
            <IconButton
              onClick={() =>
                setCollapsed((previous) => !previous)
              }
              aria-label={
                collapsed
                  ? "Expand sidebar"
                  : "Collapse sidebar"
              }
              sx={{
                display: { xs: "none", md: "inline-flex" },
                color: COLORS.secondary,
                mr: 2,
              }}
            >
              {collapsed ? (
                <ChevronRightOutlined />
              ) : (
                <ChevronLeftOutlined />
              )}
            </IconButton>
          </Tooltip>

          {/* PAGE TITLE */}

          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            <Typography
              variant="h6"
              fontWeight={600}
              noWrap
              sx={{
                fontSize: { xs: 15, sm: 18 },
              }}
            >
              {activePage?.title ||
                "Security Operations Center"}
            </Typography>

            <Typography
              variant="caption"
              color={COLORS.secondary}
              sx={{
                display: { xs: "none", sm: "block" },
              }}
            >
              CyberShield360 / {roleConfig.label}
            </Typography>
          </Box>

          {/* SESSION STATUS */}

          <Chip
            size="small"
            icon={<ShieldOutlined />}
            label="Signed In"
            sx={{
              display: { xs: "none", lg: "inline-flex" },
              color: "#4ade80",
              bgcolor: "rgba(34,197,94,0.10)",
              border: "1px solid rgba(34,197,94,0.25)",
              mr: 2,

              "& .MuiChip-icon": {
                color: "#4ade80",
              },
            }}
          />

          {/* PROFILE MENU BUTTON */}

          <Box
            component="button"
            type="button"
            aria-label="Open profile menu"
            aria-haspopup="menu"
            aria-expanded={Boolean(profileAnchor)}
            onClick={(event) =>
              setProfileAnchor(event.currentTarget)
            }
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              cursor: "pointer",
              border: 0,
              bgcolor: "transparent",
              color: "inherit",
              borderRadius: 2,
              p: 0.8,

              "&:hover": {
                bgcolor: "rgba(148,163,184,0.08)",
              },
            }}
          >
            <Avatar
              sx={{
                width: 38,
                height: 38,
                bgcolor: "#164e63",
                color: COLORS.primary,
                border: "1px solid #0891b2",
              }}
            >
              {user.fullName?.charAt(0).toUpperCase() ||
                "U"}
            </Avatar>

            <Box
              sx={{
                display: { xs: "none", sm: "block" },
                textAlign: "left",
                maxWidth: 160,
              }}
            >
              <Typography
                variant="body2"
                fontWeight={600}
                noWrap
              >
                {user.fullName}
              </Typography>

              <Typography
                variant="caption"
                color={roleConfig.color}
              >
                {role}
              </Typography>
            </Box>

            <KeyboardArrowDownOutlined
              sx={{ color: COLORS.secondary }}
            />
          </Box>

          {/* PROFILE DROPDOWN */}

          <Menu
            anchorEl={profileAnchor}
            open={Boolean(profileAnchor)}
            onClose={() => setProfileAnchor(null)}
            transformOrigin={{
              horizontal: "right",
              vertical: "top",
            }}
            anchorOrigin={{
              horizontal: "right",
              vertical: "bottom",
            }}
            PaperProps={{
              sx: {
                mt: 1.5,
                minWidth: 240,
                bgcolor: COLORS.sidebar,
                color: COLORS.text,
                border: `1px solid ${COLORS.border}`,
                borderRadius: 2,
              },
            }}
          >
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography fontWeight={600}>
                {user.fullName}
              </Typography>

              <Typography
                variant="caption"
                color={COLORS.secondary}
                sx={{ overflowWrap: "anywhere" }}
              >
                {user.email}
              </Typography>
            </Box>

            <Divider sx={{ borderColor: COLORS.border }} />

            <MenuItem
              onClick={() => handleNavigation(accountPath)}
            >
              <ListItemIcon>
                <AccountCircleOutlined
                  sx={{ color: COLORS.primary }}
                />
              </ListItemIcon>

              My Account
            </MenuItem>

            <MenuItem
              onClick={handleLogout}
              disabled={loggingOut}
              sx={{ color: "#f87171" }}
            >
              <ListItemIcon>
                <LogoutOutlined
                  sx={{ color: "#f87171" }}
                />
              </ListItemIcon>

              Logout
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* SIDEBAR NAVIGATION */}

      <Box
        component="nav"
        aria-label="Main navigation"
        sx={{
          width: { md: drawerWidth },
          flexShrink: { md: 0 },
          transition: "width 0.25s",
        }}
      >
        {/* MOBILE DRAWER */}

        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{
            keepMounted: true,
          }}
          sx={{
            display: { xs: "block", md: "none" },

            "& .MuiDrawer-paper": {
              width: DRAWER_WIDTH,
              boxSizing: "border-box",
              bgcolor: COLORS.sidebar,
              borderRight: `1px solid ${COLORS.border}`,
            },
          }}
        >
          {renderDrawer(false)}
        </Drawer>

        {/* DESKTOP DRAWER */}

        <Drawer
          variant="permanent"
          open
          sx={{
            display: { xs: "none", md: "block" },

            "& .MuiDrawer-paper": {
              width: drawerWidth,
              boxSizing: "border-box",
              bgcolor: COLORS.sidebar,
              borderRight: `1px solid ${COLORS.border}`,
              overflowX: "hidden",
              transition: "width 0.25s",
            },
          }}
        >
          {renderDrawer(collapsed)}
        </Drawer>
      </Box>

      {/* MAIN PAGE CONTENT */}

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          width: {
            xs: "100%",
            md: `calc(100% - ${drawerWidth}px)`,
          },
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Toolbar sx={{ minHeight: 72 }} />

        <Box
          sx={{
            flexGrow: 1,
            p: { xs: 1.5, sm: 2, md: 3 },
          }}
        >
          <Outlet />
        </Box>

        {/* APPLICATION FOOTER */}

        <Box
          component="footer"
          sx={{
            px: 3,
            py: 2,
            borderTop: `1px solid ${COLORS.border}`,
          }}
        >
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems="center"
            spacing={1}
          >
            <Typography
              variant="caption"
              color={COLORS.secondary}
            >
              © {new Date().getFullYear()} Designed & Developed by Pramod
            </Typography>

            <Typography
              variant="caption"
              color={COLORS.secondary}
            >
              Cyber Awareness • Digital Safety • Innovation
            </Typography>
          </Stack>
        </Box>
      </Box>
    </Box>
  );
};

export default DashboardLayout;
