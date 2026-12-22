import PhishingOutlinedIcon from '@mui/icons-material/PhishingOutlined';
import PrivacyTipOutlinedIcon from '@mui/icons-material/PrivacyTipOutlined';
import SystemUpdateOutlinedIcon from '@mui/icons-material/SystemUpdateOutlined';
import DashboardOverview from '../../components/common/DashboardOverview';

export default function GuestDashboard() {
  return <DashboardOverview description="Guest workspace with read-only cyber awareness content." resourcesTitle="Learn the basics" topics={[
    { title: 'Recognize phishing', description: 'Unexpected requests for payment, passwords or one-time codes are warning signs.', Icon: PhishingOutlinedIcon },
    { title: 'Keep personal information private', description: 'Avoid sharing sensitive account details and review the privacy settings on your accounts.', Icon: PrivacyTipOutlinedIcon },
    { title: 'Update devices', description: 'Install trusted operating system and application security updates regularly.', Icon: SystemUpdateOutlinedIcon },
  ]}/>;
}
