export interface StatItem {
  id: string;
  title: string;
  value: string;
  numericValue: number;
  unit?: string;
  change: string;
  trend: 'up' | 'stable' | 'down';
  category: 'ksdm' | 'ksdl' | 'sinergi' | 'all';
  icon: string;
  description: string;
}

export interface WorkflowStep {
  stepNumber: number;
  title: string;
  duration: string;
  description: string;
  actor: string;
  details: string[];
  icon: string;
}

export interface Partner {
  id: string;
  name: string;
  category: 'Pemerintah Daerah' | 'BUMN / BUMD' | 'Perguruan Tinggi' | 'Swasta / Industri' | 'Organisasi Non-Profit';
  logoUrl?: string;
  activeProjects: number;
  totalInvestment: string;
  sector: string;
  badgeColor: string;
}

export interface NewsItem {
  id: string;
  title: string;
  slug: string;
  category: 'KSDM' | 'KSDL' | 'Kebijakan' | 'Kegiatan TKKSD' | 'Inovasi';
  summary: string;
  content: string;
  publishedAt: string;
  author: string;
  imageUrl?: string;
  featured?: boolean;
}

export interface Regulation {
  id: string;
  number: string;
  year: number;
  title: string;
  type: 'Undang-Undang' | 'PP' | 'Permendagri' | 'Perda Kota Bontang' | 'Perwali Kota Bontang';
  category: 'KSDM' | 'KSDL' | 'Tata Cara' | 'TKKSD';
  fileUrl: string;
  fileSize: string;
  downloadCount: number;
  summary: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: 'Umum' | 'Pengajuan Proposal' | 'Legalitas & Dokumen' | 'Monitoring & Evaluasi';
}

export interface ContactForm {
  name: string;
  email: string;
  nipOrIdentity?: string;
  institution: string;
  partnerType: string;
  subject: string;
  message: string;
}
