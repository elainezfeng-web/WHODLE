/* ============================================================
   WHO.DLE V1 - career cases
   ============================================================

   Ten cases sampled from the project's 1,681 anonymized LinkedIn
   profiles. Names are already initials. The employer, skills,
   education and career length below come from those records.

   Each case hides the person's job title and asks the player to
   match the profile to a role. The BLS link is the exact record
   used for the pay/outlook facts in the Job Bot summary.
   ============================================================ */

window.CAREER_CHECKED = '2026-12-04';

window.CAREER_CASES = [
    {
        id: 'software-engineer',
        role: 'Software Engineer',
        initials: 'AN',
        employer: 'Google',
        location: 'Greater Seattle Area',
        skills: ['Python', 'Public Speaking', 'Microsoft Office'],
        education: "Bachelor's in Computer Science, New York University",
        career: '3 roles: Google, Microsoft, Amazon',
        years: '2020-present',
        blsTitle: 'Software Developers, Quality Assurance Analysts, and Testers',
        bls: 'https://www.bls.gov/ooh/computer-and-information-technology/software-developers.htm'
    },
    {
        id: 'marketing-manager',
        role: 'Marketing Manager',
        initials: 'AL',
        employer: 'Optum',
        location: 'Albuquerque, New Mexico',
        skills: ['Leadership', 'Community Outreach', 'Leadership Development'],
        education: 'MPA, Health Policy & Administration, University of New Mexico',
        career: '4 roles: Optum, beWellnm, Molina Healthcare',
        years: '2014-present',
        blsTitle: 'Advertising, Promotions, and Marketing Managers',
        bls: 'https://www.bls.gov/ooh/management/advertising-promotions-and-marketing-managers.htm'
    },
    {
        id: 'registered-nurse',
        role: 'Registered Nurse',
        initials: 'MD',
        employer: 'Florida Blue',
        location: 'Tallahassee, Florida',
        skills: ['Healthcare', 'Microsoft Word', 'Customer Service'],
        education: 'BSN, Registered Nursing, Tallahassee Community College',
        career: '6 roles in nursing and care navigation',
        years: '2006-present',
        blsTitle: 'Registered Nurses',
        bls: 'https://www.bls.gov/ooh/healthcare/registered-nurses.htm'
    },
    {
        id: 'pharmacist',
        role: 'Pharmacist',
        initials: 'JK',
        employer: "Haven Pharmacy Kavanagh's",
        location: 'Ireland',
        skills: ['Public Speaking', 'Teamwork', 'Microsoft Office'],
        education: 'Pharmacy, Trinity College Dublin',
        career: '5 roles: pharmacy, coaching, advocacy',
        years: '2015-present',
        blsTitle: 'Pharmacists',
        bls: 'https://www.bls.gov/ooh/healthcare/pharmacists.htm'
    },
    {
        id: 'social-worker',
        role: 'Social Worker',
        initials: 'RR',
        employer: 'Restoration Recovery',
        location: 'Chattanooga, Tennessee',
        skills: ['Social Services', 'Public Speaking', 'Community Development'],
        education: 'MSW, Indiana Wesleyan University',
        career: '7 roles in social services',
        years: '2010-present',
        blsTitle: 'Social Workers',
        bls: 'https://www.bls.gov/ooh/community-and-social-service/social-workers.htm'
    },
    {
        id: 'accountant',
        role: 'Accountant',
        initials: 'ES',
        employer: 'TD',
        location: 'Toronto, Ontario',
        skills: ['Financial Reporting', 'Financial Accounting', 'Income Tax'],
        education: 'CPA Canada; BBA Accounting, Thompson Rivers University',
        career: '5 roles: TD, Grant Thornton, BCLC',
        years: '2010-present',
        blsTitle: 'Accountants and Auditors',
        bls: 'https://www.bls.gov/ooh/business-and-financial/accountants-and-auditors.htm'
    },
    {
        id: 'graphic-designer',
        role: 'Graphic Designer',
        initials: 'JB',
        employer: 'Pentagram',
        location: 'London, England',
        skills: ['Branding & Identity', 'Typography', 'Art Direction'],
        education: "Bachelor's in Graphic Design, University of Lincoln",
        career: '7 roles: Pentagram, Studio Blackburn',
        years: '2014-present',
        blsTitle: 'Graphic Designers',
        bls: 'https://www.bls.gov/ooh/arts-and-design/graphic-designers.htm'
    },
    {
        id: 'hr-manager',
        role: 'Human Resources Manager',
        initials: 'RR',
        employer: 'Colorado Department of Human Services',
        location: 'Englewood, Colorado',
        skills: ['Employee Relations', 'Human Resources', 'Employee Benefits'],
        education: 'Metropolitan State University of Denver',
        career: '5 roles in HR and employee relations',
        years: '2000-present',
        blsTitle: 'Human Resources Managers',
        bls: 'https://www.bls.gov/ooh/management/human-resources-managers.htm'
    },
    {
        id: 'cybersecurity-analyst',
        role: 'Cybersecurity Analyst',
        initials: 'CB',
        employer: 'Collins Aerospace',
        location: 'Greensboro, North Carolina',
        skills: ['Cybersecurity', 'GRC', 'Strategic Planning'],
        education: 'Master of Studies in Law, Wake Forest University; MBA',
        career: '6 roles in technology and security',
        years: '2010-present',
        blsTitle: 'Information Security Analysts',
        bls: 'https://www.bls.gov/ooh/computer-and-information-technology/information-security-analysts.htm'
    },
    {
        id: 'teacher',
        role: 'Teacher',
        initials: 'JM',
        employer: 'New Moston Primary School',
        location: 'Manchester, England',
        skills: ['Staff Development', 'Leadership Development', 'Coaching'],
        education: 'BEd, Manchester Metropolitan University',
        career: '3 roles in education',
        years: '2004-present',
        blsTitle: 'High School Teachers',
        bls: 'https://www.bls.gov/ooh/education-training-and-library/high-school-teachers.htm'
    }
];
