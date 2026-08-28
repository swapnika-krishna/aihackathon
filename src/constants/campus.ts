export interface CampusBlockConfig {
  name: string;
  code: string;
  totalFloors: number;
  floors: string[];
}

export const CAMPUS_BLOCKS: Record<string, CampusBlockConfig> = {
  'A Block': {
    name: 'A Block',
    code: 'A',
    totalFloors: 6,
    floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor', '5th Floor'],
  },
  'H Block': {
    name: 'H Block',
    code: 'H',
    totalFloors: 5,
    floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor'],
  },
  'N Block': {
    name: 'N Block',
    code: 'N',
    totalFloors: 7,
    floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor', '5th Floor', '6th Floor'],
  },
  'U Block': {
    name: 'U Block',
    code: 'U',
    totalFloors: 5,
    floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor', '4th Floor'],
  },
  'P Block': {
    name: 'P Block',
    code: 'P',
    totalFloors: 4,
    floors: ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor'],
  },
};

export const CAMPUS_BLOCK_LIST = Object.keys(CAMPUS_BLOCKS);

/**
 * Validates campus roll number pattern:
 * Supported series prefixes: 231FA04, 241FA04, 251FA04, 261FA04
 * Supported sequence suffix: 001 to F80 (hex/alphanumeric 0x001 to 0xF80)
 */
export function isValidRollNumber(rollNo: string): boolean {
  if (!rollNo) return false;
  const clean = rollNo.trim().toUpperCase();
  const match = clean.match(/^(231|241|251|261)FA04([0-9A-F]{3})$/);
  if (!match) return false;
  const suffix = match[2];
  const hexVal = parseInt(suffix, 16);
  const maxVal = parseInt('F80', 16); // 3968 in decimal (0xF80)
  return hexVal >= 1 && hexVal <= maxVal;
}

export const ROLL_NUMBER_FORMAT_HINT = '231FA04001 - 231FA04F80 (or 241, 251, 261 series)';
export const ROLL_NUMBER_REGEX_PATTERN = '^(231|241|251|261)FA04[0-9A-Fa-f]{3}$';

export interface CampusDepartmentOption {
  code: string;
  name: string;
  category: 'engineering' | 'management' | 'computer_applications' | 'sciences' | 'other';
}

export const CAMPUS_DEPARTMENTS_AND_DEGREES = [
  'Computer Science & Engineering (CSE)',
  'Electronics & Communication Engineering (ECE)',
  'Electrical & Electronics Engineering (EEE)',
  'Mechanical Engineering (MECH)',
  'Bachelor of Business Administration (BBA)',
  'Master of Business Administration (MBA)',
  'Civil Engineering (CIVIL)',
  'Information Technology (IT)',
  'Artificial Intelligence & Data Science (AI & DS)',
  'Bachelor of Commerce (B.Com)',
  'Bachelor of Computer Applications (BCA)',
  'Master of Computer Applications (MCA)',
  'Biotechnology Engineering',
  'Chemical Engineering',
  'Sciences & Humanities',
  'Campus Administration',
] as const;

export interface CategoryAdminDef {
  category: string;
  adminName: string;
  email: string;
  department: string;
  phone: string;
  description: string;
}

export const COMPLAINT_CATEGORIES = [
  'Water Supply & Plumbing',
  'Electricity & Lighting',
  'Sanitation & Cleanliness',
  'Civil Infrastructure & Carpentry',
  'Hostel Amenities & Living',
  'Wi-Fi & Network Operations',
  'Campus Security & Safety',
  'Classroom & Lab Facilities',
  'Canteen & Food Quality',
  'Transport & Logistics',
] as const;

export const CATEGORY_ADMINS: CategoryAdminDef[] = [
  {
    category: 'All Categories (Super Administrator)',
    adminName: 'krishna',
    email: 'jakkaswapnika@gmail.com',
    department: 'Campus Administration',
    phone: '6281181993',
    description: 'Central Governance & Multi-Department Triage Lead',
  },
  {
    category: 'Water Supply & Plumbing',
    adminName: 'Suresh Patel',
    email: 'admin.water@civicmind.edu',
    department: 'Maintenance Department (Plumbing Wing)',
    phone: '9876500001',
    description: 'Lead Administrator for campus water supply, piping & drainage',
  },
  {
    category: 'Electricity & Lighting',
    adminName: 'Ramesh Sharma',
    email: 'admin.electrical@civicmind.edu',
    department: 'Electrical Department',
    phone: '9876500002',
    description: 'Lead Administrator for power systems, backup grids & lighting',
  },
  {
    category: 'Sanitation & Cleanliness',
    adminName: 'Sunita Devi',
    email: 'admin.sanitation@civicmind.edu',
    department: 'Sanitation & Housekeeping',
    phone: '9876500003',
    description: 'Lead Administrator for washroom hygiene & waste management',
  },
  {
    category: 'Civil Infrastructure & Carpentry',
    adminName: 'Anil Verma',
    email: 'admin.civil@civicmind.edu',
    department: 'Civil Infrastructure Team',
    phone: '9876500004',
    description: 'Lead Administrator for buildings, fixtures & structural repair',
  },
  {
    category: 'Hostel Amenities & Living',
    adminName: 'Priya Rao',
    email: 'admin.hostel@civicmind.edu',
    department: 'Hostel Administration',
    phone: '9876500005',
    description: 'Chief Warden & Residential Facilities Lead',
  },
  {
    category: 'Wi-Fi & Network Operations',
    adminName: 'Vikram Reddy',
    email: 'admin.it@civicmind.edu',
    department: 'IT & Network Operations',
    phone: '9876500006',
    description: 'Lead Network Engineer for campus Wi-Fi & connectivity',
  },
  {
    category: 'Campus Security & Safety',
    adminName: 'Col. Gurpreet Singh',
    email: 'admin.security@civicmind.edu',
    department: 'Campus Security & Safety',
    phone: '9876500007',
    description: 'Chief Security Officer for physical safety & access control',
  },
];

