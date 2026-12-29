import React from 'react';

import { mergeConfig } from '@edx/frontend-platform';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { render, screen } from '@testing-library/react';

import RecaptchaDisclosure from '../RecaptchaDisclosure';

describe('RecaptchaDisclosure', () => {
  const renderComponent = () => render(
    <IntlProvider locale="en">
      <RecaptchaDisclosure />
    </IntlProvider>,
  );

  afterEach(() => {
    mergeConfig({ RECAPTCHA_SITE_KEY_WEB: '' });
  });

  it('should render nothing when no site key is set', () => {
    mergeConfig({ RECAPTCHA_SITE_KEY_WEB: '' });
    const { container } = renderComponent();

    expect(container.innerHTML).toEqual('');
  });

  it('should render the notice when a site key is set', () => {
    mergeConfig({ RECAPTCHA_SITE_KEY_WEB: 'test-site-key' });
    const { container } = renderComponent();

    expect(container.textContent).toEqual(
      'This site is protected by reCAPTCHA Enterprise and the Google Privacy Policy and Terms of Service apply.',
    );
  });

  it.each([
    ['Privacy Policy', 'https://policies.google.com/privacy'],
    ['Terms of Service', 'https://policies.google.com/terms'],
  ])('should open the Google %s link safely in a new tab', (name, href) => {
    mergeConfig({ RECAPTCHA_SITE_KEY_WEB: 'test-site-key' });
    renderComponent();

    const link = screen.getByRole('link', { name });
    expect(link.getAttribute('href')).toEqual(href);
    expect(link.getAttribute('target')).toEqual('_blank');
    expect(link.getAttribute('rel')).toEqual('noopener noreferrer');
  });
});
