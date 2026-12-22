
import { useEffect, useRef, useState } from "react";
import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  Card,
  Chip,
  Avatar,
  IconButton,
  Drawer,
  Divider,
  GlobalStyles,
} from "@mui/material";

import {
  ShieldOutlined,
  LockOutlined,
  PasswordOutlined,
  PhishingOutlined,
  LanguageOutlined,
  QrCodeScannerOutlined,
  AccountBalanceOutlined,
  CreditCardOutlined,
  PaymentsOutlined,
  SecurityOutlined,
  QuizOutlined,
  MenuOutlined,
  CloseOutlined,
  ArrowForward,
  LoginOutlined,
  PersonAddOutlined,
  SchoolOutlined,
  GroupsOutlined,
  WarningAmberOutlined,
  CheckCircleOutline,
  MonitorHeartOutlined,
  PhoneOutlined,
  CodeOutlined,
  GitHub,
  KeyboardArrowUp,
} from "@mui/icons-material";

import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { dashboardPath } from "../../utils/session";

// ==========================================
// THEME CONFIGURATION
// ==========================================

const cyan = "#22d3ee";
const green = "#34d399";
const background = "#050b16";
const muted = "#94a3b8";

const panel = {
  background: "linear-gradient(145deg,#101c30,#091322)",
  border: "1px solid rgba(34,211,238,0.14)",
  borderRadius: 4,
  color: "#ffffff",
};

const primaryButton = {
  background: "linear-gradient(135deg,#22d3ee,#0891b2)",
  color: "#04111d",
  fontWeight: 800,
  borderRadius: 2,
  px: 3,
  py: 1.4,
  textTransform: "none",
  "&:hover": {
    background: "#67e8f9",
    boxShadow: "0 0 30px rgba(34,211,238,.35)",
  },
};

// ==========================================
// HERO HEADLINES
// ==========================================

const headlines = [
  "Learn. Detect. Protect.",
  "Think Before You Click.",
  "Stay Safe. Stay Secure.",
  "Your Digital Safety Matters.",
  "Building a Safer Digital Future.",
];

// ==========================================
// CYBER SECURITY MODULES
// ==========================================

const modules = [
  {
    title: "Password Analyzer",
    description:
      "Analyze password strength and understand how to create secure passwords.",
    icon: PasswordOutlined,
    color: "#22d3ee",
    path: "password-analyzer",
  },
  {
    title: "Phishing Detector",
    description:
      "Identify suspicious messages, fake emails and social engineering attempts.",
    icon: PhishingOutlined,
    color: "#f87171",
    path: "phishing-detector",
  },
  {
    title: "Website & URL Scanner",
    description:
      "Examine suspicious website links and recognize potential online risks.",
    icon: LanguageOutlined,
    color: "#60a5fa",
    path: "url-scanner",
  },
  {
    title: "QR Code Scanner",
    description:
      "Inspect QR code content before opening unknown links.",
    icon: QrCodeScannerOutlined,
    color: "#a78bfa",
    path: "qr-scanner",
  },
  {
    title: "Virtual Banking",
    description:
      "Experience digital banking safely through an educational simulation.",
    icon: AccountBalanceOutlined,
    color: "#34d399",
    path: "banking",
    restricted: true,
  },
  {
    title: "ATM Simulator",
    description:
      "Understand ATM transactions, PIN protection and banking safety.",
    icon: CreditCardOutlined,
    color: "#fbbf24",
    path: "atm",
    restricted: true,
  },
  {
    title: "UPI Payment Simulator",
    description:
      "Learn secure digital payments and identify common UPI frauds.",
    icon: PaymentsOutlined,
    color: "#2dd4bf",
    path: "upi",
    restricted: true,
  },
  {
    title: "Firewall Simulator",
    description:
      "Understand how firewall rules control and protect network traffic.",
    icon: SecurityOutlined,
    color: "#fb923c",
    path: "firewall",
  },
  {
    title: "Encryption & Decryption",
    description:
      "Explore how encryption helps protect confidential information.",
    icon: LockOutlined,
    color: "#818cf8",
    path: "encryption",
  },
  {
    title: "Cyber Safety Quiz",
    description:
      "Test your cybersecurity knowledge through interactive questions.",
    icon: QuizOutlined,
    color: "#f472b6",
    path: "quiz",
  },
];

// ==========================================
// CYBER SAFETY TIPS
// ==========================================

const safetyTips = [
  "Never share your OTP, ATM PIN or UPI PIN.",
  "Enable two-factor authentication on important accounts.",
  "Avoid clicking suspicious links received through messages.",
  "Never scan an unknown QR code to receive money.",
  "Use strong and unique passwords for every account.",
  "Keep your operating system and applications updated.",
  "Verify payment requests before approving transactions.",
  "Avoid financial transactions on public Wi-Fi.",
  "Never install applications suggested by unknown callers.",
  "Report financial cyber fraud immediately by calling 1930.",
];

// ==========================================
// SIMULATED THREAT MONITOR
// ==========================================

