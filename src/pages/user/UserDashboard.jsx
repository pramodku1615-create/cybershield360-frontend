import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Stack,
} from "@mui/material";

import {
  PasswordOutlined,
  EmailOutlined,
  LanguageOutlined,
  QrCodeScannerOutlined,
  AccountBalanceOutlined,
  LocalAtmOutlined,
  SmartphoneOutlined,
  SecurityOutlined,
  LockOutlined,
  QuizOutlined,
  ArrowForwardOutlined,
} from "@mui/icons-material";

import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const UserDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const modules = [
    // PASSWORD ANALYZER
    {
      title: "Password Analyzer",
      description: "Check password strength and security.",
      icon: PasswordOutlined,
      path: "/user/password-analyzer",
      enabled: true,
    },

    // PHISHING DETECTOR
    {
      title: "Phishing Detector",
      description: "Analyze suspicious emails and SMS.",
      icon: EmailOutlined,
      path: "/user/phishing-detector",
      enabled: true,
    },

    // URL SCANNER
    {
      title: "URL Scanner",
      description: "Identify potentially suspicious website links.",
      icon: LanguageOutlined,
      path: "/user/url-scanner",
      enabled: true,
    },

    // QR CODE SCANNER
    {
      title: "QR Code Scanner",
      description: "Analyze QR codes for potential risks.",
      icon: QrCodeScannerOutlined,
      path: "/user/qr-scanner",
      enabled: true,
    },

    // VIRTUAL BANKING
    {
      title: "Virtual Banking",
      description:
        "Practice secure digital banking, fund transfers and fraud prevention.",
      icon: AccountBalanceOutlined,
      path: "/user/banking",
      enabled: true,
    },

    // ATM SIMULATOR
    {
      title: "ATM Simulator",
      description:
        "Practice virtual ATM withdrawals, balance inquiry and fraud prevention.",
      icon: LocalAtmOutlined,
      path: "/user/atm",
      enabled: true,
    },

    // UPI PAYMENT SIMULATOR
    {
      title: "UPI Payment Simulator",
      description:
        "Practice virtual UPI payments, transaction verification and fraud prevention.",
      icon: SmartphoneOutlined,
      path: "/user/upi",
      enabled: true,
    },

    // FIREWALL SIMULATOR
    {
      title: "Firewall Simulator",
      description:
        "Simulate network traffic, apply firewall rules and practice allow/block decisions.",
      icon: SecurityOutlined,
      path: "/user/firewall",
      enabled: true,
    },

    // ENCRYPTION & DECRYPTION
    {
      title: "Encryption & Decryption",
      description:
        "Explore AES encryption, Caesar Cipher and Base64 encoding using demo text.",
      icon: LockOutlined,
      path: "/user/encryption",
      enabled: true,
    },

    // CYBER SAFETY QUIZ
    {
      title: "Cyber Safety Quiz",
      description:
        "Test your cybersecurity knowledge with interactive quizzes, real-life cyber fraud scenarios and safety awareness questions.",
      icon: QuizOutlined,
      path: "/user/quiz",
      enabled: true,
    },
  ];

  return (
    <Box>
      {/* DASHBOARD HEADER */}

      <Typography variant="h4" fontWeight={700}>
        Welcome, {user?.fullName}
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ mb: 4, mt: 1 }}
      >
        Your Personal Cyber Security Dashboard
      </Typography>

      {/* CYBERSECURITY MODULES */}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, 1fr)",
            lg: "repeat(3, 1fr)",
          },
          gap: 3,
        }}
      >
        {modules.map((module) => {
          const Icon = module.icon;

          return (
            <Card
              key={module.title}
              variant="outlined"
              sx={{
                borderRadius: 3,
                height: "100%",
                transition: "0.3s",
                "&:hover": {
                  transform: "translateY(-4px)",
                  borderColor: "primary.main",
                  boxShadow: 4,
                },
              }}
            >
              <CardContent
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                  boxSizing: "border-box",
                  p: 3,
                }}
              >
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  sx={{ mb: 2 }}
                >
                  <Icon
                    color="primary"
                    sx={{ fontSize: 45 }}
                  />

                  <Chip
                    label={
                      module.enabled
                        ? "Available"
                        : "Coming Soon"
                    }
                    color={
                      module.enabled
                        ? "success"
                        : "default"
                    }
                    size="small"
                    variant="outlined"
                  />
                </Stack>

                <Typography
                  variant="h6"
                  fontWeight={700}
                >
                  {module.title}
                </Typography>

                <Typography
                  color="text.secondary"
                  sx={{ my: 2, flexGrow: 1 }}
                >
                  {module.description}
                </Typography>

                <Button
                  fullWidth
                  variant={
                    module.enabled
                      ? "contained"
                      : "outlined"
                  }
                  disabled={!module.enabled}
                  endIcon={
                    module.enabled
                      ? <ArrowForwardOutlined />
                      : null
                  }
                  onClick={() => navigate(module.path)}
                >
                  {module.enabled
                    ? "Launch Module"
                    : "Coming Soon"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </Box>
    </Box>
  );
};

export default UserDashboard;