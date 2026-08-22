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
