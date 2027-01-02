import { getConfig } from '@edx/frontend-platform';
import { IntlProvider } from '@edx/frontend-platform/i18n';
import { renderHook } from '@testing-library/react';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';

import useRecaptchaSubmission from './hooks';
import { RECAPTCHA_POLL_INTERVAL_MS, RECAPTCHA_TIMEOUT_MS } from '../../data/constants';

jest.mock('@edx/frontend-platform', () => ({
  getConfig: jest.fn(),
}));

jest.mock('react-google-recaptcha-v3', () => ({
  useGoogleReCaptcha: jest.fn(),
}));

jest.mock('@edx/frontend-platform/i18n', () => ({
  ...jest.requireActual('@edx/frontend-platform/i18n'),
  useIntl: () => ({ formatMessage: (msg) => msg.defaultMessage || msg }),
}));

describe('useRecaptchaSubmission', () => {
  const errorMessage = 'We could not verify your request.';
  const wrapper = ({ children }) => <IntlProvider locale="en">{children}</IntlProvider>;
  const renderRecaptchaHook = () => renderHook(() => useRecaptchaSubmission('test_action'), { wrapper });

  beforeEach(() => {
    jest.useFakeTimers();
    getConfig.mockReturnValue({ RECAPTCHA_SITE_KEY_WEB: 'test-key' });
    useGoogleReCaptcha.mockReturnValue({ executeRecaptcha: jest.fn() });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should return the token if reCAPTCHA succeeds', async () => {
    const executeRecaptcha = jest.fn().mockResolvedValue('valid-token');
    useGoogleReCaptcha.mockReturnValue({ executeRecaptcha });
    const { result } = renderRecaptchaHook();

    await expect(result.current.executeWithFallback()).resolves.toBe('valid-token');
    expect(executeRecaptcha).toHaveBeenCalledWith('test_action');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('should return null without waiting if no site key is set', async () => {
    getConfig.mockReturnValue({ RECAPTCHA_SITE_KEY_WEB: undefined });
    useGoogleReCaptcha.mockReturnValue({ executeRecaptcha: undefined });
    const { result } = renderRecaptchaHook();

    await expect(result.current.executeWithFallback()).resolves.toBeNull();
  });

  it('should wait for the script and return a token if it loads after the submission', async () => {
    useGoogleReCaptcha.mockReturnValue({ executeRecaptcha: undefined });
    const { result, rerender } = renderRecaptchaHook();
    const submission = result.current.executeWithFallback();

    const executeRecaptcha = jest.fn().mockResolvedValue('late-script-token');
    useGoogleReCaptcha.mockReturnValue({ executeRecaptcha });
    rerender();
    jest.advanceTimersByTime(RECAPTCHA_POLL_INTERVAL_MS);

    await expect(submission).resolves.toBe('late-script-token');
    expect(executeRecaptcha).toHaveBeenCalledTimes(1);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('should throw if the script never loads, such as with an ad blocker', async () => {
    useGoogleReCaptcha.mockReturnValue({ executeRecaptcha: undefined });
    const { result } = renderRecaptchaHook();
    const onSettled = jest.fn();
    const submission = result.current.executeWithFallback();
    submission.then(onSettled, onSettled);

    jest.advanceTimersByTime(RECAPTCHA_TIMEOUT_MS - 1);
    await Promise.resolve();
    expect(onSettled).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);

    await expect(submission).rejects.toThrow(errorMessage);
    expect(jest.getTimerCount()).toBe(0);
  });

  it('should throw if reCAPTCHA does not answer in time', async () => {
    useGoogleReCaptcha.mockReturnValue({ executeRecaptcha: jest.fn(() => new Promise(() => {})) });
    const { result } = renderRecaptchaHook();
    const submission = result.current.executeWithFallback();
    jest.advanceTimersByTime(RECAPTCHA_TIMEOUT_MS);

    await expect(submission).rejects.toThrow(errorMessage);
  });

  it.each([
    ['returns an empty token', () => Promise.resolve(null)],
    ['rejects', () => Promise.reject(new Error('Google error'))],
    ['throws', () => { throw new Error('Google error'); }],
  ])('should throw the user-facing message if reCAPTCHA %s', async (_, execute) => {
    useGoogleReCaptcha.mockReturnValue({ executeRecaptcha: jest.fn(execute) });
    const { result } = renderRecaptchaHook();

    await expect(result.current.executeWithFallback()).rejects.toThrow(errorMessage);
  });
});
