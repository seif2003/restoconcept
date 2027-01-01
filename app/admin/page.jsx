import Admin from '@/components/admin/Admin';
import './admin.css';

export const metadata = { title: 'Back office', robots: { index: false, follow: false } };

export default function Page() { return <Admin />; }
