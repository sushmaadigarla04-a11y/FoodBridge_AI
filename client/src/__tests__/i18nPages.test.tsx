import React from 'react';
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from '../i18n';

// Import key pages
import HomePage from '../pages/HomePage';
import HowItWorksPage from '../pages/HowItWorksPage';
import ForDonorsPage from '../pages/ForDonorsPage';
import ForNGOsPage from '../pages/ForNGOsPage';
import ForDriversPage from '../pages/ForDriversPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import PrivacyPage from '../pages/PrivacyPage';
import TermsPage from '../pages/TermsPage';
import TrackingPage from '../pages/TrackingPage';
import Navbar from '../components/layout/Navbar';

const languages = ['en', 'te', 'ta', 'hi'] as const;

describe('i18n Render and Raw Key Absence Tests', () => {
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
    'contact.',
    'howItWorks.',
    'forDonors.',
    'forNGOs.',
    'forDrivers.',
    'legal.',
    'errors.',
    'footer.',
  ];

  function assertNoRawKeys(container: HTMLElement, pageName: string, lang: string) {
    const text = container.textContent || '';
    for (const prefix of rawKeyPrefixes) {
      // Escape the dot and match camelCase translation keys (e.g., nav.home, listing.title)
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

  for (const lang of languages) {
    describe(`Language: ${lang}`, () => {
      it(`renders Navbar without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container } = render(
          <MemoryRouter>
            <Navbar />
          </MemoryRouter>
        );
        assertNoRawKeys(container, 'Navbar', lang);
      });

      it(`renders HomePage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container } = render(
          <MemoryRouter>
            <HomePage />
          </MemoryRouter>
        );
        assertNoRawKeys(container, 'HomePage', lang);
      });

      it(`renders HowItWorksPage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container } = render(
          <MemoryRouter>
            <HowItWorksPage />
          </MemoryRouter>
        );
        assertNoRawKeys(container, 'HowItWorksPage', lang);
      });

      it(`renders ForDonorsPage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container } = render(
          <MemoryRouter>
            <ForDonorsPage />
          </MemoryRouter>
        );
        assertNoRawKeys(container, 'ForDonorsPage', lang);
      });

      it(`renders ForNGOsPage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container } = render(
          <MemoryRouter>
            <ForNGOsPage />
          </MemoryRouter>
        );
        assertNoRawKeys(container, 'ForNGOsPage', lang);
      });

      it(`renders ForDriversPage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container } = render(
          <MemoryRouter>
            <ForDriversPage />
          </MemoryRouter>
        );
        assertNoRawKeys(container, 'ForDriversPage', lang);
      });

      it(`renders LoginPage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container } = render(
          <MemoryRouter>
            <LoginPage />
          </MemoryRouter>
        );
        assertNoRawKeys(container, 'LoginPage', lang);
      });

      it(`renders RegisterPage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container } = render(
          <MemoryRouter>
            <RegisterPage />
          </MemoryRouter>
        );
        assertNoRawKeys(container, 'RegisterPage', lang);
      });

      it(`renders PrivacyPage and TermsPage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container: privacyContainer } = render(
          <MemoryRouter>
            <PrivacyPage />
          </MemoryRouter>
        );
        assertNoRawKeys(privacyContainer, 'PrivacyPage', lang);

        const { container: termsContainer } = render(
          <MemoryRouter>
            <TermsPage />
          </MemoryRouter>
        );
        assertNoRawKeys(termsContainer, 'TermsPage', lang);
      });

      it(`renders TrackingPage without raw keys in ${lang}`, async () => {
        await i18n.changeLanguage(lang);
        const { container: trackingContainer } = render(
          <MemoryRouter>
            <TrackingPage />
          </MemoryRouter>
        );
        assertNoRawKeys(trackingContainer, 'TrackingPage', lang);
      });
    });
  }
});
