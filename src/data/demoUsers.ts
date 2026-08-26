import { User } from '../types';

export const DEMO_USERS: Record<string, { pass: string; user: User }> = {
  talaba: {
    pass: 'talaba123',
    user: {
      id: '11111111-1111-1111-1111-111111111111',
      username: 'talaba',
      email: 'talaba@dongeun.uz',
      full_name: 'Ali Valiyev',
      role: 'STUDENT',
      phone: '+998 90 123-45-67',
    },
  },
  konsultant: {
    pass: 'konsultant123',
    user: {
      id: '22222222-2222-2222-2222-222222222222',
      username: 'konsultant',
      email: 'konsultant@dongeun.uz',
      full_name: 'Sardor Rahimov',
      role: 'CONSULTANT',
      phone: '+998 91 234-56-78',
    },
  },
  callcenter: {
    pass: 'callcenter123',
    user: {
      id: '33333333-3333-3333-3333-333333333333',
      username: 'callcenter',
      email: 'callcenter@dongeun.uz',
      full_name: 'Malika Odilova',
      role: 'CALL_CENTER',
      phone: '+998 93 345-67-89',
    },
  },
  rahbar: {
    pass: 'rahbar123',
    user: {
      id: '44444444-4444-4444-4444-444444444444',
      username: 'rahbar',
      email: 'rahbar@dongeun.uz',
      full_name: 'Donyor Qodirov',
      role: 'RAHBAR',
      phone: '+998 97 456-78-90',
    },
  },
  boshrahbar: {
    pass: 'boshrahbar123',
    user: {
      id: '66666666-6666-6666-6666-666666666666',
      username: 'boshrahbar',
      email: 'boshrahbar@dongeun.uz',
      full_name: 'Kholikov Botirali (Bosh Rahbar)',
      role: 'BOSH_RAHBAR',
      phone: '+998 87 185-17-70',
    },
  },
  admin: {
    pass: 'admin123',
    user: {
      id: '55555555-5555-5555-5555-555555555555',
      username: 'admin',
      email: 'admin@dongeun.uz',
      full_name: 'System Admin',
      role: 'ADMIN',
      phone: '+998 87 105-17-70',
    },
  },
};
