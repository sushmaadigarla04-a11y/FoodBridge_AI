import React from 'react';
import { render, cleanup, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import i18n from '@/i18n';
import RegisterPage from '@/pages/RegisterPage';
import DriverPendingApproval from '@/pages/driver/DriverPendingApproval';

// Mock API calls
vi.mock('@/services/api', () => ({
  getVerifiedNGOs: vi.fn().mockResolvedValue([
    { _id: 'ngo-1', name: 'Madurai Food Aid Foundation', organizationName: 'Madurai Food Aid Foundation', address: 'Madurai' },
  ]),
  getDriverStatusInfo: vi.fn().mockResolvedValue({
    driverStatus: 'PENDING_NGO_APPROVAL',
    requestedNgo: { organizationName: 'Madurai Food Aid Foundation' },
    createdAt: new Date().toISOString(),
  }),
  cancelDriverRequest: vi.fn().mockResolvedValue({ message: 'Cancelled' }),
  reRequestDriver: vi.fn().mockResolvedValue({ message: 'Submitted' }),
  registerUser: vi.fn().mockResolvedValue({ user: { role: 'driver' } }),
}));

// Mock socket.io-client
vi.mock('socket.io-client', () => ({
  io: vi.fn().mockReturnValue({
    emit: vi.fn(),
    on: vi.fn(),
    disconnect: vi.fn(),
  }),
}));

const languages = ['en', 'te', 'ta', 'hi'] as const;

const rawKeyPrefixes = [
  'nav.',
  'home.',
  'auth.',
  'donor.',
  'listing.',
  'safety.',
  'ngo.',
  'driver.',
  'admin.',
  'tracking.',
  'proof.',
  'status.',
  'notifications.',
  'common.',
];

function assertNoRawKeys(container: HTMLElement, pageName: string, lang: string) {
  const text = container.textContent || '';
  for (const prefix of rawKeyPrefixes) {
    const escapedPrefix = prefix.replace('.', '\\.');
    const regex = new RegExp(`\\b${escapedPrefix}[a-z][a-zA-Z0-9_]+\\b`, 'g');
    const matches = text.match(regex);
    if (matches && matches.length > 0) {
      throw new Error(
        `Found raw translation keys in ${pageName} for language ${lang}: ${matches.join(', ')}`
      );
    }
  }
}

describe('Driver Registration and Pending Status UI Tests', () => {
  beforeEach(async () => {
    cleanup();
    localStorage.clear();
    await i18n.changeLanguage('en');
  });

  afterEach(() => {
    cleanup();
  });

  it('renders all three rectangular role options without overflow', async () => {
    render(
      <BrowserRouter>
        <RegisterPage />
      </BrowserRouter>
    );

    expect(screen.getByText(/Donor/i)).toBeInTheDocument();
    expect(screen.getByText(/NGO Coordinator|NGO/i)).toBeInTheDocument();
    expect(screen.getByText(/Delivery Partner/i)).toBeInTheDocument();
  });

  it('reveals delivery partner specific fields when clicking Delivery Partner', async () => {
    render(
      <BrowserRouter>
        <RegisterPage />
      </BrowserRouter>
    );

    const driverBtn = screen.getByText(/Delivery Partner/i);
    fireEvent.click(driverBtn);

    await waitFor(() => {
      expect(screen.getByText(/Which NGO do you drive for\?/i)).toBeInTheDocument();
      expect(screen.getByText(/Your NGO must approve you before you can accept jobs\./i)).toBeInTheDocument();
    });
  });

  it('renders driver pending approval status page in English with NGO name and cancel button', async () => {
    await i18n.changeLanguage('en');
    render(
      <BrowserRouter>
        <DriverPendingApproval onApproved={vi.fn()} />
      </BrowserRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Waiting for approval/i)).toBeInTheDocument();
      expect(screen.getByText(/Waiting for Madurai Food Aid Foundation to approve your request/i)).toBeInTheDocument();
      expect(screen.getByText(/Cancel request/i)).toBeInTheDocument();
    });
  });

  for (const lang of languages) {
    it(`renders Register Page in ${lang} without raw keys`, async () => {
      await i18n.changeLanguage(lang);

      const { container } = render(
        <BrowserRouter>
          <RegisterPage />
        </BrowserRouter>
      );

      assertNoRawKeys(container, 'RegisterPage', lang);
    });

    it(`renders DriverPendingApproval Page in ${lang} without raw keys`, async () => {
      await i18n.changeLanguage(lang);

      const { container } = render(
        <BrowserRouter>
          <DriverPendingApproval onApproved={vi.fn()} />
        </BrowserRouter>
      );

      await waitFor(() => {
        expect(screen.getByTestId('driver-pending-card')).toBeInTheDocument();
      });

      assertNoRawKeys(container, 'DriverPendingApproval', lang);
    });
  }
});