const threats = [
  { message: "Suspicious URL detected", status: "WARNING" },
  { message: "Phishing attempt identified", status: "BLOCKED" },
  { message: "Firewall rule verified", status: "SECURE" },
  { message: "Unsafe QR content identified", status: "WARNING" },
  { message: "Encryption check completed", status: "SECURE" },
  { message: "Suspicious login attempt blocked", status: "BLOCKED" },
  { message: "Password security check completed", status: "SECURE" },
  { message: "Untrusted connection detected", status: "WARNING" },
];

// ==========================================
// EXHIBITION TEAM
// EDIT STUDENT NAMES AND PHOTOS HERE
// ==========================================

const mentor = {
  name: "Pramod Kumar",
  role: "Project Mentor / IT Teacher",
  photo: "/team/mentor.jpeg",
};

const teamMembers = [
  {
    name: "Mantasha Ali",
    role: "Team Leader",
    className: "Class IX",
    photo: "/team/student2.jpeg",
  },
  {
    name: "Asfiya",
    role: "Threat Awareness Lead",
    className: "Class IX",
    photo: "/team/student1.jpeg",
  },
  {
    name: "Nishque Fatma",
    role: "Cybersafety Guide",
    className: "Class IX",
    photo: "/team/student3.jpeg",
  },
  {
    name: "Simran Kumari",
    role: "Project Demonstrator",
    className: "Class IX",
    photo: "/team/student4.jpeg",
  },
];

const navLinks = [
  { label: "Home", href: "#home" },
  { label: "Modules", href: "#modules" },
  { label: "Cyber Awareness", href: "#awareness" },
  { label: "Our Team", href: "#team" },
  { label: "About", href: "#about" },
];

// ==========================================
// SECTION HEADING COMPONENT
// ==========================================

function SectionHeading({ label, title, description }) {
  return (
    <Box data-cyber-reveal sx={{ textAlign: "center", mb: 6 }}>
      <Chip
        label={label}
        sx={{
          color: cyan,
          bgcolor: "rgba(34,211,238,.08)",
          border: "1px solid rgba(34,211,238,.2)",
          fontWeight: 700,
          mb: 2,
        }}
      />

      <Typography
        component="h2"
        sx={{
          fontSize: { xs: 30, md: 44 },
          fontWeight: 900,
          mb: 1.5,
        }}
      >
        {title}
      </Typography>

      <Typography
        sx={{
          color: muted,
          maxWidth: 680,
          mx: "auto",
          lineHeight: 1.8,
        }}
      >
        {description}
      </Typography>
    </Box>
  );
}

// ==========================================
// MAIN LANDING PAGE
// ==========================================

