import { useCallback, useRef } from 'react';

import { getConfig } from '@edx/frontend-platform';
import { useIntl } from '@edx/frontend-platform/i18n';
import { logInfo } from '@edx/frontend-platform/logging';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';

import messages from '../../common-components/messages';
import { RECAPTCHA_POLL_INTERVAL_MS, RECAPTCHA_TIMEOUT_MS } from '../../data/constants';

const useRecaptchaSubmission = (actionName = 'submit') => {
  const { formatMessage } = useIntl();
  const { executeRecaptcha } = useGoogleReCaptcha();
  const recaptchaKey = getConfig().RECAPTCHA_SITE_KEY_WEB;

  // The script can finish loading after the user submits, so a pending submission reads the latest value.
  const executeRecaptchaRef = useRef(executeRecaptcha);
  executeRecaptchaRef.current = executeRecaptcha;

  const isReady = !!executeRecaptcha || !recaptchaKey;

  /**
   * Resolves to a token, waiting for Google's script if needed. Resolves to null only when no site key is set.
   * Throws an error with a message for the user if there is no token in time, so callers never submit without one.
   * The reason is logged, because the server cannot log a request that it never receives.
   */
  const executeWithFallback = useCallback(async () => {
    if (!recaptchaKey) {
      return null;
    }

    let poll;
    let timer;
    let reason = 'empty_token';
    let errorMessage;
    try {
      const token = await Promise.race([
        new Promise((resolve, reject) => {
          const execute = () => {
            if (!executeRecaptchaRef.current) {
              return false;
            }
            clearInterval(poll);
            // When the interval calls this, an error thrown here would not reach the catch block below.
            try {
              Promise.resolve(executeRecaptchaRef.current(actionName)).then(resolve, reject);
            } catch (err) {
              reject(err);
            }
            return true;
          };
          if (!execute()) {
            poll = setInterval(execute, RECAPTCHA_POLL_INTERVAL_MS);
          }
        }),
        new Promise((resolve) => {
          timer = setTimeout(() => {
            reason = executeRecaptchaRef.current ? 'timeout' : 'script_not_loaded';
            resolve(null);
          }, RECAPTCHA_TIMEOUT_MS);
        }),
      ]);
      if (token) {
        return token;
      }
    } catch (err) {
      reason = 'google_error';
      errorMessage = err?.message;
    } finally {
      clearInterval(poll);
      clearTimeout(timer);
    }
    logInfo(`reCAPTCHA token unavailable: ${reason}`, { recaptchaAction: actionName, reason, errorMessage });
    throw new Error(formatMessage(messages['recaptcha.token.unavailable.message']));
  }, [recaptchaKey, actionName, formatMessage]);

  return {
    executeWithFallback,
    isReady,
    isLoading: recaptchaKey && !executeRecaptcha,
  };
};

export default useRecaptchaSubmission;