export default function LandingPage() {
  const { user } = useAuth();
  const landingRef = useRef(null);

  useEffect(() => {
    const root = landingRef.current;
    if (!root || !window.IntersectionObserver ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const elements = root.querySelectorAll("[data-cyber-reveal]");
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        target.classList.add("cyber-visible");
        observer.unobserve(target);
      });
    }, { threshold: 0.08 });
    elements.forEach((element) => {
      element.classList.add("cyber-pending");
      observer.observe(element);
    });
    return () => {
      observer.disconnect();
      elements.forEach(element => element.classList.remove("cyber-pending", "cyber-visible"));
    };
  }, []);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [headlineIndex, setHeadlineIndex] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [threatIndex, setThreatIndex] = useState(0);
  const [showTop, setShowTop] = useState(false);

  const destination = user
    ? dashboardPath(user.role)
    : "/login";

  useEffect(() => {
    const headlineTimer = setInterval(() => {
      setHeadlineIndex(
        (prev) => (prev + 1) % headlines.length
      );
    }, 3000);

    const tipTimer = setInterval(() => {
      setTipIndex(
        (prev) => (prev + 1) % safetyTips.length
      );
    }, 6000);

    const threatTimer = setInterval(() => {
      setThreatIndex(
        (prev) => (prev + 1) % threats.length
      );
    }, 1800);

    const handleScroll = () => {
      setShowTop(window.scrollY > 500);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      clearInterval(headlineTimer);
      clearInterval(tipTimer);
      clearInterval(threatTimer);
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const getModulePath = (module) => {
    if (!user) return "/login";

    if (module.restricted && user.role === "GUEST") {
      return "/unauthorized";
    }

    return `/${user.role.toLowerCase()}/${module.path}`;
  };

  return (
    <Box
      ref={landingRef}
      sx={{
        minHeight: "100vh",
        bgcolor: background,
        color: "#f8fafc",
        overflowX: "hidden",
      }}
    >
      <GlobalStyles
        styles={{
          html: { scrollBehavior: "smooth" },
          body: { margin: 0 },
          "[data-cyber-reveal].cyber-pending": {
            opacity: 0,
            translate: "0 34px",
            transition: "opacity 750ms ease, translate 750ms cubic-bezier(.22,1,.36,1)",
            transitionDelay: "var(--cyber-delay, 0ms)",
          },
          "[data-cyber-reveal].cyber-pending.cyber-visible, [data-cyber-reveal].cyber-pending:focus-within": {
            opacity: 1,
            translate: "0 0",
          },
          "@keyframes cyberFloat": {
            "0%,100%": { transform: "translateY(0px)" },
            "50%": { transform: "translateY(-18px)" },
          },
          "@keyframes cyberSpin": {
            from: { transform: "rotate(0deg)" },
            to: { transform: "rotate(360deg)" },
          },
          "@keyframes cyberPulse": {
            "0%,100%": {
              boxShadow: "0 0 20px rgba(34,211,238,.15)",
            },
            "50%": {
              boxShadow: "0 0 65px rgba(34,211,238,.4)",
            },
          },
          "@keyframes cyberFade": {
            from: {
              opacity: 0,
              transform: "translateY(10px)",
            },
            to: {
              opacity: 1,
              transform: "translateY(0)",
            },
          },
          "@media (prefers-reduced-motion: reduce)": {
            html: { scrollBehavior: "auto" },
            "*": { animation: "none !important" },
            "[data-cyber-reveal].cyber-pending": { opacity: "1 !important", translate: "none !important", transition: "none !important" },
          },
        }}
      />

      {/* =====================================
          NAVIGATION BAR
      ===================================== */}

      <Box
        component="header"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 1100,
          bgcolor: "rgba(5,11,22,.94)",
          backdropFilter: "blur(18px)",
          borderBottom: "1px solid rgba(34,211,238,.12)",
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ minHeight: 76 }}
          >
            <Stack
              direction="row"
              spacing={1.2}
              alignItems="center"
              component="a"
              href="#home"
              sx={{
                textDecoration: "none",
                color: "inherit",
              }}
            >
              <ShieldOutlined
                sx={{ fontSize: 38, color: cyan }}
              />

              <Box>
                <Typography
                  sx={{ fontWeight: 900, fontSize: 22 }}
                >
                  CyberShield
                  <Box component="span" sx={{ color: cyan }}>
                    360
                  </Box>
                </Typography>

                <Typography
                  sx={{
                    fontSize: 9,
                    letterSpacing: 2,
                    color: muted,
                  }}
                >
                  DIGITAL SAFETY PLATFORM
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction="row"
              spacing={3}
              sx={{ display: { xs: "none", lg: "flex" } }}
            >
              {navLinks.map((item) => (
                <Typography
                  key={item.href}
                  component="a"
                  href={item.href}
                  sx={{
                    color: "#cbd5e1",
                    textDecoration: "none",
                    fontSize: 14,
                    fontWeight: 600,
                    "&:hover": { color: cyan },
                  }}
                >
                  {item.label}
                </Typography>
              ))}
            </Stack>

            <Stack
              direction="row"
              spacing={1.5}
              sx={{ display: { xs: "none", lg: "flex" } }}
            >
              {!user && (
                <Button
                  component={Link}
                  to="/register"
                  startIcon={<PersonAddOutlined />}
                  sx={{
                    color: cyan,
                    textTransform: "none",
                  }}
                >
                  Register
                </Button>
              )}

              <Button
                component={Link}
                to={destination}
                startIcon={<LoginOutlined />}
                sx={primaryButton}
              >
                {user ? "Dashboard" : "Login"}
              </Button>
            </Stack>

            <IconButton
              aria-label="Open navigation"
              onClick={() => setDrawerOpen(true)}
              sx={{
                color: cyan,
                display: { xs: "flex", lg: "none" },
              }}
            >
              <MenuOutlined />
            </IconButton>
          </Stack>
        </Container>
      </Box>

      {/* MOBILE NAVIGATION */}

      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        PaperProps={{
          sx: {
            width: 280,
            bgcolor: "#0b1424",
            color: "white",
          },
        }}
      >
        <Stack spacing={2.5} sx={{ p: 3 }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography fontWeight={800} color={cyan}>
              CyberShield360
            </Typography>

            <IconButton
              aria-label="Close navigation"
              onClick={() => setDrawerOpen(false)}
              sx={{ color: cyan }}
            >
              <CloseOutlined />
            </IconButton>
          </Stack>

          <Divider sx={{ borderColor: "#243247" }} />

          {navLinks.map((item) => (
            <Button
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              sx={{
                justifyContent: "flex-start",
                color: "#e2e8f0",
                textTransform: "none",
              }}
            >
              {item.label}
            </Button>
          ))}

          <Button
            component={Link}
            to={destination}
            onClick={() => setDrawerOpen(false)}
            sx={primaryButton}
          >
            {user ? "Dashboard" : "Login"}
          </Button>

          {!user && (
            <Button
              component={Link}
              to="/register"
              onClick={() => setDrawerOpen(false)}
              sx={{ color: cyan }}
            >
              Register
            </Button>
          )}
        </Stack>
      </Drawer>

      {/* =====================================
          HERO SECTION
      ===================================== */}

      <Box
        id="home"
        sx={{
          scrollMarginTop: "80px",
          position: "relative",
          py: { xs: 8, md: 13 },
          background:
            "radial-gradient(ellipse at 80% 40%,rgba(6,182,212,.14),transparent 55%)",
          backgroundImage: `
            radial-gradient(ellipse at 80% 40%,rgba(6,182,212,.14),transparent 55%),
            linear-gradient(rgba(34,211,238,.025) 1px,transparent 1px),
            linear-gradient(90deg,rgba(34,211,238,.025) 1px,transparent 1px)
          `,
          backgroundSize: "auto,45px 45px,45px 45px",
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "1.2fr 1fr",
              },
              alignItems: "center",
              gap: 6,
            }}
          >
            <Box data-cyber-reveal>
              <Chip
                icon={<SchoolOutlined />}
                label="SCIENCE EXHIBITION 2026–27"
                sx={{
                  color: cyan,
                  bgcolor: "rgba(34,211,238,.08)",
                  border: "1px solid rgba(34,211,238,.2)",
                  fontWeight: 700,
                  mb: 3,
                  "& .MuiChip-icon": { color: cyan },
                }}
              />

              <Typography
                component="h1"
                sx={{
                  fontSize: {
                    xs: 44,
                    sm: 60,
                    md: 76,
                  },
                  fontWeight: 950,
                  lineHeight: 1.05,
                  letterSpacing: -2,
                }}
              >
                CyberShield
                <Box
                  component="span"
                  sx={{
                    color: cyan,
                    textShadow:
                      "0 0 35px rgba(34,211,238,.3)",
                  }}
                >
                  360
                </Box>
              </Typography>

              <Typography
                key={headlineIndex}
                sx={{
                  color: cyan,
                  fontSize: { xs: 23, md: 32 },
                  fontWeight: 800,
                  minHeight: { xs: 80, md: 90 },
                  mt: 2,
                  animation: "cyberFade .6s ease",
                }}
              >
                {headlines[headlineIndex]}
              </Typography>

              <Typography
                sx={{
                  color: muted,
                  fontSize: { xs: 15, md: 17 },
                  lineHeight: 1.9,
                  maxWidth: 620,
                  mb: 4,
                }}
              >
                An interactive cybersecurity awareness platform
                designed to educate students and citizens about
                digital threats, online fraud, secure payments
                and responsible internet usage.
              </Typography>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
              >
                <Button
                  component={Link}
                  to={destination}
                  endIcon={<ArrowForward />}
                  sx={primaryButton}
                >
                  {user ? "Open Dashboard" : "Get Started"}
                </Button>

                <Button
                  href="#modules"
                  variant="outlined"
                  sx={{
                    borderColor: cyan,
                    color: cyan,
                    borderRadius: 2,
                    px: 3,
                    py: 1.4,
                    textTransform: "none",
                  }}
                >
                  Explore Modules
                </Button>
              </Stack>

              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
                sx={{ mt: 4 }}
              >
                <SchoolOutlined sx={{ color: cyan }} />

                <Typography
                  sx={{ color: muted, fontSize: 14 }}
                >
                  Jack and Jill School, Hazaribagh
                </Typography>
              </Stack>
            </Box>

            {/* ANIMATED CYBER SHIELD */}

            <Box data-cyber-reveal style={{ "--cyber-delay": "120ms" }}
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                minHeight: { xs: 290, md: 420 },
              }}
            >
              <Box
                sx={{
                  width: { xs: 270, md: 370 },
                  height: { xs: 270, md: 370 },
                  position: "relative",
                  display: "grid",
                  placeItems: "center",
                }}
              >
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    borderRadius: "50%",
                    border: "2px dashed rgba(34,211,238,.4)",
                    animation: "cyberSpin 35s linear infinite",
                  }}
                />

                <Box
                  sx={{
                    position: "absolute",
                    inset: 24,
                    borderRadius: "50%",
                    border: "1px solid rgba(34,211,238,.3)",
                  }}
                />

                <Box
                  sx={{
                    position: "absolute",
                    inset: 48,
                    borderRadius: "50%",
                    bgcolor: "rgba(34,211,238,.05)",
                    border: "1px solid rgba(34,211,238,.2)",
                    animation: "cyberPulse 3s infinite",
                  }}
                />

                <ShieldOutlined
                  sx={{
                    fontSize: { xs: 145, md: 210 },
                    color: cyan,
                    filter:
                      "drop-shadow(0 0 22px rgba(34,211,238,.6))",
                    animation: "cyberFloat 4s ease-in-out infinite",
                  }}
                />

                <Chip
                  icon={<CheckCircleOutline />}
                  label="DIGITAL PROTECTION"
                  sx={{
                    position: "absolute",
                    bottom: 8,
                    bgcolor: "#0b2030",
                    color: green,
                    border: "1px solid rgba(52,211,153,.3)",
                    "& .MuiChip-icon": { color: green },
                  }}
                />
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* =====================================
          PROJECT STATISTICS
      ===================================== */}

      <Container maxWidth="lg">
        <Box
          sx={{
            ...panel,
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2,1fr)",
              md: "repeat(4,1fr)",
            },
            p: 3,
            gap: 3,
          }}
        >
          {[
            ["10", "Interactive Modules"],
            ["3", "User Roles"],
            ["24/7", "Learning Access"],
            ["360°", "Cyber Awareness"],
          ].map(([value, label], index) => (
            <Box key={label} data-cyber-reveal style={{ "--cyber-delay": `${index * 90}ms` }} sx={{ textAlign: "center" }}>
              <Typography
                sx={{
                  color: cyan,
                  fontSize: 38,
                  fontWeight: 900,
                }}
              >
                {value}
              </Typography>

              <Typography
                sx={{ color: muted, fontSize: 13 }}
              >
                {label}
              </Typography>
            </Box>
          ))}
        </Box>
      </Container>

      {/* =====================================
          CYBER SECURITY MODULES
      ===================================== */}

      <Box
        id="modules"
        sx={{
          py: 10,
          scrollMarginTop: "75px",
        }}
      >
        <Container maxWidth="lg">
          <SectionHeading
            label="INTERACTIVE LEARNING"
            title="Explore Cybersecurity Modules"
            description="Learn practical digital safety skills through interactive tools, educational simulations and real-world cybersecurity scenarios."
          />

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2,1fr)",
                md: "repeat(3,1fr)",
                lg: "repeat(5,1fr)",
              },
              gap: 2.5,
            }}
          >
            {modules.map((module, index) => {
              const Icon = module.icon;

              return (
                <Card
                  key={module.title}
                  data-cyber-reveal
                  style={{ "--cyber-delay": `${(index % 5) * 85}ms` }}
                  sx={{
                    ...panel,
                    p: 2.5,
                    display: "flex",
                    flexDirection: "column",
                    transition: "all .25s ease",
                    "&:hover": {
                      transform: "translateY(-7px)",
                      borderColor: module.color,
                      boxShadow: `0 10px 35px ${module.color}18`,
                    },
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ mb: 2 }}
                  >
                    <Box
                      sx={{
                        width: 50,
                        height: 50,
                        borderRadius: 2,
                        display: "grid",
                        placeItems: "center",
                        bgcolor: `${module.color}15`,
                      }}
                    >
                      <Icon
                        sx={{
                          color: module.color,
                          fontSize: 29,
                        }}
                      />
                    </Box>

                    <Typography
                      sx={{
                        color: muted,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </Typography>
                  </Stack>

                  <Typography
                    sx={{
                      fontWeight: 800,
                      fontSize: 17,
                      mb: 1,
                    }}
                  >
                    {module.title}
                  </Typography>

                  <Typography
                    sx={{
                      color: muted,
                      fontSize: 13,
                      lineHeight: 1.8,
                      flexGrow: 1,
                    }}
                  >
                    {module.description}
                  </Typography>

                  <Button
                    component={Link}
                    to={getModulePath(module)}
                    endIcon={<ArrowForward />}
                    sx={{
                      mt: 2,
                      justifyContent: "flex-start",
                      color: module.color,
                      textTransform: "none",
                      fontWeight: 700,
                      px: 0,
                    }}
                  >
                    Explore
                  </Button>
                </Card>
              );
            })}
          </Box>
        </Container>
      </Box>

      {/* =====================================
          CYBER AWARENESS
      ===================================== */}

      <Box
        id="awareness"
        sx={{
          py: 9,
          bgcolor: "#08111f",
          scrollMarginTop: "75px",
        }}
      >
        <Container maxWidth="lg">
          <SectionHeading
            label="DIGITAL SAFETY CENTER"
            title="Cyber Awareness Zone"
            description="Recognize digital threats and develop responsible online habits."
          />

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "1fr 1fr",
              },
              gap: 3,
            }}
          >
            {/* THREAT MONITOR */}

            <Card data-cyber-reveal sx={{ ...panel, p: 3 }}>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1.5}
                sx={{ mb: 2 }}
              >
                <MonitorHeartOutlined sx={{ color: green }} />

                <Typography fontWeight={800}>
                  Cyber Threat Monitor
                </Typography>

                <Chip
                  size="small"
                  label="SIMULATION"
                  sx={{
                    ml: "auto !important",
                    color: green,
                    bgcolor: "rgba(52,211,153,.1)",
                  }}
                />
              </Stack>

              <Typography
                sx={{
                  color: muted,
                  fontSize: 12,
                  mb: 2,
                }}
              >
                Educational demonstration — not real-time
                network monitoring.
              </Typography>

              <Stack spacing={1.2}>
                {Array.from({ length: 5 }, (_, index) => {
                  const item =
                    threats[
                      (threatIndex + index) % threats.length
                    ];

                  const color =
                    item.status === "BLOCKED"
                      ? "#f87171"
                      : item.status === "WARNING"
                      ? "#fbbf24"
                      : green;

                  return (
                    <Stack
                      key={index}
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      spacing={1}
                      sx={{
                        bgcolor: "#050d19",
                        borderRadius: 2,
                        p: 1.5,
                        borderLeft: `3px solid ${color}`,
                      }}
                    >
                      <Typography
                        sx={{
                          color: "#cbd5e1",
                          fontSize: 12,
                        }}
                      >
                        {item.message}
                      </Typography>

                      <Typography
                        sx={{
                          color,
                          fontSize: 10,
                          fontWeight: 800,
                        }}
                      >
                        {item.status}
                      </Typography>
                    </Stack>
                  );
                })}
              </Stack>
            </Card>

            {/* SAFETY TIPS */}

            <Card data-cyber-reveal style={{ "--cyber-delay": "120ms" }}
              sx={{
                ...panel,
                p: 4,
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
                alignItems: "center",
                textAlign: "center",
              }}
            >
              <ShieldOutlined
                sx={{
                  fontSize: 70,
                  color: cyan,
                  mb: 2,
                }}
              />

              <Typography
                sx={{
                  color: cyan,
                  fontWeight: 800,
                  letterSpacing: 2,
                  fontSize: 13,
                }}
              >
                CYBER SAFETY TIP
              </Typography>

              <Typography
                key={tipIndex}
                sx={{
                  fontSize: { xs: 21, md: 27 },
                  fontWeight: 700,
                  lineHeight: 1.6,
                  minHeight: 125,
                  mt: 2,
                  animation: "cyberFade .6s ease",
                }}
              >
                {safetyTips[tipIndex]}
              </Typography>

              <Stack
                direction="row"
                spacing={1}
                justifyContent="center"
                sx={{ mt: 2, flexWrap: "wrap" }}
              >
                {safetyTips.map((_, index) => (
                  <IconButton
                    key={index}
                    aria-label={`Show safety tip ${index + 1}`}
                    onClick={() => setTipIndex(index)}
                    sx={{ p: 0.5 }}
                  >
                    <Box
                      sx={{
                        width: index === tipIndex ? 20 : 7,
                        height: 7,
                        borderRadius: 5,
                        bgcolor:
                          index === tipIndex
                            ? cyan
                            : "#334155",
                        transition: "all .3s",
                      }}
                    />
                  </IconButton>
                ))}
              </Stack>
            </Card>
          </Box>
        </Container>
      </Box>

      {/* =====================================
          HOW IT WORKS
      ===================================== */}

      <Container maxWidth="lg" sx={{ py: 10 }}>
        <SectionHeading
          label="LEARNING JOURNEY"
          title="How CyberShield360 Works"
          description="A simple three-step approach to digital safety education."
        />

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "repeat(3,1fr)",
            },
            gap: 3,
          }}
        >
          {[
            {
              number: "01",
              title: "Learn",
              text: "Understand cyber threats and digital security concepts.",
              icon: SchoolOutlined,
            },
            {
              number: "02",
              title: "Experience",
              text: "Practice cybersecurity using interactive tools and simulations.",
              icon: CodeOutlined,
            },
            {
              number: "03",
              title: "Protect",
              text: "Apply safe digital habits in everyday life.",
              icon: ShieldOutlined,
            },
          ].map((step, index) => {
            const Icon = step.icon;

            return (
              <Card
                key={step.number}
                data-cyber-reveal
                style={{ "--cyber-delay": `${index * 100}ms` }}
                sx={{
                  ...panel,
                  p: 4,
                  textAlign: "center",
                }}
              >
                <Typography
                  sx={{
                    color: cyan,
                    fontWeight: 900,
                    fontSize: 14,
                    mb: 2,
                  }}
                >
                  STEP {step.number}
                </Typography>

                <Icon sx={{ color: cyan, fontSize: 48 }} />

                <Typography
                  variant="h5"
                  fontWeight={800}
                  sx={{ my: 2 }}
                >
                  {step.title}
                </Typography>

                <Typography
                  sx={{ color: muted, lineHeight: 1.8 }}
                >
                  {step.text}
                </Typography>
              </Card>
            );
          })}
        </Box>
      </Container>

      {/* =====================================
          CYBERCRIME EMERGENCY SUPPORT
      ===================================== */}

      <Container maxWidth="lg" sx={{ pb: 9 }}>
        <Box data-cyber-reveal
          sx={{
            p: { xs: 3, md: 5 },
            borderRadius: 4,
            background:
              "linear-gradient(120deg,#251017,#121525)",
            border: "1px solid rgba(248,113,113,.3)",
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={4}
            alignItems="center"
            justifyContent="space-between"
          >
            <Box>
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
              >
                <WarningAmberOutlined
                  sx={{ color: "#f87171" }}
                />

                <Typography
                  sx={{
                    color: "#f87171",
                    fontWeight: 800,
                  }}
                >
                  CYBERCRIME EMERGENCY SUPPORT
                </Typography>
              </Stack>

              <Typography
                sx={{
                  fontSize: { xs: 25, md: 32 },
                  fontWeight: 900,
                  my: 1.5,
                }}
              >
                Victim of Online Financial Fraud?
              </Typography>

              <Typography
                sx={{ color: muted, lineHeight: 1.8 }}
              >
                Report financial cyber fraud immediately.
                Never share your OTP, PIN or banking
                credentials with unknown callers.
              </Typography>
            </Box>

            <Stack spacing={1.5}>
              <Button
                component="a"
                href="tel:1930"
                startIcon={<PhoneOutlined />}
                sx={{
                  bgcolor: "#dc2626",
                  color: "white",
                  px: 4,
                  py: 1.5,
                  fontSize: 20,
                  fontWeight: 900,
                  whiteSpace: "nowrap",
                  "&:hover": { bgcolor: "#b91c1c" },
                }}
              >
                CALL 1930
              </Button>

              <Button
                component="a"
                href="https://cybercrime.gov.in/"
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                sx={{
                  color: "#fca5a5",
                  borderColor: "#f87171",
                  textTransform: "none",
                }}
              >
                Report Cybercrime
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Container>

      {/* =====================================
          EXHIBITION TEAM
      ===================================== */}

      <Box
        id="team"
        sx={{
          py: 10,
          bgcolor: "#08111f",
          scrollMarginTop: "75px",
        }}
      >
        <Container maxWidth="lg">
          <SectionHeading
            label="MEET THE INNOVATORS"
            title="Our Exhibition Team"
            description="The young innovators behind CyberShield360, working together to promote a safer digital future."
          />

          {/* PROJECT MENTOR */}

          <Card data-cyber-reveal
            sx={{
              ...panel,
              maxWidth: 460,
              mx: "auto",
              p: 4,
              mb: 6,
              textAlign: "center",
              borderColor: "rgba(251,191,36,.4)",
              boxShadow: "0 12px 45px rgba(251,191,36,.08)",
            }}
          >
            <Chip
              label="PROJECT MENTOR"
              sx={{
                color: "#fbbf24",
                bgcolor: "rgba(251,191,36,.1)",
                fontWeight: 800,
                mb: 3,
              }}
            />

            <Avatar
              src={mentor.photo}
              alt={mentor.name}
              sx={{
                width: 145,
                height: 145,
                mx: "auto",
                mb: 2.5,
                bgcolor: "#1e293b",
                color: "#fbbf24",
                border: "3px solid #fbbf24",
                fontSize: 45,
              }}
            >
              {mentor.name.charAt(0)}
            </Avatar>

            <Typography
              variant="h5"
              fontWeight={800}
            >
              {mentor.name}
            </Typography>

            <Typography
              sx={{ color: "#fbbf24", mt: 1 }}
            >
              {mentor.role}
            </Typography>

            <Typography
              sx={{
                color: muted,
                fontSize: 13,
                mt: 1,
              }}
            >
              Jack and Jill School, Hazaribagh
            </Typography>
          </Card>

          {/* STUDENT TEAM MEMBERS */}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0,1fr)",
                sm: "repeat(2,minmax(0,1fr))",
                md: "repeat(4,minmax(0,1fr))",
              },
              gap: 3,
              alignItems: "stretch",
            }}
          >
            {teamMembers.map((member, index) => (
              <Card
                key={member.name}
                data-cyber-reveal
                style={{ "--cyber-delay": `${index * 100}ms` }}
                sx={{
                  ...panel,
                  p: { xs: 3, md: 3 },
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  borderColor: member.role === "Team Leader" ? cyan : "rgba(34,211,238,.14)",
                  textAlign: "center",
                  transition: "all .25s",
                  "&:hover": {
                    transform: "translateY(-7px)",
                    borderColor: cyan,
                    boxShadow: "0 12px 35px rgba(34,211,238,.15)",
                  },
                }}
              >
                <Chip
                  size="small"
                  label={member.role === "Team Leader" ? "TEAM LEADER" : "STUDENT INNOVATOR"}
                  sx={{ mb: 2, color: cyan, bgcolor: "rgba(34,211,238,.08)", fontWeight: 700, fontSize: 10 }}
                />
                <Avatar
                  src={member.photo}
                  alt={member.name}
                  sx={{
                    width: 120,
                    height: 120,
                    mx: "auto",
                    mb: 2,
                    bgcolor: "#102b40",
                    color: cyan,
                    border: "2px solid #22d3ee",
                    fontSize: 30,
                  }}
                >
                  {member.name.charAt(0)}
                </Avatar>

                <Typography
                  sx={{
                    fontWeight: 800,
                    fontSize: 18,
                  }}
                >
                  {member.name}
                </Typography>

                <Typography
                  sx={{
                    color: cyan,
                    fontSize: 14,
                    mt: 1,
                    minHeight: 44,
                    flexGrow: 1,
                  }}
                >
                  {member.role}
                </Typography>

                <Chip
                  size="small"
                  label={member.className}
                  sx={{
                    mt: 1,
                    color: muted,
                    bgcolor: "#172438",
                  }}
                />
              </Card>
            ))}
          </Box>
        </Container>
      </Box>

      {/* =====================================
          ABOUT PROJECT
      ===================================== */}

      <Box
        id="about"
        sx={{
          py: 10,
          scrollMarginTop: "75px",
        }}
      >
        <Container maxWidth="lg">
          <SectionHeading
            label="ABOUT OUR PROJECT"
            title="Innovation for a Safer Digital World"
            description="A student exhibition project combining technology, education and social responsibility."
          />

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                md: "1fr 1fr",
              },
              gap: 3,
            }}
          >
            <Card data-cyber-reveal sx={{ ...panel, p: 4 }}>
              <SchoolOutlined
                sx={{
                  color: cyan,
                  fontSize: 45,
                  mb: 2,
                }}
              />

              <Typography
                variant="h5"
                fontWeight={800}
                sx={{ mb: 2 }}
              >
                Jack and Jill School
              </Typography>

              <Typography
                sx={{
                  color: muted,
                  lineHeight: 1.9,
                }}
              >
                CyberShield360 is an educational cybersecurity
                project presented for the Science Exhibition
                2026–27 at Jack and Jill School, Hazaribagh.
                The project aims to improve digital awareness
                through practical learning experiences.
              </Typography>
            </Card>

            <Card data-cyber-reveal sx={{ ...panel, p: 4 }}>
              <CodeOutlined
                sx={{
                  color: cyan,
                  fontSize: 45,
                  mb: 2,
                }}
              />

              <Typography
                variant="h5"
                fontWeight={800}
                sx={{ mb: 2 }}
              >
                Technology Behind the Project
              </Typography>

              <Typography
                sx={{
                  color: muted,
                  lineHeight: 1.9,
                  mb: 3,
                }}
              >
                Built using modern web technologies,
                role-based authentication and interactive
                educational cybersecurity modules.
              </Typography>

              <Stack
                direction="row"
                flexWrap="wrap"
                useFlexGap
                gap={1}
              >
                {[
                  "React",
                  "Spring Boot",
                  "Java",
                  "MySQL",
                  "Material UI",
                  "JWT",
                  "REST API",
                  "Vite",
                ].map((tech) => (
                  <Chip
                    key={tech}
                    label={tech}
                    sx={{
                      bgcolor: "rgba(34,211,238,.08)",
                      color: cyan,
                      border:
                        "1px solid rgba(34,211,238,.15)",
                    }}
                  />
                ))}
              </Stack>
            </Card>
          </Box>
        </Container>
      </Box>

      {/* =====================================
          CALL TO ACTION
      ===================================== */}

      <Container maxWidth="lg" sx={{ pb: 9 }}>
        <Box data-cyber-reveal
          sx={{
            ...panel,
            p: { xs: 4, md: 7 },
            textAlign: "center",
            background:
              "radial-gradient(ellipse at center,#103044,#091322 75%)",
          }}
        >
          <ShieldOutlined
            sx={{ fontSize: 60, color: cyan }}
          />

          <Typography
            sx={{
              fontSize: { xs: 29, md: 43 },
              fontWeight: 900,
              mt: 2,
            }}
          >
            Ready to Become Cyber Smart?
          </Typography>

          <Typography
            sx={{
              color: muted,
              my: 2,
            }}
          >
            Learn today. Stay protected tomorrow.
          </Typography>

          <Button
            component={Link}
            to={destination}
            endIcon={<ArrowForward />}
            sx={{ ...primaryButton, mt: 2 }}
          >
            Start Learning
          </Button>
        </Box>
      </Container>

      {/* =====================================
          FOOTER
      ===================================== */}

      <Box
        component="footer"
        sx={{
          bgcolor: "#030812",
          borderTop: "1px solid #18283b",
          pt: 6,
          pb: 3,
        }}
      >
        <Container maxWidth="lg">
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "1fr",
                sm: "repeat(2,1fr)",
                md: "2fr 1fr 1fr",
              },
              gap: 4,
            }}
          >
            <Box data-cyber-reveal>
              <Stack
                direction="row"
                alignItems="center"
                spacing={1}
              >
                <ShieldOutlined sx={{ color: cyan }} />

                <Typography
                  variant="h6"
                  fontWeight={900}
                >
                  CyberShield360
                </Typography>
              </Stack>

              <Typography
                sx={{
                  color: muted,
                  lineHeight: 1.8,
                  fontSize: 14,
                  mt: 2,
                  maxWidth: 360,
                }}
              >
                An educational initiative to empower students
                and citizens with cybersecurity knowledge
                and responsible digital practices.
              </Typography>
            </Box>

            <Box data-cyber-reveal>
              <Typography fontWeight={800} sx={{ mb: 2 }}>
                Quick Links
              </Typography>

              <Stack spacing={1.2}>
                {navLinks.map((item) => (
                  <Typography
                    key={item.href}
                    component="a"
                    href={item.href}
                    sx={{
                      color: muted,
                      textDecoration: "none",
                      fontSize: 14,
                      "&:hover": { color: cyan },
                    }}
                  >
                    {item.label}
                  </Typography>
                ))}
              </Stack>
            </Box>

            <Box data-cyber-reveal>
              <Typography fontWeight={800} sx={{ mb: 2 }}>
                Exhibition Details
              </Typography>

              <Typography
                sx={{
                  color: muted,
                  fontSize: 14,
                  lineHeight: 1.9,
                }}
              >
                Jack and Jill School
                <br />
                Hazaribagh, Jharkhand
                <br />
                Science Exhibition
                <br />
                Session 2026–27
              </Typography>
            </Box>
          </Box>

          <Divider
            sx={{
              my: 4,
              borderColor: "#18283b",
            }}
          />

          <Typography data-cyber-reveal
            sx={{
              textAlign: "center",
              color: muted,
              fontSize: 12,
              lineHeight: 1.8,
            }}
          >
            © 2026 CyberShield360 | designed and developed by Pramod Kumar
            
            <br />
            Designed for educational and cybersecurity
            awareness purposes.
          </Typography>
        </Container>
      </Box>

      {/* BACK TO TOP */}

      {showTop && (
        <IconButton
          aria-label="Back to top"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: "smooth",
            })
          }
          sx={{
            position: "fixed",
            bottom: 25,
            right: 25,
            zIndex: 1000,
            bgcolor: cyan,
            color: "#04111d",
            boxShadow: "0 0 20px rgba(34,211,238,.3)",
            "&:hover": { bgcolor: "#67e8f9" },
          }}
        >
          <KeyboardArrowUp />
        </IconButton>
      )}
    </Box>
  );
}
